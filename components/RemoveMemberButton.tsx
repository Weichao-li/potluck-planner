"use client";

import PendingButton from "./PendingButton";

/** Host-only. Removing a guest also removes their dishes and bars them from rejoining, so ask first. */
export default function RemoveMemberButton({ name, title }: { name: string; title: string }) {
  return (
    <PendingButton
      className="link-btn remove-guest"
      ariaLabel={`Remove ${name} from the potluck`}
      confirmText={`Remove ${name} from “${title}”? Their dishes come off the menu, and they won’t be able to rejoin with the invite link.`}
      pendingLabel="Removing…"
    >
      Remove
    </PendingButton>
  );
}
