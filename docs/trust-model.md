# What the desk trusts

The desk is a window onto the contracts, not a source of truth. This page lists what it checks itself, what it takes from the backend, and what stays with the user's wallet. It is meant for reviewers and for contributors deciding where a new check belongs.

## Checked by the desk itself

| Check | Where | How |
| --- | --- | --- |
| A document matches the signed agreement | Agreements, "Verify my copy" | The file is hashed in the browser and compared with `document_hash` read **from the contract** over RPC, not from the backend. The file is never uploaded. |
| A notice has not been altered | Notices, "hash verified" | The notice's payload is turned into canonical JSON in the browser (`lib/canonical.ts`, the same form as the backend) and its SHA-256 is compared with the hash the notice states. |
| The wallet is on the desk's network | Banner under the nav; every transaction | Freighter's network passphrase is compared with `NEXT_PUBLIC_NETWORK_PASSPHRASE`. A mismatch blocks signing. If Freighter does not answer, the check is skipped and Freighter's own network prompt applies. |
| A transaction does what the contract declares | Every action | Arguments are encoded from the spec of the deployed contract (`lib/chain.ts`), the call is simulated first, and a contract rejection is shown by its error name. |

The notice check shows that a notice is internally consistent: its content matches its hash. It does not show the notice was issued by the backend; `POST /v1/notices/verify` on the backend answers that. And a hash computed from content the backend served proves nothing about whether the backend served true facts.

## Taken from the backend

These come from `rollbook-backend`, which mirrors the chain and is not signed by it:

- the list of agreements and repos, their status and the margin call, substitution and close-out records
- valuations and exposure (the backend reads the contract's own `exposure` view, and cross-checks its own engine against it, but the desk does not re-read it)
- asset names, symbols and decimals
- whether a document is registered, and where
- the copy of a trade confirmation that is stored for a repo

A wrong or stale backend can therefore show a wrong number. It cannot move funds: every action is a transaction the user signs, and the contract enforces the rules whatever the screen showed. The footer shows whether the backend is in sync with the chain, and which contract versions it is talking to.

## Held by the wallet

- Keys. The desk never sees one, and never asks for a secret.
- The final say on what is signed. Freighter shows the transaction before the user approves it.

## Where a new check belongs

- If the contract can answer it, read it from the contract with `readContract` and do not route it through the backend.
- If it is a hash, compute it in the browser.
- If it needs history, indexes or aggregation, it is a backend feature; the desk shows it and labels it as the backend's.
