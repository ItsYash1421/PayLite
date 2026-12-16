export type Role = 'CUSTOMER' | 'MERCHANT_ADMIN' | 'MERCHANT_VIEWER' | 'PLATFORM_ADMIN';

export type User = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
};

export type AuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  user: User;
};

export type SignInInput = { email: string; password: string };
export type SignUpInput = SignInInput & { fullName: string };
