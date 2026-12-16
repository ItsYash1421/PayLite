export const SESSION_COOKIE = "genzpay_session";
export const ROLE_COOKIE = "genzpay_role";

export const BACKEND_URL = process.env.GENZPAY_API_URL ?? "http://localhost:8080";

export function sessionCookieOptions(expiresAt: string) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: new Date(expiresAt),
  };
}
