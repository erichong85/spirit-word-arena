import { describe, expect, it } from 'vitest';
import {
  applyAnswerResult,
  calculateCampaignStars,
  createInitialBattleState,
  triggerSuperSkill,
} from '../battleEngine';
import { DEFAULT_CONFIG } from '../storage';
import type { MatchConfig, WordItem } from '../../data/types';

const SAMPLE_WORD: WordItem = { en: 'tiger', zh: '老虎' };

function makeConfig(overrides: Partial<MatchConfig> = {}): MatchConfig {
  return {
    ...DEFAULT_CONFIG,
    matchLength: 'short', // 1200 HP
    p1HeroId: 'leo', // solar
    p2HeroId: 'yuki', // frost
    skillMode: 'faction',
    opponentMode: 'pvp',
    ...overrides,
  };
}

describe('battleEngine', () => {
  it('applies combo damage ladder 100 -> 150 -> 220 and builds energy to 3', () => {
    let state = createInitialBattleState(makeConfig());
    const r1 = applyAnswerResult(state, 0, true, SAMPLE_WORD);
    expect(r1.nextState.players[1].hp).toBe(1100);
    expect(r1.nextState.players[0].combo).toBe(1);
    expect(r1.nextState.players[0].energy).toBe(1);

    const r2 = applyAnswerResult(r1.nextState, 0, true, SAMPLE_WORD);
    expect(r2.nextState.players[1].hp).toBe(950);
    expect(r2.nextState.players[0].combo).toBe(2);
    expect(r2.nextState.players[0].energy).toBe(2);

    const r3 = applyAnswerResult(r2.nextState, 0, true, SAMPLE_WORD);
    expect(r3.nextState.players[1].hp).toBe(730);
    expect(r3.nextState.players[0].combo).toBe(3);
    expect(r3.nextState.players[0].energy).toBe(3);
  });

  it('heals opponent +100 on wrong answer capped at maxHp and records missed word', () => {
    let state = createInitialBattleState(makeConfig());
    state = applyAnswerResult(state, 0, true, SAMPLE_WORD).nextState; // P2 HP = 1100
    const res = applyAnswerResult(state, 0, false, SAMPLE_WORD);
    expect(res.nextState.players[1].hp).toBe(1200);
    expect(res.nextState.players[0].combo).toBe(0);
    expect(res.nextState.players[0].missedWords['tiger']).toBeDefined();

    // Recovering word marks it recovered
    const rec = applyAnswerResult(res.nextState, 0, true, SAMPLE_WORD);
    expect(rec.nextState.players[0].recoveredWords['tiger']).toBe(true);
  });

  it('triggers last-stand shield at 1 HP on lethal normal hit, but super bypasses shield', () => {
    let state = createInitialBattleState(makeConfig());
    state.players[1].hp = 50;
    state.players[1].shields = 1;

    const normalHit = applyAnswerResult(state, 0, true, SAMPLE_WORD);
    expect(normalHit.nextState.players[1].hp).toBe(1);
    expect(normalHit.nextState.players[1].shields).toBe(0);
    expect(normalHit.nextState.status).toBe('running');
    expect(normalHit.events.some((e) => e.type === 'guard')).toBe(true);

    // Super bypasses shield
    let superState = createInitialBattleState(makeConfig());
    superState.players[0].energy = 3;
    superState.players[1].hp = 200;
    superState.players[1].shields = 1;
    const superRes = triggerSuperSkill(superState, 0);
    expect(superRes.nextState.players[1].hp).toBe(0);
    expect(superRes.nextState.status).toBe('finished');
    expect(superRes.nextState.winner).toBe(0);
  });

  it('executes distinct 5-faction ultimates vs fair mode flat 300 damage', () => {
    // Solar: 340 dmg
    const solar = createInitialBattleState(makeConfig({ p1HeroId: 'leo', skillMode: 'faction' }));
    solar.players[0].energy = 3;
    expect(triggerSuperSkill(solar, 0).nextState.players[1].hp).toBe(1200 - 340);

    // Frost: 260 dmg + 1500ms freeze
    const frost = createInitialBattleState(makeConfig({ p1HeroId: 'yuki', skillMode: 'faction' }));
    frost.players[0].energy = 3;
    const frostRes = triggerSuperSkill(frost, 0, 10_000);
    expect(frostRes.nextState.players[1].hp).toBe(1200 - 260);
    expect(frostRes.nextState.players[1].frozenUntil).toBe(11_500);

    // Volt: 250 dmg + refund 1 energy + comboProtected
    const volt = createInitialBattleState(makeConfig({ p1HeroId: 'shiba', skillMode: 'faction' }));
    volt.players[0].energy = 3;
    const voltRes = triggerSuperSkill(volt, 0);
    expect(voltRes.nextState.players[1].hp).toBe(1200 - 250);
    expect(voltRes.nextState.players[0].energy).toBe(1);
    expect(voltRes.nextState.players[0].comboProtected).toBe(true);

    // Mecha: 240 dmg + shield +1 (up to 2)
    const mecha = createInitialBattleState(makeConfig({ p1HeroId: 'rocket', skillMode: 'faction' }));
    mecha.players[0].energy = 3;
    const mechaRes = triggerSuperSkill(mecha, 0);
    expect(mechaRes.nextState.players[1].hp).toBe(1200 - 240);
    expect(mechaRes.nextState.players[0].shields).toBe(2);

    // Verdant: 240 dmg + heal 120
    const verdant = createInitialBattleState(makeConfig({ p1HeroId: 'bamboo', skillMode: 'faction' }));
    verdant.players[0].energy = 3;
    verdant.players[0].hp = 900;
    const verdantRes = triggerSuperSkill(verdant, 0);
    expect(verdantRes.nextState.players[1].hp).toBe(1200 - 240);
    expect(verdantRes.nextState.players[0].hp).toBe(1020);

    // Fair mode: flat 300 dmg, no freeze
    const fair = createInitialBattleState(makeConfig({ p1HeroId: 'yuki', skillMode: 'fair' }));
    fair.players[0].energy = 3;
    const fairRes = triggerSuperSkill(fair, 0, 10_000);
    expect(fairRes.nextState.players[1].hp).toBe(900);
    expect(fairRes.nextState.players[1].frozenUntil).toBe(0);
  });

  it('computes campaign 1-3 star rating accurately', () => {
    const base = createInitialBattleState(makeConfig()).players[0];
    expect(calculateCampaignStars({ ...base, correctCount: 9, totalCount: 10, hp: 700 }, true)).toBe(3);
    expect(calculateCampaignStars({ ...base, correctCount: 8, totalCount: 10, hp: 900 }, true)).toBe(2);
    expect(calculateCampaignStars({ ...base, correctCount: 9, totalCount: 10, hp: 400 }, true)).toBe(2);
    expect(calculateCampaignStars({ ...base, correctCount: 6, totalCount: 10, hp: 900 }, true)).toBe(1);
    expect(calculateCampaignStars({ ...base, correctCount: 10, totalCount: 10, hp: 1000 }, false)).toBe(0);
  });
});
