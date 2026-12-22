"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  authConfigured,
  expectedToken,
  passwordMatches,
} from "@/lib/auth";
import { clearFailures, lockedMinutes, recordFailure } from "@/lib/ratelimit";

export type LoginState = { error?: string } | undefined;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Only follow paths on this site. Parse like a browser does, so tricks such as "/\\evil.com" are caught.
function safeNext(value: string): string {
  const base = "http://site.invalid";
  try {
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("//")) return "/";
    return url.pathname + url.search + url.hash;
  } catch {
    return "/";
  }
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  if (!authConfigured()) {
    return { error: "Login isn't set up on the server yet. Add SITE_PASSWORD and SESSION_SECRET." };
  }

  const h = await headers();
  const who = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";

  const wait = lockedMinutes(who);
  if (wait > 0) {
    return { error: `Too many wrong attempts. Try again in about ${wait} ${wait === 1 ? "minute" : "minutes"}.` };
  }

  const input = String(formData.get("password") ?? "");
  if (!(await passwordMatches(input))) {
    recordFailure(who);
    await sleep(800); // makes each guess cost a little time
    return { error: "That password is wrong. Try again." };
  }

  clearFailures(who);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await expectedToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });

  redirect(safeNext(String(formData.get("next") ?? "/")));
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}
