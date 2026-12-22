import type { TourForm, Warning } from "../tour/schema.js";
import type { StepCopy } from "./scene.js";

/** The words for steps that every login has. */

export const SEND_WORD = {
  term: "API request",
  meaning: "A message from the app asking the server to do something.",
};

export const LOOKUP_WORD = {
  term: "Database query",
  meaning: "A question the server asks the database, such as “do we know this person?”",
};

export function describeKeys({ app, facts }: TourForm): { keys: StepCopy; keep: StepCopy } {
  const two = facts.refreshKey !== null;
  return {
    keys: {
      title: two ? "The server makes you two keys" : "The server makes you a key",
      word:
        facts.refreshKey?.stored === "scrambled"
          ? {
              term: "Hash",
              meaning: "A scrambled copy that can be compared, but not turned back into the key.",
            }
          : {
              term: "Session",
              meaning: "The time you stay signed in, without proving who you are again.",
            },
    },
    keep: { title: `Your ${app.device} keeps the ${two ? "keys" : "key"}` },
  };
}

export function findKeyRisks({ facts }: TourForm): Warning[] {
  if (facts.refreshKey?.stored !== "plain") return [];
  return [
    {
      step: "keys",
      title: "The database keeps a key anyone could use",
      risk: "The refresh key is saved as it is. Anyone who can read the database could use it to sign in as that person.",
      fix: "Save a hash of it instead.",
      foundBy: "tool",
    },
  ];
}
