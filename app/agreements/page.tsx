"use client";
import { Address } from "@/components/Address";
import { useState } from "react";
import { Status, StatusPill, useAction, useApi } from "@/components/ui";
import { VerifyCopy } from "@/components/VerifyCopy";
import { useWallet } from "@/components/Wallet";
import { api, postBytes } from "@/lib/api";
import { invoke } from "@/lib/chain";
import { variant } from "@/lib/variant";
import { hexToBytes, sha256Hex, when } from "@/lib/format";

interface Doc { location: string; size_bytes: number; verified_at: string }
interface Agreement {
  id: number; party_a: string; party_b: string; status: string; signed_at: number; proposed_at: number;
  terms: { kind: string; document_hash: string; margin_deadline_secs: number; repurchase_grace_secs: number };
  document: Doc | null; document_verified: boolean;
}

export default function Agreements() {
  const { account, connect } = useWallet();
  const list = useApi(() => api<{ agreements: Agreement[] }>(`/agreements${account ? `?account=${account}` : ""}`), [account]);
  const { busy, run, feedback } = useAction(() => void list.reload());

  const [counterparty, setCounterparty] = useState("");
  const [kind, setKind] = useState<"Gmra2011" | "Mra1996">("Gmra2011");
  const [margin, setMargin] = useState("3600");
  const [grace, setGrace] = useState("1800");
  const [file, setFile] = useState<File | null>(null);
  const [hash, setHash] = useState("");
  // The outcome of the last document registration, shown on that agreement's card.
  const [registration, setRegistration] = useState<{ id: number; ok: boolean; text: string }>();

  async function onFile(f: File | null) {
    setFile(f);
    setHash(f ? await sha256Hex(await f.arrayBuffer()) : "");
  }

  async function propose(e: React.FormEvent) {
    e.preventDefault();
    if (!account) return connect();
    await run(() => invoke(account, "propose_agreement", {
      proposer: account, counterparty,
      terms: {
        kind: variant(kind), document_hash: hexToBytes(hash),
        margin_deadline_secs: BigInt(margin), repurchase_grace_secs: BigInt(grace),
      },
    }), "Agreement proposal");
  }

  async function register(id: number, f: File) {
    setRegistration(undefined);
    try {
      await upload(id, f);
      setRegistration({ id, ok: true, text: `${f.name} hashes to the signed value and is now registered.` });
    } catch (e) {
      setRegistration({ id, ok: false, text: e instanceof Error ? e.message : String(e) });
    }
  }

  async function upload(id: number, f: File) {
    await postBytes(`/agreements/${id}/document`, f, { filename: f.name });
    void list.reload();
  }

  return (
    <main>
      <div className="wrap">
        <h1>Master agreements</h1>
        <p className="muted">
          The executed GMRA or MRA stays off chain. Its SHA-256 is signed on chain, and a document is registered here only if it hashes to that value.
        </p>
        <Status error={list.error} loading={list.loading && !list.data} />
        <div className="grid">
          {list.data?.agreements.map((a) => (
            <div className="card" key={a.id}>
              <h3>#{a.id} {a.terms.kind === "Gmra2011" ? "ICMA/SIFMA GMRA 2011" : "SIFMA MRA 1996"} <StatusPill value={a.status} /></h3>
              <dl className="kv">
                <dt>Parties</dt><dd className="mono"><Address value={a.party_a} /> ↔ <Address value={a.party_b} /></dd>
                <dt>Document SHA-256</dt><dd className="mono">{a.terms.document_hash}</dd>
                <dt>Margin deadline</dt><dd>{a.terms.margin_deadline_secs} s</dd>
                <dt>Repurchase grace</dt><dd>{a.terms.repurchase_grace_secs} s</dd>
                <dt>Signed</dt><dd>{a.signed_at ? when(a.signed_at) : "not yet"}</dd>
                <dt>Registered document</dt>
                <dd>{a.document ? <>{a.document_verified && <span className="pill ok">hash verified</span>} {/* Only https locations become links; anything else is shown as plain text. */}
                  {a.document.location.startsWith("https://") ? <a className="mono" href={a.document.location} target="_blank" rel="noopener noreferrer">{a.document.location}</a> : <span className="mono">{a.document.location}</span>}</> : <span className="muted">none registered</span>}</dd>
              </dl>
              <div className="actions">
                {a.status === "Proposed" && account === a.party_b && (
                  <button className="btn small" disabled={busy} onClick={() => run(() => invoke(account, "sign_agreement", { signer: account, id: BigInt(a.id) }), "Signature")}>Sign agreement</button>
                )}
                {a.status !== "Terminated" && (account === a.party_a || account === a.party_b) && (
                  <button className="btn small ghost" disabled={busy} onClick={() => run(() => invoke(account, "terminate_agreement", { caller: account, id: BigInt(a.id) }), "Termination")}>Terminate</button>
                )}
                <VerifyCopy agreementId={a.id} />
                <label className="btn small ghost" style={{ cursor: "pointer" }}>
                  Register document…
                  <input type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void register(a.id, f); e.target.value = ""; }} />
                </label>
              </div>
              {registration?.id === a.id && <div className={`notice ${registration.ok ? "ok" : "bad"}`} style={{ marginTop: "0.8rem" }}>{registration.text}</div>}
            </div>
          ))}
          {list.data?.agreements.length === 0 && <p className="muted">No agreements yet.</p>}
        </div>
        {feedback}

        <h2 style={{ marginTop: "2.5rem" }}>Propose an agreement</h2>
        <form className="card stack" onSubmit={propose}>
          <label>Executed agreement (PDF). It is hashed in your browser and never uploaded here.
            <input type="file" onChange={(e) => onFile(e.target.files?.[0] ?? null)} required />
          </label>
          {file && <div className="mono">SHA-256 {hash}</div>}
          <div className="row">
            <label>Counterparty account<input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder="G…" required /></label>
            <label>Type
              <select value={kind} onChange={(e) => setKind(e.target.value as "Gmra2011" | "Mra1996")}>
                <option value="Gmra2011">GMRA 2011</option><option value="Mra1996">SIFMA MRA 1996</option>
              </select>
            </label>
            <label>Margin deadline (s)<input value={margin} onChange={(e) => setMargin(e.target.value)} required /></label>
            <label>Repurchase grace (s)<input value={grace} onChange={(e) => setGrace(e.target.value)} required /></label>
          </div>
          <div><button className="btn" disabled={busy || !hash}>{account ? "Propose agreement" : "Connect Freighter"}</button></div>
        </form>
      </div>
    </main>
  );
}
