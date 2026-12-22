import type { ReadyStep, ReadyTour, Snippet, Warning } from "../tour/schema.js";
import { find, make } from "./dom.js";
import { tokenize } from "./highlight.js";
import type { Theme } from "./theme.js";
import { WORDS } from "./words.js";

const LESSON =
  "https://syedanasquadri.github.io/Beyond-Vibe-Coding/docs/curriculum/system-design-and-architecture/project-structure-auth-and-adrs";

export interface PanelActions {
  goTo(step: number): void;
  tryFake(): void;
  tryReal(): void;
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
        return drawStep(tour, view.step, view.last, actions);
      case "code":
        return drawCodeView(view.step);
      case "warning":
        return drawWarning(view.warning);
      case "fake":
        return drawFake(tour, actions);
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

function drawIntro(tour: ReadyTour, theme: Theme, { goTo }: PanelActions): Card {
  const { app, login, steps } = tour;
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
      make("p", {}, WORDS[login].intro(tour, theme.cardName)),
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

function drawStep(
  { login }: ReadyTour,
  step: ReadyStep,
  last: boolean,
  actions: PanelActions,
): Card {
  const { fake, madeUp } = WORDS[login];
  return {
    title: step.title,
    parts: [
      make("p", {}, step.explanation),
      step.word &&
        make("p", { className: "word" }, make("b", {}, `${step.word.term}: `), step.word.meaning),
      step.id === "check" && button(fake.try, actions.tryFake),
      last &&
        make(
          "p",
          { className: "note" },
          `${madeUp} `,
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

function drawFake(tour: ReadyTour, actions: PanelActions): Card {
  const { fake } = WORDS[tour.login];
  return {
    title: fake.title,
    parts: [make("p", {}, fake.text(tour)), button(fake.undo, actions.tryReal)],
  };
}

/** The same code as the check, but with the line that refuses the fake one marked. */
function drawRejection({ login, refusal, steps }: ReadyTour): Card {
  const code = (steps.find(({ id }) => id === "check")?.code ?? []).map((snippet) => ({
    ...snippet,
    lines: snippet.lines.map((item) => ({
      ...item,
      highlighted: snippet.file === refusal.file && item.number === refusal.line,
    })),
  }));
  return { title: WORDS[login].fake.title, parts: code.flatMap(drawCode) };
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
