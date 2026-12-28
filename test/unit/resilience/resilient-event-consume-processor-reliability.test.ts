import {ResilientEventConsumeProcessor} from '../../../src/resilience/resilient-event-consume-processor';
import {
    EventConsumeStatus,
    MessageQueue,
    MessageQueueDisconnect,
    RabbitMQResilientProcessorConfig,
    RawMessageDelivery
} from '../../../src/types';
import {EventStoreMock} from '../../utils/event-store-mock';

describe('ResilientEventConsumeProcessor reliability', () => {
    let broker: jest.Mocked<MessageQueue>;
    let store: EventStoreMock;

    beforeEach(() => {
        broker = {
            connect: jest.fn(),
            publish: jest.fn(),
            publishRaw: jest.fn(),
            consume: jest.fn(),
            consumeRaw: jest.fn(),
            onDisconnect: jest.fn((_listener: (disconnect: MessageQueueDisconnect) => void) => () => undefined)
        };
        store = new EventStoreMock();
    });

    it('does not count explicit requeues reported by x-acquired-count as attempts', () => {
        const processor = createProcessor({});
        expect(processor.getDeliveryAttempt(delivery({'x-acquired-count': 6}))).toBe(1);
        expect(processor.getDeliveryAttempt(delivery({'x-acquired-count': 6, 'x-delivery-count': 1}))).toBe(2);
    });

    it('requeues a busy delivery when the broker does not count the requeue', async () => {
        await lease('message');
        const processor = createProcessor({});
        await expect(processor.processRaw(delivery({'x-acquired-count': 1}))).resolves.toBe('requeue');
    });

    it('holds a busy delivery when a requeue would use an attempt', async () => {
        const token = await lease('message');
        const handler = jest.fn();
        const processor = createProcessor({handler});
        const settled = jest.fn();
        const result = processor.processRaw(delivery({'x-delivery-count': 1})).then(value => {
            settled();
            return value;
        });

        await delay(80);
        expect(settled).not.toHaveBeenCalled();
        await store.transitionConsumeEvent({
            event: {messageId: 'message', payload: null},
            fencingToken: token,
            serviceId: 'service',
            instanceId: 'other',
            status: EventConsumeStatus.RETRY,
            now: Date.now()
        });

        await expect(result).resolves.toBe('ack');
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('returns a held delivery to the queue when processing is aborted', async () => {
        await lease('message');
        const processor = createProcessor({});
        const result = processor.processRaw(delivery({'x-delivery-count': 1}));
        await delay(40);
        processor.abortActive();
        await expect(result).resolves.toBe('requeue');
    });

    it('waits for the store in process when a requeue would use an attempt', async () => {
        const claim = jest.spyOn(store, 'claimConsumeEvent')
            .mockRejectedValueOnce(new Error('store unavailable'))
            .mockRejectedValueOnce(new Error('store unavailable'));
        const handler = jest.fn();
        const processor = createProcessor({handler});

        await expect(processor.processRaw(delivery({'x-delivery-count': 1}))).resolves.toBe('ack');
        expect(claim).toHaveBeenCalledTimes(3);
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('retries a failed completion write without running the handler again or reporting a failure', async () => {
        jest.spyOn(store, 'transitionConsumeEvent').mockRejectedValueOnce(new Error('store unavailable'));
        const handler = jest.fn();
        const onError = jest.fn();
        const onSuccess = jest.fn();
        const processor = createProcessor({handler, events: {onError, onSuccess}});

        await expect(processor.processRaw(delivery())).resolves.toBe('ack');
        expect(handler).toHaveBeenCalledTimes(1);
        expect(onSuccess).toHaveBeenCalledTimes(1);
        expect(onError).not.toHaveBeenCalled();
        expect(broker.publishRaw).not.toHaveBeenCalled();
    });

    it('falls back to an empty routing key for a dead-letter exchange without a configured one', async () => {
        broker.publishRaw.mockRejectedValueOnce(new Error('[AMQP] Message message was returned as unroutable'));
        const processor = createProcessor({
            deadLetterQueue: {queue: 'dead', exchange: {name: 'dlx', type: 'direct'}},
            handler: jest.fn(async () => { throw new Error('boom'); })
        });

        await expect(processor.processRaw(delivery({'x-delivery-count': 2}))).resolves.toBe('ack');
        expect(broker.publishRaw.mock.calls.map(call => call[3]?.routingKey)).toEqual(['main', '']);
    });

    it('keeps the configured dead-letter routing key when the publication is unroutable', async () => {
        broker.publishRaw.mockRejectedValue(new Error('[AMQP] Message message was returned as unroutable'));
        const processor = createProcessor({
            deadLetterQueue: {queue: 'dead', exchange: {name: 'dlx', type: 'direct', routingKey: 'configured'}},
            handler: jest.fn(async () => { throw new Error('boom'); })
        });

        await expect(processor.processRaw(delivery({'x-delivery-count': 2}))).resolves.toBe('reject');
        expect(broker.publishRaw).toHaveBeenCalledTimes(1);
    });

    it('waits for an aborted handler to settle and releases its lease', async () => {
        let finish!: () => void;
        const processor = createProcessor({handler: jest.fn(() => new Promise<void>(resolve => { finish = resolve; }))});
        const settled = jest.fn();
        const result = processor.processRaw(delivery()).then(value => {
            settled();
            return value;
        });
        await delay(10);
        processor.abortActive();
        await delay(20);
        expect(settled).not.toHaveBeenCalled();
        finish();

        await expect(result).resolves.toBe('requeue');
        await expect(claimAgain()).resolves.toBe('acquired');
    });

    it('keeps the lease of a handler that outlives the shutdown limit', async () => {
        const processor = createProcessor({
            shutdownTimeoutMs: 30,
            handler: jest.fn(() => new Promise<void>(() => undefined))
        });
        const result = processor.processRaw(delivery());
        await delay(10);
        processor.abortActive();

        await expect(result).resolves.toBe('requeue');
        await expect(claimAgain()).resolves.toBe('busy');
    });

    it('releases a claim obtained after the abort without running the handler', async () => {
        const original = store.claimConsumeEvent.bind(store);
        jest.spyOn(store, 'claimConsumeEvent').mockImplementationOnce(async request => {
            await delay(30);
            return original(request);
        });
        const handler = jest.fn();
        const processor = createProcessor({handler});
        const result = processor.processRaw(delivery());
        await delay(10);
        processor.abortActive();

        await expect(result).resolves.toBe('requeue');
        expect(handler).not.toHaveBeenCalled();
        await expect(claimAgain()).resolves.toBe('acquired');
    });

    async function lease(messageId: string): Promise<string> {
        const claim = await store.claimConsumeEvent({
            event: {messageId, payload: null},
            attempt: 1,
            serviceId: 'service',
            instanceId: 'other',
            leaseDurationMs: 10000,
            now: Date.now()
        });
        if (claim.outcome !== 'acquired') throw new Error('Lease was not acquired');
        return claim.fencingToken;
    }

    async function claimAgain(): Promise<string> {
        const claim = await store.claimConsumeEvent({
            event: {messageId: 'message', payload: null},
            attempt: 1,
            serviceId: 'service',
            instanceId: 'other',
            leaseDurationMs: 10000,
            now: Date.now()
        });
        return claim.outcome;
    }

    function createProcessor(overrides: Partial<RabbitMQResilientProcessorConfig> & {handler?: jest.Mock}): ResilientEventConsumeProcessor {
        const {handler, ...config} = overrides;
        return new ResilientEventConsumeProcessor({
            connection: 'amqp://localhost',
            consumeQueue: {queue: 'main'},
            retryQueue: {queue: 'retry', maxAttempts: 3},
            deadLetterQueue: {queue: 'dead'},
            eventsToProcess: [{type: 'known', handler: handler ?? jest.fn()}],
            storeConnectionRetryDelayMs: 5,
            broker,
            store,
            ...config
        });
    }
});

function delivery(headers: Record<string, unknown> = {}): RawMessageDelivery {
    return {
        content: Buffer.from('{}'),
        properties: {messageId: 'message', type: 'known', headers},
        exchange: '',
        routingKey: 'main',
        redelivered: false
    };
}

function delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}
