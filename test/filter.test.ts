import { describe, expect, it } from "vitest";
import { filterRows, matchesQuery, type Searchable } from "../lib/filter";

const row = (id: number, over: Record<string, unknown> = {}, cash = "USDC", coll = "TMMF"): Searchable => ({
  repo: { id, kind: "Fixed", status: "Active", seller: "GSELLERAAAA", buyer: "GBUYERBBBB", ...over },
  cash_asset_info: { symbol: cash },
  collateral_asset_info: { symbol: coll },
});

describe("desk search", () => {
  it("matches everything for an empty or blank query", () => {
    expect(matchesQuery(row(1), "")).toBe(true);
    expect(matchesQuery(row(1), "   ")).toBe(true);
  });

  it("ignores case and matches part of an address or symbol", () => {
    expect(matchesQuery(row(1), "tmmf")).toBe(true);
    expect(matchesQuery(row(1), "seller")).toBe(true);
    expect(matchesQuery(row(1), "BBBB")).toBe(true);
    expect(matchesQuery(row(1), "eurc")).toBe(false);
  });

  it("requires every word to match", () => {
    expect(matchesQuery(row(1, { kind: "Rolling" }), "rolling active")).toBe(true);
    expect(matchesQuery(row(1, { kind: "Rolling" }), "rolling closed")).toBe(false);
  });

  it("matches a repo number exactly with a leading #, so #1 does not find #12", () => {
    const rows = [row(1), row(12), row(21)];
    expect(filterRows(rows, "#1").map((r) => r.repo.id)).toEqual([1]);
    // Without the #, the number matches as text.
    expect(filterRows(rows, "1").map((r) => r.repo.id)).toEqual([1, 12, 21]);
  });

  it("keeps the original order and does not change the input", () => {
    const rows = [row(3), row(2, { status: "Closed" }), row(1)];
    const copy = [...rows];
    expect(filterRows(rows, "active").map((r) => r.repo.id)).toEqual([3, 1]);
    expect(rows).toEqual(copy);
  });
});
