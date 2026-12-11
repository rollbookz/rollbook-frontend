import { describe, expect, it } from "vitest";
import { compareKeys, sortBy } from "../lib/sort";

describe("sortBy", () => {
  it("orders amounts that exceed Number's exact range by value", () => {
    const rows = [{ a: "100000000000000000001" }, { a: "99999999999999999999" }, { a: "100000000000000000000" }];
    const sorted = sortBy(rows, (r) => BigInt(r.a), "asc").map((r) => r.a);
    expect(sorted).toEqual(["99999999999999999999", "100000000000000000000", "100000000000000000001"]);
  });
  it("sorts text, and descending reverses it", () => {
    const rows = [{ k: "Rolling" }, { k: "Fixed" }, { k: "Open" }];
    expect(sortBy(rows, (r) => r.k, "asc").map((r) => r.k)).toEqual(["Fixed", "Open", "Rolling"]);
    expect(sortBy(rows, (r) => r.k, "desc").map((r) => r.k)).toEqual(["Rolling", "Open", "Fixed"]);
  });
  it("keeps missing values last in both directions, and ties in their original order", () => {
    const rows = [{ id: 1, d: null }, { id: 2, d: 5 }, { id: 3, d: 5 }, { id: 4, d: 1 }];
    expect(sortBy(rows, (r) => r.d, "asc").map((r) => r.id)).toEqual([4, 2, 3, 1]);
    expect(sortBy(rows, (r) => r.d, "desc").map((r) => r.id)).toEqual([2, 3, 4, 1]);
  });
  it("does not change the input", () => {
    const rows = [3, 1, 2];
    sortBy(rows, (n) => n, "asc");
    expect(rows).toEqual([3, 1, 2]);
  });
  it("compares mixed numbers and bigints", () => {
    expect(compareKeys(5, 5n)).toBe(0);
    expect(compareKeys(2n, 10)).toBe(-1);
  });
});
