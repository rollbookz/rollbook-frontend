/**
 * Canonical JSON, matching the backend's `canonicalJson` in
 * rollbook-backend/src/notices/notices.ts: object keys sorted at every level,
 * arrays kept in order, bigints as decimal strings, no whitespace. A notice's
 * SHA-256 is taken over this string, so recomputing it here lets the desk
 * check a notice without trusting the backend's stored hash.
 */
import { sha256Hex } from "./format";

export function canonicalJson(value: unknown): string {
  const sort = (v: unknown): unknown => {
    if (typeof v === "bigint") return v.toString();
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      return Object.fromEntries(Object.keys(o).sort().map((k) => [k, sort(o[k])]));
    }
    return v;
  };
  return JSON.stringify(sort(value));
}

export function noticeHash(payload: unknown): Promise<string> {
  return sha256Hex(new TextEncoder().encode(canonicalJson(payload)));
}
