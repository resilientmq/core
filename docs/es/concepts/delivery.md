---
title: Entrega y reintentos
summary: Qué le pasa a un mensaje del publicador al manejador y cómo se cuentan los intentos.
order: 10
---

## Publicación

Una publicación se envía por un canal con confirmaciones, como `mandatory` y persistente (`deliveryMode` 2, salvo que `event.properties.deliveryMode` indique otro valor). Solo se resuelve cuando RabbitMQ la confirma. Rechaza cuando RabbitMQ la niega, la devuelve como no enrutable o no responde en `confirmTimeoutMs`.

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
| El inbox dice que otro proceso lo tiene | Se reencola tras 25 a 250 ms, o se retiene hasta que el lease queda libre cuando reencolar gastaría un intento |
| Fallo, quedan intentos, con `retryQueue` | Se rechaza, para que RabbitMQ lo mueva a la cola de reintentos |
| Fallo, sin intentos restantes o sin `retryQueue` | Se envía a la cola de mensajes muertos y se confirma |
| Lo mismo, sin `deadLetterQueue` | Se confirma y se descarta |
| Falla la publicación en la cola de mensajes muertos | Se libera la reclamación del inbox y la entrega se rechaza hacia la cola de reintentos o se reencola. Sin `retryQueue`, un consumidor con almacén espera `storeConnectionRetryDelayMs` antes de reencolar |
| Falla la reclamación en el inbox | Se reencola tras `storeConnectionRetryDelayMs`, o se reintenta con la entrega retenida cuando reencolar gastaría un intento |
| Falla la anotación de `DONE` después de que el manejador terminara bien | La escritura se reintenta cada `storeConnectionRetryDelayMs` mientras dura el lease. Entretanto el manejador no se ejecuta otra vez. Pasado el lease, o en una parada, la entrega se reencola |

Un cuerpo que no es JSON válido sigue las mismas reglas de reintento y de mensajes muertos. No se ejecuta ningún manejador para él.

## La topología de reintentos

Con `retryQueue`, el consumidor declara esto:

- La cola principal envía los mensajes rechazados (dead-letter) a la cola de reintentos.
- La cola de reintentos guarda cada mensaje `ttlMs` y lo devuelve a la cola principal.

> [!NOTE]
> Un mensaje reintentado vuelve por el exchange por defecto. Su `routingKey` es entonces el nombre de la cola principal, no la original.

## Intentos

La primera entrega es el intento 1. El número sale de cabeceras que pone RabbitMQ: `x-delivery-count` y el `count` de la entrada `x-death` de la cola principal con motivo `rejected`. El mayor de los dos, más 1, es el intento. `x-acquired-count`, que RabbitMQ 4.3 y posteriores también aumentan en un reencolado explícito, no cuenta. Cabeceras como `x-retry-count` se ignoran.

`retryQueue.maxAttempts` (3 por defecto) es el total de intentos. Una entrega con un número mayor va a la cola de mensajes muertos sin ejecutar el manejador. Sin `retryQueue`, un solo fallo es definitivo.

> [!NOTE]
> En las colas quorum de RabbitMQ 4.2 y anteriores, un reencolado aumenta `x-delivery-count`. Allí, cuando una entrega ya se ha reencolado una vez, el consumidor la mantiene sin confirmar mientras el lease del inbox está ocupado o el inbox no está disponible. Una entrega retenida ocupa un hueco de `prefetch`, como mucho lo que quede de lease o lo que dure la caída. El primer reencolado de un mensaje sigue gastando un intento. Una conexión o un canal que se cierra con entregas sin confirmar también gasta uno.
