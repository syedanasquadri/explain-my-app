import type { ReadyTour } from "../tour/schema.js";
import { find } from "./dom.js";
import { createTheme } from "./theme.js";

/** The one tour this page shows, and the colours it is drawn in. */
export const tour = JSON.parse(find("#tour").textContent ?? "") as ReadyTour;
export const theme = createTheme(tour.color);
