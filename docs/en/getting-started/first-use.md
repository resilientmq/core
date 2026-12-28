---
title: First use
summary: Consume one queue and publish one message to it.
order: 20
---

This program starts a consumer, publishes one message and stops. It uses no database, so it has no inbox and no outbox.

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

**Expected result:** the program prints `received { text: 'hello' }` and exits.

## What happened

1. `start()` connected, declared the queues and began to consume.
2. `publish()` sent the payload as JSON and waited for the confirm of RabbitMQ.
3. The consumer chose the handler by the `type` of the message.
4. `stop()` and `disconnect()` closed both connections.

> [!IMPORTANT]
> The publisher does not declare queues. Publish to a queue that does not exist and `publish()` rejects. Start the consumer first, or declare the queue yourself.

> [!WARNING]
> Without `deadLetterQueue`, a message that fails for good is acknowledged and lost.

## Next

Add [retries and a dead-letter queue](page:guides/retries-and-dead-letters), or read [the full example](page:guides/full-example).
