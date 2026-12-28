---
title: Upgrade from version 2
summary: The changes that can break an application that uses version 2.
order: 70
---

- `maxConnections`, publisher pools and idle connection options are gone.
- `heartbeatIntervalMs`, `maxUptimeMs`, `exitIfIdle`, `idleCheckIntervalMs`, `maxIdleChecks` and the cleanup consumer option are gone.
- A missing queue or an unroutable publication now rejects.
- Retries are counted from RabbitMQ headers, not from `x-retry-count`.
- A store of a consumer or a publisher needs the atomic methods. See [Write an event store](page:guides/write-an-event-store).
- Deferred publishing needs `claimPendingEvents`. `getPendingEvents` is not enough.
- Handlers receive a second argument, `EventProcessingContext`, with an `AbortSignal`.
- The library installs no `SIGINT` or `SIGTERM` handlers.

Upgrade the connector to the major version 3 at the same time when you use `@resilientmq/mongoose-connector`.
