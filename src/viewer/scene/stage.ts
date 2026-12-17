import gsap from "gsap";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { make } from "../dom.js";
import { COLORS } from "./kit.js";

/** Where the camera looks, from how far, how high, and how much from the side. */
export interface View {
  x: number;
  y: number;
  z: number;
  distance: number;
  height: number;
  side: number;
}

interface Label {
  element: HTMLElement;
  target: THREE.Object3D;
  lift: number;
}

export type Stage = ReturnType<typeof createStage>;

/** Sets up the renderer, light, camera and labels. It only draws when something has changed. */
export function createStage(container: HTMLElement, labelLayer: HTMLElement) {
  const canvas = container.querySelector("canvas") as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.red);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(
    new RoomEnvironment(),
    0.04,
  ).texture;
  scene.environmentIntensity = 0.5;
  scene.add(createSun(), createFloor());

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
  const view: View = { x: 0, y: 0, z: 0, distance: 30, height: 0.5, side: 0.14 };
  const pointer = { x: 0, y: 0 };
  const labels: Label[] = [];
  const beforeDraw: (() => void)[] = [];
  let width = 1;
  let height = 1;
  let changed = true;

  const redraw = () => {
    changed = true;
  };

  function aimCamera() {
    // Narrow screens need more distance, most of all for the wide opening view.
    const widthNeeded = view.height > 0.7 ? 1.5 : view.distance > 22 ? 1.3 : 1;
    const distance = view.distance * Math.max(1, widthNeeded / camera.aspect);
    const direction = new THREE.Vector3(view.side, view.height, 1)
      .normalize()
      .applyAxisAngle(THREE.Object3D.DEFAULT_UP, pointer.x * 0.09);
    direction.y += pointer.y * 0.05;
    camera.position.set(view.x, view.y, view.z).addScaledVector(direction.normalize(), distance);
    camera.lookAt(view.x, view.y, view.z);
  }

  const point = new THREE.Vector3();
  function placeLabels() {
    for (const { element, target, lift } of labels) {
      target
        .getWorldPosition(point)
        .setY(point.y + lift)
        .project(camera);
      const x = (point.x / 2 + 0.5) * width;
      const y = (0.5 - point.y / 2) * height;
      const visible =
        target.visible && target.scale.x > 0.5 && x > -40 && x < width + 40 && y > 0 && y < height;
      const margin = element.offsetWidth / 2 + 8;
      const left = THREE.MathUtils.clamp(x, margin, width - margin);
      element.style.opacity = visible ? "1" : "0";
      element.style.transform = `translate(${left}px, ${Math.max(18, y)}px) translate(-50%, -50%)`;
    }
  }

  function draw() {
    for (const update of beforeDraw) update();
    if (!changed) return;
    changed = false;
    aimCamera();
    renderer.render(scene, camera);
    placeLabels();
  }
  gsap.ticker.add(draw);

  new ResizeObserver(() => {
    width = container.clientWidth;
    height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    redraw();
  }).observe(container);

  if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    container.addEventListener("pointermove", ({ clientX, clientY }) => {
      const bounds = container.getBoundingClientRect();
      gsap.to(pointer, {
        x: ((clientX - bounds.left) / width) * 2 - 1,
        y: ((clientY - bounds.top) / height) * 2 - 1,
        duration: 0.9,
        overwrite: true,
        onUpdate: redraw,
      });
    });
  }

  return {
    scene,
    view,
    redraw,
    draw,
    /** Runs on every tick, before the check for changes. */
    onTick: (update: () => void) => beforeDraw.push(update),
    /** Attaches a label that follows an object. */
    addLabel(text: string, target: THREE.Object3D, lift: number, moving = false) {
      const element = make("span", { className: moving ? "label moving" : "label" }, text);
      labelLayer.append(element);
      labels.push({ element, target, lift });
    },
  };
}

function createSun() {
  const sun = new THREE.DirectionalLight("#fff1e6", 2.05);
  sun.position.set(-7, 15, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 12,
    bottom: -12,
    near: 1,
    far: 45,
  });
  return sun;
}

/** Shows only shadows, so the floor blends into the background. */
function createFloor() {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.ShadowMaterial({ color: "#4a0611", opacity: 0.5 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}
