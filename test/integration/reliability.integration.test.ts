import amqplib from 'amqplib';
import {ResilientConsumer} from '../../src/resilience/resilient-consumer';
import {ResilientEventPublisher} from '../../src/resilience/resilient-event-publisher';
import {ResilientConsumerConfig} from '../../src/types';
import {EventStoreMock} from '../utils/event-store-mock';
import {TestContainersManager} from '../utils/test-containers';
import {uniqueQueueName} from './test-config';

/**
 * Verifies attempt accounting, dead-letter routing, shutdown and channel reuse against RabbitMQ.
 * Requires Docker for Testcontainers.
 */
describe('Integration: reliability', () => {
    let containerManager: TestContainersManager;
    let connectionUrl: string;

    beforeAll(async () => {
        containerManager = new TestContainersManager();
        await containerManager.startRabbitMQ();
        connectionUrl = containerManager.getConnectionUrl();
    }, 60000);

    afterAll(async () => {
        await containerManager.stopAll();
    }, 30000);

    it('does not spend quorum queue attempts while another replica holds the lease', async () => {
        const queue = uniqueQueueName('reliability.lease');
        const store = new EventStoreMock();
        await store.claimConsumeEvent({
            event: {messageId: 'leased', payload: null},
            attempt: 1,
            serviceId: 'service',
            instanceId: 'other',
            leaseDurationMs: 1500,
            now: Date.now()
        });
        const attempts: number[] = [];
        const consumer = new ResilientConsumer(config(queue, {
            store,
            retryQueue: {queue: `${queue}.retry`, ttlMs: 100, maxAttempts: 2},
            eventsToProcess: [{type: 'known', handler: async (_event, context) => { attempts.push(context!.attempt); }}]
        }));

        await consumer.start();
        await send(queue, 'leased');
        await waitUntil(() => attempts.length > 0);
        await consumer.stop();

        expect(attempts).toEqual([1]);
        await expect(messageCount(`${queue}.dead`)).resolves.toBe(0);
    });

    it('dead-letters through a direct exchange that has no configured routing key', async () => {
        const queue = uniqueQueueName('reliability.dlx');
        const consumer = new ResilientConsumer(config(queue, {
            retryQueue: {queue: `${queue}.retry`, ttlMs: 100, maxAttempts: 1},
            deadLetterQueue: {
                queue: `${queue}.dead`,
                exchange: {name: `${queue}.dlx`, type: 'direct', options: {durable: true}}
            },
            eventsToProcess: [{type: 'known', handler: async () => { throw new Error('boom'); }}]
        }));

        await consumer.start();
        await send(queue, 'failing');
        await waitUntil(async () => await messageCount(`${queue}.dead`) === 1);
        await consumer.stop();

        await expect(messageCount(queue)).resolves.toBe(0);
    });

    it('releases the lease on stop so that the next consumer processes the event at once', async () => {
        const queue = uniqueQueueName('reliability.stop');
        const store = new EventStoreMock();
        let started = false;
        const first = new ResilientConsumer(config(queue, {
            store,
            eventsToProcess: [{
                type: 'known',
                handler: async (_event, context) => {
                    started = true;
                    await new Promise<void>(resolve => context!.signal.addEventListener('abort', () => setTimeout(resolve, 200)));
                }
            }]
        }));
        await first.start();
        await send(queue, 'interrupted');
        await waitUntil(() => started);
        await first.stop();

        let processed = false;
        const second = new ResilientConsumer(config(queue, {
            store,
            eventsToProcess: [{type: 'known', handler: async () => { processed = true; }}]
        }));
        await second.start();
        await waitUntil(() => processed, 5000);
        await second.stop();
    });

    it('keeps concurrent publications alive when one message is unroutable', async () => {
        const queue = uniqueQueueName('reliability.channel');
        const exchange = `${queue}.ex`;
        const connection = await amqplib.connect(connectionUrl);
        const channel = await connection.createChannel();
        await channel.assertExchange(exchange, 'direct', {durable: true});
        await channel.assertQueue(queue, {durable: true});
        await channel.bindQueue(queue, exchange, 'routed');
        await connection.close();
        let disconnections = 0;
        const publisher = new ResilientEventPublisher({
            connection: connectionUrl,
            exchange: {name: exchange, type: 'direct', options: {durable: true}},
            metricsSink: {emit: event => { if (event.name === 'broker.connected') disconnections++; }}
        });

        const results = await Promise.allSettled([
            publisher.publish({messageId: 'lost', routingKey: 'nowhere', payload: {}}),
            ...Array.from({length: 20}, (_, index) =>
                publisher.publish({messageId: `kept-${index}`, routingKey: 'routed', payload: {}}))
        ]);
        await publisher.disconnect();

        expect(results.filter(result => result.status === 'rejected')).toHaveLength(1);
        expect(disconnections).toBe(1);
        await expect(messageCount(queue)).resolves.toBe(20);
    });

    function config(queue: string, overrides: Partial<ResilientConsumerConfig>): ResilientConsumerConfig {
        return {
            connection: connectionUrl,
            consumeQueue: {queue, options: {durable: true, arguments: {'x-queue-type': 'quorum'}}},
            retryQueue: {queue: `${queue}.retry`, ttlMs: 100, maxAttempts: 3},
            deadLetterQueue: {queue: `${queue}.dead`, options: {durable: true}},
            eventsToProcess: [{type: 'known', handler: async () => undefined}],
            ...overrides
        };
    }

    async function send(queue: string, messageId: string): Promise<void> {
        const connection = await amqplib.connect(connectionUrl);
        const channel = await connection.createConfirmChannel();
        channel.sendToQueue(queue, Buffer.from('{}'), {messageId, type: 'known', persistent: true});
        await channel.waitForConfirms();
        await connection.close();
    }

    async function messageCount(queue: string): Promise<number> {
        const connection = await amqplib.connect(connectionUrl);
        const channel = await connection.createChannel();
        const {messageCount: count} = await channel.checkQueue(queue);
        await connection.close();
        return count;
    }

    async function waitUntil(predicate: () => boolean | Promise<boolean>, timeoutMs = 15000): Promise<void> {
        const deadline = Date.now() + timeoutMs;
        while (!await predicate()) {
            if (Date.now() >= deadline) throw new Error('Condition was not met before timeout');
            await new Promise(resolve => setTimeout(resolve, 50));
        }
    }
});
