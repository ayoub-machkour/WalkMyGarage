import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import type { FloorFinish } from '../../model/finishes';

interface Spec {
  /** Real-world size covered by one texture image, in metres. */
  size: number;
  draw: (ctx: CanvasRenderingContext2D, px: number, rand: () => number) => void;
}

/** Deterministic PRNG so textures look the same on every load. */
function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number) => `hsl(${h} ${s}% ${l}%)`;

function speckle(ctx: CanvasRenderingContext2D, px: number, rand: () => number, count: number, colors: string[], size: number) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)]!;
    const r = size * (0.4 + rand());
    ctx.fillRect(rand() * px, rand() * px, r, r);
  }
}

function tiles(ctx: CanvasRenderingContext2D, px: number, rand: () => number, n: number, base: () => string, grout: string, gap: number) {
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, px, px);
  const s = px / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      ctx.fillStyle = base();
      ctx.fillRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap);
      void rand;
    }
  }
}

/** Wood planks 20 cm wide, staggered, with grain; `tone` is [hue, saturation, lightness]. */
function planks(ctx: CanvasRenderingContext2D, px: number, rand: () => number, [hue, sat, light]: [number, number, number]) {
  const rows = 12;
  const h = px / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rand() * px * 0.5;
    while (x < px) {
      const len = px * (0.35 + rand() * 0.4);
      ctx.fillStyle = hsl(hue + rand() * 6, sat + rand() * 10, light + rand() * 9);
      ctx.fillRect(x, r * h, len, h);
      for (let g = 0; g < 7; g++) {
        ctx.strokeStyle = `rgba(60, 35, 20, ${0.05 + rand() * 0.1})`;
        ctx.lineWidth = 1 + rand() * 1.5;
        const y = r * h + rand() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + len * 0.3, y + (rand() - 0.5) * 6, x + len * 0.7, y + (rand() - 0.5) * 6, x + len, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(50, 30, 20, 0.35)';
      ctx.fillRect(x, r * h, 1.5, h);
      x += len;
    }
    ctx.fillStyle = 'rgba(50, 30, 20, 0.3)';
    ctx.fillRect(0, r * h, px, 1.5);
  }
}

