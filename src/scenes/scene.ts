import type { StepId, TourForm, Warning } from "../tour/schema.js";

export interface StepCopy {
  title: string;
  word?: { term: string; meaning: string };
}

/** One kind of login: its steps, its fixed words and the problems we can find ourselves. */
export interface Scene {
  steps: StepId[];
  /** The facts that only this kind of login needs. */
  needs: (keyof TourForm["facts"])[];
  /** The part of the guide the AI reads about this scene. */
  guide: string;
  describeSteps(tour: TourForm): Partial<Record<StepId, StepCopy>>;
  findRisks(tour: TourForm): Warning[];
}
