# Security policy

Rollbook runs on Stellar **testnet** only. The desk has not been audited. Do not use it with real assets.

## Reporting a vulnerability

Please report privately through GitHub's [private vulnerability reporting](https://github.com/rollbookz/rollbook-frontend/security/advisories/new) rather than in a public issue. Include the page, the steps, and what an attacker could gain.

We will acknowledge the report, keep you updated while we fix it, and credit you in the advisory unless you ask us not to.

## Scope

In scope:

- Anything that could make a user sign a transaction other than the one the desk shows them
- Cross-site scripting or injection through data from the backend or the chain (agreement locations, notice text, token names)
- Checks that pass when they should fail: "Verify my copy", notice hash verification, the network warning

Out of scope: the contracts and the backend (report in their own repositories), Freighter itself (report to Freighter), and the test assets (they have no value).

## Known trust assumptions

- Positions and amounts come from the backend, which mirrors the chain. Signing always goes through Freighter, which shows the transaction before it is signed.
- The desk never holds a key and never uploads a document it is asked to hash.
