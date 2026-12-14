import { createSignal, For, onCleanup, onMount, Show } from "solid-js";
import { connect, disconnect, initWallet, refetchBalance, wallet, type WalletName } from "@harmoniclabs/cardano-wallet-solid";

/**
 * CIP-30 connect chip + popover, mirroring the HarmonicLabs /suid CardanoWalletConnect menu
 * without the SUID/MUI dependency: detected wallets when disconnected, wallet details when connected.
 */
const ada = ( lovelace: number | null ) =>
    lovelace === null ? "—" : ( lovelace / 1_000_000 ).toLocaleString( "en-US", {
        minimumFractionDigits: 2, maximumFractionDigits: 2,
    });

export function WalletConnect() {
    const [ open, setOpen ] = createSignal( false );
    const [ status, setStatus ] = createSignal( "" );
    let root!: HTMLDivElement;

    onMount( () => {
        initWallet();
        const onDoc = ( e: MouseEvent ) => {
            if( root && !root.contains( e.target as Node ) ) setOpen( false );
        };
        const onKey = ( e: KeyboardEvent ) => { if( e.key === "Escape" ) setOpen( false ); };
        document.addEventListener( "click", onDoc );
        document.addEventListener( "keydown", onKey );
        onCleanup( () => {
            document.removeEventListener( "click", onDoc );
            document.removeEventListener( "keydown", onKey );
        });
    });

    const handleConnect = async ( name: WalletName ) => {
        setStatus( "" );
        try {
            await connect( name );
            setOpen( false );
        } catch ( e: any ) {
            setStatus( e?.message ?? String( e ) );
        }
    };

    const copyAddress = () => {
        if( wallet.address ) void navigator.clipboard.writeText( wallet.address );
        setOpen( false );
    };

    return (
        <div class="wallet-menu" ref={ root }>
            <button
                class="btn btn-sm wallet-chip"
                disabled={ wallet.isConnecting }
                aria-haspopup="menu"
                aria-expanded={ open() }
                onClick={ () => setOpen( !open() ) }
            >
                <Show
                    when={ wallet.isConnected && wallet.connectedWallet }
                    fallback={ wallet.isConnecting ? "Connecting…" : "Connect wallet" }
                >
                    { wallet.connectedWallet!.displayName }
                </Show>
            </button>
            <Show when={ open() }>
                <div class="wallet-pop" role="menu">
                    <Show
                        when={ wallet.isConnected }
                        fallback={
                            <>
                                <div class="wallet-pop-label">Detected wallets</div>
                                <Show
                                    when={ wallet.detectedWallets.length > 0 }
                                    fallback={ <p class="wallet-pop-empty">No CIP-30 wallet detected — install Lace, Eternl or Typhon.</p> }
                                >
                                    <For each={ wallet.detectedWallets }>
                                        { w => (
                                            <button class="wallet-item" role="menuitem" disabled={ wallet.isConnecting } onClick={ () => handleConnect( w.name ) }>
                                                <Show when={ w.icon } fallback={ <i class="wallet-dot" /> }>
                                                    <img src={ w.icon } alt="" />
                                                </Show>
                                                { w.displayName }
                                            </button>
                                        ) }
                                    </For>
                                </Show>
                                <Show when={ status() }>
                                    <p class="wallet-pop-status">{ status() }</p>
                                </Show>
                            </>
                        }
                    >
                        <div class="wallet-pop-head">
                            <b>{ wallet.connectedWallet?.displayName ?? "Connected" }{ wallet.network === 0 ? " · testnet" : wallet.network === 1 ? " · mainnet" : "" }</b>
                            <span class="mono tiny">{ wallet.address }</span>
                            <strong>{ ada( wallet.lovelaceBalance ) } ₳</strong>
                        </div>
                        <button class="wallet-item" role="menuitem" onClick={ copyAddress }>Copy address</button>
                        <button
                            class="wallet-item"
                            role="menuitem"
                            disabled={ wallet.isRefetchingBalance }
                            onClick={ () => { void refetchBalance(); setOpen( false ); } }
                        >
                            { wallet.isRefetchingBalance ? "Refreshing…" : "Refresh balance" }
                        </button>
                        <button class="wallet-item" role="menuitem" onClick={ () => { disconnect(); setOpen( false ); } }>Disconnect</button>
                    </Show>
                </div>
            </Show>
        </div>
    );
}