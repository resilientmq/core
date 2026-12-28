# @resilientmq/core

RabbitMQ consumer and publisher for Node.js, part of ResilientMQ: publisher confirms, delayed retries, a dead-letter queue, recovery of lost connections, and contracts for a persistent inbox and outbox. Delivery is at least once.

```bash
npm install @resilientmq/core
```

## Documentation

- [Documentation](https://docs.didactika.org/en/packages/resilientmq-core/) ([Spanish](https://docs.didactika.org/es/packages/resilientmq-core/))
- [First use](https://docs.didactika.org/en/packages/resilientmq-core/getting-started/first-use/)
- [A full example](https://docs.didactika.org/en/packages/resilientmq-core/guides/full-example/)
- Reference: [consumer](https://docs.didactika.org/en/packages/resilientmq-core/reference/consumer/) and [publisher](https://docs.didactika.org/en/packages/resilientmq-core/reference/publisher/)
- [Troubleshooting](https://docs.didactika.org/en/packages/resilientmq-core/guides/troubleshooting/)
- [Technical documentation](https://docs.didactika.org/en/packages/resilientmq-core/technical/)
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
