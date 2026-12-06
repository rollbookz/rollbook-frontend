import { API_URL } from "./config";

export interface AssetInfo { contract_id: string; symbol: string; name: string; decimals: number }

/** GET from the backend. Throws with the backend's error message. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/v1${path}`, { cache: "no-store", ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body as T;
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
