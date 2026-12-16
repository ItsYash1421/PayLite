export const API_BASE = "/api/backend";
export const UNAUTHENTICATED_EVENT = "genzpay:unauthenticated";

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
    super(body.message ?? "Something went wrong");
    this.name = "ApiError";
    this.status = status;
    this.code = body.code ?? "UNKNOWN";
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
  return "We couldn't reach GenzPay. Check your connection and try again.";
}

type RequestOptions = {
  signal?: AbortSignal;
  idempotencyKey?: string;
};

type Payload = { body: BodyInit; contentType: string } | undefined;

function json(body: unknown): Payload {
  return { body: JSON.stringify(body), contentType: "application/json" };
}

async function request<T>(method: string, url: string, payload: Payload, options: RequestOptions): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (payload) {
    headers["Content-Type"] = payload.contentType;
  }
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }
  const response = await fetch(url, {
    method,
    headers,
    body: payload?.body,
    signal: options.signal,
    cache: "no-store",
  });
  if (response.status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new Event(UNAUTHENTICATED_EVENT));
  }
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({}))) as ErrorBody;
    throw new ApiError(response.status, errorBody);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const backend = {
  get<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return request<T>("GET", API_BASE + path, undefined, options);
  },
  post<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
    return request<T>("POST", API_BASE + path, json(body), {
      ...options,
      idempotencyKey: options.idempotencyKey ?? crypto.randomUUID(),
    });
  },
  put<T>(path: string, body: unknown, options: RequestOptions = {}): Promise<T> {
    return request<T>("PUT", API_BASE + path, json(body), {
      ...options,
      idempotencyKey: options.idempotencyKey ?? crypto.randomUUID(),
    });
  },
  upload<T>(path: string, file: Blob, options: RequestOptions = {}): Promise<T> {
    return request<T>("POST", API_BASE + path, { body: file, contentType: file.type }, {
      ...options,
      idempotencyKey: options.idempotencyKey ?? crypto.randomUUID(),
    });
  },
  delete(path: string, options: RequestOptions = {}): Promise<void> {
    return request<void>("DELETE", API_BASE + path, undefined, {
      ...options,
      idempotencyKey: options.idempotencyKey ?? crypto.randomUUID(),
    });
  },
};

export const session = {
  post<T>(path: string, body: unknown): Promise<T> {
    return request<T>("POST", path, json(body), {});
  },
  upload<T>(path: string, file: Blob, options: RequestOptions = {}): Promise<T> {
    return request<T>("POST", API_BASE + path, { body: file, contentType: file.type }, {
      ...options,
      idempotencyKey: options.idempotencyKey ?? crypto.randomUUID(),
    });
  },
  delete(path: string): Promise<void> {
    return request<void>("DELETE", path, undefined, {});
  },
  get<T>(path: string): Promise<T> {
    return request<T>("GET", path, undefined, {});
  },
};
