---
title: Publisher
summary: Every option, default and method of ResilientEventPublisher.
order: 20
---

`new ResilientEventPublisher(config: ResilientPublisherConfig)` validates the configuration. It connects on the first publication.

## Options

| Option | Default | Description |
|---|---|---|
| `connection` | required | AMQP URI, or an `amqplib` connect object |
| `queue` | none | Destination queue |
| `exchange` | none | Destination exchange. It is declared before use. With `queue` also set, the exchange is used |
| `serviceId` | queue or exchange name | Identity of the service for outbox claims |
| `instantPublish` | `true` | `false` means save only. It needs a `store` with `claimPendingEvents` |
| `store` | none | Outbox store |
| `maxConcurrentPublishes` | 100 | Publications without a confirm at the same time. Positive integer |
| `confirmTimeoutMs` | 10000 | Time limit of each confirm. Positive |
| `outboxLeaseMs` | 30000 | Lease of a claim. With a store it must be more than twice `confirmTimeoutMs` |
| `outboxRetryDelayMs` | 5000 | Wait before a failed event can be claimed again. 0 or more |
| `pendingEventsCheckIntervalMs` | none | Automatic pending pass. Only with `instantPublish: false`. Positive integer |
| `pendingEventsBatchSize` | 100 | Events claimed at a time. Positive integer |
| `pendingEventsMaxPublishesPerSecond` | no limit | Rate limit of a pass. Positive integer |
| `pendingEventsMaxConcurrentPublishes` | `maxConcurrentPublishes` | Capped by `maxConcurrentPublishes`. Positive integer |
| `shutdownTimeoutMs` | 30000 | Time limit of `disconnect()` |
| `metricsSink` | none | Receives metric events |
| `metricsEnabled` | `false` | Keeps counters for `getMetrics()` |

At least one of `queue` and `exchange` is required.

## Methods

| Member | Description |
|---|---|
| `publish(event, {storeOnly?})` | Publishes or saves the event. See [Publish with an outbox](page:guides/publish-with-an-outbox). `storeOnly` without a store throws |
| `processPendingEvents(options?)` | Claims and publishes pending events until a batch is not full. Options: `batchSize`, `maxPublishesPerSecond`, `maxConcurrentPublishes`. A claim with less than `confirmTimeoutMs` of lease left at its turn is not sent and stays for a later claim. A call during a pass returns that pass. Failed publications are logged, not thrown |
| `disconnect()` | Drains and closes. You can publish again later, but the automatic pass does not restart |
| `stopPendingEventsCheck()` | Stops the automatic pass |
| `isConnected()` | Whether the confirm channel is open |
| `getMetrics()` | `ResilientMQMetrics`, or `undefined` without `metricsEnabled` |

The automatic pass starts in the constructor and keeps the process alive until you stop it.

## What is sent

The body is `event.payload` as JSON. `messageId` and `type` become AMQP properties, and also the headers `x-message-id` and `x-event-type`. `event.properties` is applied. These headers are added too: `x-resilientmq-service-id`, `x-resilientmq-instance-id` and `x-resilientmq-publication-id`. No `contentType` is set unless you set it.

The routing key of an exchange publication is `event.routingKey`, else `exchange.routingKey`, else `''`.

A send that fails is tried once more. A failure to open the first connection is not retried. The connection is replaced first, except when the failure concerns only that message: an unroutable return, a negative confirmation or a payload that cannot be serialized.
