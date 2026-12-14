/**
 * Self-check for the delegation tx builder — no wallet, no chain funds.
 *
 *   cd site && bun src/delegate/selftest.ts
 *
 * Builds a real registration + delegation tx from live protocol parameters with a fake
 * CIP-30 wallet, then asserts the body carries both certs and balances to the lovelace:
 * inputs − fee − deposit == change output.
 */
import {
    Address, Cbor, CborArray, CborBytes, CborMap, CborUInt,
    Credential, CborObj, TxOut, TxOutRef, UTxO, Value, toHex, fromHex,
    type Cbor as CborHex,
} from "@harmoniclabs/buildooor";
import type { WalletApi } from "@harmoniclabs/cardano-wallet-solid";
import { delegateToBkn } from "./delegation";
import { protocolParams } from "./protocolParams";
import { POOL } from "../data/pool";

const HASH32 = new Uint8Array( 32 ).fill( 7 );
const KEY28 = new Uint8Array( 28 ).fill( 9 );

const address = Address.mainnet( Credential.keyHash( KEY28 ) );

function fakeUtxo( lovelace: bigint, index: number, nested = false ): { utxo: UTxO, hex: string } {
    const resolved = new TxOut({ address, value: Value.lovelaces( lovelace ) });
    const utxo = new UTxO({
        utxoRef: new TxOutRef({ id: toHex( HASH32 ), index }),
        resolved,
    });
    // both CIP-30 encodings: flattened [hash, ix, txOut] and CDDL [ [hash, ix], txOut ]
    const cip30 = nested
        ? new CborArray([
            new CborArray([ new CborBytes( HASH32 ), new CborUInt( index ) ]),
            resolved.toCborObj(),
        ])
        : new CborArray([
            new CborBytes( HASH32 ),
            new CborUInt( index ),
            resolved.toCborObj(),
        ]);
    return { utxo, hex: toHex( Cbor.encode( cip30 ) ) };
}

/** 64-byte signature + 32-byte vkey: shape only — buildooor only parses and attaches it. */
const fakeWitnessSet = ( txCbor: string ): string => {
    // TxWitnessSet map { 0: [ [vkey bytes32, signature bytes64] ] }
    const wits = new CborMap([
        { k: new CborUInt( 0 ), v: new CborArray([ new CborArray([
            new CborBytes( HASH32 ),
            new CborBytes( new Uint8Array( 64 ).fill( 1 ) ),
        ]) ]) },
    ]);
    return toHex( Cbor.encode( wits ) );
};

async function main(): Promise<void> {
    const utxos = [ fakeUtxo( 1_500_000n, 0 ), fakeUtxo( 5_000_000n, 1, true ) ];
    const rewardHex = toHex( Cbor.encode( new CborBytes( new Uint8Array([ 0xe1, ...KEY28 ]) ) ) );
    let submitted: string | undefined;

    const api = {
        getNetworkId: async () => 1,
        getRewardAddresses: async () => [ rewardHex ],
        getUtxos: async () => utxos.map( u => u.hex ),
        getChangeAddress: async () => toHex( Cbor.encode( new CborBytes( new Uint8Array([ 0x61, ...KEY28 ]) ) ) ),
        signTx: async ( txCbor: string ) => fakeWitnessSet( txCbor ),
        submitTx: async ( txCbor: string ) => {
            submitted = txCbor;
            return "f".repeat( 64 );
        },
    } as unknown as WalletApi;

    const pp = await protocolParams();
    const hash = await delegateToBkn( api );

    assert( hash === "f".repeat( 64 ), "submitTx hash not returned" );
    assert( typeof submitted === "string" && submitted.length > 0, "no tx cbor submitted" );

    const { Tx } = await import( "@harmoniclabs/buildooor" );
    const tx = Tx.fromCbor( submitted! );

    const certs = tx.body.certs ?? [];
    assert( certs.length === 2, `expected 2 certs, got ${certs.length}` );
    assert( certs[0]!.certType === 0, "first cert must be stake registration" );
    assert( certs[1]!.certType === 2, "second cert must be stake delegation" );
    assert(
        ( certs[1] as { poolKeyHash: { toString(): string } } ).poolKeyHash.toString() === POOL.id,
        "delegation cert does not point at the BKN pool",
    );

    const deposit = BigInt( pp.stakeAddressDeposit ?? 0n );
    const selected = [ ...utxos ].sort( ( a, b ) =>
        Number( b.utxo.resolved.value.lovelaces - a.utxo.resolved.value.lovelaces )
    ).slice( 0, tx.body.inputs.length );
    const inputSum = selected.reduce( ( s, u ) => s + BigInt( u.utxo.resolved.value.lovelaces ), 0n );
    const outputSum = tx.body.outputs.reduce( ( s, o ) => s + BigInt( o.value.lovelaces ), 0n );
    assert( BigInt( tx.body.fee ) > 0n, "fee must be positive" );
    assert( BigInt( tx.body.fee ) >= 155381n, "fee below the chain minimum" );
    assert( outputSum + BigInt( tx.body.fee ) === inputSum - deposit, "value does not balance after deposit" );
    assert( ( tx.witnesses.vkeyWitnesses?.length ?? 0 ) === 1, "wallet witness not attached" );

    // The node rejects a fee below minFeeA*size+minFeeB on the SIGNED tx — check the built fee covers the witnesses too.
    const minFee = BigInt( pp.txFeeFixed ?? 0n ) + BigInt( pp.txFeePerByte ?? 0n ) * BigInt( tx.toCborBytes().length );
    assert( BigInt( tx.body.fee ) >= minFee, `fee ${tx.body.fee} below signed-tx min ${minFee} (${tx.toCborBytes().length} bytes)` );

    console.log( `OK  certs=${certs.length}  fee=${tx.body.fee}  deposit=${deposit}  inputs=${tx.body.inputs.length}` );
}

function assert( cond: unknown, msg: string ): void {
    if( !cond ) throw new Error( `selftest failed: ${msg}` );
}

main().catch( e => { console.error( e ); throw e; } );
