import {createHash, randomUUID} from 'crypto';
import {applyMiddleware} from './middleware';
import {IgnoredEventError} from './ignored-event-error';
import {isUnroutableError} from '../broker/publication-errors';
import {isLogLevelEnabled, log} from '../logger/logger';
import {
    ConsumeClaimResult,
    DeliveryDisposition,
    EventConsumeStatus,
    EventMessage,
    EventProcessConfig,
    EventProcessingContext,
    RabbitMQResilientProcessorConfig,
    RawMessageDelivery
} from '../types';
import type {ResilienceMetricEvent} from '../metrics/metrics-collector';

/** Error raised when a handler exceeds its cooperative processing deadline. */
class ProcessingTimeoutError extends Error {
    constructor(timeoutMs: number) {
        super(`Event processing exceeded ${timeoutMs}ms`);
        this.name = 'ProcessingTimeoutError';
    }
}

/** Error raised when shutdown or connection replacement aborts a handler generation. */
class ProcessingAbortedError extends Error {
    /** The aborted handler execution, which may still be running. */
    operation?: Promise<unknown>;

    constructor() {
        super('Event processing was aborted by the runtime');
        this.name = 'ProcessingAbortedError';
    }
}

/** Processes raw RabbitMQ deliveries with broker-owned retry accounting and fenced inbox claims. */
export class ResilientEventConsumeProcessor {
    private readonly eventHandlerMap: Map<string, EventProcessConfig>;
    private readonly activeControllers = new Set<AbortController>();
    private abortGeneration = 0;
    private readonly serviceId: string;
    private readonly instanceId: string;

    constructor(private readonly config: RabbitMQResilientProcessorConfig) {
        this.eventHandlerMap = new Map(config.eventsToProcess.map(event => [event.type, event]));
        this.serviceId = config.resolvedServiceId ?? this.hashService(config.serviceId ?? config.consumeQueue.queue);
        this.instanceId = config.instanceId ?? randomUUID();
    }

    /** Parses and processes one raw delivery, including malformed-message retry limits. */
    async processRaw(delivery: RawMessageDelivery): Promise<DeliveryDisposition> {
        const messageId = this.resolveMessageId(delivery);
        const attempt = this.getDeliveryAttempt(delivery);
        this.emit({name: 'delivery.received', messageId, attempt});

        let payload: unknown;
        try {
            payload = JSON.parse(delivery.content.toString());
        } catch (error) {
            return this.handleMalformedDelivery(delivery, messageId, attempt, this.asError(error));
        }

        const type = this.headerString(delivery.properties.type)
            ?? this.headerString(delivery.properties.headers?.['x-event-type']);
        const event: EventMessage = {
            messageId,
            type,
            payload,
            status: EventConsumeStatus.RECEIVED,
            properties: delivery.properties,
            routingKey: delivery.routingKey || undefined
        };
        return this.process(event, {
            attempt,
            redelivered: delivery.redelivered,
            rawContent: delivery.content
        });
    }

    /** Processes one decoded event and returns the AMQP delivery disposition. */
    async process(
        event: EventMessage,
        delivery: {attempt?: number; redelivered?: boolean; rawContent?: Buffer} = {}
    ): Promise<DeliveryDisposition> {
        const attempt = delivery.attempt ?? this.getAttemptFromHeaders(event.properties?.headers);
        const maxAttempts = this.config.retryQueue?.maxAttempts ?? 3;
        const match = event.type ? this.eventHandlerMap.get(event.type) : undefined;

        if (isLogLevelEnabled('info')) {
            log(
                'info',
                `[Consumer] Consuming event message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
            );
        }

        if (!match && (this.config.ignoreUnknownEvents ?? true)) {
            if (isLogLevelEnabled('debug')) {
                log(
                    'debug',
                    `[Consumer] Ignored unknown event message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                );
            }
            return 'ack';
        }

