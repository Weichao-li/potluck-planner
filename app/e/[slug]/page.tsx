import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarDays, MapPin, Settings } from "lucide-react";
import { currentUser } from "@/lib/auth";
import * as api from "@/lib/potluck";
import { CATEGORIES, MAX_MEMBERS, TAGS, categoryLabel } from "@/lib/menu";
import { formatWhen, mapsLink } from "@/lib/format";
import { joinAction, leaveAction } from "@/app/actions";
import CopyLink from "@/components/CopyLink";
import BringButton from "@/components/BringButton";
import LeaveButton from "@/components/LeaveButton";
import EventBoard, { type BoardDish } from "@/components/EventBoard";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ created?: string; full?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ev = api.getEvent((await params).slug);
  return { title: ev ? `${ev.title} · Potluck!` : "Potluck!" };
}

const listJoin = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export default async function EventPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { created, full } = await searchParams;
  const ev = api.getEvent(slug);
  if (!ev) notFound();

  const user = await currentUser();
  const member = user ? api.isMember(ev.id, user.id) : false;
  const isHost = user?.id === ev.host_id;
  const people = api.members(ev.id);
  const dishes = member ? api.dishes(ev.id) : [];
  const seatsLeft = MAX_MEMBERS - people.length;

  // A slot counts as covered once someone brings a dish of that course.
  const courses = CATEGORIES.filter((c) => (ev.slots[c.id] ?? 0) > 0);
  const target = courses.reduce((n, c) => n + (ev.slots[c.id] ?? 0), 0);
  const count = (id: string) => dishes.filter((d) => d.category === id).length;
  const covered = courses.reduce((n, c) => n + Math.min(count(c.id), ev.slots[c.id] ?? 0), 0);
  const needs = courses
    .map((c) => ({ c, n: (ev.slots[c.id] ?? 0) - count(c.id) }))
    .filter((x) => x.n > 0)
    .map((x) => `${x.n} ${categoryLabel(x.c.id, x.n).toLowerCase()}`);
  const diet = TAGS.map((t) => ({ ...t, n: dishes.filter((d) => d.tags.includes(t.id)).length })).filter((t) => t.n);

  return (
    <>
      <section className="band">
        <div className="wrap wide ev-hero">
          <p className="host">{isHost ? "You're hosting" : `${ev.host_name.split(" ")[0]} is hosting`}</p>
          <h1>{ev.title}</h1>
          <div className="ev-meta">
            <span>
              <CalendarDays size={17} aria-hidden /> {formatWhen(ev.starts_at)}
            </span>
            {member && ev.location && (
              <a href={mapsLink(ev.location)} target="_blank" rel="noreferrer">
                <MapPin size={17} aria-hidden /> {ev.location}
              </a>
            )}
          </div>
          {member && ev.note && (
            <p className="ev-note">
              <b>{isHost ? "Your note:" : `From ${ev.host_name.split(" ")[0]}:`}</b> {ev.note}
            </p>
          )}

          <div className="ev-foot">
            <div className="seats" aria-label={`${people.length} of ${MAX_MEMBERS} seats taken`}>
              <span className="seat-row" aria-hidden>
                {people.map((p) => (
                  // Guests' names stay private until you take a seat.
                  <span
                    key={p.id}
                    className={`seat${p.id === ev.host_id ? " host" : ""}`}
                    title={member ? p.name : undefined}
                  >
                    {member ? p.name.slice(0, 1).toUpperCase() : ""}
                  </span>
                ))}
                {Array.from({ length: seatsLeft }, (_, i) => (
                  <span key={`e${i}`} className="seat vacant" />
                ))}
              </span>
              <span className="count num">
                {seatsLeft === 0 ? "Table's full" : `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`}
              </span>
            </div>

            <div className="ev-actions">
              {member ? (
                <>
                  <span className="primary-desktop">
                    <BringButton />
                  </span>
                  <CopyLink path={`/e/${ev.slug}`} />
                  {isHost && (
                    <Link href={`/e/${ev.slug}/edit`} className="btn line" aria-label="Edit event">
                      <Settings size={17} aria-hidden /> Edit
                    </Link>
                  )}
                </>
              ) : seatsLeft === 0 ? null : user ? (
                <form action={joinAction}>
                  <input type="hidden" name="slug" value={ev.slug} />
                  <button className="btn">Take a seat</button>
                </form>
              ) : (
                <>
                  <Link href={`/signup?join=${ev.slug}`} className="btn">
                    Take a seat
                  </Link>
                  <Link href={`/login?join=${ev.slug}`} className="btn line">
                    I have an account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {(full || (created && isHost)) && (
        <div className="wrap wide">
          <p className={full ? "error" : "notice"} role="status" style={full ? { marginTop: 16 } : undefined}>
            {full
              ? `Sorry, this potluck already has ${MAX_MEMBERS} people.`
              : `Your potluck is ready. Copy the invite link and send it to your group (up to ${MAX_MEMBERS} people).`}
          </p>
        </div>
      )}

      {member ? (
        <>
          <section className="needed" aria-label="Menu progress">
            <div className="wrap wide">
              <div className="capacity">
                <span className="ticks" aria-hidden>
                  {Array.from({ length: target }, (_, i) => (
                    <i key={i} className={i < covered ? "on" : ""} />
                  ))}
                </span>
                <span className="num">
                  {covered} of {target} dishes claimed
                </span>
              </div>
              <p className={`what${needs.length ? "" : " done"}`}>
                {needs.length ? `Still needed: ${listJoin(needs)}` : "Every course is covered. Extras welcome."}
              </p>
              {diet.length > 0 && (
                <p className="diet-line">
                  On the menu so far: {listJoin(diet.map((t) => `${t.n} ${t.label.toLowerCase()}`))}
                </p>
              )}
            </div>
          </section>

          <div className="wrap wide ev-body">
            <EventBoard
              slug={ev.slug}
              slots={ev.slots}
              meId={user!.id}
              dishes={dishes.map<BoardDish>((d) => ({
                id: d.id,
                name: d.name,
                category: d.category,
                tags: d.tags,
                notes: d.notes,
                photo: d.photo,
                user_id: d.user_id,
                user_name: d.user_name,
                canEdit: api.canEditDish(d, ev, user!.id),
              }))}
            />

            <aside className="guests" aria-labelledby="guests-h">
              <h2 id="guests-h">At the table</h2>
              <ul className="guest-list">
                {people.map((p) => {
                  const brings = dishes.filter((d) => d.user_id === p.id).length;
                  return (
                    <li key={p.id}>
                      <span className={`initial${p.id === ev.host_id ? " host" : ""}`} aria-hidden>
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                      {p.name}
                      <span className="role sc num">
                        {p.id === ev.host_id ? "Host" : brings ? `${brings} dish${brings > 1 ? "es" : ""}` : "—"}
                      </span>
                    </li>
                  );
                })}
                {seatsLeft > 0 && (
                  <li className="open">
                    <span className="initial" aria-hidden />
                    {seatsLeft} empty {seatsLeft === 1 ? "seat" : "seats"}
                  </li>
                )}
              </ul>
              {!isHost && (
                <form action={leaveAction}>
                  <input type="hidden" name="slug" value={ev.slug} />
                  <LeaveButton title={ev.title} dishCount={dishes.filter((d) => d.user_id === user!.id).length} />
                </form>
              )}
            </aside>
          </div>
        </>
      ) : (
        <div className="wrap wide locked">
          <h2>The menu is for guests</h2>
          <p>
            Take a seat to see the address, who&apos;s coming and what everyone is bringing. There{" "}
            {seatsLeft === 1 ? "is 1 seat" : `are ${seatsLeft} seats`} left at this table.
          </p>
        </div>
      )}
    </>
  );
}
