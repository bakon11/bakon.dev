# bakon.dev — BAKON stake pool site (BKN)

Live: **https://bakon.dev** — single-page SolidJS + Vite site: the pool's story, its on-chain facts,
and the Gerolamo block producer. Edge nginx (`192.168.1.212`) proxies `bakon.dev` to webhost13
(`192.168.1.199`), docroot `/var/www/bakon.dev/bakon.dev/build`.

## Layout

| Path | What |
|---|---|
| `site/` | **The live site.** SolidJS + Vite, `solid-js` is the only runtime dep. |
| `site/src/data/pool.ts` | On-chain facts frozen from mainnet (pool id, pledge, margin, cost, stake at epoch). Refresh instructions are in the file header. |
| `src/` `public/` `package.json` `tsconfig.json` `jest.config.js` `.circleci/` | Legacy 2021 CRA app (React 16 + MUI 4). **Not deployed**, kept for history. |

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
