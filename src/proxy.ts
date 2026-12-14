
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE = "crumpet_session";

const PUBLIC_PATHS = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isPublicPath = PUBLIC_PATHS.includes(pathname);
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  let authenticated = false;

  if (token) {
    try {
      const secret = process.env.AUTH_SECRET;

      if (!secret || secret.length < 32) {
        throw new Error("AUTH_SECRET is missing or invalid.");
      }

      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(secret),
        { algorithms: ["HS256"] },
      );

      authenticated =
        typeof payload.sub === "string" &&
        typeof payload.workspaceId === "string";
    } catch {
      authenticated = false;
    }
  }

  // Already authenticated: don't show login or register.
  if (isPublicPath && authenticated) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // No valid session: redirect protected pages to login.
  if (!isPublicPath && !authenticated) {
    const loginUrl = new URL("/login", request.url);

    loginUrl.searchParams.set("next", `${pathname}${search}`);

    const response = NextResponse.redirect(loginUrl);

    if (token) {
      response.cookies.delete(SESSION_COOKIE);
    }

    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
