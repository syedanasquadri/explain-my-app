import { contrast, hexToOklch, oklchToHex } from "./color.js";

/** Used when the app has no clear colour of its own, or only white. */
const NEUTRAL = "#3f454f";
const YELLOW = "#ffc736";
const BLUE = "#7cc4ff";
const WHITE = "#ffffff";

const limit = (value: number, lowest: number, highest: number) =>
  Math.min(highest, Math.max(lowest, value));

export type Theme = ReturnType<typeof createTheme>;

/** Makes every colour of a tour from the app's main colour. */
export function createTheme(color: string | null) {
  const brand = color && !isWhite(color) ? color : NEUTRAL;
  const { l, c, h } = hexToOklch(brand);
  // A grey has a hue too, but it means nothing, so greys give untinted shades.
  const tintStrength = c < 0.02 ? 0 : Math.min(1, c / 0.12);
  const tint = (lightness: number, strength: number) =>
    oklchToHex({ l: lightness, c: strength * tintStrength, h });

  // The objects are white, so the background can't be too light or too dark.
  const base = limit(l, 0.36, 0.68);
  const background = oklchToHex({ l: base, c, h });
  // Labels and paths are darker than the background, or lighter if it is already dark.
  const away = base < 0.42 ? 1 : -1;
  const ink = tint(0.18, 0.05);

  // The card people follow must stand out, so it can't be yellow on yellow, orange or lime.
  const yellowish = tintStrength > 0 && h > 35 && h < 140;
  let brandText = brand;
  for (let dark = l; contrast(brandText, WHITE) < 3 && dark > 0; dark -= 0.03) {
    brandText = oklchToHex({ l: dark, c, h });
  }

  return {
    background,
    path: oklchToHex({ l: base + away * 0.07, c, h }),
    label: oklchToHex({ l: limit(base + away * 0.13, 0.3, 0.5), c: c * 0.85, h }),
    shadow: oklchToHex({ l: base * 0.5, c: c * 0.6, h }),
    /** The app's exact colour, for drawings of the app itself. */
    brand,
    brandPressed: oklchToHex({ l: l > 0.3 ? l - 0.12 : l + 0.12, c, h }),
    onBrand: contrast(WHITE, brand) >= 3 ? WHITE : ink,
    brandText,
    stripe: oklchToHex({ l: limit(base + 0.07, 0.5, 0.62), c, h }),
    card: yellowish ? BLUE : YELLOW,
    cardName: yellowish ? "blue" : "yellow",
    /** Always yellow, whatever the app looks like. */
    warning: YELLOW,
    ink,
    soft: tint(0.46, 0.06),
    white: tint(0.945, 0.014),
    blush: tint(0.885, 0.045),
    paper: "#faf8f5",
    tint,
    hue: h,
    tintStrength,
  };
}

function isWhite(color: string) {
  const { l, c } = hexToOklch(color);
  return l > 0.93 && c < 0.03;
}

/** Gives the page's styles the colours they need. */
export function applyTheme(theme: Theme, root: HTMLElement) {
  root.style.setProperty("--hue", String(theme.hue));
  root.style.setProperty("--tint", String(theme.tintStrength));
  root.style.setProperty("--background", theme.background);
  root.style.setProperty("--label", theme.label);
  root.style.setProperty("--card", theme.card);
}
