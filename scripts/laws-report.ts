/**
 * Renders the lawbook as the markdown a reviewer reads.
 * Run: node scripts/laws-report.ts > LAWS.md
 */
import { LAWS, type Law, type Surface } from "../src/law.ts";
import { INTENT_KEYWORDS } from "../src/intent.ts";

const JOURNEYS: Record<string, { name: string; intent: string; promise: string }> = {
  J0: { name: "Keep the number alive", intent: "internal: the line must not go dark", promise: "an operator knows before a customer does" },
  J1: { name: "Asks before buying", intent: "this might fit me, what does it cost", promise: "an answer within minutes and a recorded lead" },
  J2: { name: "Orders and pays", intent: "I want this one, how do I pay", promise: "an order with a reference number" },
  J3: { name: "Starts using it", intent: "I paid, why can I not get in", promise: "access and the next step" },
  J4: { name: "Hits a problem", intent: "it is broken, please fix it", promise: "an owner, a deadline, a ticket" },
  J5: { name: "Wants out", intent: "I want my money back", promise: "a human decision with a trail" },
  J6: { name: "Decides to stay or leave", intent: "when does this expire, is it still worth it", promise: "one honest offer before expiry" },
  J7: { name: "Unclear intent", intent: "not sure what I need yet", promise: "a person reads it first" },
  J8: { name: "Bot and human share the desk", intent: "I want an answer now, and a person when it matters", promise: "the right speaker, with the context already passed" },
  J9: { name: "The desk audits itself", intent: "internal: the promise must be measurable", promise: "a score, a clock and an audit trail that survive a bad week" },
};

const SURFACES: { id: Surface; title: string; note: string }[] = [
  {
    id: "backend",
    title: "Backend",
    note: "Runs in Chatwoot's automation engine, in the worker, or in the ledger. Decides who handles a case and what the system records.",
  },
  {
    id: "frontend",
    title: "Frontend",
    note: "Runs in the agent console. Decides what a person sees and what a control refuses to do. Every one carries a render budget in milliseconds.",
  },
  {
    id: "ux",
    title: "UX",
    note: "Runs in copy, confirmation and accessibility. Decides what a person reads, hears and cannot do by accident.",
  },
];

const row = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;

const table = (laws: readonly Law[]) => {
  const lines = [
    row(["id", "trigger", "decision", "owner", "deadline", "runs in", "status"]),
    row(["---", "---", "---", "---", "---", "---", "---"]),
  ];
  for (const law of laws) {
    const deadline =
      law.slaMinutes === 0 ? "immediate" : `${law.slaMinutes}m`;
    const withBudget = law.budgetMs === undefined ? deadline : `${deadline}, ${law.budgetMs}ms render`;
    lines.push(
      row([
        law.id,
        `${law.journey} · \`${law.on}\``,
        law.decision,
        law.owner,
        withBudget,
        `\`${law.space}\``,
        `\`${law.status}\``,
      ]),
    );
  }
  return lines;
};

const lines: string[] = [];
lines.push("# Laws");
lines.push("");
lines.push("Generated from `src/law.ts` by `node scripts/laws-report.ts`. Do not edit by hand: change the data, then regenerate.");
lines.push("");
lines.push(`Total: **${LAWS.length} laws** across three surfaces. Every law has one decision, one owner, one deadline, one piece of evidence and one way back.`);
lines.push("");
for (const surface of SURFACES) {
  const laws = LAWS.filter((law) => law.surface === surface.id);
  lines.push(`## ${surface.title} (${laws.length})`);
  lines.push("");
  lines.push(surface.note);
  lines.push("");
  lines.push(...table(laws));
  lines.push("");
}

lines.push("## Journeys and intents");
lines.push("");
lines.push(row(["journey", "name", "intent in the customer's words", "promised outcome"]));
lines.push(row(["---", "---", "---", "---"]));
for (const [id, journey] of Object.entries(JOURNEYS)) {
  lines.push(row([id, journey.name, `"${journey.intent}"`, journey.promise]));
}
lines.push("");
lines.push("## Keywords the engine reads");
lines.push("");
lines.push("Deterministic on purpose: auditable, cheap, testable. Brittle on slang, which is why R7.1 exists.");
lines.push("");
lines.push(row(["intent", "keywords"]));
lines.push(row(["---", "---"]));
for (const [intent, words] of Object.entries(INTENT_KEYWORDS)) {
  lines.push(row([intent, words.join(", ")]));
}
lines.push("");
lines.push("## Review checklist");
lines.push("");
lines.push("- the law makes exactly one decision");
lines.push("- it names one owner, never a group");
lines.push("- it has a deadline: minutes for behaviour, milliseconds for a screen");
lines.push("- it points at evidence with a date");
lines.push("- it says how to undo itself");
lines.push("- a test proves it fires, and a test proves it stays quiet");
lines.push("");

console.log(lines.join("\n"));
