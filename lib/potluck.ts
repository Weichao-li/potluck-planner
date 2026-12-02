import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { CATEGORY_IDS, MAX_MEMBERS, coveredCount, type Category, type Slots } from "./menu";
import { LIMITS } from "./limits";

/**
 * Data-access layer ("potluck API"). Pages and server actions go through these
 * functions only, so the storage could be swapped for a hosted DB later.
 *
 * Access rule: only members of an event can see or add dishes; a dish can be
 * changed by the person who brought it or by the event host.
 */

export type EventRow = {
  id: number;
  slug: string;
  title: string;
  starts_at: string;
  location: string;
  note: string;
  slots: Slots;
  host_id: number;
  host_name: string;
};

export type Dish = {
  id: number;
  event_id: number;
  user_id: number;
  user_name: string;
  name: string;
  category: Category;
  tags: string[];
  notes: string;
  photo: string;
  created_at: string;
};

export type Member = { id: number; name: string; username: string };

type RawEvent = Omit<EventRow, "slots"> & { slots: string };
const parseEvent = (r: RawEvent | undefined): EventRow | null =>
  r ? { ...r, slots: JSON.parse(r.slots) as Slots } : null;

const EVENT_SELECT = `SELECT e.*, u.name AS host_name FROM events e JOIN users u ON u.id = e.host_id`;

export function getEvent(slug: string): EventRow | null {
  return parseEvent(db.prepare(`${EVENT_SELECT} WHERE e.slug = ?`).get(slug) as RawEvent | undefined);
}

/**
 * The user's potlucks with `memberCount` and `covered` (dishes that count toward
 * the menu, capped per course). Two queries total, however many events there are.
 */
export function eventsForUser(userId: number) {
  const rows = db
    .prepare(
      `SELECT e.*, u.name AS host_name,
              (SELECT COUNT(*) FROM members WHERE event_id = e.id) AS memberCount
       FROM events e
       JOIN users u ON u.id = e.host_id
       JOIN members m ON m.event_id = e.id AND m.user_id = ?
       ORDER BY e.starts_at ASC`
    )
    .all(userId) as (RawEvent & { memberCount: number })[];

  const countRows = db
    .prepare(
      `SELECT d.event_id, d.category, COUNT(*) n FROM dishes d
       JOIN members m ON m.event_id = d.event_id AND m.user_id = ?
       GROUP BY d.event_id, d.category`
    )
    .all(userId) as { event_id: number; category: Category; n: number }[];
  const byEvent = new Map<number, Partial<Record<Category, number>>>();
  for (const r of countRows) {
    const counts = byEvent.get(r.event_id) ?? {};
    counts[r.category] = r.n;
    byEvent.set(r.event_id, counts);
  }

  return rows.map((r) => {
    const ev = parseEvent(r)!;
    return { ...ev, memberCount: r.memberCount, covered: coveredCount(ev.slots, byEvent.get(ev.id) ?? {}) };
  });
}

export function cleanSlots(input: Record<string, unknown>): Slots {
  const out: Slots = {};
  for (const c of CATEGORY_IDS) {
    const n = Math.max(0, Math.min(LIMITS.slotMax, Math.floor(Number(input[c]) || 0)));
    if (n > 0) out[c] = n;
  }
  return out;
}

/**
 * The invite slug is the only thing that lets someone find and join a potluck,
 * so it must be unguessable: 96 random bits, and no title in the URL.
 */
function makeSlug() {
  return crypto.randomBytes(12).toString("base64url");
}

export type EventInput = { title: string; starts_at: string; location: string; note: string; slots: Slots };

