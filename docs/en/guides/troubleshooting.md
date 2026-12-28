---
title: Troubleshooting
summary: Common symptoms, their causes and what to do.
order: 100
---

## `publish()` rejects with `was returned as unroutable`

The queue does not exist, or no queue is bound to the exchange for that routing key. Start the consumer first, or check the bindings.

## `start()` fails with `PRECONDITION_FAILED`

A queue or exchange exists with other arguments. The declaration of the publisher and the consumer must match it. Delete it, or use the same options.

## Messages disappear after a failure

There is no `deadLetterQueue`. Add one.

## A retry happens only after several minutes

After a timeout or an abort, the inbox lease stays until `processingLeaseMs` passes (default 330 s). The redeliveries get `busy` and are requeued until then. Lower both `processingTimeoutMs` and `processingLeaseMs`.

## A message reaches the dead-letter queue and the handler never ran

The error is `Maximum delivery attempts (N) exceeded`. On a quorum queue, requeues count as attempts, and a busy lease requeues every 250 ms or less. Use a classic queue, or keep this case in mind when you read the dead-letter queue and publish those messages again.

## `Failed to connect to store after 3 attempts`

`start()` could not read from the store. Check the database connection and that the database is connected before `start()`.

## A handler ran twice

Delivery is at least once. A confirm or a database write can be lost. Make the handler idempotent with the `messageId`.

## No logs appear

The default level is `none`. Call `setLogLevel('info')`.
