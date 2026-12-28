---
title: Un ejemplo completo
summary: "Un programa con publicador, consumidor, reintentos, cola de mensajes muertos, inbox y outbox sobre MongoDB."
order: 10
---

El programa usa `@resilientmq/mongoose-connector` para el inbox y el outbox. Publica tres pedidos:

- `order-1` termina bien. Además se guarda dos veces y luego se entrega dos veces, para mostrar los dos tipos de deduplicación.
- `order-2` falla una vez y termina bien en el reintento.
- `order-3` falla siempre y acaba en la cola de mensajes muertos.

## Ejecutarlo

Necesitas Docker y Node.js 20.19 o posterior.

1. Arranca RabbitMQ y MongoDB.

   ```bash
   docker run -d --name example-rabbit -p 5672:5672 rabbitmq:4-management-alpine
   docker run -d --name example-mongo -p 27017:27017 mongo:8.0
   ```

2. Crea un proyecto.

   ```bash
   npm init -y
   npm pkg set type=module
   npm install @resilientmq/core @resilientmq/mongoose-connector mongoose
   npm install -D typescript@6 @types/node
   ```

3. Guarda el programa de abajo como `orders.ts`, compílalo y ejecútalo.

   ```bash
   npx tsc --target es2022 --module nodenext --strict --types node orders.ts
   node orders.js
   ```

```ts
import {randomUUID} from 'node:crypto';
import {
    AmqpQueue,
    ResilientEventPublisher,
    type EventMessage,
    type ResilienceMetricEvent
} from '@resilientmq/core';
import {getEventModel, MongoConnection, MongooseConnector} from '@resilientmq/mongoose-connector';

const amqp = process.env.AMQP_URL ?? 'amqp://guest:guest@localhost:5672';
const mongoUri = process.env.MONGODB_URL ?? 'mongodb://localhost:27017/resilientmq_example';

interface Order {
    orderId: string;
    behavior: 'ok' | 'fail-once' | 'fail-always';
}

const exchange = {name: 'shop.events', type: 'topic', options: {durable: true}} as const;

let settled = 0;
let allSettled = (): void => {};
const done = new Promise<void>(resolve => { allSettled = resolve; });

function onMetric(metric: ResilienceMetricEvent): void {
    if (['consume.completed', 'consume.dead_lettered', 'delivery.duplicate'].includes(metric.name)) {
        console.log(`metric ${metric.name} ${metric.messageId}`);
        settled += 1;
        if (settled === 4) allSettled();
    }
}

const connector = new MongooseConnector({
    mongo: {uri: mongoUri},
    rabbit: {
        consumer: {
            connection: amqp,
            serviceId: 'billing',
            consumeQueue: {
                queue: 'billing.orders',
                options: {durable: true},
                exchanges: [{...exchange, routingKey: 'order.*'}]
            },
            retryQueue: {queue: 'billing.orders.retry', ttlMs: 1_000, maxAttempts: 3, options: {durable: true}},
            deadLetterQueue: {queue: 'billing.orders.dead', options: {durable: true}},
            prefetch: 10,
            processingTimeoutMs: 10_000,
            processingLeaseMs: 15_000,
            metricsSink: {emit: onMetric},
            eventsToProcess: [{
                type: 'order.created',
                handler: async (event, context) => {
                    const order = event.payload as Order;
                    console.log(`handler ${order.orderId} attempt ${context.attempt}`);
                    if (order.behavior === 'fail-once' && context.attempt === 1) throw new Error('temporary failure');
                    if (order.behavior === 'fail-always') throw new Error('permanent failure');
                }
            }]
        },
        publisher: {
            connection: amqp,
            serviceId: 'checkout',
            exchange,
            instantPublish: false,
            pendingEventsCheckIntervalMs: 1_000
        }
    }
});

function orderCreated(orderId: string, behavior: Order['behavior']): EventMessage<Order> {
    return {messageId: randomUUID(), type: 'order.created', routingKey: 'order.created', payload: {orderId, behavior}};
}

async function main(): Promise<void> {
    await connector.connect();
    const {client} = MongoConnection.getInstance();
    await getEventModel('consumer_event_log', undefined, client, 'consumer').init();
    await getEventModel('publisher_event_log', undefined, client, 'publisher').init();

    await connector.startConsumer();

    const first = orderCreated('order-1', 'ok');
    await connector.publish(first);
    await connector.publish(orderCreated('order-2', 'fail-once'));
    await connector.publish(orderCreated('order-3', 'fail-always'));
    await connector.publish(first);
    await connector.createPublisher().processPendingEvents();

    const redelivery = new ResilientEventPublisher({connection: amqp, exchange});
    await new Promise(resolve => setTimeout(resolve, 500));
    await redelivery.publish(first);
    await redelivery.disconnect();

    await done;

    const dead = new AmqpQueue(amqp);
    await dead.connect(1);
    await new Promise<void>(resolve => {
        void dead.consumeRaw('billing.orders.dead', async delivery => {
            console.log(`dead letter ${delivery.content.toString()}`);
            console.log(`error: ${String(delivery.properties.headers?.['x-resilientmq-error-message'])}`);
            resolve();
            return 'ack';
        });
    });
    await dead.disconnect();
    await connector.disconnect();
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
```

## Salida

Los identificadores de mensaje son aleatorios y el orden de las líneas puede cambiar.

```text
handler order-1 attempt 1
handler order-3 attempt 1
handler order-2 attempt 1
metric consume.completed <id of order-1>
metric delivery.duplicate <id of order-1>
handler order-3 attempt 2
handler order-2 attempt 2
metric consume.completed <id of order-2>
handler order-3 attempt 3
metric consume.dead_lettered <id of order-3>
dead letter {"orderId":"order-3","behavior":"fail-always"}
error: permanent failure
```

## En qué fijarse

- `publish()` solo guarda el evento, porque `instantPublish` es `false`. La pasada de pendientes lo envía.
- El segundo `publish(first)` no añade ninguna fila: la identidad del outbox es el `messageId`.
- El publicador simple envía otra vez el mismo `messageId`. El inbox lo confirma sin ejecutar el manejador.
- `order-2` y `order-3` esperan un segundo en `billing.orders.retry` entre intentos.
- El ejemplo llama a `init()` en los dos modelos para que los índices únicos existan antes de la primera reclamación.

Para volver a ejecutarlo desde cero, usa otro nombre de base de datos o borra las colecciones.
