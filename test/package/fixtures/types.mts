import core, {
    ResilientConsumer,
    ResilientEventPublisher,
    type EventMessage,
    type ResilientConsumerConfig
} from '@resilientmq/core';
import {AmqpQueue} from '@resilientmq/core/dist/broker/amqp-queue';

declare const config: ResilientConsumerConfig;

export const event: EventMessage<{id: number}> = {messageId: '1', payload: {id: 1}};
export const consumer: ResilientConsumer = new core.ResilientConsumer(config);
export const publisher: typeof ResilientEventPublisher = core.ResilientEventPublisher;
export const queue: AmqpQueue = new core.AmqpQueue('amqp://localhost');
