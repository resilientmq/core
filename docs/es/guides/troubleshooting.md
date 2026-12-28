---
title: Solución de problemas
summary: Síntomas habituales, sus causas y qué hacer.
order: 100
---

## `publish()` rechaza con `was returned as unroutable`

La cola no existe o no hay ninguna cola enlazada al exchange para esa clave de enrutamiento. Arranca antes el consumidor o revisa los enlaces.

## `start()` falla con `PRECONDITION_FAILED`

Una cola o un exchange existen con otros argumentos. La declaración del publicador y del consumidor debe coincidir. Bórralo o usa las mismas opciones.

## Los mensajes desaparecen tras un fallo

No hay `deadLetterQueue`. Añade una.

## Un reintento ocurre solo pasados varios minutos

Tras un tiempo agotado, o un aborto que el manejador ignora, el lease del inbox se mantiene hasta que pasa `processingLeaseMs` (330 s por defecto). Las reentregas reciben `busy` hasta entonces. Baja `processingTimeoutMs` y `processingLeaseMs`.

## Un mensaje llega a la cola de mensajes muertos y el manejador nunca se ejecutó

El error es `Maximum delivery attempts (N) exceeded`; un cuerpo que no es JSON también acaba ahí sin ejecutar ningún manejador, con `Malformed JSON: …`. En una cola quorum, las reentregas tras una caída o una conexión cerrada cuentan como intentos, y en RabbitMQ 4.2 y anteriores también el primer reencolado de un mensaje. Sube `maxAttempts` si el consumidor se reinicia a menudo y vuelve a publicar esos mensajes. Consulta [Entrega y reintentos](page:concepts/delivery).

## `Failed to connect to store after 3 attempts`

`start()` no pudo leer del almacén. Revisa la conexión con la base de datos y que esté conectada antes de `start()`.

## Un manejador se ejecutó dos veces

La entrega es al menos una vez. Una confirmación o una escritura en la base de datos puede perderse. Haz el manejador idempotente con el `messageId`.

## No aparece ningún registro

El nivel por defecto es `none`. Llama a `setLogLevel('info')`.
