import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

const DEMO_COOKIE = "stable_demo";

export async function proxy(request: NextRequest) {
  const session = await auth();
  const isDemoLink = request.nextUrl.pathname === "/demo";
  const inDemo = request.cookies.get(DEMO_COOKIE)?.value === "1";

  if (session?.user) {
    // A signed-in owner must never be in demo mode: entries would be kept only
    // in the browser tab and lost.
    const response = isDemoLink
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
    if (inDemo) response.cookies.delete(DEMO_COOKIE);
    return response;
  }

  if (isDemoLink) {
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.set(DEMO_COOKIE, "1", { path: "/", sameSite: "lax" });
    return response;
  }

  if (!inDemo) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
}

export const config = {
  matcher: ["/((?!signin|register|api|_next/static|_next/image|favicon.ico|.*\\.jpg$).*)"]
};
