import { onCleanup, onMount } from "solid-js";

/**
 * A slow constellation behind the hero: nodes drift, neighbours link. Purely decorative,
 * pauses for prefers-reduced-motion and stops on unmount.
 */
export function Constellation() {
    let ref!: HTMLCanvasElement;

    onMount(() => {
        const canvas = ref;
        const ctx = canvas.getContext("2d")!;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        let w = 0, h = 0, raf = 0;
        const pts = Array.from({ length: 44 }, () => ({
            x: Math.random(), y: Math.random(),
            vx: (Math.random() - 0.5) * 0.0005, vy: (Math.random() - 0.5) * 0.0005,
        }));
        const resize = () => {
            const r = canvas.getBoundingClientRect();
            w = canvas.width = Math.max(1, r.width * dpr);
            h = canvas.height = Math.max(1, r.height * dpr);
        };
        const draw = () => {
            ctx.clearRect(0, 0, w, h);
            for (const p of pts) {
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0 || p.x > 1) p.vx *= -1;
                if (p.y < 0 || p.y > 1) p.vy *= -1;
            }
            const link = 150 * dpr;
            for (let i = 0; i < pts.length; i++) {
                for (let j = i + 1; j < pts.length; j++) {
                    const a = pts[i]!, b = pts[j]!;
                    const dx = (a.x - b.x) * w, dy = (a.y - b.y) * h;
                    const d = Math.hypot(dx, dy);
                    if (d < link) {
                        ctx.strokeStyle = `rgba(70,120,255,${(1 - d / link) * 0.22})`;
                        ctx.lineWidth = dpr;
                        ctx.beginPath();
                        ctx.moveTo(a.x * w, a.y * h);
                        ctx.lineTo(b.x * w, b.y * h);
                        ctx.stroke();
                    }
                }
            }
            for (const p of pts) {
                ctx.fillStyle = "rgba(130,170,255,.55)";
                ctx.beginPath();
                ctx.arc(p.x * w, p.y * h, 1.6 * dpr, 0, Math.PI * 2);
                ctx.fill();
            }
            if (!reduce) raf = requestAnimationFrame(draw);
        };
        resize();
        draw();
        addEventListener("resize", resize);
        onCleanup(() => {
            cancelAnimationFrame(raf);
            removeEventListener("resize", resize);
        });
    });

    return <canvas ref={ref} class="constellation" aria-hidden="true" />;
}
