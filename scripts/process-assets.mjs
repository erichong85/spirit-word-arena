import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {
  buildArenaSvg,
  buildHeroSvg,
  buildWordIconSvg,
} from './stylized-svg-renderer.mjs';

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'raw-assets');
const OUT_DIR = path.join(ROOT, 'public', 'assets');

const HERO_IDS = [
  { id: 'leo', chroma: 'green' },
  { id: 'ember', chroma: 'green' },
  { id: 'blaze', chroma: 'green' },
  { id: 'capri', chroma: 'green' },
  { id: 'yuki', chroma: 'green' },
  { id: 'pingo', chroma: 'green' },
  { id: 'koda', chroma: 'green' },
  { id: 'hawkmoth', chroma: 'green' },
  { id: 'shiba', chroma: 'green' },
  { id: 'nyx', chroma: 'green' },
  { id: 'bolt', chroma: 'green' },
  { id: 'hound', chroma: 'green' },
  { id: 'rocket', chroma: 'green' },
  { id: 'aegis', chroma: 'green' },
  { id: 'chip', chroma: 'green' },
  { id: 'ziyu', chroma: 'green' },
  { id: 'bamboo', chroma: 'magenta' },
  { id: 'flora', chroma: 'magenta' },
  { id: 'zephyr', chroma: 'magenta' },
  { id: 'caicai', chroma: 'green' },
];

const WORD_SHEETS = {
  animals: [
    'cat', 'dog', 'tiger', 'elephant',
    'panda', 'rabbit', 'bird', 'fish',
    'monkey', 'lion', 'duck', 'frog',
    'bear', 'pig', 'cow', 'horse',
  ],
  'colors-numbers': [
    'red', 'blue', 'yellow', 'green',
    'purple', 'orange', 'pink', 'black',
    'white', 'one', 'two', 'three',
    'four', 'five', 'ten', 'hundred',
  ],
  food: [
    'apple', 'banana', 'grape', 'watermelon',
    'strawberry', 'peach', 'bread', 'cake',
    'milk', 'egg', 'rice', 'noodle',
    'pizza', 'hamburger', 'ice-cream', 'juice',
  ],
  school: [
    'book', 'pen', 'pencil', 'ruler',
    'eraser', 'bag', 'desk', 'chair',
    'blackboard', 'clock', 'computer', 'scissors',
    'globe', 'crayon', 'notebook', 'trophy',
  ],
  'body-family': [
    'eye', 'ear', 'nose', 'mouth',
    'hand', 'foot', 'tooth', 'heart',
    'father', 'mother', 'boy', 'girl',
    'grandpa', 'grandma', 'baby', 'king',
  ],
  nature: [
    'sun', 'moon', 'star', 'cloud',
    'rain', 'snow', 'wind', 'tree',
    'flower', 'leaf', 'mountain', 'river',
    'wave', 'fire', 'rainbow', 'earth',
  ],
};

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

async function findRawFile(dir, baseName) {
  for (const ext of ['.avif', '.png', '.jpg', '.jpeg', '.webp']) {
    const p = path.join(dir, `${baseName}${ext}`);
    try {
      await fs.access(p);
      return p;
    } catch {
      // continue
    }
  }
  return null;
}

/**
 * Dual-threshold BFS chroma-key matting with anti-aliased edge feathering
 * and green/magenta color-spill suppression for 3D CGI renders.
 */
