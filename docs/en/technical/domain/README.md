---
id: DOM
status: draft
origin: code
sourceOfTruth: code
---

# Domain model

The concepts the library works with. Terms are defined in the [glossary](./glossary.md).

![Domain model](./domain-model.svg)

## Inbox states

![States of an inbox record](./entity-states/inbox.svg)

## Outbox states

![States of an outbox record](./entity-states/outbox.svg)

The name of the claimed state is chosen by the store.

## Business rules

| ID | Rule | Entities | Source |
| --- | --- | --- | --- |
| RN-001 | Delivery is at least once: a handler can run again and an outbox row can be published again | Event | `src/resilience/resilient-event-publisher.ts:224` |
| RN-002 | With a store, the delivery is acknowledged after `DONE` or `ERROR` is written | Delivery, Inbox record | `src/resilience/resilient-event-consume-processor.ts:345` |
| RN-003 | With a dead-letter queue, RabbitMQ confirms the dead letter before the original is acknowledged | Delivery | `src/resilience/resilient-event-consume-processor.ts:503` |
| RN-004 | Only the current fencing token may write the result of a claim | Lease | `src/types/resilience/event-store.ts:139` |
| RN-005 | A lease is not renewed. `processingLeaseMs` exceeds `processingTimeoutMs`; with a store, `outboxLeaseMs` exceeds twice `confirmTimeoutMs` | Lease | `src/resilience/resilient-consumer.ts:317` |
| RN-006 | The attempt comes from headers that RabbitMQ sets | Delivery | `src/resilience/resilient-event-consume-processor.ts:598` |
| RN-007 | A publication succeeds only when RabbitMQ confirms it and does not return it | Event | `src/broker/amqp-queue.ts:115` |
