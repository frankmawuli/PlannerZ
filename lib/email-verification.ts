import { createHash, randomBytes } from "node:crypto";
import nodemailer from "nodemailer";

import { env } from "./env";
import { logger } from "./logger";
import { prisma } from "./prisma";

const TTL_MS = 24 * 60 * 60 * 1000;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a fresh single-use token (only its hash is stored) and emails the link. Replaces older tokens. */
export async function sendVerificationEmail(email: string, name?: string | null) {
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
    prisma.verificationToken.create({ data: { identifier: email, token: hash(token), expires: new Date(Date.now() + TTL_MS) } }),
  ]);
  const link = `${env.APP_URL}/api/verify-email?${new URLSearchParams({ token, email })}`;

  if (!env.SMTP_URL) {
    // No mail server configured (local dev): print the link instead of sending.
    logger.warn({ email, link }, "SMTP_URL not set; verification link not emailed");
    return;
  }
  const greeting = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  await nodemailer.createTransport(env.SMTP_URL).sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: "Verify your PartyPlanner email",
    text: `${greeting}\n\nConfirm your email to finish creating your account:\n${link}\n\nThis link expires in 24 hours. If you didn't sign up, ignore this email.`,
    html: `<p>${greeting}</p><p>Confirm your email to finish creating your PartyPlanner account:</p><p><a href="${link}">Verify my email</a></p><p style="color:#666">This link expires in 24 hours. If you didn't sign up, ignore this email.</p>`,
  });
}

/** Marks the email verified if the token is valid and unexpired. Returns whether it succeeded. */
export async function consumeVerificationToken(email: string, token: string) {
  const row = await prisma.verificationToken.findUnique({ where: { identifier_token: { identifier: email, token: hash(token) } } });
  if (!row) return false;
  await prisma.verificationToken.delete({ where: { identifier_token: { identifier: email, token: row.token } } }).catch(() => null);
  if (row.expires < new Date()) return false;
  await prisma.user.update({ where: { email }, data: { emailVerified: new Date() } });
  return true;
}
