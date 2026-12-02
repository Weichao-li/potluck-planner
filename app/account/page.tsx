import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentUser } from "@/lib/auth";
import DeleteAccountForm from "@/components/DeleteAccountForm";

export const metadata = { title: "Your account · Potluck!" };

export default async function AccountPage() {
  const user = await currentUser();
  if (!user) redirect("/login");

  return (
    <>
      <section className="band">
        <div className="wrap hero compact">
          <Link href="/" className="btn line sm">
            <ArrowLeft size={16} aria-hidden /> Back to potlucks
          </Link>
          <h1 style={{ marginTop: 22 }}>Your account</h1>
          <p className="lede">
            Signed in as {user.name} (@{user.username}).
          </p>
        </div>
      </section>
      <section className="sheet">
        <div className="wrap" style={{ maxWidth: "calc(600px + var(--gutter) * 2)" }}>
          <div className="cancel-zone">
            <h2>Delete your account</h2>
            <p>
              This permanently deletes your account, your seat and dishes at every potluck, and{" "}
              <strong>any potluck you host, for everyone coming to it</strong>. This can&apos;t be undone.
            </p>
            <DeleteAccountForm />
          </div>
        </div>
      </section>
    </>
  );
}
