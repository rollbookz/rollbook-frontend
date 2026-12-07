import { describe, expect, it } from "vitest";
import { canonicalJson, noticeHash } from "../lib/canonical";

// Computed with the backend's canonicalJson and node:crypto. If the backend's
// canonical form changes, this vector must change with it.
const payload = {
  title: "Margin call on repo #7",
  repo_id: 7,
  kind: "margin_call",
  facts: { amount: 5000000n, z: [3, { b: 1, a: "é" }], deadline: null },
  recipients: ["GB", "GA"],
};

describe("canonical JSON", () => {
  it("sorts keys at every level and keeps array order", () => {
    expect(canonicalJson(payload)).toBe(
      '{"facts":{"amount":"5000000","deadline":null,"z":[3,{"a":"é","b":1}]},"kind":"margin_call","recipients":["GB","GA"],"repo_id":7,"title":"Margin call on repo #7"}',
    );
  });
  it("hashes to the same SHA-256 as the backend", async () => {
    expect(await noticeHash(payload)).toBe("10c648c0f278346977d882afd5c3bcd097b6e5105d2a1743432861aebbb5ed23");
  });
});
