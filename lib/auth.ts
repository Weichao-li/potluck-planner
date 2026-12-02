import "server-only";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE = "potluck_session";
const SESSION_DAYS = 30;

export type User = { id: number; username: string; name: string };

const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

// Compared against when a username doesn't exist, so a missing user costs the same bcrypt
// time as a wrong password and response timing doesn't reveal which usernames are registered.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), 10);

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.name FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
    .get(sha256(token)) as User | undefined;
  return row ?? null;
}

export async function startSession(userId: number) {
  // Expired rows are otherwise never removed, so prune them whenever a new session starts.
  db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))`).run(
    sha256(token),
    userId,
    `+${SESSION_DAYS} days`
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256(token));
  jar.delete(COOKIE);
}

/** Returns null when the username is taken, including by a signup that landed a moment earlier. */
export function createUser(username: string, name: string, password: string): User | null {
  const hash = bcrypt.hashSync(password, 10);
  try {
    const id = Number(
      db.prepare("INSERT INTO users (username, name, password_hash) VALUES (?, ?, ?)").run(username, name, hash)
        .lastInsertRowid
    );
    return { id, username, name };
  } catch (err) {
    if ((err as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE") return null;
    throw err;
  }
}

export function verifyUser(username: string, password: string): User | null {
  const row = db.prepare("SELECT id, username, name, password_hash FROM users WHERE username = ?").get(username) as
    (User & { password_hash: string }) | undefined;
  const ok = bcrypt.compareSync(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !ok) return null;
  return { id: row.id, username: row.username, name: row.name };
}

/** Checks a typed password against the signed-in user's stored hash. */
export function passwordMatches(userId: number, password: string): boolean {
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(userId) as
    { password_hash: string } | undefined;
  return !!row && bcrypt.compareSync(password, row.password_hash);
}

/**
 * Deletes the account. Foreign keys are ON, so sessions, hosted events (with their
 * guests and dishes), memberships and dishes all cascade away with the user row.
 */
export function deleteUser(userId: number) {
  db.prepare("DELETE FROM users WHERE id = ?").run(userId);
}

export function usernameTaken(username: string) {
  return !!db.prepare("SELECT 1 FROM users WHERE username = ?").get(username);
}
