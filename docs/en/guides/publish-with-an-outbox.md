---
title: Publish with an outbox
summary: Save events in your database and publish them from one or several replicas.
order: 30
---

You need a store. This example takes one as a parameter. The [connectors](page:index) provide it.

```ts
import {ResilientEventPublisher, type DistributedPublisherEventStore} from '@resilientmq/core';

export async function publishLater(store: DistributedPublisherEventStore): Promise<void> {
    const publisher = new ResilientEventPublisher({
        connection: 'amqp://localhost',
        serviceId: 'checkout',
        exchange: {name: 'domain.events', type: 'topic', options: {durable: true}},
        store,
        instantPublish: false,
        pendingEventsCheckIntervalMs: 1_000,
        pendingEventsBatchSize: 500,
        pendingEventsMaxPublishesPerSecond: 200
    });

    await publisher.publish({
        messageId: 'invoice-inv-1-created',
        type: 'invoice.created',
        routingKey: 'invoice.created',
        payload: {invoiceId: 'inv-1'}
    });
    await publisher.processPendingEvents();
    await publisher.disconnect();
}
```

## Choose a mode

| Configuration | What `publish()` does |
|---|---|
| No `store` | Publishes. Nothing is saved |
| `store`, `instantPublish` not `false` | Saves, claims and publishes |
| `store`, `publish(event, {storeOnly: true})` | Saves only |
| `store`, `instantPublish: false` | Saves only |

With a store, `publish()` can resolve without publishing: the event is already published, or another process holds the claim, or its retry delay has not passed, or the claim has less than `confirmTimeoutMs` of lease left when a publication slot is free.

A failed publication stays in the store and `publish()` rejects. In instant mode nothing retries it by itself. Call `processPendingEvents()` on a schedule, or use the deferred mode.

## Keep identities and destinations apart

The `messageId` is the identity of the event. Use a stable one, so that a repeated request does not add a second event.

The first content saved under a `messageId` wins. Publishing the same `messageId` again while it is pending sends the stored event, not the new one. The connectors do this since `@resilientmq/mongoose-connector` 3.1.1 and `@resilientmq/prisma-connector` 0.1.5. A store of your own has to return the stored event in the claim; if the claim holds no event, the publisher sends the given one.

> [!WARNING]
> The pending pass of the connectors claims every pending event of its table or collection, whatever publisher saved it, and sends it to its own queue or exchange. Publishers with different destinations need separate storage: a different `modelName` in Mongoose, a different `namespace` in Prisma.
