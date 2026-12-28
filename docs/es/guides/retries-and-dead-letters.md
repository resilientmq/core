---
title: Reintentar y apartar mensajes fallidos
summary: Configurar los reintentos con espera, la cola de mensajes muertos y los mensajes que quieres omitir.
order: 20
---

## Configurar las colas

```ts
import {IgnoredEventError, ResilientConsumer} from '@resilientmq/core';

export const consumer = new ResilientConsumer({
    connection: 'amqp://localhost',
    consumeQueue: {queue: 'billing', options: {durable: true}},
    retryQueue: {queue: 'billing.retry', ttlMs: 5_000, maxAttempts: 5, options: {durable: true}},
    deadLetterQueue: {queue: 'billing.dead', options: {durable: true}},
    eventsToProcess: [{
        type: 'invoice.created',
        handler: async (event, context) => {
            const invoice = event.payload as {amount: number};
            if (invoice.amount === 0) throw new IgnoredEventError('nothing to charge');
            if (context.attempt > 1) console.log('retrying', event.messageId);
        }
    }]
});
```

- Lanza cualquier error para que el intento falle.
- Lanza `IgnoredEventError` para terminar el evento sin reintentos.
- Un manejador que tarda más que `processingTimeoutMs` también falla. En [Solución de problemas](page:guides/troubleshooting) se explica el retraso que esto causa con un inbox.

La librería solo declara colas. No cambia los argumentos de una cola que ya existe. Para cambiar `ttlMs` o añadir una cola de reintentos a una cola existente, vacíalas, bórralas y decláralas de nuevo.

## Usar un exchange de mensajes muertos

Pon una `routingKey` al exchange. La cola se enlaza con ella y el mensaje se publica con ella.

```ts
import type {QueueBinding} from '@resilientmq/core';

export const deadLetterQueue: QueueBinding = {
    queue: 'billing.dead',
    options: {durable: true},
    exchange: {name: 'billing.dlx', type: 'direct', routingKey: 'dead', options: {durable: true}}
};
```

> [!NOTE]
> Sin `routingKey`, un mensaje muerto se publica con la clave de enrutamiento del mensaje fallido. Si RabbitMQ lo devuelve como no enrutable, se publica otra vez con la clave vacía, que coincide con el enlace de la cola de mensajes muertos.

## Leer la cola de mensajes muertos

Un mensaje muerto conserva el cuerpo original. Se le añaden estas cabeceras: `x-resilientmq-error-message`, `x-resilientmq-error-name`, `x-resilientmq-attempt`, `x-resilientmq-original-queue` y `x-resilientmq-service-id`.

```ts
import {AmqpQueue} from '@resilientmq/core';

export async function printDeadLetters(): Promise<AmqpQueue> {
    const queue = new AmqpQueue('amqp://localhost');
    await queue.connect(10);
    await queue.consumeRaw('billing.dead', async delivery => {
        console.log(delivery.content.toString(), delivery.properties.headers?.['x-resilientmq-error-message']);
        return 'ack';
    });
    return queue;
}
```

Llama a `disconnect()` sobre la cola devuelta cuando termines.
