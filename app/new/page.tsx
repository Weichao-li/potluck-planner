import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import EventForm from "@/components/EventForm";

export default async function NewEventPage() {
  if (!(await currentUser())) redirect("/signup");
  return (
    <>
      <section className="band">
        <div className="wrap hero compact">
          <h1>Set the table</h1>
          <p className="lede">Name the night and decide what the menu needs. You&apos;ll get an invite link next.</p>
        </div>
      </section>
      <section className="sheet">
        <div className="wrap" style={{ maxWidth: "calc(600px + var(--gutter) * 2)" }}>
          <EventForm />
        </div>
      </section>
    </>
  );
}
