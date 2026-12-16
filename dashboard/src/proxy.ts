import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_HOME, homeFor, type Role } from "@/features/auth/types";
import { BACKEND_URL, ROLE_COOKIE, SESSION_COOKIE } from "@/lib/session-cookie";

const PUBLIC_PAGES = ["/login", "/signup"];
const OPEN_PREFIXES = ["/invite/"];
const BACKEND_PREFIX = "/api/backend/";
const FORWARDED_PATHS = [/^merchant(\/[A-Za-z0-9_-]+)*$/, /^admin(\/[A-Za-z0-9_-]+)*$/, /^auth\/me$/, /^banner-images\/[0-9a-f-]{36}$/];

function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_HOME || pathname.startsWith(`${ADMIN_HOME}/`);
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const role = request.cookies.get(ROLE_COOKIE)?.value as Role | undefined;

  if (pathname.startsWith(BACKEND_PREFIX)) {
    return forwardToBackend(request, pathname.slice(BACKEND_PREFIX.length), search, token);
  }
  if (OPEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const isPublic = PUBLIC_PAGES.includes(pathname);
  if (!token && !isPublic) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") {
      login.searchParams.set("next", pathname + search);
    }
    return NextResponse.redirect(login);
  }
  if (token && isPublic) {
    return NextResponse.redirect(new URL(homeFor(role), request.url));
  }
  if (token && (role === "PLATFORM_ADMIN") !== isAdminPath(pathname)) {
    return NextResponse.redirect(new URL(homeFor(role), request.url));
  }
  return NextResponse.next();
}

function forwardToBackend(request: NextRequest, path: string, search: string, token: string | undefined) {
  if (!token) {
    return NextResponse.json({ code: "UNAUTHENTICATED", message: "Sign in to continue" }, { status: 401 });
  }
  if (!FORWARDED_PATHS.some((allowed) => allowed.test(path))) {
    return NextResponse.json({ code: "NOT_FOUND", message: "Resource not found" }, { status: 404 });
  }
  const headers = new Headers(request.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.delete("cookie");
  return NextResponse.rewrite(new URL(`/api/v1/${path}${search}`, BACKEND_URL), { request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|api/session|api/live).*)"],
};
