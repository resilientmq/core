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

Tras un tiempo agotado o un aborto, el lease del inbox se mantiene hasta que pasa `processingLeaseMs` (330 s por defecto). Las reentregas reciben `busy` y se reencolan hasta entonces. Baja `processingTimeoutMs` y `processingLeaseMs`.

## Un mensaje llega a la cola de mensajes muertos y el manejador nunca se ejecutó

El error es `Maximum delivery attempts (N) exceeded`. En una cola quorum, los reencolados cuentan como intentos, y un lease ocupado reencola cada 250 ms o menos. Usa una cola clásica o ten presente este caso al leer la cola de mensajes muertos y vuelve a publicar esos mensajes.

## `Failed to connect to store after 3 attempts`

`start()` no pudo leer del almacén. Revisa la conexión con la base de datos y que esté conectada antes de `start()`.

## Un manejador se ejecutó dos veces

La entrega es al menos una vez. Una confirmación o una escritura en la base de datos puede perderse. Haz el manejador idempotente con el `messageId`.

## No aparece ningún registro

El nivel por defecto es `none`. Llama a `setLogLevel('info')`.
