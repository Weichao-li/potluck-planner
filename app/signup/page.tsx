import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getEvent } from "@/lib/potluck";
import AuthForm from "@/components/AuthForm";
import { givenName } from "@/lib/menu";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ join?: string }> }) {
  const { join } = await searchParams;
  if (await currentUser()) redirect(join ? `/e/${join}` : "/new");
  const ev = join ? getEvent(join) : null;

  return (
    <>
      <section className="band">
        <div className="wrap hero compact">
          <h1>{ev ? `You're invited to ${ev.title}` : "Start your potluck"}</h1>
          <p className="lede">
            {ev
              ? `${givenName(ev.host_name)} saved you a seat. Pick a name and password so you can claim a dish and change it later.`
              : "Make an account, then set the menu. It takes about a minute."}
          </p>
        </div>
      </section>
      <section className="sheet narrow">
        <div className="wrap">
          <AuthForm mode="signup" join={ev?.slug} />
        </div>
      </section>
    </>
  );
}
