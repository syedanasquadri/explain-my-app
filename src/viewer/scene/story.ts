import gsap from "gsap";
import * as THREE from "three";
import type { ReadyTour } from "../../tour/schema.js";
import { theme } from "../data.js";
import { repaintWhenFontsLoad } from "./kit.js";
import { carry, type Point, popIn, popOut, waitAt } from "./moves.js";
import { createDatabase } from "./props/database.js";
import { createDevice } from "./props/device.js";
import { createGoogle } from "./props/google.js";
import { createIdCard, createKey, createKeyCopy, createUserRow } from "./props/papers.js";
import { createRoute } from "./props/route.js";
import { createServerProp } from "./props/server.js";
import type { Stage, View } from "./stage.js";
import { createState, describeState, type SceneState } from "./state.js";

type Timeline = gsap.core.Timeline;
export type Story = ReturnType<typeof createStory>;

const CLOSED = 0.72;
const SCANNER: Point = [2.8, 1.66, 0.72];
const LIT = new THREE.Color(theme.card);
const lightUp = { r: LIT.r, g: LIT.g, b: LIT.b, duration: 0.3 };

/** Builds the scene and its two animations: the real sign-in, and the fake card. */
export function createStory(stage: Stage, tour: ReadyTour) {
  const state = createState();
  const props = createProps(stage, tour, state);
  const views = createViews(tour.app.device, props.device.middle);
  Object.assign(stage.view, views.everything);

  const main = gsap.timeline({
    paused: true,
    defaults: { ease: "power2.inOut" },
    onUpdate: stage.redraw,
  });
  const context = { timeline: main, props, views, state, stage };
  const steps = [tap, stampCard, sendCard, checkCard, lookUpUser, makeKeys, keepKeys];
  main.addLabel(endOf(0), 0);
  steps.forEach((animate, index) => {
    animate({ ...context, start: main.duration() + 0.05 });
    main.addLabel(endOf(index + 1), main.duration() + 0.1);
  });
  // A timeline ends with its last animation, so hold it open until the last label.
  main.set({}, {}, endOf(steps.length));

  const fake = createFakeStory(context);

  let drawn = "";
  stage.onTick(() => {
    const now = describeState(state);
    if (now === drawn) return;
    drawn = now;
    props.device.screen.repaint();
    props.server.screen.repaint();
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
      jumpTo(3);
      main.pause();
      props.card.root.visible = false;
      if (instantly) fake.seek(fake.duration(), false);
      else fake.play(0);
      stage.redraw();
    },
    resetFake() {
      fake.pause(0, false);
      props.fakeCard.root.visible = false;
      props.card.root.visible = true;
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

/* Scenery */

function createProps(stage: Stage, tour: ReadyTour, state: SceneState) {
  const { app, facts } = tour;
  const device = createDevice(app, state);
  const google = createGoogle();
  const server = createServerProp(tour, state);
  const database = createDatabase();
  const card = createIdCard(app.name, { fake: false });
  const fakeCard = createIdCard(app.name, { fake: true });
  const userRow = createUserRow(tour);
  const accessKey = createKey(0.8);
  const refresh = facts.refreshKey && {
    key: createKey(1.12),
    copy: createKeyCopy(facts.refreshKey.stored),
    lasts: facts.refreshKey.lasts,
  };

  place(device.root, [-6, 0, 3.8], 0.3);
  place(google.root, [-3.7, 0, -3.9], 0.2);
  place(server.root, [2.8, 0, -1.1]);
  place(database.root, [7.3, 0, -4.6], -0.16);

  // biome-ignore format: one route per line is easier to read
  stage.scene.add(
    createRoute([[-6, 3.2], [-6.6, 0.8], [-5.2, -1.2], [-3.8, -2.2]]),
    createRoute([[-5.2, 4.7], [-1.4, 5.2], [1.4, 3.8], [2.7, 1]]),
    createRoute([[4.4, 0.8], [6.6, 0.4], [7.4, -1.6], [7.3, -3.4]]),
    device.root, google.root, server.root, database.root,
    card.root, fakeCard.root, userRow, accessKey,
  );
  if (refresh) stage.scene.add(refresh.key, refresh.copy);

  stage.addLabel(app.device === "phone" ? "Your phone" : "Your browser", device.root, device.top);
  stage.addLabel(`${app.name}’s server`, server.root, 6.1);
  stage.addLabel("Database", database.root, 5.9);
  stage.addLabel("ID token", card.root, 1.02, true);
  stage.addLabel("Fake ID token", fakeCard.root, 1.02, true);
  stage.addLabel(`Key for ${facts.accessKey.lasts}`, accessKey, 0.72, true);
  if (refresh) stage.addLabel(`Key for ${refresh.lasts}`, refresh.key, 1.45, true);

  return { device, google, server, database, card, fakeCard, userRow, accessKey, refresh };
}

function place(object: THREE.Object3D, position: Point, turn = 0) {
  object.position.set(...position);
  object.rotation.y = turn;
  // Routes and labels need world positions before the first draw.
  object.updateMatrixWorld();
}

const createViews = (device: ReadyTour["app"]["device"], deviceMiddle: number) =>
  ({
    // The laptop is wider than the phone, so it needs more room on the left.
    everything:
      device === "phone"
        ? { x: 0.35, y: 1.6, z: -0.6, distance: 29.5, height: 0.74, side: 0.14 }
        : { x: -0.3, y: 1.4, z: -0.4, distance: 32, height: 0.74, side: 0.14 },
    device: { x: -5.8, y: deviceMiddle, z: 3.8, distance: 18.5, height: 0.3, side: 0.52 },
    google: { x: -3.7, y: 3.1, z: -3.3, distance: 19, height: 0.42, side: 0.5 },
    journey: { x: -1.6, y: 2.6, z: 0.8, distance: 26, height: 0.6, side: 0.14 },
    server: { x: 2.8, y: 3.1, z: 0, distance: 19, height: 0.4, side: 0.14 },
    database: { x: 7.1, y: 3, z: -4, distance: 18.5, height: 0.42, side: 0.14 },
    serverAndDatabase: { x: 5, y: 2.7, z: -2.2, distance: 24.5, height: 0.5, side: 0.14 },
  }) satisfies Record<string, View>;

/* The seven steps. Each adds its part to the timeline, from `start` on. */

interface Context {
  timeline: Timeline;
  props: ReturnType<typeof createProps>;
  views: ReturnType<typeof createViews>;
  state: SceneState;
  stage: Stage;
}
type StepContext = Context & { start: number };

function lookAt({ timeline, stage }: Context, view: View, start: number, duration = 1.5) {
  timeline.to(stage.view, { ...view, duration, ease: "power3.inOut" }, start);
}

function tap(context: StepContext) {
  const { timeline, props, views, state, start } = context;
  const { ring, body } = props.device;

  lookAt(context, views.device, start);
  timeline
    .fromTo(ring.scale, { x: 0.4, y: 0.4 }, { x: 1, y: 1, duration: 0.35 }, start + 1.25)
    .to(ring.material, { opacity: 1, duration: 0.2 }, start + 1.25)
    .to(body.position, { z: "-=0.08", duration: 0.12, yoyo: true, repeat: 1 }, start + 1.5)
    .set(state, { pressed: true }, start + 1.6)
    .to(ring.scale, { x: 2.6, y: 2.6, duration: 0.7, ease: "power2.out" }, start + 1.62)
    .to(ring.material, { opacity: 0, duration: 0.6 }, start + 1.7)
    .set(state, { screen: "waiting" }, start + 1.9);
}

function stampCard(context: StepContext) {
  const { timeline, props, views, start } = context;
  const { card, google } = props;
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
  const { timeline, props, views, start } = context;
  const card = props.card.root;
  const atDevice: Point = [-5.1, 3, 5];

  lookAt(context, views.journey, start, 1.2);
  carry(timeline, card, [[-3.5, 2.75, -2], [-5, 4.4, 1.4], atDevice], 1.25, start + 0.5);
  timeline.to(card.rotation, { y: 0.34, duration: 1.2 }, start + 0.5);

  carry(timeline, card, [atDevice, [-2, 4, 4.8], [1, 2.9, 3.4], SCANNER], 1.7, start + 2.05);
  timeline.to(card.rotation, { x: -0.12, y: 0, duration: 1.5 }, start + 2.1);
  lookAt(context, views.server, start + 2.5);
}

function scan(timeline: Timeline, { beam }: Context["props"]["server"], start: number) {
  timeline
    .to(beam.material, { opacity: 1, duration: 0.15 }, start)
    .fromTo(
      beam.position,
      { y: 2.35 },
      { y: 1.15, duration: 0.75, yoyo: true, repeat: 1, ease: "sine.inOut" },
      start,
    )
    .to(beam.material, { opacity: 0, duration: 0.15 }, start + 1.5);
}

function checkCard(context: StepContext) {
  const { timeline, props, views, state, start } = context;

  lookAt(context, views.server, start, 0.6);
  scan(timeline, props.server, start + 0.2);
  for (const checked of [1, 2, 3]) {
    timeline.set(state, { checked }, start + 0.25 + checked * 0.6);
  }
  timeline.to(
    props.card.root.position,
    { y: 1.86, duration: 0.22, yoyo: true, repeat: 1 },
    start + 2.1,
  );
}

function lookUpUser(context: StepContext) {
  const { timeline, props, views, start } = context;
  const { database, userRow } = props;
  const { drawers, userDrawer } = database;

  lookAt(context, views.database, start + 0.1);
  popOut(timeline, props.card.root, start + 0.1);

  // Try a few drawers before finding the right one.
  [0, 3, 6, 1, 4].forEach((number, index) => {
    const drawer = drawers[number];
    if (!drawer) return;
    const moment = start + 1.35 + index * 0.17;
    timeline.to(drawer.body.position, { z: 0.86, duration: 0.14 }, moment);
    if (drawer !== userDrawer) {
      timeline.to(drawer.body.position, { z: CLOSED, duration: 0.2 }, moment + 0.15);
    }
  });
  timeline
    .to(userDrawer.front.color, lightUp, start + 2.15)
    .to(userDrawer.body.position, { z: 1.75, duration: 0.6, ease: "back.out(1.3)" }, start + 2.25);

  const { x, y, z } = database.root.localToWorld(new THREE.Vector3(-0.83, 2.3, 1.5));
  waitAt(userRow, [x, y, z], -0.16);
  timeline
    .set(userRow, { visible: true }, start + 2.5)
    .fromTo(
      userRow.scale,
      { x: 0.6, y: 0.6, z: 0.6 },
      { x: 1.18, y: 1.18, z: 1.18, duration: 0.6, ease: "back.out(1.5)" },
      start + 2.5,
    )
    .to(
      userRow.position,
      { y: y + 1.15, z: z + 0.35, duration: 0.6, ease: "power3.out" },
      start + 2.5,
    );
}

const KEY_PLACES: { slot: Point; shown: Point }[] = [
  { slot: [3.35, 1.75, -0.2], shown: [2.05, 2.15, 1.75] },
  { slot: [4.3, 1.75, -0.2], shown: [3.95, 2.15, 1.75] },
];

const keysOf = ({ accessKey, refresh }: Context["props"]) =>
  refresh ? [accessKey, refresh.key] : [accessKey];

function makeKeys(context: StepContext) {
  const { timeline, props, views, start } = context;

  lookAt(context, views.server, start, 1.4);
  keysOf(props).forEach((key, index) => {
    const { slot, shown } = KEY_PLACES[index] as (typeof KEY_PLACES)[number];
    const [x, y, z] = shown;
    const moment = start + 1.2 + index * 0.65;
    waitAt(key, slot);
    popIn(timeline, key, moment);
    timeline
      .to(key.position, { x, y, z, duration: 0.8, ease: "power3.out" }, moment)
      .to(key.rotation, { y: Math.PI * 2, duration: 0.9, ease: "power2.out" }, moment);
  });
  if (props.refresh) fileKeyCopy(context, props.refresh.copy);
}

/** The database keeps a copy of the second key. */
function fileKeyCopy(context: StepContext, copy: THREE.Object3D) {
  const { timeline, props, views, start } = context;
  const { root, sessionDrawer } = props.database;
  const { x, y, z } = root.localToWorld(new THREE.Vector3(0.83, 1.1, 1.6));
  const from: Point = [4, 2.1, 1.7];
  waitAt(copy, from);

  lookAt(context, views.serverAndDatabase, start + 2.7, 1.3);
  popIn(timeline, copy, start + 2.8);
  timeline
    .to(sessionDrawer.body.position, { z: 1.6, duration: 0.45 }, start + 3.3)
    .to(sessionDrawer.front.color, lightUp, start + 3.3);
  carry(timeline, copy, [from, [6, 3.6, 0.8], [x, y + 1.2, z]], 1.2, start + 3.35);
  timeline.to(copy.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 0.5 }, start + 4.3);
}

function keepKeys(context: StepContext) {
  const { timeline, props, views, state, start } = context;
  const { device, database, userRow, refresh } = props;
  const keys = keysOf(props);
  const middle = device.middle;

  lookAt(context, views.journey, start, 1.1);
  popOut(timeline, userRow, start + 0.1);
  if (refresh) popOut(timeline, refresh.copy, start + 0.1);
  timeline.to(
    [database.userDrawer.body.position, database.sessionDrawer.body.position],
    { z: CLOSED, duration: 0.4 },
    start + 0.2,
  );

  const landings: Point[] = [
    [-5.9, middle + 0.75, 5.1],
    [-5.2, middle - 0.35, 5.2],
  ];
  keys.forEach((key, index) => {
    const from = KEY_PLACES[index]?.shown as Point;
    const lift = 4 + index * 0.4;
    const path: Point[] = [from, [0, lift, 4], [-2.8, 4.3, 5.6], landings[index] as Point];
    carry(timeline, key, path, 1.9, start + 0.5 + index * 0.2);
  });
  lookAt(context, views.device, start + 1.4, 1.4);

  const into = { duration: 0.5, ease: "power2.in", stagger: 0.1 };
  timeline
    .to(
      keys.map(({ scale }) => scale),
      { x: 0.01, y: 0.01, z: 0.01, ...into },
      start + 2.75,
    )
    .to(
      keys.map(({ position }) => position),
      { x: -5.8, y: middle - 0.25, z: 4.2, ...into },
      start + 2.75,
    )
    .set(state, { screen: "home" }, start + 3.2)
    .to(
      device.body.scale,
      { x: 1.04, y: 1.04, duration: 0.16, yoyo: true, repeat: 1 },
      start + 3.25,
    )
    .set(keys, { visible: false }, start + 3.4);
}

/* The fake card: scanned, rejected and pushed back out. */

function createFakeStory(context: Context): Timeline {
  const { props, views, state, stage } = context;
  const card = props.fakeCard.root;
  const from: Point = [-1.6, 2.8, 3.4];
  waitAt(card, from);
  card.rotation.x = -0.12;

  const timeline = gsap.timeline({ paused: true, onUpdate: stage.redraw });
  lookAt({ ...context, timeline }, views.server, 0, 0.5);
  popIn(timeline, card, 0.1);
  carry(timeline, card, [from, [0.8, 2.9, 2.8], SCANNER], 1, 0.35);
  scan(timeline, props.server, 1.5);
  const pushed = { duration: 0.6, ease: "back.out(1.6)" };
  timeline
    .set(state, { rejected: true }, 2.35)
    .to(card.position, { x: 0.35, y: 1.75, z: 2.5, ...pushed }, 3.15)
    .to(card.rotation, { y: 0.25, z: 0.2, ...pushed }, 3.15);
  return timeline;
}
