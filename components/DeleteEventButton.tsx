"use client";

import { Trash2 } from "lucide-react";

export default function DeleteEventButton({ title }: { title: string }) {
  return (
    <button
      className="btn line danger"
      onClick={(e) => {
        if (!confirm(`Delete “${title}” for everyone? This can't be undone.`)) e.preventDefault();
      }}
    >
      <Trash2 size={16} aria-hidden /> Delete the potluck
    </button>
  );
}
