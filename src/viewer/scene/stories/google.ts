import type { ReadyTour } from "../../../tour/schema.js";
import { carry, type Point, popIn, popOut, waitAt } from "../moves.js";
import { createGoogle } from "../props/google.js";
import { createIdCard } from "../props/papers.js";
import type { Stage } from "../stage.js";
import type { SceneState } from "../state.js";
import {
  addRoutes,
  type Cast,
  type Context,
  createCast,
  findUser,
  keepKeys,
  lookAt,
  makeKeys,
  place,
  pressButton,
  SCANNER,
  type StepContext,
  type Story,
  scan,
} from "./shared.js";

/** Google signs an ID card, the app sends it on, and the server checks it. */
export function googleStory(
  stage: Stage,
  tour: ReadyTour,
  state: SceneState,
): { cast: Cast; story: Story } {
  const { app, facts } = tour;
  const cast = createCast(stage, tour, state, {
    title: ({ rejected }, done) =>
      rejected ? "Card rejected" : done ? "Card accepted" : "Checking the card",
    checks: [
      { label: "Signed by Google", refusesFake: true },
      {
        label: facts.checksAudience ? `Made for ${app.name}` : "App not checked",
        skipped: !facts.checksAudience,
      },
      { label: "Still in date" },
    ],
  });
  const google = createGoogle();
  const card = createIdCard(app.name, { fake: false });
  const fakeCard = createIdCard(app.name, { fake: true });

  place(google.root, [-3.7, 0, -3.9], 0.2);
  stage.scene.add(google.root, card.root, fakeCard.root);
  addRoutes(stage, [
    [
      [-6, 3.2],
      [-6.6, 0.8],
      [-5.2, -1.2],
      [-3.8, -2.2],
    ],
  ]);
  stage.addLabel("ID token", card.root, 1.02, true);
  stage.addLabel("Fake ID token", fakeCard.root, 1.02, true);

  function stampCard(context: StepContext) {
    const { timeline, views, start } = context;
    waitAt(card.root, [-3.5, 2.42, -3], 0.22);
    card.seal.scale.setScalar(0.001);

    lookAt(context, views.google, start);
    popIn(timeline, card.root, start + 1.1);
    timeline
      .to(card.root.rotation, { x: -1.12, duration: 0.5 }, start + 1.7)
      .to(card.root.position, { y: 1.98, duration: 0.5 }, start + 1.7)
      .to(google.stamp.position, { y: 2.72, duration: 0.28, ease: "power4.in" }, start + 2.3)
      .to(card.seal.scale, { x: 1, y: 1, z: 1, duration: 0.02 }, start + 2.56)
      .to(google.root.scale, { y: 0.985, duration: 0.07, yoyo: true, repeat: 1 }, start + 2.56)
      .to(google.stamp.position, { y: 3.5, duration: 0.55, ease: "back.out(1.6)" }, start + 2.75)
      .to(card.root.position, { y: 2.75, z: -2, duration: 0.7 }, start + 3.05)
      .to(card.root.rotation, { x: -0.1, duration: 0.7 }, start + 3.05);
  }

  function sendCard(context: StepContext) {
    const { timeline, views, start } = context;
    const atDevice: Point = [-5.1, 3, 5];

    lookAt(context, views.journey, start, 1.2);
    carry(timeline, card.root, [[-3.5, 2.75, -2], [-5, 4.4, 1.4], atDevice], 1.25, start + 0.5);
    timeline.to(card.root.rotation, { y: 0.34, duration: 1.2 }, start + 0.5);

    carry(timeline, card.root, [atDevice, [-2, 4, 4.8], [1, 2.9, 3.4], SCANNER], 1.7, start + 2.05);
    timeline.to(card.root.rotation, { x: -0.12, y: 0, duration: 1.5 }, start + 2.1);
    lookAt(context, views.server, start + 2.5);
  }

  function checkCard(context: StepContext) {
    const { timeline, cast, views, state, start } = context;

    lookAt(context, views.server, start, 0.6);
    scan(timeline, cast.server, start + 0.2);
    for (const checked of [1, 2, 3]) {
      timeline.set(state, { checked }, start + 0.25 + checked * 0.6);
    }
    timeline.to(
      card.root.position,
      { y: 1.86, duration: 0.22, yoyo: true, repeat: 1 },
      start + 2.1,
    );
  }

  function lookUpUser(context: StepContext) {
    popOut(context.timeline, card.root, context.start + 0.1);
    findUser(context);
  }

  function playFake(context: Context) {
    const { timeline, cast, views, state } = context;
    const card = fakeCard.root;
    const from: Point = [-1.6, 2.8, 3.4];
    waitAt(card, from);
    card.rotation.x = -0.12;

    lookAt(context, views.server, 0, 0.5);
    popIn(timeline, card, 0.1);
    carry(timeline, card, [from, [0.8, 2.9, 2.8], SCANNER], 1, 0.35);
    scan(timeline, cast.server, 1.5);
    const pushed = { duration: 0.6, ease: "back.out(1.6)" };
    timeline
      .set(state, { rejected: true }, 2.35)
      .to(card.position, { x: 0.35, y: 1.75, z: 2.5, ...pushed }, 3.15)
      .to(card.rotation, { y: 0.25, z: 0.2, ...pushed }, 3.15);
  }

  return {
    cast,
    story: {
      steps: [pressButton, stampCard, sendCard, checkCard, lookUpUser, makeKeys, keepKeys],
      real: card.root,
      fake: fakeCard.root,
      playFake,
      paintings: [],
    },
  };
}
