import { API_URL } from "./config";

export interface AssetInfo { contract_id: string; symbol: string; name: string; decimals: number }

/** What a person should read for a failed backend response. */
export function failureMessage(
  status: number,
  body: { error?: string; retry_after_secs?: number; request_id?: string },
): string {
  if (status === 429) return `Too many requests. Try again in ${body.retry_after_secs ?? "a few"} seconds.`;
  // A server error is the backend's fault; give the id its operator can search for.
  if (body.error === "internal_error") {
    return `the backend hit an internal error${body.request_id ? ` (request id ${body.request_id})` : ""}`;
  }
  return body.error ?? `the backend answered HTTP ${status}`;
}

/** GET from the backend. Throws with the backend's error message. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/v1${path}`, { cache: "no-store", ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(failureMessage(res.status, body));
  return body as T;
}

/**
 * POSTs raw bytes (an agreement document or a trade confirmation) to the
 * backend, which hashes exactly these bytes. Throws with a readable message
 * when the backend refuses them.
 */
export async function postBytes<T = unknown>(path: string, body: BodyInit, query?: Record<string, string>): Promise<T> {
  const qs = query ? `?${new URLSearchParams(query)}` : "";
  return api<T>(`${path}${qs}`, { method: "POST", headers: { "content-type": "application/octet-stream" }, body });
}

export interface RepoView {
  repo: Record<string, any>;
  margin_call: { amount: string; covered: string; issued_at: number; deadline: number; issued_by: string } | null;
  substitution: { new_asset: string; new_units: string; new_margin_bps: number; requested_at: number } | null;
  close_out: Record<string, any> | null;
  cash_asset_info: AssetInfo;
  collateral_asset_info: AssetInfo;
  currency: string;
  confirmation?: { confirmation_hash: string; body: string } | null;
}
