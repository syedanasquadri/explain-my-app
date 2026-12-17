import { OAuth2Client } from "google-auth-library";
import { db } from "./db";
import { makeKeys } from "./keys";

const google = new OAuth2Client();

export async function signInWithGoogle(idToken: string) {
  const card = await checkCard(idToken);

  let user = await db.user.findUnique({
    where: { googleId: card.sub },
  });
  const isNew = !user;

  if (!user) {
    user = await db.user.create({
      data: { googleId: card.sub, name: card.name },
    });
  }

  return { ...(await makeKeys(user.id)), isNew };
}

async function checkCard(idToken: string) {
  try {
    const ticket = await google.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    return ticket.getPayload()!;
  } catch {
    throw new HttpError(401, "This ID isn't valid.");
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
