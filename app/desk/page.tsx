"use client";
import { Address } from "@/components/Address";
import Link from "next/link";
import { useState } from "react";
import { Countdown } from "@/components/Countdown";
import { ProposeForm } from "@/components/ProposeForm";
import { Status, StatusPill, useApi } from "@/components/ui";
import { useWallet } from "@/components/Wallet";
import { REFRESH_MS } from "@/lib/config";
import { api, type RepoView } from "@/lib/api";
import { bps, formatUnits, shortAddr, when } from "@/lib/format";

export default function Desk() {
  const { account } = useWallet();
  const [tab, setTab] = useState<"open" | "proposed" | "closed" | "all">("open");
  const repos = useApi(() => api<{ repos: RepoView[] }>(`/repos${account ? `?account=${account}` : ""}`), [account], { refreshMs: REFRESH_MS });

  const statuses = { open: ["Active"], proposed: ["Proposed"], closed: ["Closed", "Cancelled", "Defaulted"], all: null };
  const inTab = (t: keyof typeof statuses) => repos.data?.repos.filter((r) => !statuses[t] || statuses[t].includes(r.repo.status));
  const shown = inTab(tab);

  return (
    <main>
      <div className="wrap">
        <h1>Desk</h1>
        <p className="muted">{account ? `Positions for ${shortAddr(account)}` : "All positions. Connect Freighter to see yours and to trade."}</p>
        <div className="tabs">
          {(["open", "proposed", "closed", "all"] as const).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t[0]!.toUpperCase() + t.slice(1)}{repos.data && <span className="muted"> {inTab(t)!.length}</span>}</button>
          ))}
        </div>
        <Status error={repos.error} loading={repos.loading && !repos.data} />
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Type</th><th>Status</th><th>Role</th><th className="num">Cash</th><th className="num">Collateral</th><th>Rate</th><th>Repurchase date</th><th>Margin call</th></tr>
            </thead>
            <tbody>
              {shown?.map(({ repo: r, margin_call, cash_asset_info: c, collateral_asset_info: k }) => (
                <tr key={r.id}>
                  <td><Link href={`/repos/${r.id}`}>{r.id}</Link></td>
                  <td>{r.kind}</td>
                  <td><StatusPill value={r.status} /></td>
                  <td>{account === r.seller ? "Seller" : account === r.buyer ? "Buyer" : <span className="muted"><Address value={r.seller} /> / <Address value={r.buyer} /></span>}</td>
                  <td className="num">{formatUnits(r.principal, c.decimals, 2)} {c.symbol}</td>
                  <td className="num">{formatUnits(r.collateral_units, k.decimals, 2)} {k.symbol}</td>
                  <td>{bps(r.rate_bps)}</td>
                  <td className="mono">{r.maturity ? when(r.maturity) : "open"}</td>
                  <td>{margin_call ? <span className="pill bad" title={`due ${when(margin_call.deadline)}`}><Countdown deadline={margin_call.deadline} /></span> : <span className="muted">none</span>}</td>
                </tr>
              ))}
              {shown?.length === 0 && <tr><td colSpan={9} className="muted">Nothing in this view.</td></tr>}
            </tbody>
          </table>
        </div>

        <h2 style={{ marginTop: "2.5rem" }}>Propose a repo</h2>
        <div className="card"><ProposeForm onDone={repos.reload} /></div>
      </div>
    </main>
  );
}
