import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const API = 'https://miraculousladybug.fandom.com/api.php';
const OUT_DIR = path.join(process.cwd(), 'raw-assets', 'heroes');

async function apiJson(params) {
  const qs = new URLSearchParams({ format: 'json', ...params });
  const res = await fetch(`${API}?${qs}`, {
    headers: { 'User-Agent': 'SpiritWordArenaLocalDev/1.0' },
  });
  return res.json();
}

async function main() {
  const searchRes = await apiJson({
    action: 'query',
    list: 'search',
    srnamespace: '6',
    srsearch: 'Ladybug render',
    srlimit: '25',
  });
  const titles = [
    'File:Ladybug Render.png',
    'File:Ladybug render.png',
    'File:Ladybug S6 Render.png',
    'File:Ladybug Collection Render.png',
    ...(searchRes.query?.search ?? []).map((s) => s.title).filter((t) => /\.png$/i.test(t)),
  ];

  const infoRes = await apiJson({
    action: 'query',
    titles: [...new Set(titles)].slice(0, 20).join('|'),
    prop: 'imageinfo',
    iiprop: 'url|size',
  });

  const infos = Object.values(infoRes.query?.pages ?? [])
    .map((p) => (p.imageinfo?.[0] ? { title: p.title, ...p.imageinfo[0] } : null))
    .filter(Boolean)
    .sort((a, b) => {
      const score = (x) => {
        let s = 0;
        if (/^File:Ladybug\s+(Render|S\d|Collection)/i.test(x.title)) s += 400;
        if (/aqua|ice|cosmo|multi|dragon|pegabug|lady\s*noir|shady|anti|chibi|doll|2d|comic|cat/i.test(x.title)) s -= 500;
        const ratio = x.height / Math.max(1, x.width);
        if (ratio >= 1.25 && ratio <= 3.2) s += 300;
        if (x.height >= 700) s += 150;
        return s;
      };
      return score(b) - score(a);
    });

  for (const item of infos) {
    try {
      const res = await fetch(item.url, { headers: { 'User-Agent': 'SpiritWordArenaLocalDev/1.0' } });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const w = info.width, h = info.height;
      const corners = [0, w - 1, (h - 1) * w, h * w - 1];
      const trans = corners.filter((i) => data[i * 4 + 3] < 25).length;
      if (trans < 3) continue;
      await fs.unlink(path.join(OUT_DIR, 'leo.jpg')).catch(() => {});
      await fs.writeFile(path.join(OUT_DIR, 'leo.png'), buf);
      console.log(`✅ leo (Ladybug) <- ${item.title} (${w}x${h})`);
      return;
    } catch {
      // next
    }
  }
  throw new Error('Could not find transparent Ladybug PNG');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
