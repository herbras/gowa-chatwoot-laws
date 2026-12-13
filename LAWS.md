# Laws

Generated from `src/law.ts` by `node scripts/laws-report.ts`. Do not edit by hand: change the data, then regenerate.

## The lawbook

| id | journey | on | decision | owner | sla | runs in | status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R0.1 | J0 | `device.down` | Wake the operator on duty before a customer notices the number is dead. | ops | 5m | `gowa.webhook` | `bridge` |
| R1.1 | J1 | `conversation.created` | Every new WhatsApp lead owns a team and an opening line within five minutes. | sales | 5m | `chatwoot.automation` | `native` |
| R1.2 | J1 | `message.created` | A price question stops being anonymous chatter and becomes reported demand. | sales | 5m | `chatwoot.automation` | `native` |
| R1.3 | J1 | `conversation.idle` | Ten minutes of silence on a price question is answered by the duty agent, not by luck. | sales | 10m | `chatwoot.automation` | `native` |
| R2.1 | J2 | `message.created` | A buying signal leaves a row in the ledger the same minute, not in an agent's memory. | sales | 5m | `worker` | `bridge` |
| R2.2 | J2 | `conversation.resolved` | Won or lost is recorded by the system, so the pipeline is not a second opinion. | sales | 0m | `chatwoot.webhook` | `bridge` |
| R3.1 | J3 | `payment.cleared` | Access is delivered from the ledger truth, never from a screenshot of a transfer. | support | 15m | `erp` | `bridge` |
| R3.2 | J3 | `conversation.idle` | A customer who never answered after 24 hours gets exactly one nudge, then the case closes. | support | 1440m | `chatwoot.automation` | `native` |
| R4.1 | J4 | `message.created` | A report of breakage outranks a question, automatically. | support | 15m | `chatwoot.automation` | `native` |
| R4.2 | J4 | `conversation.idle` | No bug waits fifteen minutes without a named owner. | support | 15m | `chatwoot.automation` | `native` |
| R4.3 | J4 | `conversation.resolved` | Every resolved case that touched money or breakage leaves a satisfaction score. | support | 0m | `chatwoot.inbox-setting` | `native` |
| R5.1 | J5 | `message.created` | No automated promise is ever made about money. | offers | 30m | `chatwoot.automation` | `native` |
| R5.2 | J5 | `conversation.idle` | An hour of waiting on a customer answer becomes a lead's problem, not the customer's. | support | 60m | `chatwoot.automation` | `native` |
| R6.1 | J6 | `subscription.expiring` | Seven days before expiry a customer hears one concrete offer. | sales | 60m | `erp` | `bridge` |
| R6.2 | J6 | `conversation.resolved` | A renewal that never got an answer is counted as at risk, not as pending forever. | sales | 0m | `chatwoot.webhook` | `bridge` |
| R7.1 | J7 | `message.created` | When the intent is unclear, a person reads it first. | support | 30m | `chatwoot.automation` | `native` |

## Journeys and intents

| journey | name | intent in the customer's words | promised outcome |
| --- | --- | --- | --- |
| J0 | Keep the number alive | "internal: the line must not go dark" | an operator knows before a customer does |
| J1 | Asks before buying | "this might fit me, what does it cost" | an answer within minutes and a recorded lead |
| J2 | Orders and pays | "I want this one, how do I pay" | an order with a reference number |
| J3 | Starts using it | "I paid, why can I not get in" | access and the next step |
| J4 | Hits a problem | "it is broken, please fix it" | an owner, a deadline, a ticket |
| J5 | Wants out | "I want my money back" | a human decision with a trail |
| J6 | Decides to stay or leave | "when does this expire, is it still worth it" | one honest offer before expiry |
| J7 | Unclear intent | "not sure what I need yet" | a person reads it first |

## Keywords the engine reads

Deterministic on purpose: auditable, cheap, testable. Brittle on slang, which is why R7.1 exists.

| intent | keywords |
| --- | --- |
| price | harga, biaya, tarif, price, pricing, paket, berapa, cost |
| buy | beli, order, pesan, checkout, bayar, transfer, invoice, buy |
| access | akses, login, masuk, akun, aktivasi, undangan, password, otp |
| breakage | error, gagal, tidak bisa, gak bisa, blank, lemot, bug, rusak, crash |
| refund | refund, kembalikan, batal, uang kembali, kecewa, tipu, lapor |
| renewal | perpanjang, perpanjangan, habis, langganan, renew, expired, kadaluarsa |

## Review checklist

- the law makes exactly one decision
- it names one owner, never a group
- it has a deadline in minutes
- it points at evidence with a date
- it says how to undo itself
- a test proves it fires, and a test proves it stays quiet