function chromaKeyBuffer(data, width, height, mode) {
  const out = Buffer.from(data);
  const visited = new Uint8Array(width * height);

  // Sample 8 perimeter points for robust corner background estimation
  const samples = [
    [2, 2],
    [width - 3, 2],
    [2, height - 3],
    [width - 3, height - 3],
    [Math.floor(width / 2), 2],
    [Math.floor(width / 2), height - 3],
    [2, Math.floor(height / 2)],
    [width - 3, Math.floor(height / 2)],
  ];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const [sx, sy] of samples) {
    const o = (sy * width + sx) * 4;
    bgR += out[o];
    bgG += out[o + 1];
    bgB += out[o + 2];
  }
  bgR /= samples.length;
  bgG /= samples.length;
  bgB /= samples.length;

  // Auto-detect black/white/green/magenta if caller asks for 'auto'
  let resolvedMode = mode;
  if (mode === 'auto') {
    if (bgG > 140 && bgG - Math.max(bgR, bgB) > 35) resolvedMode = 'green';
    else if (bgR > 140 && bgB > 140 && Math.min(bgR, bgB) - bgG > 35) resolvedMode = 'magenta';
    else if (bgR < 26 && bgG < 26 && bgB < 26) resolvedMode = 'black';
    else if (bgR > 235 && bgG > 235 && bgB > 235) resolvedMode = 'white';
  }

  const isBgLike = (r, g, b) => {
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (resolvedMode === 'black') {
      return dist < 38 || (r < 22 && g < 22 && b < 22);
    }
    if (resolvedMode === 'white') {
      return dist < 32 && Math.min(r, g, b) > 224;
    }
    if (dist < 82) return true;
    if (resolvedMode === 'green') {
      return g > 125 && g - Math.max(r, b) > 34;
    }
    if (resolvedMode === 'magenta') {
      return r > 125 && b > 125 && Math.min(r, b) - g > 34;
    }
    return false;
  };

  // BFS flood fill from image borders
  const queue = new Int32Array(width * height);
  let head = 0, tail = 0;
  const enqueue = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    const o = idx * 4;
    if (isBgLike(out[o], out[o + 1], out[o + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < width; x++) { enqueue(x, 0); enqueue(x, height - 1); }
  for (let y = 0; y < height; y++) { enqueue(0, y); enqueue(width - 1, y); }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    out[idx * 4 + 3] = 0;
    if (x > 0) enqueue(x - 1, y);
    if (x < width - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < height - 1) enqueue(x, y + 1);
  }

  // Clear interior trapped pure-chroma holes (e.g. between arms/legs/weapons)
  if (resolvedMode === 'green' || resolvedMode === 'magenta') {
    for (let i = 0; i < width * height; i++) {
      if (visited[i]) continue;
      const o = i * 4;
      const r = out[o], g = out[o + 1], b = out[o + 2];
      if (resolvedMode === 'green' && g > 155 && g - Math.max(r, b) > 55) {
        out[o + 3] = 0;
        visited[i] = 1;
      } else if (resolvedMode === 'magenta' && r > 155 && b > 155 && Math.min(r, b) - g > 55) {
        out[o + 3] = 0;
        visited[i] = 1;
      }
    }
  }

  // 2-pass soft edge feathering + chroma despill to eliminate neon fringes
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const o = idx * 4;
        if (out[o + 3] === 0) continue;

        let transCount = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (out[((y + dy) * width + (x + dx)) * 4 + 3] < 40) transCount++;
          }
        }
        if (transCount === 0) continue;

        const r = out[o], g = out[o + 1], b = out[o + 2];
        if (resolvedMode === 'green') {
          const maxRB = Math.max(r, b);
          if (g > maxRB) {
            const spill = g - maxRB;
            out[o + 1] = Math.round(maxRB + spill * 0.12);
            if (spill > 14) {
              const factor = Math.max(0, 1 - spill / 85);
              out[o + 3] = Math.round(out[o + 3] * factor);
            }
          }
        } else if (resolvedMode === 'magenta') {
          const spill = Math.min(r, b) - g;
          if (spill > 0) {
            out[o] = Math.round(r - spill * 0.72);
            out[o + 2] = Math.round(b - spill * 0.72);
            if (spill > 14) {
              const factor = Math.max(0, 1 - spill / 85);
              out[o + 3] = Math.round(out[o + 3] * factor);
            }
          }
        } else if (resolvedMode === 'black' && pass === 0) {
          const lum = (r + g + b) / 3;
          if (lum < 34) {
            out[o + 3] = Math.round((lum / 34) * out[o + 3]);
          }
        }
      }
    }
  }

  return out;
}

