"use client";
import { Address } from "@/components/Address";
import Link from "next/link";
import { Status, useApi } from "@/components/ui";
import { useWallet } from "@/components/Wallet";
import { REFRESH_MS } from "@/lib/config";
import { api, type AssetInfo } from "@/lib/api";
import { formatUnits } from "@/lib/format";

interface Net { agreement_id: number; party_a: string; party_b: string; currency: string; party_a_exposure: string; party_b_exposure: string; net: string; repo_ids: number[] }
interface Position { repo: Record<string, any>; valuation: Record<string, string>; currency: string }

export default function Exposure() {
  const { account } = useWallet();
  const data = useApi(() => api<{ net: Net[]; positions: Position[]; unvalued: { repo_id: number; reason: string }[] }>(`/exposure${account ? `?account=${account}` : ""}`), [account], { refreshMs: REFRESH_MS });
  const assets = useApi(() => api<{ assets: AssetInfo[] }>("/assets"));
  const dec = (id: string) => assets.data?.assets.find((a) => a.contract_id === id);
  const money = (v: string, id: string) => `${formatUnits(v, dec(id)?.decimals ?? 7)} ${dec(id)?.symbol ?? ""}`;

  return (
    <main>
      <div className="wrap">
        <h1>Exposure</h1>
        <p className="muted">
          Net exposure under each master agreement (GMRA 2011 para 4(c)): what each party is owed once its repos with the
          other are netted. The contract margins each repo on its own collateral; this is the agreement-level view.
        </p>
        <Status error={data.error} loading={data.loading && !data.data} />

        <h2>Net exposure by agreement</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Agreement</th><th>Parties</th><th>Currency</th><th className="num">A is owed</th><th className="num">B is owed</th><th className="num">Net (A − B)</th></tr></thead>
          <tbody>
            {data.data?.net.map((n) => (
              <tr key={`${n.agreement_id}${n.currency}`}>
                <td>#{n.agreement_id}</td><td className="mono"><Address value={n.party_a} /> / <Address value={n.party_b} /></td><td>{n.currency}</td>
                <td className="num">{formatUnits(n.party_a_exposure, 7, 2)}</td><td className="num">{formatUnits(n.party_b_exposure, 7, 2)}</td>
                <td className="num" style={{ color: BigInt(n.net) > 0n ? "var(--warn)" : "var(--ok)" }}>{formatUnits(n.net, 7, 2)}</td>
              </tr>
            ))}
            {data.data?.net.length === 0 && <tr><td colSpan={6} className="muted">No active positions.</td></tr>}
          </tbody>
        </table></div>

        <h2 style={{ marginTop: "2rem" }}>By position</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Repo</th><th className="num">Repurchase price</th><th className="num">Collateral value</th><th className="num">After margin</th><th className="num">Exposure</th><th className="num">Units to cure</th></tr></thead>
          <tbody>
            {data.data?.positions.map(({ repo, valuation: v }) => (
              <tr key={repo.id}>
                <td><Link href={`/repos/${repo.id}`}>#{repo.id}</Link> <span className="muted">{repo.kind}</span></td>
                <td className="num">{money(v.repurchase_price!, repo.cash_asset)}</td>
                <td className="num">{money(v.market_value!, repo.cash_asset)}</td>
                <td className="num">{money(v.adjusted_value!, repo.cash_asset)}</td>
                <td className="num" style={{ color: BigInt(v.exposure!) > 0n ? "var(--bad)" : "var(--ok)" }}>{money(v.exposure!, repo.cash_asset)}</td>
                <td className="num">{money(v.units_to_cure!, repo.collateral_asset).replace(/ .*/, "")}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {data.data?.unvalued.map((u) => <div key={u.repo_id} className="notice bad">Repo #{u.repo_id} cannot be valued: {u.reason}</div>)}
      </div>
    </main>
  );
}
