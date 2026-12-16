import { For, Show, createMemo, createSignal, onCleanup, onMount } from "solid-js";
import { POOL, fmt } from "./data/pool";
import { wallet } from "@harmoniclabs/cardano-wallet-solid";
import { BAKON_API, fetchBakonFacts } from "./chain/bakonChain";
import { Constellation } from "./components/Constellation";
import { DelegatePanel } from "./components/DelegatePanel";
import { WalletConnect } from "./components/WalletConnect";

const NAV = [
    { href: "#pool", label: "Pool" },
    { href: "#gerolamo", label: "Gerolamo" },
];

type PoolFacts = { -readonly [ K in keyof typeof POOL ]: typeof POOL[ K ] extends number ? number : typeof POOL[ K ] };

const WHY = [
    {
        icon: "◈",
        t: "An independent block producer",
        d: "BKN's block producer is Gerolamo, a Cardano node written from scratch in TypeScript by Harmonic Labs. Same consensus rules, a different implementation.",
    },
    {
        icon: "◎",
        t: "Low, honest fees",
        d: "2% margin, 170 ADA fixed cost, 11,000 ADA pledge owned by the operators. No hidden extras, no custody of your keys.",
    },
    {
        icon: "△",
        t: "Node diversity is security",
        d: "Cardano is healthier when its block producers are not all the same binary. Every block BKN forges on Gerolamo is one more independent implementation at the tip.",
    },
    {
        icon: "∞",
        t: "Open source, end to end",
        d: "Gerolamo is public: Ouroboros mini-protocols, full Byron→Conway validation, Mithril bootstrap, block/UTxO HTTP API. Read it, run it, review it.",
    },
];

const STEPS = [
    { n: "01", t: "Open your wallet", d: "Lace, Eternl, Typhon or Daedalus. Any wallet that supports stake pools." },
    { n: "02", t: "Search for BKN", d: "Find the ticker BKN (BAKON). Check the pool id starts with ccd49f72 before you delegate." },
    { n: "03", t: "Delegate", d: "Pick the pool and sign. Your ADA never leaves your wallet; only the delegation certificate moves." },
];

