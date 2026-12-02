"use client";

import { Plus } from "lucide-react";

export default function BringButton({ className = "btn" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event("potluck:bring"))}>
      <Plus size={18} aria-hidden /> Bring a dish
    </button>
  );
}
