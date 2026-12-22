import * as THREE from "three";
import { theme } from "../../data.js";

export type FloorPoint = [x: number, z: number];
const WIDTH = 0.34;
const PIECES = 80;

/** A flat path on the floor between two places. */
export function createRoute(points: FloorPoint[]) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0.012, z)),
    false,
    "catmullrom",
    0.35,
  );
  const corners: number[] = [];
  const faces: number[] = [];
  for (let piece = 0; piece <= PIECES; piece++) {
    const { x, y, z } = curve.getPointAt(piece / PIECES);
    const along = curve.getTangentAt(piece / PIECES).multiplyScalar(WIDTH / 2);
    corners.push(x - along.z, y, z + along.x, x + along.z, y, z - along.x);
    if (piece < PIECES) {
      const corner = piece * 2;
      faces.push(corner, corner + 1, corner + 2, corner + 1, corner + 3, corner + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
  geometry.setIndex(faces);
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: theme.path, side: THREE.DoubleSide }),
  );
}
