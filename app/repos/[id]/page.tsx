"use client";
import { Address, CopyText } from "@/components/Address";
import { use } from "react";
import { ExposureChart } from "@/components/ExposureChart";
import { RepoActions } from "@/components/RepoActions";
import { Timeline } from "@/components/Timeline";
import { RepoNotices } from "@/components/RepoNotices";
import { Countdown } from "@/components/Countdown";
import { Status, StatusPill, useApi } from "@/components/ui";
import { REFRESH_MS } from "@/lib/config";
import { api, type RepoView } from "@/lib/api";
import { bps, formatPrice, formatUnits, when } from "@/lib/format";

interface Exposure {
  exposure: Record<string, string | number>;
  default_reason: string;
}

export default function RepoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const view = useApi(() => api<RepoView>(`/repos/${id}`), [id], { refreshMs: REFRESH_MS });
  const live = useApi(
    async () => (view.data?.repo.status === "Active" ? api<Exposure>(`/repos/${id}/exposure`).catch((e: Error) => ({ error: e.message })) : null),
    [id, view.data?.repo.status, view.data?.repo.roll_count, view.data?.repo.collateral_units],
    { refreshMs: REFRESH_MS },
  );
  const v = view.data;
  if (!v) return <main><div className="wrap"><Status error={view.error} loading={view.loading} /></div></main>;
  const r = v.repo;
  const c = v.cash_asset_info;
  const k = v.collateral_asset_info;
  const cash = (a: string | number | bigint) => `${formatUnits(BigInt(a), c.decimals)} ${c.symbol}`;
  const e = live.data && "exposure" in live.data ? live.data : null;
  const ex = e?.exposure as Record<string, string> | undefined;

  return (
    <main>
      <div className="wrap">
        <p className="label">Repo #{r.id} · {r.kind} · agreement #{r.agreement_id}</p>
        <h1>{cash(r.principal)} against {formatUnits(r.collateral_units, k.decimals)} {k.symbol} <StatusPill value={r.status} /></h1>

        <div className="grid cols3" style={{ margin: "1rem 0" }}>
          <div className="card"><div className="label">Repurchase price now</div><div className="stat">{ex ? cash(ex.repurchase_price!) : "—"}</div></div>
          <div className="card"><div className="label">Collateral value</div><div className="stat">{ex ? cash(ex.market_value!) : "—"}</div>
            <div className="muted mono">{ex ? `at ${formatPrice(ex.price!)} ${v.currency}` : ""}</div></div>
          <div className="card"><div className="label">Exposure (+ buyer short / − seller excess)</div>
            <div className="stat" style={{ color: ex && BigInt(ex.exposure!) > 0n ? "var(--bad)" : "var(--ok)" }}>{ex ? cash(ex.exposure!) : "—"}</div></div>
        </div>
        {live.data && "error" in live.data && <div className="notice bad">Cannot value this repo now: {live.data.error}</div>}
        {e && e.default_reason !== "None" && <div className="notice bad">Event of Default available to the buyer: {e.default_reason}</div>}
        {v.margin_call && (
          <div className="notice bad">
            Margin call of {cash(v.margin_call.amount)} due {when(v.margin_call.deadline)}, <Countdown deadline={v.margin_call.deadline} /> (covered {cash(v.margin_call.covered)}).
          </div>
        )}
        {v.substitution && (
          <div className="notice">Substitution pending: {formatUnits(v.substitution.new_units, k.decimals)} of <Address value={v.substitution.new_asset} /> at {bps(v.substitution.new_margin_bps)} margin.</div>
        )}

        {r.status === "Active" && <ExposureChart repoId={r.id} decimals={c.decimals} symbol={c.symbol} />}

        <h2>Actions</h2>
        <RepoActions view={v} defaultReason={e?.default_reason ?? "None"} onDone={() => { void view.reload(); void live.reload(); }} />

        <h2 style={{ marginTop: "2rem" }}>Terms</h2>
        <div className="card">
          <dl className="kv">
            <dt>Seller</dt><dd className="mono">{r.seller} <CopyText text={r.seller}>copy</CopyText></dd>
            <dt>Buyer</dt><dd className="mono">{r.buyer} <CopyText text={r.buyer}>copy</CopyText></dd>
            <dt>Rate</dt><dd>{bps(r.rate_bps)} {r.day_count}</dd>
            <dt>Margin</dt><dd>{r.margin_method === "Haircut" ? `haircut ${bps(r.margin_bps)}` : `margin ratio ${bps(r.margin_bps)}`}</dd>
            <dt>Minimum transfer</dt><dd>{cash(r.min_transfer)}</dd>
            <dt>Cash margin held</dt><dd>{cash(r.cash_margin)}</dd>
            <dt>Opened</dt><dd>{when(r.opened_at)}</dd>
            <dt>Repurchase date</dt><dd>{r.maturity ? when(r.maturity) : r.kind === "Open" ? "open (terminable on demand)" : "—"}</dd>
            {r.kind === "Rolling" && (<><dt>Rolls</dt><dd>{r.roll_count}{r.max_rolls ? ` of ${r.max_rolls}` : ""}{r.rolling_stopped ? " (stopped)" : ""}</dd></>)}
            <dt>Confirmation SHA-256</dt><dd className="mono">{r.confirmation_hash} <CopyText text={r.confirmation_hash}>copy</CopyText> {v.confirmation ? <span className="pill ok">verified copy stored</span> : <span className="pill warn">no copy stored</span>}</dd>
          </dl>
        </div>

        <h2 style={{ marginTop: "2rem" }}>History</h2>
        <Timeline repoId={r.id} refreshKey={`${r.status}${r.roll_count}${r.collateral_units}${v.margin_call?.issued_at ?? 0}`} />

        <h2 style={{ marginTop: "2rem" }}>Notices</h2>
        <RepoNotices repoId={r.id} refreshKey={`${r.status}${v.margin_call?.issued_at ?? 0}`} />

        {v.close_out && (
          <>
            <h2 style={{ marginTop: "2rem" }}>Close-out ({v.close_out.reason})</h2>
            <div className="card"><dl className="kv">
              <dt>Repurchase price</dt><dd>{cash(v.close_out.repurchase_price)}</dd>
              <dt>Cash margin applied</dt><dd>{cash(v.close_out.cash_applied)}</dd>
              <dt>Collateral to buyer</dt><dd>{formatUnits(v.close_out.units_to_buyer, k.decimals)} {k.symbol}</dd>
              <dt>Collateral to seller</dt><dd>{formatUnits(v.close_out.units_to_seller, k.decimals)} {k.symbol}</dd>
              <dt>Shortfall (unsecured)</dt><dd>{cash(v.close_out.shortfall)}</dd>
            </dl></div>
          </>
        )}
      </div>
    </main>
  );
}
