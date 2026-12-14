import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decide, parseEvent, type InboundEvent } from "../src/engine.js";
import { detectIntent } from "../src/intent.js";
import { lawById } from "../src/law.js";
import { verifyChatwootSignature, verifyGowaSignature } from "../src/signature.js";
import { walk } from "../src/journey.js";
import { Effect } from "effect";

const base: InboundEvent = {
  signal: "message.created",
  conversation: {
    id: 42,
    inbox: "wa",
    status: "open",
    priority: "medium",
    labels: [],
    agent: null,
    team: null,
    minutesSinceLastAgentReply: 0,
  },
  message: { text: "", fromCustomer: true },
};

const ids = (decisions: readonly { lawId: string }[]) => decisions.map((decision) => decision.lawId);

describe("intent", () => {
  it("reads a price question", () => {
    expect(detectIntent("mas, harga paketnya berapa ya?").intent).toBe("price");
  });

  it("reads a refund request", () => {
    expect(detectIntent("saya mau refund, produknya tidak sesuai").intent).toBe("refund");
  });

  it("admits when it does not know", () => {
    const result = detectIntent("assalamualaikum");
    expect(result.intent).toBe("unknown");
    expect(result.confidence).toBe(0);
  });
});

describe("engine", () => {
  it("labels a price message and raises priority", () => {
    const decisions = decide({ ...base, intent: "price" });
    expect(ids(decisions)).toContain("R1.2");
    const law = lawById("R1.2");
    expect(law?.then.map((action) => action.kind)).toEqual(["add_label", "set_priority"]);
  });

  it("keeps refunds away from robots", () => {
    const decisions = decide({ ...base, intent: "refund" });
    const refund = decisions.find((decision) => decision.lawId === "R5.1");
    expect(refund?.owner).toBe("offers");
    expect(refund?.actions.some((action) => action.kind === "escalate")).toBe(true);
  });

  it("routes unclear intent to a person", () => {
    expect(ids(decide({ ...base, intent: "unknown" }))).toContain("R7.1");
  });

  it("escalates an unowned bug after fifteen idle minutes", () => {
    const decisions = decide({
      ...base,
      signal: "conversation.idle",
      conversation: { ...base.conversation, labels: ["bug"], agent: null, minutesSinceLastAgentReply: 15 },
    });
    expect(ids(decisions)).toContain("R4.2");
  });

  it("does not escalate a bug that already has an owner", () => {
    const decisions = decide({
      ...base,
      signal: "conversation.idle",
      conversation: { ...base.conversation, labels: ["bug"], agent: "sari", minutesSinceLastAgentReply: 40 },
    });
    expect(ids(decisions)).not.toContain("R4.2");
  });

  it("wakes the operator when the number drops", () => {
    const decisions = decide({
      signal: "device.down",
      conversation: { ...base.conversation, deviceState: "temporary_ban" },
    });
    expect(ids(decisions)).toContain("R0.1");
  });

  it("rejects an unknown signal instead of guessing", async () => {
    const result = await Effect.runPromise(Effect.result(parseEvent({ signal: "nonsense" })));
    expect(result._tag).toBe("Failure");
  });
});

describe("surfaces", () => {
  it("blocks a send while the line is down", () => {
    const decisions = decide({
      ...base,
      signal: "send.requested",
      conversation: { ...base.conversation, deviceState: "disconnected" },
    });
    const blocked = decisions.find((decision) => decision.lawId === "F1.2");
    expect(blocked?.actions.map((action) => action.kind)).toEqual(["disable_control", "show_toast"]);
  });

  it("stays quiet when the line is healthy", () => {
    const decisions = decide({
      ...base,
      signal: "send.requested",
      conversation: { ...base.conversation, deviceState: "connected" },
    });
    expect(ids(decisions)).not.toContain("F1.2");
  });

  it("names the active filter in an empty list", () => {
    const decisions = decide({
      ...base,
      signal: "list.filtered",
      conversation: { ...base.conversation, filterCount: 2 },
    });
    expect(ids(decisions)).toContain("F1.6");
  });

  it("keeps the draft when a send fails", () => {
    const decisions = decide({
      ...base,
      signal: "message.failed",
      conversation: { ...base.conversation, messageState: "failed" },
    });
    expect(ids(decisions)).toContain("F1.4");
  });

  it("asks before closing a refund", () => {
    const decisions = decide({
      ...base,
      signal: "close.requested",
      conversation: { ...base.conversation, labels: ["refund"] },
    });
    expect(ids(decisions)).toContain("U1.6");
  });

  it("does not ask twice for an ordinary close", () => {
    const decisions = decide({
      ...base,
      signal: "close.requested",
      conversation: { ...base.conversation, labels: ["intent-price"] },
    });
    expect(ids(decisions)).not.toContain("U1.6");
  });
});

