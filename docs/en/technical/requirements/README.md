---
id: REQ
status: draft
origin: code
sourceOfTruth: code
---

# Requirements

- [Vision](./vision.md)
- [Actors](./actors.md)
- [Requirements catalogue](./requirements.md)

## Use cases

<!-- use-cases:start -->

5 use cases, 1 actor.

| ID | Use case | Actor | Package | Requirement | Analysis | Design | Implementation | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | [Consume events](./use-cases/consumeEvents/README.md) | Developer | Consumption | RF-001 | [analysis](./use-cases/consumeEvents/README.md#analysis) | [design](./use-cases/consumeEvents/README.md#design) | [implementation](./use-cases/consumeEvents/README.md#implementation) | draft |
| UC-002 | [Publish an event](./use-cases/publishEvent/README.md) | Developer | Publication | RF-002 | [analysis](./use-cases/publishEvent/README.md#analysis) | [design](./use-cases/publishEvent/README.md#design) | [implementation](./use-cases/publishEvent/README.md#implementation) | draft |
| UC-003 | [Publish pending events](./use-cases/publishPendingEvents/README.md) | Developer | Publication | RF-003 | [analysis](./use-cases/publishPendingEvents/README.md#analysis) | [design](./use-cases/publishPendingEvents/README.md#design) | [implementation](./use-cases/publishPendingEvents/README.md#implementation) | draft |
| UC-004 | [Write an event store](./use-cases/writeEventStore/README.md) | Developer | Persistence | RF-004 | [analysis](./use-cases/writeEventStore/README.md#analysis) | [design](./use-cases/writeEventStore/README.md#design) | [implementation](./use-cases/writeEventStore/README.md#implementation) | draft |
| UC-005 | [Observe the runtime](./use-cases/observeRuntime/README.md) | Developer | Observability | RF-005 | [analysis](./use-cases/observeRuntime/README.md#analysis) | [design](./use-cases/observeRuntime/README.md#design) | [implementation](./use-cases/observeRuntime/README.md#implementation) | draft |

### Use-case diagram

![Use cases](./use-case-overview.svg)

<!-- use-cases:end -->
