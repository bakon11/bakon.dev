/**
 * Protocol parameters for the tx builder, frozen from mainnet at build time.
 *
 * The browser cannot call Koios directly (no CORS headers on the public API) and a public page
 * must not carry a Blockfrost project id, so the fee/deposit params are baked into the bundle.
 * Refresh with `bun scripts/fetch-params.ts` when governance changes them.
 */
import type { ProtocolParameters } from "@harmoniclabs/buildooor";
import { defaultProtocolParameters } from "@harmoniclabs/buildooor";
import frozen from "./protocolParams.json";

export async function protocolParams(): Promise<ProtocolParameters> {
    return {
        ...defaultProtocolParameters,
        txFeePerByte: BigInt( frozen.min_fee_a ),
        txFeeFixed: BigInt( frozen.min_fee_b ),
        utxoCostPerByte: BigInt( frozen.coins_per_utxo_size ),
        maxTxSize: frozen.max_tx_size,
        maxTxExecutionUnits: { memory: frozen.max_tx_ex_mem, steps: frozen.max_tx_ex_steps },
        maxCollateralInputs: frozen.max_collateral_inputs,
        collateralPercentage: frozen.collateral_percent,
        minfeeRefScriptCostPerByte: frozen.min_fee_ref_script_cost_per_byte,
        stakeAddressDeposit: BigInt( frozen.key_deposit ),
        drepDeposit: BigInt( frozen.drep_deposit ),
        executionUnitPrices: { priceMemory: frozen.price_mem, priceSteps: frozen.price_step },
        // Empty on purpose: no Plutus scripts in a delegation tx.
        costModels: {},
    } as ProtocolParameters;
}

export const PROTOCOL_PARAMS_AS_OF = `epoch ${frozen.epoch} (${frozen.asOf})`;
