---
title: Conexión y parada
summary: Cómo recuperan el consumidor y el publicador una conexión perdida y cómo se detienen.
order: 30
---

## Latido

La librería fija un latido AMQP de 10 segundos cuando la URI o las opciones no indican uno.

## Recuperación del consumidor

Cuando se cierra la conexión o el canal, el consumidor aborta los manejadores activos, descarta la conexión antigua y vuelve a conectar. Declara las colas de nuevo. La espera empieza en `reconnectDelayMs` (250 ms), se duplica tras cada fallo hasta `reconnectMaxDelayMs` (30 s) y varía un 20 % al azar.

La recuperación solo se aplica cuando `start()` ha tenido éxito. Si falla la primera conexión, `start()` rechaza.

## Recuperación del publicador

El publicador se conecta en la primera publicación. Cuando una publicación falla, cierra la conexión, vuelve a conectar y lo intenta una vez más. Ocurre con cualquier fallo, incluido un mensaje no enrutable. Las demás publicaciones que esperan confirmación en la misma conexión fallan en ese momento y siguen la misma regla.

## Parada del consumidor

`stop()` hace esto:

1. Detiene cualquier recuperación.
2. Aborta la `signal` de cada manejador activo. Esas entregas se reencolan.
3. Cancela el consumidor de RabbitMQ.
4. Espera hasta `shutdownTimeoutMs` (30 s) a que terminen las disposiciones.
5. Cierra la conexión o la cierra a la fuerza.

> [!IMPORTANT]
> `stop()` no espera a que vuelva el código de tu manejador. Los manejadores deben vigilar `context.signal` y detenerse. Con un inbox, un evento abortado sigue con lease hasta que pasa `processingLeaseMs`.

## Parada del publicador

`disconnect()` rechaza publicaciones nuevas, detiene las pasadas automáticas del outbox y espera hasta `shutdownTimeoutMs` a las publicaciones activas. Después cierra la conexión o la cierra a la fuerza.

La librería no instala manejadores de señales. Llama tú a `stop()` y `disconnect()`.
