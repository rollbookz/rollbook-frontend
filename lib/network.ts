/** Stellar network names by passphrase, for messages a person can act on. */
const NAMES: Record<string, string> = {
  "Public Global Stellar Network ; September 2015": "Mainnet",
  "Test SDF Network ; September 2015": "Testnet",
  "Test SDF Future Network ; October 2022": "Futurenet",
};

export function networkName(passphrase: string): string {
  return NAMES[passphrase] ?? `a custom network ("${passphrase}")`;
}

/**
 * Null when the wallet is on the desk's network, otherwise a sentence saying
 * what to change. A wallet on another network would sign a transaction the
 * desk's RPC rejects, or worse, one meant for a different chain.
 */
export function networkMismatch(walletPassphrase: string, deskPassphrase: string): string | null {
  if (walletPassphrase === deskPassphrase) return null;
  return `Freighter is set to ${networkName(walletPassphrase)}, but this desk runs on ${networkName(deskPassphrase)}. Switch networks in Freighter before signing.`;
}
