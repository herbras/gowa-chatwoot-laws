# Coverage register: what is a law, and what is not yet

Every Chatwoot capability we rely on is listed here once, with the laws that govern it. A capability without a law is a gap, and a gap is a decision we have not made yet.

Status values: **covered** (a law exists), **partial** (a law covers one case, the rest is unwritten), **gap** (no law), **out of scope** (we do not use it, and the reason is written down).

| Capability | Laws | Status | Note |
| --- | --- | --- | --- |
| API channel inbox, fed by GoWA | R1.1, R2.2, C1.1 | covered | the only door GoWA writes through |
| Automation rules, five events, delayed actions | R1.1 to R7.1 | covered | 10 minutes to 30 days of delay |
| Agent bots and per-inbox attachment | A1.1 to A1.6, A2.1 | covered | the bot receives conversation events, not only messages |
| Account and inbox webhooks, HMAC | R2.2, C1.1 | covered | signed, timestamped, replayed requests rejected |
| Labels as routing state | F1.3, C1.1 | covered | the card only draws labels registered on the account |
| Custom attributes | C1.1, C1.2 | partial | contact and conversation covered; company attributes have no law |
| Private notes | A1.3, C1.3 | covered | humans only, never a context store |
| CSAT | R4.3, Q1.2, U9.2 | covered | sending, acting on a bad score, and the follow-up sentence |
| SLA policies (enterprise) | Q1.1, Q2.1 | covered | policy required, clock visible |
| Working hours per inbox | A1.5 | covered | decides who answers first |
| Auto-resolve settings | S1.1, R3.2 | covered | a waiting customer is exempt |
| Campaigns | N1.1 | partial | business hours covered; frequency cap and audience size are not |
| Bulk actions | W2.1 | covered | count confirmed above four cases |
| Contact merge | D1.1 | covered | duplicate blocks the first reply |
| Audit logs (enterprise) | G1.1 | covered | routing changes require a trail |
| Copilot suggestions | U9.1 | covered | a suggestion is a labelled draft |
| Dialogflow | A3.1 | covered | one bot provider per inbox, enforced by Chatwoot itself |
| Macros | none | gap | the human counterpart to automation is unwritten |
| Snooze | none | gap | `snoozed_until` exists, no law says when snoozing is allowed instead of pending |
| Capacity policies (enterprise) | none | gap | workload limits exist in code, no law assigns by capacity |
| Help center articles | none | gap | a bot can answer from published articles, and nothing stops it answering from an unpublished one |
| Email channel threading | none | gap | we do not run an email inbox today, so the law wait |
| Slack mirror | none | gap | conversations can mirror to Slack; no law says when that is allowed |
| Auto-translate | none | gap | `auto_translate` and `translation_provider` exist per account |
| Audio transcription | none | gap | `audio_transcriptions` exists, no law says whether voice notes are read or queued for a human |
| Captain (AI agent, enterprise) | A3.1 | partial | model and auto-resolve settings have no law of their own |
| WhatsApp Cloud templates | none | out of scope | API-channel inboxes cannot send templates |
| Shopify and Stripe panels | none | out of scope | commerce context belongs to the ledger |
| Voice and calls (enterprise) | none | out of scope | no outbound calling in this desk |

## Reading the register

- A gap is not a failure. It is an unmade decision, and it should be made in the order a customer can feel it: macros and snooze first, then knowledge, then channels we do not run yet
- An out-of-scope row is a promise not to build it here. If that changes, the row moves to gap, then to covered with a law
- Every row cites laws by id. If a law is deleted, the row that pointed at it becomes a gap on the next review

Last review: 2026-12-14, against Chatwoot `develop`.
