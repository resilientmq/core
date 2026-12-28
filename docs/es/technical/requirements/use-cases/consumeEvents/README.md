---
id: UC-001
name: consumeEvents
title: Consumir eventos
actor: Developer
package: Consumo
status: draft
origin: code
sourceOfTruth: code
requirement: RF-001
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-001 Consumir eventos

Objetivo: atender cada mensaje de una cola, con reintentos diferidos y cola de mensajes muertos.

| Campo | Valor |
| --- | --- |
| Actor | Desarrollador |
| Nivel | Objetivo de usuario |
| Evidencia | `src/resilience/resilient-consumer.ts:45`, `src/resilience/resilient-consumer.ts:69`, `src/resilience/resilient-event-consume-processor.ts:82` |

## Precondiciones

- RabbitMQ es accesible.
- El store, si se usa, está conectado.

## Postcondiciones

- Éxito: el handler se ha ejecutado y la entrega se ha confirmado.
- Fallo: el mensaje se reintenta, pasa a la cola de mensajes muertos, vuelve a la cola o, sin esa cola, se descarta.

## Flujo principal

| Paso | Actor | Sistema |
| --- | --- | --- |
| 1 | Crea el consumidor con una cola y handlers | Valida la configuración |
| 2 | Llama a `start()` | Comprueba el store, conecta, declara colas y exchanges y consume |
| 3 | Atiende un evento | Lo reserva, ejecuta middleware y handler, registra `DONE` y confirma |
| 4 | Llama a `stop()` | Aborta los handlers, cancela el consumidor, espera y cierra |

## Flujos alternativos

| ID | Empieza en el paso | Condición | Comportamiento | Termina |
| --- | --- | --- | --- | --- |
| A1 | 1 | Configuración no válida | El constructor lanza un error | Termina |
| A2 | 2 | Falla la comprobación del store o la primera conexión | `start()` se rechaza | Termina |
| A3 | 3 | El handler falla o agota su tiempo, quedan intentos y hay cola de reintentos | Registra `RETRY` (no tras agotar el tiempo) y rechaza hacia la cola de reintentos | Paso 3 |
| A4 | 3 | El fallo es definitivo | Publica el mensaje muerto, registra `ERROR` y confirma. Si la publicación falla, libera la reserva y rechaza o reencola | Paso 3 |
| A5 | 3 | El evento está completado o reservado por otro proceso | Confirma el duplicado, o retiene o devuelve la entrega a la cola | Paso 3 |
| A6 | 3 | Se cierra la conexión o el canal, o RabbitMQ cancela el consumidor | Aborta los handlers y reconecta con una espera creciente | Paso 3 |

Reglas: RN-001, RN-002, RN-003, RN-005, RN-006.

## Especificación

![Especificación de consumeEvents](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "consumeEvents" as consumeEvents {
  state "Turno del desarrollador" as ActorTurn
  state configured <<choice>>
  state "Creado" as Created
  state started <<choice>>
  state "Consumiendo" as Consuming
  state result <<choice>>
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> configured : new
  configured -down[bold]-> Created : [válida]
  configured -right[dashed]-> [*] : error: [opción errónea] A1
  Created -down[bold]-> started : start()
  started -down[bold]-> Consuming : [conectado]
  started -right[dashed]-> [*] : error: A2
  Consuming -down[bold]-> result : entrega
  result -up[bold]-> Consuming : ack
  result -up[dashed]-> Consuming : duplicado u ocupado A5\nerror: reintento A3\nerror: definitivo A4
  state "Reconectando" as Reconnecting
  Consuming -right[dashed]-> Reconnecting : error: A6
  Reconnecting -left[bold]-> Consuming
  Consuming -down[bold]-> [*] : stop()
}
@enduml
```

## Análisis

| Clase | Estereotipo | Atiende | Flujos |
| --- | --- | --- | --- |
| `ResilientConsumer` | control | Arranque, parada y recuperación | A1, A2, A6 |
| `ResilientEventConsumeProcessor` | control | Cada entrega | A3, A4, A5 |
| `AmqpQueue` | boundary | RabbitMQ | A2, A6 |

## Diseño

![Secuencia de consumeEvents](./sequence.svg)

```plantuml sequence
@startuml
!theme plain
skinparam maxMessageSize 170
skinparam wrapWidth 190
participant "RabbitMQ" as R
participant "ResilientConsumer" as C
participant "ResilientEventConsumeProcessor" as P
participant "EventStore" as S
[-> C : new (A1)
[-> C : start() (A2)
C -> R : declarar y consumir
R -> C : entrega
C -> P : processRaw()
P -> S : claimConsumeEvent()
alt completado u ocupado (A5)
  P --> C : ack o requeue
else acquired
  P -> P : handler
  alt éxito
    P -> S : DONE
    P --> C : ack
  else quedan intentos (A3)
    P -> S : RETRY
    P --> C : reject
  else definitivo (A4)
    P -> R : mensaje muerto
    P -> S : ERROR
    P --> C : ack
  end
end
C -> R : destino
R -> C : canal cerrado o consumidor cancelado (A6)
@enduml
```

| Elemento | Tipo | Código | Flujos |
| --- | --- | --- | --- |
| `start()` / `stop()` | Método | `ResilientConsumer` | A2 |
| `processRaw()` | Método | `ResilientEventConsumeProcessor` | A3, A4, A5 |
| `recover()` | Método privado | `ResilientConsumer` | A6 |
| `validateConfig()` | Método privado | `ResilientConsumer` | A1 |

## Implementación

| Elemento | Ubicación | Verificado |
| --- | --- | --- |
| `validateConfig` | `src/resilience/resilient-consumer.ts:317` | leído |
| `setupQueuesAndExchanges` | `src/resilience/resilient-consumer.ts:181` | leído |
| `recover` | `src/resilience/resilient-consumer.ts:148` | leído |
| `stopInternal` | `src/resilience/resilient-consumer.ts:80` | leído |
| `process` | `src/resilience/resilient-event-consume-processor.ts:82` | leído |
| `claimWhenAvailable` | `src/resilience/resilient-event-consume-processor.ts:308` | leído |
| `deadLetterOrDiscard` | `src/resilience/resilient-event-consume-processor.ts:503` | leído |
| `runHandler` | `src/resilience/resilient-event-consume-processor.ts:420` | leído |

## Pruebas

| Prueba | Cubre | Ubicación | Resultado |
| --- | --- | --- | --- |
| TC-001 Se valida la configuración | A1 | `test/unit/resilience/resilient-consumer.test.ts:23` | superada |
| TC-002 El arranque falla sin store | A2 | `test/unit/resilience/resilient-consumer.test.ts:68` | superada |
| TC-003 Un intento fallido se rechaza | A3 | `test/unit/resilience/resilient-event-consume-processor.test.ts:100` | superada |
| TC-004 Mensaje muerto antes de confirmar | A4 | `test/unit/resilience/resilient-event-consume-processor.test.ts:137` | superada |
| TC-005 Un lease vigente retrasa la entrega | A5 | `test/unit/resilience/resilient-event-consume-processor.test.ts:63` | superada |
| TC-006 Recuperación tras un error de conexión | A6 | `test/unit/resilience/resilient-consumer.test.ts:79` | superada |
| TC-022 Un consumidor cancelado es un canal perdido | A6 | `test/unit/broker/amqp-queue.test.ts:134` | superada |
| TC-023 Un mensaje muerto fallido libera la reserva | A4 | `test/unit/resilience/resilient-event-consume-processor.test.ts:158` | superada |
