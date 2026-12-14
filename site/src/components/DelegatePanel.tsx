import { createEffect, createSignal, For, onMount, Show } from "solid-js";
import { connect, initWallet, wallet } from "@harmoniclabs/cardano-wallet-solid";
import { POOL } from "../data/pool";

/**
 * CIP-30 wallet connect + one-click delegation to BKN.
 * The builder (buildooor + cardano-ledger-ts) is loaded on click only, so it stays out of the landing payload.
 */
export function DelegatePanel() {
    const [ busy, setBusy ] = createSignal( false );
    const [ status, setStatus ] = createSignal( "" );
    const [ selected, setSelected ] = createSignal( "" );

    onMount( initWallet );

    createEffect( () => {
        if( selected() || wallet.detectedWallets.length === 0 ) return;
        setSelected( wallet.detectedWallets[0].name );
    });

    const link = async ( name: string ) => {
        setBusy( true );
        setStatus( "" );
        try {
            await connect( name );
            setStatus( "Wallet connected — press Delegate to BKN." );
        } catch ( e: any ) {
            setStatus( e?.message ?? String( e ) );
        } finally {
            setBusy( false );
        }
    };

    const delegate = async () => {
        if( !wallet.api ) return;
        setBusy( true );
        try {
            setStatus( "Building the delegation transaction…" );
            const { delegateToBkn } = await import( "../delegate/delegation" );
            const hash = await delegateToBkn( wallet.api );
            setStatus( `Delegated to BKN ✓ ${hash.slice( 0, 16 )}…` );
        } catch ( e: any ) {
            setStatus( e?.message ?? String( e ) );
        } finally {
            setBusy( false );
        }
    };

    return (
        <div class="delegate-action">
            <div>
                <b>Delegate in one click</b>
                <p class="muted small">
                    Your CIP-30 wallet registers the stake key and delegates it to BKN
                    (<code>ccd49f72…</code>). Costs one 2 ADA refundable deposit plus the fee; your keys never leave the wallet.
                </p>
            </div>
            <div class="wallet-row">
                <Show
                    when={ wallet.isConnected }
                    fallback={
                        <Show
                            when={ wallet.detectedWallets.length > 0 }
                            fallback={ <span class="muted small">No CIP-30 wallet detected — install Lace, Eternl or Typhon.</span> }
                        >
                            <select
                                class="wallet-select"
                                aria-label="Select a CIP-30 wallet"
                                disabled={ busy() }
                                value={ selected() }
                                onChange={ e => setSelected( e.currentTarget.value ) }
                            >
                                <For each={ wallet.detectedWallets }>
                                    { w => <option value={ w.name }>{ w.displayName }</option> }
                                </For>
                            </select>
                            <button class="btn btn-sm" disabled={ busy() || !selected() } onClick={ () => link( selected() ) }>
                                { busy() ? "Connecting…" : "Connect wallet" }
                            </button>
                        </Show>
                    }
                >
                    <span class="muted small">
                        { wallet.connectedWallet?.displayName } · { wallet.rewardAddress?.slice( 0, 14 ) }…
                    </span>
                    <button class="btn btn-sm" disabled={ busy() } onClick={ delegate }>
                        { busy() ? "Waiting on wallet…" : "Delegate to BKN" }
                    </button>
                </Show>
                <Show when={ status() }>
                    <span class={ `delegate-status${ status().includes( "✓" ) ? " ok" : "" }` }>{ status() }</span>
                </Show>
            </div>
        </div>
    );
}
