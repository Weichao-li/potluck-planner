import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { MAX_MEMBERS, coveredCount, type Category, type Slots } from "./menu";
import { readStoredSlots, readStoredTags, type DishInput, type EventInput } from "./validation";

export type { DishInput, EventInput };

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
const parseEvent = (r: RawEvent | undefined): EventRow | null => (r ? { ...r, slots: readStoredSlots(r.slots) } : null);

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

/**
 * The invite slug is the only thing that lets someone find and join a potluck,
 * so it must be unguessable: 96 random bits, and no title in the URL.
 */
function makeSlug() {
  return crypto.randomBytes(12).toString("base64url");
}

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

/**
 * Adds a member if there is room. Returns false when the potluck is full.
 * Check and insert run in one IMMEDIATE transaction, so a double submit can't
 * squeeze an eleventh guest in or hit the primary key.
 */
export function joinEvent(eventId: number, userId: number): boolean {
  return db
    .transaction(() => {
      if (isMember(eventId, userId)) return true;
      if (memberCount(eventId) >= MAX_MEMBERS) return false;
      db.prepare("INSERT INTO members (event_id, user_id) VALUES (?, ?)").run(eventId, userId);
      return true;
    })
    .immediate();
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
const parseDish = (r: RawDish): Dish => ({ ...r, tags: readStoredTags(r.tags) });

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

export type SaveResult =
  | { ok: true; id: number }
  | { ok: false; reason: "not-member" | "gone" | "not-allowed" }
  | { ok: false; reason: "duplicate"; name: string; user_name: string };

const isUniqueViolation = (err: unknown) => (err as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE";

/**
 * Adds a dish, or updates one when `id` is set. Every rule (membership, who may
 * edit, no duplicate names) is checked inside the same IMMEDIATE transaction as
 * the write, and a unique index backs up the duplicate rule.
 */
export function saveDishFor(event: EventRow, userId: number, id: number, d: DishInput): SaveResult {
  const duplicate = (): SaveResult => {
    const dup = findDuplicate(event.id, d.name, id || undefined);
    return dup ? { ok: false, reason: "duplicate", ...dup } : { ok: false, reason: "gone" };
  };
  try {
    return db
      .transaction((): SaveResult => {
        if (!isMember(event.id, userId)) return { ok: false, reason: "not-member" };
        if (findDuplicate(event.id, d.name, id || undefined)) return duplicate();
        if (id) {
          const dish = getDish(id);
          if (!dish || dish.event_id !== event.id) return { ok: false, reason: "gone" };
          if (!canEditDish(dish, event, userId)) return { ok: false, reason: "not-allowed" };
          db.prepare(
            `UPDATE dishes SET name = ?, category = ?, tags = ?, notes = ?, photo = ?, updated_at = datetime('now')
             WHERE id = ?`
          ).run(d.name, d.category, d.tags.join(","), d.notes, d.photo, id);
          return { ok: true, id };
        }
        const newId = Number(
          db
            .prepare(
              `INSERT INTO dishes (event_id, user_id, name, category, tags, notes, photo) VALUES (?, ?, ?, ?, ?, ?, ?)`
            )
            .run(event.id, userId, d.name, d.category, d.tags.join(","), d.notes, d.photo).lastInsertRowid
        );
        return { ok: true, id: newId };
      })
      .immediate();
  } catch (err) {
    if (isUniqueViolation(err)) return duplicate();
    throw err;
  }
}

export function deleteDish(id: number) {
  db.prepare("DELETE FROM dishes WHERE id = ?").run(id);
}

export function canEditDish(dish: Dish, event: EventRow, userId: number) {
  return dish.user_id === userId || event.host_id === userId;
}
