import { useEffect, useRef } from "react";
import { clamp, drawSeal, fitCanvas, prefersStill, runWhileVisible, type Band } from "./engine.js";

/** Plain circles tangle back into the seal as the last section scrolls in. */
export function SealFinale() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const still = prefersStill();
    return runWhileVisible(canvas, (now, _delta, quality) => {
      const { ctx, w, h } = fitCanvas(canvas, quality);
      if (!ctx) return;
      const box = canvas.getBoundingClientRect();
      const time = still ? 0 : now;
      const woven = still ? 1 : clamp((window.innerHeight - box.top) / box.height) ** 1.6;
      const size = Math.max(w * 0.5, h * 0.62);
      const bands: Band[] = (
        [
          [0.98, 34, [10, 132, 255]],
          [0.83, 21, [94, 92, 230]],
          [0.68, 13, [255, 55, 95]],
        ] as const
      ).map(([radius, petals, color], i) => ({
        radius: radius * size,
        petals,
        color,
        depth: size * 0.07 * woven,
        lift: i * 60,
        turn: time * 0.04 * (i % 2 ? -1 : 1),
      }));
      drawSeal(ctx, {
        bands,
        pose: {
          x: 0,
          y: 0,
          z: 0,
          scale: 1,
          rx: 48 - woven * 30,
          ry: Math.sin(time * 0.3) * 12,
          rz: 10,
        },
        lines: w < 700 || quality < 0.8 ? 5 : 8,
        steps: w < 700 || quality < 0.8 ? 240 : 360,
        drawn: 1,
        flow: time * 0.5,
        alpha: 0.35 + woven * 0.45,
        lineWidth: 1.1,
        pointer: null,
      });
    });
  }, []);

  return <canvas ref={ref} className="lp-final__canvas" aria-hidden="true" />;
}