export function createEvent(hostId: number, data: EventInput) {
  const slug = makeSlug();
  const tx = db.transaction(() => {
    const id = Number(
      db
        .prepare(
          `INSERT INTO events (slug, title, starts_at, location, note, slots, host_id) VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(slug, data.title, data.starts_at, data.location, data.note, JSON.stringify(data.slots), hostId)
        .lastInsertRowid
    );
    db.prepare("INSERT INTO members (event_id, user_id) VALUES (?, ?)").run(id, hostId);
  });
  tx();
  return slug;
}

export function updateEvent(eventId: number, data: EventInput) {
  db.prepare(`UPDATE events SET title = ?, starts_at = ?, location = ?, note = ?, slots = ? WHERE id = ?`).run(
    data.title,
    data.starts_at,
    data.location,
    data.note,
    JSON.stringify(data.slots),
    eventId
  );
}

export function deleteEvent(eventId: number) {
  db.prepare("DELETE FROM events WHERE id = ?").run(eventId);
}

// ---- membership -----------------------------------------------------------

export function isMember(eventId: number, userId: number) {
  return !!db.prepare("SELECT 1 FROM members WHERE event_id = ? AND user_id = ?").get(eventId, userId);
}

export function members(eventId: number): Member[] {
  return db
    .prepare(
      `SELECT u.id, u.name, u.username FROM members m JOIN users u ON u.id = m.user_id
       WHERE m.event_id = ? ORDER BY m.joined_at`
    )
    .all(eventId) as Member[];
}

export function memberCount(eventId: number) {
  return (db.prepare("SELECT COUNT(*) n FROM members WHERE event_id = ?").get(eventId) as { n: number }).n;
}

/** Adds a member if there is room. Returns false when the potluck is full. */
export function joinEvent(eventId: number, userId: number): boolean {
  if (isMember(eventId, userId)) return true;
  const tx = db.transaction(() => {
    if (memberCount(eventId) >= MAX_MEMBERS) return false;
    db.prepare("INSERT INTO members (event_id, user_id) VALUES (?, ?)").run(eventId, userId);
    return true;
  });
  return tx();
}

export function leaveEvent(eventId: number, userId: number) {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM dishes WHERE event_id = ? AND user_id = ?").run(eventId, userId);
    db.prepare("DELETE FROM members WHERE event_id = ? AND user_id = ?").run(eventId, userId);
  });
  tx();
}

// ---- dishes ---------------------------------------------------------------

type RawDish = Omit<Dish, "tags"> & { tags: string };
const parseDish = (r: RawDish): Dish => ({ ...r, tags: r.tags ? r.tags.split(",") : [] });

export function dishes(eventId: number): Dish[] {
  return (
    db
      .prepare(
        `SELECT d.*, u.name AS user_name FROM dishes d JOIN users u ON u.id = d.user_id
         WHERE d.event_id = ? ORDER BY d.created_at, d.id`
      )
      .all(eventId) as RawDish[]
  ).map(parseDish);
}

export function getDish(id: number): Dish | null {
  const r = db
    .prepare(`SELECT d.*, u.name AS user_name FROM dishes d JOIN users u ON u.id = d.user_id WHERE d.id = ?`)
    .get(id) as RawDish | undefined;
  return r ? parseDish(r) : null;
}

export function findDuplicate(eventId: number, name: string, exceptId?: number) {
  return db
    .prepare(
      `SELECT d.name, u.name AS user_name FROM dishes d JOIN users u ON u.id = d.user_id
       WHERE d.event_id = ? AND lower(trim(d.name)) = lower(trim(?)) AND d.id != ?`
    )
    .get(eventId, name, exceptId ?? -1) as { name: string; user_name: string } | undefined;
}

export type DishInput = { name: string; category: Category; tags: string[]; notes: string; photo: string };

export function addDish(eventId: number, userId: number, d: DishInput) {
  return Number(
    db
      .prepare(
        `INSERT INTO dishes (event_id, user_id, name, category, tags, notes, photo) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(eventId, userId, d.name, d.category, d.tags.join(","), d.notes, d.photo).lastInsertRowid
  );
}

export function updateDish(id: number, d: DishInput) {
  db.prepare(
    `UPDATE dishes SET name = ?, category = ?, tags = ?, notes = ?, photo = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(d.name, d.category, d.tags.join(","), d.notes, d.photo, id);
}

export function deleteDish(id: number) {
  db.prepare("DELETE FROM dishes WHERE id = ?").run(id);
}

export function canEditDish(dish: Dish, event: EventRow, userId: number) {
  return dish.user_id === userId || event.host_id === userId;
}
