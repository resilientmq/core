---
title: Write an event store
summary: What each method of a store must guarantee.
order: 40
---

Implement `ConsumerEventStore` for the inbox and `PublisherEventStore` or `DistributedPublisherEventStore` for the outbox. The types are in [Event store reference](page:reference/event-store). Do each operation as one transaction or one compare-and-set statement.

| Method | What it must guarantee |
|---|---|
| `claimConsumeEvent` | Insert the event, or take an expired or retryable lease, atomically. Return `completed` for `DONE` and `ERROR`, and `busy` for a live lease |
| `transitionConsumeEvent` | Change the row only while `serviceId`, `instanceId` and `fencingToken` still own it. Return `false` otherwise |
| `saveEventIfNotExists` | Insert once per identity. Return `false` when it exists |
| `claimPublishEvent` | Take one pending, failed or expired event, and return it in the claim as stored. Return `null` when you cannot |
| `claimPendingEvents` | Take up to `limit` events that no other replica gets |
| `completePublishedEvent` | Mark `PUBLISHED` only for the current claim |
| `releasePublishEvent` | Mark `PUBLICATION_ERROR` and keep `nextAttemptAt`, only for the current claim |
| `getEvent` | Return the event with its `status`. The publisher uses it to detect published duplicates |

The consumer calls `getEvent` with the message id `__resilientmq_health__` when it starts, to check the store.

The publisher needs `saveEventIfNotExists`, `claimPublishEvent`, `completePublishedEvent` and `releasePublishEvent`. Deferred mode also needs `claimPendingEvents`. The consumer needs `claimConsumeEvent` and `transitionConsumeEvent`. A store without them makes the constructor throw.
