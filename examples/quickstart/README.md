# Quickstart

RabbitMQ, a publisher and a consumer. It shows an event processed once, the same event published again and skipped, and a failing event that is retried and ends in the dead-letter queue.

It needs Docker with Compose. From this directory:

```bash
docker compose up
```

The application image is built from the sources of this repository; after changing them, run `docker compose up --build`. No port is published on your machine. The broker credentials in `compose.yaml` are only for this example.

## Expected output

Copied from a real run, without the lines that Compose prints about the containers. The consumer and the publisher write at the same time, so the order of neighbouring lines can differ.

```text
consumer-1  | Consuming quickstart.events
publisher-1  | Publishing a new order: order-1001
consumer-1   | Processed order-1001: total 42
publisher-1  | Publishing the same order again: order-1001
consumer-1   | Skipped order-1001: already processed, acknowledged without running the handler
publisher-1  | Publishing a payment whose handler always fails: payment-2001
consumer-1   | Attempt 1 of payment-2001 fails
consumer-1   |     retry of payment-2001 in 2000 ms
consumer-1   | Attempt 2 of payment-2001 fails
consumer-1   |     retry of payment-2001 in 2000 ms
consumer-1   | Attempt 3 of payment-2001 fails
consumer-1   |     payment-2001 moved to the dead-letter queue
consumer-1   | In quickstart.events.dead: payment-2001 {"amount":42}
consumer-1   |     attempts: 3, error: payment gateway unavailable
consumer-1   | Handler runs:
consumer-1   |     order-1001: 1
consumer-1   |     payment-2001: 3
consumer-1   | Demo finished. Press Ctrl+C to stop.
```

`publisher-1` exits after the third event. The consumer keeps running: press Ctrl+C, and it finishes and closes its connection before the containers stop.

```text
consumer-1   | Stopping the consumer
consumer-1   | Consumer stopped
consumer-1 exited with code 0
```

Remove everything that the example created:

```bash
docker compose down -v
docker image rm rmq-quickstart-app
```

## Files

| File | Content |
|---|---|
| `consumer.mjs` | Handlers, retry and dead-letter queues, and what is printed |
| `publisher.mjs` | The three publications |
| `in-memory-store.mjs` | Inbox that skips duplicates. **Only for this example**: it lives in process memory, so it forgets everything on restart and is not shared between replicas |
| `topology.mjs` | Queue names and retry settings |

For a persistent inbox, use one of the [connectors](../../README.md#connectors) or [write an event store](https://docs.didactika.org/en/packages/resilientmq-core/guides/write-an-event-store/).
