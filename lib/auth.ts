import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { loginSchema } from "./auth-schemas";
import { HttpError } from "./http";
import { verifyPassword } from "./password";
import { prisma } from "./prisma";

export class EmailNotVerified extends CredentialsSignin {
  code = "email_not_verified";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Google,
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (raw) => {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
        const ok = await verifyPassword(parsed.data.password, user?.passwordHash);
        if (!user || !ok) return null;
        if (!user.emailVerified) throw new EmailNotVerified(); // only after the password matched, so this leaks nothing
        return { id: user.id, email: user.email, name: user.name, image: user.image };
      },
    }),
  ],
  // Auth.js only supports the Credentials provider with JWT sessions, so we use JWTs for everyone.
  // The adapter still stores users and Google accounts in the database.
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    session: ({ session, token }) => {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new HttpError(401, "Authentication required");
  return { id: session.user.id, email: session.user.email ?? null };
}

export async function requireAdmin() {
  const user = await requireUser();
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } });
  if (row?.role !== "admin") throw new HttpError(403, "Admin access required");
  return user;
}

/** Returns the signed-in user id, or null for anonymous visitors (public endpoints). */
export async function optionalUserId() {
  const session = await auth();
  return session?.user?.id ?? null;
}
