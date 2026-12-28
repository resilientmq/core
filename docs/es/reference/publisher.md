---
title: Publicador
summary: Todas las opciones, valores por defecto y métodos de ResilientEventPublisher.
order: 20
---

`new ResilientEventPublisher(config: ResilientPublisherConfig)` valida la configuración. Se conecta en la primera publicación.

## Opciones

| Opción | Por defecto | Descripción |
|---|---|---|
| `connection` | obligatoria | URI AMQP u objeto de conexión de `amqplib` |
| `queue` | ninguna | Cola de destino |
| `exchange` | ninguno | Exchange de destino. Se declara antes de usarlo. Si también hay `queue`, se usa el exchange |
| `serviceId` | nombre de la cola o del exchange | Identidad del servicio para las reclamaciones del outbox |
| `instantPublish` | `true` | `false` significa solo guardar. Necesita un `store` con `claimPendingEvents` |
| `store` | ninguno | Almacén del outbox |
| `maxConcurrentPublishes` | 100 | Publicaciones sin confirmar a la vez. Entero positivo |
| `confirmTimeoutMs` | 10000 | Tiempo límite de cada confirmación. Positivo |
| `outboxLeaseMs` | 30000 | Lease de una reclamación. Con almacén debe superar el doble de `confirmTimeoutMs` |
| `outboxRetryDelayMs` | 5000 | Espera antes de volver a reclamar un evento fallido. 0 o más |
| `pendingEventsCheckIntervalMs` | ninguno | Pasada automática de pendientes. Solo con `instantPublish: false`. Entero positivo |
| `pendingEventsBatchSize` | 100 | Eventos reclamados de una vez. Entero positivo |
| `pendingEventsMaxPublishesPerSecond` | sin límite | Límite de ritmo de una pasada. Entero positivo |
| `pendingEventsMaxConcurrentPublishes` | `maxConcurrentPublishes` | Limitado por `maxConcurrentPublishes`. Entero positivo |
| `shutdownTimeoutMs` | 30000 | Tiempo límite de `disconnect()` |
| `metricsSink` | ninguno | Recibe eventos de métrica |
| `metricsEnabled` | `false` | Mantiene contadores para `getMetrics()` |

Hace falta al menos `queue` o `exchange`.

## Métodos

| Miembro | Descripción |
|---|---|
| `publish(event, {storeOnly?})` | Publica o guarda el evento. Consulta [Publicar con un outbox](page:guides/publish-with-an-outbox). `storeOnly` sin almacén lanza un error |
| `processPendingEvents(options?)` | Reclama y publica pendientes hasta que un lote no esté lleno. Opciones: `batchSize`, `maxPublishesPerSecond`, `maxConcurrentPublishes`. Una reclamación a cuyo lease le queda menos de `confirmTimeoutMs` en su turno no se envía y queda para una reclamación posterior. Una llamada durante una pasada devuelve esa pasada. Las publicaciones fallidas se registran, no se lanzan |
| `disconnect()` | Vacía y cierra. Se puede volver a publicar después, pero la pasada automática no se reinicia |
| `stopPendingEventsCheck()` | Detiene la pasada automática |
| `isConnected()` | Si el canal de confirmaciones está abierto |
| `getMetrics()` | `ResilientMQMetrics`, o `undefined` sin `metricsEnabled` |

La pasada automática empieza en el constructor y mantiene vivo el proceso hasta que la detengas.

## Qué se envía

El cuerpo es `event.payload` como JSON. `messageId` y `type` pasan a ser propiedades AMQP y también las cabeceras `x-message-id` y `x-event-type`. Se aplica `event.properties`. Se añaden además estas cabeceras: `x-resilientmq-service-id`, `x-resilientmq-instance-id` y `x-resilientmq-publication-id`. No se fija `contentType` salvo que lo indiques.

La clave de enrutamiento de una publicación a un exchange es `event.routingKey`; si no, `exchange.routingKey`; si no, `''`.

Un envío que falla se intenta una vez más. Un fallo al abrir la primera conexión no se reintenta. Antes se sustituye la conexión, salvo cuando el fallo afecta solo a ese mensaje: una devolución por no enrutable, una confirmación negativa o un cuerpo que no se puede serializar.
