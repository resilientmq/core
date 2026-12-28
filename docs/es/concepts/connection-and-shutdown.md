---
title: Conexión y parada
summary: Cómo recuperan el consumidor y el publicador una conexión perdida y cómo se detienen.
order: 30
---

## Latido

La librería fija un latido AMQP de 10 segundos cuando la URI o las opciones no indican uno.

## Recuperación del consumidor

Cuando se cierra la conexión o el canal, o RabbitMQ cancela el consumidor (por ejemplo porque se ha borrado su cola), el consumidor aborta los manejadores activos, descarta la conexión antigua y vuelve a conectar. Declara las colas de nuevo. La espera empieza en `reconnectDelayMs` (250 ms), se duplica tras cada fallo hasta `reconnectMaxDelayMs` (30 s) y varía un 20 % al azar.

La recuperación solo se aplica cuando `start()` ha tenido éxito. Si falla la primera conexión, `start()` rechaza.

## Recuperación del publicador

El publicador se conecta en la primera publicación. Cuando falla el envío de un mensaje, cierra la conexión, vuelve a conectar y lo intenta una vez más. Las demás publicaciones que esperan confirmación en la misma conexión fallan en ese momento y siguen la misma regla. Una devolución por no enrutable, una confirmación negativa o un contenido que no se puede serializar afectan solo a ese mensaje: se envía una vez más por la misma conexión.

## Parada del consumidor

`stop()` hace esto:

1. Detiene cualquier recuperación.
2. Aborta la `signal` de cada manejador activo.
3. Cancela el consumidor de RabbitMQ.
4. Espera a que vuelva cada manejador abortado, libera su lease del inbox y reencola la entrega. Toda la espera está limitada por `shutdownTimeoutMs` (30 s).
5. Cierra la conexión o la cierra a la fuerza.

> [!IMPORTANT]
> Los manejadores deben vigilar `context.signal` y detenerse. Un manejador que sigue en ejecución cuando el límite está cerca conserva su lease del inbox hasta que pasa `processingLeaseMs`, y su entrega se reencola.

## Parada del publicador

`disconnect()` rechaza publicaciones nuevas, detiene las pasadas automáticas del outbox y espera hasta `shutdownTimeoutMs` a las publicaciones activas. Después cierra la conexión o la cierra a la fuerza.

La librería no instala manejadores de señales. Llama tú a `stop()` y `disconnect()`.
