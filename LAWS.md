# Laws

Generated from `src/law.ts` by `node scripts/laws-report.ts`. Do not edit by hand: change the data, then regenerate.

Total: **37 laws** across three surfaces. Every law has one decision, one owner, one deadline, one piece of evidence and one way back.

## Backend (16)

Runs in Chatwoot's automation engine, in the worker, or in the ledger. Decides who handles a case and what the system records.

| id | journey | on | decision | owner | deadline | budget | runs in | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R0.1 | J0 | `device.down` | Wake the operator on duty before a customer notices the number is dead. | ops | 5m | - | `gowa.webhook` | `bridge` |
| R1.1 | J1 | `conversation.created` | Every new WhatsApp lead owns a team and an opening line within five minutes. | sales | 5m | - | `chatwoot.automation` | `native` |
| R1.2 | J1 | `message.created` | A price question stops being anonymous chatter and becomes reported demand. | sales | 5m | - | `chatwoot.automation` | `native` |
| R1.3 | J1 | `conversation.idle` | Ten minutes of silence on a price question is answered by the duty agent, not by luck. | sales | 10m | - | `chatwoot.automation` | `native` |
| R2.1 | J2 | `message.created` | A buying signal leaves a row in the ledger the same minute, not in an agent's memory. | sales | 5m | - | `worker` | `bridge` |
| R2.2 | J2 | `conversation.resolved` | Won or lost is recorded by the system, so the pipeline is not a second opinion. | sales | immediate | - | `chatwoot.webhook` | `bridge` |
| R3.1 | J3 | `payment.cleared` | Access is delivered from the ledger truth, never from a screenshot of a transfer. | support | 15m | - | `erp` | `bridge` |
| R3.2 | J3 | `conversation.idle` | A customer who never answered after 24 hours gets exactly one nudge, then the case closes. | support | 1440m | - | `chatwoot.automation` | `native` |
| R4.1 | J4 | `message.created` | A report of breakage outranks a question, automatically. | support | 15m | - | `chatwoot.automation` | `native` |
| R4.2 | J4 | `conversation.idle` | No bug waits fifteen minutes without a named owner. | support | 15m | - | `chatwoot.automation` | `native` |
| R4.3 | J4 | `conversation.resolved` | Every resolved case that touched money or breakage leaves a satisfaction score. | support | immediate | - | `chatwoot.inbox-setting` | `native` |
| R5.1 | J5 | `message.created` | No automated promise is ever made about money. | offers | 30m | - | `chatwoot.automation` | `native` |
| R5.2 | J5 | `conversation.idle` | An hour of waiting on a customer answer becomes a lead's problem, not the customer's. | support | 60m | - | `chatwoot.automation` | `native` |
| R6.1 | J6 | `subscription.expiring` | Seven days before expiry a customer hears one concrete offer. | sales | 60m | - | `erp` | `bridge` |
| R6.2 | J6 | `conversation.resolved` | A renewal that never got an answer is counted as at risk, not as pending forever. | sales | immediate | - | `chatwoot.webhook` | `bridge` |
| R7.1 | J7 | `message.created` | When the intent is unclear, a person reads it first. | support | 30m | - | `chatwoot.automation` | `native` |

## Frontend (10)

Runs in the agent console. Decides what a person sees and what a control refuses to do. Every one carries a render budget in milliseconds.

| id | journey | on | decision | owner | deadline | budget | runs in | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F1.1 | J0 | `console.opened` | An agent never types into a dead line without seeing that it is dead. | ops | 5m | 1500ms | `console.ui` | `bridge` |
| F1.2 | J0 | `send.requested` | A message is either sent or visibly refused, never swallowed. | ops | immediate | 300ms | `console.ui` | `bridge` |
| F1.3 | J1 | `conversation.selected` | An intent badge that cannot render is a label nobody registered, and it is treated as a defect. | support | immediate | 300ms | `console.ui` | `native` |
| F1.4 | J4 | `message.failed` | The customer's words survive a failed send, so nobody retypes them from memory. | support | immediate | 500ms | `console.ui` | `native` |
| F1.5 | J1 | `send.requested` | A double click never becomes two WhatsApp messages. | ops | immediate | 200ms | `console.ui` | `bridge` |
| F1.6 | J7 | `list.filtered` | Nobody concludes a customer is missing when the list is only filtered. | support | immediate | 400ms | `console.ui` | `native` |
| F2.1 | J2 | `conversation.selected` | An agent answers about payment from the ledger, not from memory. | sales | immediate | 400ms | `console.ui` | `bridge` |
| F3.1 | J3 | `conversation.selected` | Nobody asks a paying customer for a step the system already knows. | support | immediate | 400ms | `console.ui` | `bridge` |
| F5.1 | J5 | `conversation.selected` | Any agent who opens a money case sees who decides it, before typing. | offers | immediate | 300ms | `console.ui` | `bridge` |
| F6.1 | J6 | `conversation.selected` | An agent sees the expiry date before the customer has to say it. | sales | immediate | 300ms | `console.ui` | `bridge` |

## UX (11)

Runs in copy, confirmation and accessibility. Decides what a person reads, hears and cannot do by accident.

| id | journey | on | decision | owner | deadline | budget | runs in | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| U1.1 | J1 | `conversation.created` | The first message tells a stranger what happens next, in two sentences or fewer. | sales | 5m | - | `copy` | `native` |
| U1.2 | J5 | `message.created` | The customer learns who decides and by when, and hears no amount and no date from a bot. | offers | 30m | - | `copy` | `native` |
| U1.3 | J4 | `message.created` | The reply says what broke, what happens next and what the customer should do. | support | 15m | - | `copy` | `native` |
| U1.4 | J4 | `conversation.selected` | A red card and an urgent card are not the same thing to a person who cannot see red. | support | immediate | 300ms | `console.ui` | `native` |
| U1.5 | J4 | `message.created` | A blind agent hears a new message arrive instead of discovering it later. | support | immediate | 300ms | `console.ui` | `bridge` |
| U1.6 | J5 | `close.requested` | A money conversation is never closed by a stray keystroke. | offers | immediate | - | `console.ui` | `bridge` |
| U0.1 | J0 | `device.down` | Waiting customers hear what happened and when to expect an answer, with no blame and no guess. | ops | 10m | - | `copy` | `bridge` |
| U2.1 | J2 | `message.created` | A buyer never has to ask twice where to pay. | sales | 5m | - | `copy` | `native` |
| U3.1 | J3 | `payment.cleared` | A paid customer reads where to log in and what to do if it fails, in the same message. | support | 15m | - | `copy` | `bridge` |
| U6.1 | J6 | `subscription.expiring` | The message carries one offer, one date and no pressure. | sales | 60m | - | `copy` | `bridge` |
| U7.1 | J7 | `message.created` | When the machine is unsure, the customer gets one question with three options, not a menu of ten. | support | 30m | - | `copy` | `native` |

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
- it has a deadline: minutes for behaviour, milliseconds for a screen
- it points at evidence with a date
- it says how to undo itself
- a test proves it fires, and a test proves it stays quiet

