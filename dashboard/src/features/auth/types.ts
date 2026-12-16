export type Role = "CUSTOMER" | "MERCHANT_ADMIN" | "MERCHANT_VIEWER" | "PLATFORM_ADMIN";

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

export type AcceptInviteInput = {
  fullName: string;
  password: string;
};

export const DASHBOARD_ROLES: Role[] = ["MERCHANT_ADMIN", "MERCHANT_VIEWER", "PLATFORM_ADMIN"];

export const ADMIN_HOME = "/admin";

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  MERCHANT_ADMIN: "Admin",
  MERCHANT_VIEWER: "Viewer",
  PLATFORM_ADMIN: "Super admin",
};

export function homeFor(role: Role | undefined): string {
  return role === "PLATFORM_ADMIN" ? ADMIN_HOME : "/";
}

export function isMerchantAdmin(user: User | undefined): boolean {
  return user?.role === "MERCHANT_ADMIN";
}

export const canRefund = isMerchantAdmin;
