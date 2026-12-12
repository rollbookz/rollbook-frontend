# rollbook-frontend

The trading desk for Rollbook, an open repo and collateral engine for tokenized funds on Stellar. Propose and accept repos, track positions, exposure and margin, manage master agreements, and read margin-call notices.

It reads positions, valuations and notices from [rollbook-backend](https://github.com/rollbookz/rollbook-backend) and sends transactions to the [rollbook-contracts](https://github.com/rollbookz/rollbook-contracts) from the user's own [Freighter](https://www.freighter.app/) wallet. The app never holds keys.

## Pages

| Page | |
| --- | --- |
| `/` | what Rollbook is |
| `/desk` | blotter of positions (filtered to your account once connected) with totals, search (`#12`, `rolling`, an address, an asset symbol), sortable columns and the propose-repo form. Each repo page has copy buttons for the parties and the confirmation hash |
| `/repos/:id` | one position: live repurchase price, collateral value, exposure, margin call, substitution, terms, close-out; and every action your account can take (accept, cancel, repurchase, post margin, withdraw excess, request or approve substitution, demand termination, stop rolling, declare default, claim surplus) |
| `/agreements` | master agreements with their on-chain document hash; propose, sign and terminate; register the executed document (accepted only if its hash matches) |
| `/exposure` | net exposure per agreement (GMRA 2011 para 4(c)) and per-position valuation |
| `/notices` | margin calls, repurchase dates and defaults, each citing the governing clause |
| `/status` | read-only: backend readiness, contract versions and roles, indexer and keeper state, and the keeper's action log |
| 404 | same theme as the rest of the site |

When you propose a repo, the form builds the trade confirmation (the exact terms as sorted-key JSON), hashes it with SHA-256, puts the hash on chain as `confirmation_hash`, and sends the same bytes to the backend, which stores them only if they hash to the on-chain value. Executed agreements are hashed in your browser and never uploaded by the propose form.

See [docs/trust-model.md](docs/trust-model.md) for what the desk verifies itself and what it takes from the backend.

## Run it

Requires Node 22 and a running rollbook-backend.

```sh
cp .env.example .env.local
npm install
npm run dev      # http://localhost:3000
```

| Variable | Default |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:4100` |
| `NEXT_PUBLIC_RPC_URL` | `https://soroban-testnet.stellar.org` |
| `NEXT_PUBLIC_NETWORK_PASSPHRASE` | `Test SDF Network ; September 2015` |
| `NEXT_PUBLIC_REPO_CONTRACT` | `CD27NQVMFMGSBYJ3VDMUNYF6CYPOSBAAB7BHUY5MONYS64PZXGFLKDIK` (testnet) |

The backend must list the app's origin in `ROLLBOOK_CORS_ORIGINS`. Install Freighter and switch it to Testnet. The test accounts and tokens (TESTUSD, TESTMMF, TESTRWA, with no value) are documented in the [contracts README](https://github.com/rollbookz/rollbook-contracts#testnet-deployment); an account must be an approved counterparty in the contract and hold the tokens it escrows.

## Testnet deployment

| Contract | Address |
| --- | --- |
| Repo agreement | `CD27NQVMFMGSBYJ3VDMUNYF6CYPOSBAAB7BHUY5MONYS64PZXGFLKDIK` |
| Price adapter | `CCEYVKONES4YN2XFVSIFUWKN6G5NU7ZZLHYCXZMXC52ZZIPBMMNJDXDL` |

## Development

```sh
npm run typecheck
npm test
npm run build
```

Theme tokens live in `app/globals.css`; every page, including the 404, uses the same layout and stylesheet.

## License

Apache-2.0
