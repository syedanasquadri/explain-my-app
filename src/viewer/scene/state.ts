/**
 * What the drawn screens show right now. The animation sets it, so it is also
 * correct when the story runs backwards or jumps.
 */
export interface SceneState {
  screen: "login" | "waiting" | "home";
  pressed: boolean;
  /** How many checks on the card are done. */
  checked: number;
  rejected: boolean;
}

export const createState = (): SceneState => ({
  screen: "login",
  pressed: false,
  checked: 0,
  rejected: false,
});

/** A short text that changes whenever the screens need drawing again. */
export const describeState = ({ screen, pressed, checked, rejected }: SceneState) =>
  [screen, pressed, checked, rejected].join();
