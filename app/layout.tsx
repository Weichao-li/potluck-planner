import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Gloock, Hanken_Grotesk } from "next/font/google";
import { LogOut } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { logout } from "./actions";
import "./globals.css";

const display = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-display" });
const ui = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-ui" });

export const metadata: Metadata = {
  title: "Potluck!",
  description: "Plan a potluck for up to ten friends: claim dishes, see what's missing, no doubled-up potato salad.",
};

export const viewport: Viewport = { themeColor: "#7A2B1F" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en" className={`${display.variable} ${ui.variable}`}>
      <body>
        <header className="band">
          <div className="wrap wide nav">
            <Link href="/" className="brand">
              Potluck!
            </Link>
            {user ? (
              <div className="who-me">
                <Link href="/account" className="name" title="Your account">
                  {user.name}
                </Link>
                <Link
                  href="/account"
                  className="seal"
                  aria-label="Your account"
                  title="Your account"
                  style={{ textDecoration: "none" }}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </Link>
                <form action={logout}>
                  <button className="icon-btn" title="Log out" aria-label="Log out">
                    <LogOut size={18} />
                  </button>
                </form>
              </div>
            ) : (
              <Link href="/login" className="btn line sm">
                Log in
              </Link>
            )}
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="wrap wide">
            Potluck! · for tables of ten or fewer · <Link href="/privacy">Privacy</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
