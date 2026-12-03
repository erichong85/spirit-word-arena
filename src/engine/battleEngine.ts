import { FACTIONS } from '../data/factions';
import { getHeroById } from '../data/heroes';
import type {
  BattleEvent,
  BattleState,
  MatchConfig,
  MatchLength,
  PlayerBattleState,
  WordItem,
} from '../data/types';

export const MATCH_HP: Record<MatchLength, number> = {
  short: 1200,
  standard: 2000,
  long: 3000,
};

export const COMBO_DAMAGE_LADDER = [100, 150, 220] as const;
export const WRONG_OPPONENT_HEAL = 100;
export const FAIR_SUPER_DAMAGE = 300;
export const SUPER_MAX_ENERGY = 3;
export const INITIAL_SHIELDS = 1;
export const MAX_SHIELDS = 2;

export function createInitialBattleState(
  config: MatchConfig,
  overrideP2MaxHp?: number,
): BattleState {
  const p1Hero = getHeroById(config.p1HeroId);
  const p2Hero = getHeroById(config.p2HeroId);
  const baseHp = MATCH_HP[config.matchLength];
  const p2Hp = overrideP2MaxHp ?? baseHp;

  const makePlayer = (
    side: 0 | 1,
    heroId: string,
    name: string,
    isAi: boolean,
    maxHp: number,
  ): PlayerBattleState => {
    const hero = getHeroById(heroId);
    return {
      side,
      name: name.trim() || (side === 0 ? hero.nameZh : hero.nameZh),
      heroId: hero.id,
      faction: hero.faction,
      isAi,
      hp: maxHp,
      maxHp,
      shields: INITIAL_SHIELDS,
      maxShields: MAX_SHIELDS,
      energy: 0,
      maxEnergy: SUPER_MAX_ENERGY,
      combo: 0,
      maxCombo: 0,
      comboProtected: false,
      correctCount: 0,
      totalCount: 0,
      totalDamage: 0,
      frozenUntil: 0,
      missedWords: {},
      recoveredWords: {},
    };
  };

  return {
    status: 'running',
    winner: null,
    startedAt: Date.now(),
    elapsedMs: 0,
    skillMode: config.skillMode,
    players: [
      makePlayer(
        0,
        p1Hero.id,
        config.p1Name || p1Hero.nameZh,
        false,
        baseHp,
      ),
      makePlayer(
        1,
        p2Hero.id,
        config.p2Name || p2Hero.nameZh,
        config.opponentMode === 'ai' || Boolean(config.campaignStage),
        p2Hp,
      ),
    ],
  };
}

export function getComboDamage(combo: number): number {
  const idx = Math.max(0, Math.min(COMBO_DAMAGE_LADDER.length - 1, combo - 1));
  return COMBO_DAMAGE_LADDER[idx];
}

export function applyAnswerResult(
  state: BattleState,
  side: 0 | 1,
  isCorrect: boolean,
  word: WordItem,
): { nextState: BattleState; events: BattleEvent[] } {
  if (state.status !== 'running') {
    return { nextState: state, events: [] };
  }

  const enemySide: 0 | 1 = side === 0 ? 1 : 0;
  const players: [PlayerBattleState, PlayerBattleState] = [
    clonePlayer(state.players[0]),
    clonePlayer(state.players[1]),
  ];
  const actor = players[side];
  const target = players[enemySide];
  const events: BattleEvent[] = [];

  actor.totalCount += 1;

  if (isCorrect) {
    actor.correctCount += 1;
    actor.combo += 1;
    actor.maxCombo = Math.max(actor.maxCombo, actor.combo);
    actor.comboProtected = false;
    actor.energy = Math.min(actor.maxEnergy, actor.energy + 1);

    // Track recovery of previously missed word
    const key = word.en.toLowerCase();
    if (actor.missedWords[key]) {
      actor.recoveredWords[key] = true;
    }

    const dmg = getComboDamage(actor.combo);
    const nextHp = target.hp - dmg;

    if (nextHp <= 0 && target.shields > 0) {
      // Last-stand shield triggers: survive at 1 HP
      const actualDmg = Math.max(0, target.hp - 1);
      target.shields -= 1;
      target.hp = 1;
      actor.totalDamage += actualDmg;
      events.push({
        type: 'hit',
        actor: side,
        target: enemySide,
        amount: dmg,
        combo: actor.combo,
        faction: actor.faction,
        heroId: actor.heroId,
        word,
      });
      events.push({
        type: 'guard',
        actor: enemySide,
        target: enemySide,
        faction: target.faction,
      });
    } else {
      const actualDmg = Math.min(target.hp, dmg);
      target.hp = Math.max(0, nextHp);
      actor.totalDamage += actualDmg;
      events.push({
        type: 'hit',
        actor: side,
        target: enemySide,
        amount: dmg,
        combo: actor.combo,
        faction: actor.faction,
        heroId: actor.heroId,
        word,
      });
    }
  } else {
    // Wrong answer or timeout
    if (actor.comboProtected) {
      actor.comboProtected = false;
    } else {
      actor.combo = 0;
    }
    const key = word.en.toLowerCase();
    actor.missedWords[key] = word;

    const heal = Math.min(target.maxHp - target.hp, WRONG_OPPONENT_HEAL);
    target.hp = Math.min(target.maxHp, target.hp + WRONG_OPPONENT_HEAL);
    events.push({
      type: 'miss',
      actor: side,
      target: enemySide,
      amount: heal,
      word,
    });
  }

  let status: BattleState['status'] = state.status;
  let winner: BattleState['winner'] = state.winner;
  if (target.hp <= 0) {
    status = 'finished';
    winner = side;
    events.push({ type: 'ko', actor: side, target: enemySide });
  }

  return {
    nextState: {
      ...state,
      status,
      winner,
      players,
    },
    events,
  };
}

