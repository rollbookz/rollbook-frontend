export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4100";
export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "https://soroban-testnet.stellar.org";
export const NETWORK_PASSPHRASE = process.env.NEXT_PUBLIC_NETWORK_PASSPHRASE ?? "Test SDF Network ; September 2015";
export const REPO_CONTRACT = process.env.NEXT_PUBLIC_REPO_CONTRACT ?? "";
export const EXPLORER_TX = "https://stellar.expert/explorer/testnet/tx/";

/** How often pages that show live positions reload while visible. */
export const REFRESH_MS = 30_000;
export const EXPLORER_CONTRACT = "https://stellar.expert/explorer/testnet/contract/";
