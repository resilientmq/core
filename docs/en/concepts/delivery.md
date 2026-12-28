---
title: Delivery and retries
summary: What happens to a message from the publisher to the handler, and how attempts are counted.
order: 10
---

## Publication

A publication is sent on a confirm channel, as persistent (`deliveryMode` 2) and `mandatory`. It resolves only when RabbitMQ confirms it. It rejects when RabbitMQ refuses it, returns it as unroutable, or does not answer in `confirmTimeoutMs`.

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
| The inbox says another process holds it | Requeued after 25 to 250 ms |
| Failure, attempts left, with `retryQueue` | Rejected, so RabbitMQ moves it to the retry queue |
| Failure, no attempts left, or no `retryQueue` | Sent to the dead-letter queue, then acknowledged |
| The same, without `deadLetterQueue` | Acknowledged and discarded |
| The dead-letter publication fails | Rejected to the retry queue, or requeued |
| The inbox claim fails | Requeued after `storeConnectionRetryDelayMs` |
| Recording `DONE` fails after the handler succeeded | Handled as a failed attempt, so the handler runs again |

A body that is not valid JSON follows the same retry and dead-letter rules. No handler runs for it.

## The retry topology

With `retryQueue`, the consumer declares this:

- The main queue dead-letters rejected messages to the retry queue.
- The retry queue keeps each message for `ttlMs` and dead-letters it back to the main queue.

> [!NOTE]
> A retried message comes back through the default exchange. Its `routingKey` is then the name of the main queue, not the original one.

## Attempts

The first delivery is attempt 1. The number comes from headers that RabbitMQ sets: `x-delivery-count`, `x-acquired-count`, and the `count` of the `x-death` entry of the main queue with reason `rejected`. The largest one, plus 1, is the attempt. Headers such as `x-retry-count` are ignored.

`retryQueue.maxAttempts` (default 3) is the total number of attempts. A delivery with a higher number goes to the dead-letter queue without running the handler. Without a `retryQueue`, one failure is final.

> [!WARNING]
> Quorum queues set `x-delivery-count` or `x-acquired-count` on messages that are requeued. So a requeue also uses an attempt there. A message that waits for a busy inbox lease can reach the limit and go to the dead-letter queue **without its handler ever running**. This can happen after a shutdown, a processing timeout or a crash. See [Troubleshooting](page:guides/troubleshooting).
