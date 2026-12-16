export type Role = "CUSTOMER" | "MERCHANT_ADMIN" | "MERCHANT_VIEWER";

export type User = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  merchantId?: string;
};

export type AuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  user: User;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type SignupInput = LoginInput & {
  fullName: string;
  businessName: string;
};

export const MERCHANT_ROLES: Role[] = ["MERCHANT_ADMIN", "MERCHANT_VIEWER"];

export function canRefund(user: User | undefined): boolean {
  return user?.role === "MERCHANT_ADMIN";
}