        const abortGeneration = this.abortGeneration;
        const holdDelivery = this.requeueUsesAttempt(event.properties?.headers, maxAttempts);
        const claim = await this.claimWhenAvailable(event, attempt, holdDelivery, abortGeneration);
        if (claim.outcome === 'completed') {
            this.emit({name: 'delivery.duplicate', messageId: event.messageId, attempt});
            if (isLogLevelEnabled('debug')) {
                log(
                    'debug',
                    `[Consumer] Acknowledging completed duplicate message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                );
            }
            return 'ack';
        }
        if (claim.outcome === 'busy') return 'requeue';
        if (abortGeneration !== this.abortGeneration) {
            await this.release(event, claim);
            return 'requeue';
        }

        if (isLogLevelEnabled('debug')) {
            log(
                'debug',
                `[Consumer] Event claim acquired message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
            );
        }

        if (attempt > maxAttempts) {
            return this.deadLetterOrDiscard(
                event,
                attempt,
                new Error(`Maximum delivery attempts (${maxAttempts}) exceeded`),
                claim,
                delivery.rawContent ?? Buffer.from(JSON.stringify(event.payload))
            );
        }

        const controller = new AbortController();
        this.activeControllers.add(controller);
        const context: EventProcessingContext = {
            signal: controller.signal,
            attempt,
            serviceId: this.serviceId,
            instanceId: this.instanceId,
            deliveryId: randomUUID(),
            redelivered: delivery.redelivered ?? false,
            fencingToken: claim.fencingToken
        };
        const startedAt = Date.now();

        try {
            const control = {skipEvent: false};
            this.config.events?.onEventStart?.(event, control);
            if (!control.skipEvent && match) {
                await this.runHandler(event, match, context, controller);
            }

            const completed = await this.complete(event, claim, abortGeneration);
            if (!completed) {
                if (isLogLevelEnabled('debug')) {
                    log(
                        'debug',
                        `[Consumer] Completion lost fencing ownership; requeuing message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                    );
                }
                return 'requeue';
            }
            this.safeOnSuccess(event);
            const durationMs = Date.now() - startedAt;
            this.emit({
                name: 'consume.completed',
                messageId: event.messageId,
                attempt,
                durationMs
            });
            if (isLogLevelEnabled('info')) {
                log(
                    'info',
                    `[Consumer] Event processed successfully message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} duration_ms=${durationMs}`
                );
            }
            return 'ack';
        } catch (error) {
            const failure = this.asError(error);
            if (failure instanceof IgnoredEventError) {
                const completed = await this.complete(event, claim, abortGeneration);
                if (!completed) {
                    if (isLogLevelEnabled('debug')) {
                        log(
                            'debug',
                            `[Consumer] Ignored event lost fencing ownership; requeuing message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                        );
                    }
                    return 'requeue';
                }
                this.safeOnSuccess(event);
                if (isLogLevelEnabled('debug')) {
                    log(
                        'debug',
                        `[Consumer] Event ignored by handler message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} reason=${JSON.stringify(failure.message)}`
                    );
                }
                return 'ack';
            }

