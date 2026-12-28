---
id: UC-005
name: observeRuntime
title: Observar la ejecución
actor: Developer
package: Observabilidad
status: draft
origin: code
sourceOfTruth: code
requirement: RF-005
layout: single
includes:
extends:
entryPoints:
interface:
---

# UC-005 Observar la ejecución

Objetivo: ver lo que hacen el consumidor y el publicador.

| Campo | Valor |
| --- | --- |
| Actor | Desarrollador |
| Nivel | Objetivo de usuario |
| Evidencia | `src/logger/logger.ts:89`, `src/metrics/metrics-collector.ts:97`, `src/metrics/metrics-collector.ts:161` |

## Precondiciones

- Ninguna.

## Postcondiciones

- Éxito: las líneas de registro y los eventos de métricas llegan a la aplicación.
- Fallo: un sink que falla se ignora; los mensajes no se ven afectados.

## Flujo principal

| Paso | Actor | Sistema |
| --- | --- | --- |
| 1 | Fija el nivel de registro y el muestreo | Desde entonces escribe en la consola |
| 2 | Activa `metricsEnabled` o pasa un `metricsSink` | Emite un evento por transición |
| 3 | Llama a `getMetrics()` | Devuelve los contadores |

## Flujos alternativos

| ID | Empieza en el paso | Condición | Comportamiento | Termina |
| --- | --- | --- | --- | --- |
| A1 | 2 | El sink lanza un error o se rechaza | Se ignora el error | Paso 3 |
| A2 | 2 | El búfer de `BufferedMetricsSink` está lleno | Descarta el evento más antiguo | Paso 3 |
| A3 | 3 | Las métricas no están activadas | Devuelve `undefined` | Termina |

## Especificación

![Especificación de observeRuntime](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "observeRuntime" as observeRuntime {
  state "Turno del desarrollador" as ActorTurn
  state "Emitiendo" as Emitting
  state enabled <<choice>>
  state "Contadores mostrados" as Shown
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> Emitting : setLogLevel()
  Emitting -left[dashed]-> Emitting : búfer lleno A2\nerror: falla el sink A1
  Emitting -down[bold]-> enabled : getMetrics()
  enabled -down[bold]-> Shown : [activadas]
  enabled -right[dashed]-> [*] : error: devuelve undefined A3
  Shown -down[bold]-> [*]
}
@enduml
```

## Análisis

| Clase | Estereotipo | Atiende | Flujos |
| --- | --- | --- | --- |
| `MetricsCollector` | entity | Contadores en memoria | A3 |
| `BufferedMetricsSink` | control | Un sink lento | A1, A2 |

## Diseño

| Elemento | Tipo | Código | Flujos |
| --- | --- | --- | --- |
| `MetricsSink` | Interfaz | `metrics-collector.ts` | A1 |
| `BufferedMetricsSink` | Clase | `metrics-collector.ts` | A1, A2 |
| `getMetrics()` | Método | `ResilientConsumer`, `ResilientEventPublisher` | A3 |

## Implementación

| Elemento | Ubicación | Verificado |
| --- | --- | --- |
| `log` | `src/logger/logger.ts:165` | leído |
| `MetricsCollector` | `src/metrics/metrics-collector.ts:97` | leído |
| `BufferedMetricsSink` | `src/metrics/metrics-collector.ts:161` | leído |
| `composeMetricsSink` | `src/resilience/resilient-consumer.ts:267` | leído |

## Pruebas

| Prueba | Cubre | Ubicación | Resultado |
| --- | --- | --- | --- |
| TC-019 Un backend que falla no afecta a la entrega | A1 | `test/unit/resilience/resilient-event-publisher-extended.test.ts:37` | superada |
| TC-020 Las métricas quedan fuera de la publicación | A2 | `test/unit/resilience/resilient-event-publisher-extended.test.ts:47` | superada |
| TC-021 Métricas solo si se activan | A3 | `test/unit/resilience/resilient-consumer.test.ts:132` | superada |
