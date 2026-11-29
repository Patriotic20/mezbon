import type { ApiErrorBody } from "@mezbon/shared";

/** An error answer from the API. `code` is what the UI translates. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
  /** Sent as multipart/form-data, for file uploads. */
  form?: FormData;
  query?: Record<string, string | number | boolean | undefined | null>;
}

let refreshing: Promise<boolean> | null = null;

/** Several requests failing with 401 at once share one refresh. */
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

function toUrl(path: string, query: Options["query"]): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return `/api${path}${qs ? `?${qs}` : ""}`;
}

/**
 * Calls the API through the same-origin /api rewrite. The session lives in
 * httpOnly cookies; when the short-lived one has expired it is renewed once
 * and the request repeated.
 */
export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const send = () =>
    fetch(toUrl(path, options.query), {
      method: options.method ?? "GET",
      credentials: "same-origin",
      headers: options.body === undefined ? undefined : { "content-type": "application/json" },
      body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
    });

  let res = await send();
  if (res.status === 401 && !path.startsWith("/auth/") && (await refreshSession())) res = await send();

  if (!res.ok) {
    const error = (await res.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    throw new ApiError(res.status, error?.code ?? "UNKNOWN", error?.details);
  }
  return (await res.json()) as T;
}

/** Tour times are always entered and shown in Tashkent time, wherever the visitor is. */
export function tashkentInstant(date: string, time: string): Date | null {
  if (!date || !time) return null;
  const instant = new Date(`${date}T${time}:00+05:00`);
  return Number.isNaN(instant.getTime()) ? null : instant;
}
