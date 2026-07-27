// src/auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { NextResponse } from "next/server";

import { verifyPassword } from "@/lib/auth/password";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = String(credentials?.email ?? "").toLowerCase().trim();
        const password = String(credentials?.password ?? "");
        const adminEmail = (process.env.ADMIN_EMAIL ?? "").toLowerCase().trim();
        const passwordHash = process.env.ADMIN_PASSWORD_HASH ?? "";

        if (!email || !password || !adminEmail || !passwordHash) return null;
        if (email !== adminEmail) return null;
        if (!(await verifyPassword(password, passwordHash))) return null;

        return { id: "admin", email: adminEmail, name: "Admin" };
      },
    }),
  ],
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt" },
  trustHost: true,
  callbacks: {
    authorized({ auth: session, request }) {
      const path = request.nextUrl.pathname;

      if (path === "/admin/login" || path === "/admin/login/") return true;
      if (path.startsWith("/api/admin")) {
        if (session) return true;
        return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
      }
      if (path.startsWith("/admin")) return Boolean(session);
      return true;
    },
  },
});
