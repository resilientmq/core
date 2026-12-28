---
title: Primer uso
summary: Consumir una cola y publicar un mensaje en ella.
order: 20
---

Este programa arranca un consumidor, publica un mensaje y se detiene. No usa base de datos, así que no tiene inbox ni outbox.

```ts
import {randomUUID} from 'node:crypto';
import {ResilientConsumer, ResilientEventPublisher} from '@resilientmq/core';

const connection = process.env.AMQP_URL ?? 'amqp://guest:guest@localhost:5672';

async function main(): Promise<void> {
    let finished = (): void => {};
    const done = new Promise<void>(resolve => { finished = resolve; });

    const consumer = new ResilientConsumer({
        connection,
        consumeQueue: {queue: 'hello', options: {durable: true}},
        deadLetterQueue: {queue: 'hello.dead', options: {durable: true}},
        eventsToProcess: [{
            type: 'greeting',
            handler: async event => {
                console.log('received', event.payload);
                finished();
            }
        }]
    });
    const publisher = new ResilientEventPublisher({connection, queue: 'hello'});

    await consumer.start();
    await publisher.publish({messageId: randomUUID(), type: 'greeting', payload: {text: 'hello'}});
    await done;

    await consumer.stop();
    await publisher.disconnect();
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
```

**Resultado esperado:** el programa imprime `received { text: 'hello' }` y termina.

## Qué ha pasado

1. `start()` se conectó, declaró las colas y empezó a consumir.
2. `publish()` envió el payload como JSON y esperó la confirmación de RabbitMQ.
3. El consumidor eligió el manejador por el `type` del mensaje.
4. `stop()` y `disconnect()` cerraron las dos conexiones.

> [!IMPORTANT]
> El publicador no declara colas. Si publicas en una cola que no existe, `publish()` rechaza. Arranca antes el consumidor o declara tú la cola.

> [!WARNING]
> Sin `deadLetterQueue`, un mensaje que falla definitivamente se confirma (ack) y se pierde.

## Siguiente paso

Añade [reintentos y una cola de mensajes muertos](page:guides/retries-and-dead-letters) o lee [el ejemplo completo](page:guides/full-example).
