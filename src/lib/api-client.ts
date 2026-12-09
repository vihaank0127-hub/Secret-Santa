import type { StorageInfo } from "@/lib/types";

type ApiOk<T> = { ok: true; data: T };
type ApiErr = { ok: false; error: { code: string; message: string } };
type ApiResponse<T> = ApiOk<T> | ApiErr;

export class RequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Single fetch wrapper used by every client component. */
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
    });
  } catch {
    throw new RequestError("network", "Connection lost. Check your internet and try again.", 0);
  }

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!payload || !("ok" in payload)) {
    throw new RequestError("bad_response", "Unexpected response from the server.", response.status);
  }
  if (!payload.ok) {
    throw new RequestError(payload.error.code, payload.error.message, response.status);
  }
  return payload.data;
}

export const api = {
  health: () => request<{ storage: StorageInfo }>("/api/health"),
  createGroup: (body: unknown) => request<import("@/lib/types").CreateGroupResult>("/api/groups", {
    method: "POST",
    body: JSON.stringify(body),
  }),
  group: (code: string) => request<import("@/lib/types").GroupSummary>(`/api/groups/${encodeURIComponent(code)}`),
  join: (code: string, name: string) =>
    request<import("@/lib/types").JoinGroupResult>(`/api/groups/${encodeURIComponent(code)}/participants`, {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  organiser: (token: string) =>
    request<import("@/lib/types").OrganiserView>(`/api/organiser/${encodeURIComponent(token)}`),
  draw: (token: string) =>
    request<{ view: import("@/lib/types").OrganiserView; shuffle: string[] }>(
      `/api/organiser/${encodeURIComponent(token)}/draw`,
      { method: "POST" },
    ),
  removeParticipant: (token: string, participantId: string) =>
    request<import("@/lib/types").OrganiserView>(
      `/api/organiser/${encodeURIComponent(token)}/participants/${encodeURIComponent(participantId)}`,
      { method: "DELETE" },
    ),
  participant: (token: string) =>
    request<import("@/lib/types").ParticipantView>(`/api/participant/${encodeURIComponent(token)}`),
  reveal: (token: string) =>
    request<import("@/lib/types").ParticipantView>(`/api/participant/${encodeURIComponent(token)}/reveal`, {
      method: "POST",
    }),
  addWish: (token: string, item: { title: string; note?: string; url?: string }) =>
    request<import("@/lib/types").ParticipantView>(`/api/participant/${encodeURIComponent(token)}/wishlist`, {
      method: "POST",
      body: JSON.stringify(item),
    }),
  updateWish: (token: string, itemId: string, item: { title: string; note?: string; url?: string }) =>
    request<import("@/lib/types").ParticipantView>(
      `/api/participant/${encodeURIComponent(token)}/wishlist/${encodeURIComponent(itemId)}`,
      { method: "PATCH", body: JSON.stringify(item) },
    ),
  removeWish: (token: string, itemId: string) =>
    request<import("@/lib/types").ParticipantView>(
      `/api/participant/${encodeURIComponent(token)}/wishlist/${encodeURIComponent(itemId)}`,
      { method: "DELETE" },
    ),
};

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof RequestError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function absoluteUrl(path: string): string {
  if (typeof window === "undefined") return path;
  return `${window.location.origin}${path}`;
}
