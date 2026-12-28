---
id: DEC-001
status: draft
origin: code
sourceOfTruth: code
---

# DEC-001 RabbitMQ counts the attempts

## Context

A retry goes through the retry queue and comes back from RabbitMQ. The attempt number has to be known on every delivery.

## Decision

The attempt is derived from `x-delivery-count` and from the `rejected` entries of `x-death` for the main queue. `x-acquired-count` and application headers are ignored.

## Consequences

- A closed connection with unacknowledged deliveries can use an attempt.
- Where a requeue would use an attempt, a busy or unavailable inbox holds the delivery, and it occupies a `prefetch` slot.
- A retried message returns through the default exchange, with the queue name as routing key.
