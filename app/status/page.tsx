"use client";
import { Fragment, useState } from "react";
import { Address } from "@/components/Address";
import { Status, TxLink, useApi } from "@/components/ui";
import { api } from "@/lib/api";
import { API_URL, EXPLORER_CONTRACT, REFRESH_MS } from "@/lib/config";
import { countdown } from "@/lib/format";

interface Ready { ready: boolean; checks: Record<string, { ok: boolean; detail: string }> }
interface Network {
  repo_contract: string;
  price_adapter: string;
  network_passphrase: string;
  contract_config: { admin: string; keeper: string; paused: boolean };
  contract_versions: { repo_agreement: string | null; price_adapter: string | null } | null;
  indexer: { last_run: { at: string; ledger: number } | null; last_error: string | null } | null;
  keeper: {
    mode: string; keeper_account: string | null; last_run_at: string | null; last_error: string | null;
    engine_mismatches: { repo_id: number; field: string; chain: string; engine: string; at: string }[];
  } | null;
}
interface Action { id: number; action: string; repo_id: number | null; status: "succeeded" | "failed"; tx_hash: string | null; created_at: string; detail: { error?: string } | null }

/** How long ago an ISO time was, in the same words the deadlines use. */
const ago = (iso: string | null) => (iso ? countdown(0, Math.floor((Date.now() - Date.parse(iso)) / 1000)).replace("overdue by ", "") + " ago" : "never");

export default function SystemStatus() {
  const [onlyFailed, setOnlyFailed] = useState(false);
  const ready = useApi(async () => {
    // /health/ready answers 503 with the same JSON body when a check fails.
    const res = await fetch(`${API_URL}/health/ready`, { cache: "no-store" });
    return (await res.json()) as Ready;
  }, [], { refreshMs: REFRESH_MS });
  const network = useApi(() => api<Network>("/network"), [], { refreshMs: REFRESH_MS });
  const actions = useApi(() => api<{ actions: Action[] }>(`/keeper?limit=25${onlyFailed ? "&status=failed" : ""}`), [onlyFailed], { refreshMs: REFRESH_MS });
  const n = network.data;

  return (
    <main>
      <div className="wrap">
        <h1>System status</h1>
        <p className="muted">
          What the backend is doing and which contracts it talks to. Nothing here can be changed from the desk.
        </p>
        <Status error={network.error ?? ready.error} loading={network.loading && !network.data} />

        <div className="grid cols2">
          <div className="card">
            <h3>Readiness {ready.data && <span className={`pill ${ready.data.ready ? "ok" : "warn"}`}>{ready.data.ready ? "ready" : "degraded"}</span>}</h3>
            <dl className="kv">
              {ready.data && Object.entries(ready.data.checks).map(([name, c]) => (
                <Fragment key={name}><dt>{name}</dt><dd><span className={`pill ${c.ok ? "ok" : "bad"}`}>{c.ok ? "ok" : "failing"}</span> {c.detail}</dd></Fragment>
              ))}
            </dl>
          </div>

          <div className="card">
            <h3>Contracts</h3>
            {n && (
              <dl className="kv">
                <dt>Repo agreement</dt>
                <dd><a className="mono" href={`${EXPLORER_CONTRACT}${n.repo_contract}`} target="_blank" rel="noreferrer">{n.repo_contract.slice(0, 8)}…</a> v{n.contract_versions?.repo_agreement ?? "unknown"}</dd>
                <dt>Price adapter</dt>
                <dd><a className="mono" href={`${EXPLORER_CONTRACT}${n.price_adapter}`} target="_blank" rel="noreferrer">{n.price_adapter.slice(0, 8)}…</a> v{n.contract_versions?.price_adapter ?? "unknown"}</dd>
                <dt>Admin</dt><dd><Address value={n.contract_config.admin} /></dd>
                <dt>Keeper role</dt><dd><Address value={n.contract_config.keeper} /></dd>
                <dt>New business</dt><dd>{n.contract_config.paused ? <span className="pill warn">paused by the admin</span> : <span className="pill ok">open</span>}</dd>
              </dl>
            )}
          </div>

          <div className="card">
            <h3>Indexer</h3>
            {n?.indexer && (
              <dl className="kv">
                <dt>Last pass</dt><dd>{n.indexer.last_run ? `${ago(n.indexer.last_run.at)}, ledger ${n.indexer.last_run.ledger}` : "none yet"}</dd>
                <dt>Last error</dt><dd>{n.indexer.last_error ?? <span className="muted">none</span>}</dd>
              </dl>
            )}
          </div>

          <div className="card">
            <h3>Keeper {n?.keeper && <span className={`pill ${n.keeper.mode === "active" ? "ok" : ""}`}>{n.keeper.mode}</span>}</h3>
            {n?.keeper && (
              <dl className="kv">
                <dt>Account</dt><dd>{n.keeper.keeper_account ? <Address value={n.keeper.keeper_account} /> : <span className="muted">none: watching only</span>}</dd>
                <dt>Last pass</dt><dd>{ago(n.keeper.last_run_at)}</dd>
                <dt>Last error</dt><dd>{n.keeper.last_error ?? <span className="muted">none</span>}</dd>
                <dt>Engine check</dt>
                <dd>{n.keeper.engine_mismatches.length === 0 ? <span className="pill ok">backend math matches the contract</span> : <span className="pill bad">{n.keeper.engine_mismatches.length} mismatches, see below</span>}</dd>
              </dl>
            )}
          </div>
        </div>

        {n?.keeper && n.keeper.engine_mismatches.length > 0 && (
          <div className="notice bad">
            The backend's own valuation differs from the contract's on these figures. The contract is right; report it.
            <ul>{n.keeper.engine_mismatches.map((m, i) => <li key={i} className="mono">repo {m.repo_id}, {m.field}: contract {m.chain}, backend {m.engine}</li>)}</ul>
          </div>
        )}

        <h2 style={{ marginTop: "2rem" }}>Keeper actions</h2>
        <div className="tabs">
          <button className={!onlyFailed ? "on" : ""} onClick={() => setOnlyFailed(false)}>All</button>
          <button className={onlyFailed ? "on" : ""} onClick={() => setOnlyFailed(true)}>Failed</button>
        </div>
        <Status error={actions.error} loading={actions.loading && !actions.data} />
        <div className="table-wrap">
          <table>
            <thead><tr><th>Time (UTC)</th><th>Action</th><th>Repo</th><th>Result</th></tr></thead>
            <tbody>
              {actions.data?.actions.map((a) => (
                <tr key={a.id}>
                  <td className="mono">{a.created_at.slice(0, 19).replace("T", " ")}</td>
                  <td>{a.action.replaceAll("_", " ")}</td>
                  <td>{a.repo_id ?? <span className="muted">—</span>}</td>
                  <td>
                    <span className={`pill ${a.status === "succeeded" ? "ok" : "bad"}`}>{a.status}</span>{" "}
                    {a.tx_hash ? <TxLink hash={a.tx_hash} /> : a.detail?.error && <span className="muted">{a.detail.error}</span>}
                  </td>
                </tr>
              ))}
              {actions.data?.actions.length === 0 && <tr><td colSpan={4} className="muted">{onlyFailed ? "No failed actions." : "The keeper has not acted yet."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
