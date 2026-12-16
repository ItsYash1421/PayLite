import { api } from '../../lib/api-client';
import { AuthResponse, SignInInput, SignUpInput, User } from './types';

export function signIn(input: SignInInput): Promise<AuthResponse> {
  return api.post<AuthResponse>('/api/v1/auth/login', input);
}

export function signUp(input: SignUpInput): Promise<AuthResponse> {
  return api.post<AuthResponse>('/api/v1/auth/signup', { ...input, type: 'CUSTOMER' });
}

export function fetchMe(token: string): Promise<User> {
  return api.get<User>('/api/v1/auth/me', { token });
}
