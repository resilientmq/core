---
title: ResilientMQ Core
summary: Qué hace la librería, qué garantiza y por dónde empezar.
order: 1
---

`@resilientmq/core` es un consumidor y publicador de RabbitMQ para Node.js, escrito en TypeScript. Forma parte de ResilientMQ y tiene licencia MIT.

Ofrece:

- Publicaciones que solo se resuelven cuando RabbitMQ las confirma.
- Reintentos con espera, mediante una cola TTL de RabbitMQ.
- Una cola de mensajes muertos para los mensajes que fallan definitivamente.
- Contratos para un inbox persistente (omitir duplicados ya completados) y un outbox (publicar más tarde, desde varias réplicas).
- Recuperación del consumidor cuando se pierde la conexión.

## Qué garantiza

La entrega es **al menos una vez**. Un mensaje puede llegar a tu manejador más de una vez, y una fila del outbox puede publicarse más de una vez. Haz tus manejadores idempotentes.

La librería no incluye base de datos. Para un inbox y un outbox persistentes, usa un conector o escribe tu propio [almacén de eventos](page:guides/write-an-event-store):

- [`@resilientmq/mongoose-connector`](https://github.com/resilientmq/mongoose-connector) para MongoDB.
- [`@resilientmq/prisma-connector`](https://github.com/resilientmq/prisma-connector) para PostgreSQL, MySQL, MariaDB y SQLite.

## Por dónde seguir

- [Instalación](page:getting-started/installation) y [Primer uso](page:getting-started/first-use).
- [Entrega y reintentos](page:concepts/delivery), [Inbox y outbox](page:concepts/inbox-and-outbox) y [Conexión y parada](page:concepts/connection-and-shutdown).
- [Un ejemplo completo](page:guides/full-example).
- Opciones del [Consumidor](page:reference/consumer) y del [Publicador](page:reference/publisher).
- [Solución de problemas](page:guides/troubleshooting).
