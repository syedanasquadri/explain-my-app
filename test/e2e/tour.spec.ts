import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { test as base, expect } from "@playwright/test";
import { renderPage } from "../../src/tour/page.js";
import { prepareTour } from "../../src/tour/prepare.js";
import type { GoogleSignInTour } from "../../src/tour/schema.js";
import { loadExample } from "../example-tour.js";

/** Opens a tour in the real page. Any error on the page fails the test. */
const test = base.extend<{ openTour: (tour: GoogleSignInTour) => Promise<void> }>({
  openTour: async ({ page }, use, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(async (tour) => {
      const { ready } = await prepareTour(tour);
      const file = info.outputPath("tour.html");
      await writeFile(file, renderPage(await readFile("dist/viewer.html", "utf8"), ready));
      await page.goto(pathToFileURL(file).href);
    });
    expect(errors).toEqual([]);
  },
});

test("walks through all seven steps and starts again", async ({ page, openTour }) => {
  const tour = await loadExample("shelf");
  await openTour(tour);
  await expect(page.getByRole("heading")).toHaveText("What happens when you log in to Shelf?");

  await page.getByRole("button", { name: "Start" }).click();
  for (const [index, { explanation }] of Object.values(tour.steps).entries()) {
    await expect(page.getByText(`Step ${index + 1} of 7`)).toBeVisible();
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
  await expect(page.locator(".highlighted")).toContainText("401");

  await page.getByRole("button", { name: "Try the real card" }).click();
  await expect(page.getByRole("heading")).toHaveText("The server checks the card");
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
  await expect(page.getByText("Step 1 of 7")).toBeVisible();
});

test("shows HTML in a tour as plain text", async ({ page, openTour }) => {
  const tour = await loadExample("shelf");
  tour.steps.tap.explanation = "<img src=x onerror=\"document.title='broken'\"> is shown as text";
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
