import * as THREE from "three";
import { theme } from "../../data.js";
import { addMesh, MATERIALS, material, roundedBox } from "../kit.js";

/** The database as a cabinet. Each drawer has its own material, so one can light up. */
export function createDatabase() {
  const root = new THREE.Group();
  addMesh(root, roundedBox(4.1, 0.26, 2.9, 0.12), MATERIALS.blush, [0, 0.13, 0.1]);
  addMesh(root, roundedBox(3.6, 4.9, 2, 0.18), MATERIALS.white, [0, 2.7, -0.2]);

  const drawers = Array.from({ length: 8 }, (_, index) => {
    const body = new THREE.Group();
    const column = index % 2;
    const row = Math.floor(index / 2);
    body.position.set((column - 0.5) * 1.66, 4.4 - row * 1.13, 0.72);
    root.add(body);

    const front = material(theme.blush);
    addMesh(body, roundedBox(1.54, 1, 0.2, 0.07), front, [0, 0, 0.08]);
    addMesh(body, roundedBox(1.3, 0.75, 1.3, 0.05), MATERIALS.ink, [0, -0.06, -0.6]);
    addMesh(body, roundedBox(0.5, 0.13, 0.16, 0.05), MATERIALS.ink, [0, -0.12, 0.24]);
    return { body, front };
  });

  const [userDrawer, sessionDrawer] = [drawers[4], drawers[7]];
  if (!userDrawer || !sessionDrawer) throw new Error("The cabinet needs 8 drawers");
  return { root, drawers, userDrawer, sessionDrawer };
}
