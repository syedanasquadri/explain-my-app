import * as THREE from "three";

type Timeline = gsap.core.Timeline;
export type Point = [x: number, y: number, z: number];

/** Moves an object along a smooth arc through points. */
export function carry(
  timeline: Timeline,
  object: THREE.Object3D,
  points: Point[],
  duration: number,
  start: number,
) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const progress = { value: 0 };
  timeline.to(
    progress,
    { value: 1, duration, onUpdate: () => path.getPoint(progress.value, object.position) },
    start,
  );
}

const TINY = { x: 0.01, y: 0.01, z: 0.01 };
const FULL = { x: 1, y: 1, z: 1 };

export function popIn(timeline: Timeline, object: THREE.Object3D, start: number) {
  timeline
    .set(object, { visible: true }, start)
    .fromTo(object.scale, TINY, { ...FULL, duration: 0.55, ease: "back.out(1.9)" }, start);
}

export function popOut(timeline: Timeline, object: THREE.Object3D, start: number) {
  const duration = 0.35;
  timeline
    .to(object.scale, { ...TINY, duration, ease: "power2.in" }, start)
    .set(object, { visible: false }, start + duration);
}

/** Places an object that stays hidden until its moment. */
export function waitAt(object: THREE.Object3D, position: Point, turn = 0) {
  object.position.set(...position);
  object.rotation.set(0, turn, 0);
  object.visible = false;
}
