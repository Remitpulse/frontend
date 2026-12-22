/**
 * Drawing and maths for the landing page film.
 *
 * The seal is drawn on a canvas, but it uses the same perspective and rotation
 * order as CSS 3D transforms, so it stays locked to the DOM pass beneath it.
 */

export const PERSPECTIVE = 1400;

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0 before `from`, 1 after `to`, smooth in between. */
export function ramp(t: number, from: number, to: number): number {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
}

/** Rises over [a,b] and falls over [c,d]. */
export const window4 = (t: number, a: number, b: number, c: number, d: number) =>
  ramp(t, a, b) * (1 - ramp(t, c, d));

export interface Pose {
  x: number;
  y: number;
  z: number;
  scale: number;
  /** Degrees, applied like CSS `rotateX() rotateY() rotateZ()`. */
  rx: number;
  ry: number;
  rz: number;
}

export function poseToCss(p: Pose): string {
  return (
    `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,${p.z.toFixed(1)}px) ` +
    `rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) ` +
    `scale(${p.scale.toFixed(4)})`
  );
}

type Rgb = readonly [number, number, number];
export interface Band {
  /** Distance from the centre, in pixels. */
  radius: number;
  depth: number;
  petals: number;
  /** Height above the pass, in pixels. */
  lift: number;
  /** Radians. */
  turn: number;
  color: Rgb;
}

export interface SealOptions {
  bands: Band[];
  pose: Pose;
  lines: number;
  steps: number;
  /** 0 to 1: how much of the engraving has been cut. */
  drawn: number;
  /** Radians: moving this makes the lines flow. */
  flow: number;
  alpha: number;
  lineWidth: number;
  /** Pointer position in stage pixels from the centre, or null. */
  pointer: { x: number; y: number; strength: number } | null;
}

/** The context must already be translated to the centre of the stage. */
export function drawSeal(ctx: CanvasRenderingContext2D, o: SealOptions) {
  if (o.alpha <= 0.01) return;
  const rad = Math.PI / 180;
  const { pose } = o;
  const cx = Math.cos(pose.rx * rad);
  const sx = Math.sin(pose.rx * rad);
  const cy = Math.cos(pose.ry * rad);
  const sy = Math.sin(pose.ry * rad);
  const cz = Math.cos(pose.rz * rad);
  const sz = Math.sin(pose.rz * rad);
  const total = o.bands.length * o.lines;

  ctx.lineWidth = o.lineWidth;
  ctx.lineJoin = "round";

  o.bands.forEach((band, b) => {
    const [r, g, bl] = band.color;
    for (let line = 0; line < o.lines; line++) {
      // Lines are cut one after another, overlapping.
      const order = (b * o.lines + line) / total;
      const cut = clamp((o.drawn * 1.6 - order * 0.6) / 1);
      if (cut <= 0) continue;
      const count = Math.max(2, Math.round(o.steps * cut));
      const phase = (line / o.lines) * Math.PI * 2 + o.flow * (b % 2 ? -1 : 1);

      ctx.beginPath();
      let tipX = 0;
      let tipY = 0;
      for (let i = 0; i <= count; i++) {
        const a = (i / o.steps) * Math.PI * 2;
        const rr = (band.radius + band.depth * Math.sin(band.petals * a + phase)) * pose.scale;
        const u = Math.cos(a + band.turn) * rr;
        const v = Math.sin(a + band.turn) * rr;
        // rotateZ, then rotateY, then rotateX, then translate
        const x1 = u * cz - v * sz;
        const y1 = u * sz + v * cz;
        const z1 = band.lift * pose.scale;
        const x2 = x1 * cy + z1 * sy;
        const z2 = -x1 * sy + z1 * cy;
        const y3 = y1 * cx - z2 * sx;
        const z3 = y1 * sx + z2 * cx + pose.z;
        const f = PERSPECTIVE / Math.max(80, PERSPECTIVE - z3);
        let px = (x2 + pose.x) * f;
        let py = (y3 + pose.y) * f;
        if (o.pointer) {
          // The lines part around the pointer.
          const dx = px - o.pointer.x;
          const dy = py - o.pointer.y;
          const d2 = dx * dx + dy * dy;
          const push = o.pointer.strength * Math.exp(-d2 / 22000);
          if (push > 0.3) {
            const d = Math.sqrt(d2) || 1;
            px += (dx / d) * push;
            py += (dy / d) * push;
          }
        }
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        tipX = px;
        tipY = py;
      }
      const shade = 0.4 + 0.6 * (line / Math.max(1, o.lines - 1));
      ctx.strokeStyle = `rgba(${r | 0},${g | 0},${bl | 0},${(o.alpha * shade).toFixed(3)})`;
      ctx.stroke();

      if (cut < 1) {
        // The cutting point glows while it works.
        ctx.fillStyle = `rgba(255,255,255,${o.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

/** Coins travelling a → b, hidden while they are behind the pass. */
export function drawCoins(
  ctx: CanvasRenderingContext2D,
  a: { x: number; y: number },
  b: { x: number; y: number },
  o: { time: number; alpha: number; count: number; hide: number; centre: { x: number; y: number } },
) {
  if (o.alpha <= 0.01) return;
  const nx = b.y - a.y;
  const ny = a.x - b.x;
  const len = Math.hypot(nx, ny) || 1;
  for (let i = 0; i < o.count; i++) {
    const t = (i / o.count + o.time * 0.32) % 1;
    const wave = Math.sin(t * Math.PI * 2 + i * 1.7) * 16 * Math.sin(t * Math.PI);
    const x = mix(a.x, b.x, t) + (nx / len) * wave;
    const y = mix(a.y, b.y, t) + (ny / len) * wave;
    const clear = clamp((Math.hypot(x - o.centre.x, y - o.centre.y) - o.hide) / 40);
    const ends = clamp(t * 9) * clamp((1 - t) * 9);
    const alpha = o.alpha * clear * ends;
    if (alpha <= 0.02) continue;
    const size = 3.2 + (i % 3) * 1.3;
    ctx.fillStyle = `rgba(100,178,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Sizes a canvas for the screen, capped so phones are not overloaded. */
export function fitCanvas(canvas: HTMLCanvasElement, quality: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, (w / 2) * dpr, (h / 2) * dpr);
  ctx?.clearRect(-w / 2, -h / 2, w, h);
  return { ctx, w, h };
}

export const prefersStill = () =>
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * Runs `frame` on every animation frame while the element is near the screen.
 * Reports a quality factor that drops if the device cannot keep up.
 */
export function runWhileVisible(
  el: Element,
  frame: (time: number, delta: number, quality: number) => void,
): () => void {
  let raf = 0;
  let last = 0;
  let quality = 1;
  let slow = 0;
  const loop = (now: number) => {
    const delta = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    slow = delta > 0.026 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && quality > 0.5) {
      quality -= 0.25;
      slow = 0;
    }
    frame(now / 1000, delta, quality);
    raf = requestAnimationFrame(loop);
  };
  const watcher = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    last = 0;
    if (entry.isIntersecting) raf = requestAnimationFrame(loop);
  });
  watcher.observe(el);
  return () => {
    watcher.disconnect();
    cancelAnimationFrame(raf);
  };
}
