import bcrypt from "bcrypt";
import { db } from "./db.js";
import { startSession } from "./session.js";

// This has no limit on tries, and says when an email has no account.
// Both are on purpose, so the tour can show what they mean.
export async function login(request, response) {
  const { email, password } = request.body;

  const runner = await db.runner.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!runner) {
    return response.status(404).send("No account has this email.");
  }

  const matches = await bcrypt.compare(password, runner.passwordHash);
  if (!matches) {
    return response.status(401).send("Wrong password.");
  }

  await startSession(response, runner.id);
  response.sendStatus(204);
}
