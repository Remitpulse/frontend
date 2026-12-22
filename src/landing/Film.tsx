import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Icon, passStyle, Seal } from "../components/ui.js";
import { ChristmasOrnaments } from "./ChristmasOrnaments.js";
import {
  clamp,
  drawCoins,
  drawSeal,
  fitCanvas,
  mix,
  PERSPECTIVE,
  poseToCss,
  ramp,
  runWhileVisible,
  window4,
  type Band,
  type Pose,
} from "./engine.js";

const RING = [
  { key: "report", color: "#b8174f" },
  { key: "template", color: "#1a7437" },
  { key: "course", color: "#4a40c4" },
  { key: "design", color: "#b04508" },
  { key: "api", color: "#0a6a78" },
  { key: "photos", color: "#8a2f9e" },
] as const;

/** Radii are fractions: `far` of the opening size, `near` of the pass size. */
const BANDS = [
  { far: 0.98, near: 0.98, depth: 0.052, petals: 34, lift: 0, color: [10, 132, 255] },
  { far: 0.84, near: 0.76, depth: 0.075, petals: 21, lift: 70, color: [94, 92, 230] },
  { far: 0.7, near: 0.52, depth: 0.07, petals: 13, lift: 140, color: [255, 55, 95] },
  { far: 0.57, near: 0.26, depth: 0.055, petals: 8, lift: 210, color: [255, 159, 10] },
] as const;

/** Length of the film, in screens of scrolling. Keep in step with the CSS. */
const LENGTH = 5.4;

/**
 * The opening of the landing page, driven by scrolling: a seal engraves itself,
 * becomes a pass, and that pass is chosen, paid for and unlocked. The unlocked
 * page then grows to fill the screen and becomes the next section.
 */
