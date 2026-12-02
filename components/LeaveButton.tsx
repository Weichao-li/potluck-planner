"use client";

import PendingButton from "./PendingButton";

/** Leaving deletes your dishes, so ask first (like removing a dish or deleting the event). */
export default function LeaveButton({ title, dishCount }: { title: string; dishCount: number }) {
  const dishes = dishCount === 1 ? "your dish comes" : `your ${dishCount} dishes come`;
  const message = dishCount
    ? `Leave “${title}”? You’ll give up your seat and ${dishes} off the menu.`
    : `Leave “${title}”? You’ll give up your seat.`;
  return (
    <PendingButton className="link-btn leave" confirmText={message} pendingLabel="Leaving…">
      Leave this potluck (removes your dishes)
    </PendingButton>
  );
}
