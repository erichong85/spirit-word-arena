import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getCampaignStage } from '../data/campaign';
import { FACTIONS } from '../data/factions';
import { getHeroById } from '../data/heroes';
import type {
  BattleEvent,
  BattleState,
  MatchConfig,
  QuizOption,
  QuizQuestion,
  SaveData,
  WordItem,
} from '../data/types';
import { AI_TIER_MAP, sampleAiThinkTime } from '../engine/aiController';
import { audioEngine } from '../engine/audioEngine';
import {
  applyAnswerResult,
  calculateCampaignStars,
  createInitialBattleState,
  getAccuracyPercent,
  triggerSuperSkill,
} from '../engine/battleEngine';
import { FxCanvasController } from '../engine/fxCanvas';
import { PlayerQuestionDeck } from '../engine/questionGenerator';
import { QuizPanel } from '../components/QuizPanel';
import { SuperCutIn } from '../components/SuperCutIn';
import {
  IconHome,
  IconPause,
  IconRefresh,
  IconSnowflake,
  IconVolumeOn,
} from '../components/Icons';

interface BattleScreenProps {
  config: MatchConfig;
  words: WordItem[];
  listTitle: string;
  aiRecords: SaveData['aiRecords'];
  onMatchFinished: (result: {
    winner: 0 | 1;
    p1Missed: WordItem[];
    p1Recovered: string[];
    p2Missed: WordItem[];
    p2Recovered: string[];
    stars?: number;
    campaignStage?: number;
  }) => void;
  onRematch: () => void;
  onNextCampaignStage?: () => void;
  onChangeSetup: () => void;
  onBackHome: () => void;
}

interface FloatingCallout {
  id: number;
  side: 0 | 1;
  text: string;
  color: string;
}

const FEEDBACK_LOCK_MS = 650;

