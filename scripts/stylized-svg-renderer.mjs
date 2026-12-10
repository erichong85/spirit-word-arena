/**
 * High-craft 2.5D stylized vector-to-WebP illustration renderer for:
 * - 15 original Spirit Dojo anthropomorphic animal martial artists
 * - Moonlit Spirit Martial-Arts Colosseum arena & splash keyvisual
 * - Glossy 2.5D elementary vocabulary picture cards (fallback for sheets not yet AI-generated)
 */

const FACTION_PALETTES = {
  solar: { main: '#ff5a36', light: '#ffb03a', dark: '#8c1d00', glow: '#ffd23f', bg: '#2c0b04' },
  frost: { main: '#2fc8ff', light: '#b8f1ff', dark: '#0b3d70', glow: '#7ce3ff', bg: '#051c36' },
  volt: { main: '#ffd23f', light: '#fff4a8', dark: '#8a5300', glow: '#ffe96b', bg: '#261a02' },
  mecha: { main: '#a78bff', light: '#e2d8ff', dark: '#3b1c8c', glow: '#c8b6ff', bg: '#180c3b' },
  verdant: { main: '#4cd964', light: '#c9ffb8', dark: '#0f5c26', glow: '#82f598', bg: '#072411' },
};

const HERO_SPECS = {
  leo: {
    faction: 'solar', species: 'lion', fur: '#f59e0b', furLight: '#fde68a', furDark: '#b45309',
    outfit: '#dc2626', trim: '#ffd23f', weapon: 'gloves', eye: '#fbbf24',
  },
  ember: {
    faction: 'solar', species: 'fox', fur: '#ea580c', furLight: '#fed7aa', furDark: '#9a3412',
    outfit: '#991b1b', trim: '#fbbf24', weapon: 'katana', eye: '#fde047',
  },
  blaze: {
    faction: 'solar', species: 'falcon', fur: '#dc2626', furLight: '#fca5a5', furDark: '#7f1d1d',
    outfit: '#1e293b', trim: '#f97316', weapon: 'wings', eye: '#facc15',
  },
  yuki: {
    faction: 'frost', species: 'fox', fur: '#f1f5f9', furLight: '#ffffff', furDark: '#94a3b8',
    outfit: '#1d4ed8', trim: '#38bdf8', weapon: 'spear', eye: '#38bdf8',
  },
  pingo: {
    faction: 'frost', species: 'penguin', fur: '#1e293b', furLight: '#f8fafc', furDark: '#0f172a',
    outfit: '#0284c7', trim: '#bae6fd', weapon: 'shield', eye: '#38bdf8',
  },
  koda: {
    faction: 'frost', species: 'bear', fur: '#e2e8f0', furLight: '#ffffff', furDark: '#94a3b8',
    outfit: '#1e40af', trim: '#7dd3fc', weapon: 'hammer', eye: '#60a5fa',
  },
  shiba: {
    faction: 'volt', species: 'shiba', fur: '#f59e0b', furLight: '#fef3c7', furDark: '#b45309',
    outfit: '#18181b', trim: '#ffd23f', weapon: 'kunai', eye: '#facc15',
  },
  nyx: {
    faction: 'volt', species: 'cat', fur: '#27272a', furLight: '#52525b', furDark: '#09090b',
    outfit: '#1e1b4b', trim: '#ffd23f', weapon: 'guitar', eye: '#fde047',
  },
  bolt: {
    faction: 'volt', species: 'rabbit', fur: '#f8fafc', furLight: '#ffffff', furDark: '#cbd5e1',
    outfit: '#0f172a', trim: '#facc15', weapon: 'gauntlets', eye: '#facc15',
  },
  rocket: {
    faction: 'mecha', species: 'raccoon', fur: '#64748b', furLight: '#cbd5e1', furDark: '#334155',
    outfit: '#5b21b6', trim: '#c4b5fd', weapon: 'cannon', eye: '#c084fc',
  },
  aegis: {
    faction: 'mecha', species: 'turtle', fur: '#475569', furLight: '#94a3b8', furDark: '#1e293b',
    outfit: '#4c1d95', trim: '#a78bff', weapon: 'aegis', eye: '#a78bff',
  },
  chip: {
    faction: 'mecha', species: 'monkey', fur: '#92400e', furLight: '#fde68a', furDark: '#451a03',
    outfit: '#6d28d9', trim: '#e2d8ff', weapon: 'drone', eye: '#c084fc',
  },
  bamboo: {
    faction: 'verdant', species: 'panda', fur: '#f8fafc', furLight: '#ffffff', furDark: '#1e293b',
    outfit: '#15803d', trim: '#bbf7d0', weapon: 'bamboo_sword', eye: '#4ade80',
  },
  flora: {
    faction: 'verdant', species: 'deer', fur: '#d97706', furLight: '#fde68a', furDark: '#92400e',
    outfit: '#166534', trim: '#86efac', weapon: 'staff', eye: '#4ade80',
  },
  zephyr: {
    faction: 'verdant', species: 'owl', fur: '#78350f', furLight: '#fef3c7', furDark: '#451a03',
    outfit: '#14532d', trim: '#4cd964', weapon: 'fans', eye: '#a3e635',
  },
};

