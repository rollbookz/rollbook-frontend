import { hexToBytes, parseUnits, sha256Hex } from "./format";
import { variant } from "./chain";

export interface TermsForm {
  agreementId: string;
  role: "seller" | "buyer";
  me: string;
  counterparty: string;
  kind: "Fixed" | "Open" | "Rolling";
  cashAsset: string;
  cashDecimals: number;
  purchasePrice: string;
  rateBps: string;
  dayCount: "Act360" | "Act365";
  collateralAsset: string;
  collateralDecimals: number;
  collateralUnits: string;
  marginMethod: "Haircut" | "MarginRatio";
  marginBps: string;
  minTransfer: string;
  termSecs: string;
  noticeSecs: string;
  maxRolls: string;
  earlyTermination: boolean;
  expiresInSecs: string;
}

const int = (label: string, v: string) => {
  if (!/^-?\d+$/.test(v.trim())) throw new Error(`${label} must be a whole number`);
  return Number(v);
};

/** The trade confirmation: the exact terms, as sorted-key JSON, hashed on chain. */
export function confirmationBody(f: TermsForm, expiresAt: number): string {
  const seller = f.role === "seller" ? f.me : f.counterparty;
  const buyer = f.role === "buyer" ? f.me : f.counterparty;
  const terms = {
    agreement_id: int("agreement", f.agreementId),
    seller, buyer, kind: f.kind,
    cash_asset: f.cashAsset,
    purchase_price: parseUnits(f.purchasePrice, f.cashDecimals).toString(),
    rate_bps: int("rate", f.rateBps),
    day_count: f.dayCount,
    collateral_asset: f.collateralAsset,
    collateral_units: parseUnits(f.collateralUnits, f.collateralDecimals).toString(),
    margin_method: f.marginMethod,
    margin_bps: int("margin", f.marginBps),
    min_transfer: parseUnits(f.minTransfer || "0", f.cashDecimals).toString(),
    term_secs: f.kind === "Open" ? 0 : int("term", f.termSecs),
    notice_secs: f.kind === "Open" ? int("notice", f.noticeSecs) : 0,
    max_rolls: f.kind === "Rolling" ? int("max rolls", f.maxRolls || "0") : 0,
    early_termination: f.kind === "Open" ? false : f.earlyTermination,
    expires_at: expiresAt,
  };
  const sorted = Object.fromEntries(Object.entries(terms).sort(([a], [b]) => (a < b ? -1 : 1)));
  return JSON.stringify(sorted, null, 2) + "\n";
}

/** Builds the contract's RepoTerms argument and the confirmation body that its hash covers. */
export async function buildTerms(f: TermsForm) {
  const expiresAt = Math.floor(Date.now() / 1000) + int("expiry", f.expiresInSecs);
  const body = confirmationBody(f, expiresAt);
  const hash = await sha256Hex(new TextEncoder().encode(body));
  const t = JSON.parse(body) as Record<string, string | number | boolean>;
  const terms = {
    agreement_id: BigInt(t.agreement_id as number),
    seller: t.seller, buyer: t.buyer,
    kind: variant(f.kind),
    cash_asset: t.cash_asset,
    purchase_price: BigInt(t.purchase_price as string),
    rate_bps: t.rate_bps,
    day_count: variant(f.dayCount),
    collateral_asset: t.collateral_asset,
    collateral_units: BigInt(t.collateral_units as string),
    margin_method: variant(f.marginMethod),
    margin_bps: t.margin_bps,
    min_transfer: BigInt(t.min_transfer as string),
    term_secs: BigInt(t.term_secs as number),
    notice_secs: BigInt(t.notice_secs as number),
    max_rolls: t.max_rolls,
    early_termination: t.early_termination,
    confirmation_hash: Buffer.from(hexToBytes(hash)),
    expires_at: BigInt(expiresAt),
  };
  return { terms, body, hash };
}
