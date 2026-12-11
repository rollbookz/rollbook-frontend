"use client";
/**
 * Footer status line: is the backend caught up with the chain, and which
 * contract versions is it talking to. Reads /health/ready and /v1/network
 * once a minute.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "@/lib/config";

interface Ready { ready: boolean; checks: Record<string, { ok: boolean; detail: string }> }
interface Network {
  contract_versions: { repo_agreement: string | null; price_adapter: string | null } | null;
  keeper: { mode: string } | null;
}

const REFRESH_MS = 60_000;

export function SystemStatus() {
  const [ready, setReady] = useState<Ready | null>();
  const [network, setNetwork] = useState<Network | null>();

  useEffect(() => {
    let live = true;
    const load = async () => {
      // /health/ready answers 503 with the same body when a check fails.
      const r = await fetch(`${API_URL}/health/ready`, { cache: "no-store" }).then((res) => res.json(), () => null);
      const n = await fetch(`${API_URL}/v1/network`, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null), () => null);
      if (live) {
        setReady(r);
        setNetwork(n);
      }
    };
    void load();
    const t = setInterval(load, REFRESH_MS);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);

  if (ready === undefined) return null;
  if (ready === null) return <div className="status-line"><span className="pill bad">backend unreachable</span> <span className="mono">{API_URL}</span></div>;

  const failing = Object.entries(ready.checks).filter(([, c]) => !c.ok);
  const v = network?.contract_versions;
  return (
    <div className="status-line">
      <span className={`pill ${ready.ready ? "ok" : "warn"}`}>{ready.ready ? "backend in sync" : "backend degraded"}</span>
      {v && <span>contracts: repo agreement {v.repo_agreement ?? "unknown"}, price adapter {v.price_adapter ?? "unknown"}</span>}
      {ready.checks.indexer && <span>indexer {ready.checks.indexer.detail}</span>}
      {network?.keeper && <span>keeper {network.keeper.mode}</span>}
      <Link href="/status">details</Link>
      {failing.map(([name, c]) => <span key={name} className="bad">{name}: {c.detail}</span>)}
    </div>
  );
}
