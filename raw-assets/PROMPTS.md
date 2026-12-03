# 幻灵单词擂台 v2.0 · 统一画风 3D 美术资产 Prompt 清单

将任意工具（即梦 / Midjourney / Nano Banana / Gemini / OpenAI）生成的原图按下方**精确文件名**放入 `raw-assets/` 对应目录（`.png` / `.jpg` / `.webp` 均可），然后在项目根目录执行：

```bash
npm run process-assets
```

脚本会自动完成：**绿幕 / 洋红幕双阈值抗锯齿去背 + 边缘色溢消除 + 全身立绘 / 选人卡 / 头像三套裁切 + 4×4 词图切分 + WebP 压缩**，零代码改动即可热更新生效。

---

## 一、已完成的 3D 原画资产（无需重做）

- `raw-assets/ui/arena.jpg` — 3D 夜景武道斗兽场 ✅
- `raw-assets/ui/keyvisual.jpg` — 3D 首页主视觉 ✅
- `raw-assets/heroes/leo.jpg` — 烈狮 LEO（5.5 头身 3D 绿幕）✅
- `raw-assets/word-sheets/body-family.jpg` — 身体和家人 4×4 3D 粘土词图 ✅

---

## 二、3D 立体金属 Logo（1 张）

### `raw-assets/ui/logo.png`（16:9 横图，纯黑底 `#000000`）
> A wide 16:9 3D metallic arcade fighting game title logo isolated cleanly on a 100% pure solid black (#000000) background with zero scenery and clean sharp edges. Top main bold forged gold-and-flame beveled 3D metallic Chinese typography reading "幻灵单词擂台" with subtle warm orange rim highlights and dark bronze outer bevel. Directly underneath in sleek glowing silver-cyan beveled 3D arcade block letters reading "SPIRIT WORD ARENA". Centered horizontally with generous pure black margin on all sides.

---

## 三、剩余 5 套 4×4 小学 3D 粘土词图（每张 1:1 正方形，纯白底 `#FFFFFF`）

**通用后缀（拼在每套末尾）**：
> Strict 4 rows by 4 columns uniform grid of 16 equal-sized square cells on a 100% pure solid white (#FFFFFF) background. NO grid lines, NO borders, NO frames, NO text labels. Pixar / glossy 3D clay toy rendering style with soft studio lighting and generous white margin inside every cell.

1. **`raw-assets/word-sheets/animals.png`**
   - Row 1: orange cat, golden puppy dog, orange striped tiger, cute grey elephant
   - Row 2: giant panda, white bunny rabbit, blue songbird, bright orange goldfish
   - Row 3: brown monkey, golden lion with mane, yellow duck, green frog
   - Row 4: brown bear, pink pig, black-and-white cow, chestnut brown horse
2. **`raw-assets/word-sheets/colors-numbers.png`**
   - Row 1: silver paint bucket overflowing with bright RED paint, BLUE paint, YELLOW paint, GREEN paint
   - Row 2: silver paint bucket overflowing with bright PURPLE paint, ORANGE paint, PINK paint, glossy BLACK paint
   - Row 3: silver paint bucket overflowing with pure WHITE paint, glossy 3D gold numeral "1", numeral "2", numeral "3"
   - Row 4: glossy 3D gold numeral "4", numeral "5", numeral "10", numeral "100"
3. **`raw-assets/word-sheets/food.png`**
   - Row 1: shiny red apple, yellow banana bunch, purple grape bunch, red-and-green watermelon slice
   - Row 2: red strawberry, pink-orange peach, golden loaf of bread, frosted birthday cake with candle
   - Row 3: blue-and-white milk carton, whole/fried egg, white bowl of white rice, steaming bowl of ramen noodles with chopsticks
   - Row 4: pepperoni pizza slice, cheeseburger, swirl ice cream cone, tall glass of orange juice with straw
4. **`raw-assets/word-sheets/school.png`**
   - Row 1: closed blue hardcover book, blue pen, yellow sharpened wooden pencil, wooden ruler
   - Row 2: pink-and-blue eraser, colorful kids school backpack, wooden school desk, wooden classroom chair
   - Row 3: green classroom blackboard on wooden frame, round analog wall clock, desktop computer monitor with keyboard, silver-and-red scissors
   - Row 4: blue-and-green globe on stand, colorful wax crayon, spiral notebook, gold trophy cup
5. **`raw-assets/word-sheets/nature.png`**
   - Row 1: golden sun with rays, glowing crescent moon, shiny five-point gold star, fluffy white cloud
   - Row 2: rain cloud with blue raindrops, sparkling ice-blue snowflake, swirling cyan wind gust with two leaves, lush leafy tree
   - Row 3: blooming pink daisy flower, single vibrant green leaf, snow-capped mountain peak, winding blue river
   - Row 4: curling turquoise ocean wave, glowing orange campfire flame, colorful rainbow arc, planet Earth globe

---

## 四、剩余 14 位 5.5 头身 3D 幻灵格斗家（每张 1:1 正方形）

**炙阳 / 极寒 / 疾电 / 星机 11 位通用底图规则（纯绿幕 `#00FF00`）**：
> Square 1:1 full-body 3D CGI stylized fighting game character sprite in Pixar / Brawl Stars / Kung Fu Panda quality. Athletic 5.5-head-tall heroic teenage martial-arts fighter proportions (NOT chibi), sculpted fur and fabric folds, crisp rim lighting, full body from head to boots completely visible in a dynamic 3/4 combat ready stance facing RIGHT. Isolated on a 100% flat uniform solid neon chroma-key green background (#00FF00) with ZERO ground shadow, ZERO floor reflection, ZERO text, and NO green color anywhere on the character.

**青灵流 3 位通用底图规则（纯洋红幕 `#FF00FF`，避开绿色衣服/竹剑）**：
> 同上，仅将背景改为：Isolated on a 100% flat uniform solid neon chroma-key MAGENTA background (#FF00FF) with ZERO ground shadow, ZERO text, and NO pink/magenta/purple color anywhere on the character.

### Phase A 剩余 4 位流派招牌英雄（优先补齐）
1. **`raw-assets/heroes/yuki.png`**（极寒 · 纯绿幕 `#00FF00`）：Sleek anthropomorphic silver-white arctic fox lancer wearing tailored deep-navy and silver martial tunic with flowing ice-blue scarf, agile frost boots, gripping a glowing translucent ice-crystal spear diagonally.
2. **`raw-assets/heroes/shiba.png`**（疾电 · 纯绿幕 `#00FF00`）：Agile anthropomorphic orange-and-cream Shiba Inu cyber ninja wearing charcoal-and-gold shinobi tactical outfit, glowing electric yellow scarf, dual crackling lightning kunai daggers.
3. **`raw-assets/heroes/rocket.png`**（星机 · 纯绿幕 `#00FF00`）：Clever anthropomorphic raccoon star-mechanic wearing sleek violet-and-titanium sci-fi armored jacket with brass goggles on forehead, holding a compact glowing purple plasma rail-cannon.
4. **`raw-assets/heroes/bamboo.png`**（青灵 · **纯洋红幕 `#FF00FF`**）：Heroic athletic anthropomorphic giant panda swordsman wearing crisp emerald-green and cream eastern martial-arts robes with bamboo straw hat slung on back, wielding a glowing jade bamboo sword.

### Phase B 其余 10 位幻灵英雄
5. **`raw-assets/heroes/ember.png`**（炙阳 · 绿幕）：Agile anthropomorphic crimson fox swordsman with flame-tipped fluffy tail, red-and-gold eastern martial tunic, dual glowing fire-forged katana blades.
6. **`raw-assets/heroes/blaze.png`**（炙阳 · 绿幕）：Sleek anthropomorphic crimson falcon striker with fiery orange wing feathers, dark obsidian-and-gold flight armor, glowing solar gauntlets, aviator visor goggles.
7. **`raw-assets/heroes/pingo.png`**（极寒 · 绿幕）：Charismatic athletic anthropomorphic emperor penguin knight in glossy glacier-blue and white armor plating, wielding a massive frosted ice kite shield and snow lance.
8. **`raw-assets/heroes/koda.png`**（极寒 · 绿幕）：Mighty heroic anthropomorphic polar bear brawler wearing fur-lined cobalt-blue frost armor, hoisting a gigantic crystalline glacier warhammer over one shoulder.
9. **`raw-assets/heroes/nyx.png`**（疾电 · 绿幕）：Stylish sleek anthropomorphic black panther guitarist wearing electric-yellow and midnight-navy streetwear jacket, glowing neon yellow star visor glasses, wielding a high-voltage electric battle guitar.
10. **`raw-assets/heroes/bolt.png`**（疾电 · 绿幕）：Hyper-fast athletic anthropomorphic white-and-gold cyber rabbit fighter with long ears tipped in glowing yellow lightning, sleek yellow-and-black track armor, magnetic coil turbo gauntlets.
11. **`raw-assets/heroes/aegis.png`**（星机 · 绿幕）：Sturdy heroic anthropomorphic armored turtle guardian with futuristic violet-and-silver hexagonal energy shell, heavy mechanical power gauntlets with glowing purple energy barrier discs.
12. **`raw-assets/heroes/chip.png`**（星机 · 绿幕）：Nimble athletic anthropomorphic cyber monkey tech-fighter wearing violet-and-white futuristic streetwear hoodie, glowing holographic purple visor, robotic tail tip, two hovering purple mini drones.
13. **`raw-assets/heroes/flora.png`**（青灵 · **洋红幕 `#FF00FF`**）：Graceful heroic anthropomorphic woodland fawn/deer spirit mage with sprouting golden-green leaf antlers, lush emerald-and-amber botanical martial tunic, holding a glowing golden-leaf wooden staff.
14. **`raw-assets/heroes/zephyr.png`**（青灵 · **洋红幕 `#FF00FF`**）：Sharp cool anthropomorphic great horned owl ranger wearing dark forest-green and tan leather scout cloak, holding twin glowing emerald wind-feather fan blades.
