---
title: Types and enums
summary: Messages, properties, statuses and the other exported types.
order: 40
---

## `EventMessage<T>`

| Field | Type | Notes |
|---|---|---|
| `messageId` | `string` | Required. Identity of the event |
| `type` | `string` | Chooses the handler |
| `payload` | `T` | Sent as JSON |
| `status` | `string` | Set by the library |
| `routingKey` | `string` | Routing key for an exchange |
| `properties` | `EventProperties` | AMQP properties |

A received message without `messageId` uses the `x-message-id` header, else a SHA-256 hash of the exchange, routing key and body.

## `EventProperties`

`contentType`, `contentEncoding`, `headers`, `deliveryMode`, `priority`, `correlationId`, `replyTo`, `expiration`, `messageId`, `timestamp`, `type`, `userId`, `appId`.

## Enums

| `EventConsumeStatus` | Value |
|---|---|
| `RECEIVED` | `RECEIVED` |
| `PROCESSING` | `PROCESSING` |
| `DONE` | `DONE` |
| `ERROR` | `ERROR` |
| `RETRY` | `RETRY` |

| `EventPublishStatus` | Value |
|---|---|
| `PENDING` | `PENDING_PUBLICATION` |
| `PUBLISHED` | `PUBLISHED` |
| `ERROR` | `PUBLICATION_ERROR` |

## Other exported types

| Group | Types |
|---|---|
| Configuration | `ResilientConsumerConfig`, `ResilientPublisherConfig`, `RabbitMQResilientProcessorConfig`, `ExchangeConfig`, `QueueBinding`, `RetryQueueConfig`, `ProcessPendingEventsOptions` |
| Handling | `EventProcessConfig`, `EventProcessingContext`, `EventControl`, `ResilientEventHooks`, `Middleware` |
| Transport | `MessageQueue`, `PublishOptions`, `RawMessageDelivery`, `DeliveryDisposition`, `MessageQueueDisconnect` |
| Store | See [Event store](page:reference/event-store) |
| Logging and metrics | `LogLevel`, `MetricsSink`, `ResilienceMetricEvent`, `ResilienceMetricEventName`, `ResilientMQMetrics` |

`Middleware` is `(event, next) => Promise<void>`.
