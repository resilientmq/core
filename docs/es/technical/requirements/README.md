---
id: REQ
status: draft
origin: code
sourceOfTruth: code
---

# Requisitos

- [Visión](./vision.md)
- [Actores](./actors.md)
- [Catálogo de requisitos](./requirements.md)

## Casos de uso

<!-- use-cases:start -->

5 casos de uso, 1 actor.

| ID | Caso de uso | Actor | Paquete | Requisito | Análisis | Diseño | Implementación | Estado |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | [Consumir eventos](./use-cases/consumeEvents/README.md) | Desarrollador | Consumo | RF-001 | [análisis](./use-cases/consumeEvents/README.md#análisis) | [diseño](./use-cases/consumeEvents/README.md#diseño) | [implementación](./use-cases/consumeEvents/README.md#implementación) | borrador |
| UC-002 | [Publicar un evento](./use-cases/publishEvent/README.md) | Desarrollador | Publicación | RF-002 | [análisis](./use-cases/publishEvent/README.md#análisis) | [diseño](./use-cases/publishEvent/README.md#diseño) | [implementación](./use-cases/publishEvent/README.md#implementación) | borrador |
| UC-003 | [Publicar los eventos pendientes](./use-cases/publishPendingEvents/README.md) | Desarrollador | Publicación | RF-003 | [análisis](./use-cases/publishPendingEvents/README.md#análisis) | [diseño](./use-cases/publishPendingEvents/README.md#diseño) | [implementación](./use-cases/publishPendingEvents/README.md#implementación) | borrador |
| UC-004 | [Escribir un event store](./use-cases/writeEventStore/README.md) | Desarrollador | Persistencia | RF-004 | [análisis](./use-cases/writeEventStore/README.md#análisis) | [diseño](./use-cases/writeEventStore/README.md#diseño) | [implementación](./use-cases/writeEventStore/README.md#implementación) | borrador |
| UC-005 | [Observar la ejecución](./use-cases/observeRuntime/README.md) | Desarrollador | Observabilidad | RF-005 | [análisis](./use-cases/observeRuntime/README.md#análisis) | [diseño](./use-cases/observeRuntime/README.md#diseño) | [implementación](./use-cases/observeRuntime/README.md#implementación) | borrador |

### Diagrama de casos de uso

![Casos de uso](./use-case-overview.svg)

<!-- use-cases:end -->
