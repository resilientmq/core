---
id: RQ
status: draft
origin: code
sourceOfTruth: code
---

# Requirements catalogue

## Functional

| ID | Requirement | Priority | Origin | Confirmed by | Use cases |
| --- | --- | --- | --- | --- | --- |
| RF-001 | Consume events with handlers, retries and a dead-letter queue | Must | code | released code | consumeEvents |
| RF-002 | Publish an event with a confirm, or save it in the outbox | Must | code | released code | publishEvent |
| RF-003 | Publish pending events from several replicas | Must | code | released code | publishPendingEvents |
| RF-004 | Accept a store written outside the package | Must | code | released code | writeEventStore |
| RF-005 | Report activity through logs and metrics | Must | code | released code | observeRuntime |

## Non-functional

| ID | Quality attribute | Requirement | Measure | Priority |
| --- | --- | --- | --- | --- |
| RNF-001 | Reliability | A delivery is not acknowledged before its result is safe (RN-002, RN-003) | Unit tests of the processor | Must |
| RNF-002 | Portability | Node.js 18+ | CI runs on 18, 20, 22, 24 and 26 | Must |
