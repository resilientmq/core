---
title: Logging and metrics
summary: Log functions, environment variables, metric events and counters.
order: 60
---

## Log functions

| Function | Description |
|---|---|
| `setLogLevel(level)` | `none` (default), `error`, `warn`, `info`, `debug` |
| `setLogTimestamps(enabled)` | Default `true` |
| `setLogSampleRate(level, everyN)` | Write 1 of every N messages of a level |
| `setLogSampling(config)` | The same for several levels |
| `isLogLevelEnabled(level)` | Whether a level is written |
| `log(level, message, ...params)` | Writes through the library logger |

Messages go to `console.error`, `console.warn`, `console.info` and, for `debug`, `console.log`.

## Environment variables

| Variable | Effect |
|---|---|
| `RESILIENTMQ_LOG_SAMPLE_ERROR` | Sampling of `error`. Default 1 |
| `RESILIENTMQ_LOG_SAMPLE_WARN` | Sampling of `warn`. Default 1 |
| `RESILIENTMQ_LOG_SAMPLE_INFO` | Sampling of `info`. Default 1, or 50 in production |
| `RESILIENTMQ_LOG_SAMPLE_DEBUG` | Sampling of `debug`. Default 1, or 200 in production |
| `NODE_ENV` | `production` changes the two defaults above |

They are read when the library is loaded.

## Metric events

Each event has `name` and `timestamp`, and can have `messageId`, `serviceId`, `instanceId`, `attempt`, `durationMs` and `errorName`.

| Name | Emitted by | When | Counter |
|---|---|---|---|
| `broker.connected` | both | Connected | |
| `broker.disconnected` | both | Connection or channel lost | |
| `delivery.received` | consumer | Every delivery | `messagesReceived` |
| `delivery.duplicate` | consumer | The event was completed | |
| `delivery.lease_busy` | consumer | The lease is held | |
| `consume.completed` | consumer | Success. Not for `IgnoredEventError` | `messagesProcessed` |
| `consume.retry_scheduled` | consumer | Retry | `messagesRetried` |
| `consume.failed` | consumer | Final failure | `messagesFailed` |
| `consume.dead_lettered` | consumer | Dead letter confirmed | `messagesSentToDLQ` |
| `publish.confirmed` | publisher | Confirm received | `messagesPublished` |
| `publish.failed` | publisher | Failure of a claimed outbox event | `processingErrors` |
| `outbox.claimed` | publisher | Once per claimed batch | |
| `outbox.released` | publisher | Claim released after a failure | |
| `publish.returned` | none | Declared in the type, never emitted | |

A publication without a store that fails emits no metric. `processingErrors` does not count consumer failures.

## Counters

`ResilientMQMetrics` has the counters above, `avgProcessingTimeMs` (average of `durationMs`) and `lastActivityAt`.

`MetricsCollector` is the in-memory sink: `emit(event)`, `increment(counter)`, `recordProcessingTime(ms)`, `getSnapshot()` and `reset()`.

`BufferedMetricsSink(sink, capacity = 10000, batchSize = 100)` has `emit(event)` and `flush()`. Both numbers must be positive integers.
