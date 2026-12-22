/**
 * Every resource gets its own engraved seal: a guilloché rosette, the interlaced
 * line work used on banknotes and share certificates. The pattern and colour are
 * derived from the resource ID, so the same resource always looks the same.
 */

const COLORS = ["#0058d0", "#4a40c4", "#0a6a78", "#1a7437", "#b04508", "#b8174f"] as const;

/** FNV-1a, enough to spread short IDs. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small seeded generator (mulberry32). */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sealColor(id: string): string {
  return COLORS[hash(id) % COLORS.length];
}

const cache = new Map<string, string>();

/** SVG path data for a 200 by 200 view box, centred on 100,100. */
export function sealPath(id: string): string {
  const cached = cache.get(id);
  if (cached) return cached;

  const rnd = random(hash(id));
  const steps = 160;
  const bands = [
    { radius: 78, depth: 10 + rnd() * 8, petals: 9 + Math.floor(rnd() * 9), lines: 5 },
    { radius: 50, depth: 12 + rnd() * 8, petals: 5 + Math.floor(rnd() * 6), lines: 5 },
    { radius: 22, depth: 8 + rnd() * 8, petals: 3 + Math.floor(rnd() * 5), lines: 4 },
  ];

  let path = "";
  for (const { radius, depth, petals, lines } of bands) {
    for (let line = 0; line < lines; line++) {
      const phase = (line / lines) * Math.PI * 2;
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        const r = radius + depth * Math.sin(petals * angle + phase);
        const x = (100 + r * Math.cos(angle)).toFixed(1);
        const y = (100 + r * Math.sin(angle)).toFixed(1);
        path += `${i === 0 ? "M" : "L"}${x} ${y}`;
      }
      path += "Z";
    }
  }
  cache.set(id, path);
  return path;
}
