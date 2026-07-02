import type {
  Belief,
  BeliefCreate,
  BeliefUpdate,
  Review,
  ReviewCreate,
  ReviewResolve,
  Stats,
  Token,
  UserPublic,
} from "./types";

const BASE = import.meta.env.VITE_API_URL ?? "";

const TOKEN_KEY = "halflife_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) ?? {}),
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  const body = text ? JSON.parse(text) : undefined;
  if (!res.ok) {
    const detail =
      body?.detail && typeof body.detail === "object"
        ? body.detail.map((e: { msg: string }) => e.msg).join("; ")
        : body?.detail ?? `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return body as T;
}

// --- Auth ---
export const api = {
  register: (email: string, password: string) =>
    request<Token>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<Token>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<UserPublic>("/api/v1/auth/me", { method: "GET" }),

  // --- Beliefs ---
  listBeliefs: () => request<Belief[]>("/api/v1/beliefs"),
  createBelief: (data: BeliefCreate) =>
    request<Belief>("/api/v1/beliefs", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  getBelief: (id: number) => request<Belief>(`/api/v1/beliefs/${id}`),
  updateBelief: (id: number, data: BeliefUpdate) =>
    request<Belief>(`/api/v1/beliefs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  deleteBelief: (id: number) =>
    request<void>(`/api/v1/beliefs/${id}`, { method: "DELETE" }),

  // --- Reviews ---
  listReviews: (id: number) =>
    request<Review[]>(`/api/v1/beliefs/${id}/reviews`),
  addReview: (id: number, data: ReviewCreate) =>
    request<Belief>(`/api/v1/beliefs/${id}/reviews`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  resolveBelief: (id: number, data: ReviewResolve) =>
    request<Belief>(`/api/v1/beliefs/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  reopenBelief: (id: number) =>
    request<Belief>(`/api/v1/beliefs/${id}/reopen`, { method: "POST" }),

  // --- Stats ---
  stats: () => request<Stats>("/api/v1/stats"),
};