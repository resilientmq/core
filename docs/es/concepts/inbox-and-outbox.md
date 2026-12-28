---
title: Inbox y outbox
summary: Cómo se reclaman los eventos con leases y tokens de fencing, y qué significa cada estado.
order: 20
---

Los dos son opcionales. Se entrega un `store` al consumidor o al publicador. Los conectores proporcionan uno.

## Inbox

Antes de ejecutar el manejador, el consumidor reclama el evento. La reclamación tiene tres resultados:

- `completed`: el evento está en un estado final. La entrega se confirma como duplicado.
- `busy`: un lease no vencido posee el evento. La entrega se reencola o se retiene, consulta [Entrega y reintentos](page:concepts/delivery).
- `acquired`: se ejecuta el manejador. La reclamación devuelve un token de fencing.

| De | A | Cuándo |
|---|---|---|
| (nuevo) | `PROCESSING` | La reclamación inserta el evento |
| `PROCESSING` | `DONE` | El manejador termina bien |
| `PROCESSING` | `RETRY` | El manejador falla y quedan intentos, o falla la publicación en la cola de mensajes muertos |
| `PROCESSING` | `ERROR` | El fallo es definitivo, tras confirmarse la publicación en la cola de mensajes muertos |
| `RETRY` | `PROCESSING` | La siguiente entrega lo reclama |
| `PROCESSING` | `PROCESSING` | Otro proceso lo reclama cuando vence el lease |

Solo el token de fencing vigente puede escribir `DONE`, `RETRY` o `ERROR`. Un manejador rezagado no puede sobrescribir al nuevo propietario.

La identidad del inbox incluye un hash de `serviceId` y del nombre de la cola. Si no se indica `serviceId`, se usa el nombre de la cola. Todas las réplicas de un servicio deben usar los mismos valores.

El lease no se renueva. `processingLeaseMs` debe ser mayor que `processingTimeoutMs`.

Algunos casos dejan el evento en `PROCESSING` hasta que vence el lease: un tiempo de procesamiento agotado cuando quedan intentos, un manejador abortado que no vuelve a tiempo y una escritura fallida de `RETRY` o `ERROR`. Hasta entonces, las reentregas reciben `busy`. Un manejador que vuelve tras un aborto deja el evento en `RETRY`, así que la siguiente entrega puede reclamarlo.

## Outbox

| De | A | Cuándo |
|---|---|---|
| (nuevo) | `PENDING_PUBLICATION` | `publish()` guarda el evento, una vez por identidad |
| `PENDING_PUBLICATION` o `PUBLICATION_ERROR` | reclamado | Un publicador toma un lease |
| reclamado | `PUBLISHED` | RabbitMQ confirma y el publicador sigue siendo el propietario |
| reclamado | `PUBLICATION_ERROR` | La publicación falla. Puede reclamarse de nuevo tras `outboxRetryDelayMs` |
| reclamado | reclamado | Otro publicador lo toma cuando vence el lease |

Una pasada de pendientes no envía una reclamación a cuyo lease le queda menos de `confirmTimeoutMs` cuando le llega el turno. Esa fila sigue reclamada hasta que vence el lease y entonces se vuelve a reclamar.

El nombre del estado reclamado lo elige el almacén. Los conectores usan `PUBLISHING`.

Un proceso puede fallar después de la confirmación y antes de escribir `PUBLISHED`. La fila se publica entonces otra vez. Por eso la entrega es al menos una vez.

La librería no escribe tus datos de dominio y la fila del outbox en una misma transacción de base de datos.
