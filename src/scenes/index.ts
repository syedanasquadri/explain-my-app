import type { LoginKind } from "../tour/schema.js";
import { emailLogin } from "./email-login.js";
import { googleSignIn } from "./google-sign-in.js";
import type { Scene } from "./scene.js";

export const scenes: Record<LoginKind, Scene> = { google: googleSignIn, email: emailLogin };

/** What the AI reads before it makes a tour. */
export const tourGuide = `# How to make a login tour

## 1. Find the login code
Search before you read. Look for words such as "signIn", "login", "idToken", "password", "bcrypt",
"jwt" and "session", then open only the files that match. Follow what they import until you have seen
the whole login, including middleware on the login route. Don't read files that have nothing to do
with it.

## 2. Choose the tour
There are two: "google" and "email". If the app has both logins and the person didn't say which one
they mean, ask. You can make one tour for each.

If neither fits, do not call create_tour. Tell the person there is no tour for their kind of login
yet, and explain it in words instead. Neither fits when another service checks who the person is,
such as Firebase, Supabase, Clerk, Auth0 or most Auth.js (NextAuth) logins. Never bend the facts to fit a tour.

${googleSignIn.guide}

${emailLogin.guide}

## 3. Fill in the form
- For each step, give the real lines that do it. Read line numbers from the files; do not guess them.
  create_tour refuses files and lines that don't exist.
- If the app and the server are in separate folders, pass both in "folders".
- accessKey and refreshKey: how long they last. refreshKey is null if there is only one key.
  refreshKey.stored is "scrambled" only if the key is hashed before it is saved.
- userFields: the column names as the database has them. Leave out the password column.
- tagline and homeTitle: take them from the README, the login page or the page after login.
- The form has length limits, such as 32 characters for the tagline and 12 for how long a key lasts.
- rejection: the status really sent for a refused login, and its line. That line must be in the "check"
  step's code.
- color: the tour is drawn in the app's own colour. Look in the Tailwind config, CSS variables, theme
  file or the main button's styles. Send the brand or main button colour, not a grey, black or white
  one if there is a choice. Send null if the app has no clear colour.

## 4. Look for problems
While you read, look for real security problems in this login. Add a warning for each one, with the
line that causes it.
- Only report what you can see in the code. If another file could already handle it, read that file.
- Leave out style, speed and "nice to have" ideas. No warnings is a good result.
- Leave out a refresh key saved as plain text, and secrets on lines you show in a step. The tour
  already warns about those.
- Do report a secret anywhere else in the login, including a backup used when a setting is missing,
  and a single key or session ID that the database saves unhashed.
- Write the title and risk for a beginner. Never include a password or key.

## 5. Write each explanation
- Write for someone who has never learned to code.
- Use 1 to 4 short sentences. Explain a technical word the first time, or leave it out.
- Say what this app's code does, not what apps usually do. Name the app.
- Keep problems out of the explanations. They have their own place in the tour.

After create_tour, tell the person what it says about where the tour is, and repeat the problems it
returned in simple words.`;
