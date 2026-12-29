---
title: Compatibility
summary: Versions of Node.js, RabbitMQ and the connectors.
order: 80
---

| What | Versions |
|---|---|
| Node.js | `>=18`. The tests of the repository run on 18, 20, 22, 24 and 26 |
| RabbitMQ | The tests of the repository run on 4.3.5 |
| `amqplib` | 2.x, installed as a dependency |
| Module format | ES module and CommonJS, with TypeScript declarations |

| Connector | Version for this core | Node.js |
|---|---|---|
| `@resilientmq/mongoose-connector` | 3.x | `>=20.19` |
| `@resilientmq/prisma-connector` | 0.1.x | `>=20.19` |
