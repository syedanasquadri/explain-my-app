import type { ReadyStep, ReadyTour, Snippet, Warning } from "../tour/schema.js";
import { find, make } from "./dom.js";
import { tokenize } from "./highlight.js";
import type { Theme } from "./theme.js";

const LESSON =
  "https://syedanasquadri.github.io/Beyond-Vibe-Coding/docs/curriculum/system-design-and-architecture/project-structure-auth-and-adrs";

export interface PanelActions {
  goTo(step: number): void;
  tryFakeCard(): void;
  tryRealCard(): void;
}

export type PanelView =
  | { kind: "intro" }
  | { kind: "step"; step: ReadyStep; last: boolean }
  | { kind: "code"; step: ReadyStep }
  | { kind: "warning"; warning: Warning }
  | { kind: "fake" }
  | { kind: "fakeCode" };

interface Card {
  title: string;
  parts: (HTMLElement | false | undefined)[];
}

/** Draws the card in the middle of the screen. It shows one thing at a time. */
export function createPanel(tour: ReadyTour, theme: Theme, actions: PanelActions) {
  const panel = find("#panel");
  const title = find("#title");
  const content = find("#content");

  const draw = (view: PanelView): Card => {
    switch (view.kind) {
      case "intro":
        return drawIntro(tour, theme, actions);
      case "step":
        return drawStep(view.step, view.last, actions);
      case "code":
        return drawCodeView(view.step);
      case "warning":
        return drawWarning(view.warning);
      case "fake":
        return drawFakeCard(tour, actions);
      case "fakeCode":
        return drawRejection(tour);
    }
  };

  return (view: PanelView) => {
    const card = draw(view);
    const hadFocus = content.contains(document.activeElement);
    panel.dataset.kind = view.kind;
    title.textContent = card.title;
    content.replaceChildren(...card.parts.filter((part) => part instanceof HTMLElement));
    content.scrollTop = 0;
    // The button that was pressed is gone, so keyboard users continue from the title.
    if (hadFocus) title.focus();
  };
}

function drawIntro({ app, steps }: ReadyTour, theme: Theme, { goTo }: PanelActions): Card {
  const first = steps.findIndex(({ warnings }) => warnings.length) + 1;
  const warnings = steps.flatMap((step) => step.warnings);
  const [warning] = warnings;
  const found =
    warnings.length > 1
      ? `${warnings.length} problems found, starting at step ${first}`
      : `${warning?.foundBy === "ai" ? "Your AI found" : "There is"} a problem at step ${first}`;

  return {
    title: `What happens when you log in to ${app.name}?`,
    parts: [
      make(
        "p",
        {},
        `You press one button, and four things do a small job. Follow the ${theme.cardName} card to see how.`,
      ),
      warning &&
        make(
          "button",
          { type: "button", className: "found", onclick: () => goTo(first) },
          make("span", { className: "mark" }, "!"),
          found,
        ),
    ],
  };
}

function drawStep(step: ReadyStep, last: boolean, actions: PanelActions): Card {
  return {
    title: step.title,
    parts: [
      make("p", {}, step.explanation),
      step.word &&
        make("p", { className: "word" }, make("b", {}, `${step.word.term}: `), step.word.meaning),
      step.id === "check" && button("Try a fake card", actions.tryFakeCard),
      last &&
        make(
          "p",
          { className: "note" },
          "The cards, keys and codes in the scene are drawings, not real ones. ",
          make(
            "a",
            { href: LESSON, target: "_blank", rel: "noopener" },
            "Read the lesson on login",
          ),
        ),
    ],
  };
}

function drawCodeView({ title, code, withoutThis }: ReadyStep): Card {
  return {
    title,
    parts: [
      ...code.flatMap(drawCode),
      withoutThis ? make("p", {}, make("b", {}, "Without this step: "), withoutThis) : undefined,
    ],
  };
}

function drawWarning({ title, risk, fix, foundBy, code }: Warning): Card {
  return {
    title,
    parts: [
      make("p", {}, risk),
      ...(code ? drawCode(code) : []),
      make("p", {}, make("b", {}, "How to fix it: "), fix),
      foundBy === "ai" &&
        make(
          "p",
          { className: "note" },
          "Found by your AI, so check it before you change anything.",
        ),
    ],
  };
}

const REJECTED = "The fake card is stopped";

function drawFakeCard({ facts }: ReadyTour, actions: PanelActions): Card {
  return {
    title: REJECTED,
    parts: [
      make(
        "p",
        {},
        `It has your name on it, but Google never signed it. The server refuses it and sends back error ${facts.rejection.status}.`,
      ),
      button("Try the real card", actions.tryRealCard),
    ],
  };
}

/** The same code as the check, but with the line that refuses the card marked. */
function drawRejection({ facts, steps }: ReadyTour): Card {
  const code = (steps.find(({ id }) => id === "check")?.code ?? []).map((snippet) => ({
    ...snippet,
    lines: snippet.lines.map((item) => ({
      ...item,
      highlighted: item.number === facts.rejection.line,
    })),
  }));
  return { title: REJECTED, parts: code.flatMap(drawCode) };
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
