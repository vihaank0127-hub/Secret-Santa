import { NextResponse } from "next/server";
import { storageInfo } from "./store";
import type { StorageInfo } from "@/lib/types";

/** Small helpers so every route answers in exactly the same shape. */

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(status: number, code: string, message: string) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status });
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function handleApiError(error: unknown) {
  if (error instanceof ApiError) return fail(error.status, error.code, error.message);
  console.error("[secret-santa] unexpected error", error);
  return fail(500, "internal_error", "Something went wrong on our side. Please try again.");
}

export function publicStorageInfo(): StorageInfo {
  return { ...storageInfo };
}

export const dynamicRoute = "force-dynamic" as const;
