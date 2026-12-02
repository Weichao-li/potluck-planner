"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import {
  createUser,
  currentUser,
  deleteUser,
  endSession,
  passwordMatches,
  startSession,
  usernameTaken,
  verifyUser,
} from "@/lib/auth";
import { isRemoved, markRemoved } from "@/lib/moderation";
import {
  LOGIN_MAX_PER_IP,
  LOGIN_MAX_PER_USER,
  LOGIN_WINDOW_MS,
  SIGNUP_MAX_GLOBAL,
  SIGNUP_MAX_PER_IP,
  SIGNUP_WINDOW_MS,
  clientIp,
  consume,
  isLimited,
  minutesLeft,
  reset,
} from "@/lib/ratelimit";
import * as api from "@/lib/potluck";
import { isPhotoUrl } from "@/lib/photos";
import { CATEGORY_IDS, TAG_IDS, categoryLabel, withArticle, type Category } from "@/lib/menu";
import { LIMITS } from "@/lib/limits";

export type FormState = { error?: string; ok?: boolean; message?: string; nonce?: number; id?: number };

const str = (fd: FormData, k: string, max = 200) =>
  String(fd.get(k) ?? "")
    .trim()
    .slice(0, max);

async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

// ---- auth -----------------------------------------------------------------

/** Message for a locked-out key, using the minutes that key actually has left. */
function lockedMessage(key: string) {
  const m = minutesLeft(key);
  return `Too many failed log-in attempts. Try again in ${m} ${m === 1 ? "minute" : "minutes"}.`;
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const name = str(fd, "name", 60);
  const username = str(fd, "username", 30).toLowerCase();
  const password = String(fd.get("password") ?? "");
  const join = str(fd, "join", 80);

  if (!name) return { error: "Tell us your name so friends know who's bringing what." };
  if (!/^[a-z0-9_.-]{3,30}$/.test(username))
    return { error: "Username: 3–30 letters, numbers, dots, dashes or underscores." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (usernameTaken(username)) return { error: "That username is taken. Try another, or log in." };

  // Counted only after validation, so typos and taken names don't use up the budget.
  // Without a proxy IP, a generous global cap still stops floods without hitting a class demo.
  const ip = clientIp((await headers()).get("x-forwarded-for"));
  const signupOk = ip
    ? consume(`signup:${ip}`, SIGNUP_MAX_PER_IP, SIGNUP_WINDOW_MS)
    : consume("signup:global", SIGNUP_MAX_GLOBAL, SIGNUP_WINDOW_MS);
  if (!signupOk) return { error: "Too many new accounts from here. Please try again later." };

  const user = createUser(username, name, password);
  await startSession(user.id);
  return afterAuth(user.id, join);
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const username = str(fd, "username", 30).toLowerCase();
  const password = String(fd.get("password") ?? "");
  const join = str(fd, "join", 80);

  const userKey = `login:${username}`;
  const ip = clientIp((await headers()).get("x-forwarded-for"));
  // The IP limit is skipped when there is no proxy IP, so visitors don't share one bucket.
  const ipKey = ip ? `login-ip:${ip}` : null;

  if (isLimited(userKey, LOGIN_MAX_PER_USER)) return { error: lockedMessage(userKey) };
  if (ipKey && isLimited(ipKey, LOGIN_MAX_PER_IP)) return { error: lockedMessage(ipKey) };

  const user = verifyUser(username, password);
  if (!user) {
    consume(userKey, LOGIN_MAX_PER_USER, LOGIN_WINDOW_MS);
    if (ipKey) consume(ipKey, LOGIN_MAX_PER_IP, LOGIN_WINDOW_MS);
    return { error: "Username or password doesn't match." };
  }
  reset(userKey);
  await startSession(user.id);
  return afterAuth(user.id, join);
}

/** After signing in from an invite link, join that potluck straight away. */
function afterAuth(userId: number, joinSlug: string): never {
  if (joinSlug) {
    const ev = api.getEvent(joinSlug);
    if (ev && isRemoved(ev.id, userId)) redirect(`/e/${ev.slug}`);
    if (ev) {
      // Same as joinAction: explain why you weren't seated if the table filled up.
      redirect(api.joinEvent(ev.id, userId) ? `/e/${ev.slug}` : `/e/${ev.slug}?full=1`);
    }
  }
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/");
}

// ---- events ---------------------------------------------------------------

/** True only for a real calendar date and time, e.g. not 2026-02-30 or 25:61. */
function isRealLocalDateTime(s: string) {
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

function readEventForm(fd: FormData) {
  const data: api.EventInput = {
    title: str(fd, "title", LIMITS.title),
    starts_at: str(fd, "starts_at", 20),
    location: str(fd, "location", LIMITS.location),
    note: str(fd, "note", LIMITS.note),
    slots: api.cleanSlots(Object.fromEntries(CATEGORY_IDS.map((c) => [c, fd.get(`slot_${c}`)]))),
  };
  if (!data.title) return { error: "Give your potluck a name." } as const;
  if (!isRealLocalDateTime(data.starts_at)) return { error: "Pick a date and time." } as const;
  if (Object.keys(data.slots).length === 0) return { error: "Add at least one dish slot." } as const;
  return { data } as const;
}

export async function createEventAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = readEventForm(fd);
  if ("error" in parsed) return { error: parsed.error };
  const slug = api.createEvent(user.id, parsed.data);
  redirect(`/e/${slug}?created=1`);
}

/**
 * The signed-in user's view of an event: `isHost` says whether they may change it.
 * Redirects to / for a missing event, and to /login when signed out. Never refuses by itself.
 */
async function findEventForUser(slug: string) {
  const user = await requireUser();
  const ev = api.getEvent(slug);
  if (!ev) redirect("/");
  return { user, ev, isHost: ev.host_id === user.id };
}

/** Fails closed: for anyone but the host it redirects to the event page and never returns. */
async function requireHost(slug: string) {
  const { user, ev, isHost } = await findEventForUser(slug);
  if (!isHost) redirect(`/e/${ev.slug}`);
  return { user, ev };
}

export async function updateEventAction(_: FormState, fd: FormData): Promise<FormState> {
  const { ev, isHost } = await findEventForUser(str(fd, "slug"));
  if (!isHost) return { error: "Only the host can edit this potluck." };
  const parsed = readEventForm(fd);
  if ("error" in parsed) return { error: parsed.error };
  api.updateEvent(ev.id, parsed.data);
  revalidatePath(`/e/${ev.slug}`);
  redirect(`/e/${ev.slug}`);
}

export async function deleteEventAction(fd: FormData) {
  const { ev } = await requireHost(str(fd, "slug"));
  api.deleteEvent(ev.id);
  redirect("/");
}

export async function joinAction(fd: FormData) {
  const user = await requireUser();
  const ev = api.getEvent(str(fd, "slug"));
  if (!ev) redirect("/");
  if (isRemoved(ev.id, user.id)) redirect(`/e/${ev.slug}`);
  if (!api.joinEvent(ev.id, user.id)) redirect(`/e/${ev.slug}?full=1`);
  revalidatePath(`/e/${ev.slug}`);
  redirect(`/e/${ev.slug}`);
}

export async function leaveAction(fd: FormData) {
  const user = await requireUser();
  const ev = api.getEvent(str(fd, "slug"));
  if (!ev || ev.host_id === user.id) redirect("/");
  api.leaveEvent(ev.id, user.id);
  redirect("/");
}

// ---- dishes ---------------------------------------------------------------

export async function saveDish(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const ev = api.getEvent(str(fd, "slug"));
  if (!ev) return { error: "This potluck no longer exists." };
  if (!api.isMember(ev.id, user.id)) return { error: "Join this potluck first." };

  const id = Number(fd.get("id")) || 0;
  const name = str(fd, "name", LIMITS.dishName);
  const category = str(fd, "category") as Category;
  const tags = fd
    .getAll("tags")
    .map(String)
    .filter((t) => (TAG_IDS as string[]).includes(t));
  const notes = str(fd, "notes", LIMITS.dishNotes);
  const photo = str(fd, "photo", LIMITS.photo);

  if (!name) return { error: "What are you bringing?" };
  if (!CATEGORY_IDS.includes(category)) return { error: "Pick a course." };
  if (photo && !isPhotoUrl(photo)) return { error: "The photo link should start with https://" };
  const dup = api.findDuplicate(ev.id, name, id || undefined);
  if (dup) return { error: `${dup.user_name} is already bringing “${dup.name}”. Maybe something else?` };

  const payload = { name, category, tags, notes, photo };
  if (id) {
    const dish = api.getDish(id);
    if (!dish || dish.event_id !== ev.id) return { error: "That dish was removed." };
    if (!api.canEditDish(dish, ev, user.id))
      return { error: "Only the person who brought it (or the host) can edit it." };
    api.updateDish(id, payload);
    revalidatePath(`/e/${ev.slug}`);
    return { ok: true, message: `Updated “${name}”.`, nonce: Date.now(), id };
  }

  const newId = api.addDish(ev.id, user.id, payload);
  revalidatePath(`/e/${ev.slug}`);
  return {
    ok: true,
    message: `${name} is on the menu. Thanks for bringing ${withArticle(categoryLabel(category).toLowerCase())}!`,
    nonce: Date.now(),
    id: newId,
  };
}

export async function removeDish(fd: FormData) {
  const user = await requireUser();
  const dish = api.getDish(Number(fd.get("id")));
  if (!dish) return;
  const ev = api.getEvent(str(fd, "slug"));
  if (!ev || ev.id !== dish.event_id) return;
  if (!api.canEditDish(dish, ev, user.id)) return;
  api.deleteDish(dish.id);
  revalidatePath(`/e/${ev.slug}`);
}

// ---- account --------------------------------------------------------------

/** Deletes the signed-in account. Hosted potlucks go too, for everyone. */
export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const key = `delete:${user.id}`;
  if (isLimited(key, LOGIN_MAX_PER_USER)) return { error: "Too many attempts. Try again in a few minutes." };

  // The password alone: a username is visible to anyone, so it can't prove the owner is present.
  const typed = String(fd.get("confirm") ?? "");
  if (!passwordMatches(user.id, typed)) {
    consume(key, LOGIN_MAX_PER_USER, LOGIN_WINDOW_MS);
    return { error: "That password doesn't match." };
  }

  deleteUser(user.id); // cascades to sessions, hosted events, memberships and dishes
  await endSession();
  redirect("/");
}

// ---- host tools -----------------------------------------------------------

/** Host removes a guest (for example, someone who joined from a link that leaked). */
export async function removeMemberAction(fd: FormData) {
  const { ev } = await requireHost(str(fd, "slug"));
  const userId = Number(fd.get("user_id"));
  if (!Number.isInteger(userId) || userId <= 0 || userId === ev.host_id) return;
  if (!api.isMember(ev.id, userId)) return;
  markRemoved(ev.id, userId);
  api.leaveEvent(ev.id, userId);
  revalidatePath(`/e/${ev.slug}`);
}
