# @resilientmq/core

RabbitMQ consumer and publisher for Node.js, part of ResilientMQ: publisher confirms, delayed retries, a dead-letter queue, recovery of lost connections, and contracts for a persistent inbox and outbox. Delivery is at least once.

```bash
npm install @resilientmq/core
```

The package is also on [JSR](https://jsr.io/@resilientmq/core):

```bash
npx jsr add @resilientmq/core
deno add jsr:@resilientmq/core
```

Deno needs the `--allow-net` and `--allow-env` permissions to run it.

The package works as an ES module and as CommonJS, with TypeScript declarations for both:

```js
import {ResilientConsumer, ResilientEventPublisher} from '@resilientmq/core';
```

```js
const {ResilientConsumer, ResilientEventPublisher} = require('@resilientmq/core');
```

## Example

[`examples/quickstart`](https://github.com/resilientmq/core/tree/master/examples/quickstart) runs RabbitMQ, a publisher and a consumer with `docker compose up`, and shows a processed event, retries, the dead-letter queue and a duplicate.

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
