"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { connectWallet, walletPassphrase } from "@/lib/chain";
import { NETWORK_PASSPHRASE } from "@/lib/config";
import { networkMismatch } from "@/lib/network";
import { shortAddr } from "@/lib/format";

interface WalletState { account: string | null; connect: () => Promise<void>; error: string | null; wrongNetwork: string | null }
const Ctx = createContext<WalletState>({ account: null, connect: async () => {}, error: null, wrongNetwork: null });
export const useWallet = () => useContext(Ctx);

const KEY = "rollbook.account";

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wrongNetwork, setWrongNetwork] = useState<string | null>(null);

  // Restore the last connected account; Freighter confirms it on the next signing.
  useEffect(() => setAccount(localStorage.getItem(KEY)), []);

  // Once connected, check Freighter's network now and whenever the tab
  // regains focus (the user may have switched networks in the extension).
  useEffect(() => {
    if (!account) return;
    let live = true;
    const check = async () => {
      const passphrase = await walletPassphrase();
      if (live) setWrongNetwork(passphrase === null ? null : networkMismatch(passphrase, NETWORK_PASSPHRASE));
    };
    void check();
    window.addEventListener("focus", check);
    return () => {
      live = false;
      window.removeEventListener("focus", check);
    };
  }, [account]);

  async function connect() {
    try {
      setError(null);
      const a = await connectWallet();
      localStorage.setItem(KEY, a);
      setAccount(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }
  return <Ctx.Provider value={{ account, connect, error, wrongNetwork }}>{children}</Ctx.Provider>;
}

export function WalletButton() {
  const { account, connect, error } = useWallet();
  return (
    <>
      {error && <span className="muted" style={{ fontSize: "0.8rem" }}>{error}</span>}
      <button className="btn small" onClick={connect}>{account ? shortAddr(account) : "Connect Freighter"}</button>
    </>
  );
}

/** A banner under the nav while Freighter is on a different network. */
export function NetworkWarning() {
  const { wrongNetwork } = useWallet();
  if (!wrongNetwork) return null;
  return (
    <div className="network-warning" role="alert">
      <div className="wrap">{wrongNetwork}</div>
    </div>
  );
}
