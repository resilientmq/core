---
id: DEC-002
status: draft
origin: code
sourceOfTruth: code
---

# DEC-002 Leases con tokens de fencing, sin renovación

## Contexto

Varias réplicas trabajan sobre los mismos registros y un proceso puede detenerse en cualquier punto.

## Decisión

Una reserva concede un lease y un token. Las escrituras posteriores necesitan el token. Ningún proceso renueva un lease.

## Consecuencias

- El registro de un proceso detenido se recupera cuando caduca su lease, no antes.
- Una publicación fallida en la cola de mensajes muertos libera la reserva del inbox como `RETRY`.
- Una escritura fallida de `RETRY` o `ERROR` deja el registro en `PROCESSING` hasta que caduca el lease.
- Una pasada de pendientes reserva un lote entero. Una reserva a cuyo lease le queda menos de `confirmTimeoutMs` en su turno no se envía: se vuelve a reservar cuando caduca, así que un ritmo bajo con un lote grande retrasa las publicaciones.
