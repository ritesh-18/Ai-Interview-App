import "server-only";
import { NextResponse } from "next/server";
import { ElevenLabsError } from "./elevenlabs";

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function handleError(error: unknown) {
  if (error instanceof ElevenLabsError) {
    return jsonError(error.message, error.status >= 500 || error.status === 503 ? error.status : 502);
  }
  console.error(error);
  return jsonError(error instanceof Error ? error.message : "Something went wrong", 500);
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

/** Keep only the keys the client actually sent, so partial updates don't null other fields. */
export function pickSent<T extends Record<string, unknown>>(parsed: T, raw: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(parsed).filter(([key]) => key in raw)) as Partial<T>;
}
