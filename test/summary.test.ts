import { describe, expect, it } from "vitest";
import { summarize, type SummaryRow } from "../lib/summary";

const row = (status: string, principal: string, symbol = "USDC", call = false): SummaryRow => ({
  repo: { status, principal },
  margin_call: call ? { amount: "1" } : null,
  cash_asset_info: { symbol, decimals: 7 },
});

describe("desk summary", () => {
  it("is empty for no positions", () => {
    expect(summarize([])).toEqual({ open: 0, marginCalls: 0, outstanding: [] });
  });

  it("counts only Active positions", () => {
    const s = summarize([row("Active", "5"), row("Closed", "7"), row("Proposed", "9"), row("Defaulted", "11")]);
    expect(s.open).toBe(1);
    expect(s.outstanding).toEqual([{ symbol: "USDC", decimals: 7, amount: 5n }]);
  });

  it("totals each cash asset separately, in symbol order", () => {
    const s = summarize([row("Active", "100", "USDC"), row("Active", "40", "EURC"), row("Active", "25", "USDC")]);
    expect(s.outstanding.map((o) => [o.symbol, o.amount])).toEqual([["EURC", 40n], ["USDC", 125n]]);
  });

  it("adds amounts beyond Number's exact range without losing digits", () => {
    const s = summarize([row("Active", "99999999999999999999"), row("Active", "1")]);
    expect(s.outstanding[0]!.amount).toBe(100000000000000000000n);
  });

  it("counts margin calls on Active positions only", () => {
    const s = summarize([row("Active", "1", "USDC", true), row("Active", "1"), row("Closed", "1", "USDC", true)]);
    expect(s.marginCalls).toBe(1);
  });
});
