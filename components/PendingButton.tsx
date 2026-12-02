"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/**
 * Submit button for one-click server-action forms (join, leave, remove, delete).
 * While the action runs it is disabled and shows `pendingLabel`, so a second click
 * does nothing and the person can see something is happening. `confirmText`, when
 * set, asks first.
 */
export default function PendingButton({
  children,
  pendingLabel,
  confirmText,
  className = "btn",
  style,
  ariaLabel,
}: {
  children: ReactNode;
  pendingLabel: ReactNode;
  confirmText?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      style={style}
      disabled={pending}
      aria-busy={pending || undefined}
      aria-label={ariaLabel}
      onClick={(e) => {
        if (confirmText && !confirm(confirmText)) e.preventDefault();
      }}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
