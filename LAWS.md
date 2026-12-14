# Laws

Generated from `src/law.ts` by `node scripts/laws-report.ts`. Do not edit by hand: change the data, then regenerate.

Total: **64 laws** across three surfaces. Every law has one decision, one owner, one deadline, one piece of evidence and one way back.

## Backend (35)

Runs in Chatwoot's automation engine, in the worker, or in the ledger. Decides who handles a case and what the system records.

| id | trigger | decision | owner | deadline | runs in | status |
| --- | --- | --- | --- | --- | --- | --- |
| R0.1 | J0 · `device.down` | Wake the operator on duty before a customer notices the number is dead. | ops | 5m | `gowa.webhook` | `bridge` |
| R1.1 | J1 · `conversation.created` | Every new WhatsApp lead owns a team and an opening line within five minutes. | sales | 5m | `chatwoot.automation` | `native` |
| R1.2 | J1 · `message.created` | A price question stops being anonymous chatter and becomes reported demand. | sales | 5m | `chatwoot.automation` | `native` |
| R1.3 | J1 · `conversation.idle` | Ten minutes of silence on a price question is answered by the duty agent, not by luck. | sales | 10m | `chatwoot.automation` | `native` |
| R2.1 | J2 · `message.created` | A buying signal leaves a row in the ledger the same minute, not in an agent's memory. | sales | 5m | `worker` | `bridge` |
| R2.2 | J2 · `conversation.resolved` | Won or lost is recorded by the system, so the pipeline is not a second opinion. | sales | immediate | `chatwoot.webhook` | `bridge` |
| R3.1 | J3 · `payment.cleared` | Access is delivered from the ledger truth, never from a screenshot of a transfer. | support | 15m | `erp` | `bridge` |
| R3.2 | J3 · `conversation.idle` | A customer who never answered after 24 hours gets exactly one nudge, then the case closes. | support | 1440m | `chatwoot.automation` | `native` |
| R4.1 | J4 · `message.created` | A report of breakage outranks a question, automatically. | support | 15m | `chatwoot.automation` | `native` |
| R4.2 | J4 · `conversation.idle` | No bug waits fifteen minutes without a named owner. | support | 15m | `chatwoot.automation` | `native` |
| R4.3 | J4 · `conversation.resolved` | Every resolved case that touched money or breakage leaves a satisfaction score. | support | immediate | `chatwoot.inbox-setting` | `native` |
| R5.1 | J5 · `message.created` | No automated promise is ever made about money. | offers | 30m | `chatwoot.automation` | `native` |
| R5.2 | J5 · `conversation.idle` | An hour of waiting on a customer answer becomes a lead's problem, not the customer's. | support | 60m | `chatwoot.automation` | `native` |
| R6.1 | J6 · `subscription.expiring` | Seven days before expiry a customer hears one concrete offer. | sales | 60m | `erp` | `bridge` |
| R6.2 | J6 · `conversation.resolved` | A renewal that never got an answer is counted as at risk, not as pending forever. | sales | immediate | `chatwoot.webhook` | `bridge` |
| R7.1 | J7 · `message.created` | When the intent is unclear, a person reads it first. | support | 30m | `chatwoot.automation` | `native` |
| A1.1 | J8 · `message.created` | The bot answers three kinds of question and nothing else. | support | 5m | `agentbot` | `bridge` |
| A1.2 | J8 · `message.created` | A complaint about money or a broken product is a human's first message, not a bot's. | offers | 15m | `agentbot` | `bridge` |
| A1.3 | J8 · `handoff.requested` | A human who takes over reads what the customer already said instead of asking again. | support | 2m | `agentbot` | `bridge` |
| A1.4 | J8 · `handoff.requested` | The bot gets two attempts, then a person owns the case. | support | immediate | `agentbot` | `bridge` |
| A1.5 | J8 · `message.created` | Outside working hours the bot answers and says when a person returns. | support | 5m | `agentbot` | `bridge` |
| A1.6 | J8 · `bot.error` | A bot that fails moves the case to a person instead of leaving it pending forever. | ops | immediate | `chatwoot.inbox-setting` | `native` |
| S1.1 | J8 · `conversation.idle` | A case waiting on the customer is never closed by a timer. | support | immediate | `chatwoot.inbox-setting` | `native` |
| S1.2 | J3 · `conversation.created` | Context is not split across three threads with the same person. | support | immediate | `chatwoot.inbox-setting` | `native` |
| C1.1 | J2 · `message.created` | The order number is a field an agent can query, not a sentence buried in chat. | sales | 5m | `worker` | `bridge` |
| C1.2 | J3 · `payment.cleared` | One writer owns the facts about what the customer bought. | support | 15m | `erp` | `bridge` |
| C1.3 | J5 · `message.created` | Proof of payment is stored as a file with a reference, never retyped as text. | offers | 30m | `chatwoot.automation` | `native` |
| Q1.1 | J9 · `conversation.idle` | An inbox with no SLA policy cannot claim a response time, so it must be given one. | support | immediate | `chatwoot.inbox-setting` | `enterprise` |
| Q1.2 | J9 · `csat.received` | A score of two or less becomes a task with an owner, not a number in a report. | support | 60m | `worker` | `bridge` |
| A3.1 | J9 · `settings.opened` | Two bots answering the same inbox is a defect, not a feature. | ops | immediate | `chatwoot.inbox-setting` | `native` |
| N1.1 | J9 · `campaign.triggered` | A proactive message never arrives at two in the morning. | sales | immediate | `chatwoot.inbox-setting` | `native` |
| D1.1 | J9 · `conversation.created` | History is not answered twice, and no agent replies from a half-empty contact. | support | 10m | `worker` | `bridge` |
| D1.2 | J9 · `message.created` | A request to delete data is answered by a person with authority, never by a template. | ops | 60m | `chatwoot.automation` | `native` |
| G1.1 | J9 · `settings.opened` | A change to who answers whom leaves a name and a time. | ops | immediate | `chatwoot.inbox-setting` | `enterprise` |
| R9.1 | J9 · `conversation.reopened` | The person who knows the history keeps it, instead of a queue redistributing it. | support | 5m | `chatwoot.automation` | `native` |

