---
title: Errors
summary: The errors that the library throws and what causes them.
order: 70
---

## Configuration

Constructors throw an `Error` that starts with `[Consumer] Configuration error:` or `[Publisher] Configuration error:` and names the option. `BufferedMetricsSink` throws `Metrics buffer capacity must be a positive integer` or `Metrics batch size must be a positive integer`.

## At run time

| Message | Cause |
|---|---|
| `Failed to connect to store after N attempts: …` | The store check of `start()` failed |
| `[AMQP] Prefetch must be a non-negative integer` | `connect()` |
| `[AMQP] Connection is not established` / `[AMQP] Channel is not established` | Used before `connect()` |
| `[AMQP] Cannot publish while the channel is closed` | `publishRaw()` without an open channel |
| `[AMQP] Message … was returned as unroutable` | No queue receives it |
| `[AMQP] Publisher confirm timed out after Nms` | No confirm in time |
| `[AMQP] Publisher confirm timeout must be positive` | Invalid `confirmTimeoutMs` |
| `[AMQP] Channel drain timed out after Nms` / `[AMQP] Channel closed while waiting for drain` | Backpressure |
| `[AMQP] … closed before publication completed` | Connection or channel lost |
| `[AMQP] Consumer of … was cancelled by the broker` | RabbitMQ cancelled the consumer, for example because its queue was deleted. It is logged and handled as a channel loss |
| `[AMQP] Transport force-closed before publication completed` | Forced close |
| `[Publisher] Cannot publish while disconnecting` | `publish()` during `disconnect()` |
| `[Publisher] Publication cancelled by disconnect` | The publication waited for a slot |
| `[Publisher] storeOnly requires a configured store` | No store |
| `[Publisher] Distributed pending processing requires …` | `processPendingEvents()` without the store methods |
| `[Publisher] Lost fencing ownership after confirming …` | The lease expired and another process took the event |

Errors of `amqplib` and of your store pass through.

## Errors passed to handlers and dead letters

A timeout is an error named `ProcessingTimeoutError` with the message `Event processing exceeded Nms`. A body that is not JSON is a `SyntaxError` with `Malformed JSON: …`. Too many attempts is `Maximum delivery attempts (N) exceeded`.
