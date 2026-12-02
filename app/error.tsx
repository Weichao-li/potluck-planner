"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Backstop for unexpected errors in a page. Expected failures return form errors instead. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="wrap wide locked">
      <h2>Something went wrong</h2>
      <p>The table hit a snag. Try again, or head back to your potlucks.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="btn" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/" className="btn line">
          Back to potlucks
        </Link>
      </div>
    </div>
  );
}
