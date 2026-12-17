import type { ReadyStep, ReadyTour, Snippet } from "../tour/schema.js";
import { find, make } from "./dom.js";
import { tokenize } from "./highlight.js";

const LESSON =
  "https://syedanasquadri.github.io/Beyond-Vibe-Coding/docs/curriculum/system-design-and-architecture/project-structure-auth-and-adrs";

export interface PanelActions {
  goTo(step: number): void;
  tryFakeCard(): void;
  tryRealCard(): void;
}

export type PanelView = { kind: "intro" } | { kind: "step"; step: number } | { kind: "fake" };

/** Draws the words and code beside the scene. */
export function createPanel(tour: ReadyTour, actions: PanelActions) {
  const content = find("#content");
  const draw = {
    intro: () => drawIntro(tour, actions),
    fake: () => drawFakeCard(tour, actions),
    step: (number: number) => drawStep(tour, number, actions),
  };

  return (view: PanelView) => {
    content.replaceChildren(...(view.kind === "step" ? draw.step(view.step) : draw[view.kind]()));
    content.scrollTop = 0;
  };
}

function drawIntro({ app, steps }: ReadyTour, { goTo }: PanelActions): HTMLElement[] {
  const device = app.device === "phone" ? "phone" : "browser";
  return [
    make("h1", {}, `What happens when you log in to ${app.name}?`),
    make(
      "p",
      {},
      `You press one button. Behind it, your ${device}, Google, a server and a database all do a small job.`,
    ),
    make("p", {}, "Follow the yellow card to see how they do it."),
    make(
      "ol",
      { className: "steps" },
      ...steps.map((step, index) =>
        make(
          "li",
          {},
          make(
            "button",
            { type: "button", onclick: () => goTo(index + 1) },
            make("span", {}, step.title),
            make("small", {}, step.place),
          ),
        ),
      ),
    ),
  ];
}

function drawStep(tour: ReadyTour, number: number, actions: PanelActions): HTMLElement[] {
  const step = tour.steps[number - 1] as ReadyStep;
  const place = step.place.charAt(0).toLowerCase() + step.place.slice(1);
  const parts: HTMLElement[] = [
    make("p", { className: "place" }, `Step ${number} of ${tour.steps.length}, ${place}`),
    make("h1", {}, step.title),
    make("p", {}, step.explanation),
  ];

  if (step.id === "check") {
    parts.push(button("Try a fake card", actions.tryFakeCard));
  }
  if (step.word) {
    parts.push(make("p", { className: "word" }, make("b", {}, step.word.term), step.word.meaning));
  }
  parts.push(...step.code.flatMap(drawCode));
  if (step.withoutThis) {
    parts.push(make("p", {}, make("b", {}, "Without this step: "), step.withoutThis));
  }
  if (number === tour.steps.length) {
    parts.push(
      make(
        "p",
        {},
        make("a", { href: LESSON, target: "_blank", rel: "noopener" }, "Read the lesson on login"),
      ),
      make(
        "p",
        { className: "note" },
        "The cards, keys and codes in the scene are drawings, not real ones.",
      ),
    );
  }
  return parts;
}

function drawFakeCard({ facts, steps }: ReadyTour, actions: PanelActions): HTMLElement[] {
  const { status, line } = facts.rejection;
  const code = (steps.find(({ id }) => id === "check")?.code ?? []).map((snippet) => ({
    ...snippet,
    lines: snippet.lines.map((item) => ({ ...item, highlighted: item.number === line })),
  }));

  return [
    make("p", { className: "place" }, "On the server"),
    make("h1", {}, "The fake card is stopped"),
    make(
      "p",
      {},
      `It has your name on it, but Google never signed it. The server refuses it and sends back error ${status}.`,
    ),
    ...code.flatMap(drawCode),
    button("Try the real card", actions.tryRealCard),
  ];
}

function button(label: string, onclick: () => void) {
  return make("button", { type: "button", className: "try", onclick }, label);
}

function drawCode({ file, lines }: Snippet): HTMLElement[] {
  const code = make(
    "code",
    {},
    ...lines.map((line) => {
      const row = make(
        "div",
        { className: line.highlighted ? "line highlighted" : "line" },
        make(
          "span",
          {},
          ...tokenize(line.text).map(({ kind, text }) =>
            kind === "plain" ? text : make("span", { className: kind }, text),
          ),
        ),
      );
      row.dataset.number = String(line.number);
      return row;
    }),
  );
  return [make("p", { className: "file" }, file), make("pre", {}, code)];
}
