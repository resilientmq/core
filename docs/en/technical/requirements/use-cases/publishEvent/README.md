---
id: UC-002
name: publishEvent
title: Publish an event
actor: Developer
package: Publication
status: draft
origin: code
sourceOfTruth: code
requirement: RF-002
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-002 Publish an event

Goal: send one event and know that RabbitMQ has it, or keep it in the outbox.

| Field | Value |
| --- | --- |
| Actor | Developer |
| Level | User goal |
| Evidence | `src/resilience/resilient-event-publisher.ts:63`, `src/resilience/resilient-event-publisher.ts:269` |

## Preconditions

- The destination queue exists, or a queue is bound to the exchange.

## Postconditions

- Success: RabbitMQ confirmed the publication, or the event is saved for later.
- Failure: `publish()` rejects. With a store the event stays in the outbox.

## Main flow

| Step | Actor | System |
| --- | --- | --- |
| 1 | Creates the publisher with a destination | Validates the configuration |
| 2 | Calls `publish(event)` | Saves and claims it when there is a store, publishes it and waits for the confirm |
| 3 | Calls `disconnect()` | Waits for active publications and closes |

## Alternative flows

| ID | Starts at step | Condition | Behaviour | Ends |
| --- | --- | --- | --- | --- |
| A1 | 1 | Invalid configuration | The constructor throws | Ends |
| A2 | 2 | The identity is already published | Resolves without publishing | Step 3 |
| A3 | 2 | `storeOnly` or `instantPublish: false` | Saves only | Step 3 |
| A4 | 2 | The claim is not obtained, or has less than `confirmTimeoutMs` of lease left when it can be sent | Resolves without publishing | Step 3 |
| A5 | 2 | The send fails twice, or the connection cannot be opened | Releases the claim and rejects | Step 3 |

Rules: RN-001, RN-005, RN-007.

## Specification

![Specification of publishEvent](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "publishEvent" as publishEvent {
  state "Developer turn" as ActorTurn
  state configured <<choice>>
  state "Ready" as Ready
  state outcome <<choice>>
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> configured : new
  configured -down[bold]-> Ready : [valid]
  configured -right[dashed]-> [*] : error: [bad option] A1
  Ready -down[bold]-> outcome : publish()
  outcome -up[bold]-> Ready : confirmed
  outcome -up-> Ready : already published A2\nsaved only A3\nnot claimed A4
  outcome -left[dashed]-> Ready : error: send A5
  Ready -down[bold]-> [*] : disconnect()
}
@enduml
```

## Analysis

| Class | Stereotype | Handles | Flows |
| --- | --- | --- | --- |
| `ResilientEventPublisher` | control | Enqueue, claim and publish | A1, A2, A3, A4, A5 |
| `AmqpQueue` | boundary | RabbitMQ | A5 |
| `EventStore` | boundary | Outbox of the application | A2, A3, A4 |

## Design

![Sequence of publishEvent](./sequence.svg)

```plantuml sequence
@startuml
!theme plain
skinparam maxMessageSize 170
skinparam wrapWidth 190
participant "ResilientEventPublisher" as P
participant "EventStore" as S
participant "AmqpQueue" as Q
participant "RabbitMQ" as R
[-> P : new (A1)
[-> P : publish()
opt with store
  P -> S : saveEventIfNotExists()
  note over P, S : published (A2) or saved only (A3): return
  P -> S : claimPublishEvent()
  note over P, S : null: return (A4)
end
P -> Q : publish()
Q -> R : publication
alt confirmed
  R --> Q : confirm
  P -> S : completePublishedEvent()
else second failure (A5)
  P -> S : releasePublishEvent()
  P -->] : error
end
@enduml
```

| Element | Kind | Code target | Flows |
| --- | --- | --- | --- |
| `publish()` | Method | `ResilientEventPublisher` | A2, A3, A4 |
| `publishConfirmed()` | Private method | `ResilientEventPublisher` | A5 |
| `validateConfig()` | Private method | `ResilientEventPublisher` | A1 |

## Implementation

| Element | Location | Verified |
| --- | --- | --- |
| `publish` | `src/resilience/resilient-event-publisher.ts:63` | read |
| `publishClaim` | `src/resilience/resilient-event-publisher.ts:224` | read |
| `publishConfirmed` | `src/resilience/resilient-event-publisher.ts:269` | read |
| `leavesChannelUsable` | `src/resilience/resilient-event-publisher.ts:328` | read |
| `publishRaw` | `src/broker/amqp-queue.ts:115` | read |

## Tests

| Test | Covers | Location | Result |
| --- | --- | --- | --- |
| TC-007 A destination is required | A1 | `test/unit/resilience/resilient-event-publisher.test.ts:22` | passed |
| TC-008 A published identity is not sent again | A2 | `test/unit/resilience/resilient-event-publisher.test.ts:86` | passed |
| TC-009 `storeOnly` needs a store | A3 | `test/unit/resilience/resilient-event-publisher.test.ts:181` | passed |
| TC-010 Claim and completion | A4 | `test/unit/resilience/resilient-event-publisher.test.ts:73` | passed |
| TC-011 A failed claim is released | A5 | `test/unit/resilience/resilient-event-publisher.test.ts:125` | passed |
