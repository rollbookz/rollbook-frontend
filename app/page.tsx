import Link from "next/link";

export default function Home() {
  return (
    <main>
      <div className="wrap">
        <section className="hero">
          <p className="label">Open source · Stellar · Testnet</p>
          <h1>Repo and collateral engine for tokenized funds</h1>
          <p>
            Rollbook runs repurchase agreements on Stellar: delivery versus payment, haircuts, margin calls,
            collateral substitution and close-out on default. It is a component any venue, fund or bank can run,
            not another venue.
          </p>
          <div className="actions">
            <Link href="/desk" className="btn">Open the desk</Link>
            <a className="btn ghost" href="https://github.com/rollbookz">Source on GitHub</a>
          </div>
        </section>

        <section className="grid cols3">
          <div className="card">
            <h3>Atomic settlement</h3>
            <p className="muted">
              Cash and collateral swap in one transaction at the start and again at repurchase. Fixed, open and
              auto-rolling repos; SAC tokens and OpenZeppelin RWA tokens.
            </p>
          </div>
          <div className="card">
            <h3>Margin by the book</h3>
            <p className="muted">
              Exposure follows the GMRA 2011 and SIFMA MRA definitions. Prices come from Chainlink or a published
              NAV, with staleness and deviation guards. A stale price blocks new business instead of guessing.
            </p>
          </div>
          <div className="card">
            <h3>Anchored to the paper</h3>
            <p className="muted">
              The executed master agreement stays off chain. Its SHA-256 is signed on chain, and the registry only
              accepts a document whose hash matches.
            </p>
          </div>
        </section>

        <section style={{ marginTop: "2.5rem" }} className="grid cols2">
          <div className="card">
            <h3>Desk</h3>
            <p className="muted">Propose and accept repos, repurchase, post margin, request substitutions.</p>
            <Link href="/desk">Positions and proposals →</Link>
          </div>
          <div className="card">
            <h3>Exposure and notices</h3>
            <p className="muted">Net exposure per master agreement, margin-call notices citing the governing clause.</p>
            <Link href="/exposure">Exposure →</Link> · <Link href="/notices">Notices →</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
