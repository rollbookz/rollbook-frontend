"use client";
import { useState } from "react";
import { api, postBytes, type AssetInfo } from "@/lib/api";
import { invoke } from "@/lib/chain";
import { buildTerms, type TermsForm } from "@/lib/terms";
import { useApi, useAction, Status } from "./ui";
import { useWallet } from "./Wallet";

interface AssetRow extends AssetInfo {
  cash: { currency: string } | null;
  collateral: { min_haircut_bps: number } | null;
}
interface Agreement { id: number; party_a: string; party_b: string; status: string; terms: { kind: string } }

export function ProposeForm({ onDone }: { onDone: () => void }) {
  const { account, connect } = useWallet();
  const assets = useApi(() => api<{ assets: AssetRow[] }>("/assets"));
  const agreements = useApi(() => api<{ agreements: Agreement[] }>(`/agreements${account ? `?account=${account}` : ""}`), [account]);
  const [f, setF] = useState<TermsForm>({
    agreementId: "", role: "seller", me: "", counterparty: "", kind: "Fixed", cashAsset: "", cashDecimals: 7,
    purchasePrice: "", rateBps: "400", dayCount: "Act360", collateralAsset: "", collateralDecimals: 7, collateralUnits: "",
    marginMethod: "Haircut", marginBps: "200", minTransfer: "100", termSecs: "604800", noticeSecs: "86400",
    maxRolls: "0", earlyTermination: false, expiresInSecs: "3600",
  });
  const { busy, run, feedback } = useAction(onDone);
  // Set when the proposal succeeded but the backend would not store its confirmation.
  const [lostCopy, setLostCopy] = useState<{ reason: string; body: string }>();
  const set = <K extends keyof TermsForm>(k: K, v: TermsForm[K]) => setF((p) => ({ ...p, [k]: v }));

  const cash = assets.data?.assets.filter((a) => a.cash) ?? [];
  const coll = assets.data?.assets.filter((a) => a.collateral) ?? [];
  const active = agreements.data?.agreements.filter((a) => a.status === "Active") ?? [];

  function pickAgreement(id: string) {
    const a = active.find((x) => String(x.id) === id);
    setF((p) => ({ ...p, agreementId: id, counterparty: a ? (a.party_a === account ? a.party_b : a.party_a) : "" }));
  }
  function pickAsset(kind: "cash" | "collateral", id: string) {
    const a = assets.data?.assets.find((x) => x.contract_id === id);
    if (kind === "cash") setF((p) => ({ ...p, cashAsset: id, cashDecimals: a?.decimals ?? 7 }));
    else setF((p) => ({ ...p, collateralAsset: id, collateralDecimals: a?.decimals ?? 7 }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!account) return connect();
    await run(async () => {
      const { terms, body } = await buildTerms({ ...f, me: account });
      const sent = await invoke(account, "propose_repo", { proposer: account, terms });
      // Keep the confirmation the hash covers, so either party can verify it.
      // The proposal is already on chain, so a refused copy is a warning, not a failure.
      setLostCopy(undefined);
      await postBytes(`/repos/${sent.result}/confirmation`, body).catch((e) =>
        setLostCopy({ reason: e instanceof Error ? e.message : String(e), body }),
      );
      return sent;
    }, "Proposal");
  }

  return (
    <form className="stack" onSubmit={submit}>
      <Status error={assets.error ?? agreements.error} />
      <div className="row">
        <label>Master agreement
          <select value={f.agreementId} onChange={(e) => pickAgreement(e.target.value)} required>
            <option value="">Select…</option>
            {active.map((a) => <option key={a.id} value={a.id}>#{a.id} {a.terms.kind}</option>)}
          </select>
        </label>
        <label>I am the
          <select value={f.role} onChange={(e) => set("role", e.target.value as "seller" | "buyer")}>
            <option value="seller">Seller (delivers collateral, receives cash)</option>
            <option value="buyer">Buyer (provides cash, receives collateral)</option>
          </select>
        </label>
        <label>Type
          <select value={f.kind} onChange={(e) => set("kind", e.target.value as TermsForm["kind"])}>
            <option>Fixed</option><option>Rolling</option><option>Open</option>
          </select>
        </label>
      </div>
      <div className="row">
        <label>Cash asset
          <select value={f.cashAsset} onChange={(e) => pickAsset("cash", e.target.value)} required>
            <option value="">Select…</option>
            {cash.map((a) => <option key={a.contract_id} value={a.contract_id}>{a.symbol} ({a.cash!.currency})</option>)}
          </select>
        </label>
        <label>Purchase price
          <input value={f.purchasePrice} onChange={(e) => set("purchasePrice", e.target.value)} placeholder="100000" required />
        </label>
        <label>Pricing rate (bps a year)
          <input value={f.rateBps} onChange={(e) => set("rateBps", e.target.value)} required />
        </label>
        <label>Day count
          <select value={f.dayCount} onChange={(e) => set("dayCount", e.target.value as "Act360" | "Act365")}>
            <option value="Act360">Actual/360</option><option value="Act365">Actual/365</option>
          </select>
        </label>
      </div>
      <div className="row">
        <label>Collateral asset
          <select value={f.collateralAsset} onChange={(e) => pickAsset("collateral", e.target.value)} required>
            <option value="">Select…</option>
            {coll.map((a) => <option key={a.contract_id} value={a.contract_id}>{a.symbol} (min haircut {a.collateral!.min_haircut_bps / 100}%)</option>)}
          </select>
        </label>
        <label>Collateral units
          <input value={f.collateralUnits} onChange={(e) => set("collateralUnits", e.target.value)} placeholder="103000" required />
        </label>
        <label>Margin method
          <select value={f.marginMethod} onChange={(e) => set("marginMethod", e.target.value as TermsForm["marginMethod"])}>
            <option value="Haircut">Haircut (B)</option><option value="MarginRatio">Margin ratio (A)</option>
          </select>
        </label>
        <label>{f.marginMethod === "Haircut" ? "Haircut (bps)" : "Margin ratio (bps, 10200 = 102%)"}
          <input value={f.marginBps} onChange={(e) => set("marginBps", e.target.value)} required />
        </label>
      </div>
      <div className="row">
        <label>Minimum transfer (cash)
          <input value={f.minTransfer} onChange={(e) => set("minTransfer", e.target.value)} />
        </label>
        {f.kind !== "Open" ? (
          <label>{f.kind === "Fixed" ? "Term (seconds)" : "Roll term (seconds)"}
            <input value={f.termSecs} onChange={(e) => set("termSecs", e.target.value)} required />
          </label>
        ) : (
          <label>Termination notice (seconds)
            <input value={f.noticeSecs} onChange={(e) => set("noticeSecs", e.target.value)} required />
          </label>
        )}
        {f.kind === "Rolling" && (
          <label>Max rolls (0 = no limit)
            <input value={f.maxRolls} onChange={(e) => set("maxRolls", e.target.value)} />
          </label>
        )}
        {f.kind !== "Open" && (
          <label>Early repurchase
            <select value={String(f.earlyTermination)} onChange={(e) => set("earlyTermination", e.target.value === "true")}>
              <option value="false">Not allowed</option><option value="true">Allowed</option>
            </select>
          </label>
        )}
        <label>Proposal valid for (seconds)
          <input value={f.expiresInSecs} onChange={(e) => set("expiresInSecs", e.target.value)} required />
        </label>
      </div>
      <p className="muted" style={{ fontSize: "0.85rem", margin: 0 }}>
        Your leg ({f.role === "seller" ? "collateral" : "cash"}) is escrowed when you propose. The counterparty accepts
        and both legs settle in one transaction. The trade confirmation is the exact terms as JSON; its SHA-256 goes on chain.
      </p>
      <div><button className="btn" disabled={busy}>{account ? (busy ? "Waiting for Freighter…" : "Propose repo") : "Connect Freighter"}</button></div>
      {feedback}
      {lostCopy && (
        <div className="notice bad">
          The proposal is on chain, but the backend did not store the trade confirmation: {lostCopy.reason}.
          Keep the text below. Its SHA-256 is the on-chain confirmation hash, and you will need these exact bytes to prove the terms.
          <pre className="body">{lostCopy.body}</pre>
        </div>
      )}
    </form>
  );
}
