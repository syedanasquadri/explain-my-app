import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const COLORS = {
  red: "#b42335",
  darkRed: "#7d1323",
  white: "#f7ebe6",
  blush: "#f6cfc8",
  ink: "#26070d",
  yellow: "#ffc736",
  paper: "#faf8f5",
} as const;

export const FONTS = {
  title: "Gabarito",
  text: "Atkinson Hyperlegible Next",
  code: "Atkinson Hyperlegible Mono",
} as const;

export const material = (color: string, roughness = 0.62) =>
  new THREE.MeshStandardMaterial({ color, roughness });

export const MATERIALS = {
  white: material(COLORS.white),
  blush: material(COLORS.blush),
  ink: material(COLORS.ink, 0.4),
  yellow: material(COLORS.yellow, 0.45),
  red: material("#d23a4c"),
};

type Position = [x: number, y: number, z: number];

/** Adds a mesh that casts and receives shadows. */
export function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  position: Position = [0, 0, 0],
) {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const roundedBox = (width: number, height: number, depth: number, radius = 0.1) =>
  new RoundedBoxGeometry(width, height, depth, 5, radius);

type Brush = CanvasRenderingContext2D;

export interface Painting {
  texture: THREE.CanvasTexture;
  repaint(): void;
}

const paintings: Painting[] = [];

/** A flat picture drawn in code. Call repaint when what it shows has changed. */
export function paint(
  width: number,
  height: number,
  draw: (brush: Brush, width: number, height: number) => void,
): Painting {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext("2d") as Brush;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const painting = {
    texture,
    repaint() {
      brush.save();
      brush.clearRect(0, 0, width, height);
      draw(brush, width, height);
      brush.restore();
      texture.needsUpdate = true;
    },
  };
  painting.repaint();
  paintings.push(painting);
  return painting;
}

/** Text drawn before the fonts arrive uses the wrong font, so draw everything again. */
export async function repaintWhenFontsLoad(done: () => void) {
  await Promise.all(Object.values(FONTS).map((font) => document.fonts.load(`700 40px "${font}"`)));
  for (const painting of paintings) painting.repaint();
  done();
}

/** Places a painting flat on an object. */
export function addPicture(
  parent: THREE.Object3D,
  width: number,
  height: number,
  { texture }: Painting,
  position: Position,
) {
  const picture = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }),
  );
  picture.position.set(...position);
  parent.add(picture);
  return picture;
}

interface TextStyle {
  size: number;
  color?: string;
  weight?: number;
  font?: string;
  align?: CanvasTextAlign;
  /** Text is made smaller if it would be wider than this. */
  maxWidth?: number;
}

export function write(brush: Brush, text: string, x: number, y: number, style: TextStyle) {
  const { color = COLORS.ink, weight = 700, font = FONTS.title, align = "left" } = style;
  let { size } = style;
  const setFont = () => {
    brush.font = `${weight} ${size}px "${font}", system-ui, sans-serif`;
  };
  setFont();
  while (style.maxWidth && size > 12 && brush.measureText(text).width > style.maxWidth) {
    size -= 2;
    setFont();
  }
  brush.fillStyle = color;
  brush.textAlign = align;
  brush.fillText(text, x, y);
}

export function fillBox(
  brush: Brush,
  [x, y, width, height]: [number, number, number, number],
  radius: number,
  color: string,
) {
  brush.fillStyle = color;
  brush.beginPath();
  brush.roundRect(x, y, width, height, radius);
  brush.fill();
}

export function fillCircle(brush: Brush, x: number, y: number, radius: number, color: string) {
  brush.fillStyle = color;
  brush.beginPath();
  brush.arc(x, y, radius, 0, Math.PI * 2);
  brush.fill();
}

/** Draws a line through points, for ticks and crosses. */
export function stroke(brush: Brush, points: [number, number][], width: number, color: string) {
  brush.strokeStyle = color;
  brush.lineWidth = width;
  brush.lineCap = "round";
  brush.lineJoin = "round";
  brush.beginPath();
  for (const [x, y] of points) brush.lineTo(x, y);
  brush.stroke();
}
