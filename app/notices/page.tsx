"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Status, useApi } from "@/components/ui";
import { useWallet } from "@/components/Wallet";
import { api } from "@/lib/api";
import { noticeHash } from "@/lib/canonical";
import { NOTICE_KINDS, kindLabel } from "@/lib/notices";

interface Notice {
  id: string; kind: string; repo_id: number | null; agreement_id: number | null;
  payload: Record<string, unknown>; body_text: string; sha256: string; created_at: string;
}

/**
 * Recomputes the notice's SHA-256 from its payload in the browser and
 * compares it with the hash the notice states. A mismatch means the payload
 * or the hash was changed after issue.
 */
function HashCheck({ notice }: { notice: Notice }) {
  const [ok, setOk] = useState<boolean>();
  useEffect(() => {
    let live = true;
    noticeHash(notice.payload).then((h) => live && setOk(h === notice.sha256), () => live && setOk(false));
    return () => {
      live = false;
    };
  }, [notice.payload, notice.sha256]);
  if (ok === undefined) return null;
  return ok
    ? <span className="pill ok" title={`SHA-256 ${notice.sha256}, recomputed in your browser`}>hash verified</span>
    : <span className="pill bad" title={`stated ${notice.sha256}`}>hash does not match payload</span>;
}

export default function Notices() {
  const { account } = useWallet();
  const [kind, setKind] = useState("");
  const list = useApi(() => {
    const q = new URLSearchParams();
    if (account) q.set("account", account);
    if (kind) q.set("kind", kind);
    return api<{ notices: Notice[] }>(`/notices${q.size ? `?${q}` : ""}`);
  }, [account, kind]);
  const [open, setOpen] = useState<string>();
  return (
    <main>
      <div className="wrap">
        <h1>Notices</h1>
        <p className="muted">
          Margin calls, repurchase dates and defaults, issued from on-chain state. Each carries a SHA-256 of its canonical JSON and cites the governing clause.
        </p>
        <div className="row" style={{ marginBottom: "1rem" }}>
          <label>Kind
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">All notices</option>
              {NOTICE_KINDS.map((k) => <option key={k} value={k}>{kindLabel(k)}</option>)}
            </select>
          </label>
        </div>
        <Status error={list.error} loading={list.loading && !list.data} />
        {list.data?.notices.map((n) => (
          <div className="card" key={n.id} style={{ marginBottom: "0.8rem" }}>
            <div className="label">{kindLabel(n.kind)} · {new Date(n.created_at).toISOString().slice(0, 19).replace("T", " ")}Z</div>
            <h3 style={{ color: "var(--ink)" }}>{n.body_text.split("\n")[0]}</h3>
            <div className="actions" style={{ marginTop: 0 }}>
              <HashCheck notice={n} />
              {n.repo_id !== null && <Link href={`/repos/${n.repo_id}`}>Repo #{n.repo_id}</Link>}
              <button className="btn small ghost" onClick={() => setOpen(open === n.id ? undefined : n.id)}>{open === n.id ? "Hide" : "Read notice"}</button>
            </div>
            {open === n.id && <pre className="body">{n.body_text}</pre>}
          </div>
        ))}
        {list.data?.notices.length === 0 && <p className="muted">{kind ? "No notices of this kind." : "No notices. A notice appears when a margin call opens, a repurchase date nears, or a default becomes available."}</p>}
      </div>
    </main>
  );
}
