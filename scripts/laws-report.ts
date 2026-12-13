/**
 * Renders the lawbook as the markdown a reviewer reads.
 * Run: node scripts/laws-report.ts > LAWS.md
 */
import { LAWS } from "../src/law.ts";
import { INTENT_KEYWORDS } from "../src/intent.ts";

const JOURNEYS: Record<string, { name: string; intent: string; promise: string }> = {
  J0: {
    name: "Keep the number alive",
    intent: "internal: the line must not go dark",
    promise: "an operator knows before a customer does",
  },
  J1: {
    name: "Asks before buying",
    intent: "this might fit me, what does it cost",
    promise: "an answer within minutes and a recorded lead",
  },
  J2: {
    name: "Orders and pays",
    intent: "I want this one, how do I pay",
    promise: "an order with a reference number",
  },
  J3: {
    name: "Starts using it",
    intent: "I paid, why can I not get in",
    promise: "access and the next step",
  },
  J4: {
    name: "Hits a problem",
    intent: "it is broken, please fix it",
    promise: "an owner, a deadline, a ticket",
  },
  J5: {
    name: "Wants out",
    intent: "I want my money back",
    promise: "a human decision with a trail",
  },
  J6: {
    name: "Decides to stay or leave",
    intent: "when does this expire, is it still worth it",
    promise: "one honest offer before expiry",
  },
  J7: {
    name: "Unclear intent",
    intent: "not sure what I need yet",
    promise: "a person reads it first",
  },
};

const row = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;

const lines: string[] = [];
lines.push("# Laws");
lines.push("");
lines.push("Generated from `src/law.ts` by `node scripts/laws-report.ts`. Do not edit by hand: change the data, then regenerate.");
lines.push("");
lines.push("## The lawbook");
lines.push("");
lines.push(row(["id", "journey", "on", "decision", "owner", "sla", "runs in", "status"]));
lines.push(row(["---", "---", "---", "---", "---", "---", "---", "---"]));
for (const law of LAWS) {
  lines.push(
    row([
      law.id,
      law.journey,
      `\`${law.on}\``,
      law.decision,
      law.owner,
      `${law.slaMinutes}m`,
      `\`${law.space}\``,
      `\`${law.status}\``,
    ]),
  );
}
lines.push("");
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
lines.push("- it has a deadline in minutes");
lines.push("- it points at evidence with a date");
lines.push("- it says how to undo itself");
lines.push("- a test proves it fires, and a test proves it stays quiet");
lines.push("");

console.log(lines.join("\n"));