export function triggerSuperSkill(
  state: BattleState,
  side: 0 | 1,
  nowMs: number = Date.now(),
): { nextState: BattleState; events: BattleEvent[] } {
  if (state.status !== 'running') {
    return { nextState: state, events: [] };
  }

  const enemySide: 0 | 1 = side === 0 ? 1 : 0;
  const players: [PlayerBattleState, PlayerBattleState] = [
    clonePlayer(state.players[0]),
    clonePlayer(state.players[1]),
  ];
  const actor = players[side];
  const target = players[enemySide];

  if (actor.energy < actor.maxEnergy) {
    return { nextState: state, events: [] };
  }

  actor.energy = 0;
  const events: BattleEvent[] = [];
  const factionInfo = FACTIONS[actor.faction];
  const isFactionMode = state.skillMode === 'faction';

  const superDmg = isFactionMode
    ? factionInfo.ultimateDamage
    : FAIR_SUPER_DAMAGE;

  // Ultimates bypass last-stand shield (prevents stall & matches original engine)
  const actualDmg = Math.min(target.hp, superDmg);
  target.hp = Math.max(0, target.hp - superDmg);
  actor.totalDamage += actualDmg;

  events.push({
    type: 'super',
    actor: side,
    target: enemySide,
    amount: superDmg,
    faction: actor.faction,
    heroId: actor.heroId,
  });

  if (isFactionMode) {
    if (factionInfo.freezeMs && target.hp > 0) {
      target.frozenUntil = Math.max(target.frozenUntil, nowMs + factionInfo.freezeMs);
      events.push({
        type: 'freeze',
        actor: side,
        target: enemySide,
        amount: factionInfo.freezeMs,
        faction: actor.faction,
      });
    }
    if (factionInfo.refundEnergy) {
      actor.energy = Math.min(actor.maxEnergy, actor.energy + factionInfo.refundEnergy);
      actor.comboProtected = true;
      events.push({
        type: 'energy_refund',
        actor: side,
        target: side,
        amount: factionInfo.refundEnergy,
        faction: actor.faction,
      });
    }
    if (factionInfo.shieldBonus) {
      const gained = Math.min(actor.maxShields - actor.shields, factionInfo.shieldBonus);
      actor.shields = Math.min(actor.maxShields, actor.shields + factionInfo.shieldBonus);
      if (gained > 0) {
        events.push({
          type: 'shield_up',
          actor: side,
          target: side,
          amount: gained,
          faction: actor.faction,
        });
      }
    }
    if (factionInfo.healAmount) {
      const healed = Math.min(actor.maxHp - actor.hp, factionInfo.healAmount);
      actor.hp = Math.min(actor.maxHp, actor.hp + factionInfo.healAmount);
      if (healed > 0) {
        events.push({
          type: 'heal',
          actor: side,
          target: side,
          amount: healed,
          faction: actor.faction,
        });
      }
    }
  }

  let status: BattleState['status'] = state.status;
  let winner: BattleState['winner'] = state.winner;
  if (target.hp <= 0) {
    status = 'finished';
    winner = side;
    events.push({ type: 'ko', actor: side, target: enemySide });
  }

  return {
    nextState: {
      ...state,
      status,
      winner,
      players,
    },
    events,
  };
}

export function calculateCampaignStars(player: PlayerBattleState, won: boolean): number {
  if (!won) return 0;
  const accuracy =
    player.totalCount > 0 ? player.correctCount / player.totalCount : 1;
  const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 0;
  if (accuracy >= 0.9 && hpRatio >= 0.5) return 3;
  if (accuracy >= 0.8) return 2;
  return 1;
}

export function getAccuracyPercent(player: PlayerBattleState): number {
  if (player.totalCount === 0) return 100;
  return Math.round((player.correctCount / player.totalCount) * 100);
}

function clonePlayer(p: PlayerBattleState): PlayerBattleState {
  return {
    ...p,
    missedWords: { ...p.missedWords },
    recoveredWords: { ...p.recoveredWords },
  };
}
