---
id: UC-004
name: writeEventStore
title: Escribir un event store
actor: Developer
package: Persistencia
status: draft
origin: code
sourceOfTruth: code
requirement: RF-004
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-004 Escribir un event store

Objetivo: dar a la biblioteca un inbox y un outbox sobre una base de datos que no conoce.

| Campo | Valor |
| --- | --- |
| Actor | Desarrollador |
| Nivel | Objetivo de usuario |
| Evidencia | `src/types/resilience/event-store.ts:108`, `src/types/resilience/event-store.ts:158`, `src/resilience/resilient-consumer.ts:247` |

## Precondiciones

- La base de datos ofrece operaciones atómicas.

## Postcondiciones

- Éxito: el consumidor y el publicador aceptan el store y lo usan.
- Fallo: falla un constructor o `start()`.

## Flujo principal

| Paso | Actor | Sistema |
| --- | --- | --- |
| 1 | Implementa los métodos del contrato | Los tipos comprueban las firmas |
| 2 | Pasa el store a un consumidor o publicador | Comprueba que existen los métodos atómicos |
| 3 | Arranca el consumidor | Lee el evento de salud y después reserva y cambia registros |

## Flujos alternativos

| ID | Empieza en el paso | Condición | Comportamiento | Termina |
| --- | --- | --- | --- | --- |
| A1 | 2 | Falta un método atómico | El constructor lanza un error | Termina |
| A2 | 3 | La lectura de salud falla en todos los intentos | `start()` se rechaza | Termina |
| A3 | 3 | Un cambio de estado devuelve `false` | La entrega vuelve a la cola | Paso 3 |

Reglas: RN-004, RN-005.

## Especificación

![Especificación de writeEventStore](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "writeEventStore" as writeEventStore {
  state "Turno del desarrollador" as ActorTurn
  state complete <<choice>>
  state "Aceptado" as Accepted
  state health <<choice>>
  state "En uso" as InUse
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> complete : new ...({store})
  complete -down[bold]-> Accepted : [completo]
  complete -right[dashed]-> [*] : error: [falta] A1
  Accepted -down[bold]-> health : start()
  health -down[bold]-> InUse : [la lectura funciona]
  health -right[dashed]-> [*] : error: A2
  InUse -right[dashed]-> InUse : error: devuelve false A3
  InUse -down[bold]-> [*]
}
@enduml
```

## Análisis

| Clase | Estereotipo | Atiende | Flujos |
| --- | --- | --- | --- |
| `EventStore` | boundary | La base de datos de la aplicación | A2, A3 |
| `ResilientConsumer` | control | Comprobaciones y lectura de salud | A1, A2 |

## Diseño

| Elemento | Tipo | Código | Flujos |
| --- | --- | --- | --- |
| `ConsumerEventStore` | Tipo | `EventStore` | A1 |
| `PublisherEventStore`, `DistributedPublisherEventStore` | Tipos | `EventStore` | A1 |
| `checkStoreConnection()` | Método privado | `ResilientConsumer` | A2 |
| `transition()` | Método privado | `ResilientEventConsumeProcessor` | A3 |

## Implementación

| Elemento | Ubicación | Verificado |
| --- | --- | --- |
| `EventStore` | `src/types/resilience/event-store.ts:108` | leído |
| `ConsumerEventStore` | `src/types/resilience/event-store.ts:158` | leído |
| `checkStoreConnection` | `src/resilience/resilient-consumer.ts:247` | leído |
| `transition` | `src/resilience/resilient-event-consume-processor.ts:397` | leído |

## Pruebas

| Prueba | Cubre | Ubicación | Resultado |
| --- | --- | --- | --- |
| TC-016 Se rechaza un store sin métodos atómicos | A1 | `test/unit/resilience/resilient-event-publisher.test.ts:198` | superada |
| TC-017 La lectura de salud tiene un límite | A2 | `test/unit/resilience/resilient-consumer.test.ts:68` | superada |
| TC-018 Perder el fencing devuelve a la cola | A3 | `test/unit/resilience/resilient-event-consume-processor.test.ts:118` | superada |
