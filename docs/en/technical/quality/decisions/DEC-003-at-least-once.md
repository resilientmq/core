---
id: DEC-003
status: draft
origin: code
sourceOfTruth: code
---

# DEC-003 At least once delivery

## Context

RabbitMQ and the database do not share a transaction.

## Decision

The result is made safe first and acknowledged after: confirm before `PUBLISHED`, `DONE` before `ack`, dead letter confirmed before `ack`.

## Consequences

- A failure between the two steps repeats work: a second publication, a second run of a handler or a second dead letter.
- Handlers have to be idempotent.
- The inbox only skips events that are recorded as completed.