            if (failure instanceof ProcessingAbortedError) {
                if (isLogLevelEnabled('debug')) {
                    log(
                        'debug',
                        `[Consumer] Event processing aborted; requeuing message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                    );
                }
                if (await this.settlesBeforeShutdownLimit(failure.operation)) await this.release(event, claim);
                return 'requeue';
            }

            this.safeOnError(event, failure);
            if (!this.config.retryQueue || attempt >= maxAttempts) {
                return this.deadLetterOrDiscard(
                    event,
                    attempt,
                    failure,
                    claim,
                    delivery.rawContent ?? Buffer.from(JSON.stringify(event.payload))
                );
            }

            if (!(failure instanceof ProcessingTimeoutError)) {
                try {
                    const transitioned = await this.transition(event, claim, EventConsumeStatus.RETRY, failure);
                    if (!transitioned) {
                        if (isLogLevelEnabled('debug')) {
                            log(
                                'debug',
                                `[Consumer] Retry transition lost fencing ownership; requeuing message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                            );
                        }
                        return 'requeue';
                    }
                } catch (storeError) {
                    log(
                        'error',
                        `[Consumer] Failed to persist retry status message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`,
                        storeError
                    );
                }
            }
            this.emit({name: 'consume.retry_scheduled', messageId: event.messageId, attempt, errorName: failure.name});
            if (isLogLevelEnabled('info')) {
                log(
                    'info',
                    `[Consumer] Event scheduled for retry message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} next_attempt=${attempt + 1} error_name=${failure.name} error_message=${JSON.stringify(failure.message)}`
                );
            }
            return this.retryDisposition();
        } finally {
            controller.abort();
            this.activeControllers.delete(controller);
        }
    }

    /** Cooperatively aborts every active handler generation. */
    abortActive(): void {
        this.abortGeneration++;
        for (const controller of this.activeControllers) controller.abort();
    }

    /** Calculates a one-based attempt from RabbitMQ-owned delivery headers. */
    getDeliveryAttempt(delivery: RawMessageDelivery): number {
        return this.getAttemptFromHeaders(delivery.properties.headers);
    }

    private async claim(event: EventMessage, attempt: number): Promise<ConsumeClaimResult> {
        const store = this.config.store;
        if (!store) {
            return {outcome: 'acquired', fencingToken: randomUUID(), leaseExpiresAt: Number.MAX_SAFE_INTEGER};
        }

        if (store.claimConsumeEvent) {
            return store.claimConsumeEvent({
                event,
                attempt,
                serviceId: this.serviceId,
                instanceId: this.instanceId,
                leaseDurationMs: this.config.processingLeaseMs ?? 330000,
                now: Date.now()
            });
        }

        const existing = await store.getEvent(event);
        if (existing?.status === EventConsumeStatus.DONE || existing?.status === EventConsumeStatus.ERROR) {
            return {outcome: 'completed'};
        }
        if (!existing) await store.saveEvent({...event, status: EventConsumeStatus.PROCESSING});
        await store.updateEventStatus(event, EventConsumeStatus.PROCESSING);
        return {outcome: 'acquired', fencingToken: undefined as never, leaseExpiresAt: Number.MAX_SAFE_INTEGER};
    }

    /**
     * Claims the event. A held delivery stays unacknowledged while the lease is busy or the store fails,
     * until the claim is resolved or processing is aborted.
     */
    private async claimWhenAvailable(
        event: EventMessage,
        attempt: number,
        holdDelivery: boolean,
        abortGeneration: number
    ): Promise<ConsumeClaimResult> {
        let reportedBusy = false;
        for (;;) {
            let claim: ConsumeClaimResult;
            try {
                claim = await this.claim(event, attempt);
            } catch (error) {
                if (!holdDelivery || abortGeneration !== this.abortGeneration) throw error;
                log('warn', `[Consumer] Claim failed; holding message_id=${event.messageId} attempt=${attempt}`, error);
                await this.sleep(this.storeRetryDelayMs());
                if (abortGeneration !== this.abortGeneration) throw error;
                continue;
            }
            if (claim.outcome !== 'busy') return claim;

            const remainingLeaseMs = Math.max(0, claim.leaseExpiresAt - Date.now());
            if (!reportedBusy) {
                reportedBusy = true;
                this.emit({name: 'delivery.lease_busy', messageId: event.messageId, attempt});
                if (isLogLevelEnabled('debug')) {
                    log(
                        'debug',
                        `[Consumer] Event lease is busy; ${holdDelivery ? 'holding' : 'requeuing'} message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} remaining_lease_ms=${remainingLeaseMs}`
                    );
                }
            }
            await this.sleep(Math.min(250, Math.max(25, remainingLeaseMs)));
            if (!holdDelivery || abortGeneration !== this.abortGeneration) return claim;
        }
    }

    /** Writes the completion, retrying while the lease lasts so the handler is not executed again. */
    private async complete(
        event: EventMessage,
        claim: Extract<ConsumeClaimResult, {outcome: 'acquired'}>,
        abortGeneration: number
    ): Promise<boolean> {
        for (;;) {
            try {
                return await this.transition(event, claim, EventConsumeStatus.DONE);
            } catch (error) {
                log('error', `[Consumer] Failed to persist completion message_id=${event.messageId}`, error);
                const leaseIsBounded = claim.leaseExpiresAt < Number.MAX_SAFE_INTEGER;
                if (!leaseIsBounded || abortGeneration !== this.abortGeneration || Date.now() >= claim.leaseExpiresAt) return false;
                await this.sleep(this.storeRetryDelayMs());
            }
        }
    }

    private async release(
        event: EventMessage,
        claim: Extract<ConsumeClaimResult, {outcome: 'acquired'}>
    ): Promise<void> {
        try {
            await this.transition(event, claim, EventConsumeStatus.RETRY);
        } catch (error) {
            log('warn', `[Consumer] Failed to release the lease message_id=${event.messageId}`, error);
        }
    }

    private async settlesBeforeShutdownLimit(operation: Promise<unknown> | undefined): Promise<boolean> {
        if (!operation) return false;
        const shutdownTimeoutMs = this.config.shutdownTimeoutMs ?? 30000;
        const limitMs = shutdownTimeoutMs - Math.min(1000, Math.ceil(shutdownTimeoutMs * 0.2));
        let timeout: ReturnType<typeof setTimeout> | undefined;
        const settled = await Promise.race([
            operation.then(() => true, () => true),
            new Promise<boolean>(resolve => {
                timeout = setTimeout(() => resolve(false), limitMs);
            })
        ]);
        if (timeout) clearTimeout(timeout);
        return settled;
    }

    private requeueUsesAttempt(headers: Record<string, unknown> | undefined, maxAttempts: number): boolean {
        if (headers?.['x-acquired-count'] !== undefined) return false;
        return headers?.['x-delivery-count'] !== undefined || maxAttempts === 1;
    }

    private storeRetryDelayMs(): number {
        return Math.max(25, this.config.storeConnectionRetryDelayMs ?? 1000);
    }

    private async transition(
        event: EventMessage,
        claim: Extract<ConsumeClaimResult, {outcome: 'acquired'}>,
        status: EventConsumeStatus.DONE | EventConsumeStatus.RETRY | EventConsumeStatus.ERROR,
        error?: Error
    ): Promise<boolean> {
        const store = this.config.store;
        if (!store) return true;
        if (store.transitionConsumeEvent && claim.fencingToken !== undefined) {
            return store.transitionConsumeEvent({
                event,
                fencingToken: claim.fencingToken,
                serviceId: this.serviceId,
                instanceId: this.instanceId,
                status,
                now: Date.now(),
                error
            });
        }
        await store.updateEventStatus(event, status);
        return true;
    }

    private async runHandler(
        event: EventMessage,
        match: EventProcessConfig,
        context: EventProcessingContext,
        controller: AbortController
    ): Promise<void> {
        let rejectAbort!: (error: Error) => void;
        const aborted = new Promise<never>((_, reject) => { rejectAbort = reject; });
        const onAbort = () => rejectAbort(new ProcessingAbortedError());
        context.signal.addEventListener('abort', onAbort, {once: true});
        const runner = async () => match.handler(event, context);
        const operation = this.config.middleware?.length
            ? applyMiddleware(this.config.middleware, event, runner)
            : runner();
        const timeoutMs = this.config.processingTimeoutMs ?? 300000;
        let timeout: ReturnType<typeof setTimeout> | undefined;
        const deadline = new Promise<never>((_, reject) => {
            timeout = setTimeout(() => {
                reject(new ProcessingTimeoutError(timeoutMs));
                controller.abort();
            }, timeoutMs);
        });

        try {
            await Promise.race([operation, deadline, aborted]);
        } catch (error) {
            if (error instanceof ProcessingAbortedError) error.operation = operation;
            throw error;
        } finally {
            if (timeout) clearTimeout(timeout);
            context.signal.removeEventListener('abort', onAbort);
        }
    }

    private async handleMalformedDelivery(
        delivery: RawMessageDelivery,
        messageId: string,
        attempt: number,
        error: Error
    ): Promise<DeliveryDisposition> {
        const maxAttempts = this.config.retryQueue?.maxAttempts ?? 3;
        const type = this.headerString(delivery.properties.type)
            ?? this.headerString(delivery.properties.headers?.['x-event-type']);
        if (isLogLevelEnabled('info')) {
            log(
                'info',
                `[Consumer] Consuming event message_id=${messageId} event_type=${type ?? 'unknown'} attempt=${attempt}`
            );
        }
        if (this.config.retryQueue && attempt < maxAttempts) {
            this.emit({name: 'consume.retry_scheduled', messageId, attempt, errorName: error.name});
            if (isLogLevelEnabled('info')) {
                log(
                    'info',
                    `[Consumer] Event scheduled for retry message_id=${messageId} event_type=${type ?? 'unknown'} attempt=${attempt} next_attempt=${attempt + 1} error_name=${error.name} error_message=${JSON.stringify(error.message)}`
                );
            }
            return this.retryDisposition();
        }

        const event: EventMessage = {
            messageId,
            type,
            payload: null,
            properties: delivery.properties,
            routingKey: delivery.routingKey || undefined
        };
        const claim = await this.claim(event, attempt);
        if (claim.outcome === 'completed') return 'ack';
        if (claim.outcome === 'busy') {
            const remainingLeaseMs = Math.max(0, claim.leaseExpiresAt - Date.now());
            await this.sleep(Math.min(250, Math.max(25, remainingLeaseMs)));
            return 'requeue';
        }
        return this.deadLetterOrDiscard(
            event,
            attempt,
            new SyntaxError(`Malformed JSON: ${error.message}`),
            claim,
            delivery.content
        );
    }

    private async deadLetterOrDiscard(
        event: EventMessage,
        attempt: number,
        error: Error,
        claim: Extract<ConsumeClaimResult, {outcome: 'acquired'}>,
        content: Buffer
    ): Promise<DeliveryDisposition> {
        const deadLetterQueue = this.config.deadLetterQueue;
        if (deadLetterQueue) {
            const exchange = deadLetterQueue.exchange;
            const publish = (routingKey: string | undefined) => this.config.broker.publishRaw(
                deadLetterQueue.queue,
                content,
                {
                    ...event.properties,
                    messageId: event.messageId,
                    type: event.type,
                    headers: {
                        ...(event.properties?.headers ?? {}),
                        'x-resilientmq-error-message': error.message,
                        'x-resilientmq-error-name': error.name,
                        'x-resilientmq-attempt': attempt,
                        'x-resilientmq-original-queue': this.config.consumeQueue.queue,
                        'x-resilientmq-service-id': this.serviceId
                    }
                },
                {exchange, routingKey}
            );
            try {
                try {
                    await publish(exchange?.routingKey ?? event.routingKey);
                } catch (publishError) {
                    const hasEmptyKeyFallback = exchange !== undefined
                        && exchange.routingKey === undefined
                        && Boolean(event.routingKey);
                    if (!hasEmptyKeyFallback || !isUnroutableError(publishError)) throw publishError;
                    await publish('');
                }
            } catch (publishError) {
                log(
                    'error',
                    `[Consumer] Failed to confirm dead-letter publication message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} queue=${deadLetterQueue.queue}`,
                    publishError
                );
                await this.release(event, claim);
                if (this.config.store && !this.config.retryQueue) await this.sleep(this.storeRetryDelayMs());
                return this.retryDisposition();
            }
        }

        try {
            const transitioned = await this.transition(event, claim, EventConsumeStatus.ERROR, error);
            if (!transitioned) {
                if (isLogLevelEnabled('debug')) {
                    log(
                        'debug',
                        `[Consumer] Terminal transition lost fencing ownership; requeuing message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`
                    );
                }
                return 'requeue';
            }
        } catch (storeError) {
            log(
                'error',
                `[Consumer] Failed to persist terminal status message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt}`,
                storeError
            );
            return 'requeue';
        }
        this.emit({name: 'consume.failed', messageId: event.messageId, attempt, errorName: error.name});
        if (deadLetterQueue) {
            this.emit({name: 'consume.dead_lettered', messageId: event.messageId, attempt});
            log(
                'error',
                `[Consumer] Event sent to dead-letter queue message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} queue=${deadLetterQueue.queue} error_name=${error.name} error_message=${JSON.stringify(error.message)}`,
                error
            );
        } else {
            log(
                'error',
                `[Consumer] Event failed permanently without a dead-letter queue message_id=${event.messageId} event_type=${event.type ?? 'unknown'} attempt=${attempt} error_name=${error.name} error_message=${JSON.stringify(error.message)}`,
                error
            );
        }
        return 'ack';
    }

    private retryDisposition(): DeliveryDisposition {
        return this.config.retryQueue ? 'reject' : 'requeue';
    }

    private async sleep(ms: number): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, ms));
    }

    private getAttemptFromHeaders(headers: Record<string, unknown> | undefined): number {
        let previousFailures = 0;
        previousFailures = Math.max(previousFailures, this.nonNegativeInteger(headers?.['x-delivery-count']));

        const deaths = headers?.['x-death'];
        if (Array.isArray(deaths)) {
            for (const death of deaths) {
                if (!death || typeof death !== 'object') continue;
                const entry = death as Record<string, unknown>;
                if (entry.queue !== this.config.consumeQueue.queue || entry.reason !== 'rejected') continue;
                previousFailures = Math.max(previousFailures, this.nonNegativeInteger(entry.count));
            }
        }
        return previousFailures + 1;
    }

    private resolveMessageId(delivery: RawMessageDelivery): string {
        return this.headerString(delivery.properties.messageId)
            ?? this.headerString(delivery.properties.headers?.['x-message-id'])
            ?? createHash('sha256')
                .update(delivery.exchange)
                .update('\0')
                .update(delivery.routingKey)
                .update('\0')
                .update(delivery.content)
                .digest('hex');
    }

    private nonNegativeInteger(value: unknown): number {
        const parsed = Number(value);
        return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
    }

    private headerString(value: unknown): string | undefined {
        return typeof value === 'string' && value.length > 0 ? value : undefined;
    }

    private hashService(value: string): string {
        return createHash('sha256').update(value).digest('hex');
    }

    private safeOnError(event: EventMessage, error: Error): void {
        try {
            this.config.events?.onError?.(event, error);
        } catch (hookError) {
            log('warn', `[Processor] onError hook failed for ${event.messageId}`, hookError);
        }
    }

    private safeOnSuccess(event: EventMessage): void {
        try {
            this.config.events?.onSuccess?.(event);
        } catch (hookError) {
            log('warn', `[Processor] onSuccess hook failed for ${event.messageId}`, hookError);
        }
    }

    private emit(event: Omit<ResilienceMetricEvent, 'timestamp' | 'serviceId' | 'instanceId'>): void {
        try {
            const result = this.config.metricsSink?.emit({
                ...event,
                timestamp: Date.now(),
                serviceId: this.serviceId,
                instanceId: this.instanceId
            });
            if (result && typeof result.catch === 'function') result.catch(() => undefined);
        } catch {}
    }

    private asError(error: unknown): Error {
        return error instanceof Error ? error : new Error(String(error));
    }
}
