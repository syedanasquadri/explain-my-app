import { createHash, randomBytes } from "node:crypto";
import { db } from "./db.js";

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

export async function startSession(response, runnerId) {
  const id = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + THIRTY_DAYS);
  await db.session.create({ data: { idHash: scramble(id), runnerId, expiresAt } });

  response.cookie("session", id, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    expires: expiresAt,
  });
}

const scramble = (id) => createHash("sha256").update(id).digest("hex");
