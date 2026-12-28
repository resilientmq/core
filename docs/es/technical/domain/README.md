---
id: DOM
status: draft
origin: code
sourceOfTruth: code
---

# Modelo de dominio

Los conceptos con los que trabaja la biblioteca. Los términos se definen en el [glosario](./glossary.md).

![Modelo de dominio](./domain-model.svg)

## Estados del inbox

![Estados de un registro del inbox](./entity-states/inbox.svg)

## Estados del outbox

![Estados de un registro del outbox](./entity-states/outbox.svg)

El nombre del estado reservado lo elige el store.

## Reglas de negocio

| ID | Regla | Entidades | Fuente |
| --- | --- | --- | --- |
| RN-001 | La entrega es al menos una vez: un handler puede volver a ejecutarse y una fila del outbox puede volver a publicarse | Evento | `src/resilience/resilient-event-publisher.ts:224` |
| RN-002 | Con store, la entrega se confirma después de escribir `DONE` o `ERROR` | Entrega, Registro de inbox | `src/resilience/resilient-event-consume-processor.ts:345` |
| RN-003 | Con cola de mensajes muertos, RabbitMQ confirma el mensaje muerto antes de confirmar el original | Entrega | `src/resilience/resilient-event-consume-processor.ts:503` |
| RN-004 | Solo el token de fencing vigente puede escribir el resultado de una reserva | Lease | `src/types/resilience/event-store.ts:139` |
| RN-005 | Un lease no se renueva. `processingLeaseMs` supera a `processingTimeoutMs`; con store, `outboxLeaseMs` supera el doble de `confirmTimeoutMs` | Lease | `src/resilience/resilient-consumer.ts:317` |
| RN-006 | El intento sale de cabeceras que pone RabbitMQ | Entrega | `src/resilience/resilient-event-consume-processor.ts:598` |
| RN-007 | Una publicación solo tiene éxito cuando RabbitMQ la confirma y no la devuelve | Evento | `src/broker/amqp-queue.ts:115` |
