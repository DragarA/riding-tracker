import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const providers = [
  Credentials({
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" }
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials.password) return null;

      // Registration stores emails in lowercase.
      const email = String(credentials.email).trim();
      const user =
        (await prisma.user.findUnique({ where: { email: email.toLowerCase() } })) ??
        (await prisma.user.findUnique({ where: { email } }));

      if (!user?.passwordHash) return null;

      const isValid = await bcrypt.compare(
        credentials.password as string,
        user.passwordHash
      );
      if (!isValid) return null;

      return { id: user.id, name: user.name, email: user.email };
    }
  }),
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [Google({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET
      })]
    : [])
];

const allowedEmails = (process.env.ALLOWED_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const hasOAuthProvider = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Only use adapter if OAuth providers are configured (credentials doesn't need it)
  ...(hasOAuthProvider ? { adapter: PrismaAdapter(prisma) } : {}),
  session: { strategy: "jwt" },
  providers,
  pages: { signIn: "/signin" },
  logger: {
    error: (error) => {
      // Suppress expected CredentialsSignin errors (invalid login attempts)
      if ((error as { type?: string }).type === "CredentialsSignin") return;
      console.error(error);
    }
  },
  callbacks: {
    // Every account has full access, so Google sign-in needs an explicit list.
    signIn({ account, profile }) {
      if (account?.provider !== "google") return true;
      const email = profile?.email?.toLowerCase();
      return Boolean(email && profile?.email_verified && allowedEmails.includes(email));
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    }
  }
});
