---
id: UC-003
name: publishPendingEvents
title: Publicar los eventos pendientes
actor: Developer
package: Publicación
status: draft
origin: code
sourceOfTruth: code
requirement: RF-003
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-003 Publicar los eventos pendientes

Objetivo: publicar lo que guarda el outbox, desde una o varias réplicas.

| Campo | Valor |
| --- | --- |
| Actor | Desarrollador |
| Nivel | Objetivo de usuario |
| Evidencia | `src/resilience/resilient-event-publisher.ts:103`, `src/resilience/resilient-event-publisher.ts:152`, `src/resilience/resilient-event-publisher.ts:354` |

## Precondiciones

- El store tiene `claimPendingEvents`, `completePublishedEvent` y `releasePublishEvent`.

## Postcondiciones

- Éxito: cada evento reservado se confirma y se marca como publicado.
- Fallo: el evento fallido se libera y puede reservarse más tarde.

## Flujo principal

| Paso | Actor | Sistema |
| --- | --- | --- |
| 1 | Llama a `processPendingEvents()`, o configura `pendingEventsCheckIntervalMs` | Reserva un lote |
| 2 | Espera a la pasada | Publica el lote con concurrencia y ritmo limitados, y reserva el siguiente mientras los lotes vengan llenos |

## Flujos alternativos

| ID | Empieza en el paso | Condición | Comportamiento | Termina |
| --- | --- | --- | --- | --- |
| A1 | 1 | Al store le falta un método | La pasada se rechaza | Termina |
| A2 | 2 | Falla una publicación | La libera con `nextAttemptAt`, lo registra y sigue | Paso 2 |
| A3 | 2 | La reserva se había perdido al llegar la confirmación | Registra un error; el evento puede publicarse otra vez | Paso 2 |
| A4 | 2 | `disconnect()` durante la pasada | No hace más reservas | Termina |
| A5 | 2 | A una reserva le queda menos de `confirmTimeoutMs` de lease en su turno | No la envía; se vuelve a reservar cuando caduca el lease. La pasada termina si un lote entero está así | Paso 2 |

Reglas: RN-001, RN-004, RN-005.

## Especificación

![Especificación de publishPendingEvents](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "publishPendingEvents" as publishPendingEvents {
  state "Turno del desarrollador" as ActorTurn
  state claim <<choice>>
  state "Publicando un lote" as Batch
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> claim : processPendingEvents()
  claim -down[bold]-> Batch : [eventos reservados]
  claim -right[dashed]-> [*] : error: [falta un método] A1
  state more <<choice>>
  Batch -down[bold]-> more
  more -up[bold]-> claim : [lleno]
  Batch -left[dashed]-> Batch : error: publicación A2\nerror: reserva perdida A3\nerror: lease corto A5
  Batch -right[dotted]-> [*] : cancel disconnect() A4
  more -down[bold]-> [*] : [último]
}
@enduml
```

## Análisis

| Clase | Estereotipo | Atiende | Flujos |
| --- | --- | --- | --- |
| `ResilientEventPublisher` | control | La pasada | A1, A2, A3, A4, A5 |
| `EventStore` | boundary | Reservas del outbox | A1, A3 |

## Diseño

![Secuencia de publishPendingEvents](./sequence.svg)

```plantuml sequence
@startuml
!theme plain
skinparam maxMessageSize 170
skinparam wrapWidth 190
participant "ResilientEventPublisher" as P
participant "EventStore" as S
participant "RabbitMQ" as R
[-> P : processPendingEvents() (A1)
loop mientras los lotes vengan llenos
  P -> S : claimPendingEvents()
  loop cada reserva con lease suficiente (si no, A5)
    P -> R : publicación
    alt confirmado
      P -> S : completePublishedEvent()
      note over P, S : false: reserva perdida (A3)
    else fallo (A2)
      P -> S : releasePublishEvent()
    end
  end
end
note over P : disconnect() detiene el bucle (A4)
@enduml
```

| Elemento | Tipo | Código | Flujos |
| --- | --- | --- | --- |
| `processPendingEvents()` | Método | `ResilientEventPublisher` | A1, A4 |
| `publishClaim()` | Método privado | `ResilientEventPublisher` | A2, A3 |
| `hasLeaseTime()` | Método privado | `ResilientEventPublisher` | A5 |

## Implementación

| Elemento | Ubicación | Verificado |
| --- | --- | --- |
| `processPendingEventsInternal` | `src/resilience/resilient-event-publisher.ts:152` | leído |
| `publishClaim` | `src/resilience/resilient-event-publisher.ts:220` | leído |
| `startPendingEventsCheck` | `src/resilience/resilient-event-publisher.ts:354` | leído |
| `disconnectInternal` | `src/resilience/resilient-event-publisher.ts:122` | leído |

## Pruebas

| Prueba | Cubre | Ubicación | Resultado |
| --- | --- | --- | --- |
| TC-012 El modo diferido necesita los métodos con fencing | A1 | `test/unit/resilience/resilient-event-publisher.test.ts:157` | superada |
| TC-013 Una fila fallida se libera | A2 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:75` | superada |
| TC-014 El contrato rechaza un cierre atrasado | A3 | `test/unit/resilience/consumer-graceful-shutdown-preservation.test.ts:5` | superada |
| TC-015 Una sola pasada por proceso | A4 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:100` | superada |
| TC-024 Una reserva sin tiempo no se envía | A5 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:140` | superada |
| TC-025 Una reserva caducada no se envía dos veces | A5 | `test/unit/resilience/resilient-event-publisher-pending-events.test.ts:110` | superada |
