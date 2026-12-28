---
id: GLO
status: draft
origin: code
sourceOfTruth: code
---

# Glosario

Un término para cada significado, usado por el modelo y las fichas. "Evitar" enumera otras palabras para él.

| Término | Significado | Evitar |
| --- | --- | --- |
| Evento | Un mensaje con identidad (`messageId`), tipo y contenido |  |
| Entrega | Cada vez que RabbitMQ entrega un mensaje a un consumidor |  |
| Intento | Número de la entrega, desde 1, calculado con cabeceras de RabbitMQ |  |
| Destino | Lo que se hace con una entrega: `ack`, `reject` o `requeue` |  |
| Store | Una implementación de `EventStore` que aporta la aplicación o un conector |  |
| Conector | Un paquete que implementa un store sobre una base de datos |  |
| Inbox | Registros de eventos consumidos, para saltar duplicados ya completados |  |
| Outbox | Registros de eventos por publicar |  |
| Reserva | La operación atómica que concede un lease sobre un registro |  |
| Lease | Tiempo durante el que un proceso es dueño de un registro |  |
| Token de fencing | Valor que devuelve una reserva y que las escrituras posteriores deben presentar |  |
| Identidad de servicio | `serviceId`: hash común a las réplicas de un servicio |  |
| Identidad de instancia | `instanceId`: identificador aleatorio de un objeto consumidor o publicador |  |
| Confirmación | La confirmación de publicación de RabbitMQ |  |
