import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const API = 'https://miraculousladybug.fandom.com/api.php';
const OUT_DIR = path.join(process.cwd(), 'raw-assets', 'heroes');

// Map our 15 hero slots to exact Miraculous character page titles & superhero search keywords
const TARGETS = [
  { id: 'leo', heroName: 'Ladybug', page: 'Marinette Dupain-Cheng', keywords: ['Ladybug'] },
  { id: 'ember', heroName: 'Ryuko', page: 'Kagami Tsurugi', keywords: ['Ryuko'] },
  { id: 'blaze', heroName: 'Rooster Bold', page: 'Marc Anciel', keywords: ['Rooster Bold', 'Rooster_Bold'] },
  { id: 'yuki', heroName: 'Bunnyx', page: 'Alix Kubdel', keywords: ['Bunnyx'] },
  { id: 'pingo', heroName: 'Vesperia', page: 'Zoé Lee', keywords: ['Vesperia'] },
  { id: 'koda', heroName: 'Viperion', page: 'Luka Couffaine', keywords: ['Viperion'] },
  { id: 'shiba', heroName: 'Cat Noir', page: 'Adrien Agreste', keywords: ['Cat Noir', 'Cat_Noir'] },
  { id: 'nyx', heroName: 'Rena Rouge', page: 'Alya Césaire', keywords: ['Rena Rouge', 'Rena_Rouge'] },
  { id: 'bolt', heroName: 'Pegasus', page: 'Max Kanté', keywords: ['Pegasus'] },
  { id: 'rocket', heroName: 'Carapace', page: 'Nino Lahiffe', keywords: ['Carapace'] },
  { id: 'aegis', heroName: 'Minotaurox', page: 'Ivan Bruel', keywords: ['Minotaurox'] },
  { id: 'chip', heroName: 'Purple Tigress', page: 'Juleka Couffaine', keywords: ['Purple Tigress', 'Purple_Tigress'] },
  { id: 'bamboo', heroName: 'King Monkey', page: 'Lê Chiến Kim', keywords: ['King Monkey', 'King_Monkey'] },
  { id: 'flora', heroName: 'Pigella', page: 'Rose Lavillant', keywords: ['Pigella'] },
  { id: 'zephyr', heroName: 'Polymouse', page: 'Mylène Haprèle', keywords: ['Polymouse'] },
];

async function apiJson(params) {
  const qs = new URLSearchParams({ format: 'json', ...params });
  const res = await fetch(`${API}?${qs}`, {
    headers: { 'User-Agent': 'SpiritWordArenaLocalDev/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function getCandidateFiles(target) {
  const found = new Set();

  // 1. Check images directly embedded on the character's main wiki page (usually includes the official transparent infobox render!)
  const pageRes = await apiJson({
    action: 'query',
    titles: target.page,
    redirects: '1',
    prop: 'images',
    imlimit: '50',
  });
  const pages = Object.values(pageRes.query?.pages ?? {});
  for (const p of pages) {
    for (const img of p.images ?? []) {
      const t = img.title;
      if (!/\.png$/i.test(t)) continue;
      if (/square|icon|badge|logo|kwami|miraculous|akuma|chibi|concept|emblem|symbol/i.test(t)) continue;
      if (target.keywords.some((kw) => t.toLowerCase().includes(kw.toLowerCase()))) {
        found.add(t);
      }
    }
  }

  // 2. Also search File namespace for full-body transparent PNG renders
  for (const kw of target.keywords.slice(0, 1)) {
    const searchRes = await apiJson({
      action: 'query',
      list: 'search',
      srnamespace: '6',
      srsearch: `${kw} png`,
      srlimit: '15',
    });
    for (const item of searchRes.query?.search ?? []) {
      const t = item.title;
      if (!/\.png$/i.test(t)) continue;
      if (/square|icon|badge|logo|kwami|miraculous|akuma|chibi|concept|emblem|symbol|screenshot|hair|weapon/i.test(t)) continue;
      if (t.toLowerCase().includes(kw.toLowerCase())) {
        found.add(t);
      }
    }
  }

  return Array.from(found);
}

async function getImageInfos(fileTitles) {
  if (fileTitles.length === 0) return [];
  const res = await apiJson({
    action: 'query',
    titles: fileTitles.slice(0, 20).join('|'),
    prop: 'imageinfo',
    iiprop: 'url|size|mime',
  });
  return Object.values(res.query?.pages ?? [])
    .map((p) => {
      const info = p.imageinfo?.[0];
      if (!info || !info.url) return null;
      return {
        title: p.title,
        url: info.url,
        width: info.width || 0,
        height: info.height || 0,
      };
    })
    .filter(Boolean);
}

async function downloadAndVerifyTransparent(url) {
  // Strip Fandom /revision/latest/... query noise? Actually Fandom serves direct full PNG cleanly via info.url
  const res = await fetch(url, {
    headers: { 'User-Agent': 'SpiritWordArenaLocalDev/1.0' },
  });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  const { data, info } = await sharp(buf)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Verify it actually has genuine transparency at corners (true cutout render, not a screenshot!)
  const w = info.width;
  const h = info.height;
  const corners = [
    0,
    w - 1,
    (h - 1) * w,
    h * w - 1,
  ];
  const transparentCorners = corners.filter((idx) => data[idx * 4 + 3] < 25).length;
  if (transparentCorners < 3) return null;

  return { buf, width: w, height: h };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const report = [];

  for (const target of TARGETS) {
    const candidates = await getCandidateFiles(target);
    const infos = await getImageInfos(candidates);

    // Prefer full-body upright transparent renders (height > width * 1.15, good resolution)
    infos.sort((a, b) => {
      const score = (x) => {
        let s = 0;
        if (/transparent|render|full|pose|promo|infobox|hero/i.test(x.title)) s += 200;
        if (/s[56]|season|awakening|movie/i.test(x.title)) s += 80;
        const ratio = x.height / Math.max(1, x.width);
        if (ratio >= 1.25 && ratio <= 3.2) s += 300; // ideal full-body standing proportion!
        if (x.height >= 600) s += 150;
        if (x.height >= 1000) s += 80;
        if (/head|bust|face|doll|toy|lego|2d|comic|sticker/i.test(x.title)) s -= 400;
        return s;
      };
      return score(b) - score(a);
    });

    let saved = false;
    for (const info of infos.slice(0, 6)) {
      try {
        const verified = await downloadAndVerifyTransparent(info.url);
        if (!verified) continue;
        // Remove any old .jpg for this hero id so .png is picked cleanly
        for (const ext of ['.jpg', '.jpeg', '.webp']) {
          await fs.unlink(path.join(OUT_DIR, `${target.id}${ext}`)).catch(() => {});
        }
        await fs.writeFile(path.join(OUT_DIR, `${target.id}.png`), verified.buf);
        console.log(`✅ ${target.id} (${target.heroName}) <- ${info.title} (${verified.width}x${verified.height})`);
        report.push({ id: target.id, heroName: target.heroName, file: info.title, ok: true });
        saved = true;
        break;
      } catch {
        // try next candidate
      }
    }

    if (!saved) {
      console.log(`❌ ${target.id} (${target.heroName}) — no suitable transparent PNG found (candidates: ${infos.map(i => i.title).slice(0, 3).join(', ')})`);
      report.push({ id: target.id, heroName: target.heroName, ok: false });
    }
  }

  const okCount = report.filter((r) => r.ok).length;
  console.log(`\nDownloaded ${okCount} / ${TARGETS.length} transparent 3D Miraculous hero renders.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
