import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  authEnabled,
  checkCredentials,
  createSessionToken,
  safeNextPath,
} from "@/lib/auth";

// Basic brute-force protection: 5 failed attempts per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map<string, { count: number; first: number }>();

function clientIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json({ error: "Sign-in isn't enabled. Set ADMIN_PASSWORD first." }, { status: 400 });
  }

  const ip = clientIp(request);
  const record = failures.get(ip);
  if (record && Date.now() - record.first > WINDOW_MS) failures.delete(ip);
  const current = failures.get(ip);
  if (current && current.count >= MAX_FAILURES) {
    const minutes = Math.ceil((WINDOW_MS - (Date.now() - current.first)) / 60000);
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` },
      { status: 429 },
    );
  }

  let body: { username?: unknown; password?: unknown; next?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!checkCredentials(username, password)) {
    const entry = failures.get(ip) ?? { count: 0, first: Date.now() };
    entry.count++;
    failures.set(ip, entry);
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
  }

  failures.delete(ip);
  const response = NextResponse.json({
    ok: true,
    next: safeNextPath(typeof body.next === "string" ? body.next : null),
  });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
