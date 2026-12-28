---
id: GLO
status: draft
origin: code
sourceOfTruth: code
---

# Glossary

One term for one meaning, used by the model and the cards. "Avoid" lists other words for it.

| Term | Meaning | Avoid |
| --- | --- | --- |
| Event | A message with an identity (`messageId`), a type and a payload |  |
| Delivery | One hand-over of a message by RabbitMQ to a consumer |  |
| Attempt | Number of the delivery, from 1, computed from RabbitMQ headers |  |
| Disposition | What is done with a delivery: `ack`, `reject` or `requeue` |  |
| Store | An implementation of `EventStore` given by the application or a connector |  |
| Connector | A package that implements a store on a database |  |
| Inbox | Records of consumed events, used to skip completed duplicates |  |
| Outbox | Records of events to publish |  |
| Claim | The atomic operation that gives a lease on a record |  |
| Lease | Time during which one process owns a record |  |
| Fencing token | Value returned by a claim that later writes must present |  |
| Service identity | `serviceId`: hash shared by the replicas of one service |  |
| Instance identity | `instanceId`: random identifier of one consumer or publisher object |  |
| Confirm | The publisher confirm of RabbitMQ |  |
