import { Effect, Schema } from "effect";
import { LAWS, lawsFor, type Action, type Condition, type Law, type Signal } from "./law.js";

export interface ConversationSnapshot {
  readonly id: number;
  readonly inbox: string;
  readonly status: "open" | "pending" | "resolved" | "snoozed";
  readonly priority: "low" | "medium" | "high" | "urgent";
  readonly labels: readonly string[];
  readonly agent: string | null;
  readonly team: string | null;
  readonly minutesSinceLastAgentReply: number;
  readonly daysUntilExpiry?: number | null;
  readonly deviceState?: string | null;
  readonly paymentState?: string | null;
  /** Surface state: what the screen knows at the moment the law fires. */
  readonly messageState?: "pending" | "sent" | "failed" | null;
  readonly filterCount?: number;
  readonly pendingAck?: boolean;
  /** Desk state: who answers, whether the door is open, and what the case waits on. */
  readonly botAssignee?: string | null;
  readonly botMisses?: number;
  readonly workingHours?: "open" | "closed";
  readonly waitingSince?: boolean;
  readonly hasAttachment?: boolean;
  /** Quality and housekeeping state. */
  readonly csatScore?: number | null;
  readonly contactDuplicate?: boolean;
  readonly previousAgent?: string | null;
  readonly bulkCount?: number;
}

export interface InboundEvent {
  readonly signal: Signal;
  readonly conversation: ConversationSnapshot;
  /** Effective settings at the moment of the event, keyed without the "setting." prefix. */
  readonly settings?: Readonly<Record<string, string | number | boolean>>;
  readonly message?: { readonly text: string; readonly fromCustomer: boolean };
  readonly intent?: string;
}

export interface Decision {
  readonly lawId: string;
  readonly journey: string;
  readonly name: string;
  readonly space: Law["space"];
  readonly status: Law["status"];
  readonly owner: Law["owner"];
  readonly slaMinutes: number;
  readonly actions: readonly Action[];
}

export class MalformedEvent extends Schema.TaggedError<MalformedEvent>()("MalformedEvent", {
  reason: Schema.String,
}) {}

type FieldValue = string | number | boolean | readonly string[] | null | undefined;

function fieldOf(event: InboundEvent, field: string): FieldValue {
  if (field.startsWith("setting.")) {
    return event.settings?.[field.slice("setting.".length)] ?? null;
  }
  switch (field) {
    case "inbox":
      return event.conversation.inbox;
    case "status":
      return event.conversation.status;
    case "priority":
      return event.conversation.priority;
    case "labels":
      return event.conversation.labels;
    case "agent":
      return event.conversation.agent;
    case "team":
      return event.conversation.team;
    case "minutesSinceLastAgentReply":
      return event.conversation.minutesSinceLastAgentReply;
    case "daysUntilExpiry":
      return event.conversation.daysUntilExpiry ?? null;
    case "deviceState":
      return event.conversation.deviceState ?? null;
    case "paymentState":
      return event.conversation.paymentState ?? null;
    case "messageState":
      return event.conversation.messageState ?? null;
    case "filterCount":
      return event.conversation.filterCount ?? 0;
    case "pendingAck":
      return event.conversation.pendingAck ?? false;
    case "botAssignee":
      return event.conversation.botAssignee ?? null;
    case "botMisses":
      return event.conversation.botMisses ?? 0;
    case "workingHours":
      return event.conversation.workingHours ?? "open";
    case "waitingSince":
      return event.conversation.waitingSince ?? false;
    case "hasAttachment":
      return event.conversation.hasAttachment ?? false;
    case "csatScore":
      return event.conversation.csatScore ?? null;
    case "contactDuplicate":
      return event.conversation.contactDuplicate ?? false;
    case "previousAgent":
      return event.conversation.previousAgent ?? null;
    case "bulkCount":
      return event.conversation.bulkCount ?? 0;
    case "intent":
      return event.intent ?? "unknown";
    case "text":
      return event.message?.text ?? "";
    case "fromCustomer":
      return event.message?.fromCustomer ?? false;
    default:
      return null;
  }
}

export function matches(condition: Condition, event: InboundEvent): boolean {
  const actual = fieldOf(event, condition.field);
  const expected = condition.value;

  switch (condition.op) {
    case "exists":
      return expected === false ? actual === null || actual === undefined : actual !== null && actual !== undefined;
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
    case "in":
      return Array.isArray(expected) ? expected.includes(String(actual)) : false;
    case "contains_any": {
      if (!Array.isArray(expected) || !Array.isArray(actual)) return false;
      return expected.some((value) => (actual as readonly string[]).includes(value));
    }
    case "gte":
      return typeof actual === "number" && typeof expected === "number" && actual >= expected;
    case "lte":
      return typeof actual === "number" && typeof expected === "number" && actual <= expected;
    default:
      return false;
  }
}

