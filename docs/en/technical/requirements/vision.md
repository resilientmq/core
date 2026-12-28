---
id: VIS
status: draft
origin: code
sourceOfTruth: code
---

# Vision

## Problem

A message between services can be lost or handled twice when a process, a connection or a database fails.

## Users

Developers of Node.js services that use RabbitMQ.

## Goals

- Confirmed publication.
- Delayed retries and a dead-letter queue.
- Contracts for a persistent inbox and outbox.
- Recovery of the consumer after a lost connection.

## Out of scope

- Exactly-once delivery.
- A database implementation.
