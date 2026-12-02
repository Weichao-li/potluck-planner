"use client";

/** Host-only. Removing a guest also removes their dishes and bars them from rejoining, so ask first. */
export default function RemoveMemberButton({ name, title }: { name: string; title: string }) {
  return (
    <button
      className="link-btn"
      style={{ color: "var(--ox)", fontSize: 14, marginLeft: 8 }}
      aria-label={`Remove ${name} from the potluck`}
      onClick={(e) => {
        if (
          !confirm(
            `Remove ${name} from “${title}”? Their dishes come off the menu, and they won’t be able to rejoin with the invite link.`
          )
        )
          e.preventDefault();
      }}
    >
      Remove
    </button>
  );
}
