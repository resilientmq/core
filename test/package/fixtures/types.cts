import {
    ResilientConsumer,
    type EventMessage,
    type ResilientConsumerConfig
} from '@resilientmq/core';
import {AmqpQueue} from '@resilientmq/core/dist/broker/amqp-queue';

declare const config: ResilientConsumerConfig;

export const event: EventMessage<{id: number}> = {messageId: '1', payload: {id: 1}};
export const consumer: ResilientConsumer = new ResilientConsumer(config);
export const queue: AmqpQueue = new AmqpQueue('amqp://localhost');