export function decide(event: InboundEvent, laws: readonly Law[] = lawsFor(event.signal)): readonly Decision[] {
  return laws
    .filter((law) => law.when.every((condition) => matches(condition, event)))
    .map((law) => ({
      lawId: law.id,
      journey: law.journey,
      name: law.name,
      space: law.space,
      status: law.status,
      owner: law.owner,
      slaMinutes: law.slaMinutes,
      actions: law.then,
    }));
}

const ConversationSchema = Schema.Struct({
  id: Schema.Number,
  inbox: Schema.String,
  status: Schema.Literals(["open", "pending", "resolved", "snoozed"]),
  priority: Schema.Literals(["low", "medium", "high", "urgent"]),
  labels: Schema.Array(Schema.String),
  agent: Schema.NullOr(Schema.String),
  team: Schema.NullOr(Schema.String),
  minutesSinceLastAgentReply: Schema.Number,
  daysUntilExpiry: Schema.optional(Schema.NullOr(Schema.Number)),
  deviceState: Schema.optional(Schema.NullOr(Schema.String)),
  paymentState: Schema.optional(Schema.NullOr(Schema.String)),
  messageState: Schema.optional(Schema.NullOr(Schema.Literals(["pending", "sent", "failed"]))),
  filterCount: Schema.optional(Schema.Number),
  pendingAck: Schema.optional(Schema.Boolean),
  botAssignee: Schema.optional(Schema.NullOr(Schema.String)),
  botMisses: Schema.optional(Schema.Number),
  workingHours: Schema.optional(Schema.Literals(["open", "closed"])),
  waitingSince: Schema.optional(Schema.Boolean),
  hasAttachment: Schema.optional(Schema.Boolean),
  csatScore: Schema.optional(Schema.NullOr(Schema.Number)),
  contactDuplicate: Schema.optional(Schema.Boolean),
  previousAgent: Schema.optional(Schema.NullOr(Schema.String)),
  bulkCount: Schema.optional(Schema.Number),
});

const SIGNALS: readonly Signal[] = [
  "conversation.created",
  "message.created",
  "conversation.idle",
  "conversation.resolved",
  "device.down",
  "payment.cleared",
  "subscription.expiring",
  "console.opened",
  "conversation.selected",
  "send.requested",
  "close.requested",
  "message.failed",
  "list.filtered",
  "handoff.requested",
  "bot.error",
  "settings.opened",
  "csat.received",
  "campaign.triggered",
  "conversation.reopened",
  "copilot.suggested",
  "bulk.requested",
];

const EventSchema = Schema.Struct({
  signal: Schema.String,
  conversation: ConversationSchema,
  message: Schema.optional(
    Schema.Struct({ text: Schema.String, fromCustomer: Schema.Boolean }),
  ),
  intent: Schema.optional(Schema.String),
  settings: Schema.optional(Schema.Record(Schema.String, Schema.Union([
    Schema.String,
    Schema.Number,
    Schema.Boolean,
  ]))),
});

/** Validate a raw webhook payload into an event. Bad input fails, it never guesses. */
export const parseEvent = (raw: unknown): Effect.Effect<InboundEvent, MalformedEvent> =>
  Effect.gen(function* () {
    const decoded = yield* Effect.try({
      try: () => Schema.decodeUnknownSync(EventSchema)(raw),
      catch: (error) => new MalformedEvent({ reason: String(error) }),
    });
    const signal = decoded.signal as Signal;
    if (!SIGNALS.includes(signal)) {
      return yield* Effect.fail(new MalformedEvent({ reason: `unknown signal: ${decoded.signal}` }));
    }
    return {
      signal,
      conversation: decoded.conversation,
      ...(decoded.settings ? { settings: decoded.settings } : {}),
      ...(decoded.message ? { message: decoded.message } : {}),
      ...(decoded.intent ? { intent: decoded.intent } : {}),
    };
  });

/** The whole pipeline for one webhook: validate, then decide. */
export const run = (raw: unknown): Effect.Effect<readonly Decision[], MalformedEvent> =>
  Effect.flatMap(parseEvent(raw), (event) => Effect.succeed(decide(event, LAWS)));

export const activeLawCount = (): number => LAWS.length;
