import gsap from "gsap";
import type { ReadyTour } from "../tour/schema.js";
import { find, make } from "./dom.js";
import { createPanel, type PanelView } from "./panel.js";
import type { Story } from "./scene/story.js";

const SECONDS_PER_WORD = 0.3;
const CHECK_STEP = 4;

/** Connects the buttons, the panel and the animation. Step 0 is the opening view. */
export function createPlayer(tour: ReadyTour, story: Story) {
  const last = tour.steps.length;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const back = find<HTMLButtonElement>("#back");
  const play = find<HTMLButtonElement>("#play");
  const next = find<HTMLButtonElement>("#next");
  const progress = tour.steps.map((step, index) => {
    const button = make("button", { type: "button", title: step.title });
    button.setAttribute("aria-label", `Step ${index + 1}: ${step.title}`);
    button.onclick = () => choose(index + 1);
    return button;
  });
  find("#progress").append(...progress);

  let current = 0;
  let showingFake = false;
  let autoplay: gsap.core.Tween | undefined;
  let movement: gsap.core.Tween | undefined;

  const drawPanel = createPanel(tour, { goTo: choose, tryFakeCard, tryRealCard });

  function draw() {
    const view: PanelView = showingFake
      ? { kind: "fake" }
      : current === 0
        ? { kind: "intro" }
        : { kind: "step", step: current };
    drawPanel(view);
    scrollTo(0, 0);

    back.disabled = current === 0;
    next.textContent = current === 0 ? "Start" : current === last ? "Watch again" : "Next";
    drawPlayButton();
    progress.forEach((button, index) => {
      button.classList.toggle("reached", index < current);
      button.setAttribute("aria-current", index + 1 === current ? "step" : "false");
    });
  }

  function drawPlayButton() {
    play.textContent = autoplay ? "Pause" : "Play";
    play.setAttribute("aria-label", autoplay ? "Pause the tour" : "Play the whole tour");
  }

  /** Moves to a step. The next step plays its animation; any other is a quick jump. */
  function goTo(step: number) {
    const previous = showingFake ? Math.min(current, step) : current;
    if (showingFake) {
      story.resetFake();
      showingFake = false;
      story.jumpTo(previous);
    }
    movement?.kill();
    current = step;
    draw();

    if (reducedMotion) story.jumpTo(step);
    else movement = story.moveTo(step, { animate: step === previous + 1, from: previous });
  }

  /** A move the person asked for, which also stops autoplay. */
  function choose(step: number) {
    stopAutoplay();
    goTo(step);
  }

  function tryFakeCard() {
    stopAutoplay();
    movement?.kill();
    showingFake = true;
    draw();
    story.playFake({ instantly: reducedMotion });
  }

  function tryRealCard() {
    current = CHECK_STEP - 1;
    goTo(CHECK_STEP);
  }

  function stopAutoplay() {
    autoplay?.kill();
    autoplay = undefined;
    drawPlayButton();
  }

  function queueNextStep() {
    if (current === last) return stopAutoplay();
    const step = tour.steps[current - 1];
    const words = step
      ? [step.explanation, step.word?.meaning, step.withoutThis].join(" ").split(/\s+/).length
      : 0;
    const animation = movement?.isActive() ? movement.duration() : 0;
    const reading = step ? 2 + words * SECONDS_PER_WORD : 0;
    autoplay = gsap.delayedCall(animation + reading, () => {
      goTo(current + 1);
      queueNextStep();
    });
    drawPlayButton();
  }

  back.onclick = () => choose(current - 1);
  next.onclick = () => choose(current === last ? 0 : current + 1);
  play.onclick = () => {
    if (autoplay) return stopAutoplay();
    if (showingFake || current === last) goTo(0);
    queueNextStep();
  };
  addEventListener("keydown", ({ key }) => {
    if (key === "ArrowRight" && current < last) choose(current + 1);
    if (key === "ArrowLeft" && current > 0) choose(current - 1);
  });

  draw();
}