function renderHeadDetails(spec) {
  const { species, fur, furLight, furDark, eye, trim } = spec;
  let ears = '';
  let face = '';

  if (species === 'lion') {
    ears = `
      <g fill="url(#maneGrad)">
        ${Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const cx = 320 + Math.cos(a) * 102;
          const cy = 195 + Math.sin(a) * 96;
          return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="40"/>`;
        }).join('')}
      </g>
      <circle cx="248" cy="126" r="24" fill="${fur}" stroke="${furDark}" stroke-width="5"/>
      <circle cx="392" cy="126" r="24" fill="${fur}" stroke="${furDark}" stroke-width="5"/>
      <circle cx="248" cy="126" r="12" fill="${furLight}"/>
      <circle cx="392" cy="126" r="12" fill="${furLight}"/>
    `;
    face = `
      <ellipse cx="328" cy="222" rx="44" ry="30" fill="${furLight}"/>
      <polygon points="316,208 342,208 329,224" fill="#7c2d12"/>
      <path d="M306,232 Q329,248 352,230" fill="none" stroke="#451a03" stroke-width="6" stroke-linecap="round"/>
    `;
  } else if (species === 'fox' || species === 'shiba') {
    ears = `
      <polygon points="236,162 214,64 294,126" fill="${fur}" stroke="${furDark}" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="244,146 230,86 280,126" fill="${furLight}"/>
      <polygon points="404,162 428,64 348,126" fill="${fur}" stroke="${furDark}" stroke-width="6" stroke-linejoin="round"/>
      <polygon points="396,146 410,86 362,126" fill="${furLight}"/>
    `;
    face = `
      <path d="M244,205 Q275,248 326,246 Q378,248 402,205 Q364,218 326,214 Q286,218 244,205 Z" fill="${furLight}"/>
      <polygon points="318,212 340,212 329,225" fill="#0f172a"/>
      <path d="M312,232 Q329,244 348,230" fill="none" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (species === 'rabbit') {
    ears = `
      <ellipse cx="274" cy="78" rx="22" ry="74" transform="rotate(-14 274 78)" fill="${fur}" stroke="${furDark}" stroke-width="6"/>
      <ellipse cx="274" cy="82" rx="11" ry="52" transform="rotate(-14 274 82)" fill="${trim}"/>
      <ellipse cx="366" cy="76" rx="22" ry="74" transform="rotate(16 366 76)" fill="${fur}" stroke="${furDark}" stroke-width="6"/>
      <ellipse cx="366" cy="80" rx="11" ry="52" transform="rotate(16 366 80)" fill="${trim}"/>
    `;
    face = `
      <ellipse cx="328" cy="224" rx="34" ry="22" fill="#ffffff"/>
      <polygon points="320,214 336,214 328,224" fill="#f43f5e"/>
      <path d="M314,232 Q328,244 344,232" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (species === 'cat') {
    ears = `
      <polygon points="244,158 232,78 300,126" fill="${fur}" stroke="${trim}" stroke-width="5"/>
      <polygon points="396,158 410,78 342,126" fill="${fur}" stroke="${trim}" stroke-width="5"/>
      <!-- Star sunglasses -->
      <rect x="260" y="170" width="54" height="30" rx="8" fill="${trim}" opacity="0.92"/>
      <rect x="330" y="170" width="54" height="30" rx="8" fill="${trim}" opacity="0.92"/>
      <line x1="314" y1="184" x2="330" y2="184" stroke="${trim}" stroke-width="6"/>
    `;
    face = `
      <polygon points="320,212 336,212 328,222" fill="#f472b6"/>
      <path d="M308,230 Q328,245 348,228" fill="none" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (species === 'penguin' || species === 'falcon' || species === 'owl') {
    const crest =
      species === 'owl'
        ? `<polygon points="244,148 222,86 286,124" fill="${furDark}"/><polygon points="396,148 418,86 354,124" fill="${furDark}"/>`
        : species === 'falcon'
          ? `<polygon points="270,118 322,62 350,116" fill="#ff5a36"/><polygon points="294,116 346,72 372,122" fill="#ffd23f"/>`
          : `<path d="M250,145 Q320,98 390,145" fill="none" stroke="#bae6fd" stroke-width="10" stroke-linecap="round"/>`;
    ears = crest;
    face = `
      <ellipse cx="324" cy="206" rx="64" ry="52" fill="${furLight}" opacity="${species === 'penguin' ? '0.96' : '0.45'}"/>
      <polygon points="306,204 352,216 312,236" fill="#f59e0b" stroke="#92400e" stroke-width="4" stroke-linejoin="round"/>
    `;
  } else if (species === 'panda') {
    ears = `
      <circle cx="246" cy="126" r="28" fill="#0f172a"/>
      <circle cx="394" cy="126" r="28" fill="#0f172a"/>
    `;
    face = `
      <ellipse cx="288" cy="188" rx="28" ry="22" transform="rotate(-18 288 188)" fill="#0f172a"/>
      <ellipse cx="362" cy="188" rx="28" ry="22" transform="rotate(18 362 188)" fill="#0f172a"/>
      <ellipse cx="326" cy="218" rx="14" ry="9" fill="#0f172a"/>
      <path d="M308,234 Q326,248 346,232" fill="none" stroke="#0f172a" stroke-width="5" stroke-linecap="round"/>
    `;
  } else if (species === 'deer') {
    ears = `
      <path d="M276,120 C260,72 224,62 214,38 M252,82 L276,58 M240,70 L218,74" fill="none" stroke="#92400e" stroke-width="10" stroke-linecap="round"/>
      <path d="M364,120 C380,72 416,62 426,38 M388,82 L364,58 M400,70 L422,74" fill="none" stroke="#92400e" stroke-width="10" stroke-linecap="round"/>
      <circle cx="216" cy="38" r="12" fill="#4cd964"/>
      <circle cx="426" cy="38" r="12" fill="#4cd964"/>
      <circle cx="276" cy="56" r="9" fill="#a3e635"/>
      <circle cx="364" cy="56" r="9" fill="#a3e635"/>
    `;
    face = `
      <ellipse cx="328" cy="222" rx="34" ry="24" fill="${furLight}"/>
      <ellipse cx="328" cy="214" rx="12" ry="8" fill="#451a03"/>
      <path d="M312,232 Q328,244 346,232" fill="none" stroke="#451a03" stroke-width="5" stroke-linecap="round"/>
    `;
  } else {
    // bear, raccoon, turtle, monkey
    ears =
      species === 'turtle'
        ? `<path d="M244,174 Q320,148 396,174" fill="none" stroke="${trim}" stroke-width="14" stroke-linecap="round"/>`
        : `<circle cx="248" cy="132" r="26" fill="${fur}" stroke="${furDark}" stroke-width="5"/>
           <circle cx="392" cy="132" r="26" fill="${fur}" stroke="${furDark}" stroke-width="5"/>
           <circle cx="248" cy="132" r="13" fill="${furLight}"/>
           <circle cx="392" cy="132" r="13" fill="${furLight}"/>`;
    const mask =
      species === 'raccoon'
        ? `<rect x="252" y="168" width="144" height="34" rx="16" fill="#1e293b" opacity="0.88"/>`
        : '';
    face = `
      ${mask}
      <ellipse cx="328" cy="222" rx="38" ry="26" fill="${furLight}"/>
      <ellipse cx="328" cy="212" rx="13" ry="9" fill="#0f172a"/>
      <path d="M310,232 Q328,246 348,230" fill="none" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>
    `;
  }

  const eyes =
    species === 'cat'
      ? ''
      : `
      <g>
        <ellipse cx="290" cy="186" rx="16" ry="19" fill="#0f172a"/>
        <ellipse cx="292" cy="184" rx="10" ry="12" fill="${eye}"/>
        <circle cx="296" cy="179" r="5" fill="#ffffff"/>
        <ellipse cx="360" cy="186" rx="16" ry="19" fill="#0f172a"/>
        <ellipse cx="362" cy="184" rx="10" ry="12" fill="${eye}"/>
        <circle cx="366" cy="179" r="5" fill="#ffffff"/>
        <path d="M270,164 L308,172" stroke="#0f172a" stroke-width="6" stroke-linecap="round"/>
        <path d="M380,164 L342,172" stroke="#0f172a" stroke-width="6" stroke-linecap="round"/>
      </g>
    `;

  return { ears, face, eyes };
}

