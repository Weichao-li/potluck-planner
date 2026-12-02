import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy · Potluck!" };

export default function PrivacyPage() {
  return (
    <>
      <section className="band">
        <div className="wrap hero compact">
          <h1>Your data at the table</h1>
          <p className="lede">What Potluck! keeps, who sees it, and how to take it all back.</p>
        </div>
      </section>
      <section className="sheet narrow">
        <div className="wrap prose">
          <h2>What we keep</h2>
          <ul>
            <li>
              Your account: display name, username, and your password as a bcrypt hash (never the password itself).
            </li>
            <li>Potlucks you host: title, date, place, your note and the courses you asked for.</li>
            <li>Dishes you bring: name, course, dietary tags, notes and an optional photo link.</li>
            <li>
              Which potlucks you&apos;ve joined, and a short list of guests a host removed, so they can&apos;t rejoin.
            </li>
          </ul>

          <h2>Who can see it</h2>
          <p>
            Only people at the same table. Someone with the invite link but no seat sees the title, the date, the
            host&apos;s first name and how many seats are taken, but not the address, the note, the guest names or the
            menu. There is no tracking or analytics. Dish photos load from wherever their link points, so that site sees
            your IP address when the menu shows the photo (no referrer is sent).
          </p>

          <h2>The one cookie</h2>
          <p>
            <code>potluck_session</code> keeps you logged in. It&apos;s strictly necessary, httpOnly, and holds a random
            token; the server stores only a hash of it. Sessions end after 30 days or when you log out, and expired ones
            are deleted.
          </p>

          <h2>How long we keep it</h2>
          <p>
            Until you delete it. Leaving a potluck removes your dishes from it. A host cancelling a potluck deletes the
            event, its guest list and every dish.
          </p>

          <h2>Deleting your account</h2>
          <p>
            Go to <Link href="/account">your account</Link> and confirm with your password. Your account, sessions,
            memberships and dishes are deleted at once, and so are potlucks you host, for everyone at them.
          </p>
        </div>
      </section>
    </>
  );
}
