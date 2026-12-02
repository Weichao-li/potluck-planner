import { currentUser } from "@/lib/auth";
import { icsFor } from "@/lib/format";
import * as api from "@/lib/potluck";

/** Add-to-calendar file. Members only, since it carries the address. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ev = api.getEvent(slug);
  const user = await currentUser();
  if (!ev || !user || !api.isMember(ev.id, user.id)) return new Response("Not found", { status: 404 });
  const url = new URL(`/e/${ev.slug}`, req.url).toString();
  return new Response(icsFor(ev, url), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${ev.slug}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
