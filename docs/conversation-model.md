# Conversation model: context, settings, and who answers

Chatwoot holds a conversation, not a customer. Everything else is a decision about where a fact lives, who may write it, and who is allowed to speak next. This document records those decisions, and `LAWS.md` turns them into enforceable laws.

## 1. Where context lives

There are five homes. A fact belongs in exactly one of them, and each home has one writer.

| Fact | Home | Written by | Read by | Why here |
| --- | --- | --- | --- | --- |
| Name, phone, email | contact | the channel, or an agent | everyone | it arrives with the message |
| Plan, expiry, customer id | contact custom attributes | the ledger only | bot, agent, automation | money facts must not be typed by hand |
| Order reference, handoff summary, issue | conversation custom attributes | worker or bot service | bot, agent | a case has its own facts |
| Reasoning, promises, what was tried | private note on the message | agents | agents | humans need a place that is not customer-visible |
| Routing state | labels, status, priority, assignee | automation and agents | automation and agents | the only state the rule engine reads |

Rules that follow from the table:

- **one writer per field.** If two systems write `plan`, the field is wrong within a week
- **no fact lives only in message text.** A sentence cannot be queried, counted, or handed to a bot
- **private notes are for humans.** They are not a context store, because nothing guarantees an external reader sees them
- **labels are the state machine.** They are stable strings, and automation conditions read them directly

Evidence: conversations carry a `custom_attributes` jsonb; contact, conversation and company attributes are separate models on `CustomAttributeDefinition`; messages carry a `private` flag. Verified in Chatwoot source on 2026-12-14.

## 2. Settings, and who owns them

Settings cascade: account sets the default, inbox overrides it, conversation carries the per-case state. The law S2.1 requires the console to show which level won, because most "the setting is broken" reports are actually "the inbox overrode it".

| Level | Setting | Decides |
| --- | --- | --- |
| Account | `auto_resolve_after`, `auto_resolve_ignore_waiting` | when a quiet case closes, and whether a waiting customer is exempt |
| Account | `keep_pending_on_bot_failure` | whether a failed bot leaves the case pending or opens it |
| Account | `captain_models`, `captain_features`, `captain_auto_resolve_mode` | which model answers and whether it may close cases |
| Inbox | `greeting_enabled`, `greeting_message` | the first sentence a stranger reads |
| Inbox | `working_hours_enabled` plus `working_hours` rows | when a human is expected to answer |
| Inbox | `csat_survey_enabled` | whether resolution asks for a score |
| Inbox | `lock_to_single_conversation` | whether context is one thread or many |
| Inbox | `enable_auto_assignment` | whether the round robin runs at all |
| Inbox | agent bot attachment | whether a bot may speak in this inbox |
| Conversation | `status`, `priority`, `labels`, `snoozed_until`, `custom_attributes` | the case's own state |

Evidence: account settings live in `settings` jsonb via `store_accessor`; inbox columns include `working_hours_enabled`, `csat_survey_enabled`, `lock_to_single_conversation`, `enable_auto_assignment`; `working_hours` rows are stored per inbox with day, open and close. Verified 2026-12-14.

## 3. Who answers, and when

The desk has two speakers. The schedule below decides which one owns the next message. It is a list, not a mood.

| Condition | Who answers | Why |
| --- | --- | --- |
| Outside working hours | bot, and it says when a person returns | nobody is on shift, silence is worse |
| Intent is price, access or renewal | bot | narrow, repeatable, low risk |
| Intent is refund or breakage | human, first message | money and damage are not bot territory |
| Bot misses twice | human | a loop is worse than a handoff |
| Bot errors | human, if `keep_pending_on_bot_failure` is false | a broken bot must not hold the case |
| A human is assigned | human until resolved or reopened | ownership beats automation |

### The handoff protocol

A handoff is not a status change. It is four things in one move, inside two minutes:

1. the conversation is assigned to a person or a team
2. `handoff-summary` is written to the conversation's custom attributes
3. a private note records intent, what was tried, what is needed, and the deadline
4. the customer is told who is taking over and when to expect a reply

Laws A1.3, A1.4, U8.2 and A2.1 enforce the four parts. If any one is missing, the handoff is a drop, not a pass.

## 4. What the desk forgets, and what it keeps

| Thing | Lifetime | Notes |
| --- | --- | --- |
| Draft text | until sent or discarded, per conversation | Chatwoot autosaves it per conversation key |
| Private notes | life of the conversation | the audit trail for human decisions |
| Conversation attributes | life of the conversation | clear the handoff summary only after resolution |
| Contact attributes | life of the contact | ledger owns plan and expiry |
| Labels | life of the conversation | they are state, so they must be pruned when stale |

## 5. What the desk audits about itself

A service desk that cannot measure its own promise will invent one. Five things get measured, and each has a law that fires when the measurement is missing rather than when it is bad.

| Question | Answer lives in | Law that keeps it honest |
| --- | --- | --- |
| Is there a response promise at all? | SLA policy per inbox | `Q1.1` refuses an inbox with no policy |
| Did the customer leave unhappy? | CSAT response on the conversation | `Q1.2` turns a score of two or less into a ticket |
| Could two bots answer here? | bot provider attachment | `A3.1` enforces one provider per inbox |
| Did we message anyone at 02.00? | campaign business-hours flag | `N1.1` refuses a campaign without the flag |
| Who changed the routing, and when? | audit log | `G1.1` refuses routing changes without an audit trail |

Two housekeeping laws protect the context from the desk itself: `D1.1` blocks the first reply while a contact is a known duplicate, because merging later cannot be undone, and `R9.1` returns a reopened case to its previous owner instead of the queue.

## 6. Which laws enforce this

- context: `C1.1`, `C1.2`, `C1.3`
- settings: `S1.1`, `S1.2`, `S2.1`, `A1.6`, `Q1.1`, `G1.1`
- who answers: `A1.1` to `A1.5`, `A2.1`, `U8.1`, `U8.2`
- quality and governance: `Q1.2`, `Q2.1`, `A3.1`, `N1.1`, `D1.1`, `D1.2`, `W2.1`, `U9.1`, `U9.2`, `R9.1`

Run `npm test` after changing any of them. The suite fails if a journey loses a surface, if a frontend law loses its render budget, or if a law loses its evidence.
