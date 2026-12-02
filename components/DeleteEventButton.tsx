"use client";

import { Trash2 } from "lucide-react";
import PendingButton from "./PendingButton";

export default function DeleteEventButton({ title }: { title: string }) {
  return (
    <PendingButton
      className="btn line danger"
      confirmText={`Delete “${title}” for everyone? This can't be undone.`}
      pendingLabel="Deleting…"
    >
      <Trash2 size={16} aria-hidden /> Delete the potluck
    </PendingButton>
  );
}
