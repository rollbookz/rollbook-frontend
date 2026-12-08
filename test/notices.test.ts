import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NOTICE_KINDS, kindLabel } from "../lib/notices";

describe("notice kinds", () => {
  it("reads naturally in the filter", () => {
    expect(kindLabel("margin_call_met")).toBe("margin call met");
  });
  it("lists exactly the kinds the backend issues", () => {
    // The backend is a sibling checkout in the workspace; skip when it is not there.
    let source: string;
    try {
      source = readFileSync("../rollbook-backend/src/notices/notices.ts", "utf8");
    } catch {
      return;
    }
    const union = source.match(/export type NoticeKind =([^;]+);/)![1]!;
    const backend = [...union.matchAll(/"([a-z_]+)"/g)].map((m) => m[1]);
    expect([...NOTICE_KINDS].sort()).toEqual(backend.sort());
  });
});
