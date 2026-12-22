/**
 * What the drawn screens show right now. The animation sets it, so it is also
 * correct when the story runs backwards or jumps.
 */
export interface SceneState {
  screen: "login" | "waiting" | "home";
  /** How many characters are in the login form, from 0 to FULLY_TYPED. */
  typed: number;
  pressed: boolean;
  /** Whether the typed password has been scrambled. */
  scrambled: boolean;
  /** How many checks on the card are done. */
  checked: number;
  rejected: boolean;
}

/** What the person types in the scene. It is made up. */
export const TYPED_EMAIL = "you@example.com";
export const PASSWORD_LENGTH = 8;
export const FULLY_TYPED = TYPED_EMAIL.length + PASSWORD_LENGTH;

export const createState = (): SceneState => ({
  screen: "login",
  typed: 0,
  pressed: false,
  scrambled: false,
  checked: 0,
  rejected: false,
});

/** A short text that changes whenever the screens need drawing again. */
export const describeState = (state: SceneState) =>
  [
    state.screen,
    Math.floor(state.typed),
    state.pressed,
    state.scrambled,
    state.checked,
    state.rejected,
  ].join();
