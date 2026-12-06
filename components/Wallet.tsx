"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { connectWallet } from "@/lib/chain";
import { shortAddr } from "@/lib/format";

interface WalletState { account: string | null; connect: () => Promise<void>; error: string | null }
const Ctx = createContext<WalletState>({ account: null, connect: async () => {}, error: null });
export const useWallet = () => useContext(Ctx);

const KEY = "rollbook.account";

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Restore the last connected account; Freighter confirms it on the next signing.
  useEffect(() => setAccount(localStorage.getItem(KEY)), []);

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
  return <Ctx.Provider value={{ account, connect, error }}>{children}</Ctx.Provider>;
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
