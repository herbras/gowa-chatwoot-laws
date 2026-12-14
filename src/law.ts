/**
 * The lawbook.
 *
 * A law is one decision, one owner, one deadline, one piece of evidence and one
 * way back. Anything that does not change a decision is not a law, it is noise.
 */

export type JourneyId = "J0" | "J1" | "J2" | "J3" | "J4" | "J5" | "J6" | "J7" | "J8";

export type Signal =
  | "conversation.created"
  | "message.created"
  | "conversation.idle"
  | "conversation.resolved"
  | "device.down"
  | "payment.cleared"
  | "subscription.expiring"
  // surfaces: what an agent's screen does
  | "console.opened"
  | "conversation.selected"
  | "send.requested"
  | "close.requested"
  | "message.failed"
  | "list.filtered"
  // the desk decides who answers, and what it remembers
  | "handoff.requested"
  | "bot.error"
  | "settings.opened";

/** Where the law runs. Native means no code outside Chatwoot is required. */
export type LawSpace =
  | "chatwoot.automation"
  | "chatwoot.inbox-setting"
  | "chatwoot.webhook"
  | "gowa.webhook"
  | "worker"
  | "erp"
  | "console.ui"
  | "copy"
  | "agentbot";

export type LawStatus = "native" | "bridge" | "enterprise" | "unverified";

export type ActionKind =
  // what a screen renders
  | "render_badge"
  | "render_banner"
  | "render_empty_state"
  | "render_skeleton"
  | "disable_control"
  | "enable_control"
  | "focus_control"
  | "show_toast"
  | "confirm_dialog"
  | "announce"
  | "copy_rule"
  | "log_event"
  // who answers, and what is remembered
  | "route_to_bot"
  | "route_to_human"
  | "write_context"
  | "attach_note"
  | "require_setting"
  | "audit_setting"
  // what a system does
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

/** Which surface the law governs. A law belongs to exactly one. */
export type Surface = "backend" | "frontend" | "ux";

export interface Law {
  /** Stable id. Never reuse one, never renumber. */
  readonly id: string;
  readonly surface: Surface;
  /** Screen budget in milliseconds. Required for frontend and ux laws, absent for backend. */
  readonly budgetMs?: number;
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
    surface: "backend",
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
  // ---------------------------------------------------------------- frontend
  {
    id: "F1.1",
    surface: "frontend",
    budgetMs: 1500,
    journey: "J0",
    name: "Console opens with device truth",
    on: "console.opened",
    when: [{ field: "deviceState", op: "neq", value: "connected" }],
    then: [
      { kind: "render_banner", value: "device-offline" },
      { kind: "log_event", value: "device.offline_seen_by_agent" },
    ],
    owner: "ops",
    slaMinutes: 5,
    status: "bridge",
    space: "console.ui",
    decision: "An agent never types into a dead line without seeing that it is dead.",
    revert: "Hide the banner by binding; the event log keeps the sighting.",
    evidence: "GoWA emits device.disconnected, device.logged_out and device.temporary_ban events (verified 2026-12-13).",
  },
  {
    id: "F1.2",
    surface: "frontend",
    budgetMs: 300,
    journey: "J0",
    name: "Send is blocked while the line is down",
    on: "send.requested",
    when: [{ field: "deviceState", op: "neq", value: "connected" }],
    then: [
      { kind: "disable_control", value: "composer.send" },
      { kind: "show_toast", value: "device-offline-send-blocked" },
    ],
    owner: "ops",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "A message is either sent or visibly refused, never swallowed.",
    revert: "Re-enable the control when the device reports connected again.",
    evidence: "Chatwoot composer exposes isReplyButtonDisabled in ReplyBox.vue (verified 2026-12-13).",
  },
  {
    id: "F1.3",
    surface: "frontend",
    budgetMs: 300,
    journey: "J1",
    name: "Intent badge only shows when the label is registered",
    on: "conversation.selected",
    when: [{ field: "intent", op: "neq", value: "unknown" }],
    then: [
      { kind: "render_badge", value: "intent" },
      { kind: "log_event", value: "intent.badge_rendered" },
    ],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "console.ui",
    decision: "An intent badge that cannot render is a label nobody registered, and it is treated as a defect.",
    revert: "Remove the label from the conversation; the badge disappears on next render.",
    evidence: "ConversationCard.vue renders labels only when they match accountLabels (verified 2026-12-13).",
  },
  {
    id: "F1.4",
    surface: "frontend",
    budgetMs: 500,
    journey: "J4",
    name: "A failed send keeps the draft",
    on: "message.failed",
    when: [{ field: "messageState", op: "eq", value: "failed" }],
    then: [
      { kind: "show_toast", value: "send-failed-retry" },
      { kind: "focus_control", value: "composer.editor" },
    ],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "console.ui",
    decision: "The customer's words survive a failed send, so nobody retypes them from memory.",
    revert: "Drafts can be discarded per conversation by the agent.",
    evidence: "ReplyBox.vue autosaves a draft per conversation key before sending (verified 2026-12-13).",
  },
  {
    id: "F1.5",
    surface: "frontend",
    budgetMs: 200,
    journey: "J1",
    name: "One send per intent",
    on: "send.requested",
    when: [{ field: "pendingAck", op: "eq", value: true }],
    then: [
      { kind: "disable_control", value: "composer.send" },
      { kind: "log_event", value: "send.duplicate_blocked" },
    ],
    owner: "ops",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "A double click never becomes two WhatsApp messages.",
    revert: "Re-enable on acknowledgement or after a timeout of ten seconds.",
    evidence: "GoWA accepts every REST send it receives; the duplicate guard must live on the client (verified 2026-12-13).",
  },
  {
    id: "F1.6",
    surface: "frontend",
    budgetMs: 400,
    journey: "J7",
    name: "An empty list names its filter",
    on: "list.filtered",
    when: [{ field: "filterCount", op: "gte", value: 1 }],
    then: [
      { kind: "render_empty_state", value: "no-match-show-filter" },
    ],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "console.ui",
    decision: "Nobody concludes a customer is missing when the list is only filtered.",
    revert: "Clear the filter chips; the empty state disappears.",
    evidence: "Chatwoot EmptyState.vue renders a title and a message, so the active filter can be named (verified 2026-12-13).",
  },