## Frontend (14)

Runs in the agent console. Decides what a person sees and what a control refuses to do. Every one carries a render budget in milliseconds.

| id | trigger | decision | owner | deadline | runs in | status |
| --- | --- | --- | --- | --- | --- | --- |
| F1.1 | J0 · `console.opened` | An agent never types into a dead line without seeing that it is dead. | ops | 5m, 1500ms render | `console.ui` | `bridge` |
| F1.2 | J0 · `send.requested` | A message is either sent or visibly refused, never swallowed. | ops | immediate, 300ms render | `console.ui` | `bridge` |
| F1.3 | J1 · `conversation.selected` | An intent badge that cannot render is a label nobody registered, and it is treated as a defect. | support | immediate, 300ms render | `console.ui` | `native` |
| F1.4 | J4 · `message.failed` | The customer's words survive a failed send, so nobody retypes them from memory. | support | immediate, 500ms render | `console.ui` | `native` |
| F1.5 | J1 · `send.requested` | A double click never becomes two WhatsApp messages. | ops | immediate, 200ms render | `console.ui` | `bridge` |
| F1.6 | J7 · `list.filtered` | Nobody concludes a customer is missing when the list is only filtered. | support | immediate, 400ms render | `console.ui` | `native` |
| F2.1 | J2 · `conversation.selected` | An agent answers about payment from the ledger, not from memory. | sales | immediate, 400ms render | `console.ui` | `bridge` |
| F3.1 | J3 · `conversation.selected` | Nobody asks a paying customer for a step the system already knows. | support | immediate, 400ms render | `console.ui` | `bridge` |
| F5.1 | J5 · `conversation.selected` | Any agent who opens a money case sees who decides it, before typing. | offers | immediate, 300ms render | `console.ui` | `bridge` |
| F6.1 | J6 · `conversation.selected` | An agent sees the expiry date before the customer has to say it. | sales | immediate, 300ms render | `console.ui` | `bridge` |
| A2.1 | J8 · `conversation.selected` | An agent never talks over a bot, and can take over in one click. | support | immediate, 300ms render | `console.ui` | `bridge` |
| S2.1 | J8 · `settings.opened` | Nobody debugs a setting without knowing whether the inbox or the account is winning. | ops | immediate, 400ms render | `console.ui` | `bridge` |
| Q2.1 | J9 · `conversation.selected` | An agent sees the clock, not the post-mortem. | support | immediate, 300ms render | `console.ui` | `bridge` |
| W2.1 | J9 · `bulk.requested` | A bulk change above four cases is confirmed with the count in the sentence. | support | immediate, 300ms render | `console.ui` | `bridge` |

