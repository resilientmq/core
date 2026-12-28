---
title: Configure logging
summary: Choose the log level, sampling and timestamps.
order: 60
---

Logging is off by default. The settings apply to the whole process, for every consumer, publisher and connector.

```ts
import {setLogLevel, setLogSampling, setLogTimestamps} from '@resilientmq/core';

setLogLevel('info');
setLogTimestamps(false);
setLogSampling({info: 1, debug: 10});
```

At `info` the consumer logs each delivery, each success and each scheduled retry, and the publisher logs each confirmed publication. Dead letters and final failures are `error`. Claims, duplicates, busy leases, ignored events and aborts are `debug`.

When `NODE_ENV` is `production`, only 1 of 50 `info` messages and 1 of 200 `debug` messages is written. Set `setLogSampling`, or the variables in [Logging and metrics](page:reference/logging-and-metrics), to change it.
