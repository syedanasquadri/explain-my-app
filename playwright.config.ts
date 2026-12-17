import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "test/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: {
    // Draws 3D without a graphics card, so tests also run on GitHub.
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
});
