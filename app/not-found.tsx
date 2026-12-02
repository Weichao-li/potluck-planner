import Link from "next/link";

/** Shown for a mistyped or cancelled invite link, or any other missing page. */
export default function NotFound() {
  return (
    <div className="wrap wide locked">
      <h2>No table here</h2>
      <p>This potluck doesn&apos;t exist, or the host cancelled it. Check the invite link with whoever sent it.</p>
      <div>
        <Link href="/" className="btn">
          Back to potlucks
        </Link>
      </div>
    </div>
  );
}
