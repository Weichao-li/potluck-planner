"use client";

import { Check, Link as LinkIcon } from "lucide-react";
import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn line"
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
      {copied ? <Check size={17} aria-hidden /> : <LinkIcon size={17} aria-hidden />}
      <span aria-live="polite">{copied ? "Link copied" : "Copy invite link"}</span>
    </button>
  );
}
