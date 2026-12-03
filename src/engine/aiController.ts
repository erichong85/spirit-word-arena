import type { AiTierConfig, AiTierId } from '../data/types';

export const AI_TIERS: AiTierConfig[] = [
  {
    id: 'rookie',
    nameZh: '学渣',
    subtitle: '轻松热身 · 45% 正确率',
    accuracy: 0.45,
    minDelayMs: 3500,
    maxDelayMs: 6000,
    superDelayMs: 800,
  },
  {
    id: 'junior',
    nameZh: '学弟',
    subtitle: '稳步练习 · 60% 正确率',
    accuracy: 0.6,
    minDelayMs: 2800,
    maxDelayMs: 5000,
    superDelayMs: 650,
  },
  {
    id: 'classmate',
    nameZh: '同桌',
    subtitle: '旗鼓相当 · 72% 正确率',
    accuracy: 0.72,
    minDelayMs: 2200,
    maxDelayMs: 4000,
    superDelayMs: 520,
  },
  {
    id: 'rep',
    nameZh: '课代表',
    subtitle: '高压对决 · 85% 正确率',
    accuracy: 0.85,
    minDelayMs: 1600,
    maxDelayMs: 3000,
    superDelayMs: 400,
  },
  {
    id: 'ace',
    nameZh: '学霸',
    subtitle: '巅峰挑战 · 95% 正确率',
    accuracy: 0.95,
    minDelayMs: 1200,
    maxDelayMs: 2200,
    superDelayMs: 280,
  },
];

export const AI_TIER_MAP: Record<AiTierId, AiTierConfig> = Object.fromEntries(
  AI_TIERS.map((t) => [t.id, t]),
) as Record<AiTierId, AiTierConfig>;

export function sampleAiThinkTime(minMs: number, maxMs: number): number {
  return Math.round(minMs + Math.random() * Math.max(100, maxMs - minMs));
}
