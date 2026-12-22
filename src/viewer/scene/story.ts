import gsap from "gsap";
import type { LoginKind, ReadyTour } from "../../tour/schema.js";
import { repaintWhenFontsLoad } from "./kit.js";
import type { Stage } from "./stage.js";
import { createState, describeState } from "./state.js";
import { emailStory } from "./stories/email.js";
import { googleStory } from "./stories/google.js";
import { createViews } from "./stories/shared.js";

export type Playback = ReturnType<typeof createStory>;

const STORIES = { google: googleStory, email: emailStory } satisfies Record<LoginKind, unknown>;

/** Builds the scene and its two animations: the real login, and one that is refused. */
export function createStory(stage: Stage, tour: ReadyTour) {
  const state = createState();
  const { cast, story } = STORIES[tour.login](stage, tour, state);
  const views = createViews(tour, cast.device.middle);
  Object.assign(stage.view, views.everything);
  const beforeCheck = tour.steps.findIndex(({ id }) => id === "check");

  const main = gsap.timeline({
    paused: true,
    defaults: { ease: "power2.inOut" },
    onUpdate: stage.redraw,
  });
  const context = { timeline: main, cast, views, state, stage };
  main.addLabel(endOf(0), 0);
  story.steps.forEach((animate, index) => {
    animate({ ...context, start: main.duration() + 0.05 });
    main.addLabel(endOf(index + 1), main.duration() + 0.1);
  });
  // A timeline ends with its last animation, so hold it open until the last label.
  main.set({}, {}, endOf(story.steps.length));

  const fake = gsap.timeline({ paused: true, onUpdate: stage.redraw });
  story.playFake({ ...context, timeline: fake });

  const paintings = [cast.device.screen, cast.server.screen, ...story.paintings];
  let drawn = "";
  stage.onTick(() => {
    const now = describeState(state);
    if (now === drawn) return;
    drawn = now;
    for (const painting of paintings) painting.repaint();
    stage.redraw();
  });
  repaintWhenFontsLoad(stage.redraw);

  const jumpTo = (step: number) => {
    // false: run the updates, or objects on arcs would stay where they were.
    main.seek(endOf(step), false);
    stage.redraw();
  };

  return {
    jumpTo,
    moveTo(step: number, { animate, from }: { animate: boolean; from: number }) {
      if (!animate) return main.tweenTo(endOf(step), { duration: 1.1, ease: "power2.inOut" });
      jumpTo(from);
      return main.tweenTo(endOf(step));
    },
    playFake({ instantly }: { instantly: boolean }) {
      jumpTo(beforeCheck);
      main.pause();
      story.real.visible = false;
      if (instantly) fake.seek(fake.duration(), false);
      else fake.play(0);
      stage.redraw();
    },
    resetFake() {
      fake.pause(0, false);
      story.fake.visible = false;
      story.real.visible = true;
      state.rejected = false;
    },
    /** When a step ends, in seconds. */
    endsAt: (step: number) => main.labels[endOf(step)] ?? 0,
    /** Shows one moment of the animation, for recording. */
    seek(seconds: number) {
      main.seek(seconds, false);
      stage.redraw();
    },
  };
}

const endOf = (step: number) => `end-${step}`;
