"use client";
import { useEffect, useState } from "react";
import { noticeHash } from "@/lib/canonical";

export interface Notice {
  id: string; kind: string; repo_id: number | null; agreement_id: number | null;
  payload: Record<string, unknown>; body_text: string; sha256: string; created_at: string;
}

/**
 * Recomputes the notice's SHA-256 from its payload in the browser and
 * compares it with the hash the notice states. A mismatch means the payload
 * or the hash was changed after issue.
 */
export function HashCheck({ notice }: { notice: Notice }) {
  const [ok, setOk] = useState<boolean>();
  useEffect(() => {
    let live = true;
    noticeHash(notice.payload).then((h) => live && setOk(h === notice.sha256), () => live && setOk(false));
    return () => {
      live = false;
    };
  }, [notice.payload, notice.sha256]);
  if (ok === undefined) return null;
  return ok
    ? <span className="pill ok" title={`SHA-256 ${notice.sha256}, recomputed in your browser`}>hash verified</span>
    : <span className="pill bad" title={`stated ${notice.sha256}`}>hash does not match payload</span>;
}
