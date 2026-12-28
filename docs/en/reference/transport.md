---
title: Transport, processor and helpers
summary: AmqpQueue, ResilientEventConsumeProcessor, applyMiddleware and IgnoredEventError.
order: 50
---

Most applications need only the consumer and the publisher. These are exported too.

## `AmqpQueue`

`new AmqpQueue(connection)` implements `MessageQueue`.

| Member | Description |
|---|---|
| `connect(prefetch = 1)` | Opens a connection and a confirm channel |
| `publish(queue, event, options?)` | Publishes `event.payload` as JSON and waits for the confirm |
| `publishRaw(queue, content, properties?, options?)` | Publishes a `Buffer` as it is |
| `consume(queue, onMessage)` | JSON events. Acknowledges on success, rejects on any error |
| `consumeRaw(queue, onMessage)` | Raw deliveries. Return `'ack'`, `'reject'` or `'requeue'`. A thrown error requeues. A cancellation by RabbitMQ is reported to `onDisconnect` as a channel failure |
| `onDisconnect(listener)` | Listens for failures. Returns a function that removes the listener |
| `cancelAllConsumers()` | Cancels consumers |
| `waitForProcessing(timeoutMs = 10000)` | Waits for running handlers. Returns `boolean` |
| `disconnect(timeoutMs = 10000)` | Cancels, waits and closes |
| `close()` | The same as `disconnect()` |
| `forceClose()` | Closes at once and fails pending publications |
| `connection`, `channel` | The `amqplib` objects. Throw when not connected |
| `closed`, `prefetchCount`, `processingMessages`, `pendingAcks` | State |

`PublishOptions` has `exchange`, `routingKey` and `confirmTimeoutMs` (default 10000). With `exchange`, the queue argument is not used for routing.

## `ResilientEventConsumeProcessor`

The class that the consumer uses for each delivery. `new ResilientEventConsumeProcessor(config)` takes a `RabbitMQResilientProcessorConfig`: the consumer options plus `broker`, and optionally `resolvedServiceId` and `instanceId`. It does not validate them.

| Member | Description |
|---|---|
| `processRaw(delivery)` | Parses and processes a `RawMessageDelivery`. Returns a `DeliveryDisposition` |
| `process(event, delivery?)` | Processes a decoded event |
| `getDeliveryAttempt(delivery)` | The attempt number |
| `abortActive()` | Aborts running handlers |

## `applyMiddleware`

`applyMiddleware(middlewares, event, handler)` runs the chain.

## `IgnoredEventError`

`new IgnoredEventError(message?)`. Its name is `IgnoredEventError` and its default message is `Event ignored by business logic`.
