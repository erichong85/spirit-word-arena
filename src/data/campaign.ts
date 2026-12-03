import type { CampaignStage, FactionId } from './types';
import { getHeroesByFaction } from './heroes';

// Page 1..5 map to the 5 Dojos in escalating thematic order
const PAGE_FACTIONS: FactionId[] = [
  'verdant',
  'frost',
  'volt',
  'mecha',
  'solar',
];

const RANK_TITLES = [
  '见习弟子',
  '初阶学徒',
  '道馆新秀',
  '中阶武者',
  '精锐护法',
  '高阶战将',
  '秘传弟子',
  '流派精英',
  '首席大师兄',
  '流派总教头',
];

export const CAMPAIGN_STAGES: CampaignStage[] = Array.from(
  { length: 50 },
  (_, index) => {
    const stage = index + 1;
    const page = Math.floor(index / 10) + 1;
    const posInPage = index % 10; // 0..9
    const isBoss = posInPage === 9;
    const faction = PAGE_FACTIONS[page - 1];
    const factionHeroes = getHeroesByFaction(faction);
    const hero = factionHeroes[posInPage % factionHeroes.length];

    // Linear accuracy ramp from 0.45 (Lv1) to 0.93 (Lv50), Boss gets +0.08 capped at 0.99
    const t = index / 49;
    const baseAcc = 0.45 + t * 0.48;
    const accuracy = Math.min(0.99, Number((baseAcc + (isBoss ? 0.08 : 0)).toFixed(2)));

    // Think time scales faster at higher levels; Boss thinks 25% faster
    const baseMinDelay = Math.round(3500 - t * 2300);
    const baseMaxDelay = Math.round(5600 - t * 3400);
    const speedFactor = isBoss ? 0.75 : 1;
    const minDelayMs = Math.max(850, Math.round(baseMinDelay * speedFactor));
    const maxDelayMs = Math.max(minDelayMs + 450, Math.round(baseMaxDelay * speedFactor));
    const superDelayMs = Math.max(260, Math.round((800 - t * 500) * speedFactor));

    // HP scales gently from 1200 to 2400; Boss gets +25%
    const baseHp = 1200 + Math.floor(index / 5) * 120;
    const maxHp = isBoss ? Math.round(baseHp * 1.25) : baseHp;

    return {
      stage,
      page,
      faction,
      heroId: hero.id,
      opponentTitle: `${RANK_TITLES[posInPage]} · ${hero.nameZh}`,
      isBoss,
      maxHp,
      accuracy,
      minDelayMs,
      maxDelayMs,
      superDelayMs,
    };
  },
);

export function getCampaignStage(stage: number): CampaignStage {
  return CAMPAIGN_STAGES[Math.max(0, Math.min(49, stage - 1))];
}
