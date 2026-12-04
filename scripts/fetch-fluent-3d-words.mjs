import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'raw-assets', 'words-3d');
// Official Microsoft Fluent Emoji 3D PNGs (MIT License) served cleanly via fast jsDelivr CDN
const BASE = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets';

// Exact folder & filename mapping inside microsoft/fluentui-emoji/assets/<Folder>/3D/<file>_3d.png
const FLUENT_MAP = {
  // === Animals (16) ===
  cat: ['Cat face', 'cat_face_3d.png'],
  dog: ['Dog face', 'dog_face_3d.png'],
  tiger: ['Tiger face', 'tiger_face_3d.png'],
  elephant: ['Elephant', 'elephant_3d.png'],
  panda: ['Panda', 'panda_3d.png'],
  rabbit: ['Rabbit face', 'rabbit_face_3d.png'],
  bird: ['Bird', 'bird_3d.png'],
  fish: ['Tropical fish', 'tropical_fish_3d.png'],
  monkey: ['Monkey face', 'monkey_face_3d.png'],
  lion: ['Lion', 'lion_3d.png'],
  duck: ['Duck', 'duck_3d.png'],
  frog: ['Frog', 'frog_3d.png'],
  bear: ['Bear', 'bear_3d.png'],
  pig: ['Pig face', 'pig_face_3d.png'],
  cow: ['Cow face', 'cow_face_3d.png'],
  horse: ['Horse face', 'horse_face_3d.png'],

  // === Food (16) ===
  apple: ['Red apple', 'red_apple_3d.png'],
  banana: ['Banana', 'banana_3d.png'],
  grape: ['Grapes', 'grapes_3d.png'],
  watermelon: ['Watermelon', 'watermelon_3d.png'],
  strawberry: ['Strawberry', 'strawberry_3d.png'],
  peach: ['Peach', 'peach_3d.png'],
  bread: ['Bread', 'bread_3d.png'],
  cake: ['Birthday cake', 'birthday_cake_3d.png'],
  milk: ['Glass of milk', 'glass_of_milk_3d.png'],
  egg: ['Egg', 'egg_3d.png'],
  rice: ['Cooked rice', 'cooked_rice_3d.png'],
  noodle: ['Steaming bowl', 'steaming_bowl_3d.png'],
  pizza: ['Pizza', 'pizza_3d.png'],
  hamburger: ['Hamburger', 'hamburger_3d.png'],
  'ice-cream': ['Soft ice cream', 'soft_ice_cream_3d.png'],
  juice: ['Beverage box', 'beverage_box_3d.png'],

  // === School (16) ===
  book: ['Blue book', 'blue_book_3d.png'],
  pen: ['Pen', 'pen_3d.png'],
  pencil: ['Pencil', 'pencil_3d.png'],
  ruler: ['Straight ruler', 'straight_ruler_3d.png'],
  eraser: ['Bar of soap', 'bar_of_soap_3d.png'],
  bag: ['Backpack', 'backpack_3d.png'],
  desk: ['School', 'school_3d.png'],
  chair: ['Chair', 'chair_3d.png'],
  blackboard: ['Artist palette', 'artist_palette_3d.png'],
  clock: ['Alarm clock', 'alarm_clock_3d.png'],
  computer: ['Desktop computer', 'desktop_computer_3d.png'],
  scissors: ['Scissors', 'scissors_3d.png'],
  globe: ['Globe showing asia-australia', 'globe_showing_asia-australia_3d.png'],
  crayon: ['Crayon', 'crayon_3d.png'],
  notebook: ['Spiral notepad', 'spiral_notepad_3d.png'],
  trophy: ['Trophy', 'trophy_3d.png'],

  // === Nature (16) ===
  sun: ['Sun', 'sun_3d.png'],
  moon: ['Crescent moon', 'crescent_moon_3d.png'],
  star: ['Star', 'star_3d.png'],
  cloud: ['Cloud', 'cloud_3d.png'],
  rain: ['Cloud with rain', 'cloud_with_rain_3d.png'],
  snow: ['Snowflake', 'snowflake_3d.png'],
  wind: ['Wind face', 'wind_face_3d.png'],
  tree: ['Deciduous tree', 'deciduous_tree_3d.png'],
  flower: ['Cherry blossom', 'cherry_blossom_3d.png'],
  leaf: ['Leaf fluttering in wind', 'leaf_fluttering_in_wind_3d.png'],
  mountain: ['Snow-capped mountain', 'snow-capped_mountain_3d.png'],
  river: ['National park', 'national_park_3d.png'],
  wave: ['Water wave', 'water_wave_3d.png'],
  fire: ['Fire', 'fire_3d.png'],
  rainbow: ['Rainbow', 'rainbow_3d.png'],
  earth: ['Globe showing americas', 'globe_showing_americas_3d.png'],
};

async function fetchOne(slug, folder, file) {
  const urls = [
    `${BASE}/${encodeURIComponent(folder)}/3D/${file}`,
    `https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/${encodeURIComponent(folder)}/3D/${file}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 1000) {
          await fs.writeFile(path.join(OUT_DIR, `${slug}.png`), buf);
          return true;
        }
      }
    } catch {
      // try next mirror
    }
  }
  return false;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const entries = Object.entries(FLUENT_MAP);
  let ok = 0;
  const failed = [];

  // Run in gentle batches of 8
  for (let i = 0; i < entries.length; i += 8) {
    const batch = entries.slice(i, i + 8);
    await Promise.all(
      batch.map(async ([slug, [folder, file]]) => {
        const success = await fetchOne(slug, folder, file);
        if (success) ok++;
        else failed.push(`${slug} (${folder}/${file})`);
      }),
    );
  }

  console.log(`✅ Downloaded ${ok} / ${entries.length} Microsoft Fluent 3D clay icons`);
  if (failed.length > 0) {
    console.log('❌ Failed:', failed.join(', '));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
