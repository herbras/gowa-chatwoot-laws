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
  "console.ui",
  "copy",
  "agentbot",
]);

const SURFACES = new Set(["backend", "frontend", "ux"]);

const RENDER_ACTIONS = new Set([
  "render_badge",
  "render_banner",
  "render_empty_state",
  "render_skeleton",
  "disable_control",
  "enable_control",
  "focus_control",
  "show_toast",
  "confirm_dialog",
  "announce",
  "copy_rule",
  "log_event",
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

  it("names one surface per law, and covers all three", () => {
    for (const law of LAWS) {
      expect(SURFACES.has(law.surface), `${law.id} surface`).toBe(true);
    }
    for (const surface of SURFACES) {
      const count = LAWS.filter((law) => law.surface === surface).length;
      expect(count, `${surface} laws`).toBeGreaterThanOrEqual(5);
    }
  });

  it("gives every frontend law a render budget in milliseconds", () => {
    for (const law of LAWS.filter((item) => item.surface === "frontend")) {
      expect(law.budgetMs, `${law.id} budget`).toBeGreaterThan(0);
      expect(law.budgetMs, `${law.id} budget must be a screen budget`).toBeLessThanOrEqual(2000);
    }
  });

  it("keeps backend laws out of the screen", () => {
    for (const law of LAWS.filter((item) => item.surface === "backend")) {
      const rendering = law.then.filter((action) => RENDER_ACTIONS.has(action.kind));
      expect(rendering, `${law.id} renders nothing`).toHaveLength(0);
    }
  });

  it("leaves no journey without a law on every surface", () => {
    const journeys = ["J0", "J1", "J2", "J3", "J4", "J5", "J6", "J7", "J8", "J9"];
    for (const journey of journeys) {
      for (const surface of SURFACES) {
        const count = LAWS.filter((law) => law.journey === journey && law.surface === surface).length;
        expect(count, `${journey} needs a ${surface} law`).toBeGreaterThanOrEqual(1);
      }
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
