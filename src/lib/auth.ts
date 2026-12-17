/**
 * Session auth for the HR dashboard. Turned on by ADMIN_PASSWORD (user name
 * from ADMIN_USER, default "hr"). Sessions are HMAC-signed cookies, so no
 * database table is needed. Uses Web Crypto so it runs in the proxy and in
 * route handlers alike.
 */

export const SESSION_COOKIE = "hr_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export function authConfig() {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password) return null;
  return {
    user: process.env.ADMIN_USER?.trim() || "hr",
    password,
    // Changing the password (or AUTH_SECRET) signs everyone out.
    secret: process.env.AUTH_SECRET?.trim() || `hireright:${password}`,
  };
}

export function authEnabled() {
  return authConfig() !== null;
}

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer) {
  let binary = "";
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

/** Compares two strings without leaking where they differ. */
export function safeEqual(a: string, b: string) {
  const x = encoder.encode(a);
  const y = encoder.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export async function createSessionToken() {
  const config = authConfig();
  if (!config) throw new Error("Auth is not enabled");
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `${encodeURIComponent(config.user)}.${expires}`;
  return `${payload}.${await sign(payload, config.secret)}`;
}

export async function verifySessionToken(token: string | undefined) {
  const config = authConfig();
  if (!config || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [user, expires, signature] = parts;
  if (decodeURIComponent(user) !== config.user) return false;
  if (!(Number(expires) > Date.now() / 1000)) return false;
  return safeEqual(signature, await sign(`${user}.${expires}`, config.secret));
}

export function checkCredentials(user: string, password: string) {
  const config = authConfig();
  if (!config) return false;
  // Evaluate both so timing doesn't reveal which one was wrong.
  const userOk = safeEqual(user.trim(), config.user);
  const passOk = safeEqual(password, config.password);
  return userOk && passOk;
}

/** Only allow same-site relative paths as a post-login redirect. */
export function safeNextPath(next: string | null | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/login") || next.startsWith("/api/")) return "/";
  return next;
}