export const BattleScreen: React.FC<BattleScreenProps> = ({
  config,
  words,
  listTitle,
  aiRecords,
  onMatchFinished,
  onRematch,
  onNextCampaignStage,
  onChangeSetup,
  onBackHome,
}) => {
  const campaignInfo = config.campaignStage
    ? getCampaignStage(config.campaignStage)
    : null;

  const [battle, setBattle] = useState<BattleState>(() =>
    createInitialBattleState(config, campaignInfo?.maxHp),
  );
  const battleRef = useRef(battle);
  battleRef.current = battle;

  const decksRef = useRef<[PlayerQuestionDeck, PlayerQuestionDeck]>([
    new PlayerQuestionDeck(words),
    new PlayerQuestionDeck(words),
  ]);

  const [questions, setQuestions] = useState<[QuizQuestion, QuizQuestion]>(() => [
    decksRef.current[0].next(config.questionMode),
    decksRef.current[1].next(config.questionMode),
  ]);
  const questionsRef = useRef(questions);
  questionsRef.current = questions;

  const [locked, setLocked] = useState<[boolean, boolean]>([false, false]);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  const [feedbacks, setFeedbacks] = useState<
    [
      { selectedId?: string; isCorrect: boolean } | null,
      { selectedId?: string; isCorrect: boolean } | null,
    ]
  >([null, null]);

  const initialMs = config.timeLimitSec > 0 ? config.timeLimitSec * 1000 : 0;
  const [timers, setTimers] = useState<[number, number]>([initialMs, initialMs]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [trailHp, setTrailHp] = useState<[number, number]>([
    battle.players[0].hp,
    battle.players[1].hp,
  ]);
  const [fighterAnim, setFighterAnim] = useState<[string, string]>(['', '']);
  const [afterimage, setAfterimage] = useState<[number, number]>([0, 0]);
  const [shakeMode, setShakeMode] = useState<'none' | 'light' | 'heavy'>('none');
  const [cutIn, setCutIn] = useState<{ heroId: string; side: 0 | 1 } | null>(null);
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);
  const calloutSeq = useRef(0);
  const finishedReportedRef = useRef(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<FxCanvasController | null>(null);

  useEffect(() => {
    audioEngine.startBgm('battle');
    if (canvasRef.current) {
      const ctrl = new FxCanvasController(canvasRef.current);
      ctrl.start();
      fxRef.current = ctrl;
    }
    return () => {
      audioEngine.stopBgm();
      fxRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setTrailHp([battle.players[0].hp, battle.players[1].hp]);
    }, 320);
    return () => clearTimeout(t);
  }, [battle.players[0].hp, battle.players[1].hp]);

  const pushCallout = useCallback(
    (side: 0 | 1, text: string, color: string) => {
      const id = ++calloutSeq.current;
      setCallouts((prev) => [...prev, { id, side, text, color }]);
      setTimeout(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 960);
    },
    [],
  );

  const triggerFighterAnim = useCallback((side: 0 | 1, cls: string) => {
    setFighterAnim((prev) => {
      const next: [string, string] = [...prev];
      next[side] = cls;
      return next;
    });
    setTimeout(() => {
      setFighterAnim((prev) => {
        const next: [string, string] = [...prev];
        if (next[side] === cls) next[side] = '';
        return next;
      });
    }, 380);
  }, []);

  const triggerShake = useCallback((heavy = false) => {
    setShakeMode(heavy ? 'heavy' : 'light');
    setTimeout(() => setShakeMode('none'), heavy ? 490 : 330);
  }, []);

  const triggerAfterimage = useCallback((side: 0 | 1) => {
    const id = Date.now();
    setAfterimage((prev) => {
      const next: [number, number] = [...prev];
      next[side] = id;
      return next;
    });
    setTimeout(() => {
      setAfterimage((prev) => {
        const next: [number, number] = [...prev];
        if (next[side] === id) next[side] = 0;
        return next;
      });
    }, 390);
  }, []);

  const processEvents = useCallback(
    (events: BattleEvent[], nextState: BattleState) => {
      for (const ev of events) {
        if (ev.type === 'hit') {
          const combo = ev.combo ?? 1;
          audioEngine.playHit(combo);
          triggerAfterimage(ev.actor);
          triggerFighterAnim(
            ev.actor,
            ev.actor === 0 ? 'anim-dash-right' : 'anim-dash-left',
          );
          triggerFighterAnim(
            ev.target,
            ev.target === 0 ? 'anim-hit-left' : 'anim-hit-right',
          );
          if (ev.faction) {
            fxRef.current?.spawnAttack(ev.actor, ev.faction, false, combo);
          }
          pushCallout(ev.target, `-${ev.amount}`, combo >= 3 ? '#ffd23f' : '#ff5a36');
          if (combo >= 3) {
            pushCallout(ev.actor, `${combo}连击!`, '#ffd23f');
          }
          triggerShake(combo >= 3);
        } else if (ev.type === 'miss') {
          audioEngine.playMiss();
          pushCallout(ev.actor, 'MISS', '#ff4757');
          if ((ev.amount ?? 0) > 0) {
            fxRef.current?.spawnHeal(ev.target);
            pushCallout(ev.target, `+${ev.amount}`, '#4cd964');
          }
        } else if (ev.type === 'guard') {
          audioEngine.playGuard();
          pushCallout(ev.target, '护盾锁血!', '#a78bff');
        } else if (ev.type === 'super' && ev.heroId && ev.faction) {
          audioEngine.playSuper();
          setCutIn({ heroId: ev.heroId, side: ev.actor });
          setTimeout(() => setCutIn(null), 1150);
          triggerAfterimage(ev.actor);
          fxRef.current?.spawnAttack(ev.actor, ev.faction, true, 5);
          triggerFighterAnim(
            ev.actor,
            ev.actor === 0 ? 'anim-dash-right' : 'anim-dash-left',
          );
          triggerFighterAnim(
            ev.target,
            ev.target === 0 ? 'anim-hit-left' : 'anim-hit-right',
          );
          pushCallout(ev.target, `-${ev.amount}`, '#ffd23f');
          triggerShake(true);
        } else if (ev.type === 'freeze') {
          audioEngine.playFreeze();
          fxRef.current?.spawnFreeze(ev.target);
          pushCallout(ev.target, 'FREEZE!', '#2fc8ff');
        } else if (ev.type === 'heal') {
          audioEngine.playHeal();
          fxRef.current?.spawnHeal(ev.target);
          pushCallout(ev.target, `+${ev.amount}`, '#4cd964');
        } else if (ev.type === 'shield_up') {
          audioEngine.playGuard();
          pushCallout(ev.target, '+1 护盾', '#a78bff');
        } else if (ev.type === 'energy_refund') {
          pushCallout(ev.target, '+1 能量', '#ffd23f');
        } else if (ev.type === 'ko') {
          audioEngine.playKo();
          pushCallout(ev.target, 'K.O.!', '#ffd23f');
          triggerShake(true);
        }
      }

      if (
        nextState.status === 'finished' &&
        nextState.winner !== null &&
        !finishedReportedRef.current
      ) {
        finishedReportedRef.current = true;
        const p1 = nextState.players[0];
        const p2 = nextState.players[1];
        const stars = campaignInfo
          ? calculateCampaignStars(p1, nextState.winner === 0)
          : undefined;

        onMatchFinished({
          winner: nextState.winner,
          p1Missed: Object.values(p1.missedWords),
          p1Recovered: Object.keys(p1.recoveredWords),
          p2Missed: Object.values(p2.missedWords),
          p2Recovered: Object.keys(p2.recoveredWords),
          stars,
          campaignStage: config.campaignStage,
        });
      }
    },
    [
      campaignInfo,
      config.campaignStage,
      onMatchFinished,
      pushCallout,
      triggerAfterimage,
      triggerFighterAnim,
      triggerShake,
    ],
  );

  const dealNextQuestion = useCallback(
    (side: 0 | 1) => {
      const nextQ = decksRef.current[side].next(config.questionMode);
      setQuestions((prev) => {
        const arr: [QuizQuestion, QuizQuestion] = [...prev];
        arr[side] = nextQ;
        return arr;
      });
      setFeedbacks((prev) => {
        const arr: [
          { selectedId?: string; isCorrect: boolean } | null,
          { selectedId?: string; isCorrect: boolean } | null,
        ] = [...prev];
        arr[side] = null;
        return arr;
      });
      setLocked((prev) => {
        const arr: [boolean, boolean] = [...prev];
        arr[side] = false;
        return arr;
      });
      if (config.timeLimitSec > 0) {
        setTimers((prev) => {
          const arr: [number, number] = [...prev];
          arr[side] = config.timeLimitSec * 1000;
          return arr;
        });
      }
    },
    [config.questionMode, config.timeLimitSec],
  );

  const handleAnswer = useCallback(
    (side: 0 | 1, isCorrect: boolean, selectedId?: string) => {
      const curBattle = battleRef.current;
      if (curBattle.status !== 'running' || lockedRef.current[side]) return;
      if (curBattle.players[side].frozenUntil > Date.now()) return;

      const q = questionsRef.current[side];

      setLocked((prev) => {
        const arr: [boolean, boolean] = [...prev];
        arr[side] = true;
        return arr;
      });
      setFeedbacks((prev) => {
        const arr: [
          { selectedId?: string; isCorrect: boolean } | null,
          { selectedId?: string; isCorrect: boolean } | null,
        ] = [...prev];
        arr[side] = { selectedId, isCorrect };
        return arr;
      });

      if (!isCorrect) {
        decksRef.current[side].enqueueRetry(q.word);
      }

      if (config.ttsEnabled && !curBattle.players[side].isAi) {
        audioEngine.speakWord(q.word.en);
      }

      const { nextState, events } = applyAnswerResult(
        curBattle,
        side,
        isCorrect,
        q.word,
      );
      battleRef.current = nextState;
      setBattle(nextState);
      processEvents(events, nextState);

      if (nextState.status === 'running') {
        setTimeout(() => {
          if (battleRef.current.status === 'running') {
            dealNextQuestion(side);
          }
        }, FEEDBACK_LOCK_MS);
      }
    },
    [config.ttsEnabled, dealNextQuestion, processEvents],
  );

  const handleCastSuper = useCallback(
    (side: 0 | 1) => {
      const curBattle = battleRef.current;
      if (curBattle.status !== 'running') return;
      if (curBattle.players[side].frozenUntil > Date.now()) return;
      if (curBattle.players[side].energy < curBattle.players[side].maxEnergy) return;

      const { nextState, events } = triggerSuperSkill(curBattle, side, Date.now());
      battleRef.current = nextState;
      setBattle(nextState);
      processEvents(events, nextState);
    },
    [processEvents],
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      const cur = battleRef.current;
      if (cur.status !== 'running') return;
      const now = Date.now();
      setNowMs(now);

      if (config.timeLimitSec <= 0) return;

      setTimers((prev) => {
        const next: [number, number] = [...prev];
        for (const side of [0, 1] as const) {
          const p = cur.players[side];
          if (p.isAi || lockedRef.current[side] || p.frozenUntil > now) continue;
          next[side] = Math.max(0, prev[side] - 100);
          if (next[side] === 0 && prev[side] > 0) {
            setTimeout(() => handleAnswer(side, false), 0);
          }
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [config.timeLimitSec, handleAnswer]);

  useEffect(() => {
    if (!battle.players[1].isAi || battle.status !== 'running') return;

    const aiCfg = campaignInfo ?? AI_TIER_MAP[config.aiTier];

    if (battle.players[1].energy >= battle.players[1].maxEnergy) {
      const frozenRemain = Math.max(0, battle.players[1].frozenUntil - Date.now());
      const t = window.setTimeout(() => {
        if (battleRef.current.status === 'running') {
          handleCastSuper(1);
        }
      }, aiCfg.superDelayMs + frozenRemain);
      return () => clearTimeout(t);
    }

    if (locked[1]) return;

    const frozenRemain = Math.max(0, battle.players[1].frozenUntil - Date.now());
    const thinkMs = sampleAiThinkTime(aiCfg.minDelayMs, aiCfg.maxDelayMs);
    const t = window.setTimeout(() => {
      if (battleRef.current.status !== 'running' || lockedRef.current[1]) return;
      const willHit = Math.random() < aiCfg.accuracy;
      handleAnswer(1, willHit);
    }, thinkMs + frozenRemain);

    return () => clearTimeout(t);
  }, [
    battle.status,
    battle.players,
    campaignInfo,
    config.aiTier,
    handleAnswer,
    handleCastSuper,
    locked,
    questions[1].uid,
  ]);

  useEffect(() => {
    const p1Keys = ['a', 's', 'd', 'f'];
    const p2Keys = ['j', 'k', 'l', ';'];

    const onKeyDown = (e: KeyboardEvent) => {
      if (battleRef.current.status !== 'running') return;
      const k = e.key.toLowerCase();

      if (k === 'escape') {
        setBattle((prev) => ({
          ...prev,
          status: prev.status === 'running' ? 'paused' : 'running',
        }));
        return;
      }

      if (e.code === 'Space') {
        if (battleRef.current.players[0].energy >= battleRef.current.players[0].maxEnergy) {
          e.preventDefault();
          handleCastSuper(0);
        }
        return;
      }
      if (e.key === 'Enter' && !battleRef.current.players[1].isAi) {
        if (battleRef.current.players[1].energy >= battleRef.current.players[1].maxEnergy) {
          e.preventDefault();
          handleCastSuper(1);
        }
        return;
      }

      const q0 = questionsRef.current[0];
      const p1Idx = p1Keys.indexOf(k);
      if (p1Idx >= 0 && q0.kind !== 'spelling' && q0.options?.[p1Idx]) {
        e.preventDefault();
        const opt = q0.options[p1Idx];
        handleAnswer(0, opt.isCorrect, opt.id);
        return;
      }

      const q1 = questionsRef.current[1];
      const p2Idx = p2Keys.indexOf(k);
      if (
        p2Idx >= 0 &&
        !battleRef.current.players[1].isAi &&
        q1.kind !== 'spelling' &&
        q1.options?.[p2Idx]
      ) {
        e.preventDefault();
        const opt = q1.options[p2Idx];
        handleAnswer(1, opt.isCorrect, opt.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswer, handleCastSuper]);

  const p1 = battle.players[0];
  const p2 = battle.players[1];
  const p1Hero = getHeroById(p1.heroId);
  const p2Hero = getHeroById(p2.heroId);
  const p1Faction = FACTIONS[p1.faction];
  const p2Faction = FACTIONS[p2.faction];

  const p1FrozenMs = Math.max(0, p1.frozenUntil - nowMs);
  const p2FrozenMs = Math.max(0, p2.frozenUntil - nowMs);

  const modeBadge =
    config.questionMode === 'picture'
      ? '看图'
      : config.questionMode === 'spelling'
        ? '拼写'
        : config.questionMode === 'en2zh'
          ? '英选汉'
          : config.questionMode === 'zh2en'
            ? '汉选英'
            : config.questionMode === 'choice_mixed'
              ? '四选一'
              : '混合';

  const winnerPlayer =
    battle.winner !== null ? battle.players[battle.winner] : null;
  const campaignStars =
    campaignInfo && battle.status === 'finished'
      ? calculateCampaignStars(p1, battle.winner === 0)
      : 0;

  return (
    <div
      className={`battle-screen ${
        shakeMode === 'heavy'
          ? 'anim-heavy-impact'
          : shakeMode === 'light'
            ? 'anim-shake'
            : ''
      }`}
    >
      <img
        className="battle-bg"
        src="./assets/ui/arena.webp?v=2"
        alt="巴黎埃菲尔铁塔夜景擂台"
      />
      <div className="battle-bg-overlay" />
      <canvas
        ref={canvasRef}
        className="fx-canvas"
        width={1920}
        height={1080}
      />

      {/* TOP HUD */}
      <div className="battle-hud">
        <div className="hud-player left">
          <div className="hud-avatar-wrap p1">
            <img className="hud-avatar" src={p1Hero.avatar} alt={p1Hero.nameZh} />
          </div>
          <div className="hud-bars">
            <div className="hud-top-meta">
              <div className="hud-hero-label">
                <span className="hud-p-badge" style={{ color: 'var(--p1)' }}>
                  P1
                </span>
                <span className="hud-name">{p1.name}</span>
                <span style={{ fontSize: 15, color: p1Faction.secondaryColor }}>
                  {p1Hero.nameEn}
                </span>
              </div>
              <span className="hud-hp-num">
                {p1.hp} / {p1.maxHp}
              </span>
            </div>
            <div className="hp-track">
              <div
                className="hp-trail"
                style={{ width: `${(trailHp[0] / p1.maxHp) * 100}%` }}
              />
              <div
                className="hp-fill p1"
                style={{ width: `${(p1.hp / p1.maxHp) * 100}%` }}
              />
            </div>
            <div className="hud-sub-row">
              <span>
                护盾{' '}
                {Array.from({ length: p1.shields }).map((_, i) => (
                  <span key={i} style={{ color: '#a78bff' }}>
                    ◆
                  </span>
                ))}
                {p1.shields === 0 && <span style={{ opacity: 0.35 }}>◇</span>}
              </span>
              <span className="energy-pips">
                能量
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`energy-pip ${i < p1.energy ? 'filled' : ''}`}
                  />
                ))}
              </span>
              {p1.combo >= 2 && (
                <span key={p1.combo} className="combo-callout anim-combo-pop">
                  COMBO ×{p1.combo}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="hud-center">
          <div className="vs-hex">VS</div>
          <span className="hud-mode-tag">
            {campaignInfo ? `第 ${campaignInfo.stage} 关` : `${listTitle} · ${modeBadge}`}
          </span>
          <button
            type="button"
            className="pause-btn"
            title="暂停对战 (Esc)"
            aria-label="暂停对战"
            onClick={() => {
              audioEngine.playClick();
              setBattle((prev) => ({
                ...prev,
                status: prev.status === 'running' ? 'paused' : 'running',
              }));
            }}
          >
            <IconPause size={18} />
          </button>
        </div>

        <div className="hud-player right">
          <div className="hud-avatar-wrap p2">
            <img className="hud-avatar" src={p2Hero.avatar} alt={p2Hero.nameZh} />
          </div>
          <div className="hud-bars">
            <div className="hud-top-meta">
              <div className="hud-hero-label">
                <span className="hud-p-badge" style={{ color: 'var(--p2)' }}>
                  {p2.isAi ? 'AI' : 'P2'}
                </span>
                <span className="hud-name">{p2.name}</span>
                <span style={{ fontSize: 15, color: p2Faction.secondaryColor }}>
                  {p2Hero.nameEn}
                </span>
              </div>
              <span className="hud-hp-num">
                {p2.hp} / {p2.maxHp}
              </span>
            </div>
            <div className="hp-track">
              <div
                className="hp-trail"
                style={{ width: `${(trailHp[1] / p2.maxHp) * 100}%` }}
              />
              <div
                className="hp-fill p2"
                style={{ width: `${(p2.hp / p2.maxHp) * 100}%` }}
              />
            </div>
            <div className="hud-sub-row">
              <span>
                护盾{' '}
                {Array.from({ length: p2.shields }).map((_, i) => (
                  <span key={i} style={{ color: '#a78bff' }}>
                    ◆
                  </span>
                ))}
                {p2.shields === 0 && <span style={{ opacity: 0.35 }}>◇</span>}
              </span>
              <span className="energy-pips">
                能量
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`energy-pip ${i < p2.energy ? 'filled' : ''}`}
                  />
                ))}
              </span>
              {p2.combo >= 2 && (
                <span key={p2.combo} className="combo-callout anim-combo-pop">
                  COMBO ×{p2.combo}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ARENA FIGHTERS */}
      <div className="arena-fighters">
        <div className="fighter-slot">
          <div
            className="fighter-ring"
            style={{
              borderColor: p1Faction.primaryColor,
              boxShadow: `0 0 36px ${p1Faction.glowColor}`,
            }}
          />
          {p1FrozenMs > 0 && (
            <div className="fighter-frozen-badge">
              <IconSnowflake size={18} />
              <span>冰冻中</span>
            </div>
          )}
          {afterimage[0] > 0 && (
            <img
              key={afterimage[0]}
              className="fighter-sprite fighter-afterimage right"
              src={p1Hero.idle}
              alt=""
              style={{ filter: `drop-shadow(0 0 24px ${p1Faction.primaryColor}) brightness(1.8)` }}
            />
          )}
          <div className={p1.hp <= 0 ? 'anim-ko' : fighterAnim[0] || 'anim-breathe'}>
            <img className="fighter-sprite" src={p1Hero.idle} alt={p1Hero.nameZh} />
          </div>

          {p1.energy >= p1.maxEnergy && battle.status === 'running' && (
            <div className="super-btn-wrap left">
              <button
                type="button"
                className="super-cast-btn anim-super-pulse"
                onClick={() => handleCastSuper(0)}
              >
                <img src={p1Hero.avatar} alt={p1Hero.superZh} />
                <span>大招</span>
                <small>SPACE</small>
              </button>
            </div>
          )}

          {callouts
            .filter((c) => c.side === 0)
            .map((c) => (
              <div key={c.id} className="float-text" style={{ color: c.color }}>
                {c.text}
              </div>
            ))}
        </div>

        <div className="fighter-slot">
          <div
            className="fighter-ring"
            style={{
              borderColor: p2Faction.primaryColor,
              boxShadow: `0 0 36px ${p2Faction.glowColor}`,
            }}
          />
          {p2FrozenMs > 0 && (
            <div className="fighter-frozen-badge">
              <IconSnowflake size={18} />
              <span>冰冻中</span>
            </div>
          )}
          {afterimage[1] > 0 && (
            <img
              key={afterimage[1]}
              className="fighter-sprite flip fighter-afterimage left"
              src={p2Hero.idle}
              alt=""
              style={{ filter: `drop-shadow(0 0 24px ${p2Faction.primaryColor}) brightness(1.8)` }}
            />
          )}
          <div className={p2.hp <= 0 ? 'anim-ko' : fighterAnim[1] || 'anim-breathe'}>
            <img
              className="fighter-sprite flip"
              src={p2Hero.idle}
              alt={p2Hero.nameZh}
            />
          </div>

          {!p2.isAi &&
            p2.energy >= p2.maxEnergy &&
            battle.status === 'running' && (
              <div className="super-btn-wrap right">
                <button
                  type="button"
                  className="super-cast-btn anim-super-pulse"
                  onClick={() => handleCastSuper(1)}
                >
                  <img src={p2Hero.avatar} alt={p2Hero.superZh} />
                  <span>大招</span>
                  <small>ENTER</small>
                </button>
              </div>
            )}

          {callouts
            .filter((c) => c.side === 1)
            .map((c) => (
              <div key={c.id} className="float-text" style={{ color: c.color }}>
                {c.text}
              </div>
            ))}
        </div>
      </div>

      {/* BOTTOM SPLIT QUIZ PANELS */}
      <div className="battle-quiz-row">
        <QuizPanel
          side={0}
          playerName={p1.name}
          isAi={false}
          question={questions[0]}
          timeLimitSec={config.timeLimitSec}
          timeLeftMs={timers[0]}
          isFrozen={p1FrozenMs > 0}
          frozenSecLeft={p1FrozenMs / 1000}
          locked={locked[0]}
          feedback={feedbacks[0]}
          enableKeyboardSpelling={p2.isAi}
          onSelectOption={(opt) => handleAnswer(0, opt.isCorrect, opt.id)}
          onSubmitSpelling={(ok) => handleAnswer(0, ok)}
        />

        <QuizPanel
          side={1}
          playerName={p2.name}
          isAi={p2.isAi}
          question={questions[1]}
          timeLimitSec={config.timeLimitSec}
          timeLeftMs={timers[1]}
          isFrozen={p2FrozenMs > 0}
          frozenSecLeft={p2FrozenMs / 1000}
          locked={locked[1]}
          feedback={feedbacks[1]}
          enableKeyboardSpelling={false}
          onSelectOption={(opt) => handleAnswer(1, opt.isCorrect, opt.id)}
          onSubmitSpelling={(ok) => handleAnswer(1, ok)}
        />
      </div>

      <div className="battle-rule-bar">
        连对伤害 100 → 150 → 220 · 答错给对方回血 100 · 连对 3 题攒满大招
      </div>

      {cutIn && <SuperCutIn heroId={cutIn.heroId} side={cutIn.side} />}

      {battle.status === 'paused' && (
        <div className="modal-backdrop">
          <div className="glass-panel modal-card">
            <div style={{ color: 'var(--gold)', fontSize: 16, fontWeight: 900, letterSpacing: 3 }}>
              BATTLE PAUSED
            </div>
            <h2 style={{ fontSize: 40, margin: '8px 0 26px' }}>对战暂停</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '15px', fontSize: 22 }}
                onClick={() => {
                  audioEngine.playClick();
                  setBattle((prev) => ({ ...prev, status: 'running' }));
                }}
              >
                继续对战
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '13px', fontSize: 20 }}
                onClick={() => {
                  audioEngine.playClick();
                  onRematch();
                }}
              >
                重新开始
              </button>
              <button
                type="button"
                className="btn-danger"
                style={{ padding: '13px', fontSize: 20 }}
                onClick={() => {
                  audioEngine.playClick();
                  onBackHome();
                }}
              >
                退出对战
              </button>
            </div>
          </div>
        </div>
      )}

      {battle.status === 'finished' && winnerPlayer && (
        <div className="modal-backdrop">
          <div className="glass-panel victory-card">
            <div className="victory-banner">
              <h1 className="victory-title">
                {battle.winner === 0 || !p2.isAi ? 'VICTORY' : 'DEFEAT'}
              </h1>
              <div style={{ fontSize: 25, fontWeight: 900, marginTop: 4 }}>
                {winnerPlayer.name} 获胜 · 知识点满，赢下一局
              </div>
              {campaignInfo && (
                <div style={{ fontSize: 36, color: 'var(--gold)', marginTop: 4 }}>
                  {[1, 2, 3].map((i) => (
                    <span key={i} style={{ opacity: i <= campaignStars ? 1 : 0.2 }}>
                      ★
                    </span>
                  ))}
                </div>
              )}
              {!campaignInfo && p2.isAi && (
                <div style={{ fontSize: 16, color: 'var(--text-2)', marginTop: 4 }}>
                  AI 难度「{AI_TIER_MAP[config.aiTier].nameZh}」累计：胜{' '}
                  {aiRecords[config.aiTier].wins} · 负{' '}
                  {aiRecords[config.aiTier].losses}
                </div>
              )}
            </div>

            <div className="victory-compare">
              {[p1, p2].map((pl) => {
                const hero = getHeroById(pl.heroId);
                const isWin = battle.winner === pl.side;
                const missedArr = Object.values(pl.missedWords);
                const acc = getAccuracyPercent(pl);

                return (
                  <div
                    key={pl.side}
                    className={`victory-side ${isWin ? 'winner' : ''}`}
                  >
                    {isWin && <span className="win-stamp">WIN</span>}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <img
                        src={hero.avatar}
                        alt={hero.nameZh}
                        style={{
                          width: 72,
                          height: 72,
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: `3px solid ${isWin ? '#4cd964' : 'rgba(255,255,255,0.25)'}`,
                        }}
                      />
                      <div style={{ flex: 1, paddingRight: isWin ? 90 : 0 }}>
                        <div style={{ fontSize: 26, fontWeight: 900 }}>
                          {pl.name}{' '}
                          <span style={{ fontSize: 15, color: 'var(--text-2)' }}>
                            {hero.nameEn}
                          </span>
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            marginTop: 4,
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'var(--font-display)',
                              fontSize: 24,
                              color: isWin ? '#4cd964' : 'var(--gold)',
                            }}
                          >
                            {acc}%
                          </span>
                          <div
                            style={{
                              flex: 1,
                              height: 8,
                              borderRadius: 4,
                              background: 'rgba(255,255,255,0.1)',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${acc}%`,
                                height: '100%',
                                background: isWin ? '#4cd964' : '#ff5a36',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="victory-stats-grid">
                      <div className="stat-pill">
                        <strong>
                          {pl.correctCount}/{pl.totalCount}
                        </strong>
                        <span>答对</span>
                      </div>
                      <div className="stat-pill">
                        <strong>{pl.maxCombo}</strong>
                        <span>连击</span>
                      </div>
                      <div className="stat-pill">
                        <strong>{pl.totalDamage}</strong>
                        <span>伤害</span>
                      </div>
                      <div className="stat-pill">
                        <strong>{pl.hp}</strong>
                        <span>剩余</span>
                      </div>
                    </div>

                    <div style={{ fontSize: 16, fontWeight: 800, color: '#ffd23f' }}>
                      要再练的词（{missedArr.length}）
                    </div>
                    <div className="missed-list">
                      {missedArr.length === 0 ? (
                        <div style={{ color: '#86efac', padding: 12, fontSize: 17 }}>
                          本局零失误，表现稳健。
                        </div>
                      ) : (
                        missedArr.map((w) => {
                          const redeemed = Boolean(
                            pl.recoveredWords[w.en.toLowerCase()],
                          );
                          return (
                            <div key={w.en} className="missed-row">
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <button
                                  type="button"
                                  className="spelling-mini-btn"
                                  aria-label={`朗读 ${w.en}`}
                                  onClick={() => audioEngine.speakWord(w.en)}
                                >
                                  <IconVolumeOn size={15} />
                                </button>
                                <strong>{w.en}</strong>
                                <span style={{ color: '#93c5fd' }}>{w.zh}</span>
                              </div>
                              <span
                                style={{
                                  fontSize: 14,
                                  fontWeight: 800,
                                  color: redeemed ? '#4cd964' : '#ffb03a',
                                }}
                              >
                                {redeemed ? '✓ 后来答对了' : '● 还没拿下'}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 18 }}>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 42px', fontSize: 22 }}
                onClick={() => {
                  audioEngine.playClick();
                  onRematch();
                }}
              >
                <IconRefresh size={20} />
                <span>再来一局</span>
              </button>

              {campaignInfo &&
                battle.winner === 0 &&
                campaignInfo.stage < 50 &&
                onNextCampaignStage && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{
                      padding: '14px 42px',
                      fontSize: 22,
                      background: 'linear-gradient(180deg, #4cd964, #16a34a)',
                      color: '#fff',
                      borderColor: '#bbf7d0',
                    }}
                    onClick={() => {
                      audioEngine.playClick();
                      onNextCampaignStage();
                    }}
                  >
                    <span>下一关 (Stage {campaignInfo.stage + 1}) →</span>
                  </button>
                )}

              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '14px 32px', fontSize: 20 }}
                onClick={() => {
                  audioEngine.playClick();
                  onChangeSetup();
                }}
              >
                <span>换词表 / 换人</span>
              </button>

              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '14px 32px', fontSize: 20 }}
                onClick={() => {
                  audioEngine.playClick();
                  onBackHome();
                }}
              >
                <IconHome size={20} />
                <span>回主页</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
