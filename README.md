# GoWA + Chatwoot laws

Business rules for a WhatsApp service desk, written so a machine can enforce them and a person can audit them.

This repository is not a CRM. It is the rulebook that sits between [GoWA](https://github.com/aldinokemal/go-whatsapp-web-multidevice) (the WhatsApp gateway) and [Chatwoot](https://github.com/chatwoot/chatwoot) (the inbox agents work in), plus a small Cloudflare Worker that executes the few rules Chatwoot cannot do alone.

## Why a lawbook

Most CRM setups fail for the same reason: the rules live in people's heads and in chat messages. The result is a pipeline that cannot be audited and a customer who waits.

A law in this repository has six parts, and nothing else:

```
trigger | condition | action | owner | deadline | evidence
```

Plus three fields that make it reviewable:

- **surface**: backend, frontend or UX. A law belongs to exactly one, so two teams never both believe they own it
- **decision**: the single decision the law makes, written as a sentence an operator can read
- **revert**: how to undo it without editing a database

A rule that changes no decision is not a law. It is noise. Delete it.

## Three surfaces, 64 laws

| Surface | Count | Lives in | Answers |
| --- | --- | --- | --- |
| Backend | 35 | Chatwoot automation, the worker, the ledger | who handles this, and what gets recorded |
| Frontend | 14 | the agent console | what a person sees, and what a control refuses to do |
| UX | 15 | copy, confirmation, accessibility | what a person reads, hears, and cannot do by accident |

Frontend laws carry a render budget in milliseconds, because "eventually" is not a behaviour. The test suite refuses a frontend law without one, and refuses a backend law that renders anything.

Every journey carries at least one law on each surface, and the test suite enforces that matrix: no journey is backend-only, and no surface is decoration.

Journey J8 is the desk itself: the bot answers a short list, a human takes money and breakage, and a handoff carries its context. The mechanics behind it, including where conversation context is stored and which setting wins, are in [docs/conversation-model.md](docs/conversation-model.md).

The three surfaces share one event vocabulary, so a single conversation can be traced from a WhatsApp message to the badge an agent sees and the sentence a customer reads.

## The five layers

```
channels        WhatsApp, Instagram, Telegram, LINE, SMS, email, web widget
gateway         GoWA: sessions, REST, signed webhooks, MCP, scheduled sends
workbench       Chatwoot: inbox API, contacts, conversations, labels, teams, CSAT
rules engine    automation rules, macros, agent bots, SLA, campaigns, webhooks
systems of record  ERP or ledger, sheets, payments, Slack, Notion, Linear
```

GoWA is the only piece WhatsApp needs. Everything else is a channel Chatwoot already speaks.

## What lives here

| Path | What it is |
| --- | --- |
| `src/law.ts` | The lawbook: every law as typed data |
| `src/engine.ts` | Validation and evaluation. Pure decisions, no side effects |
| `src/intent.ts` | Keyword intent detection, with its limits stated in the file |
| `src/signature.ts` | HMAC verification for GoWA and Chatwoot webhooks, including the replay guard |
| `src/ports.ts` | Hexagonal ports for Chatwoot, GoWA and the ledger, plus HTTP adapters |
| `src/journey.ts` | XState lifecycle a customer walks through |
| `src/worker.ts` | Cloudflare Worker: verify, decide, execute bridge actions only |
| `test/` | Lawbook invariants, engine behaviour, signature checks, journey transitions |
| `LAWS.md` | The same lawbook as three tables for humans: backend, frontend, UX, plus journey and intent maps |
| `docs/conversation-model.md` | Where context lives, which settings win, and who answers when |
| `docs/coverage-register.md` | Every Chatwoot capability we rely on, the law that governs it, and the gaps |

## Run it

```sh
npm ci
npm run typecheck
npm test
```

Both commands are expected to pass on `main`. If a law is added without evidence, the test suite fails.

## How the worker decides

1. A webhook arrives at `/hooks/gowa` or `/hooks/chatwoot`.
2. The signature is verified against the raw body and a timestamp window. A stale or replayed request is rejected with `401`.
3. The payload becomes an event, or the request is rejected. Nothing is guessed.
4. Every law for that signal is evaluated in order. Matching laws produce decisions.
5. Only **bridge** decisions run in the worker. Anything Chatwoot can do natively stays in Chatwoot, so each decision has exactly one owner.

`GET /health` returns `{ "ok": true, "laws": 64 }`.

## Deploy

```sh
npx wrangler deploy
npx wrangler secret put CHATWOOT_TOKEN
```

Set every value from `.env.example`. The worker has no database: state lives in Chatwoot and in the ledger.

## Law status, honestly labelled

| Status | Meaning |
| --- | --- |
| `native` | Configured in Chatwoot's own UI. No code. |
| `bridge` | Needs the worker, an ERP job, or a webhook receiver. |
| `enterprise` | Requires a Chatwoot enterprise licence. |
| `unverified` | Written but not yet exercised. Do not trust it in production. |

Every law carries an `evidence` string with the exact place the claim was checked and the date. Evidence that says "verified" was read in source or documentation, not assumed.

## What this stack does not do

- **No WhatsApp templates.** Chatwoot's API-channel inbox is not a WhatsApp Cloud inbox, so template messages and the 24-hour window rules do not apply. GoWA sends free-form messages.
- **No broadcast through Chatwoot campaigns.** Campaigns only support the web widget, SMS and WhatsApp Cloud inboxes. A broadcast on an API-channel inbox needs a scheduled send from GoWA or the ledger.
- **No branching flows.** One law, one path. Anything with three or more conditional branches belongs in the worker or an agent bot.
- **No billing, stock or invoices.** Those belong to the ledger. Chatwoot decides who handles a case and what is said, not how much money moved.

## Choices, and why

- **Effect** for the domain layer: validation, typed failures, and a decision pipeline that is testable without a network.
- **XState** for the customer lifecycle, because a conversation has states and every state has an owner.
- **Vitest** with property-style tests over the lawbook, so a new law cannot land without an owner, a deadline, a revert path and evidence.
- **TypeScript 7 with strict settings.** No `any`, no implicit undefined from an index access.
- **Alchemy is not wired yet.** The Worker is one fetch handler; `wrangler` deploys it today, and an Alchemy stack would need a verified state store and the `@alchemy.run/cloudflare` beta API pinned before it earns a place here. See `docs/adr-0001-runtime-stack.md`.

## Licence

MIT
