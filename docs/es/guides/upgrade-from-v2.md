---
title: Actualizar desde la versión 2
summary: Los cambios que pueden romper una aplicación que usa la versión 2.
order: 70
---

- Desaparecen `maxConnections`, los pools de publicadores y las opciones de conexiones inactivas.
- Desaparecen `heartbeatIntervalMs`, `maxUptimeMs`, `exitIfIdle`, `idleCheckIntervalMs`, `maxIdleChecks` y la opción del consumidor de limpieza.
- Una cola inexistente o una publicación no enrutable ahora rechaza.
- Los reintentos se cuentan a partir de cabeceras de RabbitMQ, no de `x-retry-count`.
- El almacén de un consumidor o publicador necesita los métodos atómicos. Consulta [Escribir un almacén de eventos](page:guides/write-an-event-store).
- La publicación diferida necesita `claimPendingEvents`. `getPendingEvents` no basta.
- Los manejadores reciben un segundo argumento, `EventProcessingContext`, con un `AbortSignal`.
- La librería no instala manejadores de `SIGINT` ni `SIGTERM`.

Si usas `@resilientmq/mongoose-connector`, actualiza a la vez el conector a la versión mayor 3.
