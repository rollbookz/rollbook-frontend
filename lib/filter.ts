/** The fields of a repo row that a desk search looks at. */
export interface Searchable {
  repo: Record<string, any>;
  cash_asset_info: { symbol: string };
  collateral_asset_info: { symbol: string };
}

/**
 * Does the row match what the user typed? Every word must match somewhere:
 * the repo number, its type or status, a party's address (any part of it), or
 * an asset symbol. Case is ignored, and an empty query matches everything.
 */
export function matchesQuery(row: Searchable, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const r = row.repo;
  const haystack = [String(r.id), r.kind, r.status, r.seller, r.buyer, row.cash_asset_info.symbol, row.collateral_asset_info.symbol]
    .map((v) => String(v).toLowerCase());
  return words.every((w) => haystack.some((h) => (w.startsWith("#") ? h === w.slice(1) : h.includes(w))));
}

/** The rows that match, in their original order. */
export function filterRows<T extends Searchable>(rows: readonly T[], query: string): T[] {
  return rows.filter((row) => matchesQuery(row, query));
}
