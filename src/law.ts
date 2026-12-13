/**
 * The lawbook.
 *
 * A law is one decision, one owner, one deadline, one piece of evidence and one
 * way back. Anything that does not change a decision is not a law, it is noise.
 */

export type JourneyId = "J0" | "J1" | "J2" | "J3" | "J4" | "J5" | "J6" | "J7";

export type Signal =
  | "conversation.created"
  | "message.created"
  | "conversation.idle"
  | "conversation.resolved"
  | "device.down"
  | "payment.cleared"
  | "subscription.expiring";

/** Where the law runs. Native means no code outside Chatwoot is required. */
export type LawSpace =
  | "chatwoot.automation"
  | "chatwoot.inbox-setting"
  | "chatwoot.webhook"
  | "gowa.webhook"
  | "worker"
  | "erp";

export type LawStatus = "native" | "bridge" | "enterprise" | "unverified";

export type ActionKind =
  | "assign_team"
  | "assign_agent"
  | "add_label"
  | "send_message"
  | "send_csat"
  | "set_priority"
  | "change_status"
  | "snooze"
  | "notify_slack"
  | "record_ledger"
  | "create_ticket"
  | "escalate";

export type Operator = "eq" | "neq" | "in" | "contains_any" | "gte" | "lte" | "exists";

export type ConditionValue = string | number | boolean | readonly string[];

export interface Condition {
  readonly field: string;
  readonly op: Operator;
  readonly value: ConditionValue;
}

export interface Action {
  readonly kind: ActionKind;
  readonly value?: string;
  readonly minutes?: number;
}

export interface Law {
  /** Stable id. Never reuse one, never renumber. */
  readonly id: string;
  readonly journey: JourneyId;
  readonly name: string;
  readonly on: Signal;
  readonly when: readonly Condition[];
  readonly then: readonly Action[];
  readonly owner: "sales" | "support" | "offers" | "ops";
  /** Deadline in minutes. Zero means "same handling tick". */
  readonly slaMinutes: number;
  readonly status: LawStatus;
  readonly space: LawSpace;
  /** The single decision this law makes. Write it as a sentence an operator can read. */
  readonly decision: string;
  /** How to undo it without a database edit. */
  readonly revert: string;
  /** Where the claim was checked, and when. */
  readonly evidence: string;
}

