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
import { categoryLabel, withArticle } from "@/lib/menu";
import { field as str, parseDish, parseEvent, parseLogin, parseSignup } from "@/lib/validation";

export type FormState = { error?: string; ok?: boolean; message?: string; nonce?: number; id?: number };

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
  const parsed = parseSignup(fd);
  if (parsed.error !== undefined) return { error: parsed.error };
  const { name, username, password, join } = parsed.data;
  if (usernameTaken(username)) return { error: TAKEN };

  // Counted only after validation, so typos and taken names don't use up the budget.
  // Without a proxy IP, a generous global cap still stops floods without hitting a class demo.
  const ip = clientIp((await headers()).get("x-forwarded-for"));
  const signupOk = ip
    ? consume(`signup:${ip}`, SIGNUP_MAX_PER_IP, SIGNUP_WINDOW_MS)
    : consume("signup:global", SIGNUP_MAX_GLOBAL, SIGNUP_WINDOW_MS);
  if (!signupOk) return { error: "Too many new accounts from here. Please try again later." };

  const user = createUser(username, name, password);
  if (!user) return { error: TAKEN }; // someone took it between the check and the insert
  await startSession(user.id);
  return afterAuth(user.id, join);
}

const TAKEN = "That username is taken. Try another, or log in.";

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const { username, password, join } = parseLogin(fd).data!;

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

export async function createEventAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = parseEvent(fd);
  if (parsed.error !== undefined) return { error: parsed.error };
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
  const parsed = parseEvent(fd);
  if (parsed.error !== undefined) return { error: parsed.error };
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
  const parsed = parseDish(fd);
  if (parsed.error !== undefined) return { error: parsed.error };
  const { id, ...dish } = parsed.data;

  const result = api.saveDishFor(ev, user.id, id, dish);
  if (!result.ok) {
    switch (result.reason) {
      case "not-member":
        return { error: "Join this potluck first." };
      case "gone":
        return { error: "That dish was removed." };
      case "not-allowed":
        return { error: "Only the person who brought it (or the host) can edit it." };
      case "duplicate":
        return { error: `${result.user_name} is already bringing “${result.name}”. Maybe something else?` };
    }
  }

  revalidatePath(`/e/${ev.slug}`);
  const message = id
    ? `Updated “${dish.name}”.`
    : `${dish.name} is on the menu. Thanks for bringing ${withArticle(categoryLabel(dish.category).toLowerCase())}!`;
  return { ok: true, message, nonce: Date.now(), id: result.id };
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
