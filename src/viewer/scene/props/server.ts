import * as THREE from "three";
import type { ReadyTour } from "../../../tour/schema.js";
import { theme } from "../../data.js";
import {
  addMesh,
  addPicture,
  fillCircle,
  MATERIALS,
  paint,
  roundedBox,
  stroke,
  write,
} from "../kit.js";
import type { SceneState } from "../state.js";

const GREEN = "#5fe0ac";
const PINK = "#ff7b88";

/** The app's server: it scans the card, shows the result, and hands out keys. */
export function createServerProp({ app, facts }: ReadyTour, state: SceneState) {
  const root = new THREE.Group();
  const { white, blush, ink, card } = MATERIALS;

  addMesh(root, roundedBox(4.9, 0.26, 3.4, 0.12), blush, [0, 0.13, 0.35]);
  addMesh(root, roundedBox(4.4, 5.1, 2.1, 0.2), white, [0, 2.8, -0.2]);
  addMesh(root, roundedBox(3.9, 2.7, 0.16, 0.12), ink, [0, 3.72, 0.86]);
  for (let vent = 0; vent < 3; vent++) {
    addMesh(root, roundedBox(1.05, 0.1, 0.1, 0.04), blush, [-1.35, 1.98 - vent * 0.26, 0.87]);
  }
  addMesh(root, roundedBox(3.5, 0.2, 1.15, 0.08), card, [0, 0.86, 1.3]);
  for (const x of [0.55, 1.5]) {
    addMesh(root, roundedBox(0.62, 0.5, 0.1, 0.05), ink, [x, 1.72, 0.83]);
  }

  const checks = [
    { label: "Signed by Google", skipped: false },
    {
      label: facts.checksAudience ? `Made for ${app.name}` : "App not checked",
      skipped: !facts.checksAudience,
    },
    { label: "Still in date", skipped: false },
  ];
  const screen = paint(1040, 700, (brush) => {
    const title = state.rejected
      ? "Card rejected"
      : state.checked >= checks.length
        ? "Card accepted"
        : "Checking the card";
    write(brush, title, 56, 112, { size: 62, color: "#fff" });

    checks.forEach(({ label, skipped }, index) => {
      const y = 236 + index * 156;
      const failed = state.rejected && index === 0;
      const done = state.checked > index;
      const active = failed || done;
      const dot = failed ? PINK : done ? (skipped ? theme.warning : GREEN) : "#ffffff2e";
      fillCircle(brush, 96, y, 42, dot);
      if (failed) drawCross(brush, 96, y);
      else if (done && skipped) write(brush, "!", 96, y + 21, { size: 62, align: "center" });
      else if (done) drawTick(brush, 96, y);
      write(brush, label, 172, y + 20, {
        size: 58,
        weight: 500,
        color: active ? "#fff" : "#ffffff8c",
        maxWidth: 820,
      });
    });
  });
  addPicture(root, 3.7, 2.49, screen, [0, 3.72, 0.95]);

  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.05, 0.05),
    new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0 }),
  );
  beam.position.set(0, 2.35, 1.62);
  root.add(beam);

  return { root, screen, beam };
}

function drawTick(brush: CanvasRenderingContext2D, x: number, y: number) {
  const points: [number, number][] = [
    [x - 20, y + 2],
    [x - 5, y + 17],
    [x + 21, y - 14],
  ];
  stroke(brush, points, 12, theme.ink);
}

function drawCross(brush: CanvasRenderingContext2D, x: number, y: number) {
  for (const way of [-1, 1]) {
    const points: [number, number][] = [
      [x - 16, y - 16 * way],
      [x + 16, y + 16 * way],
    ];
    stroke(brush, points, 12, theme.ink);
  }
}