## UX (15)

Runs in copy, confirmation and accessibility. Decides what a person reads, hears and cannot do by accident.

| id | trigger | decision | owner | deadline | runs in | status |
| --- | --- | --- | --- | --- | --- | --- |
| U1.1 | J1 · `conversation.created` | The first message tells a stranger what happens next, in two sentences or fewer. | sales | 5m | `copy` | `native` |
| U1.2 | J5 · `message.created` | The customer learns who decides and by when, and hears no amount and no date from a bot. | offers | 30m | `copy` | `native` |
| U1.3 | J4 · `message.created` | The reply says what broke, what happens next and what the customer should do. | support | 15m | `copy` | `native` |
| U1.4 | J4 · `conversation.selected` | A red card and an urgent card are not the same thing to a person who cannot see red. | support | immediate, 300ms render | `console.ui` | `native` |
| U1.5 | J4 · `message.created` | A blind agent hears a new message arrive instead of discovering it later. | support | immediate, 300ms render | `console.ui` | `bridge` |
| U1.6 | J5 · `close.requested` | A money conversation is never closed by a stray keystroke. | offers | immediate | `console.ui` | `bridge` |
| U0.1 | J0 · `device.down` | Waiting customers hear what happened and when to expect an answer, with no blame and no guess. | ops | 10m | `copy` | `bridge` |
| U2.1 | J2 · `message.created` | A buyer never has to ask twice where to pay. | sales | 5m | `copy` | `native` |
| U3.1 | J3 · `payment.cleared` | A paid customer reads where to log in and what to do if it fails, in the same message. | support | 15m | `copy` | `bridge` |
| U6.1 | J6 · `subscription.expiring` | The message carries one offer, one date and no pressure. | sales | 60m | `copy` | `bridge` |
| U7.1 | J7 · `message.created` | When the machine is unsure, the customer gets one question with three options, not a menu of ten. | support | 30m | `copy` | `native` |
| U8.1 | J8 · `conversation.created` | The first automated message says what it is and how to reach a person. | support | 5m | `copy` | `native` |
| U8.2 | J8 · `handoff.requested` | The customer knows a person is taking over, what was already passed on, and when to expect a reply. | support | immediate | `copy` | `bridge` |
| U9.1 | J9 · `copilot.suggested` | A suggestion is labelled as a draft and never sent without a human keystroke. | support | immediate | `copy` | `bridge` |
| U9.2 | J9 · `csat.received` | The follow-up says what will change, and asks no second survey. | support | 30m | `copy` | `native` |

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
| J8 | Bot and human share the desk | "I want an answer now, and a person when it matters" | the right speaker, with the context already passed |
| J9 | The desk audits itself | "internal: the promise must be measurable" | a score, a clock and an audit trail that survive a bad week |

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
| deletion | hapus data, hapus akun, delete my data, gdpr, privasi, jangan kirim lagi, unsubscribe |

## Review checklist

- the law makes exactly one decision
- it names one owner, never a group
- it has a deadline: minutes for behaviour, milliseconds for a screen
- it points at evidence with a date
- it says how to undo itself
- a test proves it fires, and a test proves it stays quiet

