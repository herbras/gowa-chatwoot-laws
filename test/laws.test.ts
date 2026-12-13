import { describe, expect, it } from "vitest";
import { LAWS, lawsFor } from "../src/law.js";

const STATUSES = new Set(["native", "bridge", "enterprise", "unverified"]);
const SPACES = new Set([
  "chatwoot.automation",
  "chatwoot.inbox-setting",
  "chatwoot.webhook",
  "gowa.webhook",
  "worker",
  "erp",
]);

describe("lawbook", () => {
  it("keeps ids unique", () => {
    const ids = LAWS.map((law) => law.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every law a decision, a revert path and evidence", () => {
    for (const law of LAWS) {
      expect(law.decision.length, `${law.id} decision`).toBeGreaterThan(10);
      expect(law.revert.length, `${law.id} revert`).toBeGreaterThan(10);
      expect(law.evidence.length, `${law.id} evidence`).toBeGreaterThan(10);
      expect(law.decision.endsWith("."), `${law.id} decision must read as a sentence`).toBe(true);
    }
  });

  it("uses only known statuses and spaces", () => {
    for (const law of LAWS) {
      expect(STATUSES.has(law.status), `${law.id} status`).toBe(true);
      expect(SPACES.has(law.space), `${law.id} space`).toBe(true);
      expect(law.slaMinutes).toBeGreaterThanOrEqual(0);
    }
  });

  it("gives every law at least one action", () => {
    for (const law of LAWS) {
      expect(law.then.length, `${law.id} actions`).toBeGreaterThan(0);
    }
  });

  it("covers every journey at least once", () => {
    const journeys = new Set(LAWS.map((law) => law.journey));
    for (const journey of ["J0", "J1", "J2", "J3", "J4", "J5", "J6", "J7"]) {
      expect(journeys.has(journey as never), journey).toBe(true);
    }
  });

  it("says out loud how much still needs a bridge", () => {
    const bridge = LAWS.filter((law) => law.status === "bridge").length;
    expect(bridge).toBeGreaterThan(0);
    expect(bridge).toBeLessThan(LAWS.length);
    expect(lawsFor("message.created").length).toBeGreaterThan(3);
  });
});
