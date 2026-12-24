/* Generates FoodBridge PWA icons + iOS splash screens into public/icons/.
   Pure Node (zlib PNG encoder, supersampled rasterizer) so production builds
   on Vercel create the binary assets without committing them to git.
   Runs automatically via the `prebuild` npm script. */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(OUT, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const lerp = (a, b, t) => a + (b - a) * t;
// White + green (deep forest / emerald / mint), owner direction 2026-12-25
const TOP = [18, 134, 90]; // emerald #12865A
const BOTTOM = [7, 92, 66]; // deep forest #075C42
const MINT = [232, 247, 239]; // mint #E8F7EF (bridge arc)
const WHITE = [255, 255, 255]; // white (deck)
const LEAF = [32, 166, 106]; // fresh #20A66A

/* Colour at normalized point (x,y in 0..1 square) for the brand mark.
   maskable: extra padding so the mark sits in the safe zone.
   rounded: transparent corners. Returns [r,g,b,a] 0..255. */
function markPixel(x, y, { maskable = false, rounded = true } = {}) {
  if (rounded && !maskable) {
    const r = 0.22;
    const cx = Math.min(Math.max(x, r), 1 - r);
    const cy = Math.min(Math.max(y, r), 1 - r);
    if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) return [0, 0, 0, 0];
  }
  let [r, g, b] = [lerp(TOP[0], BOTTOM[0], y), lerp(TOP[1], BOTTOM[1], y), lerp(TOP[2], BOTTOM[2], y)];

  // Dot pattern
  const step = 170 / 2048;
  const dx = ((x % step) + step) % step;
  const dy = ((y % step) + step) % step;
  const dotDist = Math.hypot(Math.min(dx, step - dx), Math.min(dy, step - dy));
  if (dotDist < 7 / 2048) {
    r = lerp(r, 255, 0.1); g = lerp(g, 255, 0.1); b = lerp(b, 255, 0.1);
  }

  const pad = maskable ? 0.3 : 0.16;
  const w = 1 - pad * 2;
  const lx = (x - pad) / w; // mark-space coords, mark spans 0..1
  const ly = (y - pad) / w;

  const paint = (color) => { [r, g, b] = color; };

  // Bridge arc (ellipse ring, upper half)
  const arcCx = 0.5;
  const arcCy = 0.565;
  const arcRx = 0.5;
  const arcRy = 0.385;
  const arcHalf = 0.0375;
  const e = Math.hypot((lx - arcCx) / arcRx, (ly - arcCy) / arcRy);
  if (ly <= arcCy + 0.01 && Math.abs(e - 1) * Math.min(arcRx, arcRy) < arcHalf) paint(MINT);

  // Hangers
  for (const fx of [0.22, 0.5, 0.78]) {
    const t = (fx - arcCx) / arcRx;
    const topY = arcCy - arcRy * Math.sqrt(Math.max(0, 1 - t * t));
    if (Math.abs(lx - fx) < 0.0275 && ly >= topY && ly <= arcCy) paint(MINT);
  }

  // Deck line with round caps
  const deckY = 0.565;
  if (Math.abs(ly - deckY) < 0.0375 && lx >= -0.04 && lx <= 1.04) paint(WHITE);
  if (Math.hypot(lx + 0.04, ly - deckY) < 0.0375 || Math.hypot(lx - 1.04, ly - deckY) < 0.0375) paint(WHITE);

  // Leaf: pointed oval rotated -32 degrees above the arc
  const leafCx = 0.72;
  const leafCy = 0.1;
  const rot = (-32 * Math.PI) / 180;
  const px = lx - leafCx;
  const py = ly - leafCy;
  const ux = px * Math.cos(-rot) - py * Math.sin(-rot);
  const uy = px * Math.sin(-rot) + py * Math.cos(-rot);
  const L = 0.3;
  const W = 0.13;
  if (Math.abs(ux) <= L / 2) {
    const t = ux / L + 0.5;
    if (Math.abs(uy) <= W * Math.sin(Math.PI * t)) {
      paint(LEAF);
      if (Math.abs(uy) < 0.01) paint([7, 92, 66]); // deep forest vein
    }
  }

  return [Math.round(r), Math.round(g), Math.round(b), 255];
}

function render(width, height, pixelFn, supersample = 3) {
  const rgba = Buffer.alloc(width * height * 4);
  const ss = supersample;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let r = 0; let g = 0; let b = 0; let a = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const [pr, pg, pb, pa] = pixelFn((x + (sx + 0.5) / ss) / width, (y + (sy + 0.5) / ss) / height);
          r += pr * pa; g += pg * pa; b += pb * pa; a += pa;
        }
      }
      const i = (y * width + x) * 4;
      const n = ss * ss;
      rgba[i] = a ? Math.round(r / a) : 0;
      rgba[i + 1] = a ? Math.round(g / a) : 0;
      rgba[i + 2] = a ? Math.round(b / a) : 0;
      rgba[i + 3] = Math.round(a / n);
    }
  }
  return encodePng(width, height, rgba);
}

const icons = [
  ['icon-192.png', 192, {}],
  ['icon-512.png', 512, {}],
  ['icon-maskable-192.png', 192, { maskable: true, rounded: false }],
  ['icon-maskable-512.png', 512, { maskable: true, rounded: false }],
  ['apple-touch-icon.png', 180, { rounded: false }],
  ['favicon-32.png', 32, {}],
  ['favicon-16.png', 16, {}],
  ['icon-1024.png', 1024, { rounded: false }],
];

for (const [name, size, opts] of icons) {
  writeFileSync(join(OUT, name), render(size, size, (x, y) => markPixel(x, y, opts), size >= 512 ? 2 : 4));
  console.log('icon', name);
}

const splashes = [
  [1290, 2796], [1179, 2556], [1170, 2532], [1125, 2436], [828, 1792],
  [750, 1334], [2048, 2732], [1668, 2388], [1536, 2048],
];

for (const [w, h] of splashes) {
  const iconSize = Math.min(w, h) * 0.42;
  const png = render(w, h, (x, y) => {
    const px = x * w;
    const py = y * h;
    const ix = (px - (w - iconSize) / 2) / iconSize;
    const iy = (py - (h - iconSize) / 2) / iconSize;
    if (ix >= 0 && ix <= 1 && iy >= 0 && iy <= 1) {
      return markPixel(ix, iy, { maskable: true, rounded: false });
    }
    const t = y;
    return [
      Math.round(lerp(TOP[0], BOTTOM[0], t)),
      Math.round(lerp(TOP[1], BOTTOM[1], t)),
      Math.round(lerp(TOP[2], BOTTOM[2], t)),
      255,
    ];
  }, 1);
  writeFileSync(join(OUT, `splash-${w}x${h}.png`), png);
  console.log('splash', `${w}x${h}`);
}
