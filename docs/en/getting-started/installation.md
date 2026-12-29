---
title: Installation
summary: What your application needs and how to install, update and remove the library.
order: 10
---

## Requirements

| What | Notes |
|---|---|
| Node.js 18 or later | The connectors need Node.js 20.19 or later |
| RabbitMQ | A broker your application can reach over AMQP 0-9-1 |
| TypeScript | Optional. Declarations are included. Add `@types/node` |

See [Compatibility](page:reference/compatibility) for the versions that are tested.

## Install

```bash
npm install @resilientmq/core
```

The library depends on `amqplib`, which npm installs with it. The package works as an ES module and as CommonJS, so you can load it with `import` or with `require`. Everything is exported from the package root.

## A broker for development

```bash
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:4-management-alpine
```

## Update

```bash
npm install @resilientmq/core@latest
```

Read the [changelog](https://github.com/resilientmq/core/blob/master/CHANGELOG.md) first. If you come from version 2, see [Upgrade from version 2](page:guides/upgrade-from-v2).

## Remove

```bash
npm uninstall @resilientmq/core
```

The queues and exchanges that the library declared stay in RabbitMQ. Delete them yourself if you no longer need them.
