import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { getEvent } from "@/lib/potluck";
import { deleteEventAction } from "@/app/actions";
import EventForm from "@/components/EventForm";
import DeleteEventButton from "@/components/DeleteEventButton";

export default async function EditEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = getEvent(slug);
  if (!ev) notFound();
  const user = await currentUser();
  // Not /login?join=…: logging in from there would seat a non-member at the table.
  if (!user) redirect(`/e/${slug}`);
  if (user.id !== ev.host_id) redirect(`/e/${slug}`);

  return (
    <>
      <section className="band">
        <div className="wrap hero compact">
          <Link href={`/e/${slug}`} className="btn line sm">
            <ArrowLeft size={16} aria-hidden /> Back to the menu
          </Link>
          <h1 style={{ marginTop: 22 }}>Edit {ev.title}</h1>
        </div>
      </section>
      <section className="sheet">
        <div className="wrap" style={{ maxWidth: "calc(600px + var(--gutter) * 2)" }}>
          <EventForm initial={{ ...ev }} />

          <div className="cancel-zone">
            <h2>Cancel this potluck</h2>
            <p>Deletes the event, its guest list and every dish for everyone. This can&apos;t be undone.</p>
            <form action={deleteEventAction}>
              <input type="hidden" name="slug" value={slug} />
              <DeleteEventButton title={ev.title} />
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
