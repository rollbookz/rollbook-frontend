export interface SummaryRow {
  repo: Record<string, any>;
  margin_call: unknown | null;
  cash_asset_info: { symbol: string; decimals: number };
}

export interface DeskSummary {
  /** Open (Active) positions. */
  open: number;
  /** Active positions with an outstanding margin call. */
  marginCalls: number;
  /** Principal outstanding on Active positions, per cash asset. Never summed across assets. */
  outstanding: { symbol: string; decimals: number; amount: bigint }[];
}

/**
 * Totals for the desk. Cash in different assets is never added together,
 * because a sum of USDC and EURC is not a number anyone can use.
 */
export function summarize(rows: readonly SummaryRow[]): DeskSummary {
  const active = rows.filter((r) => r.repo.status === "Active");
  const bySymbol = new Map<string, { symbol: string; decimals: number; amount: bigint }>();
  for (const r of active) {
    const { symbol, decimals } = r.cash_asset_info;
    const entry = bySymbol.get(symbol) ?? { symbol, decimals, amount: 0n };
    entry.amount += BigInt(r.repo.principal);
    bySymbol.set(symbol, entry);
  }
  return {
    open: active.length,
    marginCalls: active.filter((r) => r.margin_call).length,
    outstanding: [...bySymbol.values()].sort((a, b) => a.symbol.localeCompare(b.symbol)),
  };
}
