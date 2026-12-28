---
title: Almacén de eventos
summary: Las interfaces del almacén y los tipos de petición y resultado.
order: 30
---

## `EventStore`

| Método | Lo exige |
|---|---|
| `saveEvent(event)` | todos |
| `updateEventStatus(event, status)` | todos |
| `getEvent(event)` | todos. Devuelve `EventMessage` o `null` |
| `deleteEvent(event)` | todos |
| `saveEventIfNotExists(event)` | publicador. Devuelve `boolean` |
| `claimConsumeEvent(request)` | consumidor. Devuelve `ConsumeClaimResult` |
| `transitionConsumeEvent(request)` | consumidor. Devuelve `boolean` |
| `claimPublishEvent(request)` | publicador. Devuelve `ClaimedPublishEvent` o `null` |
| `completePublishedEvent(request)` | publicador. Devuelve `boolean` |
| `releasePublishEvent(request)` | publicador. Devuelve `boolean` |
| `claimPendingEvents(request)` | publicador diferido. Devuelve `ClaimedPublishEvent[]` |
| `getPendingEvents(status, limit?)` | opcional, la librería no lo usa |
| `getEventsByStatus(status)` | opcional, la librería no lo usa |
| `batchUpdateEventStatus(updates)` | opcional, la librería no lo usa |

`ConsumerEventStore` es `EventStore` con los métodos del consumidor obligatorios. `PublisherEventStore` tiene los del publicador, y `DistributedPublisherEventStore` añade `claimPendingEvents`.

Todos los métodos devuelven una `Promise`.

## Peticiones y resultados

| Tipo | Campos |
|---|---|
| `LeaseOwner` | `serviceId`, `instanceId` |
| `ConsumeClaimRequest` | `LeaseOwner`, `event`, `attempt`, `leaseDurationMs`, `now` |
| `ConsumeClaimResult` | `{outcome: 'completed'}`, `{outcome: 'busy', leaseExpiresAt}` o `{outcome: 'acquired', fencingToken, leaseExpiresAt}` |
| `ConsumeTransitionRequest` | `LeaseOwner`, `event`, `fencingToken`, `status` (`DONE`, `RETRY`, `ERROR`), `now`, `error?` |
| `PublishClaimRequest` | `LeaseOwner`, `limit`, `leaseDurationMs`, `now` |
| `PublishEventClaimRequest` | `LeaseOwner`, `event`, `leaseDurationMs`, `now` |
| `ClaimedPublishEvent` | `event`, `fencingToken`, `leaseExpiresAt` |
| `PublishTransitionRequest` | `LeaseOwner`, `event`, `fencingToken`, `now`, `nextAttemptAt?`, `error?` |

Los tiempos son milisegundos Unix. Un token de fencing es un `string` o un `number`.