export function App() {
    const [copied, setCopied] = createSignal(false);
    const [delegateOpen, setDelegateOpen] = createSignal(false);
    const [pool, setPool] = createSignal<PoolFacts>({ ...POOL });
    const [liveNote, setLiveNote] = createSignal("Loading live pool data from Blockfrost…");
    const stats = createMemo(() => [
        { k: "Live stake", v: `${fmt(pool().liveStakeAda)} ADA`, s: "blockfrost · live" },
        { k: "Active stake", v: `${fmt(pool().activeStakeAda)} ADA`, s: "leader snapshot (frozen)" },
        { k: "Pledge", v: `${fmt(pool().pledgeAda)} ADA`, s: "declared" },
        { k: "Margin", v: `${pool().marginPct}%`, s: "fixed cost " + pool().costAda + " ADA" },
    ]);
    onMount(() => {
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setDelegateOpen(false); };
        document.addEventListener("keydown", onKey);
        onCleanup(() => document.removeEventListener("keydown", onKey));
        void fetchBakonFacts()
            .then(live => {
                setPool(prev => ({ ...prev, ...live } as PoolFacts));
                setLiveNote(`Live from ${BAKON_API.replace("https://", "")} · epoch ${live.epoch}. The explorer has the full history.`);
            })
            .catch(() => setLiveNote(`Blockfrost unreachable. Showing the frozen snapshot from ${POOL.asOf}.`));
    });
    const copyId = async () => {
        try {
            await navigator.clipboard.writeText(POOL.id);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            /* clipboard unavailable: the id is selectable in the table */
        }
    };
    const spotlight = (e: MouseEvent) => {
        const el = e.currentTarget as HTMLElement;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
    };

    return (
        <div class="page">
            <header class="nav">
                <a class="brand" href="#top">
                    <img src="/logo.png" alt="" width="34" height="34" />
                    <span>BAKON</span>
                    <em>BKN</em>
                </a>
                <nav>
                    <For each={NAV}>{(n) => <a href={n.href}>{n.label}</a>}</For>
                </nav>
                <WalletConnect />
                <Show when={ wallet.isConnected }>
                    <button class="btn btn-sm" onClick={ () => setDelegateOpen( true ) }>Delegate</button>
                </Show>
            </header>

            <main id="top">
                <section class="hero">
                    <Constellation />
                    <div class="hero-copy">
                        <div class="badge"><i /> Stake pool · Cardano mainnet · BKN</div>
                        <h1>
                            Cardano Pool
                            <br />
                            <span class="grad">Powered by Gerolamo.</span>
                        </h1>
                        <p class="lede">
                            BAKON is a Cardano stake pool whose block producer is{" "}
                            <strong>Gerolamo</strong>, Harmonic Labs' independent TypeScript node, AOT-compiled with Bun.
                        </p>
                        <div class="cta">
                            <button class="btn" onClick={ () => setDelegateOpen( true ) }>Delegate to BKN</button>
                            <a class="btn ghost" href={POOL.explorer} target="_blank" rel="noreferrer">View on explorer ↗</a>
                        </div>
                        <div class="hero-meta">
                            <span>Pledge {fmt(pool().pledgeAda)} ADA</span>
                            <span>Margin {pool().marginPct}%</span>
                            <span>Cost {pool().costAda} ADA</span>
                            <span>Epoch {pool().epoch}</span>
                        </div>
                    </div>

                    <aside class="term" aria-label="Gerolamo producer status">
                        <div class="term-bar">
                            <span class="dot" /> <span class="dot" /> <span class="dot" />
                            <b>gerolamo · mainnet</b>
                        </div>
                        <pre>
{`$ bun src/index.ts start-gerolamo \\
    --network mainnet --config config-producer.json

role        producer · live
network     mainnet · magic 764824073
validation  body strict · scripts strict
            phase-2 enforce
tip         slot 205,829,323 · epoch 674
kes         evolution 19 · period 1587 · opcert 28`}
                        </pre>
                        <div class="term-foot">as of {POOL.asOf} · live block producer</div>
                    </aside>
                </section>

                <div class="marquee" aria-hidden="true">
                    <div class="track">
                        <For each={[0, 1]}>{(i) => (
                            <span>
                                Ouroboros Praos · Mithril bootstrap · Byron → Conway · TypeScript · Full validation ·
                                Open source · Node diversity · Harmonic Labs ·{" "}
                            </span>
                        )}</For>
                    </div>
                </div>

                <section class="stats">
                    <For each={stats()}>{(s) => (
                        <div class="stat">
                            <div class="k">{s.k}</div>
                            <div class="v">{s.v}</div>
                            <div class="s">{s.s}</div>
                        </div>
                    )}</For>
                </section>

                <section id="pool" class="section">
                    <h2>Why delegate to <span class="grad">BKN</span></h2>
                    <div class="cards">
                        <For each={WHY}>{(w) => (
                            <article class="card" onMouseMove={spotlight}>
                                <div class="icon">{w.icon}</div>
                                <h3>{w.t}</h3>
                                <p>{w.d}</p>
                            </article>
                        )}</For>
                    </div>
                </section>

                <section id="gerolamo" class="section gerolamo">
                    <div class="gero-copy">
                        <div class="badge"><i /> The differentiator</div>
                        <h2>What is <span class="grad">Gerolamo</span>?</h2>
                        <p>
                            Gerolamo is Harmonic Labs' Cardano node, implemented in TypeScript instead of Haskell.
                            It speaks the same Ouroboros mini-protocols, applies the same ledger rules and validates
                            every block from Byron to Conway, on an entirely different codebase.
                        </p>
                        <ul>
                            <li>Full consensus node: ChainSync, BlockFetch, TxSubmission, header and body validation.</li>
                            <li>Mithril snapshot bootstrap, with the certificate chain and file digests verified.</li>
                            <li>Block producer with VRF/KES/opcert handling, dry-run and shadow modes.</li>
                            <li>HTTP API for blocks and UTxOs, plus a Blockfrost-compatible surface.</li>
                            <li>Mainnet producer live since 14 Dec 2026; BKN is its first production home.</li>
                        </ul>
                        <div class="cta">
                            <a class="btn" href={POOL.gerolamo} target="_blank" rel="noreferrer">Gerolamo on GitHub ↗</a>
                            <a class="btn ghost" href={POOL.harmonic} target="_blank" rel="noreferrer">Harmonic Labs ↗</a>
                        </div>
                    </div>
                    <div class="gero-panel">
                        <div class="row"><span>node</span><b>Gerolamo · TypeScript</b></div>
                        <div class="row"><span>role</span><b>block producer</b></div>
                        <div class="row"><span>state</span><b class="ok">live · cutover done</b></div>
                        <div class="row"><span>chain</span><b>Cardano mainnet</b></div>
                        <div class="row"><span>validation</span><b>strict · phase-2 enforce</b></div>
                        <div class="row"><span>pool</span><b>BKN · BAKON</b></div>
                    </div>
                </section>

                <section class="section">
                    <h2>Pool <span class="grad">facts</span></h2>
                    <div class="facts">
                        <div class="fact"><span>Ticker</span><b>{POOL.ticker}</b></div>
                        <div class="fact"><span>Name</span><b>{POOL.name}</b></div>
                        <div class="fact"><span>Pledge</span><b>{fmt(pool().pledgeAda)} ADA</b></div>
                        <div class="fact"><span>Margin</span><b>{pool().marginPct}%</b></div>
                        <div class="fact"><span>Fixed cost</span><b>{pool().costAda} ADA</b></div>
                        <div class="fact"><span>Live stake · epoch {pool().epoch}</span><b>{fmt(pool().liveStakeAda)} ADA</b></div>
                        <div class="fact wide"><span>Pool id</span><b class="mono">{POOL.id}</b>
                            <button class="copy" onClick={copyId}>{copied() ? "Copied ✓" : "Copy"}</button>
                        </div>
                        <div class="fact"><span>Homepage</span><b>{POOL.homepage.replace("https://", "")}</b></div>
                        <div class="fact"><span>Metadata</span><b>{POOL.metadata.replace("https://", "")}</b></div>
                    </div>
                    <p class="muted small">{liveNote()}</p>
                </section>

                <section id="delegate" class="section">
                    <h2>Delegate in <span class="grad">three steps</span></h2>
                    <div class="steps">
                        <For each={STEPS}>{(s) => (
                            <article class="step" onMouseMove={spotlight}>
                                <div class="n">{s.n}</div>
                                <h3>{s.t}</h3>
                                <p>{s.d}</p>
                            </article>
                        )}</For>
                    </div>
                    <div class="delegate-box">
                        <div>
                            <b>Verify before you delegate.</b>
                            <p>The pool id must start with <code>ccd49f72</code>. Tickers can be imitated.</p>
                        </div>
                        <code class="mono">{POOL.idBech32}</code>
                    </div>
                    <div class="cta">
                        <button class="btn" onClick={ () => setDelegateOpen( true ) }>Delegate to BKN</button>
                    </div>
                </section>
            </main>

            <footer>
                <div class="brand">
                    <img src="/logo.png" alt="" width="30" height="30" />
                    <span>BAKON</span>
                </div>
                <p>Operated by enthusiasts and builders who believe in decentralisation.</p>
                <div class="foot-links">
                    <a href={POOL.gerolamo} target="_blank" rel="noreferrer">Gerolamo</a>
                    <a href={POOL.harmonic} target="_blank" rel="noreferrer">Harmonic Labs</a>
                    <a href={POOL.homepage}>bakon.dev</a>
                    <a href={POOL.metadata} target="_blank" rel="noreferrer">pool metadata</a>
                </div>
                <div class="tiny">© {new Date().getFullYear()} BAKON · BKN · Cardano mainnet</div>
            </footer>

            <Show when={ delegateOpen() }>
                <div class="modal-backdrop" onClick={ () => setDelegateOpen( false ) }>
                    <div class="modal" role="dialog" aria-modal="true" aria-label="Delegate to BKN" onClick={ e => e.stopPropagation() }>
                        <button class="modal-close" aria-label="Close" onClick={ () => setDelegateOpen( false ) }>×</button>
                        <DelegatePanel />
                    </div>
                </div>
            </Show>
        </div>
    );
}
