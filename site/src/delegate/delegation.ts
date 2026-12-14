/**
 * "Delegate to BKN" — one CIP-30 round trip: build the registration + delegation tx,
 * let the wallet sign it, submit it. Nothing is signed here; the wallet is the signer.
 */
import {
    Cbor, CborArray, CborBytes, CborUInt,
    CertStakeDelegation, CertStakeRegistration,
    Credential, TxBuilder, TxOut, TxOutRef, UTxO,
    toHex, fromHex,
    type CborObj,
} from "@harmoniclabs/buildooor";
import type { WalletApi } from "@harmoniclabs/cardano-wallet-solid";
import { POOL } from "../data/pool";
import { protocolParams } from "./protocolParams";

/** Fee headroom on top of the 2 ADA stake-key deposit: a small tx's real fee is ~0.17 ADA. */
const FEE_HEADROOM = 500_000n;

/**
 * CIP-30 utxo = hex CBOR, accepted in both encodings seen in the wild:
 * flattened [ txHash: bytes32, outputIndex: uint, txOut ] and the CIP-30 CDDL
 * nested form [ [ txHash: bytes32, outputIndex: uint ], txOut ] (Eternl and other CSL wallets).
 */
function utxoFromCip30( hex: string ): UTxO {
    const arr = Cbor.parse( hex );
    if( !( arr instanceof CborArray ) )
        throw new Error( "unexpected CIP-30 utxo shape" );

    let hash: CborBytes | undefined;
    let index: CborUInt | undefined;
    let out: CborObj | undefined;
    if( arr.array.length === 3 ) {
        const [ h, i, o ] = arr.array;
        if( h instanceof CborBytes && i instanceof CborUInt ) { hash = h; index = i; out = o; }
    } else if( arr.array.length === 2 ) {
        const [ input, o ] = arr.array;
        if( input instanceof CborArray && input.array.length === 2 ) {
            const [ h, i ] = input.array;
            if( h instanceof CborBytes && i instanceof CborUInt ) { hash = h; index = i; out = o; }
        }
    }
    if( hash === undefined || index === undefined || out === undefined )
        throw new Error( "unexpected CIP-30 utxo shape" );

    return new UTxO({
        utxoRef: new TxOutRef({ id: toHex( hash.bytes ), index: Number( index.num ) }),
        resolved: TxOut.fromCborObj( out ),
    });
}

async function walletUtxos( api: WalletApi ): Promise<UTxO[]> {
    const raw = await api.getUtxos();
    if( !raw || raw.length === 0 ) throw new Error( "wallet has no UTxOs" );
    return raw.map( utxoFromCip30 );
}

/**
 * CIP-30 addresses come hex-CBOR encoded ("581d…" for a 29-byte address); some wallets hand
 * raw address bytes instead. Return the raw address bytes either way.
 */
function addressBytes( hex: string ): Uint8Array {
    const clean = hex.replace( /^0x/i, "" );
    try {
        const parsed = Cbor.parse( clean );
        if( parsed instanceof CborBytes ) return parsed.bytes;
    } catch { /* raw address bytes, not CBOR */ }
    return fromHex( clean );
}

/** Stake credential from a CIP-30 reward address: bytes are [header byte, 28-byte key hash]. */
function stakeCredential( rewardAddressHex: string ): Credential {
    const bytes = addressBytes( rewardAddressHex );
    if( bytes.length !== 29 ) throw new Error( "unexpected reward address length" );
    return Credential.keyHash( toHex( bytes.slice( 1 ) ) );
}

/** buildooor wants the change address as address bytes CBOR. */
function changeAddressCbor( hex: string ): string {
    return toHex( Cbor.encode( new CborBytes( addressBytes( hex ) ) ) );
}

/**
 * Builds, signs and submits the registration-and-delegation tx for the BKN pool.
 * Returns the submitted transaction hash.
 */
export async function delegateToBkn( api: WalletApi ): Promise<string> {
    if( await api.getNetworkId() !== 1 ) throw new Error( "wallet is not on mainnet" );

    const rewardAddress = ( await api.getRewardAddresses() )[ 0 ];
    if( !rewardAddress ) throw new Error( "wallet exposes no reward address" );

    const stakeCred = stakeCredential( rewardAddress );
    const pp = await protocolParams();
    const deposit = BigInt( pp.stakeAddressDeposit ?? 0n );

    // Shortcut: greedy largest-first selection, no asset optimisation; fine for one cert tx, upgrade with keepRelevant for multi-output swaps.
    const needed = deposit + FEE_HEADROOM;
    const sorted = ( await walletUtxos( api ) ).sort( ( a, b ) =>
        Number( b.resolved.value.lovelaces - a.resolved.value.lovelaces )
    );
    const inputs: UTxO[] = [];
    let total = 0n;
    for( const utxo of sorted ) {
        inputs.push( utxo );
        total += utxo.resolved.value.lovelaces;
        if( total >= needed ) break;
    }
    if( total < needed ) throw new Error( "not enough ADA for the 2 ADA deposit plus fee" );

    const tx = new TxBuilder( pp ).buildSync({
        inputs: inputs.map( utxo => ({ utxo }) ),
        changeAddress: changeAddressCbor( await api.getChangeAddress() ),
        certificates: [
            { cert: new CertStakeRegistration({ stakeCredential: stakeCred }) },
            { cert: new CertStakeDelegation({ stakeCredential: stakeCred, poolKeyHash: POOL.id }) },
        ],
    });

    await tx.signWithCip30Wallet( api );
    return api.submitTx( toHex( tx.toCborBytes() ) );
}

export { walletUtxos, stakeCredential };
