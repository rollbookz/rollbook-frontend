"use client";
/**
 * "Verify my copy": hashes a local file in the browser and compares it with
 * the document hash both parties signed on chain. The file is never sent
 * anywhere, and the hash is read from the contract itself, not the backend.
 */
import { useState } from "react";
import { readContract } from "@/lib/chain";
import { bytesToHex, sha256Hex } from "@/lib/format";

type Result = { local: string; onChain: string } | { error: string };

export function VerifyCopy({ agreementId }: { agreementId: number }) {
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState(false);

  async function check(file: File) {
    setBusy(true);
    setResult(undefined);
    try {
      const [local, agreement] = await Promise.all([
        file.arrayBuffer().then(sha256Hex),
        readContract("agreement", { id: BigInt(agreementId) }) as Promise<{ terms: { document_hash: Uint8Array } }>,
      ]);
      setResult({ local, onChain: bytesToHex(agreement.terms.document_hash) });
    } catch (e) {
      setResult({ error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <label className="btn small ghost" style={{ cursor: "pointer" }} title="Hashed in your browser, never uploaded">
        {busy ? "Checking…" : "Verify my copy…"}
        <input type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void check(f); e.target.value = ""; }} />
      </label>
      {result && (
        <div style={{ flexBasis: "100%" }}>
          {"error" in result ? (
            <span className="pill bad">could not check: {result.error}</span>
          ) : result.local === result.onChain ? (
            <span className="pill ok">your copy matches the hash signed on chain</span>
          ) : (
            <>
              <span className="pill bad">your copy does not match</span>
              <div className="mono muted" style={{ fontSize: "0.8rem", marginTop: "0.3rem" }}>
                yours {result.local}<br />on chain {result.onChain}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
