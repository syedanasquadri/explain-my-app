import { describeSteps } from "../scenes/google-sign-in.js";
import { readSnippet, TourError } from "./code.js";
import type { GoogleSignInTour, ReadyStep, ReadyTour, StepId } from "./schema.js";

const ORDER: StepId[] = ["tap", "card", "send", "check", "lookup", "keys", "keep"];

/** Checks a tour against the real code and turns it into what the page shows. */
export async function prepareTour(
  tour: GoogleSignInTour,
): Promise<{ ready: ReadyTour; warnings: string[] }> {
  const copy = describeSteps(tour);
  const warnings = new Set(findRisks(tour));
  const steps: ReadyStep[] = [];

  for (const id of ORDER) {
    const { explanation, withoutThis, code } = tour.steps[id];
    const snippets = [];
    for (const reference of code) {
      const { snippet, secretLines } = await readSnippet(reference, tour.folders);
      snippets.push(snippet);
      for (const line of secretLines) {
        warnings.add(
          `${snippet.file}:${line} seems to contain a real secret. It is hidden in the tour. Move it to an environment variable, and replace it if the code was ever shared.`,
        );
      }
    }
    steps.push({ id, ...copy[id], explanation, withoutThis, code: snippets });
  }

  const { line } = tour.facts.rejection;
  const checkCode = steps.find(({ id }) => id === "check")?.code ?? [];
  if (!checkCode.some(({ lines }) => lines.some(({ number }) => number === line))) {
    throw new TourError(`facts.rejection.line is ${line}, but the "check" step doesn't show it.`);
  }

  return { ready: { app: tour.app, facts: tour.facts, steps }, warnings: [...warnings] };
}

function findRisks({ app, facts }: GoogleSignInTour): string[] {
  const risks: string[] = [];
  if (!facts.checksAudience) {
    risks.push(
      `The server doesn't check that the ID token was made for ${app.name}. A token made for a different app could be used to sign in here. Pass the app's client ID as the audience when verifying.`,
    );
  }
  if (facts.refreshKey?.stored === "plain") {
    risks.push(
      "The database keeps the refresh key as it is. Anyone who can read the database could use it to sign in as that person. Save a hash of it instead.",
    );
  }
  return risks;
}
