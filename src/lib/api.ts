import type { Paginated } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

const TOKENS_KEY = "ats.tokens";

export interface Tokens {
  access: string;
  refresh: string;
}

export function getTokens(): Tokens | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    return null;
  }
}

export function setTokens(tokens: Tokens | null) {
  if (typeof window === "undefined") return;
  try {
    if (tokens) window.localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
    else window.localStorage.removeItem(TOKENS_KEY);
  } catch {
    /* storage unavailable: tokens live only for this page */
  }
  window.dispatchEvent(new Event("ats:tokens"));
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown) {
    super(errorMessage(data) || `Request failed (${status})`);
    this.status = status;
    this.data = data;
  }

  /** Errors for one form field, e.g. err.field("email"). */
  field(name: string): string | undefined {
    const data = this.data as Record<string, unknown> | null;
    const value = data && typeof data === "object" ? data[name] : undefined;
    if (Array.isArray(value)) return value.map(String).join(" ");
    if (typeof value === "string") return value;
    return undefined;
  }
}

/** Turns a DRF error body into one readable sentence. */
export function errorMessage(data: unknown): string {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.map(errorMessage).join(" ");
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    return Object.entries(record)
      .map(([key, value]) => {
        const text = errorMessage(value);
        return key === "non_field_errors" || key === "detail" ? text : `${humanize(key)}: ${text}`;
      })
      .join(" ");
  }
  return String(data);
}

function humanize(key: string) {
  const text = key.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function messageOf(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof TypeError) return "Can't reach the server. Check that the API is running.";
  if (err instanceof Error) return err.message;
  return "Something went wrong.";
}

type Query = Record<string, string | number | boolean | null | undefined>;

export function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  if (!text) return path;
  return path + (path.includes("?") ? "&" : "?") + text;
}

export function absoluteUrl(path: string) {
  return /^https?:\/\//.test(path) ? path : `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Media URLs from the API may be relative ("/media/..."). */
export function mediaUrl(path: string | null | undefined) {
  return path ? absoluteUrl(path) : null;
}

let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const tokens = getTokens();
  if (!tokens?.refresh) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(`${API_URL}/token/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh: tokens.refresh }),
        });
        if (!res.ok) {
          setTokens(null);
          return false;
        }
        const data = await res.json();
        // Refresh tokens rotate: keep the new one when the API sends it.
        setTokens({ access: data.access, refresh: data.refresh ?? tokens.refresh });
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => (refreshing = null), 0);
      }
    })();
  }
  return refreshing;
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Query;
  /** Return the raw Response (for file downloads). */
  raw?: boolean;
  /** Send no Authorization header. */
  anonymous?: boolean;
}

export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, raw, anonymous } = options;
  const url = absoluteUrl(withQuery(path, query));

  const send = (withAuth: boolean) => {
    const headers: Record<string, string> = { Accept: "application/json" };
    let payload: BodyInit | undefined;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
    const access = getTokens()?.access;
    if (withAuth && access) headers.Authorization = `Bearer ${access}`;
    return fetch(url, { method, headers, body: payload });
  };

  const hadToken = !anonymous && !!getTokens()?.access;
  let res = await send(!anonymous);

  if (res.status === 401 && hadToken) {
    // The access token expired: refresh it once. If that fails, the session is
    // over; retry without a token so public endpoints still answer.
    const refreshed = await refreshTokens();
    res = await send(refreshed);
  }

  if (raw) {
    if (!res.ok) throw new ApiError(res.status, await readBody(res));
    return res as unknown as T;
  }
  const data = await readBody(res);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

async function readBody(res: Response): Promise<unknown> {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** Fetches every page of a paginated list (up to `maxPages`). */
export async function fetchAll<T>(path: string, query?: Query, maxPages = 30): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  while (page <= maxPages) {
    const data = await api<Paginated<T> | T[]>(path, { query: { ...query, page } });
    if (Array.isArray(data)) return data;
    items.push(...data.results);
    if (!data.next) break;
    page += 1;
  }
  return items;
}

/** Downloads a protected file (resume, CSV) with the user's token. */
export async function downloadFile(path: string, filename: string, query?: Query) {
  const res = await api<Response>(path, { raw: true, query });
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = match?.[1] || filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
