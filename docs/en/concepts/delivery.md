---
title: Delivery and retries
summary: What happens to a message from the publisher to the handler, and how attempts are counted.
order: 10
---

## Publication

A publication is sent on a confirm channel, as `mandatory` and persistent (`deliveryMode` 2, unless `event.properties.deliveryMode` sets another value). It resolves only when RabbitMQ confirms it. It rejects when RabbitMQ refuses it, returns it as unroutable, or does not answer in `confirmTimeoutMs`.

## Consumption

For each delivery the consumer does this:

1. Reads the body as JSON.
2. Finds the handler by the message `type`, or by the `x-event-type` header.
3. Claims the event in the inbox, when there is a store.
4. Runs the middleware and the handler.
5. Records the result and acknowledges, rejects or requeues the delivery.

| Result | What happens to the delivery |
|---|---|
| The handler resolves | Acknowledged |
| The handler throws `IgnoredEventError` | Recorded as done and acknowledged |
| Unknown type, `ignoreUnknownEvents` not `false` | Acknowledged, without touching the store |
| Unknown type, `ignoreUnknownEvents: false` | No handler runs. Recorded as done and acknowledged |
| The inbox says the event is completed | Acknowledged as a duplicate |
| The inbox says another process holds it | Requeued after 25 to 250 ms, or held until the lease is free when a requeue would use an attempt |
| Failure, attempts left, with `retryQueue` | Rejected, so RabbitMQ moves it to the retry queue |
| Failure, no attempts left, or no `retryQueue` | Sent to the dead-letter queue, then acknowledged |
| The same, without `deadLetterQueue` | Acknowledged and discarded |
| The dead-letter publication fails | The inbox claim is released, and the delivery is rejected to the retry queue or requeued. Without a `retryQueue`, a consumer with a store waits `storeConnectionRetryDelayMs` before the requeue |
| The inbox claim fails | Requeued after `storeConnectionRetryDelayMs`, or retried while the delivery is held when a requeue would use an attempt |
| Recording `DONE` fails after the handler succeeded | The write is retried every `storeConnectionRetryDelayMs` while the lease lasts. The handler does not run again in the meantime. After the lease, or on shutdown, the delivery is requeued |

A body that is not valid JSON follows the same retry and dead-letter rules. No handler runs for it.

## The retry topology

With `retryQueue`, the consumer declares this:

- The main queue dead-letters rejected messages to the retry queue.
- The retry queue keeps each message for `ttlMs` and dead-letters it back to the main queue.

> [!NOTE]
> A retried message comes back through the default exchange. Its `routingKey` is then the name of the main queue, not the original one.

## Attempts

The first delivery is attempt 1. The number comes from headers that RabbitMQ sets: `x-delivery-count`, and the `count` of the `x-death` entry of the main queue with reason `rejected`. The larger one, plus 1, is the attempt. `x-acquired-count`, which RabbitMQ 4.3 and later also increase on an explicit requeue, is not counted. Headers such as `x-retry-count` are ignored.

`retryQueue.maxAttempts` (default 3) is the total number of attempts. A delivery with a higher number goes to the dead-letter queue without running the handler. Without a `retryQueue`, one failure is final.

> [!NOTE]
> On quorum queues of RabbitMQ 4.2 and older, a requeue increases `x-delivery-count`. There, after a delivery has been requeued once, the consumer keeps it unacknowledged while the inbox lease is busy or the inbox is unavailable. A held delivery occupies one `prefetch` slot, for at most the remaining lease or the duration of the outage. The first requeue of a message still uses one attempt. A connection or channel that closes with unacknowledged deliveries also uses one.
