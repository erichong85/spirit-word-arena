import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), 'raw-assets', 'words-thiings');
const SLEEP_MS = 160;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Exact curated search specs for all elementary vocabulary words.
// Colors & numbers stay strict (only accept genuine paint bucket / numeral hits; otherwise keep glossy 3D paint buckets & numerals).
const WORD_SPECS = [
  // === Animals (16) ===
  { slug: 'cat', query: 'cat', preferNames: ['Cat'] },
  { slug: 'dog', query: 'dog', preferNames: ['Dog', 'Puppy'] },
  { slug: 'tiger', query: 'tiger', preferNames: ['Tiger', 'Bengal Tiger'] },
  { slug: 'elephant', query: 'elephant', preferNames: ['Elephant'] },
  { slug: 'panda', query: 'panda', preferNames: ['Panda', 'Giant Panda'] },
  { slug: 'rabbit', query: 'rabbit', preferNames: ['Rabbit', 'Bunny'] },
  { slug: 'bird', query: 'bird', preferNames: ['Bird', 'Bluebird', 'Songbird'] },
  { slug: 'fish', query: 'goldfish', preferNames: ['Goldfish', 'Fish', 'Tropical Fish'] },
  { slug: 'monkey', query: 'monkey', preferNames: ['Monkey'] },
  { slug: 'lion', query: 'lion', preferNames: ['Lion'] },
  { slug: 'duck', query: 'duck', preferNames: ['Duck', 'Mallard Duck'] },
  { slug: 'frog', query: 'frog', preferNames: ['Frog', 'Green Frog'] },
  { slug: 'bear', query: 'bear', preferNames: ['Bear', 'Brown Bear'] },
  { slug: 'pig', query: 'pig', preferNames: ['Pig'] },
  { slug: 'cow', query: 'cow', preferNames: ['Cow', 'Dairy Cow'] },
  { slug: 'horse', query: 'horse', preferNames: ['Horse'] },

  // === Food (16) ===
  { slug: 'apple', query: 'red apple', preferNames: ['Red Apple', 'Apple'] },
  { slug: 'banana', query: 'banana', preferNames: ['Banana', 'Bananas'] },
  { slug: 'grape', query: 'grapes', preferNames: ['Grapes', 'Grape', 'Bunch of Grapes'] },
  { slug: 'watermelon', query: 'watermelon', preferNames: ['Watermelon', 'Watermelon Slice'] },
  { slug: 'strawberry', query: 'strawberry', preferNames: ['Strawberry'] },
  { slug: 'peach', query: 'peach', preferNames: ['Peach'] },
  { slug: 'bread', query: 'bread', preferNames: ['Bread', 'Loaf of Bread'] },
  { slug: 'cake', query: 'birthday cake', preferNames: ['Birthday Cake', 'Cake'] },
  { slug: 'milk', query: 'milk carton', preferNames: ['Milk Carton', 'Milk', 'Glass of Milk'] },
  { slug: 'egg', query: 'egg', preferNames: ['Egg', 'Fried Egg'] },
  { slug: 'rice', query: 'bowl of rice', preferNames: ['Bowl of Rice', 'Rice', 'Cooked Rice', 'Rice Bowl'] },
  { slug: 'noodle', query: 'ramen', preferNames: ['Ramen', 'Noodles', 'Bowl of Noodles', 'Steaming Bowl'] },
  { slug: 'pizza', query: 'pizza', preferNames: ['Pizza', 'Pizza Slice', 'Pepperoni Pizza'] },
  { slug: 'hamburger', query: 'hamburger', preferNames: ['Hamburger', 'Burger', 'Cheeseburger'] },
  { slug: 'ice-cream', query: 'ice cream cone', preferNames: ['Ice Cream Cone', 'Soft Ice Cream', 'Ice Cream'] },
  { slug: 'juice', query: 'orange juice', preferNames: ['Orange Juice', 'Juice Box', 'Glass of Orange Juice'] },

  // === School (16) ===
  { slug: 'book', query: 'book', preferNames: ['Book', 'Closed Book', 'Blue Book', 'Hardcover Book'] },
  { slug: 'pen', query: 'pen', preferNames: ['Pen', 'Fountain Pen', 'Ballpoint Pen'] },
  { slug: 'pencil', query: 'pencil', preferNames: ['Pencil', 'Yellow Pencil', 'Classic Yellow Pencil'] },
  { slug: 'ruler', query: 'ruler', preferNames: ['Ruler', 'Straight Ruler', 'Wooden Ruler'] },
  { slug: 'eraser', query: 'eraser', preferNames: ['Eraser', 'Pink Eraser', 'Rubber Eraser'] },
  { slug: 'bag', query: 'backpack', preferNames: ['Backpack', 'School Backpack', 'School Bag'] },
  { slug: 'desk', query: 'school desk', preferNames: ['School Desk', 'Desk', 'Wooden Desk'] },
  { slug: 'chair', query: 'chair', preferNames: ['Chair', 'Wooden Chair'] },
  { slug: 'blackboard', query: 'chalkboard', preferNames: ['Chalkboard', 'Blackboard'] },
  { slug: 'clock', query: 'alarm clock', preferNames: ['Alarm Clock', 'Wall Clock', 'Clock'] },
  { slug: 'computer', query: 'desktop computer', preferNames: ['Desktop Computer', 'Computer'] },
  { slug: 'scissors', query: 'scissors', preferNames: ['Scissors'] },
  { slug: 'globe', query: 'globe', preferNames: ['Globe', 'World Globe'] },
  { slug: 'crayon', query: 'crayon', preferNames: ['Crayon'] },
  { slug: 'notebook', query: 'notebook', preferNames: ['Notebook', 'Spiral Notebook'] },
  { slug: 'trophy', query: 'trophy', preferNames: ['Trophy', 'Gold Trophy'] },

  // === Body & Family (16) ===
  { slug: 'eye', query: 'eye', preferNames: ['Eye', 'Human Eye'] },
  { slug: 'ear', query: 'ear', preferNames: ['Ear', 'Human Ear'] },
  { slug: 'nose', query: 'nose', preferNames: ['Nose', 'Human Nose'] },
  { slug: 'mouth', query: 'mouth', preferNames: ['Mouth', 'Lips', 'Smiling Mouth'] },
  { slug: 'hand', query: 'hand', preferNames: ['Hand', 'Waving Hand', 'Open Hand'] },
  { slug: 'foot', query: 'foot', preferNames: ['Foot'] },
  { slug: 'tooth', query: 'tooth', preferNames: ['Tooth'] },
  { slug: 'heart', query: 'red heart', preferNames: ['Red Heart', 'Heart'] },
  { slug: 'father', query: 'father', preferNames: ['Father', 'Dad', 'Man'], strictExact: true },
  { slug: 'mother', query: 'mother', preferNames: ['Mother', 'Mom', 'Woman'], strictExact: true },
  { slug: 'boy', query: 'boy', preferNames: ['Boy'], strictExact: true },
  { slug: 'girl', query: 'girl', preferNames: ['Girl'], strictExact: true },
  { slug: 'grandpa', query: 'grandfather', preferNames: ['Grandfather', 'Grandpa', 'Old Man'], strictExact: true },
  { slug: 'grandma', query: 'grandmother', preferNames: ['Grandmother', 'Grandma', 'Old Woman'], strictExact: true },
  { slug: 'baby', query: 'baby', preferNames: ['Baby'], strictExact: true },
  { slug: 'king', query: 'king', preferNames: ['King'], strictExact: true },

  // === Nature (16) ===
  { slug: 'sun', query: 'sun', preferNames: ['Sun'] },
  { slug: 'moon', query: 'crescent moon', preferNames: ['Crescent Moon', 'Moon', 'Full Moon'] },
  { slug: 'star', query: 'star', preferNames: ['Star', 'Gold Star'] },
  { slug: 'cloud', query: 'cloud', preferNames: ['Cloud', 'White Cloud'] },
  { slug: 'rain', query: 'rain cloud', preferNames: ['Rain Cloud', 'Cloud with Rain', 'Rain'] },
  { slug: 'snow', query: 'snowflake', preferNames: ['Snowflake'] },
  { slug: 'wind', query: 'wind', preferNames: ['Wind', 'Wind Gust', 'Wind Face'] },
  { slug: 'tree', query: 'tree', preferNames: ['Tree', 'Deciduous Tree'] },
  { slug: 'flower', query: 'flower', preferNames: ['Flower', 'Daisy', 'Blossom', 'Sunflower'] },
  { slug: 'leaf', query: 'leaf', preferNames: ['Leaf', 'Green Leaf'] },
  { slug: 'mountain', query: 'mountain', preferNames: ['Mountain', 'Snow-Capped Mountain'] },
  { slug: 'river', query: 'river', preferNames: ['River'] },
  { slug: 'wave', query: 'ocean wave', preferNames: ['Ocean Wave', 'Water Wave', 'Wave'] },
  { slug: 'fire', query: 'fire', preferNames: ['Fire', 'Campfire', 'Flame'] },
  { slug: 'rainbow', query: 'rainbow', preferNames: ['Rainbow'] },
  { slug: 'earth', query: 'planet earth', preferNames: ['Planet Earth', 'Earth'] },

  // === Colors (strict paint bucket check — falls back to glossy 3D paint buckets if not a true paint bucket!) ===
  { slug: 'red', query: 'red paint bucket', preferNames: ['Red Paint Bucket', 'Red Paint Can'], strictExact: true },
  { slug: 'blue', query: 'blue paint bucket', preferNames: ['Blue Paint Bucket', 'Blue Paint Can'], strictExact: true },
  { slug: 'yellow', query: 'yellow paint bucket', preferNames: ['Yellow Paint Bucket', 'Yellow Paint Can'], strictExact: true },
  { slug: 'green', query: 'green paint bucket', preferNames: ['Green Paint Bucket', 'Green Paint Can'], strictExact: true },
  { slug: 'purple', query: 'purple paint bucket', preferNames: ['Purple Paint Bucket', 'Purple Paint Can'], strictExact: true },
  { slug: 'orange', query: 'orange paint bucket', preferNames: ['Orange Paint Bucket', 'Orange Paint Can'], strictExact: true },
  { slug: 'pink', query: 'pink paint bucket', preferNames: ['Pink Paint Bucket', 'Pink Paint Can'], strictExact: true },
  { slug: 'black', query: 'black paint bucket', preferNames: ['Black Paint Bucket', 'Black Paint Can'], strictExact: true },
  { slug: 'white', query: 'white paint bucket', preferNames: ['White Paint Bucket', 'White Paint Can'], strictExact: true },

  // === Numbers (strict numeral check — falls back to glossy 3D gold numerals if not an exact numeral!) ===
  { slug: 'one', query: 'number 1', preferNames: ['Number 1', 'Number One', '1'], strictExact: true },
  { slug: 'two', query: 'number 2', preferNames: ['Number 2', 'Number Two', '2'], strictExact: true },
  { slug: 'three', query: 'number 3', preferNames: ['Number 3', 'Number Three', '3'], strictExact: true },
  { slug: 'four', query: 'number 4', preferNames: ['Number 4', 'Number Four', '4'], strictExact: true },
  { slug: 'five', query: 'number 5', preferNames: ['Number 5', 'Number Five', '5'], strictExact: true },
  { slug: 'ten', query: 'number 10', preferNames: ['Number 10', 'Number Ten', '10'], strictExact: true },
  { slug: 'hundred', query: 'number 100', preferNames: ['Number 100', '100', 'Hundred Points'], strictExact: true },
];

