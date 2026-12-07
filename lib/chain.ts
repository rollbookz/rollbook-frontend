"use client";
/**
 * Writes to the repo contract through the user's Freighter wallet. The
 * contract's argument types are read from the deployed contract, so each call
 * is encoded exactly as the contract declares.
 */
import { contract } from "@stellar/stellar-sdk";
import { getAddress, getNetworkDetails, requestAccess, signTransaction } from "@stellar/freighter-api";
import { NETWORK_PASSPHRASE, REPO_CONTRACT, RPC_URL } from "./config";
import { networkMismatch } from "./network";

export async function connectWallet(): Promise<string> {
  const access = await requestAccess();
  if (access.error) throw new Error(access.error.message ?? "Freighter refused access");
  const { address, error } = await getAddress();
  if (error) throw new Error(error.message ?? "could not read the wallet address");
  return address;
}

/**
 * The network passphrase Freighter is set to, or null if Freighter does not
 * answer (not installed, or locked). Without the extension the request can
 * hang, hence the timeout.
 */
export async function walletPassphrase(timeoutMs = 3000): Promise<string | null> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  const read = getNetworkDetails().then((d) => (d.error ? null : d.networkPassphrase), () => null);
  return Promise.race([read, timeout]);
}

type Call = (args: Record<string, unknown>) => Promise<contract.AssembledTransaction<unknown>>;
let cached: { account: string; client: contract.Client } | undefined;

async function client(account: string): Promise<contract.Client> {
  if (!REPO_CONTRACT) throw new Error("NEXT_PUBLIC_REPO_CONTRACT is not set");
  if (cached?.account === account) return cached.client;
  const c = await contract.Client.from({
    contractId: REPO_CONTRACT,
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    publicKey: account,
    signTransaction: async (xdr, opts) => {
      const r = await signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE, address: account, ...opts });
      if (r.error) throw new Error(r.error.message ?? "signing was refused");
      return { signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress };
    },
  });
  cached = { account, client: c };
  return c;
}

const CONTRACT_ERROR = /Error\(Contract, #(\d+)\)/;

// A client with no account, for reads. Reads are simulated: no wallet, no fee.
let reader: Promise<contract.Client> | undefined;

/**
 * Reads a view straight from the repo contract through RPC, without going
 * through the backend. Used where the desk should not have to trust the
 * backend's copy, such as checking a document hash.
 */
export async function readContract(method: string, args: Record<string, unknown> = {}): Promise<unknown> {
  if (!REPO_CONTRACT) throw new Error("NEXT_PUBLIC_REPO_CONTRACT is not set");
  reader ??= contract.Client.from({ contractId: REPO_CONTRACT, rpcUrl: RPC_URL, networkPassphrase: NETWORK_PASSPHRASE });
  const c = await reader.catch((e) => {
    reader = undefined;
    throw e;
  });
  const fn = (c as unknown as Record<string, Call>)[method];
  if (!fn) throw new Error(`the contract has no method ${method}`);
  const tx = await fn(args);
  const sim = tx.simulation;
  if (sim && "error" in sim) throw new Error(`${method} failed: ${sim.error}`);
  const r = tx.result;
  return r && typeof r === "object" && "unwrap" in r ? (r as { unwrap(): unknown }).unwrap() : r;
}

/** Calls a contract method as `account`, signs in Freighter, and waits for the result. */
export async function invoke(account: string, method: string, args: Record<string, unknown>): Promise<{ hash: string; result: unknown }> {
  // Refuse before building anything if the wallet is on another network.
  const passphrase = await walletPassphrase();
  const mismatch = passphrase === null ? null : networkMismatch(passphrase, NETWORK_PASSPHRASE);
  if (mismatch) throw new Error(mismatch);
  const c = await client(account);
  const fn = (c as unknown as Record<string, Call>)[method];
  if (!fn) throw new Error(`the contract has no method ${method}`);
  const tx = await fn(args);
  const sim = tx.simulation;
  if (sim && "error" in sim) {
    const code = CONTRACT_ERROR.exec(sim.error)?.[1];
    const name = code ? c.spec.errorCases().find((e) => String(e.value) === code)?.name.toString() : undefined;
    throw new Error(name ? `${method} was rejected by the contract: ${name}` : `${method} failed in simulation: ${sim.error}`);
  }
  const sent = await tx.signAndSend({ force: true });
  const hash = sent.sendTransactionResponse?.hash ?? "";
  const status = sent.getTransactionResponse?.status;
  if (status !== "SUCCESS") throw new Error(`transaction ${hash} did not succeed (${status ?? "no status"})`);
  const r = sent.result;
  return { hash, result: r && typeof r === "object" && "unwrap" in r ? (r as { unwrap(): unknown }).unwrap() : r };
}

export { variant } from "./variant";
