import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main>
      <div className="wrap center">
        <p className="label">404</p>
        <h1>This page is not on the ledger</h1>
        <p className="muted">The page you asked for does not exist. Positions and agreements live on the desk.</p>
        <div className="actions" style={{ justifyContent: "center" }}>
          <Link href="/desk" className="btn">Open the desk</Link>
          <Link href="/" className="btn ghost">Home</Link>
        </div>
      </div>
    </main>
  );
}
