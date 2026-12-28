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
- A failed dead-letter publication releases the inbox claim as `RETRY`.
- A failed `RETRY` or `ERROR` write leaves the inbox record in `PROCESSING` until the lease expires.
- A pending pass claims a whole batch at once. A claim with less than `confirmTimeoutMs` of lease left at its turn is not sent: it is claimed again after it expires, so a low rate with a large batch delays publications.
