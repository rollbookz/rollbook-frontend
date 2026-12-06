"use client";
import { useState } from "react";
import { invoke } from "@/lib/chain";
import { API_URL } from "@/lib/config";
import { parseUnits } from "@/lib/format";
import type { RepoView } from "@/lib/api";
import { useAction } from "./ui";
import { useWallet } from "./Wallet";

/** Every action the connected account can take on this repo right now. */
export function RepoActions({ view, defaultReason, onDone }: { view: RepoView; defaultReason: string; onDone: () => void }) {
  const { account, connect } = useWallet();
  const r = view.repo;
  const id = BigInt(r.id);
  const after = () => { void fetch(`${API_URL}/v1/repos/${r.id}/sync`, { method: "POST" }).finally(onDone); };
  const { busy, run, feedback } = useAction(after);
  const [units, setUnits] = useState("");
  const [cashAmt, setCashAmt] = useState("");
  const [subAsset, setSubAsset] = useState("");
  const [subUnits, setSubUnits] = useState("");
  const [subMargin, setSubMargin] = useState("");

  if (!account) return <button className="btn" onClick={connect}>Connect Freighter to act</button>;
  const isSeller = account === r.seller;
  const isBuyer = account === r.buyer;
  if (!isSeller && !isBuyer) return <p className="muted">Your account is not a party to this repo.</p>;

  const call = (label: string, method: string, args: Record<string, unknown>) =>
    run(() => invoke(account, method, args), label);
  const btn = (label: string, method: string, args: Record<string, unknown> = { id }, ghost = false) => (
    <button key={label} className={`btn small${ghost ? " ghost" : ""}`} disabled={busy} onClick={() => call(label, method, args)}>{label}</button>
  );
  const cd = view.cash_asset_info.decimals;
  const kd = view.collateral_asset_info.decimals;
  const status = r.status as string;

  return (
    <div>
      <div className="actions">
        {status === "Proposed" && (account === r.proposer ? btn("Cancel proposal", "cancel_repo") : btn("Accept repo", "accept_repo"))}
        {status === "Active" && isSeller && btn("Repurchase", "repurchase")}
        {status === "Active" && isBuyer && !view.margin_call && btn("Issue margin call", "issue_margin_call", { caller: account, id })}
        {status === "Active" && r.kind === "Rolling" && btn("Roll", "roll", { caller: account, id }, true)}
        {status === "Active" && r.kind === "Rolling" && !r.rolling_stopped && btn("Stop rolling", "stop_rolling", { caller: account, id }, true)}
        {status === "Active" && r.kind === "Open" && btn("Demand termination", "demand_termination", { caller: account, id }, true)}
        {status === "Active" && isBuyer && defaultReason !== "None" && btn(`Declare default (${defaultReason})`, "declare_default")}
        {status === "Active" && btn("Refresh margin call", "refresh_margin_call", { id }, true)}
        {status === "Defaulted" && isSeller && btn("Claim close-out surplus", "claim_close_out")}
        {view.substitution && isBuyer && btn("Approve substitution", "approve_substitution")}
        {view.substitution && btn("Cancel substitution", "cancel_substitution", { caller: account, id }, true)}
      </div>

      {status === "Active" && isSeller && (
        <div className="grid cols2" style={{ marginTop: "1rem" }}>
          <form className="stack card" onSubmit={(e) => { e.preventDefault(); void call("Margin posted", "post_margin", { id, units: parseUnits(units, kd) }); }}>
            <h3>Post collateral margin</h3>
            <label>Units of {view.collateral_asset_info.symbol}<input value={units} onChange={(e) => setUnits(e.target.value)} required /></label>
            <div><button className="btn small" disabled={busy}>Post</button></div>
          </form>
          <form className="stack card" onSubmit={(e) => { e.preventDefault(); void call("Cash margin posted", "post_cash_margin", { id, amount: parseUnits(cashAmt, cd) }); }}>
            <h3>Post cash margin</h3>
            <label>Amount of {view.cash_asset_info.symbol}<input value={cashAmt} onChange={(e) => setCashAmt(e.target.value)} required /></label>
            <div><button className="btn small" disabled={busy}>Post</button></div>
          </form>
          <form className="stack card" onSubmit={(e) => {
            e.preventDefault();
            void call("Substitution requested", "request_substitution", { id, new_asset: subAsset, new_units: parseUnits(subUnits, kd), new_margin_bps: Number(subMargin) });
          }}>
            <h3>Request substitution</h3>
            <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>The new collateral is escrowed until the buyer agrees (GMRA para 8).</p>
            <label>New collateral token (contract id)<input value={subAsset} onChange={(e) => setSubAsset(e.target.value)} required /></label>
            <div className="row">
              <label>Units<input value={subUnits} onChange={(e) => setSubUnits(e.target.value)} required /></label>
              <label>Margin (bps)<input value={subMargin} onChange={(e) => setSubMargin(e.target.value)} required /></label>
            </div>
            <div><button className="btn small" disabled={busy}>Request</button></div>
          </form>
          <WithdrawForm busy={busy} cd={cd} kd={kd} symbols={[view.collateral_asset_info.symbol, view.cash_asset_info.symbol]} onSubmit={(u, c) => call("Excess withdrawn", "withdraw_excess", { id, units: u, cash: c })} />
        </div>
      )}
      {feedback}
    </div>
  );
}

function WithdrawForm({ busy, cd, kd, symbols, onSubmit }: { busy: boolean; cd: number; kd: number; symbols: string[]; onSubmit: (units: bigint, cash: bigint) => void }) {
  const [u, setU] = useState("0");
  const [c, setC] = useState("0");
  return (
    <form className="stack card" onSubmit={(e) => { e.preventDefault(); onSubmit(parseUnits(u, kd), parseUnits(c, cd)); }}>
      <h3>Withdraw excess</h3>
      <div className="row">
        <label>{symbols[0]} units<input value={u} onChange={(e) => setU(e.target.value)} /></label>
        <label>{symbols[1]} cash<input value={c} onChange={(e) => setC(e.target.value)} /></label>
      </div>
      <div><button className="btn small ghost" disabled={busy}>Withdraw</button></div>
    </form>
  );
}
