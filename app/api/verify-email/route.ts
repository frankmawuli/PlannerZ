import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { consumeVerificationToken } from "@/lib/email-verification";

/** Link target from the verification email. */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const email = p.get("email")?.trim().toLowerCase();
  const token = p.get("token");
  const ok = !!email && !!token && (await consumeVerificationToken(email, token));
  const dest = ok ? "/login?verified=1" : `/verify-email?${new URLSearchParams({ email: email ?? "", invalid: "1" })}`;
  return NextResponse.redirect(new URL(dest, env.APP_URL));
}
