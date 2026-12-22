import gsap from "gsap";
import type { ReadyTour } from "../tour/schema.js";
import { theme } from "./data.js";
import { find, make } from "./dom.js";
import { setIcon } from "./icons.js";
import { createPanel, type PanelView } from "./panel.js";
import type { Playback } from "./scene/story.js";

const SECONDS_PER_WORD = 0.3;

/** Connects the buttons, the card and the animation. Step 0 is the opening view. */
export function createPlayer(tour: ReadyTour, story: Playback) {
  const last = tour.steps.length;
  const checkStep = tour.steps.findIndex(({ id }) => id === "check") + 1;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const back = find<HTMLButtonElement>("#back");
  const play = find<HTMLButtonElement>("#play");
  const next = find<HTMLButtonElement>("#next");
  const code = find<HTMLButtonElement>("#code");
  const problem = find<HTMLButtonElement>("#problem");
  const progress = tour.steps.map((step, index) => {
    const label = `Step ${index + 1}: ${step.title}`;
    const button = make("button", { type: "button", title: step.title });
    button.setAttribute("aria-label", step.warnings.length ? `${label}, has a problem` : label);
    button.classList.toggle("warned", step.warnings.length > 0);
    button.onclick = () => choose(index + 1);
    return button;
  });
  find("#progress").append(...progress);

  let current = 0;
  let showingFake = false;
  let showingCode = false;
  /** Which of the step's warnings is on the card. 0 shows the explanation. */
  let warning = 0;
  let autoplay: gsap.core.Tween | undefined;
  let movement: gsap.core.Tween | undefined;

  const drawPanel = createPanel(tour, theme, { goTo: choose, tryFake, tryReal });
  const warnings = () => tour.steps[current - 1]?.warnings ?? [];
  const problemIsNext = () => warning < warnings().length;

  function currentView(): PanelView {
    const step = tour.steps[current - 1];
    if (!step) return { kind: "intro" };
    if (showingFake) return { kind: showingCode ? "fakeCode" : "fake" };
    if (showingCode) return { kind: "code", step };
    const shown = step.warnings[warning - 1];
    if (shown) return { kind: "warning", warning: shown };
    return { kind: "step", step, last: current === last };
  }

  function draw() {
    drawPanel(currentView());

    problem.hidden = !problemIsNext();
    setIcon(problem, "warning", warning > 0 ? "See the next problem" : "See the problem");
    code.hidden = current === 0;
    if (showingCode) setIcon(code, "close", "Hide the code");
    else if (warning > 0) setIcon(code, "close", "Close the problem");
    else setIcon(code, "code", "Show the code");

    back.disabled = current === 0;
    setIcon(back, "back", "Back");
    drawPlayButton();
    if (current === 0) setIcon(next, "next", "Start");
    else if (current === last) setIcon(next, "again", "Watch again");
    else setIcon(next, "next", "Next");

    progress.forEach((button, index) => {
      button.classList.toggle("reached", index < current);
      button.setAttribute("aria-current", index + 1 === current ? "step" : "false");
    });
  }

  function drawPlayButton() {
    if (autoplay) setIcon(play, "pause", "Pause the tour");
    else setIcon(play, "play", "Play the whole tour");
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
    showingCode = false;
    warning = 0;
    draw();

    if (reducedMotion) story.jumpTo(step);
    else movement = story.moveTo(step, { animate: step === previous + 1, from: previous });
  }

  /** A move the person asked for, which also stops autoplay. */
  function choose(step: number) {
    stopAutoplay();
    goTo(step);
  }

  function goForward() {
    goTo(current === last ? 0 : current + 1);
  }

  function showProblem() {
    if (showingFake) goTo(current);
    showingCode = false;
    warning += 1;
    draw();
  }

  function goBack() {
    stopAutoplay();
    if (showingCode) {
      showingCode = false;
      draw();
    } else if (showingFake) {
      goTo(current);
    } else if (warning > 0) {
      warning -= 1;
      draw();
    } else if (current > 0) {
      goTo(current - 1);
    }
  }

  function tryFake() {
    stopAutoplay();
    movement?.kill();
    showingFake = true;
    showingCode = false;
    draw();
    story.playFake({ instantly: reducedMotion });
  }

  function tryReal() {
    current = checkStep - 1;
    goTo(checkStep);
  }

  function stopAutoplay() {
    autoplay?.kill();
    autoplay = undefined;
    showTimeLeft();
    drawPlayButton();
  }

  /** Fills the step's bar until the tour moves on. A step with problems fills in parts. */
  function showTimeLeft(done?: number) {
    const parts = warnings().length + 1;
    progress.forEach((button, index) => {
      if (done === undefined || index + 1 !== current) button.style.removeProperty("--filled");
      else button.style.setProperty("--filled", `${((warning + done) / parts) * 100}%`);
    });
  }

  function queueNextStep() {
    if (current === last && !problemIsNext()) return stopAutoplay();
    const animation = movement?.isActive() ? movement.duration() - movement.time() : 0;
    const words = find("#panel").textContent?.split(/\s+/).length ?? 0;
    const reading = 2 + words * SECONDS_PER_WORD;
    autoplay = gsap.to(
      {},
      {
        duration: animation + reading,
        onUpdate: () => showTimeLeft(autoplay?.progress() ?? 0),
        onComplete: () => {
          // Playing shows every problem on the way. The next button skips them.
          if (problemIsNext()) showProblem();
          else goForward();
          queueNextStep();
        },
      },
    );
    showTimeLeft(0);
    drawPlayButton();
  }

  back.onclick = goBack;
  next.onclick = () => {
    stopAutoplay();
    goForward();
  };
  code.onclick = () => {
    stopAutoplay();
    if (warning > 0) warning = 0;
    else showingCode = !showingCode;
    draw();
  };
  problem.onclick = () => {
    stopAutoplay();
    showProblem();
    // The button may be gone now, so keyboard users continue from the title.
    if (problem.hidden) find("#title").focus();
  };
  play.onclick = () => {
    if (autoplay) return stopAutoplay();
    if (showingFake || (current === last && !problemIsNext())) goTo(0);
    // The opening view has nothing to wait for.
    if (current === 0) goForward();
    queueNextStep();
  };
  addEventListener("keydown", ({ key }) => {
    if (key === "ArrowLeft") goBack();
    if (key === "ArrowRight" && current < last) {
      stopAutoplay();
      goForward();
    }
  });

  draw();
}
