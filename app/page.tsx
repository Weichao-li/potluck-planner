import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { eventsForUser } from "@/lib/potluck";
import { MAX_MEMBERS } from "@/lib/menu";
import { formatTime } from "@/lib/format";

export default async function Home() {
  const user = await currentUser();
  if (!user) return <Landing />;

  const events = eventsForUser(user.id);
  return (
    <>
      <section className="band">
        <div className="wrap wide hero compact">
          <h1>{user.name.split(" ")[0]}&apos;s potlucks</h1>
          <div style={{ marginTop: 22 }}>
            <Link href="/new" className="btn">
              <Plus size={18} aria-hidden /> Host a potluck
            </Link>
          </div>
        </div>
      </section>

      <section className="sheet">
        <div className="wrap wide">
          {events.length === 0 ? (
            <div className="empty">
              <h3>No potlucks yet</h3>
              <p>Host one and send the link to your group, or open an invite link a friend sent you.</p>
              <Link href="/new" className="btn">
                <Plus size={18} aria-hidden /> Host a potluck
              </Link>
            </div>
          ) : (
            <div className="events">
              {events.map((e) => {
                const target = Object.values(e.slots).reduce((a, b) => a + (b ?? 0), 0);
                const d = new Date(e.starts_at);
                return (
                  <Link key={e.id} href={`/e/${e.slug}`} className="event-row">
                    <span className="date">
                      <span>{d.toLocaleDateString("en-GB", { month: "short" })}</span>
                      <b className="num">{d.getDate()}</b>
                    </span>
                    <span>
                      <h3>{e.title}</h3>
                      <p className="sub num">
                        {d.toLocaleDateString("en-GB", { weekday: "long" })}, {formatTime(e.starts_at)} ·{" "}
                        {e.dishCount} of {target} dishes · {e.memberCount}/{MAX_MEMBERS} at the table
                        {e.host_id === user.id ? " · you're hosting" : ""}
                      </p>
                    </span>
                    <ChevronRight className="go" size={22} aria-hidden />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function Landing() {
  return (
    <>
      <section className="band">
        <div className="wrap wide landing-hero">
          <div>
            <h1>Everyone brings something.</h1>
            <p className="lede">
              Set the menu, share one link, and let your friends claim the courses. Nobody turns up with the third potato
              salad, and the vegans know exactly what they can eat.
            </p>
            <div className="actions">
              <Link href="/signup" className="btn">
                <Plus size={18} aria-hidden /> Host a potluck
              </Link>
              <Link href="/login" className="btn line">
                Log in
              </Link>
            </div>
          </div>

          <figure className="menu-card" aria-label="Example menu">
            <div className="mc-head">
              <h2>Autumn Harvest</h2>
              <p>Saturday, 6.30 pm · Maya&apos;s place</p>
            </div>
            <div className="mc-course">
              <span className="sc">Mains</span>
              <div className="dish">
                <span className="name">Butternut squash lasagna</span>
                <span className="leader" />
                <span className="by">Maya</span>
              </div>
              <div className="open-line" style={{ cursor: "default" }}>
                <span className="name">Open main</span>
                <span className="leader" />
                <span className="claim">
                  <Plus size={16} aria-hidden /> Claim
                </span>
              </div>
            </div>
            <div className="mc-course">
              <span className="sc">Sides</span>
              <div className="dish">
                <span className="name">Maple-roasted carrots</span>
                <span className="leader" />
                <span className="by">Sam</span>
                <div className="details">
                  <span className="diet">Vegan</span>
                  <span className="diet">Gluten-Free</span>
                </div>
              </div>
            </div>
            <div className="mc-course">
              <span className="sc">Drinks</span>
              <div className="dish" style={{ borderBottom: 0 }}>
                <span className="name">Mulled apple cider</span>
                <span className="leader" />
                <span className="by">Leo</span>
              </div>
            </div>
            <figcaption className="mc-foot">6 of 8 dishes claimed · still needed: 1 main, 1 dessert</figcaption>
          </figure>
        </div>
      </section>

      <section className="sheet">
        <div className="wrap wide">
          <div className="how">
            <div>
              <span className="step" aria-hidden>
                1
              </span>
              <h3>Set the menu</h3>
              <p>Two mains, three sides, a dessert or two. You decide what the table needs.</p>
            </div>
            <div>
              <span className="step" aria-hidden>
                2
              </span>
              <h3>Share one link</h3>
              <p>Friends take a seat in seconds. Each potluck holds up to {MAX_MEMBERS} people.</p>
            </div>
            <div>
              <span className="step" aria-hidden>
                3
              </span>
              <h3>Claim a course</h3>
              <p>Everyone sees what&apos;s missing, tags allergens, and can change their dish any time.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
