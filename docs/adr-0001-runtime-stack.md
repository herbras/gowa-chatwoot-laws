# ADR 0001: runtime stack

- Status: accepted
- Date: 2026-12-13

## Context

The rulebook has to be readable by an operator, enforceable by a machine, and cheap to run. It also has to survive being extended by someone who did not write it.

The reference stack (`effect` 4.2.0, `xstate` 6.0.0-beta.12, `typescript` 7.0.2, `vitest` 5.1.2, `alchemy` 2.0.0-beta.87) is what this repository targets.

## Decision

1. Use Effect for validation, typed errors and the decision pipeline.
2. Use XState for the lifecycle machine.
3. Use Vitest, including invariant tests over the lawbook itself.
4. Deploy with `wrangler` for now. Do not ship an `alchemy.run.ts` that has never been run.

## Why Alchemy waits

The Worker is a single fetch handler with no database and no queue. Alchemy earns its place when infrastructure is more than one resource and when a recorded state store is required. Writing an unverified `alchemy.run.ts` against a beta provider API would put a broken file in the repository, which is worse than a missing one.

## Consequences

- Deployment is one command, and the file that defines it is small enough to read in full.
- When a D1 table, a queue or a second worker appears, add `@alchemy.run/cloudflare` at the pinned beta, deploy a preview, and record the result here before switching `main` over.