function findOpaqueBounds(data, width, height) {
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (minX >= maxX || minY >= maxY) return { left: 0, top: 0, width, height };
  const pad = 6;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const right = Math.min(width - 1, maxX + pad);
  const bottom = Math.min(height - 1, maxY + pad);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

// Per-hero normalized face focus { cx, cy, size } relative to trimmed bounds (handles tall umbrellas/staffs/horns)
const AVATAR_CROP_OVERRIDES = {
  yuki: { cx: 0.41, cy: 0.23, size: 0.24 },
  bolt: { cx: 0.24, cy: 0.23, size: 0.26 },
  bamboo: { cx: 0.43, cy: 0.35, size: 0.24 },
  aegis: { cx: 0.47, cy: 0.2, size: 0.24 },
  hound: { cx: 0.65, cy: 0.13, size: 0.25 },
  capri: { cx: 0.5, cy: 0.17, size: 0.24 },
  hawkmoth: { cx: 0.58, cy: 0.1, size: 0.21 },
  caicai: { cx: 0.51, cy: 0.13, size: 0.25 },
  ziyu: { cx: 0.49, cy: 0.16, size: 0.3 },
};

async function processHeroes() {
  const heroOutDir = path.join(OUT_DIR, 'heroes');
  await ensureDir(heroOutDir);

  for (const { id, chroma } of HERO_IDS) {
    const rawFile = await findRawFile(path.join(RAW_DIR, 'heroes'), id);
    let trimmedPng;
    let isAiAsset = false;

    if (rawFile) {
      isAiAsset = true;
      const { data, info } = await sharp(rawFile)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Detect whether the source image already has a clean transparent background (e.g. official PNG render)
      const w = info.width;
      const h = info.height;
      const cornerIdx = [0, w - 1, (h - 1) * w, h * w - 1];
      const transparentCorners = cornerIdx.filter((i) => data[i * 4 + 3] < 25).length;

      const processedData =
        transparentCorners >= 3
          ? data
          : chromaKeyBuffer(data, w, h, chroma);

      const bounds = findOpaqueBounds(processedData, w, h);
      trimmedPng = await sharp(processedData, {
        raw: { width: w, height: h, channels: 4 },
      })
        .extract(bounds)
        .png()
        .toBuffer();
      console.log(
        `[heroes] ${transparentCorners >= 3 ? 'native transparent PNG' : '3D chroma-key'} processed: ${id}`,
      );
    } else {
      const svg = buildHeroSvg(id);
      trimmedPng = await sharp(Buffer.from(svg)).png().toBuffer();
      console.log(`[heroes] vector fallback rendered: ${id}`);
    }

    await sharp(trimmedPng)
      .resize({ height: 680, width: 680, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 92, alphaQuality: 96 })
      .toFile(path.join(heroOutDir, `${id}-idle.webp`));

    await sharp(trimmedPng)
      .resize({ width: 520, height: 600, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(path.join(heroOutDir, `${id}-card.webp`));

    // Smart head/bust crop tailored for full-body 3D characters (with per-hero overrides for tall props)
    const meta = await sharp(trimmedPng).metadata();
    const cw = meta.width || 640;
    const ch = meta.height || 640;
    const override = AVATAR_CROP_OVERRIDES[id];
    let avLeft, avTop, avSize;

    if (isAiAsset && override) {
      avSize = Math.min(cw, ch, Math.round(Math.max(cw, ch) * override.size));
      avLeft = Math.max(0, Math.min(cw - avSize, Math.round(cw * override.cx - avSize / 2)));
      avTop = Math.max(0, Math.min(ch - avSize, Math.round(ch * override.cy - avSize / 2)));
    } else {
      const aspect = ch / Math.max(1, cw);
      const cropRatio = isAiAsset ? (aspect > 1.55 ? 0.27 : 0.38) : 0.52;
      avSize = Math.min(cw, Math.round(ch * cropRatio));
      avLeft = Math.max(0, Math.round((cw - avSize) / 2));
      avTop = 0;
    }

    await sharp(trimmedPng)
      .extract({
        left: avLeft,
        top: avTop,
        width: Math.min(avSize, cw - avLeft),
        height: Math.min(avSize, ch - avTop),
      })
      .resize(192, 192, { fit: 'cover', position: 'center' })
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(path.join(heroOutDir, `${id}-avatar.webp`));
  }
}

async function processWordSheets() {
  const wordsOutDir = path.join(OUT_DIR, 'words');
  const thiingsDir = path.join(RAW_DIR, 'words-thiings');
  const fluentDir = path.join(RAW_DIR, 'words-3d');
  await ensureDir(wordsOutDir);

  for (const [sheetName, words] of Object.entries(WORD_SHEETS)) {
    const rawSheet = await findRawFile(path.join(RAW_DIR, 'word-sheets'), sheetName);
    let sheetMeta = null;
    if (rawSheet) {
      sheetMeta = await sharp(rawSheet).metadata();
    }

    let thiingsCount = 0;
    let sheetCount = 0;
    let fluentCount = 0;
    let svgCount = 0;

    for (let i = 0; i < words.length; i++) {
      const slug = words[i];
      const thiingsFile = await findRawFile(thiingsDir, slug);

      if (thiingsFile) {
        await sharp(thiingsFile)
          .resize(228, 228, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
          .extend({ top: 14, bottom: 14, left: 14, right: 14, background: { r: 255, g: 255, b: 255, alpha: 1 } })
          .flatten({ background: { r: 255, g: 255, b: 255 } })
          .webp({ quality: 92 })
          .toFile(path.join(wordsOutDir, `${slug}.webp`));
        thiingsCount++;
        continue;
      }

      if (rawSheet && sheetMeta) {
        const W = sheetMeta.width || 1024;
        const H = sheetMeta.height || 1024;
        const cellW = Math.floor(W / 4);
        const cellH = Math.floor(H / 4);
        const insetX = Math.round(cellW * 0.03);
        const insetY = Math.round(cellH * 0.03);
        const row = Math.floor(i / 4);
        const col = i % 4;
        await sharp(rawSheet)
          .extract({
            left: col * cellW + insetX,
            top: row * cellH + insetY,
            width: cellW - insetX * 2,
            height: cellH - insetY * 2,
          })
          .resize(256, 256, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
          .webp({ quality: 90 })
          .toFile(path.join(wordsOutDir, `${slug}.webp`));
        sheetCount++;
        continue;
      }

      const single3d = await findRawFile(fluentDir, slug);
      if (single3d) {
        await sharp(single3d)
          .resize(220, 220, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
          .extend({ top: 18, bottom: 18, left: 18, right: 18, background: { r: 255, g: 255, b: 255, alpha: 1 } })
          .flatten({ background: { r: 255, g: 255, b: 255 } })
          .webp({ quality: 92 })
          .toFile(path.join(wordsOutDir, `${slug}.webp`));
        fluentCount++;
      } else {
        const svg = buildWordIconSvg(slug);
        await sharp(Buffer.from(svg))
          .resize(256, 256)
          .webp({ quality: 88 })
          .toFile(path.join(wordsOutDir, `${slug}.webp`));
        svgCount++;
      }
    }

    console.log(
      `[words] ${sheetName}: ${thiingsCount} thiings.co + ${sheetCount} AI-sheet + ${fluentCount} Fluent + ${svgCount} 3D-SVG`,
    );
  }
}

function buildFallbackLogoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="280" viewBox="0 0 960 280">
    <defs>
      <linearGradient id="goldMetal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff8d1"/>
        <stop offset="35%" stop-color="#ffd23f"/>
        <stop offset="70%" stop-color="#ff8c1a"/>
        <stop offset="100%" stop-color="#b83b00"/>
      </linearGradient>
      <linearGradient id="iceSteel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#7dd3fc"/>
        <stop offset="50%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#38bdf8"/>
      </linearGradient>
    </defs>
    <text x="480" y="138" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="112" font-weight="900" letter-spacing="10" fill="url(#goldMetal)" stroke="#2b0c00" stroke-width="14" paint-order="stroke">奇迹单词擂台</text>
    <text x="480" y="216" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="44" letter-spacing="14" fill="url(#iceSteel)" stroke="#071330" stroke-width="8" paint-order="stroke">SPIRIT WORD ARENA</text>
  </svg>`;
}

async function processUI() {
  const uiOutDir = path.join(OUT_DIR, 'ui');
  await ensureDir(uiOutDir);

  for (const name of ['arena', 'keyvisual']) {
    const rawFile = await findRawFile(path.join(RAW_DIR, 'ui'), name);
    if (rawFile) {
      await sharp(rawFile)
        .resize(1920, 1080, { fit: 'cover', position: 'center' })
        .webp({ quality: 90 })
        .toFile(path.join(uiOutDir, `${name}.webp`));
      console.log(`[ui] 3D AI asset processed: ${name}`);
    } else {
      const svg = buildArenaSvg();
      await sharp(Buffer.from(svg))
        .resize(1920, 1080)
        .webp({ quality: 88 })
        .toFile(path.join(uiOutDir, `${name}.webp`));
      console.log(`[ui] vector fallback rendered: ${name}`);
    }
  }

  // Logo asset (transparent WebP)
  const rawLogo = await findRawFile(path.join(RAW_DIR, 'ui'), 'logo');
  if (rawLogo) {
    const { data, info } = await sharp(rawLogo)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const keyed = chromaKeyBuffer(data, info.width, info.height, 'auto');
    const bounds = findOpaqueBounds(keyed, info.width, info.height);
    await sharp(keyed, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .extract(bounds)
      .resize({ width: 960, height: 320, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 92, alphaQuality: 96 })
      .toFile(path.join(uiOutDir, 'logo.webp'));
    console.log('[ui] 3D AI logo processed: logo.webp');
  } else {
    await sharp(Buffer.from(buildFallbackLogoSvg()))
      .webp({ quality: 92, alphaQuality: 96 })
      .toFile(path.join(uiOutDir, 'logo.webp'));
    console.log('[ui] metallic fallback logo rendered: logo.webp');
  }
}

async function main() {
  await processUI();
  await processHeroes();
  await processWordSheets();
  console.log('✅ All 144 WebP assets ready in public/assets/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
