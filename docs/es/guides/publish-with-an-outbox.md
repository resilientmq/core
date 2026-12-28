---
title: Publicar con un outbox
summary: Guardar los eventos en tu base de datos y publicarlos desde una o varias réplicas.
order: 30
---

Necesitas un almacén. Este ejemplo lo recibe como parámetro. Los [conectores](page:index) lo proporcionan.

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

## Elegir un modo

| Configuración | Qué hace `publish()` |
|---|---|
| Sin `store` | Publica. No se guarda nada |
| `store`, `instantPublish` distinto de `false` | Guarda, reclama y publica |
| `store`, `publish(event, {storeOnly: true})` | Solo guarda |
| `store`, `instantPublish: false` | Solo guarda |

Con un almacén, `publish()` puede resolverse sin publicar: el evento ya está publicado, otro proceso tiene la reclamación o aún no ha pasado su espera de reintento, o a la reclamación le queda menos de `confirmTimeoutMs` de lease cuando se libera un hueco de publicación.

Una publicación fallida queda en el almacén y `publish()` rechaza. En modo instantáneo nada la reintenta solo. Llama a `processPendingEvents()` periódicamente o usa el modo diferido.

## Separar identidades y destinos

El `messageId` es la identidad del evento. Usa uno estable, para que una petición repetida no añada un segundo evento.

Gana el primer contenido guardado con un `messageId`. Si publicas otra vez el mismo `messageId` mientras está pendiente, se envía el evento guardado, no el nuevo. Los conectores lo hacen así desde `@resilientmq/mongoose-connector` 3.1.1 y `@resilientmq/prisma-connector` 0.1.5. Un almacén propio tiene que devolver en el claim el evento guardado; si el claim no trae evento, el publicador envía el que le diste.

> [!WARNING]
> La pasada de pendientes de los conectores reclama todos los eventos pendientes de su tabla o colección, los haya guardado el publicador que sea, y los envía a su propia cola o exchange. Los publicadores con destinos distintos necesitan almacenamiento separado: otro `modelName` en Mongoose, otro `namespace` en Prisma.