function renderWeapon(spec, pal) {
  const w = spec.weapon;
  if (w === 'gloves' || w === 'gauntlets') {
    return `
      <g filter="url(#glowFx)">
        <circle cx="468" cy="346" r="54" fill="${pal.main}" stroke="#fff" stroke-width="6"/>
        <circle cx="456" cy="332" r="22" fill="${pal.light}" opacity="0.7"/>
        <circle cx="192" cy="368" r="44" fill="${pal.main}" stroke="#fff" stroke-width="5"/>
      </g>
    `;
  }
  if (w === 'spear' || w === 'staff') {
    return `
      <g>
        <line x1="210" y1="530" x2="510" y2="120" stroke="#e2e8f0" stroke-width="14" stroke-linecap="round"/>
        <polygon points="510,120 554,60 492,94 468,148" fill="${pal.main}" stroke="#fff" stroke-width="5" filter="url(#glowFx)"/>
      </g>
    `;
  }
  if (w === 'katana' || w === 'bamboo_sword' || w === 'kunai') {
    return `
      <g filter="url(#glowFx)">
        <path d="M412,350 L562,150 L542,134 L394,332 Z" fill="${pal.light}" stroke="${pal.main}" stroke-width="6"/>
        <rect x="380" y="330" width="44" height="16" rx="6" transform="rotate(38 402 338)" fill="#ffd23f"/>
      </g>
    `;
  }
  if (w === 'shield' || w === 'aegis') {
    return `
      <g filter="url(#glowFx)">
        <path d="M410,270 L526,294 L506,434 L446,476 L396,424 Z" fill="${pal.main}" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>
        <polygon points="462,324 490,368 462,412 434,368" fill="${pal.light}"/>
      </g>
    `;
  }
  if (w === 'hammer') {
    return `
      <g>
        <line x1="390" y1="390" x2="515" y2="175" stroke="#cbd5e1" stroke-width="16" stroke-linecap="round"/>
        <rect x="448" y="110" width="128" height="84" rx="18" transform="rotate(28 512 152)" fill="${pal.main}" stroke="#fff" stroke-width="6" filter="url(#glowFx)"/>
      </g>
    `;
  }
  if (w === 'guitar') {
    return `
      <g>
        <line x1="250" y1="395" x2="525" y2="235" stroke="#fde047" stroke-width="18" stroke-linecap="round"/>
        <polygon points="210,360 326,330 342,438 228,458" fill="${pal.main}" stroke="#fff" stroke-width="6" filter="url(#glowFx)"/>
        <circle cx="282" cy="396" r="18" fill="#0f172a"/>
      </g>
    `;
  }
  if (w === 'cannon') {
    return `
      <g filter="url(#glowFx)">
        <rect x="372" y="290" width="176" height="72" rx="20" fill="#312e81" stroke="${pal.light}" stroke-width="6"/>
        <circle cx="536" cy="326" r="28" fill="${pal.main}" stroke="#fff" stroke-width="5"/>
      </g>
    `;
  }
  // wings / drone / fans
  return `
    <g filter="url(#glowFx)">
      <path d="M404,352 Q515,240 562,334 Q504,404 404,368 Z" fill="${pal.main}" stroke="${pal.light}" stroke-width="6"/>
      <circle cx="514" cy="214" r="28" fill="${pal.light}" stroke="${pal.main}" stroke-width="6"/>
    </g>
  `;
}

