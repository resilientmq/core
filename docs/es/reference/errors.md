---
title: Errores
summary: Los errores que lanza la librería y qué los causa.
order: 70
---

## Configuración

Los constructores lanzan un `Error` que empieza por `[Consumer] Configuration error:` o `[Publisher] Configuration error:` y nombra la opción. `BufferedMetricsSink` lanza `Metrics buffer capacity must be a positive integer` o `Metrics batch size must be a positive integer`.

## En ejecución

| Mensaje | Causa |
|---|---|
| `Failed to connect to store after N attempts: …` | Falló la comprobación del almacén de `start()` |
| `[AMQP] Prefetch must be a non-negative integer` | `connect()` |
| `[AMQP] Connection is not established` / `[AMQP] Channel is not established` | Uso antes de `connect()` |
| `[AMQP] Cannot publish while the channel is closed` | `publishRaw()` sin canal abierto |
| `[AMQP] Message … was returned as unroutable` | Ninguna cola lo recibe |
| `[AMQP] Publisher confirm timed out after Nms` | Sin confirmación a tiempo |
| `[AMQP] Publisher confirm timeout must be positive` | `confirmTimeoutMs` no válido |
| `[AMQP] Channel drain timed out after Nms` / `[AMQP] Channel closed while waiting for drain` | Contrapresión |
| `[AMQP] … closed before publication completed` | Conexión o canal perdidos |
| `[AMQP] Consumer of … was cancelled by the broker` | RabbitMQ canceló el consumidor, por ejemplo porque se borró su cola. Se registra y se trata como una pérdida del canal |
| `[AMQP] Transport force-closed before publication completed` | Cierre forzado |
| `[Publisher] Cannot publish while disconnecting` | `publish()` durante `disconnect()` |
| `[Publisher] Publication cancelled by disconnect` | La publicación esperaba un hueco |
| `[Publisher] storeOnly requires a configured store` | No hay almacén |
| `[Publisher] Distributed pending processing requires …` | `processPendingEvents()` sin los métodos del almacén |
| `[Publisher] Lost fencing ownership after confirming …` | El lease venció y otro proceso tomó el evento |

Los errores de `amqplib` y de tu almacén se propagan.

## Errores que llegan a los manejadores y a los mensajes muertos

Un tiempo agotado es un error llamado `ProcessingTimeoutError` con el mensaje `Event processing exceeded Nms`. Un cuerpo que no es JSON es un `SyntaxError` con `Malformed JSON: …`. Demasiados intentos es `Maximum delivery attempts (N) exceeded`.
