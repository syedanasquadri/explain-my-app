import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { test as base, expect, type Page } from "@playwright/test";
import { renderPage } from "../../src/tour/page.js";
import { findStep, prepareTour } from "../../src/tour/prepare.js";
import type { TourForm } from "../../src/tour/schema.js";
import { createTheme } from "../../src/viewer/theme.js";
import { loadExample } from "../example-tour.js";

/** Opens a tour in the real page. Any error on the page fails the test. */
const test = base.extend<{ openTour: (tour: TourForm) => Promise<void> }>({
  openTour: async ({ page }, use, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(async (tour) => {
      const ready = await prepareTour(tour);
      const file = info.outputPath("tour.html");
      await writeFile(file, renderPage(await readFile("dist/viewer.html", "utf8"), ready));
      await page.goto(pathToFileURL(file).href);
    });
    expect(errors).toEqual([]);
  },
});

const currentStep = (page: Page) => page.locator('#progress [aria-current="step"]');

test("walks through all seven steps and starts again", async ({ page, openTour }) => {
  const tour = await loadExample("shelf");
  await openTour(tour);
  await expect(page.getByRole("heading")).toHaveText("What happens when you log in to Shelf?");

  await page.getByRole("button", { name: "Start" }).click();
  for (const [index, { explanation }] of tour.steps.entries()) {
    await expect(currentStep(page)).toHaveAccessibleName(new RegExp(`^Step ${index + 1}:`));
    await expect(page.getByText(explanation)).toBeVisible();
    if (index < 6) await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.getByRole("button", { name: "Watch again" }).click();
  await expect(page.getByRole("heading")).toHaveText("What happens when you log in to Shelf?");
});

test("stops a fake card, then accepts the real one", async ({ page, openTour }) => {
  await openTour(await loadExample("shelf"));
  await page.getByRole("button", { name: "Step 4:" }).click();
  await page.getByRole("button", { name: "Try a fake card" }).click();
  await expect(page.getByRole("heading")).toHaveText("The fake card is stopped");
  await page.getByRole("button", { name: "Show the code" }).click();
  await expect(page.locator(".highlighted")).toHaveCount(1);
  await expect(page.locator(".highlighted")).toContainText("401");
  await page.getByRole("button", { name: "Hide the code" }).click();

  await page.getByRole("button", { name: "Try the real card" }).click();
  await expect(page.getByRole("heading")).toHaveText("The server checks the card");
  await expect(page.getByRole("heading")).toBeFocused();
  await expect(page.getByText("ID token", { exact: true })).toHaveCSS("opacity", "1");
  await expect(page.getByText("Fake ID token")).toHaveCSS("opacity", "0");
});

test("fits a website that makes one key", async ({ page, openTour }) => {
  await openTour(await loadExample("potluck"));
  await page.getByRole("button", { name: "Step 6:" }).click();
  await expect(page.getByRole("heading")).toHaveText("The server makes you a key");
  await expect(page.getByText("Your browser", { exact: true })).toBeAttached();
  await expect(page.getByText(/^Key for/)).toHaveCount(1);
});

test("works with the arrow keys", async ({ page, openTour }) => {
  await openTour(await loadExample("shelf"));
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await expect(currentStep(page)).toHaveAccessibleName(/^Step 1:/);
});

test("fills the step's bar while it plays, until the next step", async ({ page, openTour }) => {
  const tour = await loadExample("shelf");
  findStep(tour, "tap").explanation = "You press the button.";
  await openTour(tour);
  const filled = () =>
    currentStep(page).evaluate((bar) => Number.parseFloat(bar.style.getPropertyValue("--filled")));

  await page.getByRole("button", { name: "Play the whole tour" }).click();
  await expect(currentStep(page)).toHaveAccessibleName(/^Step 1:/);
  // It starts nearly empty, then grows.
  expect(await filled()).toBeLessThan(50);
  const early = await filled();
  await expect.poll(filled).toBeGreaterThan(early + 10);
  await expect(currentStep(page)).toHaveAccessibleName(/^Step 2:/, { timeout: 15_000 });
  expect(await filled()).toBeLessThan(50);

  await page.getByRole("button", { name: "Pause the tour" }).click();
  expect(await filled()).toBeNaN();
});

test("pauses on the first step", async ({ page, openTour }) => {
  await openTour(await loadExample("shelf"));
  await page.getByRole("button", { name: "Play the whole tour" }).click();
  await expect(currentStep(page)).toHaveAccessibleName(/^Step 1:/);
  await page.getByRole("button", { name: "Pause the tour" }).click();
  // Longer than the tour would stay on this step.
  await page.waitForTimeout(16_000);
  await expect(currentStep(page)).toHaveAccessibleName(/^Step 1:/);
});

test("shows HTML in a tour as plain text", async ({ page, openTour }) => {
  const tour = await loadExample("shelf");
  findStep(tour, "tap").explanation =
    "<img src=x onerror=\"document.title='broken'\"> is shown as text";
  await openTour(tour);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("<img src=x")).toBeVisible();
  await expect(page).toHaveTitle("How login works in Shelf");
});

test("doesn't scroll sideways on a small phone", async ({ page, openTour }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openTour(await loadExample("shelf"));
  await page.getByRole("button", { name: "Step 6:" }).click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("shows the code only when asked", async ({ page, openTour }) => {
  await openTour(await loadExample("shelf"));
  const showCode = page.getByRole("button", { name: "Show the code" });
  await expect(showCode).toBeHidden();
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("pre")).toHaveCount(0);

  await showCode.click();
  await expect(page.locator("pre")).toContainText("GoogleSignin.signIn()");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator("pre")).toHaveCount(0);
});

