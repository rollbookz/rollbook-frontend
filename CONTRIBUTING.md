# Contributing to rollbook-frontend

Thanks for helping. This repo is Rollbook's trading desk: a Next.js app where counterparties propose and accept repos, sign agreements, post margin and read notices, signing with Freighter. The contracts and the backend live in [rollbook-contracts](https://github.com/rollbookz/rollbook-contracts) and [rollbook-backend](https://github.com/rollbookz/rollbook-backend).

## Picking up an issue

- Comment on the issue to claim it before you start, so two people do not do the same work.
- Each issue lists the files involved and its acceptance criteria. If something is unclear, ask on the issue before writing code.
- Keep a pull request to one issue. Work that spans repos is split into one linked issue per repo.

## Setup

- Node.js 22.12 or later
- A running [rollbook-backend](https://github.com/rollbookz/rollbook-backend) (its README has the steps), and add your desk's origin to its `ROLLBOOK_CORS_ORIGINS`
- The [Freighter](https://www.freighter.app/) extension set to Testnet, for anything that signs

```sh
npm ci
cp .env.example .env.local   # testnet contract address is already filled in
npm run dev                  # http://localhost:3000
npm run typecheck
npm test
npm run build
```

Testnet accounts come from [Friendbot](https://lab.stellar.org/account/fund). The test assets (TESTUSD, TESTMMF, TESTRWA) have no value; ask on your issue if you need some to try a flow.

## What a good pull request looks like

- **Theme.** Every page, including error and 404 pages, uses the ledger-ink and brass theme in `app/globals.css`. Reuse its classes before adding new ones.
- **Amounts.** Token amounts are `bigint` in the smallest unit. Use `formatUnits` and `parseUnits` in `lib/format.ts`. Never pass an amount through `Number`.
- **Contract calls.** Go through `invoke` (writes) or `readContract` (reads) in `lib/chain.ts`, which read the argument types from the deployed contract. Pass unit enum variants with `variant()` and byte arrays as `Uint8Array` (there is no `Buffer` in the browser).
- **Trust.** Where the desk shows something a party relies on (a document hash, a notice hash), check it in the browser or against the contract rather than only showing the backend's word.
- **Screenshots.** Pull requests that change the UI include a before and after screenshot.
- **Commits.** One-line messages in the imperative ("Add …", "Fix …").

## License

By contributing you agree that your contribution is licensed under Apache-2.0, the license of this repository.
