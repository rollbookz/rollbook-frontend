"use client";
import { Status, TxLink, useApi } from "./ui";
import { api } from "@/lib/api";

interface Ev { id: string; ledger: number; ledger_closed_at: string; tx_hash: string; name: string; data: Record<string, unknown> }

const LABEL: Record<string, string> = {
  repo_proposed: "Proposed",
  repo_cancelled: "Proposal cancelled",
  repo_opened: "Opened: both legs settled",
  repo_repurchased: "Repurchased",
  repo_rolled: "Rolled",
  rolling_stopped: "Rolling stopped",
  termination_demanded: "Termination demanded",
  margin_call_issued: "Margin call issued",
  margin_posted: "Margin posted",
  margin_call_met: "Margin call met",
  excess_withdrawn: "Excess withdrawn",
  substitution_requested: "Substitution requested",
  substitution_approved: "Substitution approved",
  substitution_cancelled: "Substitution cancelled",
  default_closed_out: "Closed out after default",
  close_out_claimed: "Close-out surplus claimed",
};

/** The contract's own events for one repo: its audit trail. */
export function Timeline({ repoId, refreshKey }: { repoId: number; refreshKey: unknown }) {
  const events = useApi(() => api<{ events: Ev[] }>(`/repos/${repoId}/events`), [repoId, refreshKey]);
  return (
    <div>
      <Status error={events.error} loading={events.loading && !events.data} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Time (UTC)</th><th>Event</th><th>Transaction</th></tr></thead>
          <tbody>
            {events.data?.events.map((e) => (
              <tr key={e.id}>
                <td className="mono">{e.ledger_closed_at.replace("T", " ").replace("Z", "")}</td>
                <td>{LABEL[e.name] ?? e.name.replaceAll("_", " ")}</td>
                <td><TxLink hash={e.tx_hash} /></td>
              </tr>
            ))}
            {events.data?.events.length === 0 && <tr><td colSpan={3} className="muted">No events indexed yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