export function buildHeroSvg(heroId) {
  const spec = HERO_SPECS[heroId] ?? HERO_SPECS.leo;
  const pal = FACTION_PALETTES[spec.faction];
  const { ears, face, eyes } = renderHeadDetails(spec);
  const weapon = renderWeapon(spec, pal);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
    <defs>
      <radialGradient id="aura" cx="50%" cy="54%" r="48%">
        <stop offset="0%" stop-color="${pal.glow}" stop-opacity="0.55"/>
        <stop offset="65%" stop-color="${pal.main}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="${pal.main}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${spec.outfit}"/>
        <stop offset="100%" stop-color="${pal.dark}"/>
      </linearGradient>
      <linearGradient id="headGrad" x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stop-color="${spec.furLight}"/>
        <stop offset="45%" stop-color="${spec.fur}"/>
        <stop offset="100%" stop-color="${spec.furDark}"/>
      </linearGradient>
      <linearGradient id="maneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffd23f"/>
        <stop offset="50%" stop-color="#ff5a36"/>
        <stop offset="100%" stop-color="#b91c1c"/>
      </linearGradient>
      <filter id="glowFx" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="6" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <!-- Energy Aura -->
    <circle cx="320" cy="340" r="250" fill="url(#aura)"/>

    <!-- Flowing martial scarf / cape -->
    <path d="M250,275 C170,295 110,260 88,336 C140,368 200,356 266,338 Z" fill="${pal.main}" stroke="${pal.light}" stroke-width="5"/>

    <!-- Legs & Sporty Boots -->
    <g>
      <rect x="242" y="438" width="54" height="106" rx="24" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
      <rect x="342" y="438" width="54" height="106" rx="24" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
      <!-- Boots -->
      <path d="M226,534 Q266,516 306,538 L314,578 Q262,592 216,574 Z" fill="${pal.main}" stroke="#fff" stroke-width="5"/>
      <path d="M332,538 Q376,516 420,538 L428,578 Q378,592 330,576 Z" fill="${pal.main}" stroke="#fff" stroke-width="5"/>
    </g>

    <!-- Torso / Martial Tunic -->
    <path d="M224,284 Q320,256 416,284 L402,456 Q320,478 238,456 Z" fill="url(#bodyGrad)" stroke="#0f172a" stroke-width="7"/>
    <!-- Chest V-Trim & Belt -->
    <path d="M270,282 L320,358 L370,282" fill="none" stroke="${spec.trim}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="234" y="406" width="172" height="28" rx="10" fill="${spec.trim}" stroke="#0f172a" stroke-width="5"/>
    <circle cx="320" cy="420" r="18" fill="${pal.main}" stroke="#fff" stroke-width="4"/>

    <!-- Arms -->
    <path d="M236,304 Q188,332 194,376" fill="none" stroke="${spec.fur}" stroke-width="34" stroke-linecap="round"/>
    <path d="M404,304 Q456,318 462,354" fill="none" stroke="${spec.fur}" stroke-width="34" stroke-linecap="round"/>

    <!-- Ears / Antlers / Mane -->
    ${ears}

    <!-- Head Sphere -->
    <ellipse cx="322" cy="196" rx="92" ry="84" fill="url(#headGrad)" stroke="#0f172a" stroke-width="7"/>
    <!-- Specular Rim Highlight -->
    <path d="M254,148 Q318,116 382,146" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity="0.45"/>

    <!-- Face & Heroic Eyes -->
    ${face}
    ${eyes}

    <!-- Signature Weapon -->
    ${weapon}
  </svg>`;
}

export function buildArenaSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#05091d"/>
        <stop offset="48%" stop-color="#132258"/>
        <stop offset="100%" stop-color="#090e26"/>
      </linearGradient>
      <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff8d6" stop-opacity="1"/>
        <stop offset="35%" stop-color="#fde68a" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="leftTorch" cx="0%" cy="50%" r="70%">
        <stop offset="0%" stop-color="#ff5a36" stop-opacity="0.58"/>
        <stop offset="100%" stop-color="#ff5a36" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="rightTorch" cx="100%" cy="50%" r="70%">
        <stop offset="0%" stop-color="#2fc8ff" stop-opacity="0.58"/>
        <stop offset="100%" stop-color="#2fc8ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1d2d6b"/>
        <stop offset="35%" stop-color="#0d173d"/>
        <stop offset="100%" stop-color="#040714"/>
      </linearGradient>
    </defs>

    <rect width="1920" height="1080" fill="url(#sky)"/>
    <rect width="1920" height="720" fill="url(#leftTorch)"/>
    <rect width="1920" height="720" fill="url(#rightTorch)"/>

    <!-- Starfield -->
    <g fill="#fff">
      ${Array.from({ length: 65 }, (_, i) => {
        const x = (i * 197 + 83) % 1900;
        const y = (i * 89 + 29) % 420;
        const r = (i % 3) + 1;
        return `<circle cx="${x}" cy="${y}" r="${r}" opacity="${(0.35 + (i % 5) * 0.13).toFixed(2)}"/>`;
      }).join('')}
    </g>

    <!-- Full Moon -->
    <circle cx="1180" cy="210" r="190" fill="url(#moonGlow)"/>
    <circle cx="1180" cy="210" r="68" fill="#fffbeb"/>

    <!-- Distant Illuminated Martial Castle / Temple -->
    <g fill="#16214c" stroke="#3b5199" stroke-width="3">
      <polygon points="820,470 960,210 1100,470"/>
      <rect x="860" y="340" width="200" height="150"/>
      <polygon points="730,470 810,290 890,470"/>
      <polygon points="1030,470 1110,290 1190,470"/>
      <rect x="640" y="420" width="640" height="80" rx="8"/>
    </g>
    <!-- Glowing temple windows -->
    <g fill="#ffd23f">
      <rect x="945" y="365" width="30" height="54" rx="14"/>
      <rect x="890" y="385" width="20" height="36" rx="8"/>
      <rect x="1010" y="385" width="20" height="36" rx="8"/>
      <rect x="795" y="395" width="24" height="40" rx="8"/>
      <rect x="1100" y="395" width="24" height="40" rx="8"/>
    </g>

    <!-- Colosseum Curved Stands -->
    <path d="M0,330 Q480,455 960,460 Q1440,455 1920,330 L1920,565 L0,565 Z" fill="#0f183d"/>
    <path d="M0,395 Q480,490 960,495 Q1440,490 1920,395" fill="none" stroke="#ffd23f" stroke-width="4" opacity="0.45"/>

    <!-- Left Solar Pillars & Banner -->
    <rect x="70" y="210" width="76" height="340" fill="#1e2956" stroke="#ff8a4c" stroke-width="3"/>
    <polygon points="175,245 275,245 275,445 225,485 175,445" fill="#d9381e" stroke="#ffd23f" stroke-width="5"/>
    <polygon points="225,310 250,350 225,390 200,350" fill="none" stroke="#ffd23f" stroke-width="5"/>

    <!-- Right Frost Pillars & Banner -->
    <rect x="1774" y="210" width="76" height="340" fill="#1e2956" stroke="#38bdf8" stroke-width="3"/>
    <polygon points="1645,245 1745,245 1745,445 1695,485 1645,445" fill="#0b6bcb" stroke="#7dd3fc" stroke-width="5"/>
    <polygon points="1695,310 1720,350 1695,390 1670,350" fill="none" stroke="#b8f1ff" stroke-width="5"/>

    <!-- Arena Stone Floor & Glowing Rings -->
    <rect x="0" y="530" width="1920" height="550" fill="url(#floorGrad)"/>
    <ellipse cx="960" cy="615" rx="790" ry="118" fill="none" stroke="#ffd23f" stroke-width="5" opacity="0.45"/>
    <ellipse cx="960" cy="615" rx="460" ry="68" fill="none" stroke="#7dd3fc" stroke-width="4" opacity="0.38"/>
    <line x1="960" y1="530" x2="960" y2="750" stroke="#ffffff" stroke-width="2" opacity="0.16"/>
  </svg>`;
}

