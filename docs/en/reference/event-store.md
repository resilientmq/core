---
title: Event store
summary: The store interfaces and the request and result types.
order: 30
---

## `EventStore`

| Method | Required by |
|---|---|
| `saveEvent(event)` | all |
| `updateEventStatus(event, status)` | all |
| `getEvent(event)` | all. Returns `EventMessage` or `null` |
| `deleteEvent(event)` | all |
| `saveEventIfNotExists(event)` | publisher. Returns `boolean` |
| `claimConsumeEvent(request)` | consumer. Returns `ConsumeClaimResult` |
| `transitionConsumeEvent(request)` | consumer. Returns `boolean` |
| `claimPublishEvent(request)` | publisher. Returns `ClaimedPublishEvent` or `null` |
| `completePublishedEvent(request)` | publisher. Returns `boolean` |
| `releasePublishEvent(request)` | publisher. Returns `boolean` |
| `claimPendingEvents(request)` | deferred publisher. Returns `ClaimedPublishEvent[]` |
| `getPendingEvents(status, limit?)` | optional, not used by the library |
| `getEventsByStatus(status)` | optional, not used by the library |
| `batchUpdateEventStatus(updates)` | optional, not used by the library |

`ConsumerEventStore` is `EventStore` with the consumer methods required. `PublisherEventStore` has the publisher ones, and `DistributedPublisherEventStore` adds `claimPendingEvents`.

All methods return a `Promise`.

## Requests and results

| Type | Fields |
|---|---|
| `LeaseOwner` | `serviceId`, `instanceId` |
| `ConsumeClaimRequest` | `LeaseOwner`, `event`, `attempt`, `leaseDurationMs`, `now` |
| `ConsumeClaimResult` | `{outcome: 'completed'}`, `{outcome: 'busy', leaseExpiresAt}` or `{outcome: 'acquired', fencingToken, leaseExpiresAt}` |
| `ConsumeTransitionRequest` | `LeaseOwner`, `event`, `fencingToken`, `status` (`DONE`, `RETRY`, `ERROR`), `now`, `error?` |
| `PublishClaimRequest` | `LeaseOwner`, `limit`, `leaseDurationMs`, `now` |
| `PublishEventClaimRequest` | `LeaseOwner`, `event`, `leaseDurationMs`, `now` |
| `ClaimedPublishEvent` | `event`, `fencingToken`, `leaseExpiresAt` |
| `PublishTransitionRequest` | `LeaseOwner`, `event`, `fencingToken`, `now`, `nextAttemptAt?`, `error?` |

Times are Unix milliseconds. A fencing token is a `string` or a `number`.
