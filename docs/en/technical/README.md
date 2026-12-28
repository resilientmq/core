# Technical documentation

How `@resilientmq/core` is built, for whoever changes it. The guides say how to use it.

## Parts

![Parts of the library and what they use](./parts.svg)

| Part | Owns |
| --- | --- |
| `ResilientConsumer` | Configuration checks, topology, recovery of the connection and shutdown |
| `ResilientEventConsumeProcessor` | One delivery: attempt, claim, handler, result and disposition |
| `ResilientEventPublisher` | Confirmed publication, the outbox claims and the pending passes |
| `AmqpQueue` | The `amqplib` connection, the confirm channel and returned messages |
| `EventStore` | A contract only. The package has no database |

## What comes from outside

| Input | How it is checked |
| --- | --- |
| Configuration | Both constructors validate it and throw |
| Message body | Parsed as JSON. No schema is checked: the handler receives what was sent |
| Message headers | The attempt is read from `x-delivery-count` and `x-death` only |
| Store answers | Trusted. Fencing is as strong as the store makes it |

## Where to change each behavior

| Behavior | Source | Tests |
| --- | --- | --- |
| Topology, recovery, shutdown | `src/resilience/resilient-consumer.ts` | `test/unit/resilience/resilient-consumer.test.ts` |
| Attempts, claims, retries, dead letters | `src/resilience/resilient-event-consume-processor.ts` | `test/unit/resilience/resilient-event-consume-processor.test.ts`, `test/unit/resilience/resilient-event-consume-processor-reliability.test.ts` |
| Publication and outbox | `src/resilience/resilient-event-publisher.ts` | `test/unit/resilience/resilient-event-publisher.test.ts`, `test/unit/resilience/resilient-event-publisher-pending-events.test.ts` |
| AMQP transport | `src/broker/amqp-queue.ts` | `test/unit/broker/amqp-queue.test.ts` |
| Store contract | `src/types/resilience/event-store.ts` | `test/integration/persistence.integration.test.ts` |
| Logging and metrics | `src/logger/logger.ts`, `src/metrics/metrics-collector.ts` | `test/unit/logger/logger.test.ts`, `test/unit/metrics/metrics-collector.test.ts` |

## Sections

- [Domain model](./domain/README.md) and [glossary](./domain/glossary.md)
- [Requirements and use cases](./requirements/README.md)
- Decisions: [attempts](./quality/decisions/DEC-001-broker-owned-attempts.md), [leases and fencing](./quality/decisions/DEC-002-leases-and-fencing.md), [at least once](./quality/decisions/DEC-003-at-least-once.md), [store contracts](./quality/decisions/DEC-004-store-contracts.md)
- [Open questions](./quality/open-questions.md)
