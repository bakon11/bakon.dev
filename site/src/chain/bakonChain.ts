/**
 * Live pool facts from the self-hosted Blockfrost (blockfrost-mainnet.onchainapps.io).
 *
 * `/pools/{id}` on this deployment answers 500, so we read the same facts from routes that work:
 * registration cert via /pools/{id}/updates + /txs/{tx}/pool_updates (pledge, margin, cost),
 * and stake via /pools/{id}/delegators (sum of live_stake). The frozen pool.ts stays as fallback.
 */
const API = "https://blockfrost-mainnet.onchainapps.io";
const POOL_HEX = "ccd49f727e6447225c16ca0fe6abd3642d4e8e736768b11a275bfe16";
const PAGE = 100;
const MAX_PAGES = 50;

export type LiveFacts = {
    pledgeAda?: number;
    marginPct?: number;
    costAda?: number;
    liveStakeAda?: number;
    epoch?: number;
    asOf?: string;
};

const get = async <T>( path: string ): Promise<T> => {
    const r = await fetch( API + path );
    if( !r.ok ) throw new Error( `blockfrost ${ path }: ${ r.status }` );
    return r.json() as Promise<T>;
};

async function latestRegistrationTx(): Promise<string> {
    const updates = await get<{ tx_hash: string; action: string }[]>( `/pools/${ POOL_HEX }/updates` );
    const reg = updates.filter( u => u.action === "registered" );
    if( reg.length === 0 ) throw new Error( "pool has no registration cert" );
    return reg[ reg.length - 1 ]!.tx_hash;
}

async function declaredParams(): Promise<{ pledgeAda: number; marginPct: number; costAda: number }> {
    const [ reg ] = await get<{ pledge: string; margin_cost: number; fixed_cost: string }[]>(
        `/txs/${ await latestRegistrationTx() }/pool_updates`,
    );
    if( !reg ) throw new Error( "empty pool registration" );
    return {
        pledgeAda: Number( reg.pledge ) / 1_000_000,
        marginPct: Math.round( reg.margin_cost * 10_000 ) / 100,
        costAda: Number( reg.fixed_cost ) / 1_000_000,
    };
}

async function liveStake(): Promise<number> {
    let total = 0n;
    for( let page = 1; page <= MAX_PAGES; page++ ) {
        const rows = await get<{ live_stake: string }[]>( `/pools/${ POOL_HEX }/delegators?count=${ PAGE }&page=${ page }` );
        for( const row of rows ) total += BigInt( row.live_stake );
        if( rows.length < PAGE ) break;
    }
    return Math.round( Number( total ) / 1_000_000 );
}

export async function fetchBakonFacts(): Promise<LiveFacts> {
    const [ declared, stake, latest ] = await Promise.all([
        declaredParams(),
        liveStake(),
        get<{ epoch: number }>( "/epochs/latest" ),
    ]);
    return {
        ...declared,
        liveStakeAda: stake,
        epoch: latest.epoch,
        asOf: new Date().toISOString().slice( 0, 10 ),
    };
}

export const BAKON_API = API;