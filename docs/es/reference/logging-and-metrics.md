---
title: Registro y métricas
summary: Funciones de registro, variables de entorno, eventos de métrica y contadores.
order: 60
---

## Funciones de registro

| Función | Descripción |
|---|---|
| `setLogLevel(level)` | `none` (por defecto), `error`, `warn`, `info`, `debug` |
| `setLogTimestamps(enabled)` | `true` por defecto |
| `setLogSampleRate(level, everyN)` | Escribe 1 de cada N mensajes de un nivel |
| `setLogSampling(config)` | Lo mismo para varios niveles |
| `isLogLevelEnabled(level)` | Si un nivel se escribe |
| `log(level, message, ...params)` | Escribe con el registro de la librería |

Los mensajes van a `console.error`, `console.warn`, `console.info` y, en `debug`, a `console.log`.

## Variables de entorno

| Variable | Efecto |
|---|---|
| `RESILIENTMQ_LOG_SAMPLE_ERROR` | Muestreo de `error`. 1 por defecto |
| `RESILIENTMQ_LOG_SAMPLE_WARN` | Muestreo de `warn`. 1 por defecto |
| `RESILIENTMQ_LOG_SAMPLE_INFO` | Muestreo de `info`. 1 por defecto, o 50 en producción |
| `RESILIENTMQ_LOG_SAMPLE_DEBUG` | Muestreo de `debug`. 1 por defecto, o 200 en producción |
| `NODE_ENV` | `production` cambia los dos valores anteriores |

Se leen al cargar la librería.

## Eventos de métrica

Cada evento tiene `name` y `timestamp`, y puede tener `messageId`, `serviceId`, `instanceId`, `attempt`, `durationMs` y `errorName`.

| Nombre | Lo emite | Cuándo | Contador |
|---|---|---|---|
| `broker.connected` | ambos | Conectado | |
| `broker.disconnected` | ambos | Conexión o canal perdidos | |
| `delivery.received` | consumidor | Cada entrega | `messagesReceived` |
| `delivery.duplicate` | consumidor | El evento estaba completado | |
| `delivery.lease_busy` | consumidor | El lease está ocupado | |
| `consume.completed` | consumidor | Éxito. No con `IgnoredEventError` | `messagesProcessed` |
| `consume.retry_scheduled` | consumidor | Reintento | `messagesRetried` |
| `consume.failed` | consumidor | Fallo definitivo | `messagesFailed` |
| `consume.dead_lettered` | consumidor | Mensaje muerto confirmado | `messagesSentToDLQ` |
| `publish.confirmed` | publicador | Confirmación recibida | `messagesPublished` |
| `publish.failed` | publicador | Fallo de un evento reclamado del outbox | `processingErrors` |
| `outbox.claimed` | publicador | Una vez por lote reclamado | |
| `outbox.released` | publicador | Reclamación liberada tras un fallo | |
| `publish.returned` | nadie | Declarado en el tipo, nunca se emite | |

Una publicación sin almacén que falla no emite ninguna métrica. `processingErrors` no cuenta los fallos del consumidor.

## Contadores

`ResilientMQMetrics` tiene los contadores anteriores, `avgProcessingTimeMs` (media de `durationMs`) y `lastActivityAt`.

`MetricsCollector` es el destino en memoria: `emit(event)`, `increment(counter)`, `recordProcessingTime(ms)`, `getSnapshot()` y `reset()`.

`BufferedMetricsSink(sink, capacity = 10000, batchSize = 100)` tiene `emit(event)` y `flush()`. Los dos números deben ser enteros positivos.
