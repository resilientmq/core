---
id: DEC-004
status: draft
origin: code
sourceOfTruth: code
---

# DEC-004 Contratos en lugar de una base de datos

## Contexto

El inbox y el outbox necesitan persistencia. La única dependencia de ejecución del paquete es `amqplib`.

## Decisión

El paquete declara `EventStore` y sus tipos de petición. Lo implementan los conectores o la aplicación. Los constructores exigen los métodos atómicos.

## Consecuencias

- Las garantías del inbox y el outbox son las del store que se use.
- La biblioteca no escribe los datos de la aplicación y el registro del outbox en una misma transacción.
