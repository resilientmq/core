---
title: Connection and shutdown
summary: How the consumer and the publisher recover a lost connection and how they stop.
order: 30
---

## Heartbeat

The library sets an AMQP heartbeat of 10 seconds when the URI or the options do not set one.

## Consumer recovery

When the connection or the channel closes, or RabbitMQ cancels the consumer (for example because its queue was deleted), the consumer aborts the active handlers, discards the old connection and connects again. It declares the queues again. The delay starts at `reconnectDelayMs` (250 ms), doubles after each failure up to `reconnectMaxDelayMs` (30 s), and varies by 20 % at random.

Recovery only applies after `start()` has succeeded. If the first connection fails, `start()` rejects.

## Publisher recovery

The publisher connects on the first publication. When sending a message fails, it closes the connection, connects again and tries once more. Other publications that wait for a confirm on the same connection fail at that moment and follow the same rule. An unroutable return, a negative confirmation or a payload that cannot be serialized concern only that message: it is sent once more on the same connection.

## Consumer shutdown

`stop()` does this:

1. Stops any recovery.
2. Aborts the `signal` of every active handler.
3. Cancels the RabbitMQ consumer.
4. Waits for each aborted handler to return, then releases its inbox lease and requeues the delivery. The whole wait is limited by `shutdownTimeoutMs` (30 s).
5. Closes the connection, or forces it closed.

> [!IMPORTANT]
> Handlers must watch `context.signal` and stop. A handler that is still running when the limit is near keeps its inbox lease until `processingLeaseMs` passes, and its delivery is requeued.

## Publisher shutdown

`disconnect()` rejects new publications, stops the automatic outbox passes and waits up to `shutdownTimeoutMs` for active publications. Then it closes the connection, or forces it closed.

The library installs no signal handlers. Call `stop()` and `disconnect()` yourself.
