---
title: A full example
summary: "One program with a publisher, a consumer, retries, a dead-letter queue, an inbox and an outbox on MongoDB."
order: 10
---

The program uses `@resilientmq/mongoose-connector` for the inbox and the outbox. It publishes three orders:

- `order-1` succeeds. It is also stored twice and then delivered twice, to show both kinds of deduplication.
- `order-2` fails once and succeeds on the retry.
- `order-3` always fails and ends in the dead-letter queue.

## Run it

You need Docker and Node.js 20.19 or later.

1. Start RabbitMQ and MongoDB.

   ```bash
   docker run -d --name example-rabbit -p 5672:5672 rabbitmq:4-management-alpine
   docker run -d --name example-mongo -p 27017:27017 mongo:8.0
   ```

2. Create a project.

   ```bash
   npm init -y
   npm pkg set type=module
   npm install @resilientmq/core @resilientmq/mongoose-connector mongoose
   npm install -D typescript@6 @types/node
   ```

3. Save the program below as `orders.ts`, then build and run it.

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

## Output

The message ids are random, and the order of the lines can change.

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

## What to notice

- `publish()` only stores the event, because `instantPublish` is `false`. The pending pass sends it.
- The second `publish(first)` adds no row: the outbox identity is the `messageId`.
- The plain publisher sends the same `messageId` again. The inbox acknowledges it without running the handler.
- `order-2` and `order-3` wait one second in `billing.orders.retry` between attempts.
- The example calls `init()` on both models so the unique indexes exist before the first claim.

Run it again with a new database name, or delete the collections, to start clean.
