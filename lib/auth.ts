import "server-only";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

const COOKIE = "potluck_session";
const SESSION_DAYS = 30;

export type User = { id: number; username: string; name: string };

const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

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

export function createUser(username: string, name: string, password: string): User {
  const hash = bcrypt.hashSync(password, 10);
  const id = Number(
    db.prepare("INSERT INTO users (username, name, password_hash) VALUES (?, ?, ?)").run(username, name, hash)
      .lastInsertRowid
  );
  return { id, username, name };
}

export function verifyUser(username: string, password: string): User | null {
  const row = db.prepare("SELECT id, username, name, password_hash FROM users WHERE username = ?").get(username) as
    (User & { password_hash: string }) | undefined;
  if (!row || !bcrypt.compareSync(password, row.password_hash)) return null;
  return { id: row.id, username: row.username, name: row.name };
}

export function usernameTaken(username: string) {
  return !!db.prepare("SELECT 1 FROM users WHERE username = ?").get(username);
}