export function Film({ onStart }: { onStart: () => void }) {
  const { t } = useTranslation();
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const keep = (name: string) => (el: HTMLElement | null) => {
    refs.current[name] = el;
  };

  useEffect(() => {
    const section = root.current!;
    const canvas = canvasRef.current!;
    const el = refs.current as Record<string, HTMLElement>;
    const born = performance.now() / 1000;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, strength: 0, target: 0 };
    let at = -1;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.tx = e.clientX - window.innerWidth / 2;
      pointer.ty = e.clientY - window.innerHeight / 2;
      pointer.target = 1;
    };
    const onLeave = () => (pointer.target = 0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    const show = (node: HTMLElement, amount: number, rise = 40) => {
      node.style.opacity = amount.toFixed(3);
      node.style.transform = `translate3d(0,${((1 - amount) * rise).toFixed(1)}px,0)`;
      node.style.visibility = amount < 0.01 ? "hidden" : "visible";
    };

    const stop = runWhileVisible(section, (now, delta, quality) => {
      const { ctx, w, h } = fitCanvas(canvas, quality);
      const small = w < 700;
      const scrolled = -section.getBoundingClientRect().top / h;
      // Ease towards the scroll position, so wheel steps do not judder.
      at = at < 0 ? scrolled : at + (scrolled - at) * (1 - Math.exp(-delta * 11));
      const T = clamp(at, 0, LENGTH);
      const time = now - born;

      const follow = 1 - Math.exp(-delta * 7);
      pointer.x += (pointer.tx - pointer.x) * follow;
      pointer.y += (pointer.ty - pointer.y) * follow;
      pointer.strength += (pointer.target - pointer.strength) * follow;

      /* ── Story ───────────────────────────────────────────────────────── */
      const formed = ramp(T, 0.15, 1.05); // seal → pass
      const ring = window4(T, 0.95, 1.6, 2.15, 2.65); // other passes
      const picked = ramp(T, 1.75, 2.1);
      const paying = window4(T, 2.45, 2.75, 3.3, 3.5);
      const paid = ramp(T, 2.75, 3.25);
      const unlocked = ramp(T, 3.5, 4.0);
      const flipped = ramp(T, 4.0, 4.5);
      const flood = clamp((T - 4.75) / 0.6) ** 3;

      const passW = small ? 220 : 300;
      const passH = small ? 292 : 390;
      // Shrink on short screens, so the pass clears the bar and the caption.
      const fit = clamp(h / (small ? 800 : 860), 0.6, 1);
      const raised = h * (small ? 0.1 : 0.08);
      const lean = (1 - flipped) * pointer.strength;
      const pose: Pose = {
        x: 0,
        y: mix(0, -raised, formed) + flood * raised + Math.sin(time * 0.9) * 5 * (1 - flood),
        z: Math.sin(picked * Math.PI) * 130 + Math.sin(flipped * Math.PI) * 180,
        scale:
          mix(1, 1.07, picked - unlocked * picked) *
          mix(mix(1, fit, formed), Math.max(w / passW, h / passH) * 1.6, flood),
        rx: mix(small ? 20 : 38, 0, formed) - (pointer.y / h) * 16 * lean,
        ry:
          mix(Math.sin(time * 0.25) * (small ? 6 : 16), Math.sin(time * 0.6) * 7 * (1 - flood), formed) +
          (pointer.x / w) * 24 * lean +
          flipped * 180,
        rz: mix(-14, 0, formed),
      };

      /* ── Pass ────────────────────────────────────────────────────────── */
      const body = ramp(T, 0.62, 1.05);
      el.pass.style.transform = poseToCss({ ...pose, scale: pose.scale * mix(1.5, 1, body) });
      el.pass.style.opacity = body.toFixed(3);
      el.front.style.setProperty("--light", `${(50 + Math.sin(time * 0.6) * 45 + (pointer.x / w) * 80).toFixed(1)}%`);
      const turned = flipped > 0.5;
      el.front.style.visibility = turned ? "hidden" : "visible";
      el.back.style.visibility = turned ? "visible" : "hidden";
      el.back.style.setProperty("--ink", (1 - ramp(T, 4.72, 4.95)).toFixed(3));

      /* ── Ring of other passes ────────────────────────────────────────── */
      const R = small ? 300 : Math.min(620, w * 0.44);
      RING.forEach((_, i) => {
        const node = el[`ring${i}`];
        const angle = (i / RING.length) * Math.PI * 2 + T * 1.5 + time * 0.06;
        const away = 1 + (1 - ring) * 1.3;
        const depth = Math.cos(angle);
        node.style.visibility = ring < 0.01 ? "hidden" : "visible";
        node.style.opacity = ring.toFixed(3);
        node.style.zIndex = String(10 + Math.round(depth * 9));
        node.style.setProperty(
          "--shade",
          clamp(mix(0.66, 0.05, (depth + 1) / 2) + picked * 0.4, 0, 0.85).toFixed(3),
        );
        node.style.transform = poseToCss({
          x: Math.sin(angle) * R * away,
          y: -raised + Math.sin(angle * 2 + i) * 26 * fit,
          z: -R * 0.95 + depth * R * 0.72,
          scale: (small ? 0.72 : 0.8) * fit,
          rx: 0,
          ry: Math.sin(angle) * 34,
          rz: Math.sin(angle + i) * 5,
        });
      });

      /* ── Words and wallets ───────────────────────────────────────────── */
      show(el.hero, 1 - ramp(T, 0.06, 0.42), -90);
      show(el.choose, window4(T, 1.15, 1.4, 2.2, 2.4));
      show(el.pay, window4(T, 2.45, 2.65, 3.3, 3.48));
      show(el.open, window4(T, 3.55, 3.75, 4.6, 4.75));
      show(el.buyer, paying, 0);
      show(el.seller, paying, 0);
      const amount = (paid * 0.5).toFixed(2);
      el.sent.textContent = `−${amount}`;
      el.received.textContent = `+${amount}`;
      el.seller.dataset.done = String(paid > 0.99);

      /* ── Canvas ──────────────────────────────────────────────────────── */
      if (!ctx) return;
      const from = small ? { x: 0, y: -h * 0.385 } : { x: -Math.min(430, w * 0.34), y: -raised };
      const to = small ? { x: 0, y: h * 0.175 } : { x: Math.min(430, w * 0.34), y: -raised };
      drawCoins(ctx, from, to, {
        time,
        alpha: paying,
        count: small ? 22 : 44,
        hide: small ? 176 : 172,
        centre: { x: pose.x, y: pose.y },
      });

      const farR = small ? h * 0.6 : Math.max(w * 0.56, 560);
      const nearR = passW * 0.4;
      const facing = 1 - ramp(flipped, 0.42, 0.52);
      const bands: Band[] = BANDS.map((band, i) => {
        const whiten = ramp(T, 0.5, 1.0);
        return {
          radius: mix(band.far * farR, band.near * nearR, formed),
          // Unlocking relaxes every wave into a plain circle.
          depth: mix(band.depth * farR, 0.11 * nearR, formed) * (1 - unlocked),
          petals: band.petals,
          lift: mix(band.lift * (small ? 0.2 : 1), 2, formed) * (1 + pointer.strength * 0.3),
          turn:
            (1 - unlocked) * (Math.sin(time * 0.13 + i * 2) * 0.7 + T * (i % 2 ? -0.7 : 0.7)) +
            Math.sin(unlocked * Math.PI) * (i % 2 ? -2.4 : 2.4),
          color: [
            mix(band.color[0], 255, whiten),
            mix(band.color[1], 255, whiten),
            mix(band.color[2], 255, whiten),
          ],
        };
      });
      drawSeal(ctx, {
        bands,
        pose,
        lines: small || quality < 0.8 ? 6 : 8,
        steps: small || quality < 0.8 ? 260 : 380,
        drawn: clamp(time / 2.6) ** 0.8,
        flow: time * 0.55 * (1 - formed * 0.6),
        alpha: mix(0.85, 0.75, formed) * facing,
        lineWidth: mix(1.15, 0.75, formed),
        pointer:
          pointer.strength > 0.01 && formed < 0.95
            ? { x: pointer.x, y: pointer.y, strength: 58 * pointer.strength * (1 - formed) }
            : null,
      });
    });

    return () => {
      stop();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section ref={root} className="lp-film" aria-label={t("landing.film_label")}>
      <div className="lp-film__stage" style={{ perspective: PERSPECTIVE }}>
        {RING.map(({ key, color }, i) => (
          <div key={key} ref={keep(`ring${i}`)} className="lp-card" aria-hidden="true">
            <div className="rp-pass" style={passStyle(color)}>
              <Seal id={`landing-${key}`} className="rp-pass__seal" />
              <div className="rp-pass__body">
                <span className="rp-pass__heading">{t(`landing.kind_${key}`)}</span>
              </div>
            </div>
          </div>
        ))}

        <div ref={keep("pass")} className="lp-card lp-card--main" aria-hidden="true">
          <div ref={keep("front")} className="lp-face rp-pass" style={passStyle("#0058d0")}>
            <div className="rp-pass__top">
              <span>{t("catalog.file")}</span>
              <span className="rp-pass__price">0.50 USDC</span>
            </div>
            <span className="lp-face__title">{t("landing.example")}</span>
          </div>
          <div ref={keep("back")} className="lp-face lp-face--back">
            <Icon name="check" size={46} />
            <strong>{t("landing.unlocked")}</strong>
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        <canvas ref={canvasRef} className="lp-film__canvas" aria-hidden="true" />

        <div ref={keep("buyer")} className="lp-wallet lp-wallet--from">
          <span>{t("landing.your_wallet")}</span>
          <strong>
            <span ref={keep("sent")}>−0.50</span> USDC
          </strong>
        </div>
        <div ref={keep("seller")} className="lp-wallet lp-wallet--to">
          <span>{t("landing.creator_wallet")}</span>
          <strong>
            <span ref={keep("received")}>+0.50</span> USDC
          </strong>
        </div>

        <div ref={keep("hero")} className="lp-hero">
          <ChristmasOrnaments />
          <h1>{t("hero.title")}</h1>
          <p>{t("hero.body")}</p>
          <button type="button" className="rp-btn lp-btn-white rp-btn--lg" onClick={onStart}>
            {t("landing.get_started")}
          </button>
        </div>

        {(["choose", "pay", "open"] as const).map((step) => (
          <div key={step} ref={keep(step)} className="lp-caption">
            <h2>{t(`landing.${step}_title`)}</h2>
            <p>{t(`landing.${step}_body`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
