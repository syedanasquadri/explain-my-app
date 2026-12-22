import type { GoogleSignInTour, StepId } from "../tour/schema.js";

interface StepCopy {
  title: string;
  word?: { term: string; meaning: string };
}

/** The fixed words of the scene. The AI writes the explanation that goes with each step. */
export function describeSteps(tour: GoogleSignInTour): Record<StepId, StepCopy> {
  const phone = tour.app.device === "phone";
  const twoKeys = tour.facts.refreshKey !== null;

  return {
    tap: {
      title: phone ? "You tap the button" : "You click the button",
    },
    card: {
      title: "Google gives you an ID card",
      word: { term: "ID token", meaning: "The digital ID card Google hands to the app." },
    },
    send: {
      title: "The app sends the card to the server",
      word: {
        term: "API request",
        meaning: "A message from the app asking the server to do something.",
      },
    },
    check: { title: "The server checks the card" },
    lookup: {
      title: "The database looks for you",
      word: {
        term: "Database query",
        meaning: "A question the server asks the database, such as “do we know this person?”",
      },
    },
    keys: {
      title: twoKeys ? "The server makes you two keys" : "The server makes you a key",
      word:
        tour.facts.refreshKey?.stored === "scrambled"
          ? {
              term: "Hash",
              meaning: "A scrambled copy that can be compared, but not turned back into the key.",
            }
          : {
              term: "Session",
              meaning: "The time you stay signed in, without proving who you are again.",
            },
    },
    keep: {
      title: `Your ${phone ? "phone" : "browser"} keeps the ${twoKeys ? "keys" : "key"}`,
    },
  };
}

/** What the AI reads before it makes a tour. */
export const googleSignInGuide = `# Tour: Google sign-in

Use this when the person wants to understand how "Continue with Google" works in their app.

## First, check that it fits
The scene shows this flow:
1. The app opens Google sign-in and receives an ID token.
2. The app sends the ID token to its own server.
3. The server verifies it, finds or creates a user, and makes its own session keys.

Read the code before you decide. If the app works another way (email and password, NextAuth or
Auth.js, Firebase, Supabase, Clerk, or a redirect where the server exchanges a code), do not call
create_tour. Tell the person there is no scene for their kind of login yet, and explain their
login in words instead. Never bend the facts to fit the scene.

## Then, find the code
For each of the 7 steps, find the real lines that do it. Read the files to get line numbers; do not
guess them. create_tour refuses files and lines that don't exist.
If the app and the server are in separate folders, pass both in "folders".

## Facts to read from the code
- checksAudience: true only if the server passes an audience (client ID) when it verifies.
- accessKey and refreshKey: how long they last. refreshKey is null if there is only one key.
- refreshKey.stored: "scrambled" only if the key is hashed before it is saved.
- userFields: real column names from the users table.
- rejection: the status and line for a bad ID token.

## Find the app's main colour
The tour is drawn in the app's own colour. Look in the Tailwind config, CSS variables, theme file or
the main button's styles. Send the brand or main button colour, not a grey, black or white one if
there is a choice. Give the line that sets it. Send null if the app has no clear colour.

## Look for problems
While you read, look for real security problems in this login, such as matching people by email
without checking that Google verified it. For each one, add a warning with the line that causes it.
- Only report what you can see in the code. If another file could already handle it, read that file.
- Leave out style, speed and "nice to have" ideas. No warnings is a good result.
- Leave out a missing audience check, a refresh key saved as plain text and secrets in the shown
  code. The tour already warns about those.
- Write the title and risk for a beginner. Never include a password or key.

## How to write each explanation
- Write for someone who has never learned to code.
- Use 1 to 4 short sentences. Explain a technical word the first time, or leave it out.
- Say what this app's code does, not what apps usually do. Name the app.
- Call the ID token "the card" and session tokens "keys", to match the scene.
- Keep problems out of the explanations. They have their own place in the tour.

After create_tour, tell the person the tour is open and repeat the problems it returned in simple
words.`;
