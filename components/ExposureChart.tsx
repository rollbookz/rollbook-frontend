"use client";
import { Status, useApi } from "./ui";
import { api } from "@/lib/api";
import { formatUnits } from "@/lib/format";

interface Point { observed_at: string; exposure: string; market_value: string; repurchase_price: string }

/**
 * Exposure over time from the keeper's stored valuations. Above the zero line
 * the buyer is short (red); below it the seller has excess (green). Plain SVG,
 * no chart library.
 */
export function ExposureChart({ repoId, decimals, symbol }: { repoId: number; decimals: number; symbol: string }) {
  const q = useApi(() => api<{ valuations: Point[] }>(`/repos/${repoId}/valuations`), [repoId]);
  const points = [...(q.data?.valuations ?? [])].reverse();
  if (q.error || q.loading) return <Status error={q.error} loading={q.loading && !q.data} />;
  if (points.length < 2) return <p className="muted">The keeper stores a valuation every few minutes. A chart appears once there are two.</p>;

  const W = 640, H = 160, PAD = 8;
  const ys = points.map((p) => Number(BigInt(p.exposure)));
  const lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
  const span = hi - lo || 1;
  const x = (i: number) => PAD + (i * (W - 2 * PAD)) / (points.length - 1);
  const y = (v: number) => PAD + ((hi - v) * (H - 2 * PAD)) / span;
  const path = ys.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = BigInt(points[points.length - 1]!.exposure);

  return (
    <div className="card">
      <div className="label">Exposure over time ({symbol}); latest {formatUnits(last, decimals, 2)}</div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Exposure over time">
        <line x1={PAD} x2={W - PAD} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeDasharray="4 4" />
        <path d={path} fill="none" stroke={last > 0n ? "var(--bad)" : "var(--ok)"} strokeWidth="2" />
      </svg>
      <div className="muted mono" style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{points[0]!.observed_at.slice(0, 16).replace("T", " ")}</span>
        <span>{points[points.length - 1]!.observed_at.slice(0, 16).replace("T", " ")}</span>
      </div>
    </div>
  );
}
