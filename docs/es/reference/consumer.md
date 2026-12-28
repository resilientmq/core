---
title: Consumidor
summary: Todas las opciones, valores por defecto y métodos de ResilientConsumer.
order: 10
---

`new ResilientConsumer(config: ResilientConsumerConfig)` valida la configuración. No se conecta.

## Opciones

| Opción | Por defecto | Descripción |
|---|---|---|
| `connection` | obligatoria | URI AMQP u objeto de conexión de `amqplib` |
| `consumeQueue.queue` | obligatoria | Nombre de la cola |
| `consumeQueue.options` | ninguno | Opciones de cola de `amqplib` |
| `consumeQueue.exchanges` | ninguno | Lista de `ExchangeConfig`. Cada uno se declara y se enlaza con su `routingKey`, o `''` |
| `eventsToProcess` | obligatoria, no vacía | Lista de `{type, handler}`. Con un tipo repetido gana el último |
| `serviceId` | nombre de la cola | Identidad estable del servicio para el inbox |
| `retryQueue` | ninguna | `queue`, `options`, `exchange`, `ttlMs` (5000 por defecto, entero de 0 o más), `maxAttempts` (3 por defecto, entero positivo) |
| `deadLetterQueue` | ninguna | `queue`, `options`, `exchange` |
| `prefetch` | 1 | Entregas sin confirmar. Entero no negativo. 0 significa sin límite |
| `singleActiveConsumer` | sin fijar | Fija `x-single-active-consumer` en la cola principal |
| `ignoreUnknownEvents` | `true` | Confirmar tipos desconocidos sin reclamarlos |
| `store` | ninguno | Almacén del inbox |
| `events` | ninguno | Hooks, ver abajo |
| `middleware` | ninguno | Lista de `Middleware`, ejecutados en orden alrededor del manejador |
| `processingTimeoutMs` | 300000 | Tiempo límite de un manejador y su middleware |
| `processingLeaseMs` | 330000 | Lease del inbox. Debe ser mayor que `processingTimeoutMs` |
| `storeConnectionRetries` | 3 | Intentos de la comprobación del almacén al arrancar. Entero positivo |
| `storeConnectionRetryDelayMs` | 1000 | Espera entre esos intentos, antes de reencolar cuando no se puede procesar una entrega o, sin `retryQueue`, no se puede publicar su mensaje muerto y entre reintentos de una reclamación o de la anotación de la finalización |
| `reconnectDelayMs` | 250 | Primera espera de recuperación |
| `reconnectMaxDelayMs` | 30000 | Espera máxima de recuperación. No menor que `reconnectDelayMs` |
| `shutdownTimeoutMs` | 30000 | Tiempo límite de `stop()`, incluida la espera de los manejadores abortados |
| `metricsSink` | ninguno | Recibe eventos de métrica |
| `metricsEnabled` | `false` | Mantiene contadores para `getMetrics()` |

El `exchange` de `retryQueue` y `deadLetterQueue` es un `ExchangeConfig`: `name`, `type` (`direct`, `topic`, `fanout` o `headers`), `routingKey` y `options`.

## Métodos

| Miembro | Descripción |
|---|---|
| `start()` | Comprueba el almacén, se conecta, declara la topología y consume. Las llamadas durante un arranque lo comparten. No hace nada si ya está arrancado |
| `stop()` | Se detiene. Consulta [Conexión y parada](page:concepts/connection-and-shutdown) |
| `getMetrics()` | `ResilientMQMetrics`, o `undefined` sin `metricsEnabled` |
| `processingCount` | Entregas en proceso ahora |

## Contexto del manejador

`handler(event, context)` recibe un `EventProcessingContext`:

| Campo | Descripción |
|---|---|
| `signal` | Se aborta por tiempo agotado, parada o conexión perdida |
| `attempt` | Número de intento, desde 1 |
| `serviceId` | Hash SHA-256 que identifica el servicio y la cola |
| `instanceId` | Id aleatorio de este objeto consumidor |
| `deliveryId` | Id aleatorio de esta ejecución |
| `redelivered` | Marca de reentrega de RabbitMQ |
| `fencingToken` | Token de la reclamación. Sin almacén es un id aleatorio |

## Hooks

| Hook | Cuándo se ejecuta |
|---|---|
| `onEventStart(event, control)` | Tras la reclamación, antes del middleware. Pon `control.skipEvent = true` para terminar el evento sin el manejador. Si lanza, el intento falla |
| `onSuccess(event)` | Después de anotar el evento como hecho, también con `IgnoredEventError` |
| `onError(event, error)` | Tras un intento fallido. No con un aborto ni con un cuerpo que no sea JSON |

Los errores de `onSuccess` y `onError` se registran y se ignoran.