// High-craft illustrated SVG icons for the 96 elementary picture words (used when AI sheet isn't present)
const COLOR_BUCKETS = {
  red: '#ef4444', blue: '#3b82f6', yellow: '#facc15', green: '#22c55e',
  purple: '#a855f7', orange: '#f97316', pink: '#ec4899', black: '#1f2937', white: '#f8fafc',
};

const NUMERALS = {
  one: '1', two: '2', three: '3', four: '4', five: '5', ten: '10', hundred: '100',
};

const EMOJI_ART_MAP = {
  cat: { bg: '#fff3e0', fg: '#fb923c', glyph: '🐱' },
  dog: { bg: '#fef3c7', fg: '#f59e0b', glyph: '🐶' },
  tiger: { bg: '#ffedd5', fg: '#ea580c', glyph: '🐯' },
  elephant: { bg: '#e0f2fe', fg: '#64748b', glyph: '🐘' },
  panda: { bg: '#f1f5f9', fg: '#0f172a', glyph: '🐼' },
  rabbit: { bg: '#fce7f3', fg: '#f472b6', glyph: '🐰' },
  bird: { bg: '#e0f2fe', fg: '#0284c7', glyph: '🐦' },
  fish: { bg: '#ffedd5', fg: '#f97316', glyph: '🐠' },
  monkey: { bg: '#fef3c7', fg: '#92400e', glyph: '🐵' },
  lion: { bg: '#fef9c3', fg: '#d97706', glyph: '🦁' },
  duck: { bg: '#fef9c3', fg: '#eab308', glyph: '🦆' },
  frog: { bg: '#dcfce7', fg: '#16a34a', glyph: '🐸' },
  bear: { bg: '#fef3c7', fg: '#78350f', glyph: '🐻' },
  pig: { bg: '#fce7f3', fg: '#ec4899', glyph: '🐷' },
  cow: { bg: '#f1f5f9', fg: '#334155', glyph: '🐮' },
  horse: { bg: '#ffedd5', fg: '#9a3412', glyph: '🐴' },
  apple: { bg: '#fee2e2', fg: '#dc2626', glyph: '🍎' },
  banana: { bg: '#fef9c3', fg: '#eab308', glyph: '🍌' },
  grape: { bg: '#f3e8ff', fg: '#9333ea', glyph: '🍇' },
  watermelon: { bg: '#dcfce7', fg: '#16a34a', glyph: '🍉' },
  strawberry: { bg: '#ffe4e6', fg: '#e11d48', glyph: '🍓' },
  peach: { bg: '#ffedd5', fg: '#fb923c', glyph: '🍑' },
  bread: { bg: '#fef3c7', fg: '#d97706', glyph: '🍞' },
  cake: { bg: '#fce7f3', fg: '#ec4899', glyph: '🎂' },
  milk: { bg: '#e0f2fe', fg: '#0284c7', glyph: '🥛' },
  egg: { bg: '#fef9c3', fg: '#ca8a04', glyph: '🥚' },
  rice: { bg: '#f1f5f9', fg: '#475569', glyph: '🍚' },
  noodle: { bg: '#ffedd5', fg: '#ea580c', glyph: '🍜' },
  pizza: { bg: '#fef3c7', fg: '#d97706', glyph: '🍕' },
  hamburger: { bg: '#ffedd5', fg: '#b45309', glyph: '🍔' },
  'ice-cream': { bg: '#fce7f3', fg: '#ec4899', glyph: '🍦' },
  juice: { bg: '#ffedd5', fg: '#f97316', glyph: '🧃' },
  book: { bg: '#dbeafe', fg: '#2563eb', glyph: '📘' },
  pen: { bg: '#e0e7ff', fg: '#4f46e5', glyph: '🖊️' },
  pencil: { bg: '#fef9c3', fg: '#ca8a04', glyph: '✏️' },
  ruler: { bg: '#fef3c7', fg: '#b45309', glyph: '📏' },
  eraser: { bg: '#fce7f3', fg: '#db2777', glyph: '🧽' },
  bag: { bg: '#fee2e2', fg: '#dc2626', glyph: '🎒' },
  desk: { bg: '#fef3c7', fg: '#92400e', glyph: '🏫' },
  chair: { bg: '#ffedd5', fg: '#9a3412', glyph: '🪑' },
  blackboard: { bg: '#dcfce7', fg: '#15803d', glyph: '🟩' },
  clock: { bg: '#e0f2fe', fg: '#0284c7', glyph: '🕒' },
  computer: { bg: '#e0e7ff', fg: '#3730a3', glyph: '🖥️' },
  scissors: { bg: '#fee2e2', fg: '#dc2626', glyph: '✂️' },
  globe: { bg: '#dbeafe', fg: '#1d4ed8', glyph: '🌍' },
  crayon: { bg: '#ffe4e6', fg: '#e11d48', glyph: '🖍️' },
  notebook: { bg: '#f3e8ff', fg: '#7e22ce', glyph: '📓' },
  trophy: { bg: '#fef9c3', fg: '#ca8a04', glyph: '🏆' },
  sun: { bg: '#fef9c3', fg: '#f59e0b', glyph: '☀️' },
  moon: { bg: '#e0e7ff', fg: '#4338ca', glyph: '🌙' },
  star: { bg: '#fef9c3', fg: '#eab308', glyph: '⭐' },
  cloud: { bg: '#e0f2fe', fg: '#38bdf8', glyph: '☁️' },
  rain: { bg: '#dbeafe', fg: '#2563eb', glyph: '🌧️' },
  snow: { bg: '#e0f2fe', fg: '#0284c7', glyph: '❄️' },
  wind: { bg: '#ecfeff', fg: '#0891b2', glyph: '🌬️' },
  tree: { bg: '#dcfce7', fg: '#15803d', glyph: '🌳' },
  flower: { bg: '#fce7f3', fg: '#db2777', glyph: '🌸' },
  leaf: { bg: '#dcfce7', fg: '#16a34a', glyph: '🍃' },
  mountain: { bg: '#e0f2fe', fg: '#475569', glyph: '🏔️' },
  river: { bg: '#dbeafe', fg: '#0284c7', glyph: '🏞️' },
  wave: { bg: '#cffafe', fg: '#0284c7', glyph: '🌊' },
  fire: { bg: '#ffedd5', fg: '#ea580c', glyph: '🔥' },
  rainbow: { bg: '#fce7f3', fg: '#ec4899', glyph: '🌈' },
  earth: { bg: '#dbeafe', fg: '#16a34a', glyph: '🌏' },
};