/** Marble veins across the whole image. */
function veins(ctx: CanvasRenderingContext2D, px: number, rand: () => number, count: number) {
  for (let v = 0; v < count; v++) {
    ctx.strokeStyle = `rgba(${120 + rand() * 40}, ${120 + rand() * 30}, ${125 + rand() * 30}, ${0.15 + rand() * 0.25})`;
    ctx.lineWidth = 0.6 + rand() * 2.2;
    let x = rand() * px;
    let y = 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < px) {
      x += (rand() - 0.5) * 60;
      y += 20 + rand() * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** Everything drawn with UVs in metres: floors, walls and large surfaces. */
export type TextureKind = FloorFinish | 'plaster' | 'brick';

const SPECS: Record<TextureKind, Spec> = {
  oak: {
    size: 2.4,
    draw: (ctx, px, rand) => planks(ctx, px, rand, [30, 38, 58]),
  },
  walnut: {
    size: 2.4,
    draw: (ctx, px, rand) => planks(ctx, px, rand, [24, 34, 30]),
  },
  marble: {
    size: 1.6,
    draw(ctx, px, rand) {
      tiles(ctx, px, rand, 2, () => hsl(40, 12 + rand() * 4, 92 + rand() * 3), '#d9d4cc', 2);
      veins(ctx, px, rand, 12);
    },
  },
  checker: {
    size: 0.8,
    draw(ctx, px) {
      const n = 4;
      const s = px / n;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          ctx.fillStyle = (i + j) % 2 ? '#24272a' : '#efebe4';
          ctx.fillRect(i * s, j * s, s, s);
        }
      }
    },
  },
  epoxy: {
    size: 3.0,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#9da3a6';
      ctx.fillRect(0, 0, px, px);
      speckle(ctx, px, rand, 700, ['rgba(255,255,255,0.08)', 'rgba(40,45,50,0.08)'], 2);
    },
  },
  brick: {
    size: 1.2,
    draw(ctx, px, rand) {
      // 24 x 7 cm bricks in running bond, 1 cm joints.
      ctx.fillStyle = '#d7cbbd';
      ctx.fillRect(0, 0, px, px);
      const rows = 15;
      const h = px / rows;
      const w = h * (24 / 8);
      const gap = Math.max(2, h * 0.14);
      for (let r = 0; r < rows; r++) {
        for (let x = r % 2 ? -w / 2 : 0; x < px; x += w) {
          ctx.fillStyle = hsl(12 + rand() * 10, 45 + rand() * 15, 40 + rand() * 12);
          ctx.fillRect(x + gap / 2, r * h + gap / 2, w - gap, h - gap);
        }
      }
      speckle(ctx, px, rand, 1200, ['rgba(40,20,10,0.15)', 'rgba(255,230,210,0.12)'], 2);
    },
  },
  stone: {
    size: 1.2,
    draw(ctx, px, rand) {
      tiles(ctx, px, rand, 2, () => hsl(34 + rand() * 6, 24 + rand() * 6, 74 + rand() * 6), '#b9ab98', 4);
      speckle(ctx, px, rand, 900, ['rgba(150,130,105,0.18)', 'rgba(255,255,255,0.25)'], 2);
    },
  },
  terrazzo: {
    size: 1.0,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#eee7dc';
      ctx.fillRect(0, 0, px, px);
      speckle(ctx, px, rand, 1400, ['#c9b9a4', '#a7978a', '#d9a88a', '#8f9a86', '#ffffff'], 5);
    },
  },
  concrete: {
    size: 3.0,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#c9c6c0';
      ctx.fillRect(0, 0, px, px);
      for (let i = 0; i < 60; i++) {
        const g = ctx.createRadialGradient(rand() * px, rand() * px, 0, rand() * px, rand() * px, px * (0.1 + rand() * 0.25));
        g.addColorStop(0, `rgba(${rand() > 0.5 ? '255,255,255' : '120,115,108'}, 0.08)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, px, px);
      }
      speckle(ctx, px, rand, 1500, ['rgba(90,85,80,0.12)', 'rgba(255,255,255,0.15)'], 1.5);
    },
  },
  zellige: {
    size: 0.6,
    draw(ctx, px, rand) {
      const palette = [
        [165, 35, 42],
        [170, 40, 48],
        [150, 30, 38],
        [40, 45, 70],
        [38, 30, 86],
      ];
      tiles(
        ctx,
        px,
        rand,
        6,
        () => {
          const [h, s, l] = palette[Math.floor(rand() * palette.length)]!;
          return hsl(h! + rand() * 6, s! + rand() * 8, l! + rand() * 8);
        },
        '#efe9df',
        3,
      );
    },
  },
  terracotta: {
    size: 1.2,
    draw(ctx, px, rand) {
      tiles(ctx, px, rand, 4, () => hsl(16 + rand() * 6, 48 + rand() * 10, 52 + rand() * 8), '#d8c7b4', 5);
      speckle(ctx, px, rand, 600, ['rgba(120,60,30,0.15)'], 2);
    },
  },
  plaster: {
    size: 2.0,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px, px);
      speckle(ctx, px, rand, 2500, ['rgba(0,0,0,0.025)', 'rgba(0,0,0,0.04)'], 3);
    },
  },
};

/** Furniture surfaces: drawn once per face (box UVs run 0..1 on each face). */
export type SurfaceKind = 'marble' | 'walnut' | 'fabric';

const SURFACES: Record<SurfaceKind, Spec> = {
  marble: {
    size: 1,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#f3f1ec';
      ctx.fillRect(0, 0, px, px);
      speckle(ctx, px, rand, 900, ['rgba(160,155,150,0.08)', 'rgba(255,255,255,0.4)'], 3);
      veins(ctx, px, rand, 9);
    },
  },
  walnut: {
    size: 1,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#6e4a32';
      ctx.fillRect(0, 0, px, px);
      for (let g = 0; g < 140; g++) {
        ctx.strokeStyle = `rgba(${rand() > 0.5 ? '40,24,14' : '150,105,70'}, ${0.08 + rand() * 0.14})`;
        ctx.lineWidth = 1 + rand() * 3;
        const y = rand() * px;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(px * 0.3, y + (rand() - 0.5) * 30, px * 0.7, y + (rand() - 0.5) * 30, px, y);
        ctx.stroke();
      }
    },
  },
  fabric: {
    size: 1,
    draw(ctx, px, rand) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px, px);
      for (let i = 0; i < px; i += 4) {
        ctx.fillStyle = `rgba(0,0,0,${0.03 + rand() * 0.03})`;
        ctx.fillRect(i, 0, 2, px);
        ctx.fillRect(0, i, px, 2);
      }
    },
  },
};

const cache = new Map<string, Texture>();

function buildTexture(key: string, spec: Spec): Texture | null {
  const cached = cache.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;
  const px = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  spec.draw(ctx, px, mulberry(key.length * 7919));
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / spec.size, 1 / spec.size);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  cache.set(key, texture);
  return texture;
}

/**
 * Procedural texture (no downloads). Geometry carries UVs in metres, so the
 * texture repeats once per `size` metres. Returns null where canvas 2D is unavailable.
 */
export function finishTexture(kind: TextureKind): Texture | null {
  return buildTexture(kind, SPECS[kind]);
}

/** Procedural furniture surface (marble, walnut, woven fabric); null without canvas 2D. */
export function surfaceTexture(kind: SurfaceKind): Texture | null {
  return buildTexture(`surface-${kind}`, SURFACES[kind]);
}

export const FINISH_ROUGHNESS: Record<FloorFinish, number> = {
  oak: 0.55,
  stone: 0.6,
  terrazzo: 0.35,
  concrete: 0.45,
  zellige: 0.2,
  terracotta: 0.75,
  walnut: 0.5,
  marble: 0.15,
  checker: 0.3,
  epoxy: 0.25,
};
