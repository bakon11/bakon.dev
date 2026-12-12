/**
 * Regenerates src/delegate/protocolParams.json from mainnet.
 *
 *   cd site && bun scripts/fetch-params.ts
 *
 * Run it when governance changes the fee/deposit params (rare — a few times a year).
 * The site is static and the browser cannot call Koios directly (no CORS), so the params live
 * in the bundle; the JSON records the epoch they were frozen at.
 */
const KOIOS = "https://api.koios.rest/api/v1/epoch_params";

const res = await fetch( KOIOS );
if( !res.ok ) throw new Error( `koios ${res.status}` );
const [p] = await res.json();

// Only what a non-Plutus tx needs: fee, deposits, sizes, ex-units. Cost models stay out (tiny bundle).
const frozen = {
    epoch: p.epoch_no,
    asOf: new Date().toISOString().slice( 0, 10 ),
    min_fee_a: p.min_fee_a,
    min_fee_b: p.min_fee_b,
    coins_per_utxo_size: String( p.coins_per_utxo_size ),
    max_tx_size: p.max_tx_size,
    max_tx_ex_mem: Number( p.max_tx_ex_mem ),
    max_tx_ex_steps: Number( p.max_tx_ex_steps ),
    max_collateral_inputs: p.max_collateral_inputs,
    collateral_percent: p.collateral_percent,
    min_fee_ref_script_cost_per_byte: p.min_fee_ref_script_cost_per_byte,
    key_deposit: String( p.key_deposit ),
    drep_deposit: String( p.drep_deposit ),
    price_mem: p.price_mem,
    price_step: p.price_step,
};

const out = new URL( "../src/delegate/protocolParams.json", import.meta.url ).pathname;
await Bun.write( out, JSON.stringify( frozen, null, 4 ) + "\n" );
console.log( `wrote ${out} (epoch ${frozen.epoch}, ${frozen.asOf})` );
