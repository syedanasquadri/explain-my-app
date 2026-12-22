import * as THREE from "three";
import type { LoginKind, ReadyTour } from "../../../tour/schema.js";
import { theme } from "../../data.js";
import {
  addMesh,
  addPicture,
  FONTS,
  fillBox,
  fillCircle,
  MATERIALS,
  paint,
  roundedBox,
  write,
} from "../kit.js";
import { PASSWORD_LENGTH, type SceneState, TYPED_EMAIL } from "../state.js";

type App = ReadyTour["app"];
type Box = [x: number, y: number, width: number, height: number];
const GREY = "#8a8480";

/** The phone or laptop the person signs in on. */
export function createDevice({ app, login }: ReadyTour, state: SceneState) {
  const create = app.device === "phone" ? createPhone : createLaptop;
  const device = create(app, login, state);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.42, 48),
    new THREE.MeshBasicMaterial({
      color: theme.card,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  ring.position.copy(device.button);
  device.body.add(ring);

  return { ...device, ring };
}

function createPhone(app: App, login: LoginKind, state: SceneState) {
  const root = new THREE.Group();
  addMesh(root, roundedBox(3, 0.28, 1.9, 0.13), MATERIALS.white, [0, 0.14, 0]);
  addMesh(root, roundedBox(1.2, 2.4, 0.3, 0.12), MATERIALS.blush, [0, 1.3, -0.62]).rotation.x =
    0.28;

  const body = new THREE.Group();
  body.position.set(0, 2.72, 0.1);
  body.rotation.x = -0.17;
  root.add(body);
  addMesh(body, roundedBox(2.5, 5, 0.26, 0.12), MATERIALS.ink);

  const screen = paint(580, 1180, (brush, width, height) => {
    brush.beginPath();
    brush.roundRect(0, 0, width, height, 64);
    brush.clip();
    fillBox(brush, [0, 0, width, height], 0, theme.paper);
    fillBox(brush, [width / 2 - 70, 26, 140, 34], 17, theme.ink);

    if (state.screen === "home") {
      write(brush, "You’re signed in", 48, 190, { size: 56 });
      fillBox(brush, [44, 250, width - 88, 250], 34, theme.brand);
      write(brush, app.homeTitle, 84, 392, {
        size: 50,
        color: theme.onBrand,
        maxWidth: width - 168,
      });
      drawRows(brush, 44, 540, width - 88);
      return;
    }
    write(brush, app.name, 48, 270, { size: 100, color: theme.brandText, maxWidth: width - 96 });
    write(brush, app.tagline, 50, 340, { size: 36, weight: 500, color: GREY, maxWidth: 480 });
    if (login === "email") {
      drawFields(brush, [44, 490, width - 88, 108], 140, state);
    } else {
      write(brush, "Welcome", 48, 640, { size: 64 });
      write(brush, "Sign in to continue", 50, 696, { ...smallText, size: 34 });
    }
    drawSignInButton(brush, [44, 790, width - 88, 124], login, state);
  });
  addPicture(body, 2.3, 4.68, screen, [0, 0, 0.136]);

  return { root, body, screen, button: new THREE.Vector3(0, -1.03, 0.16), top: 6, middle: 2.95 };
}

function createLaptop(app: App, login: LoginKind, state: SceneState) {
  const root = new THREE.Group();
  addMesh(root, roundedBox(5, 0.24, 3.2, 0.11), MATERIALS.white, [0, 0.12, 0.5]);
  addMesh(root, roundedBox(4.4, 0.05, 1.5, 0.02), MATERIALS.ink, [0, 0.25, 0.2]);
  addMesh(root, roundedBox(1.3, 0.04, 0.8, 0.02), MATERIALS.blush, [0, 0.25, 1.5]);

  const body = new THREE.Group();
  body.position.set(0, 1.92, -1.2);
  body.rotation.x = -0.2;
  root.add(body);
  addMesh(body, roundedBox(5, 3.4, 0.2, 0.09), MATERIALS.ink);

  const screen = paint(1200, 800, (brush, width, height) => {
    brush.beginPath();
    brush.roundRect(0, 0, width, height, 22);
    brush.clip();
    fillBox(brush, [0, 0, width, height], 0, theme.paper);
    fillBox(brush, [0, 0, width, 70], 0, theme.tint(0.91, 0.014));
    for (const x of [40, 72, 104]) fillCircle(brush, x, 35, 10, theme.tint(0.79, 0.02));
    fillBox(brush, [150, 17, width - 190, 36], 18, "#fff");

    if (state.screen === "home") {
      write(brush, "You’re signed in", 70, 180, { size: 60 });
      fillBox(brush, [70, 230, 460, 500], 30, theme.brand);
      write(brush, app.homeTitle, 110, 330, { size: 56, color: theme.onBrand, maxWidth: 380 });
      drawRows(brush, 570, 230, 560);
      return;
    }
    // The form needs room for two fields above the button.
    const top = login === "email" ? 180 : 260;
    write(brush, app.name, width / 2, top, {
      size: 110,
      color: theme.brandText,
      align: "center",
      maxWidth: 900,
    });
    write(brush, app.tagline, width / 2, login === "email" ? 232 : 340, {
      ...smallText,
      size: 42,
      align: "center",
      maxWidth: 900,
    });
    if (login === "email") drawFields(brush, [width / 2 - 270, 266, 540, 90], 104, state);
    drawSignInButton(brush, [width / 2 - 270, 480, 540, 130], login, state);
  });
  addPicture(body, 4.78, 3.18, screen, [0, 0, 0.105]);

  return {
    root,
    body,
    screen,
    button: new THREE.Vector3(0, -0.575, 0.13),
    top: 4.6,
    middle: 1.9,
  };
}

const smallText = { weight: 400, font: FONTS.text, color: GREY };

/** The email and password fields, with as much in them as has been typed. */
function drawFields(
  brush: CanvasRenderingContext2D,
  [x, y, width, height]: Box,
  gap: number,
  { typed, screen }: SceneState,
) {
  const count = Math.floor(typed);
  const letters = Math.min(count, TYPED_EMAIL.length);
  const dots = Math.min(Math.max(0, count - TYPED_EMAIL.length), PASSWORD_LENGTH);
  const middle = height / 2;

  [letters, dots].forEach((filled, index) => {
    const top = y + index * gap;
    const active = screen === "login" && count > 0 && (index === 0) === (dots === 0);
    fillBox(brush, [x, top, width, height], 22, active ? theme.brand : theme.tint(0.83, 0.02));
    fillBox(brush, [x + 4, top + 4, width - 8, height - 8], 19, "#ffffff");
    if (!filled) {
      const label = index === 0 ? "Email" : "Password";
      write(brush, label, x + 30, top + middle + 13, { ...smallText, size: 38 });
    } else if (index === 0) {
      const text = TYPED_EMAIL.slice(0, filled);
      write(brush, text, x + 30, top + middle + 13, { size: 40, weight: 500, font: FONTS.text });
    } else {
      for (let dot = 0; dot < filled; dot++) {
        fillCircle(brush, x + 42 + dot * 32, top + middle, 10, theme.ink);
      }
    }
  });
}

function drawSignInButton(
  brush: CanvasRenderingContext2D,
  box: Box,
  login: LoginKind,
  state: SceneState,
) {
  const waiting = state.screen === "waiting";
  const [x, y, width, height] = box;
  fillBox(brush, box, 30, state.pressed || waiting ? theme.brandPressed : theme.brand);
  write(
    brush,
    waiting ? "Signing you in…" : login === "email" ? "Log in" : "Continue with Google",
    x + width / 2,
    y + height / 2 + 15,
    { size: 44, color: theme.onBrand, align: "center" },
  );
}

function drawRows(brush: CanvasRenderingContext2D, x: number, top: number, width: number) {
  [theme.tint(0.83, 0.06), theme.tint(0.7, 0.09), theme.tint(0.77, 0.07)].forEach(
    (color, index) => {
      const y = top + index * 172;
      fillBox(brush, [x, y, width, 148], 30, theme.tint(0.94, 0.012));
      fillCircle(brush, x + 78, y + 74, 42, color);
      fillBox(brush, [x + 150, y + 48, 230, 20], 10, theme.tint(0.81, 0.016));
      fillBox(brush, [x + 150, y + 82, 150, 18], 9, theme.tint(0.88, 0.014));
    },
  );
}
