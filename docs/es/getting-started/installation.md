---
title: Instalación
summary: Qué necesita tu aplicación y cómo instalar, actualizar y quitar la librería.
order: 10
---

## Requisitos

| Qué | Notas |
|---|---|
| Node.js 18 o posterior | Los conectores necesitan Node.js 20.19 o posterior |
| RabbitMQ | Un broker al que tu aplicación llegue por AMQP 0-9-1 |
| TypeScript | Opcional. Las declaraciones vienen incluidas. Añade `@types/node` |

En [Compatibilidad](page:reference/compatibility) están las versiones probadas.

## Instalar

```bash
npm install @resilientmq/core
```

La librería depende de `amqplib`, que npm instala con ella. El paquete funciona como módulo ES y como CommonJS, así que puedes cargarlo con `import` o con `require`. Todo se exporta desde la raíz del paquete.

## Un broker para desarrollo

```bash
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:4-management-alpine
```

## Actualizar

```bash
npm install @resilientmq/core@latest
```

Lee antes el [registro de cambios](https://github.com/resilientmq/core/blob/master/CHANGELOG.md). Si vienes de la versión 2, consulta [Actualizar desde la versión 2](page:guides/upgrade-from-v2).

## Quitar

```bash
npm uninstall @resilientmq/core
```

Las colas y los exchanges que declaró la librería siguen en RabbitMQ. Bórralos tú si ya no los necesitas.
