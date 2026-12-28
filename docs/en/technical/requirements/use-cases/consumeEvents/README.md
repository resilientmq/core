---
id: UC-001
name: consumeEvents
title: Consume events
actor: Developer
package: Consumption
status: draft
origin: code
sourceOfTruth: code
requirement: RF-001
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-001 Consume events

Goal: handle each message of a queue, with delayed retries and a dead-letter queue.

| Field | Value |
| --- | --- |
| Actor | Developer |
| Level | User goal |
| Evidence | `src/resilience/resilient-consumer.ts:45`, `src/resilience/resilient-consumer.ts:69`, `src/resilience/resilient-event-consume-processor.ts:82` |

## Preconditions

- RabbitMQ is reachable.
- A store, when used, is connected.

## Postconditions

- Success: the handler ran and the delivery was acknowledged.
- Failure: the message is retried, moved to the dead-letter queue, requeued or, without that queue, discarded.

## Main flow

| Step | Actor | System |
| --- | --- | --- |
| 1 | Creates the consumer with a queue and handlers | Validates the configuration |
| 2 | Calls `start()` | Checks the store, connects, declares queues and exchanges and consumes |
| 3 | Handles an event | Claims it, runs middleware and handler, records `DONE` and acknowledges |
| 4 | Calls `stop()` | Aborts handlers, cancels the consumer, waits and closes |

## Alternative flows

| ID | Starts at step | Condition | Behaviour | Ends |
| --- | --- | --- | --- | --- |
| A1 | 1 | Invalid configuration | The constructor throws | Ends |
| A2 | 2 | Store check or first connection fails | `start()` rejects | Ends |
| A3 | 3 | The handler fails or times out, attempts are left and there is a retry queue | Records `RETRY` (not after a timeout) and rejects to the retry queue | Step 3 |
| A4 | 3 | The failure is final | Publishes the dead letter, records `ERROR` and acknowledges. If the publication fails, releases the claim and rejects or requeues | Step 3 |
| A5 | 3 | The event is completed or leased by another process | Acknowledges the duplicate, or holds or requeues the delivery | Step 3 |
| A6 | 3 | The connection or channel closes, or RabbitMQ cancels the consumer | Aborts handlers and reconnects with a growing delay | Step 3 |

Rules: RN-001, RN-002, RN-003, RN-005, RN-006.

## Specification

![Specification of consumeEvents](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "consumeEvents" as consumeEvents {
  state "Developer turn" as ActorTurn
  state configured <<choice>>
  state "Created" as Created
  state started <<choice>>
  state "Consuming" as Consuming
  state result <<choice>>
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> configured : new
  configured -down[bold]-> Created : [valid]
  configured -right[dashed]-> [*] : error: [bad option] A1
  Created -down[bold]-> started : start()
  started -down[bold]-> Consuming : [connected]
  started -right[dashed]-> [*] : error: A2
  Consuming -down[bold]-> result : delivery
  result -up[bold]-> Consuming : ack
  result -up[dashed]-> Consuming : duplicate or busy A5\nerror: retry A3\nerror: final A4
  state "Reconnecting" as Reconnecting
  Consuming -right[dashed]-> Reconnecting : error: A6
  Reconnecting -left[bold]-> Consuming
  Consuming -down[bold]-> [*] : stop()
}
@enduml
```

## Analysis

| Class | Stereotype | Handles | Flows |
| --- | --- | --- | --- |
| `ResilientConsumer` | control | Start, stop and recovery | A1, A2, A6 |
| `ResilientEventConsumeProcessor` | control | Each delivery | A3, A4, A5 |
| `AmqpQueue` | boundary | RabbitMQ | A2, A6 |

## Design

![Sequence of consumeEvents](./sequence.svg)

```plantuml sequence
@startuml
!theme plain
skinparam maxMessageSize 170
skinparam wrapWidth 190
participant "RabbitMQ" as R
participant "ResilientConsumer" as C
participant "ResilientEventConsumeProcessor" as P
participant "EventStore" as S
[-> C : new (A1)
[-> C : start() (A2)
C -> R : declare and consume
R -> C : delivery
C -> P : processRaw()
P -> S : claimConsumeEvent()
alt completed or busy (A5)
  P --> C : ack / requeue
else acquired
  P -> P : handler
  alt success
    P -> S : DONE
    P --> C : ack
  else attempts left (A3)
    P -> S : RETRY
    P --> C : reject
  else final (A4)
    P -> R : dead letter
    P -> S : ERROR
    P --> C : ack
  end
end
C -> R : disposition
R -> C : channel closed or consumer cancelled (A6)
@enduml
```

| Element | Kind | Code target | Flows |
| --- | --- | --- | --- |
| `start()` / `stop()` | Method | `ResilientConsumer` | A2 |
| `processRaw()` | Method | `ResilientEventConsumeProcessor` | A3, A4, A5 |
| `recover()` | Private method | `ResilientConsumer` | A6 |
| `validateConfig()` | Private method | `ResilientConsumer` | A1 |

## Implementation

| Element | Location | Verified |
| --- | --- | --- |
| `validateConfig` | `src/resilience/resilient-consumer.ts:317` | read |
| `setupQueuesAndExchanges` | `src/resilience/resilient-consumer.ts:181` | read |
| `recover` | `src/resilience/resilient-consumer.ts:148` | read |
| `stopInternal` | `src/resilience/resilient-consumer.ts:80` | read |
| `process` | `src/resilience/resilient-event-consume-processor.ts:82` | read |
| `claimWhenAvailable` | `src/resilience/resilient-event-consume-processor.ts:308` | read |
| `deadLetterOrDiscard` | `src/resilience/resilient-event-consume-processor.ts:503` | read |
| `runHandler` | `src/resilience/resilient-event-consume-processor.ts:420` | read |

## Tests

| Test | Covers | Location | Result |
| --- | --- | --- | --- |
| TC-001 Configuration is validated | A1 | `test/unit/resilience/resilient-consumer.test.ts:23` | passed |
| TC-002 Start fails without a store | A2 | `test/unit/resilience/resilient-consumer.test.ts:68` | passed |
| TC-003 A failed attempt is rejected | A3 | `test/unit/resilience/resilient-event-consume-processor.test.ts:100` | passed |
| TC-004 Dead letter before acknowledgment | A4 | `test/unit/resilience/resilient-event-consume-processor.test.ts:137` | passed |
| TC-005 A live lease delays the delivery | A5 | `test/unit/resilience/resilient-event-consume-processor.test.ts:63` | passed |
| TC-006 Recovery after a connection error | A6 | `test/unit/resilience/resilient-consumer.test.ts:79` | passed |
| TC-022 A cancelled consumer is a lost channel | A6 | `test/unit/broker/amqp-queue.test.ts:134` | passed |
| TC-023 A failed dead letter releases the claim | A4 | `test/unit/resilience/resilient-event-consume-processor.test.ts:158` | passed |
