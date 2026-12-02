"use client";

import { useState } from "react";

/** The empty seats in the band double as the invite button. */
export default function InviteSeats({ path, count }: { path: string; count: number }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="invite-seats"
      aria-label={`Copy the invite link to fill ${count} empty ${count === 1 ? "seat" : "seats"}`}
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        try {
          await navigator.clipboard.writeText(url);
        } catch {
          window.prompt("Copy this invite link:", url);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }}
    >
      <span className="seat-row" aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="seat vacant">
            +
          </span>
        ))}
      </span>
      <span className="invite-tip" aria-live="polite">
        {copied ? "Link copied" : `${count} ${count === 1 ? "seat" : "seats"} left`}
      </span>
    </button>
  );
}
