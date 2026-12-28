---
title: ResilientMQ Core
summary: What the library does, what it guarantees and where to start.
order: 1
---

`@resilientmq/core` is a RabbitMQ consumer and publisher for Node.js, written in TypeScript. It is part of ResilientMQ and has an MIT license.

It gives you:

- Publications that resolve only after RabbitMQ confirms them.
- Retries with a delay, through a RabbitMQ TTL queue.
- A dead-letter queue for messages that fail for good.
- Contracts for a persistent inbox (skip completed duplicates) and outbox (publish later, from several replicas).
- Recovery of the consumer after the connection is lost.

## What it guarantees

Delivery is **at least once**. A message can reach your handler more than once, and an outbox row can be published more than once. Make your handlers idempotent.

The library does not include a database. For a persistent inbox and outbox, use a connector or write your own [event store](page:guides/write-an-event-store):

- [`@resilientmq/mongoose-connector`](https://github.com/resilientmq/mongoose-connector) for MongoDB.
- [`@resilientmq/prisma-connector`](https://github.com/resilientmq/prisma-connector) for PostgreSQL, MySQL, MariaDB and SQLite.

## Where to go

- [Installation](page:getting-started/installation) and [First use](page:getting-started/first-use).
- [Delivery and retries](page:concepts/delivery), [Inbox and outbox](page:concepts/inbox-and-outbox) and [Connection and shutdown](page:concepts/connection-and-shutdown).
- [A full example](page:guides/full-example).
- [Consumer](page:reference/consumer) and [Publisher](page:reference/publisher) options.
- [Troubleshooting](page:guides/troubleshooting).
