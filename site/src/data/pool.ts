/**
 * Offline fallback pool facts, frozen from mainnet at build time.
 * The site fetches live values from blockfrost-mainnet.onchainapps.io (src/chain/bakonChain.ts)
 * and only falls back to these constants when that backend is unreachable.
 * Refresh with:
 *   cardano-cli query pool-params  --stake-pool-id ccd49f72…   (pledge, cost, margin)
 *   cardano-cli query stake-snapshot --stake-pool-id ccd49f72… (live stake)
 *   curl https://pool.bakon.dev/poolmeta.json                  (ticker, name, description)
 */
export const POOL = {
    ticker: "BKN",
    name: "BAKON",
    id: "ccd49f727e6447225c16ca0fe6abd3642d4e8e736768b11a275bfe16",
    idBech32: "pool1en2f7un7v3rjyhqkeg87d27nvsk5arnnva5tzx38t0lpv7hercz",
    homepage: "https://bakon.dev",
    metadata: "https://pool.bakon.dev/poolmeta.json",
    /** 2% margin, 11,000 ADA pledge, 170 ADA fixed cost — pool registration. */
    marginPct: 2,
    pledgeAda: 11_000,
    costAda: 170,
    /** stake-snapshot stakeGo at epoch 673 (lovelace 533,381,410,883). */
    liveStakeAda: 533_381,
    /** stake-snapshot stakeSet at epoch 673 — the snapshot used for this epoch's leader checks. */
    activeStakeAda: 688_768,
    epoch: 673,
    asOf: "15 Dec 2026",
    explorer: "https://cardanoscan.io/pool/pool1en2f7un7v3rjyhqkeg87d27nvsk5arnnva5tzx38t0lpv7hercz",
    gerolamo: "https://github.com/HarmonicLabs/gerolamo",
    harmonic: "https://github.com/HarmonicLabs",
} as const;

export const fmt = (n: number): string => n.toLocaleString("en-US");
