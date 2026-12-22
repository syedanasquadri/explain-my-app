import * as THREE from "three";
import { addMesh, addPicture, MATERIALS, paint, roundedBox, write } from "../kit.js";

/** Google as a booth that stamps ID cards. */
export function createGoogle() {
  const root = new THREE.Group();
  const { white, blush, ink, stripe: awning, card } = MATERIALS;

  addMesh(root, roundedBox(4.2, 0.24, 2.8, 0.11), blush, [0, 0.12, 0]);
  addMesh(root, roundedBox(3.7, 1.35, 1.5, 0.14), white, [0, 0.9, 0.35]);
  addMesh(root, roundedBox(3.95, 0.18, 1.8, 0.08), ink, [0, 1.66, 0.38]);
  for (const x of [-1.75, 1.75]) {
    addMesh(root, new THREE.CylinderGeometry(0.08, 0.08, 3.1, 20), white, [x, 3, -0.45]);
  }
  for (let stripe = 0; stripe < 7; stripe++) {
    const x = (stripe - 3) * 0.585;
    const surface = stripe % 2 ? white : awning;
    addMesh(root, roundedBox(0.585, 0.16, 2.1, 0.07), surface, [x, 4.5, 0.25]).rotation.x = 0.3;
  }

  addMesh(root, roundedBox(4.2, 0.95, 0.22), white, [0, 5.2, -0.5]);
  const sign = paint(900, 200, (brush, width) =>
    write(brush, "Google", width / 2, 148, { size: 140, align: "center" }),
  );
  addPicture(root, 3.6, 0.8, sign, [0, 5.2, -0.385]);

  const stamp = new THREE.Group();
  stamp.position.set(0, 3.5, 0.5);
  addMesh(stamp, roundedBox(0.8, 0.3, 0.8), card, [0, -0.45, 0]);
  addMesh(stamp, new THREE.CylinderGeometry(0.15, 0.2, 0.75, 24), ink, [0, 0.05, 0]);
  addMesh(stamp, new THREE.SphereGeometry(0.28, 28, 20), ink, [0, 0.5, 0]);
  root.add(stamp);

  return { root, stamp };
}
