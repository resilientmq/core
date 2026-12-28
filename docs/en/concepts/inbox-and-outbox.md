---
title: Inbox and outbox
summary: How events are claimed with leases and fencing tokens, and what each state means.
order: 20
---

Both are optional. You give a `store` to the consumer or the publisher. The connectors provide one.

## Inbox

Before the handler runs, the consumer claims the event. The claim has three results:

- `completed`: the event is in a final state. The delivery is acknowledged as a duplicate.
- `busy`: a lease that has not expired owns the event. The delivery is requeued.
- `acquired`: the handler runs. The claim returns a fencing token.

| From | To | When |
|---|---|---|
| (new) | `PROCESSING` | The claim inserts the event |
| `PROCESSING` | `DONE` | The handler succeeds |
| `PROCESSING` | `RETRY` | The handler fails and attempts are left |
| `PROCESSING` | `ERROR` | The failure is final, after the dead-letter publication is confirmed |
| `RETRY` | `PROCESSING` | The next delivery claims it |
| `PROCESSING` | `PROCESSING` | Another process claims it after the lease expires |

Only the current fencing token may write `DONE`, `RETRY` or `ERROR`. A late handler cannot overwrite the new owner.

The inbox identity includes a hash of `serviceId` and the queue name. When `serviceId` is not set, the queue name is used. All replicas of one service must use the same values.

The lease is not renewed. `processingLeaseMs` must be larger than `processingTimeoutMs`.

Two cases keep the event in `PROCESSING` until the lease expires: a processing timeout, and an abort caused by shutdown or a lost connection. Until then, redeliveries get `busy`.

## Outbox

| From | To | When |
|---|---|---|
| (new) | `PENDING_PUBLICATION` | `publish()` saves the event, once per identity |
| `PENDING_PUBLICATION` or `PUBLICATION_ERROR` | claimed | A publisher takes a lease |
| claimed | `PUBLISHED` | RabbitMQ confirms and the publisher still owns the claim |
| claimed | `PUBLICATION_ERROR` | The publication fails. It can be claimed again after `outboxRetryDelayMs` |
| claimed | claimed | Another publisher takes it after the lease expires |

The name of the claimed state is chosen by the store. The connectors use `PUBLISHING`.

A process can fail after the confirm and before it writes `PUBLISHED`. The row is then published again. This is why delivery is at least once.

The library does not write your domain data and the outbox row in one database transaction.