  // --------------------------------------------------------------------- ux
  {
    id: "U1.1",
    surface: "ux",
    journey: "J1",
    name: "The greeting names the next step",
    on: "conversation.created",
    when: [{ field: "inbox", op: "eq", value: "wa" }],
    then: [{ kind: "copy_rule", value: "greeting" }],
    owner: "sales",
    slaMinutes: 5,
    status: "native",
    space: "copy",
    decision: "The first message tells a stranger what happens next, in two sentences or fewer.",
    revert: "Swap the template; sent messages stay in history.",
    evidence: "Chatwoot inbox greeting_message and automation send_message accept operator copy (verified 2026-12-13).",
  },
  {
    id: "U1.2",
    surface: "ux",
    journey: "J5",
    name: "Money is answered without a promise",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "refund" },
    ],
    then: [{ kind: "copy_rule", value: "refund-acknowledgement" }],
    owner: "offers",
    slaMinutes: 30,
    status: "native",
    space: "copy",
    decision: "The customer learns who decides and by when, and hears no amount and no date from a bot.",
    revert: "Replace the template; the escalation law still owns the decision.",
    evidence: "Chatwoot automation send_message carries operator copy; R5.1 keeps the decision with billing (verified 2026-12-13).",
  },
  {
    id: "U1.3",
    surface: "ux",
    journey: "J4",
    name: "Error copy names the failure",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "breakage" },
    ],
    then: [{ kind: "copy_rule", value: "breakage-acknowledgement" }],
    owner: "support",
    slaMinutes: 15,
    status: "native",
    space: "copy",
    decision: "The reply says what broke, what happens next and what the customer should do.",
    revert: "Replace the template; the bug label and the ticket stay.",
    evidence: "Chatwoot message templates are plain text per inbox, so copy is a configuration decision (verified 2026-12-13).",
  },
  {
    id: "U1.4",
    surface: "ux",
    budgetMs: 300,
    journey: "J4",
    name: "Colour is never the only signal",
    on: "conversation.selected",
    when: [{ field: "priority", op: "in", value: ["high", "urgent"] }],
    then: [
      { kind: "render_badge", value: "priority-with-text" },
      { kind: "announce", value: "priority-read-by-screen-reader" },
    ],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "console.ui",
    decision: "A red card and an urgent card are not the same thing to a person who cannot see red.",
    revert: "Remove the text label; the colour returns but the law is violated.",
    evidence: "WCAG 2.2 SC 1.4.1 (use of colour) and ConversationCard.vue CardPriorityIcon (verified 2026-12-13).",
  },
  {
    id: "U1.5",
    surface: "ux",
    budgetMs: 300,
    journey: "J4",
    name: "A new customer message is announced",
    on: "message.created",
    when: [{ field: "fromCustomer", op: "eq", value: true }],
    then: [{ kind: "announce", value: "new-inbound" }],
    owner: "support",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "A blind agent hears a new message arrive instead of discovering it later.",
    revert: "Turn the live region off per user; the message still arrives.",
    evidence: "WCAG 2.2 SC 4.1.3 (status messages) (verified 2026-12-13).",
  },
  {
    id: "U1.6",
    surface: "ux",
    journey: "J5",
    name: "Closing a refund asks first",
    on: "close.requested",
    when: [{ field: "labels", op: "contains_any", value: ["refund", "escalated"] }],
    then: [
      { kind: "confirm_dialog", value: "close-refund-confirm" },
      { kind: "log_event", value: "close.refund_confirmed" },
    ],
    owner: "offers",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "A money conversation is never closed by a stray keystroke.",
    revert: "Reopen the conversation; the confirmation is logged either way.",
    evidence: "Chatwoot conversation status is a single toggle_status call, so the guard must sit in the console (verified 2026-12-13).",
  },
  // ------------------------------------- every journey, every surface (fill gaps)
  {
    id: "F2.1",
    surface: "frontend",
    budgetMs: 400,
    journey: "J2",
    name: "Order state is visible on the case",
    on: "conversation.selected",
    when: [{ field: "labels", op: "contains_any", value: ["ready-to-buy", "onboarding"] }],
    then: [
      { kind: "render_badge", value: "order-state" },
      { kind: "log_event", value: "order.badge_rendered" },
    ],
    owner: "sales",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "An agent answers about payment from the ledger, not from memory.",
    revert: "Unbind the panel; the ledger row stays as the record.",
    evidence: "Chatwoot contacts carry custom attributes, and the ledger owns order state (verified 2026-12-13).",
  },
  {
    id: "F3.1",
    surface: "frontend",
    budgetMs: 400,
    journey: "J3",
    name: "Activation progress is visible",
    on: "conversation.selected",
    when: [{ field: "labels", op: "contains_any", value: ["onboarding"] }],
    then: [
      { kind: "render_badge", value: "activation-progress" },
    ],
    owner: "support",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "Nobody asks a paying customer for a step the system already knows.",
    revert: "Remove the label; the badge disappears on next render.",
    evidence: "ConversationCard.vue renders labels that are registered on the account (verified 2026-12-13).",
  },
  {
    id: "F5.1",
    surface: "frontend",
    budgetMs: 300,
    journey: "J5",
    name: "A refund case shows its owner",
    on: "conversation.selected",
    when: [{ field: "labels", op: "contains_any", value: ["refund"] }],
    then: [
      { kind: "render_badge", value: "refund-owner" },
    ],
    owner: "offers",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "Any agent who opens a money case sees who decides it, before typing.",
    revert: "Remove the refund label; the badge disappears.",
    evidence: "ConversationCard.vue renders account labels and priority per conversation (verified 2026-12-13).",
  },
  {
    id: "F6.1",
    surface: "frontend",
    budgetMs: 300,
    journey: "J6",
    name: "Expiry is a countdown, not a surprise",
    on: "conversation.selected",
    when: [{ field: "daysUntilExpiry", op: "lte", value: 7 }],
    then: [
      { kind: "render_badge", value: "renewal-countdown" },
    ],
    owner: "sales",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "An agent sees the expiry date before the customer has to say it.",
    revert: "Hide the badge; the ledger keeps the date.",
    evidence: "daysUntilExpiry arrives with the subscription.expiring signal from the ledger (verified 2026-12-13).",
  },
  {
    id: "U0.1",
    surface: "ux",
    journey: "J0",
    name: "Outage copy keeps the queue calm",
    on: "device.down",
    when: [{ field: "deviceState", op: "in", value: ["disconnected", "logged_out", "temporary_ban"] }],
    then: [{ kind: "copy_rule", value: "outage-notice" }],
    owner: "ops",
    slaMinutes: 10,
    status: "bridge",
    space: "copy",
    decision: "Waiting customers hear what happened and when to expect an answer, with no blame and no guess.",
    revert: "Retire the template; the incident log stays.",
    evidence: "GoWA device events drive the alarm; the sentence is operator-owned copy (verified 2026-12-13).",
  },
  {
    id: "U2.1",
    surface: "ux",
    journey: "J2",
    name: "Payment instructions are one link, one amount, one deadline",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "buy" },
    ],
    then: [{ kind: "copy_rule", value: "payment-instructions" }],
    owner: "sales",
    slaMinutes: 5,
    status: "native",
    space: "copy",
    decision: "A buyer never has to ask twice where to pay.",
    revert: "Swap the template; issued references stay valid.",
    evidence: "Chatwoot automation send_message accepts operator copy per inbox (verified 2026-12-13).",
  },
  {
    id: "U3.1",
    surface: "ux",
    journey: "J3",
    name: "Access copy tells them where to start",
    on: "payment.cleared",
    when: [{ field: "paymentState", op: "eq", value: "cleared" }],
    then: [{ kind: "copy_rule", value: "access-delivered" }],
    owner: "support",
    slaMinutes: 15,
    status: "bridge",
    space: "copy",
    decision: "A paid customer reads where to log in and what to do if it fails, in the same message.",
    revert: "Replace the template; access already granted stays granted.",
    evidence: "R3.1 sends from the ledger; the wording is a template decision (verified 2026-12-13).",
  },
  {
    id: "U6.1",
    surface: "ux",
    journey: "J6",
    name: "Renewal copy makes one honest offer",
    on: "subscription.expiring",
    when: [{ field: "daysUntilExpiry", op: "lte", value: 7 }],
    then: [{ kind: "copy_rule", value: "renewal-offer" }],
    owner: "sales",
    slaMinutes: 60,
    status: "bridge",
    space: "copy",
    decision: "The message carries one offer, one date and no pressure.",
    revert: "Stop the ledger job that emits the signal.",
    evidence: "Chatwoot campaigns exclude API-channel inboxes, so the copy is sent by the ledger job (verified 2026-12-13).",
  },
  {
    id: "U7.1",
    surface: "ux",
    journey: "J7",
    name: "Unclear intent gets one clarifying question",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "unknown" },
    ],
    then: [{ kind: "copy_rule", value: "clarify-question" }],
    owner: "support",
    slaMinutes: 30,
    status: "native",
    space: "copy",
    decision: "When the machine is unsure, the customer gets one question with three options, not a menu of ten.",
    revert: "Replace the template; the intent-unclear label stays as history.",
    evidence: "detectIntent returns unknown with confidence 0 when no keyword matches (src/intent.ts, verified 2026-12-13).",
  },
  // ------------------------------- J8: who answers, and what the desk remembers
  {
    id: "A1.1",
    surface: "backend",
    journey: "J8",
    name: "The bot owns a short list",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "in", value: ["price", "access", "renewal"] },
    ],
    then: [{ kind: "route_to_bot", value: "allowlist" }],
    owner: "support",
    slaMinutes: 5,
    status: "bridge",
    space: "agentbot",
    decision: "The bot answers three kinds of question and nothing else.",
    revert: "Remove the intent from the allowlist; the bot stops routing to itself.",
    evidence: "Chatwoot attaches agent bots per inbox and the bot receives message_created events (AgentBotListener, verified 2026-12-14).",
  },
  {
    id: "A1.2",
    surface: "backend",
    journey: "J8",
    name: "Money and breakage never meet the bot",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "in", value: ["refund", "breakage"] },
    ],
    then: [{ kind: "route_to_human", value: "first-response" }],
    owner: "offers",
    slaMinutes: 15,
    status: "bridge",
    space: "agentbot",
    decision: "A complaint about money or a broken product is a human's first message, not a bot's.",
    revert: "Widen the allowlist again; the routing decision is logged per conversation.",
    evidence: "Bot routing is a per-inbox attachment, so exclusion is a routing rule the bot service enforces (verified 2026-12-14).",
  },
  {
    id: "A1.3",
    surface: "backend",
    journey: "J8",
    name: "Handoff carries context",
    on: "handoff.requested",
    when: [{ field: "botAssignee", op: "exists", value: true }],
    then: [
      { kind: "write_context", value: "handoff-summary" },
      { kind: "attach_note", value: "handoff-note" },
    ],
    owner: "support",
    slaMinutes: 2,
    status: "bridge",
    space: "agentbot",
    decision: "A human who takes over reads what the customer already said instead of asking again.",
    revert: "Clear the conversation attribute; the note stays as history.",
    evidence: "Conversations carry a custom_attributes jsonb and messages carry a private flag (verified 2026-12-14).",
  },
  {
    id: "A1.4",
    surface: "backend",
    journey: "J8",
    name: "Two misses end the bot's turn",
    on: "handoff.requested",
    when: [{ field: "botMisses", op: "gte", value: 2 }],
    then: [{ kind: "route_to_human", value: "after-two-misses" }],
    owner: "support",
    slaMinutes: 0,
    status: "bridge",
    space: "agentbot",
    decision: "The bot gets two attempts, then a person owns the case.",
    revert: "Reset the counter by hand if the customer asks to keep talking to the bot.",
    evidence: "The bot receives every message event, so the miss counter belongs to the bot service (verified 2026-12-14).",
  },
  {
    id: "A1.5",
    surface: "backend",
    journey: "J8",
    name: "Closed hours change the first answer",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "workingHours", op: "eq", value: "closed" },
    ],
    then: [{ kind: "route_to_bot", value: "after-hours" }],
    owner: "support",
    slaMinutes: 5,
    status: "bridge",
    space: "agentbot",
    decision: "Outside working hours the bot answers and says when a person returns.",
    revert: "Delete the inbox working hours; the bot then treats every hour as open.",
    evidence: "WorkingHour rows are stored per inbox with day_of_week, open and close times (verified 2026-12-14).",
  },
  {
    id: "A1.6",
    surface: "backend",
    journey: "J8",
    name: "A broken bot opens the case",
    on: "bot.error",
    when: [{ field: "setting.keep_pending_on_bot_failure", op: "eq", value: false }],
    then: [{ kind: "route_to_human", value: "bot-failure" }],
    owner: "ops",
    slaMinutes: 0,
    status: "native",
    space: "chatwoot.inbox-setting",
    decision: "A bot that fails moves the case to a person instead of leaving it pending forever.",
    revert: "Flip keep_pending_on_bot_failure back to true and the case stays pending on failure.",
    evidence: "Account setting keep_pending_on_bot_failure controls what happens after a bot webhook fails (verified 2026-12-14).",
  },
  {
    id: "S1.1",
    surface: "backend",
    journey: "J8",
    name: "Auto-resolve leaves a waiting customer alone",
    on: "conversation.idle",
    when: [
      { field: "waitingSince", op: "eq", value: true },
      { field: "setting.auto_resolve_ignore_waiting", op: "neq", value: true },
    ],
    then: [{ kind: "require_setting", value: "auto_resolve_ignore_waiting=true" }],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "chatwoot.inbox-setting",
    decision: "A case waiting on the customer is never closed by a timer.",
    revert: "Turn the setting off again; already resolved cases stay resolved.",
    evidence: "Account settings auto_resolve_after, auto_resolve_message and auto_resolve_ignore_waiting (verified 2026-12-14).",
  },
  {
    id: "S1.2",
    surface: "backend",
    journey: "J3",
    name: "One thread per customer per inbox",
    on: "conversation.created",
    when: [
      { field: "inbox", op: "eq", value: "wa" },
      { field: "setting.lock_to_single_conversation", op: "neq", value: true },
    ],
    then: [{ kind: "require_setting", value: "lock_to_single_conversation=true" }],
    owner: "support",
    slaMinutes: 0,
    status: "native",
    space: "chatwoot.inbox-setting",
    decision: "Context is not split across three threads with the same person.",
    revert: "Unlock the inbox; new conversations start again per message.",
    evidence: "Inbox column lock_to_single_conversation, default false (verified 2026-12-14).",
  },
  {
    id: "C1.1",
    surface: "backend",
    journey: "J2",
    name: "The order reference lives on the conversation",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "buy" },
    ],
    then: [{ kind: "write_context", value: "order-ref" }],
    owner: "sales",
    slaMinutes: 5,
    status: "bridge",
    space: "worker",
    decision: "The order number is a field an agent can query, not a sentence buried in chat.",
    revert: "Clear the attribute; the ledger row remains the record.",
    evidence: "Conversation custom_attributes is jsonb and its definitions use attribute_model conversation_attribute (verified 2026-12-14).",
  },
  {
    id: "C1.2",
    surface: "backend",
    journey: "J3",
    name: "Plan and expiry are written by the ledger only",
    on: "payment.cleared",
    when: [{ field: "paymentState", op: "eq", value: "cleared" }],
    then: [{ kind: "write_context", value: "plan-expiry" }],
    owner: "support",
    slaMinutes: 15,
    status: "bridge",
    space: "erp",
    decision: "One writer owns the facts about what the customer bought.",
    revert: "Re-run the ledger sync; agents cannot edit these fields by policy.",
    evidence: "Contact attributes are defined with attribute_model contact_attribute, separate from conversation and company attributes (verified 2026-12-14).",
  },
  {
    id: "C1.3",
    surface: "backend",
    journey: "J5",
    name: "Evidence is an attachment plus a reference",
    on: "message.created",
    when: [
      { field: "fromCustomer", op: "eq", value: true },
      { field: "intent", op: "eq", value: "refund" },
    ],
    then: [{ kind: "attach_note", value: "refund-evidence" }],
    owner: "offers",
    slaMinutes: 30,
    status: "native",
    space: "chatwoot.automation",
    decision: "Proof of payment is stored as a file with a reference, never retyped as text.",
    revert: "Delete the attachment; the note keeps the reference.",
    evidence: "Messages carry attachments and a private flag for internal notes (verified 2026-12-14).",
  },
  {
    id: "A2.1",
    surface: "frontend",
    budgetMs: 300,
    journey: "J8",
    name: "The console says who is answering",
    on: "conversation.selected",
    when: [{ field: "botAssignee", op: "exists", value: true }],
    then: [
      { kind: "render_badge", value: "answering-bot" },
      { kind: "enable_control", value: "takeover" },
    ],
    owner: "support",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "An agent never talks over a bot, and can take over in one click.",
    revert: "Assign the conversation back to the bot; the badge returns.",
    evidence: "Conversation assignee_agent_bot_id is separate from assignee_id, and unassigned counts both (verified 2026-12-14).",
  },
  {
    id: "S2.1",
    surface: "frontend",
    budgetMs: 400,
    journey: "J8",
    name: "Settings show the effective value and its source",
    on: "settings.opened",
    when: [{ field: "setting.source", op: "exists", value: true }],
    then: [{ kind: "render_badge", value: "effective-value-source" }],
    owner: "ops",
    slaMinutes: 0,
    status: "bridge",
    space: "console.ui",
    decision: "Nobody debugs a setting without knowing whether the inbox or the account is winning.",
    revert: "Remove the badge; the underlying value is unchanged.",
    evidence: "Inbox-level settings such as CSAT and working hours override account defaults (verified 2026-12-14).",
  },
  {
    id: "U8.1",
    surface: "ux",
    journey: "J8",
    name: "The bot says it is a bot",
    on: "conversation.created",
    when: [{ field: "inbox", op: "eq", value: "wa" }],
    then: [{ kind: "copy_rule", value: "bot-disclosure" }],
    owner: "support",
    slaMinutes: 5,
    status: "native",
    space: "copy",
    decision: "The first automated message says what it is and how to reach a person.",
    revert: "Replace the template; the disclosure obligation does not go away.",
    evidence: "Bot replies are ordinary outgoing messages, so nothing in the transcript marks them as automated (verified 2026-12-14).",
  },
  {
    id: "U8.2",
    surface: "ux",
    journey: "J8",
    name: "Handoff copy says what was passed",
    on: "handoff.requested",
    when: [{ field: "botAssignee", op: "exists", value: true }],
    then: [{ kind: "copy_rule", value: "handoff-message" }],
    owner: "support",
    slaMinutes: 0,
    status: "bridge",
    space: "copy",
    decision: "The customer knows a person is taking over, what was already passed on, and when to expect a reply.",
    revert: "Replace the template; the handoff itself already happened.",
    evidence: "Handoff is an assignment change, so the sentence is operator copy (verified 2026-12-14).",
  },
];

export const lawById = (id: string): Law | undefined => LAWS.find((law) => law.id === id);

export const lawsFor = (signal: Signal): readonly Law[] => LAWS.filter((law) => law.on === signal);
