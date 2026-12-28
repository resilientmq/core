---
title: Entrega y reintentos
summary: Qué le pasa a un mensaje del publicador al manejador y cómo se cuentan los intentos.
order: 10
---

## Publicación

Una publicación se envía por un canal con confirmaciones, como persistente (`deliveryMode` 2) y `mandatory`. Solo se resuelve cuando RabbitMQ la confirma. Rechaza cuando RabbitMQ la niega, la devuelve como no enrutable o no responde en `confirmTimeoutMs`.

## Consumo

Con cada entrega el consumidor hace esto:

1. Lee el cuerpo como JSON.
2. Busca el manejador por el `type` del mensaje o por la cabecera `x-event-type`.
3. Reclama el evento en el inbox, si hay almacén.
4. Ejecuta el middleware y el manejador.
5. Anota el resultado y confirma, rechaza o reencola la entrega.

| Resultado | Qué pasa con la entrega |
|---|---|
| El manejador se resuelve | Se confirma |
| El manejador lanza `IgnoredEventError` | Se anota como hecho y se confirma |
| Tipo desconocido, `ignoreUnknownEvents` distinto de `false` | Se confirma sin tocar el almacén |
| Tipo desconocido, `ignoreUnknownEvents: false` | No se ejecuta ningún manejador. Se anota como hecho y se confirma |
| El inbox dice que el evento está completado | Se confirma como duplicado |
| El inbox dice que otro proceso lo tiene | Se reencola tras 25 a 250 ms |
| Fallo, quedan intentos, con `retryQueue` | Se rechaza, para que RabbitMQ lo mueva a la cola de reintentos |
| Fallo, sin intentos restantes o sin `retryQueue` | Se envía a la cola de mensajes muertos y se confirma |
| Lo mismo, sin `deadLetterQueue` | Se confirma y se descarta |
| Falla la publicación en la cola de mensajes muertos | Se rechaza hacia la cola de reintentos o se reencola |
| Falla la reclamación en el inbox | Se reencola tras `storeConnectionRetryDelayMs` |
| Falla la anotación de `DONE` después de que el manejador terminara bien | Se trata como un intento fallido, así que el manejador se ejecuta otra vez |

Un cuerpo que no es JSON válido sigue las mismas reglas de reintento y de mensajes muertos. No se ejecuta ningún manejador para él.

## La topología de reintentos

Con `retryQueue`, el consumidor declara esto:

- La cola principal envía los mensajes rechazados (dead-letter) a la cola de reintentos.
- La cola de reintentos guarda cada mensaje `ttlMs` y lo devuelve a la cola principal.

> [!NOTE]
> Un mensaje reintentado vuelve por el exchange por defecto. Su `routingKey` es entonces el nombre de la cola principal, no la original.

## Intentos

La primera entrega es el intento 1. El número sale de cabeceras que pone RabbitMQ: `x-delivery-count`, `x-acquired-count` y el `count` de la entrada `x-death` de la cola principal con motivo `rejected`. El mayor de ellos, más 1, es el intento. Cabeceras como `x-retry-count` se ignoran.

`retryQueue.maxAttempts` (3 por defecto) es el total de intentos. Una entrega con un número mayor va a la cola de mensajes muertos sin ejecutar el manejador. Sin `retryQueue`, un solo fallo es definitivo.

> [!WARNING]
> Las colas quorum ponen `x-delivery-count` o `x-acquired-count` en los mensajes reencolados. Allí un reencolado también gasta un intento. Un mensaje que espera a un lease ocupado del inbox puede llegar al límite e ir a la cola de mensajes muertos **sin que su manejador se haya ejecutado nunca**. Puede ocurrir tras una parada, un tiempo de procesamiento agotado o una caída. Consulta [Solución de problemas](page:guides/troubleshooting).
