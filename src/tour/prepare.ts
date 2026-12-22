import { describeSteps } from "../scenes/google-sign-in.js";
import { readSnippet, TourError } from "./code.js";
import type {
  CodeReference,
  GoogleSignInTour,
  LineReference,
  ReadyStep,
  ReadyTour,
  Snippet,
  StepId,
  Warning,
} from "./schema.js";
import { maskSecrets } from "./secrets.js";

const ORDER: StepId[] = ["tap", "card", "send", "check", "lookup", "keys", "keep"];

/** Checks a tour against the real code and turns it into what the page shows. */
export async function prepareTour(tour: GoogleSignInTour): Promise<ReadyTour> {
  const copy = describeSteps(tour);
  const warnings = findRisks(tour);
  const steps: ReadyStep[] = [];

  const secrets = new Set<string>();
  /** Reads code for a step, and adds one warning for each secret on the way. */
  async function read(step: StepId, reference: CodeReference) {
    const { snippet, secretLines } = await readSnippet(reference, tour.folders);
    for (const number of secretLines) {
      const place = `${snippet.file}:${number}`;
      if (secrets.has(place)) continue;
      secrets.add(place);
      warnings.push(warnAboutSecret(step, snippet, number));
    }
    return snippet;
  }

  for (const id of ORDER) {
    const { explanation, withoutThis, code } = tour.steps[id];
    const snippets: Snippet[] = [];
    for (const reference of code) snippets.push(await read(id, reference));
    steps.push({
      id,
      ...copy[id],
      explanation: hide(explanation),
      withoutThis: withoutThis && hide(withoutThis),
      code: snippets,
      warnings: [],
    });
  }
  for (const { step, title, risk, fix, ...reference } of tour.warnings) {
    warnings.push({
      step,
      title: hide(title),
      risk: hide(risk),
      fix: hide(fix),
      foundBy: "ai",
      code: await read(step, oneLine(reference)),
    });
  }
  for (const step of steps) step.warnings = warnings.filter((warning) => warning.step === step.id);

  const { line } = tour.facts.rejection;
  const checkCode = steps.find(({ id }) => id === "check")?.code ?? [];
  if (!checkCode.some(({ lines }) => lines.some(({ number }) => number === line))) {
    throw new TourError(`facts.rejection.line is ${line}, but the "check" step doesn't show it.`);
  }

  const color = await checkColor(tour);
  return { app: tour.app, color, facts: tour.facts, steps };
}

/** The AI is told never to repeat a secret, but this makes sure. */
const hide = (text: string) => maskSecrets(text).text;

const oneLine = ({ line, ...place }: LineReference): CodeReference => ({
  ...place,
  start: line,
  end: line,
  highlight: [line],
});

/** The colour can be written in many ways, but if the line only has hex codes, one must match. */
async function checkColor({ color, folders }: GoogleSignInTour): Promise<string | null> {
  if (!color) return null;
  const { file, line } = color;
  const { snippet } = await readSnippet(oneLine({ folder: color.folder, file, line }), folders);
  const text = snippet.lines[0]?.text ?? "";
  const hex = color.hex.toLowerCase();
  const found = [...text.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/gi)].flatMap(
    ([, digits = ""]) => longHexes(digits.toLowerCase()),
  );
  const otherFormat = /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.test(text);
  if (found.length && !otherFormat && !found.includes(hex)) {
    throw new TourError(`color.hex is ${hex}, but ${file}:${line} has ${found[0]}.`);
  }
  return hex;
}

/** Turns "abc" into "#aabbcc". With 8 digits, transparency is last on the web and first on Android. */
function longHexes(digits: string): string[] {
  if (digits.length < 6) return [`#${digits.slice(0, 3).replace(/./g, "$&$&")}`];
  if (digits.length === 6) return [`#${digits}`];
  return [`#${digits.slice(0, 6)}`, `#${digits.slice(2)}`];
}

function warnAboutSecret(step: StepId, { file, lines }: Snippet, number: number): Warning {
  return {
    step,
    title: "A secret is written in the code",
    risk: `${file}:${number} seems to contain a real secret. It is hidden in the tour, but anyone who can read the code can use it.`,
    fix: "Move it to an environment variable, and replace it if the code was ever shared.",
    foundBy: "tool",
    code: { file, lines: lines.filter((line) => line.number === number) },
  };
}

function findRisks({ app, facts }: GoogleSignInTour): Warning[] {
  const risks: Warning[] = [];
  if (!facts.checksAudience) {
    risks.push({
      step: "check",
      title: "A card made for another app would work here",
      risk: `The server doesn't check that the ID token was made for ${app.name}. A token made for a different app could be used to sign in here.`,
      fix: "Pass the app's client ID as the audience when verifying.",
      foundBy: "tool",
    });
  }
  if (facts.refreshKey?.stored === "plain") {
    risks.push({
      step: "keys",
      title: "The database keeps a key anyone could use",
      risk: "The refresh key is saved as it is. Anyone who can read the database could use it to sign in as that person.",
      fix: "Save a hash of it instead.",
      foundBy: "tool",
    });
  }
  return risks;
}
