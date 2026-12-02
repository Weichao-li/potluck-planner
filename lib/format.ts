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
