"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { EXPLORER_TX } from "@/lib/config";

/** Loads data from the backend and refreshes it on demand. */
export function useApi<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await load());
      setError(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, loading, reload };
}

export function Status({ error, loading }: { error?: string; loading?: boolean }) {
  if (error) return <div className="notice bad">Could not load: {error}. Is rollbook-backend running?</div>;
  if (loading) return <p className="muted">Loading…</p>;
  return null;
}

const tone: Record<string, string> = {
  Active: "ok", Closed: "brass", Proposed: "warn", Cancelled: "", Defaulted: "bad",
  Terminated: "", None: "ok", MarginFailure: "bad", RepurchaseFailure: "bad",
};
export const StatusPill = ({ value }: { value: string }) => <span className={`pill ${tone[value] ?? ""}`}>{value}</span>;

export function TxLink({ hash }: { hash: string }) {
  return <a href={`${EXPLORER_TX}${hash}`} target="_blank" rel="noreferrer" className="mono">{hash.slice(0, 10)}…</a>;
}

/** Runs a wallet action and shows its outcome. */
export function useAction(onDone?: () => void) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<ReactNode>();
  const [err, setErr] = useState<string>();
  async function run(fn: () => Promise<{ hash: string }>, label: string) {
    setBusy(true); setErr(undefined); setMsg(undefined);
    try {
      const r = await fn();
      setMsg(<>{label} confirmed: <TxLink hash={r.hash} /></>);
      onDone?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  const feedback = (
    <>
      {msg && <div className="notice ok">{msg}</div>}
      {err && <div className="notice bad">{err}</div>}
    </>
  );
  return { busy, run, feedback };
}
