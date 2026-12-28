---
id: DEC-001
status: draft
origin: code
sourceOfTruth: code
---

# DEC-001 RabbitMQ cuenta los intentos

## Contexto

Un reintento pasa por la cola de reintentos y vuelve desde RabbitMQ. En cada entrega hay que saber el número de intento.

## Decisión

El intento se deriva de `x-delivery-count` y de las entradas `rejected` de `x-death` de la cola principal. Se ignoran `x-acquired-count` y las cabeceras de la aplicación.

## Consecuencias

- Una conexión cerrada con entregas sin confirmar puede gastar un intento.
- Cuando devolver a la cola gastaría un intento, un inbox ocupado o no disponible retiene la entrega, que ocupa un hueco de `prefetch`.
- Un mensaje reintentado vuelve por el exchange por defecto, con el nombre de la cola como routing key.
