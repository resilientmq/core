---
id: RQ
status: draft
origin: code
sourceOfTruth: code
---

# Catálogo de requisitos

## Funcionales

| ID | Requisito | Prioridad | Origen | Confirmado por | Casos de uso |
| --- | --- | --- | --- | --- | --- |
| RF-001 | Consumir eventos con handlers, reintentos y cola de mensajes muertos | Obligatorio | código | código publicado | consumeEvents |
| RF-002 | Publicar un evento con confirmación, o guardarlo en el outbox | Obligatorio | código | código publicado | publishEvent |
| RF-003 | Publicar los pendientes desde varias réplicas | Obligatorio | código | código publicado | publishPendingEvents |
| RF-004 | Admitir un store escrito fuera del paquete | Obligatorio | código | código publicado | writeEventStore |
| RF-005 | Informar de la actividad con registros y métricas | Obligatorio | código | código publicado | observeRuntime |

## No funcionales

| ID | Atributo de calidad | Requisito | Medida | Prioridad |
| --- | --- | --- | --- | --- |
| RNF-001 | Fiabilidad | Una entrega no se confirma antes de asegurar su resultado (RN-002, RN-003) | Pruebas unitarias del procesador | Obligatorio |
| RNF-002 | Portabilidad | Node.js 18+ | La integración continua usa 18, 20, 22, 24 y 26 | Obligatorio |
