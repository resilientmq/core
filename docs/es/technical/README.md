# Documentación técnica

Cómo está construido `@resilientmq/core`, para quien lo modifica. Las guías explican cómo usarlo.

## Partes

![Partes de la biblioteca y lo que usan](./parts.svg)

| Parte | Se ocupa de |
| --- | --- |
| `ResilientConsumer` | Comprobaciones de la configuración, topología, recuperación de la conexión y parada |
| `ResilientEventConsumeProcessor` | Una entrega: intento, reserva, handler, resultado y destino |
| `ResilientEventPublisher` | Publicación confirmada, reservas del outbox y pasadas de pendientes |
| `AmqpQueue` | La conexión de `amqplib`, el canal con confirmaciones y los mensajes devueltos |
| `EventStore` | Solo un contrato. El paquete no tiene base de datos |

## Lo que llega de fuera

| Entrada | Cómo se comprueba |
| --- | --- |
| Configuración | Los dos constructores la validan y lanzan un error |
| Cuerpo del mensaje | Se interpreta como JSON. No se comprueba ningún esquema: el handler recibe lo que se envió |
| Cabeceras del mensaje | El intento se lee solo de `x-delivery-count` y `x-death` |
| Respuestas del store | Se dan por buenas. El fencing es tan fuerte como lo haga el store |

## Dónde cambiar cada comportamiento

| Comportamiento | Código | Pruebas |
| --- | --- | --- |
| Topología, recuperación, parada | `src/resilience/resilient-consumer.ts` | `test/unit/resilience/resilient-consumer.test.ts` |
| Intentos, reservas, reintentos, mensajes muertos | `src/resilience/resilient-event-consume-processor.ts` | `test/unit/resilience/resilient-event-consume-processor.test.ts`, `test/unit/resilience/resilient-event-consume-processor-reliability.test.ts` |
| Publicación y outbox | `src/resilience/resilient-event-publisher.ts` | `test/unit/resilience/resilient-event-publisher.test.ts`, `test/unit/resilience/resilient-event-publisher-pending-events.test.ts` |
| Transporte AMQP | `src/broker/amqp-queue.ts` | `test/unit/broker/amqp-queue.test.ts` |
| Contrato del store | `src/types/resilience/event-store.ts` | `test/integration/persistence.integration.test.ts` |
| Registro y métricas | `src/logger/logger.ts`, `src/metrics/metrics-collector.ts` | `test/unit/logger/logger.test.ts`, `test/unit/metrics/metrics-collector.test.ts` |

## Apartados

- [Modelo de dominio](./domain/README.md) y [glosario](./domain/glossary.md)
- [Requisitos y casos de uso](./requirements/README.md)
- Decisiones: [intentos](./quality/decisions/DEC-001-broker-owned-attempts.md), [leases y fencing](./quality/decisions/DEC-002-leases-and-fencing.md), [al menos una vez](./quality/decisions/DEC-003-at-least-once.md), [contratos de store](./quality/decisions/DEC-004-store-contracts.md)
- [Preguntas abiertas](./quality/open-questions.md)
