import type { Warning } from "../tour/schema.js";
import type { Scene } from "./scene.js";
import { describeKeys, findKeyRisks, LOOKUP_WORD, SEND_WORD } from "./shared.js";

export const emailLogin: Scene = {
  steps: ["type", "send", "lookup", "check", "keys", "keep"],
  needs: ["passwordCheck", "limitsAttempts"],

  guide: `## login: "email"
Fits when the person types an email and password, the app sends them to its own server, and the
server finds the user, compares the password and makes its own session or keys. The tour shows
logging in, not signing up. It does not fit usernames, magic links or one-time codes.

Steps:
- type: the login form reads the email and password.
- send: the app sends them to its own server.
- lookup: the server finds the user by email.
- check: the server compares the password and refuses a wrong one.
- keys: the server creates the session or keys.
- keep: the app or browser stores them and moves on.

Facts:
- passwordCheck: "slow-hash" for bcrypt, scrypt, argon2 or PBKDF2. "fast-hash" for MD5 or SHA
  without one of those. "plain" if the password is saved readable or only encrypted.
- limitsAttempts: read the route's middleware before you say false.
- accessKey: for a session cookie, how long the session lasts, with refreshKey null.
Words: say "scrambled" for hashed, and "keys" for sessions and tokens, to match the scene.
Look for: an answer that reveals which emails have an account.
Leave out: how passwords are saved and a missing limit on attempts. The tour already warns about
them.`,

  describeSteps: (tour) => ({
    type: { title: "You type your email and password" },
    send: { title: "The app sends them to the server", word: SEND_WORD },
    lookup: { title: "The database looks for your email", word: LOOKUP_WORD },
    check: {
      title: "The server checks your password",
      word:
        tour.facts.passwordCheck === "plain"
          ? undefined
          : {
              term: "Hash",
              meaning:
                "A scrambled copy that can be compared, but not turned back into the password.",
            },
    },
    ...describeKeys(tour),
  }),

  findRisks(tour) {
    const { passwordCheck, limitsAttempts } = tour.facts;
    const risks: Warning[] = [];
    if (passwordCheck === "plain") {
      risks.push({
        step: "check",
        title: "Passwords can be read from the database",
        risk: `${tour.app.name} doesn't scramble passwords for good before saving them. Anyone who gets into the database could read them, and try them on people's other accounts.`,
        fix: "Save a hash made with bcrypt, scrypt or argon2, and ask people to set a new password.",
        foundBy: "tool",
      });
    }
    if (passwordCheck === "fast-hash") {
      risks.push({
        step: "check",
        title: "Stolen passwords would be quick to guess",
        risk: "Passwords are scrambled with a fast method. Someone who copies the database could try billions of guesses a second until they match.",
        fix: "Use bcrypt, scrypt or argon2, which are slow on purpose.",
        foundBy: "tool",
      });
    }
    if (!limitsAttempts) {
      risks.push({
        step: "check",
        title: "Someone could keep guessing passwords",
        risk: "This code doesn't limit how often someone can try. Unless your hosting does, a program could guess thousands of passwords for one account.",
        fix: "Add a rate limit to the login route, for example a few tries per minute.",
        foundBy: "tool",
      });
    }
    return [...risks, ...findKeyRisks(tour)];
  },
};
