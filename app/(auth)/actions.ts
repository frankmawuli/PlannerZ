"use server";

import { Prisma } from "@/generated/prisma/client";
import { AuthError } from "next-auth";
import { headers } from "next/headers";

import { redirect } from "next/navigation";

import { signIn } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email-verification";
import { loginSchema, signupSchema, type AuthFormState } from "@/lib/auth-schemas";
import { HttpError } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { enforceAuthLimit } from "@/lib/rate-limit";

const HOME = "/dashboard";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

function str(form: FormData, key: string) {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
}

function firstErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    out[k] ??= i.message;
  }
  return out;
}

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const values = { email: str(form, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: str(form, "password") });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues), values };

  try {
    await enforceAuthLimit(`login:${parsed.data.email}:${await clientIp()}`);
    await signIn("credentials", { ...parsed.data, redirectTo: HOME });
  } catch (error) {
    if (error instanceof HttpError) return { error: error.message, values };
    if (error instanceof AuthError) {
      if ((error as AuthError & { code?: string }).code === "email_not_verified") {
        redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}&needed=1`);
      }
      return { error: "That email and password don't match. Try again?", values };
    }
    throw error; // redirects must propagate
  }
  return {};
}

export async function signupAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const values = {
    fullName: str(form, "fullName"),
    email: str(form, "email"),
    dateOfBirth: str(form, "dateOfBirth"),
  };
  const parsed = signupSchema.safeParse({
    ...values,
    password: str(form, "password"),
    confirmPassword: str(form, "confirmPassword"),
  });
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues), values };

  const { fullName, email, password, dateOfBirth } = parsed.data;

  try {
    await enforceAuthLimit(`signup:${await clientIp()}`);
    const passwordHash = await hashPassword(password);
    await prisma.user.create({
      data: { name: fullName, email, passwordHash, dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`) },
    });
  } catch (error) {
    if (error instanceof HttpError) return { error: error.message, values };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { fieldErrors: { email: "An account with this email already exists. Try logging in." }, values };
    }
    throw error;
  }

  try {
    await sendVerificationEmail(email, fullName);
  } catch {
    // Account exists; the user can request another email from the verify page.
  }
  redirect(`/verify-email?email=${encodeURIComponent(email)}`);
}

export async function resendVerificationAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = str(form, "email").trim().toLowerCase();
  try {
    await enforceAuthLimit(`resend:${email}:${await clientIp()}`);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && user.passwordHash && !user.emailVerified) await sendVerificationEmail(email, user.name);
  } catch (error) {
    if (error instanceof HttpError) return { error: error.message };
    return { error: "We couldn't send the email. Please try again shortly." };
  }
  // Same answer whether or not the account exists.
  return { values: { sent: "1" } };
}

export async function googleAction() {
  await signIn("google", { redirectTo: HOME });
}
