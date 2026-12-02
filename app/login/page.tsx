import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getEvent } from "@/lib/potluck";
import AuthForm from "@/components/AuthForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ join?: string }> }) {
  const { join } = await searchParams;
  if (await currentUser()) redirect(join ? `/e/${join}` : "/");
  const ev = join ? getEvent(join) : null;

  return (
    <>
      <section className="band">
        <div className="wrap hero compact">
          <h1>{ev ? `Back for ${ev.title}?` : "Welcome back"}</h1>
          <p className="lede">Log in to see the menu and change what you&apos;re bringing.</p>
        </div>
      </section>
      <section className="sheet narrow">
        <div className="wrap">
          <AuthForm mode="login" join={ev?.slug} />
        </div>
      </section>
    </>
  );
}
