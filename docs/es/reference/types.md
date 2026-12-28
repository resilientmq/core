---
title: Tipos y enumerados
summary: Mensajes, propiedades, estados y el resto de tipos exportados.
order: 40
---

## `EventMessage<T>`

| Campo | Tipo | Notas |
|---|---|---|
| `messageId` | `string` | Obligatorio. Identidad del evento |
| `type` | `string` | Elige el manejador |
| `payload` | `T` | Se envía como JSON |
| `status` | `string` | Lo fija la librería |
| `routingKey` | `string` | Clave de enrutamiento para un exchange |
| `properties` | `EventProperties` | Propiedades AMQP |

Un mensaje recibido sin `messageId` usa la cabecera `x-message-id`; si no, un hash SHA-256 del exchange, la clave de enrutamiento y el cuerpo.

## `EventProperties`

`contentType`, `contentEncoding`, `headers`, `deliveryMode`, `priority`, `correlationId`, `replyTo`, `expiration`, `messageId`, `timestamp`, `type`, `userId`, `appId`.

## Enumerados

| `EventConsumeStatus` | Valor |
|---|---|
| `RECEIVED` | `RECEIVED` |
| `PROCESSING` | `PROCESSING` |
| `DONE` | `DONE` |
| `ERROR` | `ERROR` |
| `RETRY` | `RETRY` |

| `EventPublishStatus` | Valor |
|---|---|
| `PENDING` | `PENDING_PUBLICATION` |
| `PUBLISHED` | `PUBLISHED` |
| `ERROR` | `PUBLICATION_ERROR` |

## Otros tipos exportados

| Grupo | Tipos |
|---|---|
| Configuración | `ResilientConsumerConfig`, `ResilientPublisherConfig`, `RabbitMQResilientProcessorConfig`, `ExchangeConfig`, `QueueBinding`, `RetryQueueConfig`, `ProcessPendingEventsOptions` |
| Manejo | `EventProcessConfig`, `EventProcessingContext`, `EventControl`, `ResilientEventHooks`, `Middleware` |
| Transporte | `MessageQueue`, `PublishOptions`, `RawMessageDelivery`, `DeliveryDisposition`, `MessageQueueDisconnect` |
| Almacén | Ver [Almacén de eventos](page:reference/event-store) |
| Registro y métricas | `LogLevel`, `MetricsSink`, `ResilienceMetricEvent`, `ResilienceMetricEventName`, `ResilientMQMetrics` |

`Middleware` es `(event, next) => Promise<void>`.
