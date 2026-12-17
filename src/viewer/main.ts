import type { ReadyTour } from "../tour/schema.js";
import { find } from "./dom.js";
import { createPlayer } from "./player.js";
import { createStage } from "./scene/stage.js";
import { createStory } from "./scene/story.js";

const tour = JSON.parse(find("#tour").textContent ?? "") as ReadyTour;
document.title = `How login works in ${tour.app.name}`;

const stage = createStage(find("#stage"), find("#labels"));
const story = createStory(stage, tour);
createPlayer(tour, story);

// Lets scripts/record.mjs step through the animation frame by frame.
Object.assign(window, { explainMyApp: { story, stage } });
