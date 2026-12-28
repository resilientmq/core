---
id: VIS
status: draft
origin: code
sourceOfTruth: code
---

# Visión

## Problema

Un mensaje entre servicios puede perderse o atenderse dos veces cuando falla un proceso, una conexión o una base de datos.

## Usuarios

Desarrolladores de servicios Node.js que usan RabbitMQ.

## Objetivos

- Publicación confirmada.
- Reintentos diferidos y cola de mensajes muertos.
- Contratos para un inbox y un outbox persistentes.
- Recuperación del consumidor tras perder la conexión.

## Fuera del alcance

- Entrega exactamente una vez.
- Una implementación de base de datos.
