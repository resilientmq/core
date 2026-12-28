---
id: DEC-002
status: draft
origin: code
sourceOfTruth: code
---

# DEC-002 Leases with fencing tokens, without renewal

## Context

Several replicas work on the same records, and a process can stop at any point.

## Decision

A claim gives a lease and a token. Later writes need the token. No process renews a lease.

## Consequences

- A record of a stopped process is recovered when its lease expires, not before.
- A failed dead-letter publication, or a failed `RETRY` or `ERROR` write, leaves the inbox record in `PROCESSING` until the lease expires.
- A pending pass claims a whole batch at once. With a low rate and a large batch, claims can expire before they are published, and another replica can publish them.
