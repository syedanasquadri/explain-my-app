import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { db } from "./db.js";

const google = new OAuth2Client();

export async function login(request, response) {
  let person;
  try {
    // This forgets to pass an audience, so the tour can show what that means.
    const ticket = await google.verifyIdToken({ idToken: request.body.credential });
    person = ticket.getPayload();
  } catch {
    return response.status(403).send("Sign-in failed");
  }

  const [user] = await db.query(
    `INSERT INTO guests (google_id, full_name) VALUES ($1, $2)
     ON CONFLICT (google_id) DO UPDATE SET full_name = $2 RETURNING id`,
    [person.sub, person.name],
  );

  const key = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  response.cookie("session", key, { httpOnly: true, secure: true, sameSite: "lax" });
  response.sendStatus(204);
}
