/** "6.30 pm" from a stored local "YYYY-MM-DDTHH:mm" */
export function formatTime(local: string) {
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return "";
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 || 12;
  return `${h12}${m ? `.${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

/** "Saturday 5 December, 6.30 pm" */
export function formatWhen(local: string) {
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return local;
  const day = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return `${day}, ${formatTime(local)}`;
}

export const mapsLink = (place: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/** "today", "tomorrow", "in 3 days", "in 2 weeks"; empty once the day has passed. */
export function countdown(local: string, now = new Date()) {
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return "";
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  const days = Math.round((day(d) - day(now)) / 86_400_000);
  if (days < 0) return "";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 14) return `in ${days} days`;
  return `in ${Math.round(days / 7)} weeks`;
}

/** A one-event iCalendar file. Times are "floating" (the guest's local time), like the stored value. */
export function icsFor(
  ev: { slug: string; title: string; starts_at: string; location: string; note: string },
  url: string
) {
  const esc = (s: string) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/([,;])/g, "\\$1");
  const stamp = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(
      d.getHours()
    ).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;
  const start = new Date(ev.starts_at);
  const end = new Date(start.getTime() + 3 * 3600_000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Potluck!//EN",
    "BEGIN:VEVENT",
    `UID:${ev.slug}@potluck`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(ev.title)}`,
    ev.location ? `LOCATION:${esc(ev.location)}` : "",
    `DESCRIPTION:${esc(`${ev.note ? `${ev.note}\n\n` : ""}The menu: ${url}`)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}