describe("who answers", () => {
  it("keeps refunds away from the bot", () => {
    const decisions = decide({ ...base, intent: "refund" });
    const route = decisions.find((decision) => decision.lawId === "A1.2");
    expect(route?.actions.map((action) => action.kind)).toEqual(["route_to_human"]);
  });

  it("lets the bot answer a price question", () => {
    const decisions = decide({ ...base, intent: "price" });
    expect(ids(decisions)).toContain("A1.1");
    expect(ids(decisions)).not.toContain("A1.2");
  });

  it("hands off after two misses", () => {
    const decisions = decide({
      ...base,
      signal: "handoff.requested",
      conversation: { ...base.conversation, botMisses: 2, botAssignee: "faq-bot" },
    });
    expect(ids(decisions)).toContain("A1.4");
    expect(ids(decisions)).toContain("A1.3");
  });

  it("sends the bot in after hours", () => {
    const decisions = decide({
      ...base,
      conversation: { ...base.conversation, workingHours: "closed" },
    });
    expect(ids(decisions)).toContain("A1.5");
  });

  it("opens the case when the bot is broken", () => {
    const decisions = decide({
      ...base,
      signal: "bot.error",
      settings: { keep_pending_on_bot_failure: false },
    });
    expect(ids(decisions)).toContain("A1.6");
  });
});

describe("settings laws", () => {
  it("asks for auto resolve to ignore a waiting customer", () => {
    const decisions = decide({
      ...base,
      signal: "conversation.idle",
      conversation: { ...base.conversation, waitingSince: true },
      settings: { auto_resolve_ignore_waiting: false },
    });
    expect(ids(decisions)).toContain("S1.1");
  });

  it("stays quiet when the setting is already right", () => {
    const decisions = decide({
      ...base,
      signal: "conversation.idle",
      conversation: { ...base.conversation, waitingSince: true },
      settings: { auto_resolve_ignore_waiting: true },
    });
    expect(ids(decisions)).not.toContain("S1.1");
  });

  it("asks for one thread per customer", () => {
    const decisions = decide({
      ...base,
      signal: "conversation.created",
      settings: { lock_to_single_conversation: false },
    });
    expect(ids(decisions)).toContain("S1.2");
  });
});

describe("the desk audits itself", () => {
  it("turns a bad score into a ticket", () => {
    const decisions = decide({
      ...base,
      signal: "csat.received",
      conversation: { ...base.conversation, csatScore: 1 },
    });
    const followUp = decisions.find((decision) => decision.lawId === "Q1.2");
    expect(followUp?.actions.map((action) => action.kind)).toContain("create_ticket");
  });

  it("leaves a good score alone", () => {
    const decisions = decide({
      ...base,
      signal: "csat.received",
      conversation: { ...base.conversation, csatScore: 5 },
    });
    expect(ids(decisions)).not.toContain("Q1.2");
  });

  it("sends a deletion request to a person", () => {
    const decisions = decide({ ...base, intent: "deletion" });
    expect(ids(decisions)).toContain("D1.2");
  });

  it("asks for a single bot provider", () => {
    const decisions = decide({ ...base, signal: "settings.opened", settings: { exclusive_bot_provider: false } });
    expect(ids(decisions)).toContain("A3.1");
  });

  it("confirms a bulk change above four cases", () => {
    const decisions = decide({
      ...base,
      signal: "bulk.requested",
      conversation: { ...base.conversation, bulkCount: 12 },
    });
    expect(ids(decisions)).toContain("W2.1");
  });
});

describe("signatures", () => {
  const secret = "test-secret";
  const body = JSON.stringify({ event: "message.created" });
  const now = 1_800_000_000;

  it("accepts a fresh GoWA signature", async () => {
    const signature = createHmac("sha256", secret).update(`${now}.${body}`).digest("hex");
    const headers = new Headers({
      "x-webhook-timestamp": String(now),
      "x-webhook-signature-256": `sha256=${signature}`,
    });
    expect(await verifyGowaSignature(body, headers, secret, { nowSeconds: now })).toBe(true);
  });

  it("rejects a replay from an hour ago", async () => {
    const signature = createHmac("sha256", secret).update(`${now - 3600}.${body}`).digest("hex");
    const headers = new Headers({
      "x-webhook-timestamp": String(now - 3600),
      "x-webhook-signature-256": `sha256=${signature}`,
    });
    expect(await verifyGowaSignature(body, headers, secret, { nowSeconds: now })).toBe(false);
  });

  it("rejects a tampered body", async () => {
    const signature = createHmac("sha256", secret).update(`${now}.${body}`).digest("hex");
    const headers = new Headers({
      "x-webhook-timestamp": String(now),
      "x-webhook-signature-256": `sha256=${signature}`,
    });
    expect(await verifyGowaSignature(`${body} `, headers, secret, { nowSeconds: now })).toBe(false);
  });

  it("accepts a fresh Chatwoot signature", async () => {
    const signature = createHmac("sha256", secret).update(`${now}.${body}`).digest("hex");
    const headers = new Headers({
      "x-chatwoot-timestamp": String(now),
      "x-chatwoot-signature": `sha256=${signature}`,
    });
    expect(await verifyChatwootSignature(body, headers, secret, { nowSeconds: now })).toBe(true);
  });
});

describe("journey machine", () => {
  it("walks from intake to closed", () => {
    expect(walk(["TRIAGE", "QUOTE", "PAY", "ACTIVATE", "BREAK", "FIX", "RESOLVE"])).toBe("closed");
  });

  it("reopens a closed case", () => {
    expect(walk(["RESOLVE", "REOPEN"])).toBe("intake");
  });

  it("ignores an event it does not expect", () => {
    expect(walk(["ACTIVATE"])).toBe("intake");
  });
});
