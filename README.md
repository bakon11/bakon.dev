# bakon.dev — BAKON stake pool site (BKN)

Live: **https://bakon.dev** — single-page SolidJS + Vite site: the pool's story, its on-chain facts,
and the Gerolamo block producer. Edge nginx (`192.168.1.212`) proxies `bakon.dev` to webhost13
(`192.168.1.199`), docroot `/var/www/bakon.dev/bakon.dev/build`.

## Layout

| Path | What |
|---|---|
| `site/` | **The live site.** SolidJS + Vite, `solid-js` is the only runtime dep. |
| `site/src/data/pool.ts` | Offline fallback pool facts (frozen snapshot). The site fetches live values from self-hosted Blockfrost; see below. |
| `site/src/chain/bakonChain.ts` | Live pool data from `blockfrost-mainnet.onchainapps.io` (`/pools/{id}/updates` + `/txs/{tx}/pool_updates` for pledge/margin/cost, `/pools/{id}/delegators` for stake, `/epochs/latest` for epoch). Falls back to `pool.ts` when unreachable. |
| `site/src/delegate/` | One-click CIP-30 delegation (below). |
| `src/` `public/` `package.json` `tsconfig.json` `jest.config.js` `.circleci/` | Legacy 2021 CRA app (React 16 + MUI 4). **Not deployed**, kept for history. |

## Delegation (CIP-30)

The `#delegate` section has a one-click button: `components/DelegatePanel.tsx` connects a CIP-30 wallet via
`@harmoniclabs/cardano-wallet-solid`; `delegate/delegation.ts` builds the stake-registration + BKN-delegation
certs with `@harmoniclabs/buildooor`, then the wallet signs (`signWithCip30Wallet`) and submits.

- The builder is a lazy chunk (~1.4 MB) — it loads only when the user presses Delegate; the landing page stays ~22 KB + connector.
- `delegate/protocolParams.json` holds the fee/deposit params frozen from mainnet (the browser cannot call Koios — no CORS headers). Refresh with `bun scripts/fetch-params.ts` when governance changes them.
- Self-check: `bun src/delegate/selftest.ts` — builds with a fake wallet, asserts 2 certs, the BKN pool hash, value balance, and fee ≥ signed-tx minimum.
- `@harmoniclabs/cardano-wallet-solid` is installed from the local checkout (`file:`) because npm returns E404 — it has never been published.

## Build

```sh
cd site
bun install
bun run typecheck   # tsc --noEmit
bun run build       # -> site/dist
```

## Deploy

```sh
tar -C site/dist -czf /tmp/bakon-site.tgz . &&
scp /tmp/bakon-site.tgz bakon@192.168.1.199:/tmp/ &&
ssh bakon@192.168.1.199 'cd /var/www/bakon.dev/bakon.dev && rm -rf build && mkdir build &&
  tar -xzf /tmp/bakon-site.tgz -C build'
```

Previous build is parked at `/var/www/bakon.dev/bakon.dev/build.bak-20261206` — the 2021 CRA app.
