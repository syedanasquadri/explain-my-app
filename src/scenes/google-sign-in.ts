import type { GoogleSignInTour, StepId } from "../tour/schema.js";

type Device = GoogleSignInTour["app"]["device"];

interface StepCopy {
  title: string;
  place: string;
  word?: { term: string; meaning: string };
}

/** The fixed words of the scene. The AI writes the explanation that goes with each step. */
export function describeSteps(tour: GoogleSignInTour): Record<StepId, StepCopy> {
  const device = deviceName(tour.app.device);
  const twoKeys = tour.facts.refreshKey !== null;

  return {
    tap: {
      title: tour.app.device === "phone" ? "You tap the button" : "You click the button",
      place: device.place,
    },
    card: {
      title: "Google gives you an ID card",
      place: "At Google",
      word: { term: "ID token", meaning: "The digital ID card Google hands to the app." },
    },
    send: {
      title: "The app sends the card to the server",
      place: `${device.noun} to server`,
      word: {
        term: "API request",
        meaning: "A message from the app asking the server to do something.",
      },
    },
    check: { title: "The server checks the card", place: "On the server" },
    lookup: {
      title: "The database looks for you",
      place: "In the database",
      word: {
        term: "Database query",
        meaning: "A question the server asks the database, such as “do we know this person?”",
      },
    },
    keys: {
      title: twoKeys ? "The server makes you two keys" : "The server makes you a key",
      place: twoKeys ? "Server to database" : "On the server",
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
      title: `Your ${device.noun.toLowerCase()} keeps the ${twoKeys ? "keys" : "key"}`,
      place: `Back ${device.place.toLowerCase()}`,
    },
  };
}

function deviceName(device: Device) {
  return device === "phone"
    ? { noun: "Phone", place: "On your phone" }
    : { noun: "Browser", place: "In your browser" };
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

## How to write each explanation
- Write for someone who has never learned to code.
- Use 1 to 4 short sentences. Explain a technical word the first time, or leave it out.
- Say what this app's code does, not what apps usually do. Name the app.
- Call the ID token "the card" and session tokens "keys", to match the scene.
- If the code does something risky or is missing a check, say so plainly.

After create_tour, tell the person the tour is open and repeat any warnings it returned in simple
words.`;
