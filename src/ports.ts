import { Context, Effect, Schema } from "effect";

export class PortError extends Schema.TaggedError<PortError>()("PortError", {
  port: Schema.String,
  detail: Schema.String,
}) {}

export interface ChatwootPort {
  readonly addLabels: (input: { inbox: string; conversationId: number; labels: readonly string[] }) => Effect.Effect<void, PortError>;
  readonly assignTeam: (input: { conversationId: number; team: string }) => Effect.Effect<void, PortError>;
  readonly assignAgent: (input: { conversationId: number; agent: string }) => Effect.Effect<void, PortError>;
  readonly setPriority: (input: { conversationId: number; priority: string }) => Effect.Effect<void, PortError>;
  readonly changeStatus: (input: { conversationId: number; status: string }) => Effect.Effect<void, PortError>;
  readonly sendMessage: (input: { conversationId: number; text: string }) => Effect.Effect<void, PortError>;
}

export interface GowaPort {
  readonly sendText: (input: { chatId: string; text: string }) => Effect.Effect<{ messageId: string }, PortError>;
}

export interface LedgerPort {
  readonly record: (input: {
    conversationId: number;
    lawId: string;
    outcome: string;
    at: string;
  }) => Effect.Effect<void, PortError>;
}

export const Chatwoot = Context.Service<ChatwootPort>("lawbook/Chatwoot");
export const Gowa = Context.Service<GowaPort>("lawbook/Gowa");
export const Ledger = Context.Service<LedgerPort>("lawbook/Ledger");

export interface HttpConfig {
  readonly chatwootUrl: string;
  readonly chatwootToken: string;
  readonly chatwootAccountId: string;
  readonly gowaUrl: string;
  readonly gowaToken: string;
  readonly ledgerUrl: string;
}

const post = (
  port: string,
  url: string,
  token: string | null,
  body: unknown,
): Effect.Effect<Response, PortError> =>
  Effect.tryPromise({
    try: () =>
      fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { "api-access-token": token } : {}),
        },
        body: JSON.stringify(body),
      }),
    catch: (error) => new PortError({ port, detail: `request failed: ${String(error)}` }),
  }).pipe(
    Effect.flatMap((response) =>
      response.ok
        ? Effect.succeed(response)
        : Effect.fail(new PortError({ port, detail: `http ${response.status}` })),
    ),
  );

export const makeChatwootPort = (config: HttpConfig): ChatwootPort => {
  const base = `${config.chatwootUrl}/api/v1/accounts/${config.chatwootAccountId}`;
  const conversationPath = (id: number) => `${base}/conversations/${id}`;

  return {
    addLabels: ({ conversationId, labels }) =>
      post("chatwoot", `${conversationPath(conversationId)}/labels`, config.chatwootToken, { labels }).pipe(Effect.asVoid),
    assignTeam: ({ conversationId, team }) =>
      post("chatwoot", `${conversationPath(conversationId)}/assignments`, config.chatwootToken, { team_id: team }).pipe(Effect.asVoid),
    assignAgent: ({ conversationId, agent }) =>
      post("chatwoot", `${conversationPath(conversationId)}/assignments`, config.chatwootToken, { assignee_id: agent }).pipe(Effect.asVoid),
    setPriority: ({ conversationId, priority }) =>
      post("chatwoot", `${conversationPath(conversationId)}/toggle_priority`, config.chatwootToken, { priority }).pipe(Effect.asVoid),
    changeStatus: ({ conversationId, status }) =>
      post("chatwoot", `${conversationPath(conversationId)}/toggle_status`, config.chatwootToken, { status }).pipe(Effect.asVoid),
    sendMessage: ({ conversationId, text }) =>
      post("chatwoot", `${conversationPath(conversationId)}/messages`, config.chatwootToken, { content: text, message_type: "outgoing" }).pipe(Effect.asVoid),
  };
};

export const makeGowaPort = (config: HttpConfig): GowaPort => ({
  sendText: ({ chatId, text }) =>
    post("gowa", `${config.gowaUrl}/send/message`, config.gowaToken, { phone: chatId, message: text }).pipe(
      Effect.flatMap((response) => Effect.tryPromise({
        try: () => response.json() as Promise<{ results?: { message_id?: string } }>,
        catch: (error) => new PortError({ port: "gowa", detail: String(error) }),
      })),
      Effect.map((payload) => ({ messageId: payload.results?.message_id ?? "" })),
    ),
});

export const makeLedgerPort = (config: HttpConfig): LedgerPort => ({
  record: (input) => post("ledger", `${config.ledgerUrl}/outcomes`, null, input).pipe(Effect.asVoid),
});
