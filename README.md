# @resilientmq/core

RabbitMQ consumer and publisher for Node.js, part of ResilientMQ: publisher confirms, delayed retries, a dead-letter queue, recovery of lost connections, and contracts for a persistent inbox and outbox. Delivery is at least once.

```bash
npm install @resilientmq/core
```

## Documentation

- [Documentation](docs/en/index.md) ([Spanish](docs/es/index.md))
- [First use](docs/en/getting-started/first-use.md)
- [A full example](docs/en/guides/full-example.md)
- [Reference: consumer](docs/en/reference/consumer.md) and [publisher](docs/en/reference/publisher.md)
- [Troubleshooting](docs/en/guides/troubleshooting.md)
- [Changelog](CHANGELOG.md)

## Connectors

- [`@resilientmq/mongoose-connector`](https://github.com/resilientmq/mongoose-connector) for MongoDB
- [`@resilientmq/prisma-connector`](https://github.com/resilientmq/prisma-connector) for SQL databases

## Development

```bash
npm ci
npm run test:unit
npm run test:integration
```

## License

MIT