test("opens a problem on request, and never blocks the next step", async ({ page, openTour }) => {
  await openTour(await loadExample("potluck"));
  const title = page.getByRole("heading");
  const next = page.getByRole("button", { name: "Next", exact: true });
  const problem = page.getByRole("button", { name: "See the problem" });
  await page.getByRole("button", { name: "2 problems found, starting at step 4" }).click();
  await expect(title).toHaveText("The server checks the card");

  await expect(next).toBeVisible();
  await problem.click();
  await expect(title).toHaveText("A card made for another app would work here");
  await expect(title).toBeFocused();
  await expect(problem).toBeHidden();
  await expect(page.getByText("Found by your AI")).toHaveCount(0);
  await page.getByRole("button", { name: "Close the problem" }).click();
  await expect(title).toHaveText("The server checks the card");

  // Skips the problem.
  await next.click();
  await expect(title).toHaveText("The database looks for you");
  await expect(problem).toBeHidden();

  await page.keyboard.press("ArrowRight");
  await problem.click();
  await expect(title).toHaveText("A stolen key can’t be switched off");
  await expect(page.locator("pre")).toContainText("jwt.sign");
  await expect(page.getByText("Found by your AI")).toBeVisible();
  await next.click();
  await expect(title).toHaveText("Your browser keeps the key");
});

test("goes through several problems on one step", async ({ page, openTour }) => {
  const tour = await loadExample("potluck");
  for (const warning of tour.warnings) warning.step = "check";
  await openTour(tour);
  const title = page.getByRole("heading");
  await page.getByRole("button", { name: "Step 4:" }).click();
  await page.getByRole("button", { name: "See the problem" }).click();
  await page.getByRole("button", { name: "See the next problem" }).click();
  await expect(title).toHaveText("A stolen key can’t be switched off");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(title).toHaveText("A card made for another app would work here");
});

test("still shows the problem after trying a fake card", async ({ page, openTour }) => {
  await openTour(await loadExample("potluck"));
  await page.getByRole("button", { name: "Step 4:" }).click();
  await page.getByRole("button", { name: "Try a fake card" }).click();
  await page.getByRole("button", { name: "See the problem" }).click();
  await expect(page.getByRole("heading")).toHaveText("A card made for another app would work here");
});

for (const device of ["phone", "browser"] as const) {
  test(`walks through an email login on a ${device}`, async ({ page, openTour }) => {
    const tour = await loadExample("tempo");
    tour.app.device = device;
    await openTour(tour);
    await expect(page.getByText("Follow the yellow note")).toBeVisible();
    await expect(page.locator("#progress button")).toHaveCount(6);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    for (const [index, { explanation }] of tour.steps.entries()) {
      await expect(page.getByText(explanation)).toBeVisible();
      if (index < 5) await page.getByRole("button", { name: "Next", exact: true }).click();
    }
    await expect(page.getByRole("heading")).toHaveText(`Your ${device} keeps the key`);
  });
}

test("stops a wrong password, then accepts the right one", async ({ page, openTour }) => {
  await openTour(await loadExample("tempo"));
  await page.getByRole("button", { name: "Step 4:" }).click();
  await page.getByRole("button", { name: "Try a wrong password" }).click();
  await expect(page.getByRole("heading")).toHaveText("The wrong password is stopped");
  await expect(page.getByText("Wrong password", { exact: true })).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Show the code" }).click();
  await expect(page.locator(".highlighted")).toContainText("401");
  await page.getByRole("button", { name: "Hide the code" }).click();

  await page.getByRole("button", { name: "Try the right password" }).click();
  await expect(page.getByRole("heading")).toHaveText("The server checks your password");
  await expect(page.getByText("You typed", { exact: true })).toHaveCSS("opacity", "1");
  await expect(page.getByText("Saved", { exact: true })).toHaveCSS("opacity", "1");
});

test("doesn't talk about scrambling if the app saves passwords as they are", async ({
  page,
  openTour,
}) => {
  const tour = await loadExample("tempo");
  tour.facts.passwordCheck = "plain";
  await openTour(tour);
  await page.getByRole("button", { name: "Step 4:" }).click();
  await expect(page.getByText("Hash:")).toHaveCount(0);
  await page.getByRole("button", { name: "Try a wrong password" }).click();
  await expect(page.getByText("It isn’t the same as the saved one")).toBeVisible();
});

test("doesn't invent an error number if the app answers with a page", async ({
  page,
  openTour,
}) => {
  const tour = await loadExample("tempo");
  tour.facts.rejection.status = 200;
  await openTour(tour);
  await page.getByRole("button", { name: "Step 4:" }).click();
  await page.getByRole("button", { name: "Try a wrong password" }).click();
  await expect(page.getByText("the app says the login didn’t work")).toBeVisible();
  await expect(page.getByText("error 200")).toHaveCount(0);
});

for (const [name, color, words] of [
  ["blue", "#2456d6", "yellow card"],
  ["yellow", "#facc15", "blue card"],
  ["black", "#000000", "yellow card"],
  ["no", null, "yellow card"],
] as const) {
  test(`draws an app with ${name} colour in its own colours`, async ({ page, openTour }) => {
    const tour = await loadExample("shelf");
    tour.color = color && { file: "app/login.tsx", line: 1, hex: color };
    await openTour(tour);
    await expect(page.getByText(words)).toBeVisible();
    const background = createTheme(color).background;
    const drawn = await page.evaluate(() =>
      document.documentElement.style.getPropertyValue("--background"),
    );
    expect(drawn).toBe(background);
  });
}
