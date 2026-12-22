import { describe, expect, test } from "vitest";
import { contrast, hexToOklch, oklchToHex } from "../../src/viewer/color.js";
import { createTheme } from "../../src/viewer/theme.js";

const colors = {
  red: "#b42335",
  orange: "#f97316",
  yellow: "#facc15",
  green: "#1f8a5b",
  lime: "#bef264",
  blue: "#2456d6",
  navy: "#0a1a44",
  purple: "#7c3aed",
  pink: "#fbcfe8",
  black: "#000000",
  white: "#ffffff",
  grey: "#8a8a8a",
  none: null,
};

describe("createTheme", () => {
  test.each(Object.entries(colors))("keeps every text readable for %s", (_, color) => {
    const theme = createTheme(color);
    expect(contrast(theme.label, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.ink, theme.white)).toBeGreaterThanOrEqual(7);
    expect(contrast(theme.soft, theme.white)).toBeGreaterThanOrEqual(4.5);
    // Large, bold text needs 3.
    expect(contrast(theme.onBrand, theme.brand)).toBeGreaterThanOrEqual(3);
    expect(contrast(theme.onBrand, theme.brandPressed)).toBeGreaterThanOrEqual(3);
    expect(contrast(theme.brandText, theme.paper)).toBeGreaterThanOrEqual(2.8);
  });

  test.each(Object.entries(colors))("keeps white objects clear of a %s background", (_, color) => {
    const { background, white } = createTheme(color);
    expect(contrast(background, white)).toBeGreaterThan(2);
  });

  test("uses the app's exact colour where nothing needs changing", () => {
    const theme = createTheme("#2456d6");
    expect(theme.brand).toBe("#2456d6");
    expect(theme.background).toBe("#2456d6");
  });

  test("gives yellow and orange apps a blue card, but keeps warnings yellow", () => {
    for (const color of [colors.yellow, colors.orange]) {
      expect(createTheme(color)).toMatchObject({ cardName: "blue", warning: "#ffc736" });
    }
    expect(createTheme(colors.blue).cardName).toBe("yellow");
  });

  test("treats white as no colour, so the app's own button can be seen", () => {
    expect(createTheme(colors.white)).toEqual({
      ...createTheme(null),
      tint: expect.any(Function),
    });
  });

  test("is a plain grey when the app has no colour", () => {
    const { r, g, b } = split(createTheme(null).background);
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(24);
  });
});

test("converts colours both ways", () => {
  for (const color of ["#b42335", "#2456d6", "#facc15", "#000000", "#ffffff"]) {
    expect(oklchToHex(hexToOklch(color))).toBe(color);
  }
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
});

function split(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return { r, g, b };
}
