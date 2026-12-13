import { createActor, createMachine } from "xstate";
import type { Intent } from "./intent.js";

/**
 * The lifecycle a customer walks through. Laws decide what happens; this machine
 * decides where the customer stands. Keep the two apart: a law that changes the
 * machine state is a bridge law, and it says so in its `space`.
 */
export type JourneyEventType =
  | "TRIAGE"
  | "QUOTE"
  | "PAY"
  | "ACTIVATE"
  | "BREAK"
  | "FIX"
  | "RESOLVE"
  | "REOPEN";

export interface JourneyEvent {
  readonly type: JourneyEventType;
}

export const journeyMachine = createMachine({
  id: "journey",
  initial: "intake",
  states: {
    intake: {
      on: {
        TRIAGE: { target: "qualified" },
        QUOTE: { target: "quoted" },
        RESOLVE: { target: "closed" },
      },
    },
    qualified: {
      on: {
        QUOTE: { target: "quoted" },
        PAY: { target: "paid" },
        RESOLVE: { target: "closed" },
      },
    },
    quoted: {
      on: {
        PAY: { target: "paid" },
        RESOLVE: { target: "closed" },
      },
    },
    paid: {
      on: {
        ACTIVATE: { target: "active" },
        RESOLVE: { target: "closed" },
      },
    },
    active: {
      on: {
        BREAK: { target: "supporting" },
        RESOLVE: { target: "closed" },
      },
    },
    supporting: {
      on: {
        FIX: { target: "active" },
        RESOLVE: { target: "closed" },
      },
    },
    closed: {
      on: { REOPEN: { target: "intake" } },
    },
  },
});

export type JourneyState =
  | "intake"
  | "qualified"
  | "quoted"
  | "paid"
  | "active"
  | "supporting"
  | "closed";

export const journeyForIntent = (intent: Intent): "J1" | "J2" | "J3" | "J4" | "J5" | "J6" | "J7" => {
  switch (intent) {
    case "price":
      return "J1";
    case "buy":
      return "J2";
    case "access":
      return "J3";
    case "breakage":
      return "J4";
    case "refund":
      return "J5";
    case "renewal":
      return "J6";
    default:
      return "J7";
  }
};

/** Walk a journey in order. Used by tests and by the replay script. */
export function walk(events: readonly JourneyEventType[]): JourneyState {
  const actor = createActor(journeyMachine);
  actor.start();
  for (const type of events) actor.send({ type });
  const snapshot = actor.getSnapshot();
  actor.stop();
  return snapshot.value as JourneyState;
}
