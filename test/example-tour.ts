import { readFile } from "node:fs/promises";
import path from "node:path";
import { type TourForm, tourForm } from "../src/tour/schema.js";

/** Loads an example tour with the absolute paths a real one would have. */
export async function loadExample(name: "shelf" | "potluck" | "tempo"): Promise<TourForm> {
  const folder = path.resolve("examples", name);
  const tour = tourForm.parse(JSON.parse(await readFile(path.join(folder, "tour.json"), "utf8")));
  for (const part of tour.folders) part.path = path.resolve(folder, part.path);
  return tour;
}
