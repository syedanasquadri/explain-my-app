import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import { db } from "./db";

const DAY = 24 * 60 * 60 * 1000;

export async function makeKeys(userId: number) {
  const accessToken = jwt.sign({ userId }, process.env.JWT_SECRET!, {
    expiresIn: "15m",
  });

  const refreshToken = randomBytes(32).toString("hex");
  const scrambled = createHash("sha256").update(refreshToken).digest("hex");

  await db.session.create({
    data: {
      userId,
      tokenHash: scrambled,
      expiresAt: new Date(Date.now() + 30 * DAY),
    },
  });

  return { accessToken, refreshToken };
}
