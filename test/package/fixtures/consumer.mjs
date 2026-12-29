import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import core, {EventConsumeStatus, ResilientConsumer, ResilientEventPublisher} from '@resilientmq/core';

const require = createRequire(import.meta.url);
const required = require('@resilientmq/core');

assert.equal(core, required);
assert.equal(ResilientConsumer, required.ResilientConsumer);
assert.equal(ResilientEventPublisher, required.ResilientEventPublisher);
assert.equal(EventConsumeStatus, required.EventConsumeStatus);

const deep = await import('@resilientmq/core/dist/broker/amqp-queue.js');
assert.equal(deep.default.AmqpQueue, required.AmqpQueue);
