---
id: DEC-004
status: draft
origin: code
sourceOfTruth: code
---

# DEC-004 Contracts instead of a database

## Context

The inbox and the outbox need persistence. The only runtime dependency of the package is `amqplib`.

## Decision

The package declares `EventStore` and its request types. Connectors or the application implement it. The constructors require the atomic methods.

## Consequences

- The guarantees of the inbox and outbox are those of the store that is used.
- The library does not write the data of the application and the outbox record in one transaction.
