// Records a tour as a GIF for the README. Needs ffmpeg.
// Usage: node scripts/record.mjs <tour.html> <output.gif>
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Usage: node scripts/record.mjs <tour.html> <output.gif>");

const FRAMES_PER_SECOND = 10;
const STEPS = 5;
const HOLD_FRAMES = 12;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1120, height: 660 },
  reducedMotion: "reduce",
  colorScheme: "light",
});
await page.goto(pathToFileURL(path.resolve(input)).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);

const frames = await mkdtemp(path.join(tmpdir(), "tour-frames-"));
let count = 0;
async function capture() {
  const name = `${String(count++).padStart(4, "0")}.jpg`;
  await page.screenshot({ path: path.join(frames, name), type: "jpeg", quality: 92 });
}
const showMoment = (seconds) =>
  page.evaluate((time) => {
    window.explainMyApp.story.seek(time);
    window.explainMyApp.stage.draw();
  }, seconds);

for (let frame = 0; frame < HOLD_FRAMES; frame++) await capture();
for (let step = 1; step <= STEPS; step++) {
  await page.locator(`#progress button:nth-child(${step})`).click();
  await page.mouse.move(0, 0);
  const [start, end] = await page.evaluate(
    (number) => [number - 1, number].map(window.explainMyApp.story.endsAt),
    step,
  );
  for (let time = start; time < end; time += 1 / FRAMES_PER_SECOND) {
    await showMoment(time);
    await capture();
  }
  await showMoment(end);
  for (let frame = 0; frame < HOLD_FRAMES; frame++) await capture();
}
await browser.close();

const palette =
  "scale=840:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none:diff_mode=rectangle";
execFileSync(
  "ffmpeg",
  ["-y", "-loglevel", "error", "-framerate", String(FRAMES_PER_SECOND)].concat([
    "-i",
    path.join(frames, "%04d.jpg"),
    "-filter_complex",
    palette,
    output,
  ]),
);
await rm(frames, { recursive: true });
console.log(`Recorded ${count} frames to ${output}`);
