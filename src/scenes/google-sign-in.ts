import type { Scene } from "./scene.js";
import { describeKeys, findKeyRisks, LOOKUP_WORD, SEND_WORD } from "./shared.js";

export const googleSignIn: Scene = {
  steps: ["tap", "card", "send", "check", "lookup", "keys", "keep"],
  needs: ["checksAudience"],

  guide: `## login: "google"
Fits when the app opens Google sign-in and receives an ID token, sends it to its own server, and the
server verifies it, finds or creates a user, and makes its own session keys. It does not fit a
redirect where the server exchanges a code.

Steps:
- tap: the app opens Google's sign-in.
- card: the app receives the ID token from Google.
- send: the app sends the ID token to its own server.
- check: the server verifies the ID token and rejects bad ones.
- lookup: the server finds or creates the user in the database.
- keys: the server creates the session keys.
- keep: the app stores the keys and moves on.

Facts: checksAudience is true only if the server passes an audience (client ID) when it verifies.
Words: call the ID token "the card" and session tokens "keys", to match the scene.
Look for: matching people by email without checking that Google verified it.
Leave out: a missing audience check. The tour already warns about it.`,

  describeSteps: (tour) => ({
    tap: { title: tour.app.device === "phone" ? "You tap the button" : "You click the button" },
    card: {
      title: "Google gives you an ID card",
      word: { term: "ID token", meaning: "The digital ID card Google hands to the app." },
    },
    send: { title: "The app sends the card to the server", word: SEND_WORD },
    check: { title: "The server checks the card" },
    lookup: { title: "The database looks for you", word: LOOKUP_WORD },
    ...describeKeys(tour),
  }),

  findRisks: (tour) => [
    ...(tour.facts.checksAudience
      ? []
      : [
          {
            step: "check" as const,
            title: "A card made for another app would work here",
            risk: `The server doesn't check that the ID token was made for ${tour.app.name}. A token made for a different app could be used to sign in here.`,
            fix: "Pass the app's client ID as the audience when verifying.",
            foundBy: "tool" as const,
          },
        ]),
    ...findKeyRisks(tour),
  ],
};
