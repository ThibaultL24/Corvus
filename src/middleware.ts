// src/middleware.ts
export { auth as middleware } from "@/auth";

export const config = {
  matcher: ["/admin", "/admin/((?!login).*)", "/api/admin/:path*"],
};
