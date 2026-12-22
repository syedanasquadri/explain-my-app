import { scenes } from "../scenes/index.js";
import { readSnippet, TourError } from "./code.js";
import type {
  CodeReference,
  LineReference,
  ReadyStep,
  ReadyTour,
  Snippet,
  StepId,
  TourForm,
  Warning,
} from "./schema.js";
import { maskSecrets } from "./secrets.js";

/** Checks a tour against the real code and turns it into what the page shows. */
export async function prepareTour(tour: TourForm): Promise<ReadyTour> {
  const scene = scenes[tour.login];
  checkForm(tour);
  const copy = scene.describeSteps(tour);
  const warnings = scene.findRisks(tour);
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

  for (const id of scene.steps) {
    const { explanation, withoutThis, code } = findStep(tour, id);
    const snippets: Snippet[] = [];
    for (const reference of code) snippets.push(await read(id, reference));
    steps.push({
      id,
      title: "",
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

  const checkCode = steps.find(({ id }) => id === "check")?.code ?? [];
  const refusal = findRefusal(tour, checkCode);
  const color = await checkColor(tour);
  return { login: tour.login, app: tour.app, color, facts: tour.facts, refusal, steps };
}

/** Finds the line that refuses a login. A number alone isn't enough if the step shows two files. */
function findRefusal({ facts }: TourForm, code: Snippet[]): ReadyTour["refusal"] {
  const { file, line } = facts.rejection;
  const shown = [...new Set(code.map((snippet) => snippet.file))];
  const matches = file
    ? shown.filter((name) => name === file || name.endsWith(`/${file}`))
    : shown.slice(0, shown.length === 1 ? 1 : 0);
  const [found] = matches;
  if (!found || matches.length > 1) {
    throw new TourError(
      `Set facts.rejection.file to the file that refuses the login. The "check" step shows: ${shown.join(", ")}.`,
    );
  }
  const visible = code.some(
    (snippet) => snippet.file === found && snippet.lines.some(({ number }) => number === line),
  );
  if (!visible) {
    throw new TourError(
      `facts.rejection.line is ${line}, but the "check" step doesn't show it. Add the lines that refuse the login to that step's code. It can show 2 places.`,
    );
  }
  return { file: found, line };
}

/** The form has one shape for every kind of login, so check what this kind needs. */
function checkForm({ login, steps, facts, warnings }: TourForm) {
  const { steps: expected, needs } = scenes[login];
  const sent = steps.map(({ id }) => id);
  if (sent.length !== expected.length || expected.some((id) => !sent.includes(id))) {
    throw new TourError(
      `The "${login}" tour needs each of these steps once: ${expected.join(", ")}. It got: ${sent.join(", ") || "none"}.`,
    );
  }
  for (const fact of needs) {
    if (facts[fact] === undefined) throw new TourError(`The "${login}" tour needs facts.${fact}.`);
  }
  for (const { step, title } of warnings) {
    if (!expected.includes(step)) {
      throw new TourError(`The "${login}" tour has no step "${step}" for the warning "${title}".`);
    }
  }
}

export function findStep(tour: TourForm, id: StepId): TourForm["steps"][number] {
  const step = tour.steps.find((item) => item.id === id);
  if (!step) throw new TourError(`The step "${id}" is missing.`);
  return step;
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
async function checkColor({ color, folders }: TourForm): Promise<string | null> {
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
