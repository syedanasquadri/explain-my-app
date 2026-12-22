import * as THREE from "three";
import type { ReadyTour } from "../../../tour/schema.js";
import { theme } from "../../data.js";
import {
  addMesh,
  addPicture,
  FONTS,
  fillBox,
  fillCircle,
  MATERIALS,
  material,
  type Painting,
  paint,
  roundedBox,
  stroke,
  write,
} from "../kit.js";

/** The ID card the whole story follows, or a grey copy nobody signed. */
export function createIdCard(appName: string, { fake }: { fake: boolean }) {
  const root = new THREE.Group();
  addMesh(
    root,
    roundedBox(1.9, 1.2, 0.09, 0.04),
    fake ? material(theme.tint(0.83, 0.014)) : MATERIALS.card,
  );

  const front = paint(920, 570, (brush) => {
    fillBox(brush, [50, 60, 210, 250], 26, `${theme.ink}22`);
    fillCircle(brush, 155, 155, 48, theme.ink);
    brush.beginPath();
    brush.ellipse(155, 290, 76, 64, 0, Math.PI, 0);
    brush.fill();
    write(brush, "You", 310, 150, { size: 92 });
    write(brush, fake ? "(or so it says)" : `Card for: ${appName}`, 312, 220, {
      size: 52,
      weight: 500,
      maxWidth: 560,
    });
    fillBox(brush, [312, 262, 330, 22], 11, `${theme.ink}3a`);
    write(brush, fake ? "Not signed" : "Signed by", 50, 440, { size: 48, weight: 500 });
    if (!fake) write(brush, "Google", 50, 500, { size: 48, weight: 500 });
  });
  addPicture(root, 1.84, 1.14, front, [0, 0, 0.05]);

  const seal = new THREE.Group();
  if (!fake) {
    const disc = addMesh(seal, new THREE.CylinderGeometry(0.25, 0.25, 0.07, 40), MATERIALS.stripe);
    disc.rotation.x = Math.PI / 2;
    const tick = paint(160, 160, (brush) => {
      const points: [number, number][] = [
        [38, 84],
        [68, 114],
        [122, 50],
      ];
      stroke(brush, points, 20, "#fff");
    });
    addPicture(seal, 0.4, 0.4, tick, [0, 0, 0.04]);
    seal.position.set(0.6, -0.28, 0.08);
    root.add(seal);
  }
  return { root, seal };
}

/** The person's row in the users table. */
export function createUserRow({ app, facts }: ReadyTour) {
  return createPaper(
    1.5,
    1.06,
    paint(600, 424, (brush) => {
      fillCircle(brush, 96, 104, 56, theme.tint(0.83, 0.06));
      write(brush, "You", 184, 96, { size: 64 });
      write(brush, `user in ${app.name}`, 184, 146, { size: 38, weight: 400, maxWidth: 380 });
      facts.userFields.forEach((field, index) => {
        const y = 238 + index * 64;
        write(brush, field, 40, y, { size: 38, weight: 500, color: theme.soft, maxWidth: 195 });
        fillBox(brush, [250, y - 26, 250 - index * 60, 28], 14, theme.tint(0.9, 0.022));
      });
    }),
  );
}

/** What the database keeps of the second key. */
export function createKeyCopy(stored: "scrambled" | "plain") {
  const scrambled = stored === "scrambled";
  return createPaper(
    1.35,
    0.72,
    paint(540, 288, (brush) => {
      write(brush, scrambled ? "Scrambled copy" : "The key itself", 36, 82, {
        size: 38,
        weight: 500,
        color: theme.soft,
      });
      write(brush, scrambled ? "9f·c2·7a…" : "key-0042…", 32, 190, {
        size: 76,
        font: FONTS.code,
      });
    }),
  );
}

function createPaper(width: number, height: number, front: Painting) {
  const root = new THREE.Group();
  addMesh(root, roundedBox(width, height, 0.08, 0.035), MATERIALS.white);
  addPicture(root, width * 0.96, height * 0.96, front, [0, 0, 0.045]);
  return root;
}

export function createKey(size: number) {
  const root = new THREE.Group();
  const key = new THREE.Group();
  const { card } = MATERIALS;
  key.scale.setScalar(size);
  root.add(key);
  addMesh(key, new THREE.TorusGeometry(0.3, 0.105, 20, 44), card, [-0.55, 0, 0]);
  addMesh(key, new THREE.CylinderGeometry(0.085, 0.085, 1.1, 20), card, [0.22, 0, 0]).rotation.z =
    Math.PI / 2;
  addMesh(key, roundedBox(0.13, 0.32, 0.13, 0.03), card, [0.66, -0.17, 0]);
  addMesh(key, roundedBox(0.13, 0.24, 0.13, 0.03), card, [0.43, -0.13, 0]);
  return root;
}
