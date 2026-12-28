---
id: UC-004
name: writeEventStore
title: Write an event store
actor: Developer
package: Persistence
status: draft
origin: code
sourceOfTruth: code
requirement: RF-004
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-004 Write an event store

Goal: give the library an inbox and an outbox on a database it does not know.

| Field | Value |
| --- | --- |
| Actor | Developer |
| Level | User goal |
| Evidence | `src/types/resilience/event-store.ts:108`, `src/types/resilience/event-store.ts:158`, `src/resilience/resilient-consumer.ts:247` |

## Preconditions

- The database offers atomic operations.

## Postconditions

- Success: the consumer and the publisher accept the store and use it.
- Failure: a constructor or `start()` fails.

## Main flow

| Step | Actor | System |
| --- | --- | --- |
| 1 | Implements the methods of the contract | The types check the signatures |
| 2 | Passes the store to a consumer or publisher | Checks that the atomic methods exist |
| 3 | Starts the consumer | Reads the health event, then claims and transitions records |

## Alternative flows

| ID | Starts at step | Condition | Behaviour | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | An atomic method is missing | The constructor throws | Ends |
| A2 | 3 | The health read fails on every attempt | `start()` rejects | Ends |
| A3 | 3 | A transition returns `false` | The delivery is requeued | Step 3 |

Rules: RN-004, RN-005.

## Specification

![Specification of writeEventStore](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "writeEventStore" as writeEventStore {
  state "Developer turn" as ActorTurn
  state complete <<choice>>
  state "Accepted" as Accepted
  state health <<choice>>
  state "In use" as InUse
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> complete : new ...({store})
  complete -down[bold]-> Accepted : [complete]
  complete -right[dashed]-> [*] : error: [missing] A1
  Accepted -down[bold]-> health : start()
  health -down[bold]-> InUse : [read works]
  health -right[dashed]-> [*] : error: A2
  InUse -right[dashed]-> InUse : error: false A3
  InUse -down[bold]-> [*]
}
@enduml
```

## Analysis

| Class | Stereotype | Handles | Flows |
| --- | --- | --- | --- |
| `EventStore` | boundary | The database of the application | A2, A3 |
| `ResilientConsumer` | control | Checks and health read | A1, A2 |

## Design

| Element | Kind | Code target | Flows |
| --- | --- | --- | --- |
| `ConsumerEventStore` | Type | `EventStore` | A1 |
| `PublisherEventStore`, `DistributedPublisherEventStore` | Types | `EventStore` | A1 |
| `checkStoreConnection()` | Private method | `ResilientConsumer` | A2 |
| `transition()` | Private method | `ResilientEventConsumeProcessor` | A3 |

## Implementation

| Element | Location | Verified |
| --- | --- | --- |
| `EventStore` | `src/types/resilience/event-store.ts:108` | read |
| `ConsumerEventStore` | `src/types/resilience/event-store.ts:158` | read |
| `checkStoreConnection` | `src/resilience/resilient-consumer.ts:247` | read |
| `transition` | `src/resilience/resilient-event-consume-processor.ts:397` | read |

## Tests

| Test | Covers | Location | Result |
| --- | --- | --- | --- |
| TC-016 A store without atomic methods is rejected | A1 | `test/unit/resilience/resilient-event-publisher.test.ts:168` | passed |
| TC-017 The health read is bounded | A2 | `test/unit/resilience/resilient-consumer.test.ts:68` | passed |
| TC-018 A lost fence requeues | A3 | `test/unit/resilience/resilient-event-consume-processor.test.ts:118` | passed |
