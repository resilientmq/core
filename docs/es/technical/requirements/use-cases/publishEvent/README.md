---
id: UC-002
name: publishEvent
title: Publicar un evento
actor: Developer
package: Publicación
status: draft
origin: code
sourceOfTruth: code
requirement: RF-002
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-002 Publicar un evento

Objetivo: enviar un evento y saber que RabbitMQ lo tiene, o guardarlo en el outbox.

| Campo | Valor |
| --- | --- |
| Actor | Desarrollador |
| Nivel | Objetivo de usuario |
| Evidencia | `src/resilience/resilient-event-publisher.ts:63`, `src/resilience/resilient-event-publisher.ts:269` |

## Precondiciones

- La cola de destino existe, o hay una cola enlazada al exchange.

## Postcondiciones

- Éxito: RabbitMQ ha confirmado la publicación, o el evento queda guardado para después.
- Fallo: `publish()` se rechaza. Con store, el evento permanece en el outbox.

## Flujo principal

| Paso | Actor | Sistema |
| --- | --- | --- |
| 1 | Crea el publicador con un destino | Valida la configuración |
| 2 | Llama a `publish(event)` | Si hay store lo guarda y reserva, lo publica y espera la confirmación |
| 3 | Llama a `disconnect()` | Espera a las publicaciones activas y cierra |

## Flujos alternativos

| ID | Empieza en el paso | Condición | Comportamiento | Termina |
| --- | --- | --- | --- | --- |
| A1 | 1 | Configuración no válida | El constructor lanza un error | Termina |
| A2 | 2 | La identidad ya está publicada | Se resuelve sin publicar | Paso 3 |
| A3 | 2 | `storeOnly` o `instantPublish: false` | Solo guarda | Paso 3 |
| A4 | 2 | No se consigue la reserva, o le queda menos de `confirmTimeoutMs` de lease cuando se puede enviar | Se resuelve sin publicar | Paso 3 |
| A5 | 2 | El envío falla dos veces, o no se puede abrir la conexión | Libera la reserva y se rechaza | Paso 3 |

Reglas: RN-001, RN-005, RN-007.

## Especificación

![Especificación de publishEvent](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "publishEvent" as publishEvent {
  state "Turno del desarrollador" as ActorTurn
  state configured <<choice>>
  state "Preparado" as Ready
  state outcome <<choice>>
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> configured : new
  configured -down[bold]-> Ready : [válida]
  configured -right[dashed]-> [*] : error: [opción errónea] A1
  Ready -down[bold]-> outcome : publish()
  outcome -up[bold]-> Ready : confirmado
  outcome -up-> Ready : ya publicado A2\nsolo guardado A3\nsin reserva A4
  outcome -left[dashed]-> Ready : error: envío A5
  Ready -down[bold]-> [*] : disconnect()
}
@enduml
```

## Análisis

| Clase | Estereotipo | Atiende | Flujos |
| --- | --- | --- | --- |
| `ResilientEventPublisher` | control | Encolar, reservar y publicar | A1, A2, A3, A4, A5 |
| `AmqpQueue` | boundary | RabbitMQ | A5 |
| `EventStore` | boundary | Outbox de la aplicación | A2, A3, A4 |

## Diseño

![Secuencia de publishEvent](./sequence.svg)

```plantuml sequence
@startuml
!theme plain
skinparam maxMessageSize 170
skinparam wrapWidth 190
participant "ResilientEventPublisher" as P
participant "EventStore" as S
participant "AmqpQueue" as Q
participant "RabbitMQ" as R
[-> P : new (A1)
[-> P : publish()
opt con store
  P -> S : saveEventIfNotExists()
  note over P, S : publicado (A2) o solo guardado (A3): vuelve
  P -> S : claimPublishEvent()
  note over P, S : null: vuelve (A4)
end
P -> Q : publish()
Q -> R : publicación
alt confirmado
  R --> Q : confirm
  P -> S : completePublishedEvent()
else segundo fallo (A5)
  P -> S : releasePublishEvent()
  P -->] : error
end
@enduml
```

| Elemento | Tipo | Código | Flujos |
| --- | --- | --- | --- |
| `publish()` | Método | `ResilientEventPublisher` | A2, A3, A4 |
| `publishConfirmed()` | Método privado | `ResilientEventPublisher` | A5 |
| `validateConfig()` | Método privado | `ResilientEventPublisher` | A1 |

## Implementación

| Elemento | Ubicación | Verificado |
| --- | --- | --- |
| `publish` | `src/resilience/resilient-event-publisher.ts:63` | leído |
| `publishClaim` | `src/resilience/resilient-event-publisher.ts:224` | leído |
| `publishConfirmed` | `src/resilience/resilient-event-publisher.ts:269` | leído |
| `leavesChannelUsable` | `src/resilience/resilient-event-publisher.ts:328` | leído |
| `publishRaw` | `src/broker/amqp-queue.ts:115` | leído |

## Pruebas

| Prueba | Cubre | Ubicación | Resultado |
| --- | --- | --- | --- |
| TC-007 Se exige un destino | A1 | `test/unit/resilience/resilient-event-publisher.test.ts:22` | superada |
| TC-008 Una identidad publicada no se reenvía | A2 | `test/unit/resilience/resilient-event-publisher.test.ts:86` | superada |
| TC-009 `storeOnly` necesita store | A3 | `test/unit/resilience/resilient-event-publisher.test.ts:181` | superada |
| TC-010 Reserva y cierre | A4 | `test/unit/resilience/resilient-event-publisher.test.ts:73` | superada |
| TC-011 Una reserva fallida se libera | A5 | `test/unit/resilience/resilient-event-publisher.test.ts:125` | superada |