export const LAWS: readonly Law[] = [
  {
    id: "R0.1",
    journey: "J0",
    name: "Number down alarm",
    on: "device.down",
    when: [{ field: "deviceState", op: "in", value: ["disconnected", "logged_out", "temporary_ban", "reachout_timelock"] }],
    then: [
      { kind: "notify_slack", value: "ops-alerts" },
    ],
    owner: "ops",
    slaMinutes: 5,
    status: "bridge",
    space: "gowa.webhook",
    decision: "Wake the operator on duty before a customer notices the number is dead.",
    revert: "Silence the channel binding; the law keeps the event log.",
    evidence: "GoWA docs/webhook-payload.md, device events (verified 2026-12-13).",
  },
  {
    id: "R1.1",
    journey: "J1",
    name: "First reply on a new lead",
    on: "conversation.created",
    when: [{ field: "inbox", op: "eq", value: "wa" }],
    then: [
      { kind: "assign_team", value: "sales" },
      { kind: "add_label", value: "lead-new" },
      { kind: "send_message", value: "greeting" },
    ],
    owner: "sales",
    slaMinutes: 5,
    status: "native",
    space: "chatwoot.automation",
    decision: "Every new WhatsApp lead owns a team and an opening line within five minutes.",
    revert: "Turn the rule off; labels already applied stay as history.",
    evidence: "Chatwoot automation rules: conversation_created event, assign_team and send_message actions (verified 2026-12-13).",
  },
  {
    id: "R1.2",
    journey: "J1",
    name: "Price question is classified",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "price" },
    ],
    then: [
      { kind: "add_label", value: "intent-price" },
      { kind: "set_priority", value: "medium" },
    ],
    owner: "sales",
    slaMinutes: 5,
    status: "native",
    space: "chatwoot.automation",
    decision: "A price question stops being anonymous chatter and becomes reported demand.",
    revert: "Remove the label rule; the intent label can be deleted per conversation.",
    evidence: "Chatwoot message_created conditions content, labels, priority (verified 2026-12-13).",
  },
  {
    id: "R1.3",
    journey: "J1",
    name: "Unanswered price question is rescued",
    on: "conversation.idle",
    when: [
      { field: "labels", op: "contains_any", value: ["intent-price"] },
      { field: "minutesSinceLastAgentReply", op: "gte", value: 10 },
    ],
    then: [
      { kind: "send_message", value: "price-summary" },
      { kind: "assign_agent", value: "sales-duty" },
    ],
    owner: "sales",
    slaMinutes: 10,
    status: "native",
    space: "chatwoot.automation",
    decision: "Ten minutes of silence on a price question is answered by the duty agent, not by luck.",
    revert: "Deactivate the delayed rule; armed executions are discarded on edit.",
    evidence: "Chatwoot automation execution_delay 10 minutes to 30 days, limited to status and inbox conditions for delayed conversation rules (verified 2026-12-13).",
  },
  {
    id: "R2.1",
    journey: "J2",
    name: "Buying signal reaches the ledger",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "buy" },
    ],
    then: [
      { kind: "add_label", value: "ready-to-buy" },
      { kind: "record_ledger", value: "lead.ready" },
    ],
    owner: "sales",
    slaMinutes: 5,
    status: "bridge",
    space: "worker",
    decision: "A buying signal leaves a row in the ledger the same minute, not in an agent's memory.",
    revert: "Drop the ledger row by law id and conversation id; the label can be removed.",
    evidence: "Chatwoot automation send_webhook_event posts conversation data to any URL (verified 2026-12-13).",
  },
  {
    id: "R2.2",
    journey: "J2",
    name: "Closed conversation becomes a ledger outcome",
    on: "conversation.resolved",
    when: [{ field: "labels", op: "contains_any", value: ["ready-to-buy"] }],
    then: [{ kind: "record_ledger", value: "lead.won" }],
    owner: "sales",
    slaMinutes: 0,
    status: "bridge",
    space: "chatwoot.webhook",
    decision: "Won or lost is recorded by the system, so the pipeline is not a second opinion.",
    revert: "Delete the ledger row created by this law and conversation.",
    evidence: "Chatwoot conversation_resolved webhook event with HMAC signature (verified 2026-12-13).",
  },
  {
    id: "R3.1",
    journey: "J3",
    name: "Paid customer gets access",
    on: "payment.cleared",
    when: [{ field: "paymentState", op: "eq", value: "cleared" }],
    then: [
      { kind: "send_message", value: "access-details" },
      { kind: "add_label", value: "onboarding" },
    ],
    owner: "support",
    slaMinutes: 15,
    status: "bridge",
    space: "erp",
    decision: "Access is delivered from the ledger truth, never from a screenshot of a transfer.",
    revert: "Remove the onboarding label and send a correction message template.",
    evidence: "Chatwoot API can create a contact, conversation and message from an external system (verified 2026-12-13).",
  },
  {
    id: "R3.2",
    journey: "J3",
    name: "Silent onboarding is nudged once",
    on: "conversation.idle",
    when: [
      { field: "labels", op: "contains_any", value: ["onboarding"] },
      { field: "minutesSinceLastAgentReply", op: "gte", value: 1440 },
    ],
    then: [
      { kind: "send_message", value: "onboarding-nudge" },
      { kind: "change_status", value: "resolved" },
    ],
    owner: "support",
    slaMinutes: 1440,
    status: "native",
    space: "chatwoot.automation",
    decision: "A customer who never answered after 24 hours gets exactly one nudge, then the case closes.",
    revert: "Reopen the conversation; the delayed rule will not fire twice.",
    evidence: "Chatwoot automation execution_delay up to 30 days with change_status action (verified 2026-12-13).",
  },
  {
    id: "R4.1",
    journey: "J4",
    name: "Breakage is triaged as high",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "breakage" },
    ],
    then: [
      { kind: "set_priority", value: "high" },
      { kind: "add_label", value: "bug" },
      { kind: "assign_team", value: "support" },
    ],
    owner: "support",
    slaMinutes: 15,
    status: "native",
    space: "chatwoot.automation",
    decision: "A report of breakage outranks a question, automatically.",
    revert: "Lower the priority by hand; the bug label remains as audit trail.",
    evidence: "Chatwoot automation actions set_priority, add_label, assign_team (verified 2026-12-13).",
  },
  {
    id: "R4.2",
    journey: "J4",
    name: "Unowned bug is escalated",
    on: "conversation.idle",
    when: [
      { field: "labels", op: "contains_any", value: ["bug"] },
      { field: "agent", op: "exists", value: false },
      { field: "minutesSinceLastAgentReply", op: "gte", value: 15 },
    ],
    then: [
      { kind: "assign_agent", value: "support-oncall" },
      { kind: "notify_slack", value: "support-room" },
    ],
    owner: "support",
    slaMinutes: 15,
    status: "native",
    space: "chatwoot.automation",
    decision: "No bug waits fifteen minutes without a named owner.",
    revert: "Remove the assignment; Slack notice stays in the room history.",
    evidence: "Chatwoot delayed automation rules filter on status and inbox, and agent presence is a condition on message events (verified 2026-12-13).",
  },
  {
    id: "R4.3",
    journey: "J4",
    name: "Resolution asks for a score",
    on: "conversation.resolved",
    when: [{ field: "labels", op: "contains_any", value: ["bug", "intent-price", "onboarding"] }],
    then: [{ kind: "send_csat", value: "csat" }],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "chatwoot.inbox-setting",
    decision: "Every resolved case that touched money or breakage leaves a satisfaction score.",
    revert: "Turn CSAT off for the inbox; existing responses stay readable.",
    evidence: "Chatwoot inbox csat_survey_enabled and csat_config columns (verified 2026-12-13).",
  },
  {
    id: "R5.1",
    journey: "J5",
    name: "Refund request is locked to humans",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "refund" },
    ],
    then: [
      { kind: "set_priority", value: "urgent" },
      { kind: "add_label", value: "refund" },
      { kind: "escalate", value: "billing-lead" },
      { kind: "notify_slack", value: "billing-room" },
    ],
    owner: "offers",
    slaMinutes: 30,
    status: "native",
    space: "chatwoot.automation",
    decision: "No automated promise is ever made about money.",
    revert: "Remove the label and the escalation; the conversation stays, with its audit trail.",
    evidence: "Chatwoot automation supports up to four actions per rule including send_email_to_team (verified 2026-12-13).",
  },
  {
    id: "R5.2",
    journey: "J5",
    name: "Pending stall escalates",
    on: "conversation.idle",
    when: [
      { field: "status", op: "eq", value: "pending" },
      { field: "minutesSinceLastAgentReply", op: "gte", value: 60 },
    ],
    then: [
      { kind: "add_label", value: "escalated" },
      { kind: "escalate", value: "team-lead" },
    ],
    owner: "support",
    slaMinutes: 60,
    status: "native",
    space: "chatwoot.automation",
    decision: "An hour of waiting on a customer answer becomes a lead's problem, not the customer's.",
    revert: "Remove the escalated label and reassign to the original agent.",
    evidence: "Chatwoot delayed rules key on status, so a pending stall is expressible natively (verified 2026-12-13).",
  },
  {
    id: "R6.1",
    journey: "J6",
    name: "Renewal window opens",
    on: "subscription.expiring",
    when: [{ field: "daysUntilExpiry", op: "lte", value: 7 }],
    then: [
      { kind: "send_message", value: "renewal-offer" },
      { kind: "add_label", value: "renewal" },
    ],
    owner: "sales",
    slaMinutes: 60,
    status: "bridge",
    space: "erp",
    decision: "Seven days before expiry a customer hears one concrete offer.",
    revert: "Stop the ERP job that emits the signal; delivered messages cannot be unsent.",
    evidence: "Chatwoot campaigns do not cover API-channel inboxes, so the trigger must come from the ledger (verified 2026-12-13).",
  },
  {
    id: "R6.2",
    journey: "J6",
    name: "Silent renewal is marked at risk",
    on: "conversation.resolved",
    when: [
      { field: "labels", op: "contains_any", value: ["renewal"] },
      { field: "fromCustomer", op: "eq", value: false },
    ],
    then: [{ kind: "record_ledger", value: "renewal.silent" }],
    owner: "sales",
    slaMinutes: 0,
    status: "bridge",
    space: "chatwoot.webhook",
    decision: "A renewal that never got an answer is counted as at risk, not as pending forever.",
    revert: "Delete the risk flag row for this conversation.",
    evidence: "Chatwoot webhook payload carries conversation labels and message direction (verified 2026-12-13).",
  },
  {
    id: "R7.1",
    journey: "J7",
    name: "Unclear intent is not answered by a robot",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "unknown" },
    ],
    then: [
      { kind: "add_label", value: "intent-unclear" },
      { kind: "assign_team", value: "support" },
    ],
    owner: "support",
    slaMinutes: 30,
    status: "native",
    space: "chatwoot.automation",
    decision: "When the intent is unclear, a person reads it first.",
    revert: "Remove the label; the assignment can be changed by any agent.",
    evidence: "Chatwoot content conditions are keyword based; Captain free-text conditions require the enterprise classifier (verified 2026-12-13).",
  },
];

export const lawById = (id: string): Law | undefined => LAWS.find((law) => law.id === id);

export const lawsFor = (signal: Signal): readonly Law[] => LAWS.filter((law) => law.on === signal);
