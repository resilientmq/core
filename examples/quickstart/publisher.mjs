import {setTimeout as sleep} from 'node:timers/promises';
import {ResilientEventPublisher} from '@resilientmq/core';
import {queue, url} from './topology.mjs';

const publisher = new ResilientEventPublisher({connection: url, queue});

const order = {messageId: 'order-1001', type: 'order.created', payload: {total: 42}};
const payment = {messageId: 'payment-2001', type: 'payment.requested', payload: {amount: 42}};

for (const [title, event] of [
    ['a new order', order],
    ['the same order again', order],
    ['a payment whose handler always fails', payment]
]) {
    console.log(`Publishing ${title}: ${event.messageId}`);
    await publisher.publish(event);
    await sleep(1000);
}

await publisher.disconnect();
