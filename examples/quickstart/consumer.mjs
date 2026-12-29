import {writeFileSync} from 'node:fs';
import {AmqpQueue, ResilientConsumer} from '@resilientmq/core';
import {InMemoryStore} from './in-memory-store.mjs';
import {deadLetterQueue, queue, retryQueue, url} from './topology.mjs';

const runs = new Map();

function countRun(messageId) {
    runs.set(messageId, (runs.get(messageId) ?? 0) + 1);
    return runs.get(messageId);
}

async function showDeadLetter() {
    const reader = new AmqpQueue(url);
    await reader.connect();
    const message = await reader.channel.get(deadLetterQueue.queue);
    if (message) {
        const headers = message.properties.headers;
        console.log(`In ${deadLetterQueue.queue}: ${message.properties.messageId} ${message.content}`);
        console.log(`    attempts: ${headers['x-resilientmq-attempt']}, error: ${headers['x-resilientmq-error-message']}`);
        reader.channel.nack(message, false, true);
    }
    await reader.disconnect();

    console.log('Handler runs:');
    for (const [messageId, count] of runs) console.log(`    ${messageId}: ${count}`);
    console.log('Demo finished. Press Ctrl+C to stop.');
}

const consumer = new ResilientConsumer({
    connection: url,
    serviceId: 'quickstart',
    consumeQueue: {queue, options: {durable: true}},
    retryQueue: {...retryQueue, options: {durable: true}},
    deadLetterQueue: {...deadLetterQueue, options: {durable: true}},
    store: new InMemoryStore(),
    eventsToProcess: [
        {
            type: 'order.created',
            handler: async event => {
                countRun(event.messageId);
                console.log(`Processed ${event.messageId}: total ${event.payload.total}`);
            }
        },
        {
            type: 'payment.requested',
            handler: async event => {
                const attempt = countRun(event.messageId);
                console.log(`Attempt ${attempt} of ${event.messageId} fails`);
                throw new Error('payment gateway unavailable');
            }
        }
    ],
    metricsSink: {
        emit: ({name, messageId}) => {
            if (name === 'delivery.duplicate') {
                console.log(`Skipped ${messageId}: already processed, acknowledged without running the handler`);
            }
            if (name === 'consume.retry_scheduled') {
                console.log(`    retry of ${messageId} in ${retryQueue.ttlMs} ms`);
            }
            if (name === 'consume.dead_lettered') {
                console.log(`    ${messageId} moved to the dead-letter queue`);
                showDeadLetter().catch(error => console.error(error));
            }
        }
    }
});

async function shutdown() {
    console.log('Stopping the consumer');
    await consumer.stop();
    console.log('Consumer stopped');
    process.exit(0);
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

await consumer.start();
writeFileSync('/tmp/consumer-ready', '');
console.log(`Consuming ${queue}`);
