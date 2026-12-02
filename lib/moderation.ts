import "server-only";
import { db } from "./db";

/** Guests a host removed. Kept so the invite link can't seat them again. */

export function markRemoved(eventId: number, userId: number) {
  db.prepare("INSERT OR IGNORE INTO removed_members (event_id, user_id) VALUES (?, ?)").run(eventId, userId);
}

export function isRemoved(eventId: number, userId: number): boolean {
  return !!db.prepare("SELECT 1 FROM removed_members WHERE event_id = ? AND user_id = ?").get(eventId, userId);
}