export function buildWordIconSvg(slug) {
  // 0. Glossy 3D pink-and-blue kids school eraser
  if (slug === 'eraser') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <defs>
        <linearGradient id="erPink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff85b3"/>
          <stop offset="100%" stop-color="#e11d74"/>
        </linearGradient>
        <linearGradient id="erBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#60a5fa"/>
          <stop offset="100%" stop-color="#1d4ed8"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" rx="32" fill="#ffffff"/>
      <g transform="rotate(-26 128 128)">
        <rect x="44" y="84" width="168" height="92" rx="18" fill="url(#erPink)" stroke="#9d174d" stroke-width="4"/>
        <rect x="134" y="84" width="78" height="92" rx="14" fill="url(#erBlue)" stroke="#1e3a8a" stroke-width="4"/>
        <rect x="124" y="84" width="18" height="92" fill="#f8fafc"/>
        <rect x="56" y="96" width="140" height="16" rx="8" fill="#ffffff" opacity="0.35"/>
      </g>
    </svg>`;
  }

  // 1. Glossy 3D Paint Bucket for Colors
  if (COLOR_BUCKETS[slug]) {
    const col = COLOR_BUCKETS[slug];
    const stroke = slug === 'white' ? '#94a3b8' : '#1e293b';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <rect width="256" height="256" rx="32" fill="#ffffff"/>
      <ellipse cx="128" cy="212" rx="68" ry="18" fill="${col}" opacity="0.85"/>
      <path d="M68,94 L82,202 Q128,220 174,202 L188,94 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="5"/>
      <path d="M66,92 C66,112 190,112 190,92 L182,126 C168,142 162,162 150,156 C138,150 134,126 116,136 C100,144 92,168 82,148 Z" fill="${col}" stroke="${stroke}" stroke-width="3"/>
      <ellipse cx="128" cy="92" rx="62" ry="20" fill="${col}" stroke="#64748b" stroke-width="5"/>
      <ellipse cx="114" cy="88" rx="22" ry="7" fill="#ffffff" opacity="0.45"/>
    </svg>`;
  }

  // 2. Glossy 3D Numeral Badge for Numbers
  if (NUMERALS[slug]) {
    const num = NUMERALS[slug];
    const fontSize = num.length >= 3 ? 96 : num.length === 2 ? 124 : 150;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      <defs>
        <linearGradient id="ng" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe26a"/>
          <stop offset="55%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#d97706"/>
        </linearGradient>
      </defs>
      <rect width="256" height="256" rx="32" fill="#ffffff"/>
      <circle cx="128" cy="128" r="102" fill="#eff6ff" stroke="#bfdbfe" stroke-width="6"/>
      <text x="128" y="136" text-anchor="middle" dominant-baseline="central" font-family="Impact, Arial Black, sans-serif" font-size="${fontSize}" font-weight="900" fill="url(#ng)" stroke="#78350f" stroke-width="8" paint-order="stroke">${num}</text>
    </svg>`;
  }

  // 3. Rich Illustrated Card (colored icon centered inside glossy badge)
  const art = EMOJI_ART_MAP[slug] ?? { bg: '#f1f5f9', fg: '#3b82f6', glyph: '✨' };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <defs>
      <radialGradient id="cardBg" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="${art.bg}"/>
      </radialGradient>
    </defs>
    <rect width="256" height="256" rx="32" fill="#ffffff"/>
    <circle cx="128" cy="128" r="102" fill="url(#cardBg)" stroke="${art.fg}" stroke-width="8" stroke-opacity="0.45"/>
    <text x="128" y="128" text-anchor="middle" dominant-baseline="central" fill="${art.fg}" font-family="Segoe UI Emoji, Segoe UI Symbol, sans-serif" font-size="122">${art.glyph}</text>
  </svg>`;
}
