import { API_BASE_URL } from './config';
import { newIdempotencyKey } from './ids';

export type FieldError = { field: string; message: string };

type ErrorBody = {
  code?: string;
  message?: string;
  fieldErrors?: FieldError[];
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: FieldError[];

  constructor(status: number, body: ErrorBody) {
    super(body.message ?? 'Something went wrong');
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code ?? 'UNKNOWN';
    this.fieldErrors = body.fieldErrors ?? [];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function errorMessage(error: unknown): string {
  if (isApiError(error)) {
    return error.fieldErrors[0]?.message ?? error.message;
  }
  if (error instanceof Error && error.name === 'UserFacingError') {
    return error.message;
  }
  return "We couldn't reach GenzPay. Check your connection and try again.";
}

export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

type AuthBridge = {
  token: () => string | null;
  onUnauthorized: () => void;
};

let auth: AuthBridge = { token: () => null, onUnauthorized: () => undefined };

export function connectAuth(bridge: AuthBridge) {
  auth = bridge;
}

type RequestOptions = {
  idempotencyKey?: string;
  token?: string | null;
};

export function authHeaders(token: string | null = auth.token()): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function failedResponse(status: number, bodyText: string, signedIn = true): ApiError {
  if (status === 401 && signedIn) {
    auth.onUnauthorized();
  }
  let body: ErrorBody = {};
  try {
    body = JSON.parse(bodyText) as ErrorBody;
  } catch {
    body = {};
  }
  return new ApiError(status, body);
}

async function request<T>(method: string, path: string, body: unknown, options: RequestOptions): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.idempotencyKey) {
    headers['Idempotency-Key'] = options.idempotencyKey;
  }
  const token = options.token === undefined ? auth.token() : options.token;
  const response = await fetch(API_BASE_URL + path, {
    method,
    headers: { ...headers, ...authHeaders(token) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw failedResponse(response.status, await response.text().catch(() => ''), Boolean(token));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  get<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return request<T>('GET', path, undefined, options);
  },
  post<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
    return request<T>('POST', path, body, {
      ...options,
      idempotencyKey: options.idempotencyKey ?? newIdempotencyKey(),
    });
  },
};
