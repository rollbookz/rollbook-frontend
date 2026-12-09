"use client";
import Link from "next/link";
import { api } from "@/lib/api";
import { kindLabel } from "@/lib/notices";
import { HashCheck, type Notice } from "./HashCheck";
import { Status, useApi } from "./ui";

/** The notices sent to the parties of one repo, newest first, each with its hash checked in the browser. */
export function RepoNotices({ repoId, refreshKey }: { repoId: number; refreshKey: unknown }) {
  const list = useApi(() => api<{ notices: Notice[] }>(`/notices?repo_id=${repoId}`), [repoId, refreshKey]);
  return (
    <div>
      <Status error={list.error} loading={list.loading && !list.data} />
      <div className="table-wrap">
        <table>
          <thead><tr><th>Time (UTC)</th><th>Notice</th><th>Integrity</th></tr></thead>
          <tbody>
            {list.data?.notices.map((n) => (
              <tr key={n.id}>
                <td className="mono">{n.created_at.slice(0, 19).replace("T", " ")}</td>
                <td>
                  <span className="muted">{kindLabel(n.kind)}: </span>
                  <Link href="/notices">{n.body_text.split("\n")[0]}</Link>
                </td>
                <td><HashCheck notice={n} /></td>
              </tr>
            ))}
            {list.data?.notices.length === 0 && <tr><td colSpan={3} className="muted">No notices for this repo.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
