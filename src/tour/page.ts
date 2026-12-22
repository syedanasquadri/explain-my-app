import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import type { ReadyTour } from "./schema.js";

const DATA_SLOT = "__TOUR_DATA__";

/** Puts the tour into the page. `<` is escaped so that code can't end the script tag early. */
export function renderPage(template: string, tour: ReadyTour): string {
  if (!template.includes(DATA_SLOT)) throw new Error("The page template has no place for data.");
  const data = JSON.stringify(tour).replaceAll("<", "\\u003c");
  return template.replace(DATA_SLOT, () => data);
}

/**
 * Saves the page in the person's home folder. A tour holds lines of their code,
 * so it stays out of the project, where it could be committed by accident.
 */
export async function savePage(html: string, tour: ReadyTour, projectPath: string) {
  const folder = process.env.EXPLAIN_MY_APP_DIR ?? path.join(homedir(), ".explain-my-app", "tours");
  await mkdir(folder, { recursive: true, mode: 0o700 });

  const slug =
    tour.app.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "app";
  const id = createHash("sha256").update(projectPath).digest("hex").slice(0, 8);
  const file = path.join(folder, `${slug}-${id}-${tour.login}-login.html`);
  await writeFile(file, html, { mode: 0o600 });
  return file;
}
