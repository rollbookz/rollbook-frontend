import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SystemStatus } from "@/components/SystemStatus";
import { NetworkWarning, WalletButton, WalletProvider } from "@/components/Wallet";
import "./globals.css";

export const metadata: Metadata = {
  // Pages set their own title; the template adds the product name.
  title: {
    default: "Rollbook: open repo and collateral engine for tokenized funds on Stellar",
    template: "%s · Rollbook",
  },
  description: "Propose and accept repos, track positions, exposure and margin. Testnet.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <WalletProvider>
          <header className="nav">
            <div className="wrap">
              <Link href="/" className="brand">Roll<span>book</span></Link>
              <Link href="/desk" className="link">Desk</Link>
              <Link href="/exposure" className="link">Exposure</Link>
              <Link href="/agreements" className="link">Agreements</Link>
              <Link href="/notices" className="link">Notices</Link>
              <span className="spacer" />
              <span className="testbadge">TESTNET</span>
              <WalletButton />
            </div>
          </header>
          <NetworkWarning />
          {children}
          <footer className="footer">
            <div className="wrap">
              Rollbook is open source (Apache-2.0). Testnet only: TESTUSD, TESTMMF and TESTRWA are test assets with no value and no underlying fund.
              <SystemStatus />
            </div>
          </footer>
        </WalletProvider>
      </body>
    </html>
  );
}
