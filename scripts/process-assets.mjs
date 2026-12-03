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
  { id: 'yuki', chroma: 'green' },
  { id: 'pingo', chroma: 'green' },
  { id: 'koda', chroma: 'green' },
  { id: 'shiba', chroma: 'green' },
  { id: 'nyx', chroma: 'green' },
  { id: 'bolt', chroma: 'green' },
  { id: 'rocket', chroma: 'green' },
  { id: 'aegis', chroma: 'green' },
  { id: 'chip', chroma: 'green' },
  { id: 'bamboo', chroma: 'magenta' },
  { id: 'flora', chroma: 'magenta' },
  { id: 'zephyr', chroma: 'magenta' },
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
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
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

function chromaKeyBuffer(data, width, height, mode) {
  const out = Buffer.from(data);
  const visited = new Uint8Array(width * height);
  const corners = [0, width - 1, (height - 1) * width, height * width - 1];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const idx of corners) {
    bgR += out[idx * 4];
    bgG += out[idx * 4 + 1];
    bgB += out[idx * 4 + 2];
  }
  bgR /= 4; bgG /= 4; bgB /= 4;

  const isBgLike = (r, g, b) => {
    const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
    if (dist < 78) return true;
    if (mode === 'green') return g > 135 && g - Math.max(r, b) > 38;
    if (mode === 'magenta') return r > 135 && b > 135 && Math.min(r, b) - g > 38;
    return false;
  };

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
  return out;
}

function findOpaqueBounds(data, width, height) {
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (minX >= maxX || minY >= maxY) return { left: 0, top: 0, width, height };
  const pad = 8;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const right = Math.min(width - 1, maxX + pad);
  const bottom = Math.min(height - 1, maxY + pad);
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

async function processHeroes() {
  const heroOutDir = path.join(OUT_DIR, 'heroes');
  await ensureDir(heroOutDir);

  for (const { id, chroma } of HERO_IDS) {
    const rawFile = await findRawFile(path.join(RAW_DIR, 'heroes'), id);
    let trimmedPng;

    if (rawFile) {
      const { data, info } = await sharp(rawFile)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const keyed = chromaKeyBuffer(data, info.width, info.height, chroma);
      const bounds = findOpaqueBounds(keyed, info.width, info.height);
      trimmedPng = await sharp(keyed, {
        raw: { width: info.width, height: info.height, channels: 4 },
      })
        .extract(bounds)
        .png()
        .toBuffer();
      console.log(`[heroes] AI asset processed: ${id}`);
    } else {
      const svg = buildHeroSvg(id);
      trimmedPng = await sharp(Buffer.from(svg)).png().toBuffer();
      console.log(`[heroes] stylized vector asset rendered: ${id}`);
    }

    await sharp(trimmedPng)
      .resize({ height: 640, width: 640, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(path.join(heroOutDir, `${id}-idle.webp`));

    await sharp(trimmedPng)
      .resize({ width: 480, height: 560, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 88, alphaQuality: 92 })
      .toFile(path.join(heroOutDir, `${id}-card.webp`));

    const meta = await sharp(trimmedPng).metadata();
    const cw = meta.width || 640;
    const ch = meta.height || 640;
    const avSize = Math.min(cw, Math.round(ch * 0.52));
    const avLeft = Math.max(0, Math.round((cw - avSize) / 2));
    await sharp(trimmedPng)
      .extract({ left: avLeft, top: Math.round(ch * 0.04), width: Math.min(avSize, cw - avLeft), height: Math.min(avSize, ch - Math.round(ch * 0.04)) })
      .resize(192, 192, { fit: 'cover', position: 'top' })
      .webp({ quality: 88, alphaQuality: 92 })
      .toFile(path.join(heroOutDir, `${id}-avatar.webp`));
  }
}

async function processWordSheets() {
  const wordsOutDir = path.join(OUT_DIR, 'words');
  await ensureDir(wordsOutDir);

  for (const [sheetName, words] of Object.entries(WORD_SHEETS)) {
    const rawFile = await findRawFile(path.join(RAW_DIR, 'word-sheets'), sheetName);
    if (rawFile) {
      const meta = await sharp(rawFile).metadata();
      const W = meta.width || 1024;
      const H = meta.height || 1024;
      const cellW = Math.floor(W / 4);
      const cellH = Math.floor(H / 4);
      const insetX = Math.round(cellW * 0.03);
      const insetY = Math.round(cellH * 0.03);

      for (let i = 0; i < words.length; i++) {
        const row = Math.floor(i / 4);
        const col = i % 4;
        await sharp(rawFile)
          .extract({
            left: col * cellW + insetX,
            top: row * cellH + insetY,
            width: cellW - insetX * 2,
            height: cellH - insetY * 2,
          })
          .resize(256, 256, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
          .webp({ quality: 88 })
          .toFile(path.join(wordsOutDir, `${words[i]}.webp`));
      }
      console.log(`[words] sliced AI sheet ${sheetName} -> ${words.length} icons`);
    } else {
      for (const slug of words) {
        const svg = buildWordIconSvg(slug);
        await sharp(Buffer.from(svg))
          .resize(256, 256)
          .webp({ quality: 88 })
          .toFile(path.join(wordsOutDir, `${slug}.webp`));
      }
      console.log(`[words] rendered stylized icons for ${sheetName} (${words.length})`);
    }
  }
}

async function processUI() {
  const uiOutDir = path.join(OUT_DIR, 'ui');
  await ensureDir(uiOutDir);

  for (const name of ['arena', 'keyvisual']) {
    const rawFile = await findRawFile(path.join(RAW_DIR, 'ui'), name);
    if (rawFile) {
      await sharp(rawFile)
        .resize(1920, 1080, { fit: 'cover', position: 'center' })
        .webp({ quality: 88 })
        .toFile(path.join(uiOutDir, `${name}.webp`));
      console.log(`[ui] AI asset processed: ${name}`);
    } else {
      const svg = buildArenaSvg();
      await sharp(Buffer.from(svg))
        .resize(1920, 1080)
        .webp({ quality: 88 })
        .toFile(path.join(uiOutDir, `${name}.webp`));
      console.log(`[ui] stylized vector arena rendered: ${name}`);
    }
  }
}

async function main() {
  await processUI();
  await processHeroes();
  await processWordSheets();
  console.log('✅ All 143 WebP assets ready in public/assets/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
