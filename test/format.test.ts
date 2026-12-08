import { describe, expect, it } from "vitest";
import { bytesToHex, countdown, formatPrice, formatUnits, hexToBytes, parseUnits, sha256Hex } from "../lib/format";
import { buildTerms, confirmationBody, type TermsForm } from "../lib/terms";

describe("units", () => {
  it("formats with decimals and separators", () => {
    expect(formatUnits(1_000_000_000_000n, 7)).toBe("100,000.0000000");
    expect(formatUnits("1234500", 7, 2)).toBe("0.12");
    expect(formatUnits(-5n, 7)).toBe("-0.0000005");
  });
  it("parses what a user types", () => {
    expect(parseUnits("100000", 7)).toBe(1_000_000_000_000n);
    expect(parseUnits("0.5", 7)).toBe(5_000_000n);
    expect(() => parseUnits("1.12345678", 7)).toThrow();
    expect(() => parseUnits("-1", 7)).toThrow();
    expect(() => parseUnits("abc", 7)).toThrow();
  });
  it("formats an 18-decimal price", () => {
    expect(formatPrice(113098692661279600n)).toBe("0.113098");
  });
});

describe("hashing", () => {
  it("sha256 matches the known vector for 'abc'", async () => {
    expect(await sha256Hex(new TextEncoder().encode("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("hexToBytes round-trips", () => {
    expect(Array.from(hexToBytes("00ff10"))).toEqual([0, 255, 16]);
    expect(() => hexToBytes("zz")).toThrow();
  });
});

describe("trade confirmation", () => {
  const form: TermsForm = {
    agreementId: "1", role: "seller", me: "GSELLER", counterparty: "GBUYER", kind: "Fixed", cashAsset: "CCASH", cashDecimals: 7,
    purchasePrice: "50000", rateBps: "425", dayCount: "Act360", collateralAsset: "CCOLL", collateralDecimals: 7, collateralUnits: "52000",
    marginMethod: "Haircut", marginBps: "200", minTransfer: "100", termSecs: "604800", noticeSecs: "86400", maxRolls: "0",
    earlyTermination: true, expiresInSecs: "3600",
  };
  it("is sorted-key JSON in smallest units, so its hash is reproducible", () => {
    const body = confirmationBody(form, 1_800_000_000);
    const parsed = JSON.parse(body);
    expect(Object.keys(parsed)).toEqual([...Object.keys(parsed)].sort());
    expect(parsed.purchase_price).toBe("500000000000");
    expect(parsed.seller).toBe("GSELLER");
    expect(parsed.buyer).toBe("GBUYER");
    expect(parsed.notice_secs).toBe(0);
    expect(confirmationBody(form, 1_800_000_000)).toBe(body);
  });
  it("swaps parties when the proposer is the buyer", () => {
    const parsed = JSON.parse(confirmationBody({ ...form, role: "buyer" }, 1));
    expect(parsed.buyer).toBe("GSELLER");
    expect(parsed.seller).toBe("GBUYER");
  });
});

describe("buildTerms", () => {
  const form: TermsForm = {
    agreementId: "1", role: "buyer", me: "GBUYER", counterparty: "GSELLER", kind: "Rolling", cashAsset: "CCASH", cashDecimals: 7,
    purchasePrice: "100000", rateBps: "400", dayCount: "Act360", collateralAsset: "CCOLL", collateralDecimals: 7, collateralUnits: "103000",
    marginMethod: "Haircut", marginBps: "200", minTransfer: "100", termSecs: "3600", noticeSecs: "0", maxRolls: "0",
    earlyTermination: false, expiresInSecs: "3600",
  };
  it("returns contract-typed arguments without needing Node's Buffer in the browser", async () => {
    const { terms, body, hash } = await buildTerms(form);
    expect(terms.confirmation_hash).toBeInstanceOf(Uint8Array);
    expect(terms.confirmation_hash).toHaveLength(32);
    expect(Buffer.from(terms.confirmation_hash).toString("hex")).toBe(hash);
    expect(hash).toBe(await sha256Hex(new TextEncoder().encode(body)));
    expect(terms.purchase_price).toBe(1_000_000_000_000n);
    expect(terms.kind).toEqual({ tag: "Rolling", values: undefined });
    expect(terms.seller).toBe("GSELLER");
    expect(terms.buyer).toBe("GBUYER");
  });
});

describe("bytesToHex", () => {
  it("round-trips with hexToBytes, keeping leading zeros", () => {
    const hex = "00ff0a" + "ab".repeat(29);
    expect(bytesToHex(hexToBytes(hex))).toBe(hex);
  });
});

describe("countdown", () => {
  const now = 1_800_000_000;
  it("shows the two largest units of time left", () => {
    expect(countdown(now + 45, now)).toBe("45s left");
    expect(countdown(now + 5 * 60 + 20, now)).toBe("5m left");
    expect(countdown(now + 2 * 3600 + 13 * 60 + 59, now)).toBe("2h 13m left");
    expect(countdown(now + 86_400 + 3 * 3600 + 600, now)).toBe("1d 3h left");
  });
  it("reads overdue from the deadline onwards", () => {
    expect(countdown(now, now)).toBe("overdue by 0s");
    expect(countdown(now - 5 * 60, now)).toBe("overdue by 5m");
    expect(countdown(now - 3 * 3600 - 59, now)).toBe("overdue by 3h 0m");
  });
});
