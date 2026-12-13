import { Effect } from "effect";
import { activeLawCount, decide, type Decision, type InboundEvent } from "./engine.js";
import { detectIntent } from "./intent.js";
import { Chatwoot, Gowa, Ledger, makeChatwootPort, makeGowaPort, makeLedgerPort, type HttpConfig } from "./ports.js";
import { verifyChatwootSignature, verifyGowaSignature } from "./signature.js";

export interface Env {
  readonly CHATWOOT_URL: string;
  readonly CHATWOOT_TOKEN: string;
  readonly CHATWOOT_ACCOUNT_ID: string;
  readonly CHATWOOT_INBOX_SECRET: string;
  readonly GOWA_URL: string;
  readonly GOWA_TOKEN: string;
  readonly GOWA_WEBHOOK_SECRET: string;
  readonly LEDGER_URL: string;
  readonly SLACK_OPS_WEBHOOK: string;
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const httpConfig = (env: Env): HttpConfig => ({
  chatwootUrl: env.CHATWOOT_URL,
  chatwootToken: env.CHATWOOT_TOKEN,
  chatwootAccountId: env.CHATWOOT_ACCOUNT_ID,
  gowaUrl: env.GOWA_URL,
  gowaToken: env.GOWA_TOKEN,
  ledgerUrl: env.LEDGER_URL,
});

/**
 * Only bridge actions run here. Anything Chatwoot can do natively stays in
 * Chatwoot, so there is exactly one owner per decision.
 */
const executeBridge = (decision: Decision, event: InboundEvent, env: Env) =>
  Effect.gen(function* () {
    const ledger = yield* Ledger;
    for (const action of decision.actions) {
      if (action.kind === "record_ledger") {
        yield* ledger.record({
          conversationId: event.conversation.id,
          lawId: decision.lawId,
          outcome: action.value ?? decision.name,
          at: new Date().toISOString(),
        });
      }
      if (action.kind === "notify_slack" || action.kind === "escalate") {
        yield* Effect.tryPromise({
          try: () =>
            fetch(env.SLACK_OPS_WEBHOOK, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                text: `[${decision.lawId}] ${decision.name} on conversation ${event.conversation.id} (owner: ${decision.owner})`,
              }),
            }),
          catch: (error) => new Error(`slack: ${String(error)}`),
        });
      }
    }
  });

const runBridge = (decisions: readonly Decision[], event: InboundEvent, env: Env) =>
  Effect.gen(function* () {
    const config = httpConfig(env);
    const chatwoot = makeChatwootPort(config);
    const gowa = makeGowaPort(config);
    const ledger = makeLedgerPort(config);
    yield* Effect.forEach(
      decisions.filter((decision) => decision.space === "worker" || decision.space === "chatwoot.webhook" || decision.space === "gowa.webhook"),
      (decision) =>
        executeBridge(decision, event, env).pipe(
          Effect.provideService(Ledger, ledger),
          Effect.provideService(Chatwoot, chatwoot),
          Effect.provideService(Gowa, gowa),
          Effect.catch(() => Effect.succeed(void 0)),
        ),
    );
  });

const chatwootEventToSignal = (event: string): InboundEvent["signal"] | null => {
  switch (event) {
    case "conversation_created":
      return "conversation.created";
    case "message_created":
      return "message.created";
    case "conversation_resolved":
      return "conversation.resolved";
    case "automation_event.conversation_idle":
      return "conversation.idle";
    default:
      return null;
  }
};

interface ChatwootPayload {
  readonly event?: string;
  readonly id?: number;
  readonly content?: string;
  readonly message_type?: string;
  readonly inbox_id?: number;
  readonly status?: string;
  readonly priority?: string;
  readonly labels?: string[];
  readonly meta?: { readonly assignee?: { readonly name?: string }; readonly team?: { readonly name?: string } };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, laws: activeLawCount() });
    }

    const raw = await request.text();

    if (request.method === "POST" && url.pathname === "/hooks/gowa") {
      const valid = await verifyGowaSignature(raw, request.headers, env.GOWA_WEBHOOK_SECRET);
      if (!valid) return json({ error: "bad signature" }, 401);

      const payload = JSON.parse(raw) as { event?: string; payload?: { device_id?: string } };
      const deviceEvent = payload.event ?? "";
      const state = deviceEvent.split(".").at(1) ?? "unknown";

      if (!deviceEvent.startsWith("device.")) {
        return json({ handled: false, reason: "message traffic belongs to Chatwoot" }, 202);
      }

      const event: InboundEvent = {
        signal: "device.down",
        conversation: {
          id: 0,
          inbox: "wa",
          status: "open",
          priority: "high",
          labels: [],
          agent: null,
          team: "ops",
          minutesSinceLastAgentReply: 0,
          deviceState: state,
        },
      };

      await Effect.runPromise(runBridge(decide(event), event, env));
      return json({ handled: true, event: deviceEvent }, 202);
    }

    if (request.method === "POST" && url.pathname === "/hooks/chatwoot") {
      const valid = await verifyChatwootSignature(raw, request.headers, env.CHATWOOT_INBOX_SECRET);
      if (!valid) return json({ error: "bad signature" }, 401);

      const payload = JSON.parse(raw) as ChatwootPayload;
      const signal = chatwootEventToSignal(payload.event ?? "");
      if (signal === null) return json({ handled: false }, 202);

      const text = payload.content ?? "";
      const fromCustomer = payload.message_type === "incoming";
      const intent = fromCustomer ? detectIntent(text).intent : "unknown";

      const event: InboundEvent = {
        signal,
        conversation: {
          id: payload.id ?? 0,
          inbox: "wa",
          status: (payload.status as InboundEvent["conversation"]["status"]) ?? "open",
          priority: (payload.priority as InboundEvent["conversation"]["priority"]) ?? "medium",
          labels: payload.labels ?? [],
          agent: payload.meta?.assignee?.name ?? null,
          team: payload.meta?.team?.name ?? null,
          minutesSinceLastAgentReply: 0,
        },
        ...(fromCustomer ? { message: { text, fromCustomer } } : {}),
        intent,
      };

      const decisions = decide(event);
      await Effect.runPromise(runBridge(decisions, event, env));
      return json({ handled: true, decisions: decisions.map((decision) => decision.lawId) }, 202);
    }

    return json({ error: "not found" }, 404);
  },
};
