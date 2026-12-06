"use client";
import Link from "next/link";
import { useState } from "react";
import { Status, useApi } from "@/components/ui";
import { useWallet } from "@/components/Wallet";
import { api } from "@/lib/api";

interface Notice { id: string; kind: string; repo_id: number | null; agreement_id: number | null; body_text: string; sha256: string; created_at: string }

export default function Notices() {
  const { account } = useWallet();
  const list = useApi(() => api<{ notices: Notice[] }>(`/notices${account ? `?account=${account}` : ""}`), [account]);
  const [open, setOpen] = useState<string>();
  return (
    <main>
      <div className="wrap">
        <h1>Notices</h1>
        <p className="muted">
          Margin calls, repurchase dates and defaults, issued from on-chain state. Each carries a SHA-256 of its canonical JSON and cites the governing clause.
        </p>
        <Status error={list.error} loading={list.loading && !list.data} />
        {list.data?.notices.map((n) => (
          <div className="card" key={n.id} style={{ marginBottom: "0.8rem" }}>
            <div className="label">{n.kind.replaceAll("_", " ")} · {new Date(n.created_at).toISOString().slice(0, 19).replace("T", " ")}Z</div>
            <h3 style={{ color: "var(--ink)" }}>{n.body_text.split("\n")[0]}</h3>
            <div className="actions" style={{ marginTop: 0 }}>
              {n.repo_id !== null && <Link href={`/repos/${n.repo_id}`}>Repo #{n.repo_id}</Link>}
              <button className="btn small ghost" onClick={() => setOpen(open === n.id ? undefined : n.id)}>{open === n.id ? "Hide" : "Read notice"}</button>
            </div>
            {open === n.id && <pre className="body">{n.body_text}</pre>}
          </div>
        ))}
        {list.data?.notices.length === 0 && <p className="muted">No notices. A notice appears when a margin call opens, a repurchase date nears, or a default becomes available.</p>}
      </div>
    </main>
  );
}