const BAD_WORDS = /zombie|skull|robot|cyber|pixel|tattoo|costume|statue|box|cage|dead|ghost|skeleton|monster|evil|angry|broken|rotten|poison|plush|lego|origami|neon|sign|neon|logo|card|game|chess/i;

async function searchThiings(query) {
  const url =
    'https://www.thiings.co/api/trpc/object.searchItems?batch=1&input=' +
    encodeURIComponent(JSON.stringify({ 0: { json: { query } } }));
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data?.[0]?.result?.data?.json ?? [];
}

function pickBest(spec, items) {
  if (!items || items.length === 0) return null;
  const preferLower = spec.preferNames.map((n) => n.toLowerCase());

  let best = null;
  let bestScore = -9999;

  for (const item of items) {
    if (!item?.fileId || !item?.name) continue;
    const nameL = item.name.trim().toLowerCase();
    const idL = String(item.id || '').toLowerCase();
    let score = 0;

    const exactIdx = preferLower.indexOf(nameL);
    if (exactIdx >= 0) score += 600 - exactIdx * 40;
    else if (idL === spec.slug || idL === spec.query.replace(/\s+/g, '-')) score += 450;
    else if (preferLower.some((p) => nameL.includes(p))) score += 160;
    else if (spec.strictExact) continue;

    // Prefer shorter/simpler canonical names ("Cat" over "Cat Wearing Sunglasses")
    score -= Math.max(0, nameL.length - 12) * 4;
    if (BAD_WORDS.test(nameL) && !BAD_WORDS.test(spec.query)) score -= 350;
    if (item.emoji) score += 45;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (spec.strictExact && bestScore < 200) return null;
  return best;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  let downloaded = 0;
  let skippedStrict = 0;
  const matchedLog = [];

  for (const spec of WORD_SPECS) {
    try {
      const items = await searchThiings(spec.query);
      const best = pickBest(spec, items);
      if (!best) {
        skippedStrict++;
        continue;
      }

      const imgUrl = `https://thiings-assets.com/i/${best.fileId}/320.avif`;
      const res = await fetch(imgUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 500) continue;

      await fs.writeFile(path.join(OUT_DIR, `${spec.slug}.avif`), buf);
      downloaded++;
      matchedLog.push(`${spec.slug} -> "${best.name}" (${best.id})`);
    } catch {
      // keep existing fallback
    }
    await sleep(SLEEP_MS);
  }

  console.log(`✅ Downloaded ${downloaded} / ${WORD_SPECS.length} thiings.co 3D icons (${skippedStrict} kept existing 3D fallback)`);
  console.log(matchedLog.slice(0, 24).join('\n'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
