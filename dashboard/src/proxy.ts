import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_URL, SESSION_COOKIE } from "@/lib/session-cookie";

const PUBLIC_PAGES = ["/login", "/signup"];
const BACKEND_PREFIX = "/api/backend/";
const FORWARDED_PATHS = [/^merchant(\/[A-Za-z0-9_-]+)*$/, /^auth\/me$/];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;

  if (pathname.startsWith(BACKEND_PREFIX)) {
    return forwardToBackend(request, pathname.slice(BACKEND_PREFIX.length), search, token);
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
    return NextResponse.redirect(new URL("/", request.url));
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
