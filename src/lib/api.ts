import { API_URL } from './env';
import { getRecaptchaToken } from './recaptcha';
import { apiMessage } from './apiMessage';

/** An error response from the backend (`{ success: false, message, code?, errors? }`). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly fieldErrors: { field: string; message: string }[];

  constructor(message: string, status: number, code?: string, fieldErrors: { field: string; message: string }[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

function buildUrl(path: string, query?: Query) {
  const url = new URL(`${API_URL}/api${path}`);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  return url.toString();
}

/**
 * Calls the backend and unwraps its `{ success, data }` envelope.
 * Sends the session cookie, and a reCAPTCHA token on every write (the backend requires one).
 */
export async function api<T>(path: string, { method = 'GET', body, query, signal, headers = {} }: RequestOptions = {}): Promise<T> {
  const isWrite = method !== 'GET';
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const finalHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
  if (body !== undefined && !isForm) finalHeaders['Content-Type'] = 'application/json';
  if (isWrite) {
    const token = await getRecaptchaToken(`${method}_${path.split('/')[1] ?? 'api'}`);
    if (token) finalHeaders['x-recaptcha-token'] = token;
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      credentials: 'include',
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError("Can't reach the store right now. Check your connection and try again.", 0, 'NETWORK');
  }

  const payload: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  const envelope = (payload ?? {}) as { success?: boolean; data?: T; message?: string; error?: string; code?: string; errors?: { field: string; message: string }[] };
  if (!res.ok || envelope.success === false) {
    throw new ApiError(envelope.message ?? envelope.error ?? `Request failed (${res.status})`, res.status, envelope.code, envelope.errors ?? []);
  }
  return (envelope.data ?? (payload as T)) as T;
}

/** Human-readable message for any thrown value. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.') {
  if (err instanceof ApiError) return apiMessage(err.message, err.fieldErrors) || fallback;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
