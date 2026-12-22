import * as THREE from "three";
import type { ReadyTour } from "../../../tour/schema.js";
import { theme } from "../../data.js";
import type { Painting } from "../kit.js";
import { carry, type Point, popIn, popOut, waitAt } from "../moves.js";
import { createDatabase } from "../props/database.js";
import { createDevice } from "../props/device.js";
import { createKey, createKeyCopy, createUserRow } from "../props/papers.js";
import { createRoute, type FloorPoint } from "../props/route.js";
import { createServerProp, type ServerCheck } from "../props/server.js";
import type { Stage, View } from "../stage.js";
import type { SceneState } from "../state.js";

export type Timeline = gsap.core.Timeline;

/** The objects that every login has. */
export type Cast = ReturnType<typeof createCast>;

export interface Context {
  timeline: Timeline;
  cast: Cast;
  views: ReturnType<typeof createViews>;
  state: SceneState;
  stage: Stage;
}
export type StepContext = Context & { start: number };

/** What each kind of login adds: its own objects, its steps, and what a refused try looks like. */
export interface Story {
  /** One for each step of the tour, in the same order. Each adds to the timeline from `start`. */
  steps: ((context: StepContext) => void)[];
  /** The object people follow, which makes way for the fake one. */
  real: THREE.Object3D;
  fake: THREE.Object3D;
  playFake(context: Context): void;
  /** Pictures that change with the state. */
  paintings: Painting[];
}

export const SCANNER: Point = [2.8, 1.66, 0.72];
const CLOSED = 0.72;
const LIT = new THREE.Color(theme.card);
const lightUp = { r: LIT.r, g: LIT.g, b: LIT.b, duration: 0.3 };

/* Scenery */

export function createCast(
  stage: Stage,
  tour: ReadyTour,
  state: SceneState,
  words: { title: (state: SceneState, done: boolean) => string; checks: ServerCheck[] },
) {
  const { app, facts } = tour;
  const device = createDevice(tour, state);
  const server = createServerProp(state, words);
  const database = createDatabase();
  const userRow = createUserRow(tour);
  const accessKey = createKey(0.8);
  const refresh = facts.refreshKey && {
    key: createKey(1.12),
    copy: createKeyCopy(facts.refreshKey.stored),
    lasts: facts.refreshKey.lasts,
  };

  place(device.root, [-6, 0, 3.8], 0.3);
  place(server.root, [2.8, 0, -1.1]);
  place(database.root, [7.3, 0, -4.6], -0.16);

  stage.scene.add(device.root, server.root, database.root, userRow, accessKey);
  if (refresh) stage.scene.add(refresh.key, refresh.copy);
  addRoutes(stage, [
    [
      [-5.2, 4.7],
      [-1.4, 5.2],
      [1.4, 3.8],
      [2.7, 1],
    ],
    [
      [4.4, 0.8],
      [6.6, 0.4],
      [7.4, -1.6],
      [7.3, -3.4],
    ],
  ]);

  stage.addLabel(app.device === "phone" ? "Your phone" : "Your browser", device.root, device.top);
  stage.addLabel(`${app.name}’s server`, server.root, 6.1);
  stage.addLabel("Database", database.root, 5.9);
  stage.addLabel(`Key for ${facts.accessKey.lasts}`, accessKey, 0.72, true);
  if (refresh) stage.addLabel(`Key for ${refresh.lasts}`, refresh.key, 1.45, true);

  return { device, server, database, userRow, accessKey, refresh };
}

export function addRoutes(stage: Stage, routes: FloorPoint[][]) {
  for (const points of routes) stage.scene.add(createRoute(points));
}

export function place(object: THREE.Object3D, position: Point, turn = 0) {
  object.position.set(...position);
  object.rotation.y = turn;
  // Routes and labels need world positions before the first draw.
  object.updateMatrixWorld();
}

export const createViews = ({ app, login }: ReadyTour, deviceMiddle: number) =>
  ({
    // The laptop is wider than the phone, so it needs more room on the left.
    everything:
      login === "email"
        ? // There is no Google at the back, so a phone can be closer.
          app.device === "phone"
          ? { x: 0.35, y: 1.4, z: 0.2, distance: 29, height: 0.72, side: 0.14 }
          : { x: -0.3, y: 1.4, z: 0.2, distance: 32, height: 0.72, side: 0.14 }
        : app.device === "phone"
          ? { x: 0.35, y: 1.6, z: -0.6, distance: 29.5, height: 0.74, side: 0.14 }
          : { x: -0.3, y: 1.4, z: -0.4, distance: 32, height: 0.74, side: 0.14 },
    device: { x: -5.8, y: deviceMiddle, z: 3.8, distance: 18.5, height: 0.3, side: 0.52 },
    google: { x: -3.7, y: 3.1, z: -3.3, distance: 19, height: 0.42, side: 0.5 },
    journey: { x: -1.6, y: 2.6, z: 0.8, distance: 26, height: 0.6, side: 0.14 },
    server: { x: 2.8, y: 3.1, z: 0, distance: 19, height: 0.4, side: 0.14 },
    database: { x: 7.1, y: 3, z: -4, distance: 18.5, height: 0.42, side: 0.14 },
    serverAndDatabase: { x: 5, y: 2.7, z: -2.2, distance: 24.5, height: 0.5, side: 0.14 },
  }) satisfies Record<string, View>;

/* Moves that every login uses */

export function lookAt({ timeline, stage }: Context, view: View, start: number, duration = 1.5) {
  timeline.to(stage.view, { ...view, duration, ease: "power3.inOut" }, start);
}

export function scan(timeline: Timeline, { beam }: Cast["server"], start: number) {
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

export function pressButton(context: StepContext) {
  const { timeline, cast, views, state, start } = context;
  const { ring, body } = cast.device;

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

/** The database tries a few drawers, then lifts the person's row out of the right one. */
export function findUser(context: StepContext) {
  const { timeline, cast, views, start } = context;
  const { database, userRow } = cast;
  const { drawers, userDrawer } = database;

  lookAt(context, views.database, start + 0.1);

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

const keysOf = ({ accessKey, refresh }: Cast) => (refresh ? [accessKey, refresh.key] : [accessKey]);

export function makeKeys(context: StepContext) {
  const { timeline, cast, views, start } = context;

  lookAt(context, views.server, start, 1.4);
  keysOf(cast).forEach((key, index) => {
    const { slot, shown } = KEY_PLACES[index] as (typeof KEY_PLACES)[number];
    const [x, y, z] = shown;
    const moment = start + 1.2 + index * 0.65;
    waitAt(key, slot);
    popIn(timeline, key, moment);
    timeline
      .to(key.position, { x, y, z, duration: 0.8, ease: "power3.out" }, moment)
      .to(key.rotation, { y: Math.PI * 2, duration: 0.9, ease: "power2.out" }, moment);
  });
  if (cast.refresh) fileKeyCopy(context, cast.refresh.copy);
}

/** The database keeps a copy of the second key. */
function fileKeyCopy(context: StepContext, copy: THREE.Object3D) {
  const { timeline, cast, views, start } = context;
  const { root, sessionDrawer } = cast.database;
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

export function keepKeys(context: StepContext) {
  const { timeline, cast, views, state, start } = context;
  const { device, database, userRow, refresh } = cast;
  const keys = keysOf(cast);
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
