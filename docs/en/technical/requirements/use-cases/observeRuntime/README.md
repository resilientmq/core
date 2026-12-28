---
id: UC-005
name: observeRuntime
title: Observe the runtime
actor: Developer
package: Observability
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

# UC-005 Observe the runtime

Goal: see what the consumer and the publisher do.

| Field | Value |
| --- | --- |
| Actor | Developer |
| Level | User goal |
| Evidence | `src/logger/logger.ts:89`, `src/metrics/metrics-collector.ts:97`, `src/metrics/metrics-collector.ts:161` |

## Preconditions

- None.

## Postconditions

- Success: log lines and metric events reach the application.
- Failure: a failing sink is ignored; messages are not affected.

## Main flow

| Step | Actor | System |
| --- | --- | --- |
| 1 | Sets the log level and sampling | Writes to the console from then on |
| 2 | Enables `metricsEnabled` or passes a `metricsSink` | Emits one event per transition |
| 3 | Calls `getMetrics()` | Returns the counters |

## Alternative flows

| ID | Starts at step | Condition | Behaviour | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | The sink throws or rejects | The error is ignored | Step 3 |
| A2 | 2 | The buffer of `BufferedMetricsSink` is full | Drops the oldest event | Step 3 |
| A3 | 3 | Metrics are not enabled | Returns `undefined` | Ends |

## Specification

![Specification of observeRuntime](./specification.svg)

```plantuml specification
@startuml
!theme plain
hide empty description
top to bottom direction
state "observeRuntime" as observeRuntime {
  state "Developer turn" as ActorTurn
  state "Emitting" as Emitting
  state enabled <<choice>>
  state "Counters shown" as Shown
  [*] -down[bold]-> ActorTurn
  ActorTurn -down[bold]-> Emitting : setLogLevel()
  Emitting -left[dashed]-> Emitting : buffer full A2\nerror: sink fails A1
  Emitting -down[bold]-> enabled : getMetrics()
  enabled -down[bold]-> Shown : [enabled]
  enabled -right[dashed]-> [*] : error: undefined A3
  Shown -down[bold]-> [*]
}
@enduml
```

## Analysis

| Class | Stereotype | Handles | Flows |
| --- | --- | --- | --- |
| `MetricsCollector` | entity | Counters in memory | A3 |
| `BufferedMetricsSink` | control | A slow sink | A1, A2 |

## Design

| Element | Kind | Code target | Flows |
| --- | --- | --- | --- |
| `MetricsSink` | Interface | `metrics-collector.ts` | A1 |
| `BufferedMetricsSink` | Class | `metrics-collector.ts` | A1, A2 |
| `getMetrics()` | Method | `ResilientConsumer`, `ResilientEventPublisher` | A3 |

## Implementation

| Element | Location | Verified |
| --- | --- | --- |
| `log` | `src/logger/logger.ts:165` | read |
| `MetricsCollector` | `src/metrics/metrics-collector.ts:97` | read |
| `BufferedMetricsSink` | `src/metrics/metrics-collector.ts:161` | read |
| `composeMetricsSink` | `src/resilience/resilient-consumer.ts:267` | read |

## Tests

| Test | Covers | Location | Result |
| --- | --- | --- | --- |
| TC-019 A failing backend does not affect delivery | A1 | `test/unit/resilience/resilient-event-publisher-extended.test.ts:37` | passed |
| TC-020 Metric work stays outside publication | A2 | `test/unit/resilience/resilient-event-publisher-extended.test.ts:47` | passed |
| TC-021 Metrics only when enabled | A3 | `test/unit/resilience/resilient-consumer.test.ts:132` | passed |
