---
id: DEC-003
status: draft
origin: code
sourceOfTruth: code
---

# DEC-003 Entrega al menos una vez

## Contexto

RabbitMQ y la base de datos no comparten transacción.

## Decisión

Primero se asegura el resultado y después se confirma: confirmación antes de `PUBLISHED`, `DONE` antes de `ack`, mensaje muerto confirmado antes de `ack`.

## Consecuencias

- Un fallo entre los dos pasos repite trabajo: una segunda publicación, una segunda ejecución del handler o un segundo mensaje muerto.
- Los handlers tienen que ser idempotentes.
- El inbox solo salta los eventos registrados como completados.
