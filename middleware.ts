import { NextRequest, NextResponse } from "next/server";

const COOKIE = "forge_session";
const protectedRoots = ["/dashboard", "/workspace"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(COOKIE)?.value);
  const isProtected = protectedRoots.some((root) => pathname === root || pathname.startsWith(`${root}/`));

  if (isProtected && !hasSession) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if (hasSession && (pathname === "/login" || pathname === "/register" || pathname === "/")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (pathname === "/") return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/", "/login", "/register", "/dashboard/:path*", "/workspace/:path*"] };
