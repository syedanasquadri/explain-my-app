import type { ReadyTour } from "../../../tour/schema.js";
import { carry, type Point, popIn, popOut, waitAt } from "../moves.js";
import { createLoginNote, createSavedPassword } from "../props/papers.js";
import type { Stage } from "../stage.js";
import { FULLY_TYPED, type SceneState } from "../state.js";
import {
  type Cast,
  type Context,
  createCast,
  findUser,
  keepKeys,
  lookAt,
  makeKeys,
  pressButton,
  SCANNER,
  type StepContext,
  type Story,
  scan,
} from "./shared.js";

/** Where the two passwords stand side by side to be compared. */
const TYPED: Point = [1.72, 1.8, 1.1];
const SAVED: Point = [3.92, 1.8, 1.1];

/** You type a password, and the server compares it with the copy in the database. */
export function emailStory(
  stage: Stage,
  tour: ReadyTour,
  state: SceneState,
): { cast: Cast; story: Story } {
  const plain = tour.facts.passwordCheck === "plain";
  const cast = createCast(stage, tour, state, {
    title: ({ rejected }, done) =>
      rejected ? "Login refused" : done ? "Password accepted" : "Checking the password",
    checks: [
      { label: plain ? "Not scrambled for good" : "Scrambled the same way", skipped: plain },
      { label: "Compared with the saved one" },
      { label: "Do they match?", refusesFake: true },
    ],
  });

  const note = createLoginNote(state, { wrong: false, plain });
  const wrongNote = createLoginNote(state, { wrong: true, plain });
  const saved = createSavedPassword(plain);
  stage.scene.add(note.root, wrongNote.root, saved);
  stage.addLabel("You typed", note.root, 0.98, true);
  stage.addLabel("Wrong password", wrongNote.root, 0.98, true);
  stage.addLabel("Saved", saved, 0.72, true);

  function typeAndPress(context: StepContext) {
    const { timeline, views, start } = context;
    lookAt(context, views.device, start);
    timeline.to(state, { typed: FULLY_TYPED, duration: 2.2, ease: "none" }, start + 1.2);
    pressButton({ ...context, start: start + 2.3 });
  }

  function sendNote(context: StepContext) {
    const { timeline, views, start } = context;
    const atDevice: Point = [-5.1, 3, 5];
    waitAt(note.root, atDevice, 0.34);

    lookAt(context, views.journey, start, 1.2);
    popIn(timeline, note.root, start + 0.5);
    carry(timeline, note.root, [atDevice, [-2, 4, 4.8], [1, 2.9, 3.4], SCANNER], 1.8, start + 1.35);
    timeline.to(note.root.rotation, { x: -0.12, y: 0, duration: 1.6 }, start + 1.4);
    lookAt(context, views.server, start + 1.9);
  }

  function fetchPassword(context: StepContext) {
    const { timeline, views, start } = context;
    findUser(context);

    // The saved password leaves the database and waits beside the typed one.
    const from: Point = [6.5, 3.1, -1.9];
    waitAt(saved, from, -0.16);
    popIn(timeline, saved, start + 3.4);
    lookAt(context, views.server, start + 3.9);
    carry(timeline, saved, [from, [6, 3.5, 0.6], SAVED], 1.5, start + 3.9);
    timeline
      .to(saved.rotation, { x: -0.12, y: 0, duration: 1.3 }, start + 4)
      .to(note.root.position, { ...toPosition(TYPED), duration: 0.8 }, start + 4.4);
  }

  function comparePasswords(context: StepContext) {
    const { timeline, cast, views, start } = context;
    lookAt(context, views.server, start, 0.6);
    scan(timeline, cast.server, start + 0.2);
    timeline
      .set(state, { scrambled: true }, start + 0.95)
      .set(state, { checked: 1 }, start + 1)
      .set(state, { checked: 2 }, start + 1.75)
      .set(state, { checked: 3 }, start + 2.5);
    // The two lean towards each other as they are compared.
    const lean = { duration: 0.3, yoyo: true, repeat: 1 };
    timeline
      .to(note.root.position, { x: TYPED[0] + 0.12, ...lean }, start + 1.75)
      .to(saved.position, { x: SAVED[0] - 0.12, ...lean }, start + 1.75);
  }

  function giveKeys(context: StepContext) {
    popOut(context.timeline, note.root, context.start + 0.1);
    popOut(context.timeline, saved, context.start + 0.1);
    makeKeys(context);
  }

  function playFake(context: Context) {
    const { timeline, cast, views } = context;
    const card = wrongNote.root;
    const from: Point = [-1.6, 2.8, 3.4];
    waitAt(card, from);
    card.rotation.x = -0.12;

    lookAt(context, views.server, 0, 0.5);
    popIn(timeline, card, 0.1);
    carry(timeline, card, [from, [0.2, 2.9, 2.8], TYPED], 1, 0.35);
    scan(timeline, cast.server, 1.5);
    const pushed = { duration: 0.6, ease: "back.out(1.6)" };
    timeline
      .set(state, { scrambled: true, checked: 1 }, 2.25)
      .set(state, { checked: 2 }, 2.8)
      .set(state, { rejected: true }, 3.4)
      .to(card.position, { x: 0.3, y: 1.75, z: 2.4, ...pushed }, 3.8)
      .to(card.rotation, { y: 0.25, z: 0.12, ...pushed }, 3.8);
  }

  return {
    cast,
    story: {
      steps: [typeAndPress, sendNote, fetchPassword, comparePasswords, giveKeys, keepKeys],
      real: note.root,
      fake: wrongNote.root,
      playFake,
      paintings: [note.front, wrongNote.front],
    },
  };
}

const toPosition = ([x, y, z]: Point) => ({ x, y, z });
