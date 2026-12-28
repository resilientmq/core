---
title: Retry and dead-letter failed messages
summary: Configure delayed retries, the dead-letter queue and messages you want to skip.
order: 20
---

## Configure the queues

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

- Throw any error to fail the attempt.
- Throw `IgnoredEventError` to finish the event without retries.
- A handler that runs longer than `processingTimeoutMs` fails too. See [Troubleshooting](page:guides/troubleshooting) for the delay this causes with an inbox.

The library only declares queues. It does not change the arguments of a queue that exists. To change `ttlMs` or add a retry queue to an existing queue, delete and declare the queues again, after you empty them.

## Use a dead-letter exchange

Give the exchange a `routingKey`. The queue is bound with it and the message is published with it.

```ts
import type {QueueBinding} from '@resilientmq/core';

export const deadLetterQueue: QueueBinding = {
    queue: 'billing.dead',
    options: {durable: true},
    exchange: {name: 'billing.dlx', type: 'direct', routingKey: 'dead', options: {durable: true}}
};
```

> [!NOTE]
> Without a `routingKey`, a dead letter is published with the routing key of the failed message. If RabbitMQ returns it as unroutable, it is published again with an empty routing key, which matches the binding of the dead-letter queue.

## Read the dead-letter queue

A dead letter keeps the original body. These headers are added: `x-resilientmq-error-message`, `x-resilientmq-error-name`, `x-resilientmq-attempt`, `x-resilientmq-original-queue` and `x-resilientmq-service-id`.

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

Call `disconnect()` on the returned queue when you finish.
