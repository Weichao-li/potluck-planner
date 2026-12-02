/**
 * Form parsing and validation, kept apart from the server actions so the rules can be
 * read (and tested) without cookies, redirects or the database.
 *
 * Every parser returns either `{ data }` or `{ error }`, where `error` is a sentence
 * that can be shown to the person who filled in the form.
 */
import { LIMITS } from "./limits";
import { CATEGORY_IDS, TAG_IDS, type Category, type Slots } from "./menu";
import { isPhotoUrl } from "./photos";

export type Parsed<T> = { data: T; error?: undefined } | { error: string; data?: undefined };

/** A trimmed text field, cut to `max` characters. */
export const field = (fd: FormData, key: string, max = 200) =>
  String(fd.get(key) ?? "")
    .trim()
    .slice(0, max);

// ---- accounts ---------------------------------------------------------------

export type SignupInput = { name: string; username: string; password: string; join: string };
export type LoginInput = { username: string; password: string; join: string };

export const USERNAME_RULE = /^[a-z0-9_.-]{3,30}$/;

export function parseSignup(fd: FormData): Parsed<SignupInput> {
  const name = field(fd, "name", LIMITS.name);
  const username = field(fd, "username", LIMITS.username).toLowerCase();
  const password = String(fd.get("password") ?? "");
  const join = field(fd, "join", 80);
  if (!name) return { error: "Tell us your name so friends know who's bringing what." };
  if (!USERNAME_RULE.test(username)) return { error: "Username: 3–30 letters, numbers, dots, dashes or underscores." };
  if (password.length < LIMITS.passwordMin)
    return { error: `Password must be at least ${LIMITS.passwordMin} characters.` };
  return { data: { name, username, password, join } };
}

export function parseLogin(fd: FormData): Parsed<LoginInput> {
  return {
    data: {
      username: field(fd, "username", LIMITS.username).toLowerCase(),
      password: String(fd.get("password") ?? ""),
      join: field(fd, "join", 80),
    },
  };
}

// ---- events -----------------------------------------------------------------

export type EventInput = { title: string; starts_at: string; location: string; note: string; slots: Slots };

/** True only for a real calendar date and time, e.g. not 2026-02-30 or 25:61. */
export function isRealLocalDateTime(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi));
  return (
    t.getUTCFullYear() === y &&
    t.getUTCMonth() === mo - 1 &&
    t.getUTCDate() === d &&
    t.getUTCHours() === h &&
    t.getUTCMinutes() === mi
  );
}

/** Whole numbers from 0 to the per-course cap; courses with 0 are dropped. */
export function cleanSlots(input: Record<string, unknown>): Slots {
  const out: Slots = {};
  for (const c of CATEGORY_IDS) {
    const n = Math.max(0, Math.min(LIMITS.slotMax, Math.floor(Number(input[c]) || 0)));
    if (n > 0) out[c] = n;
  }
  return out;
}

export function parseEvent(fd: FormData): Parsed<EventInput> {
  const data: EventInput = {
    title: field(fd, "title", LIMITS.title),
    starts_at: field(fd, "starts_at", 20),
    location: field(fd, "location", LIMITS.location),
    note: field(fd, "note", LIMITS.note),
    slots: cleanSlots(Object.fromEntries(CATEGORY_IDS.map((c) => [c, fd.get(`slot_${c}`)]))),
  };
  if (!data.title) return { error: "Give your potluck a name." };
  if (!isRealLocalDateTime(data.starts_at)) return { error: "Pick a date and time." };
  if (Object.keys(data.slots).length === 0) return { error: "Add at least one dish slot." };
  return { data };
}

// ---- dishes -----------------------------------------------------------------

export type DishInput = { name: string; category: Category; tags: string[]; notes: string; photo: string };

/** The dish fields, plus the id when editing an existing dish (0 for a new one). */
export function parseDish(fd: FormData): Parsed<DishInput & { id: number }> {
  const id = Number(fd.get("id")) || 0;
  const name = field(fd, "name", LIMITS.dishName);
  const category = field(fd, "category") as Category;
  const tags = [
    ...new Set(
      fd
        .getAll("tags")
        .map(String)
        .filter((t) => (TAG_IDS as string[]).includes(t))
    ),
  ];
  const notes = field(fd, "notes", LIMITS.dishNotes);
  const photo = field(fd, "photo", LIMITS.photo);
  if (!Number.isInteger(id) || id < 0) return { error: "That dish was removed." };
  if (!name) return { error: "What are you bringing?" };
  if (!CATEGORY_IDS.includes(category)) return { error: "Pick a course." };
  if (photo && !isPhotoUrl(photo)) return { error: "The photo link should start with https://" };
  return { data: { id, name, category, tags, notes, photo } };
}

// ---- stored data --------------------------------------------------------------

/** Slots read back from the database, re-checked rather than trusted. */
export function readStoredSlots(json: string): Slots {
  try {
    const raw: unknown = JSON.parse(json);
    return raw && typeof raw === "object" ? cleanSlots(raw as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Tags read back from the database: only the known ones. */
export const readStoredTags = (csv: string) =>
  csv ? csv.split(",").filter((t) => (TAG_IDS as string[]).includes(t)) : [];
