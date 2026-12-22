import type { LoginKind, ReadyTour } from "../tour/schema.js";

interface Words {
  /** The opening text. `color` is the colour of the thing to follow. */
  intro: (tour: ReadyTour, color: string) => string;
  fake: { try: string; title: string; text: (tour: ReadyTour) => string; undo: string };
  madeUp: string;
}

/** Some apps answer with a page or a message instead of an error status. */
const refuses = ({ rejection }: ReadyTour["facts"]) =>
  rejection.status >= 400
    ? `The server refuses it and sends back error ${rejection.status}.`
    : "The server refuses it, and the app says the login didn’t work.";

/** The words on the card that belong to one kind of login, rather than to a step. */
export const WORDS: Record<LoginKind, Words> = {
  google: {
    intro: (_, color) =>
      `You press one button, and four things do a small job. Follow the ${color} card to see how.`,
    fake: {
      try: "Try a fake card",
      title: "The fake card is stopped",
      text: ({ facts }) => `It has your name on it, but Google never signed it. ${refuses(facts)}`,
      undo: "Try the real card",
    },
    madeUp: "The cards, keys and codes in the scene are drawings, not real ones.",
  },
  email: {
    intro: ({ app }, color) =>
      `Your ${app.device}, a server and a database work together to check it’s you. Follow the ${color} note to see how.`,
    fake: {
      try: "Try a wrong password",
      title: "The wrong password is stopped",
      text: ({ facts }) =>
        `${facts.passwordCheck === "plain" ? "It isn’t the same as the saved one" : "Scrambled, it looks nothing like the saved copy"}. ${refuses(facts)}`,
      undo: "Try the right password",
    },
    madeUp: "The email, passwords and keys in the scene are made up.",
  },
};
