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
import { filterRows } from "@/lib/filter";
import { summarize } from "@/lib/summary";
import { sortBy, type Direction } from "@/lib/sort";

export default function Desk() {
  const { account } = useWallet();
  const [tab, setTab] = useState<"open" | "proposed" | "closed" | "all">("open");
  const repos = useApi(() => api<{ repos: RepoView[] }>(`/repos${account ? `?account=${account}` : ""}`), [account], { refreshMs: REFRESH_MS });

  const statuses = { open: ["Active"], proposed: ["Proposed"], closed: ["Closed", "Cancelled", "Defaulted"], all: null };
  // The search box narrows every tab, so the tab counts stay honest.
  const [query, setQuery] = useState("");
  const matching = repos.data && filterRows(repos.data.repos, query);
  const inTab = (t: keyof typeof statuses) => matching?.filter((r) => !statuses[t] || statuses[t].includes(r.repo.status));
  // Newest first unless a column is chosen; a second click on it reverses the order.
  const [sort, setSort] = useState<{ column: string; direction: Direction }>({ column: "id", direction: "desc" });
  const columns: Record<string, (r: RepoView) => string | number | bigint | null> = {
    id: (r) => r.repo.id,
    kind: (r) => r.repo.kind,
    status: (r) => r.repo.status,
    cash: (r) => BigInt(r.repo.principal),
    collateral: (r) => BigInt(r.repo.collateral_units),
    rate: (r) => r.repo.rate_bps,
    maturity: (r) => r.repo.maturity || null,
    margin: (r) => r.margin_call?.deadline ?? null,
  };
  const rows = inTab(tab);
  const shown = rows && sortBy(rows, columns[sort.column]!, sort.direction);
  const th = (column: string, label: string, className?: string) => (
    <th className={className} aria-sort={sort.column === column ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="sort" onClick={() => setSort((s) => ({ column, direction: s.column === column && s.direction === "asc" ? "desc" : "asc" }))}>
        {label}{sort.column === column ? (sort.direction === "asc" ? " ▲" : " ▼") : ""}
      </button>
    </th>
  );

  return (
    <main>
      <div className="wrap">
        <h1>Desk</h1>
        <p className="muted">{account ? `Positions for ${shortAddr(account)}` : "All positions. Connect Freighter to see yours and to trade."}</p>
        {repos.data && (() => {
          // Totals cover the whole book (or the connected account's), not the search.
          const t = summarize(repos.data.repos);
          return (
            <div className="grid cols3" style={{ margin: "0.8rem 0" }}>
              <div className="card"><div className="label">Open positions</div><div className="stat">{t.open}</div></div>
              <div className="card"><div className="label">Margin calls outstanding</div><div className="stat" style={{ color: t.marginCalls ? "var(--bad)" : undefined }}>{t.marginCalls}</div></div>
              <div className="card"><div className="label">Cash outstanding</div>
                {t.outstanding.length === 0 ? <div className="stat">—</div> : t.outstanding.map((o) => <div key={o.symbol} className="stat">{formatUnits(o.amount, o.decimals, 2)} {o.symbol}</div>)}
              </div>
            </div>
          );
        })()}
        <div className="tabs">
          {(["open", "proposed", "closed", "all"] as const).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t[0]!.toUpperCase() + t.slice(1)}{repos.data && <span className="muted"> {inTab(t)!.length}</span>}</button>
          ))}
        </div>
        <div className="row" style={{ marginBottom: "0.8rem" }}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search: #12, rolling, an address, USDC" aria-label="Search positions" style={{ width: "100%", maxWidth: "26rem" }} />
        </div>
        <Status error={repos.error} loading={repos.loading && !repos.data} />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>{th("id", "#")}{th("kind", "Type")}{th("status", "Status")}<th>Role</th>{th("cash", "Cash", "num")}{th("collateral", "Collateral", "num")}{th("rate", "Rate")}{th("maturity", "Repurchase date")}{th("margin", "Margin call")}</tr>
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
              {shown?.length === 0 && <tr><td colSpan={9} className="muted">{query.trim() ? "No position matches this search." : "Nothing in this view."}</td></tr>}
            </tbody>
          </table>
        </div>

        <h2 style={{ marginTop: "2.5rem" }}>Propose a repo</h2>
        <div className="card"><ProposeForm onDone={repos.reload} /></div>
      </div>
    </main>
  );
}
