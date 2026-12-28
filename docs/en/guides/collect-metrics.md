---
title: Collect metrics
summary: Read counters in the process or send each metric event to your own system.
order: 50
---

## Counters in memory

Set `metricsEnabled: true` and call `getMetrics()` on the consumer or the publisher. Without it, `getMetrics()` returns `undefined`.

## Your own sink

A sink has one method, `emit`. The library ignores its errors and does not wait for it. Wrap a slow sink in `BufferedMetricsSink`.

```ts
import {BufferedMetricsSink, ResilientConsumer, type MetricsSink} from '@resilientmq/core';

const sink: MetricsSink = {
    emit: async metric => {
        console.log(metric.name, metric.messageId);
    }
};

export const buffered = new BufferedMetricsSink(sink, 10_000, 100);

export const consumer = new ResilientConsumer({
    connection: 'amqp://localhost',
    consumeQueue: {queue: 'billing'},
    eventsToProcess: [{type: 'invoice.created', handler: async () => {}}],
    metricsEnabled: true,
    metricsSink: buffered
});

export async function shutdown(): Promise<void> {
    await consumer.stop();
    await buffered.flush();
    console.log(consumer.getMetrics());
}
```

When the buffer is full, the oldest metric is dropped. The list of events is in [Logging and metrics](page:reference/logging-and-metrics).
