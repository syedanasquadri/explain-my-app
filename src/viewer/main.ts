import { theme, tour } from "./data.js";
import { find } from "./dom.js";
import { createPlayer } from "./player.js";
import { createStage } from "./scene/stage.js";
import { createStory } from "./scene/story.js";
import { applyTheme } from "./theme.js";

document.title = `How login works in ${tour.app.name}`;
applyTheme(theme, document.documentElement);

const stage = createStage(find("#stage"), find("#labels"), find("#panel"));
const story = createStory(stage, tour);
createPlayer(tour, story);

// Lets scripts/record.mjs step through the animation frame by frame.
Object.assign(window, { explainMyApp: { story, stage } });
