"use client";

/** Host-only. Removing a guest also removes their dishes, so ask first. */
export default function RemoveMemberButton({ name, title }: { name: string; title: string }) {
  return (
    <button
      className="link-btn leave"
      aria-label={`Remove ${name} from the potluck`}
      onClick={(e) => {
        if (!confirm(`Remove ${name} from “${title}”? Their dishes come off the menu too.`)) e.preventDefault();
      }}
    >
      Remove
    </button>
  );
}
