---
title: Consumer
summary: Every option, default and method of ResilientConsumer.
order: 10
---

`new ResilientConsumer(config: ResilientConsumerConfig)` validates the configuration. It does not connect.

## Options

| Option | Default | Description |
|---|---|---|
| `connection` | required | AMQP URI, or an `amqplib` connect object |
| `consumeQueue.queue` | required | Name of the queue |
| `consumeQueue.options` | none | `amqplib` queue options |
| `consumeQueue.exchanges` | none | List of `ExchangeConfig`. Each is declared and bound with its `routingKey`, or `''` |
| `eventsToProcess` | required, not empty | List of `{type, handler}`. With a repeated type, the last one wins |
| `serviceId` | queue name | Stable identity of the service for the inbox |
| `retryQueue` | none | `queue`, `options`, `exchange`, `ttlMs` (default 5000, integer of 0 or more), `maxAttempts` (default 3, positive integer) |
| `deadLetterQueue` | none | `queue`, `options`, `exchange` |
| `prefetch` | 1 | Unacknowledged deliveries. Non-negative integer. 0 means no limit |
| `singleActiveConsumer` | not set | Sets `x-single-active-consumer` on the main queue |
| `ignoreUnknownEvents` | `true` | Acknowledge unknown types without a claim |
| `store` | none | Inbox store |
| `events` | none | Hooks, see below |
| `middleware` | none | List of `Middleware`, run in order around the handler |
| `processingTimeoutMs` | 300000 | Time limit of a handler and its middleware |
| `processingLeaseMs` | 330000 | Inbox lease. Must be larger than `processingTimeoutMs` |
| `storeConnectionRetries` | 3 | Attempts of the store check at start. Positive integer |
| `storeConnectionRetryDelayMs` | 1000 | Delay between those attempts, before a requeue when a delivery cannot be processed or, without a `retryQueue`, its dead letter cannot be published, and between retries of a claim or completion write |
| `reconnectDelayMs` | 250 | First recovery delay |
| `reconnectMaxDelayMs` | 30000 | Largest recovery delay. Not less than `reconnectDelayMs` |
| `shutdownTimeoutMs` | 30000 | Time limit of `stop()`, including the wait for aborted handlers |
| `metricsSink` | none | Receives metric events |
| `metricsEnabled` | `false` | Keeps counters for `getMetrics()` |

The `exchange` of `retryQueue` and `deadLetterQueue` is an `ExchangeConfig`: `name`, `type` (`direct`, `topic`, `fanout` or `headers`), `routingKey` and `options`.

## Methods

| Member | Description |
|---|---|
| `start()` | Checks the store, connects, declares the topology and consumes. Calls during a start share it. Does nothing when already started |
| `stop()` | Stops. See [Connection and shutdown](page:concepts/connection-and-shutdown) |
| `getMetrics()` | `ResilientMQMetrics`, or `undefined` without `metricsEnabled` |
| `processingCount` | Deliveries being processed now |

## Handler context

`handler(event, context)` receives an `EventProcessingContext`:

| Field | Description |
|---|---|
| `signal` | Aborted on timeout, shutdown or a lost connection |
| `attempt` | Attempt number, from 1 |
| `serviceId` | SHA-256 hash that identifies the service and queue |
| `instanceId` | Random id of this consumer object |
| `deliveryId` | Random id of this execution |
| `redelivered` | The redelivery flag of RabbitMQ |
| `fencingToken` | Token of the claim. Without a store it is a random id |

## Hooks

| Hook | When it runs |
|---|---|
| `onEventStart(event, control)` | After the claim, before the middleware. Set `control.skipEvent = true` to finish the event without the handler. If it throws, the attempt fails |
| `onSuccess(event)` | After the event is recorded as done, including `IgnoredEventError` |
| `onError(event, error)` | After a failed attempt. Not on an abort, and not for a body that is not JSON |

Errors of `onSuccess` and `onError` are logged and ignored.
