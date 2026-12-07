import { describe, expect, it } from "vitest";
import { networkMismatch, networkName } from "../lib/network";

const TESTNET = "Test SDF Network ; September 2015";
const MAINNET = "Public Global Stellar Network ; September 2015";

describe("network checks", () => {
  it("names the standard networks and quotes a custom one", () => {
    expect(networkName(MAINNET)).toBe("Mainnet");
    expect(networkName("Standalone Network ; February 2017")).toBe('a custom network ("Standalone Network ; February 2017")');
  });
  it("is silent when the wallet matches and says what to switch otherwise", () => {
    expect(networkMismatch(TESTNET, TESTNET)).toBeNull();
    expect(networkMismatch(MAINNET, TESTNET)).toBe(
      "Freighter is set to Mainnet, but this desk runs on Testnet. Switch networks in Freighter before signing.",
    );
  });
});
