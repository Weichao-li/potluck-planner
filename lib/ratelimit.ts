import "server-only";

/**
 * Small fixed-window rate limiter for login and signup abuse.
 *
 * NOTE: state lives in this process's memory, so limits are per server process.
 * A multi-instance deployment would need a shared store (e.g. Redis or the DB).
 */

type Window = { count: number; resetAt: number };
const windows = new Map<string, Window>();
const MAX_KEYS = 10_000;
const MIN = 60 * 1000;

export const LOGIN_WINDOW_MS = 15 * MIN;
export const LOGIN_MAX_PER_USER = 5;
export const LOGIN_MAX_PER_IP = 30;
export const SIGNUP_WINDOW_MS = 60 * MIN;
export const SIGNUP_MAX_PER_IP = 10;
/** Used only when a request has no proxy IP: a flood guard that a class demo never reaches. */
export const SIGNUP_MAX_GLOBAL = 50;

function sweep(now: number) {
  if (windows.size < MAX_KEYS) return;
  for (const [key, w] of windows) if (w.resetAt <= now) windows.delete(key);
}

function current(key: string, windowMs: number, now: number): Window {
  let w = windows.get(key);
  if (!w || w.resetAt <= now) {
    sweep(now);
    w = { count: 0, resetAt: now + windowMs };
    windows.set(key, w);
  }
  return w;
}

/** True while the key has used up its budget in the current window. */
export function isLimited(key: string, max: number, now = Date.now()): boolean {
  const w = windows.get(key);
  return !!w && w.resetAt > now && w.count >= max;
}

/** Counts one event against the key. Returns false if this event went over the limit. */
export function consume(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const w = current(key, windowMs, now);
  w.count += 1;
  return w.count <= max;
}

/** Forgets a key, e.g. after a successful login. */
export function reset(key: string) {
  windows.delete(key);
}

/** Minutes until the key's window resets (at least 1), for friendly messages. */
export function minutesLeft(key: string, now = Date.now()): number {
  const w = windows.get(key);
  return Math.max(1, Math.ceil(((w?.resetAt ?? now) - now) / MIN));
}

/**
 * Client IP from x-forwarded-for, or null when the header is absent (local dev, `npm start`).
 * Callers skip the per-IP limits on null, so visitors without a proxy don't share one bucket.
 *
 * The IP limits only mean something behind a trusted proxy that overwrites the header.
 * Without one, a client can send any x-forwarded-for value. The per-username login limit
 * is the real login protection.
 */
export function clientIp(forwardedFor: string | null): string | null {
  return forwardedFor?.split(",")[0]?.trim() || null;
}
