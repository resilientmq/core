---
title: Recoger métricas
summary: Leer contadores en el proceso o enviar cada evento de métrica a tu propio sistema.
order: 50
---

## Contadores en memoria

Pon `metricsEnabled: true` y llama a `getMetrics()` en el consumidor o en el publicador. Sin ello, `getMetrics()` devuelve `undefined`.

## Tu propio destino

Un destino (sink) tiene un solo método, `emit`. La librería ignora sus errores y no lo espera. Envuelve un destino lento en `BufferedMetricsSink`.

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

Cuando el búfer está lleno, se descarta la métrica más antigua. La lista de eventos está en [Registro y métricas](page:reference/logging-and-metrics).
