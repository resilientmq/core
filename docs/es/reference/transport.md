---
title: Transporte, procesador y ayudas
summary: AmqpQueue, ResilientEventConsumeProcessor, applyMiddleware e IgnoredEventError.
order: 50
---

La mayoría de aplicaciones solo necesitan el consumidor y el publicador. Esto también se exporta.

## `AmqpQueue`

`new AmqpQueue(connection)` implementa `MessageQueue`.

| Miembro | Descripción |
|---|---|
| `connect(prefetch = 1)` | Abre una conexión y un canal con confirmaciones |
| `publish(queue, event, options?)` | Publica `event.payload` como JSON y espera la confirmación |
| `publishRaw(queue, content, properties?, options?)` | Publica un `Buffer` tal cual |
| `consume(queue, onMessage)` | Eventos JSON. Confirma si va bien y rechaza ante cualquier error |
| `consumeRaw(queue, onMessage)` | Entregas en bruto. Devuelve `'ack'`, `'reject'` o `'requeue'`. Un error lanzado reencola. Una cancelación de RabbitMQ llega a `onDisconnect` como un fallo del canal |
| `onDisconnect(listener)` | Escucha fallos. Devuelve una función que quita el escuchador |
| `cancelAllConsumers()` | Cancela los consumidores |
| `waitForProcessing(timeoutMs = 10000)` | Espera a los manejadores en curso. Devuelve `boolean` |
| `disconnect(timeoutMs = 10000)` | Cancela, espera y cierra |
| `close()` | Igual que `disconnect()` |
| `forceClose()` | Cierra de inmediato y hace fallar las publicaciones pendientes |
| `connection`, `channel` | Los objetos de `amqplib`. Lanzan un error si no hay conexión |
| `closed`, `prefetchCount`, `processingMessages`, `pendingAcks` | Estado |

`PublishOptions` tiene `exchange`, `routingKey` y `confirmTimeoutMs` (10000 por defecto). Con `exchange`, el argumento de cola no se usa para enrutar.

## `ResilientEventConsumeProcessor`

La clase que el consumidor usa en cada entrega. `new ResilientEventConsumeProcessor(config)` recibe un `RabbitMQResilientProcessorConfig`: las opciones del consumidor más `broker` y, opcionalmente, `resolvedServiceId` e `instanceId`. No las valida.

| Miembro | Descripción |
|---|---|
| `processRaw(delivery)` | Interpreta y procesa un `RawMessageDelivery`. Devuelve un `DeliveryDisposition` |
| `process(event, delivery?)` | Procesa un evento ya decodificado |
| `getDeliveryAttempt(delivery)` | El número de intento |
| `abortActive()` | Aborta los manejadores en curso |

## `applyMiddleware`

`applyMiddleware(middlewares, event, handler)` ejecuta la cadena.

## `IgnoredEventError`

`new IgnoredEventError(message?)`. Su nombre es `IgnoredEventError` y su mensaje por defecto es `Event ignored by business logic`.
