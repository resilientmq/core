---
id: UC-003
name: publishPendingEvents
title: Publish pending events
actor: Developer
package: Publication
status: draft
origin: code
sourceOfTruth: code
requirement: RF-003
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-003 Publish pending events

Goal: publish what the outbox holds, from one or several replicas.

| Field | Value |
| --- | --- |
| Actor | Developer |
| Level | User goal |
| Evidence | `src/resilience/resilient-event-publisher.ts:103`, `src/resilience/resilient-event-publisher.ts:152`, `src/resilience/resilient-event-publisher.ts:354` |

## Preconditions

- The store has `claimPendingEvents`, `completePublishedEvent` and `releasePublishEvent`.

## Postconditions

- Success: each claimed event is confirmed and marked as published.
- Failure: the failed event is released and can be claimed again later.

## Main flow

| Step | Actor | System |
| --- | --- | --- |
| 1 | Calls `processPendingEvents()`, or sets `pendingEventsCheckIntervalMs` | Claims a batch |
| 2 | Waits for the pass | Publishes the batch with bounded concurrency and rate, and claims the next one while batches are full |

## Alternative flows

| ID | Starts at step | Condition | Behaviour | Ends |
| --- | --- | --- | --- | --- |
| A1 | 1 | The store lacks a method | The pass rejects | Ends |
| A2 | 2 | A publication fails | Releases it with `nextAttemptAt`, logs and continues | Step 2 |
| A3 | 2 | The claim was lost when the confirm arrives | Logs an error; the event may be published again | Step 2 |
| A4 | 2 | `disconnect()` during the pass | Takes no more claims | Ends |
| A5 | 2 | A claim has less than `confirmTimeoutMs` of lease left at its turn | Does not send it; it is claimed again after the lease expires. The pass ends if a whole batch is like that | Step 2 |

Rules: RN-001, RN-004, RN-005.

## Specification

![Specification of publishPendingEvents](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "publishPendingEvents" as publishPendingEvents {
  state "Developer turn" as ActorTurn
  state claim <<choice>>
  state "Publishing a batch" as Batch
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> claim : processPendingEvents()
  claim -down[bold]-> Batch : [events claimed]
  claim -right[dashed]-> [*] : error: [missing method] A1
  state more <<choice>>
  Batch -down[bold]-> more
  more -up[bold]-> claim : [full]
  Batch -left[dashed]-> Batch : error: publication A2\nerror: claim lost A3\nerror: lease too short A5
  Batch -right[dotted]-> [*] : cancel disconnect() A4
  more -down[bold]-> [*] : [last]
}
@enduml
```

## Analysis

| Class | Stereotype | Handles | Flows |
| --- | --- | --- | --- |
| `ResilientEventPublisher` | control | The pass | A1, A2, A3, A4, A5 |
| `EventStore` | boundary | Claims of the outbox | A1, A3 |

## Design

![Sequence of publishPendingEvents](./sequence.svg)

```plantuml sequence
@startuml
!theme plain
skinparam maxMessageSize 170
skinparam wrapWidth 190
participant "ResilientEventPublisher" as P
participant "EventStore" as S
participant "RabbitMQ" as R
[-> P : processPendingEvents() (A1)
loop while batches are full
  P -> S : claimPendingEvents()
  loop each claim with lease left (else A5)
    P -> R : publication
    alt confirmed
      P -> S : completePublishedEvent()
      note over P, S : false: claim lost (A3)
    else failure (A2)
      P -> S : releasePublishEvent()
    end
  end
end
note over P : disconnect() stops the loop (A4)
@enduml
```

| Element | Kind | Code target | Flows |
| --- | --- | --- | --- |
| `processPendingEvents()` | Method | `ResilientEventPublisher` | A1, A4 |
| `publishClaim()` | Private method | `ResilientEventPublisher` | A2, A3 |
| `hasLeaseTime()` | Private method | `ResilientEventPublisher` | A5 |

## Implementation

| Element | Location | Verified |
| --- | --- | --- |
| `processPendingEventsInternal` | `src/resilience/resilient-event-publisher.ts:152` | read |
| `publishClaim` | `src/resilience/resilient-event-publisher.ts:220` | read |
| `startPendingEventsCheck` | `src/resilience/resilient-event-publisher.ts:354` | read |
| `disconnectInternal` | `src/resilience/resilient-event-publisher.ts:122` | read |

## Tests

| Test | Covers | Location | Result |
| --- | --- | --- | --- |
| TC-012 Deferred mode needs the fenced methods | A1 | `test/unit/resilience/resilient-event-publisher.test.ts:157` | passed |
| TC-013 A failed row is released | A2 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:75` | passed |
| TC-014 A stale completion is rejected by the contract | A3 | `test/unit/resilience/consumer-graceful-shutdown-preservation.test.ts:5` | passed |
| TC-015 One shared pass per process | A4 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:100` | passed |
| TC-024 A claim without time left is not sent | A5 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:140` | passed |
| TC-025 An expired claim is not sent twice | A5 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:110` | passed |
