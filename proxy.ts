import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/demo") {
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.set("stable_demo", "1", { path: "/", sameSite: "lax" });
    return response;
  }

  if (request.cookies.get("stable_demo")?.value === "1") {
    return NextResponse.next();
  }

  const session = await auth();

  if (!session?.user) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }
}

export const config = {
  matcher: ["/((?!signin|register|api|_next/static|_next/image|favicon.ico).*)"]
};
