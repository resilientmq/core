---
title: Escribir un almacén de eventos
summary: Qué debe garantizar cada método de un almacén.
order: 40
---

Implementa `ConsumerEventStore` para el inbox y `PublisherEventStore` o `DistributedPublisherEventStore` para el outbox. Los tipos están en la [referencia del almacén de eventos](page:reference/event-store). Haz cada operación como una transacción o una sentencia de comparar y asignar.

| Método | Qué debe garantizar |
|---|---|
| `claimConsumeEvent` | Insertar el evento, o tomar un lease vencido o reintentable, de forma atómica. Devolver `completed` para `DONE` y `ERROR`, y `busy` para un lease vivo |
| `transitionConsumeEvent` | Cambiar la fila solo mientras `serviceId`, `instanceId` y `fencingToken` la sigan poseyendo. Devolver `false` en otro caso |
| `saveEventIfNotExists` | Insertar una vez por identidad. Devolver `false` si ya existe |
| `claimPublishEvent` | Tomar un evento pendiente, fallido o vencido, y devolverlo en el claim tal como está guardado. Devolver `null` si no se puede |
| `claimPendingEvents` | Tomar hasta `limit` eventos que ninguna otra réplica reciba |
| `completePublishedEvent` | Marcar `PUBLISHED` solo para la reclamación vigente |
| `releasePublishEvent` | Marcar `PUBLICATION_ERROR` y guardar `nextAttemptAt`, solo para la reclamación vigente |
| `getEvent` | Devolver el evento con su `status`. El publicador lo usa para detectar duplicados ya publicados |

El consumidor llama a `getEvent` con el id de mensaje `__resilientmq_health__` al arrancar, para comprobar el almacén.

El publicador necesita `saveEventIfNotExists`, `claimPublishEvent`, `completePublishedEvent` y `releasePublishEvent`. El modo diferido necesita además `claimPendingEvents`. El consumidor necesita `claimConsumeEvent` y `transitionConsumeEvent`. Con un almacén sin ellos, el constructor lanza un error.
