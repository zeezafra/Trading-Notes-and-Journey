// Shared by middleware (Edge runtime) and server actions (Node runtime).
// Uses Web Crypto only, so it works in both.

export const SESSION_COOKIE = "tn_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const encoder = new TextEncoder();

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Compares two strings without bailing out on the first difference. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function authConfigured(): boolean {
  return Boolean(process.env.SITE_PASSWORD && process.env.SESSION_SECRET);
}

/** The cookie value a logged-in browser must hold. Changing the password or the secret logs everyone out. */
export async function expectedToken(): Promise<string> {
  return hmacHex(process.env.SESSION_SECRET!, "session:" + process.env.SITE_PASSWORD!);
}

export async function passwordMatches(input: string): Promise<boolean> {
  const secret = process.env.SESSION_SECRET!;
  const [a, b] = await Promise.all([
    hmacHex(secret, input),
    hmacHex(secret, process.env.SITE_PASSWORD!),
  ]);
  return safeEqual(a, b);
}
