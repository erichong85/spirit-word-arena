export type FactionId = 'solar' | 'frost' | 'volt' | 'mecha' | 'verdant';

export type QuestionMode =
  | 'picture'
  | 'zh2en'
  | 'en2zh'
  | 'choice_mixed'
  | 'spelling'
  | 'mixed';

export type MatchLength = 'short' | 'standard' | 'long';

export type OpponentMode = 'pvp' | 'ai';

export type SkillMode = 'faction' | 'fair';

export type AiTierId = 'rookie' | 'junior' | 'classmate' | 'rep' | 'ace';

export type ScreenId =
  | 'home'
  | 'setup'
  | 'heroes'
  | 'campaign'
  | 'lists'
  | 'battle';

export type GradeLevel = '小学' | '初中' | '高中' | '其他';

export interface FactionInfo {
  id: FactionId;
  nameZh: string;
  nameEn: string;
  motto: string;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  ultimateSummary: string;
  ultimateDamage: number;
  freezeMs?: number;
  refundEnergy?: number;
  shieldBonus?: number;
  healAmount?: number;
}

export interface Hero {
  id: string;
  faction: FactionId;
  nameZh: string;
  nameEn: string;
  titleZh: string;
  titleEn: string;
  tagline: string;
  superZh: string;
  superEn: string;
  superLine: string;
  avatar: string;
  card: string;
  idle: string;
}

export interface WordItem {
  en: string;
  zh: string;
  pic?: string; // path relative to public/, e.g. "./assets/words/cat.webp"
  phonetic?: string;
}

export interface WordList {
  id: string;
  name: string;
  grade: GradeLevel;
  unit: string;
  builtin?: boolean;
  words: WordItem[];
}

export interface MatchConfig {
  listId: string;
  questionMode: QuestionMode;
  matchLength: MatchLength;
  timeLimitSec: number; // 0 = unlimited
  ttsEnabled: boolean;
  skillMode: SkillMode;
  opponentMode: OpponentMode;
  aiTier: AiTierId;
  p1HeroId: string;
  p2HeroId: string;
  p1Name: string;
  p2Name: string;
  campaignStage?: number;
  customWordsOverride?: WordItem[]; // e.g., wrong-word practice mode
  customListTitle?: string;
}

export interface AiTierConfig {
  id: AiTierId;
  nameZh: string;
  subtitle: string;
  accuracy: number;
  minDelayMs: number;
  maxDelayMs: number;
  superDelayMs: number;
}

export interface CampaignStage {
  stage: number; // 1..50
  page: number; // 1..5
  faction: FactionId;
  heroId: string;
  opponentTitle: string;
  isBoss: boolean;
  maxHp: number;
  accuracy: number;
  minDelayMs: number;
  maxDelayMs: number;
  superDelayMs: number;
}

export type QuizKind = 'pic2en' | 'en2pic' | 'en2zh' | 'zh2en' | 'spelling';

export interface QuizOption {
  id: string;
  label: string;
  pic?: string;
  isCorrect: boolean;
}

export interface SpellingTile {
  id: string;
  char: string;
}

export interface QuizQuestion {
  uid: string;
  kind: QuizKind;
  word: WordItem;
  isRetry: boolean;
  promptText?: string;
  promptPic?: string;
  options?: QuizOption[];
  // Spelling-specific fields
  targetNormalized?: string; // lowercase letters & spaces
  targetDisplayMask?: string[]; // characters including fixed spaces
  tiles?: SpellingTile[];
}

export interface PlayerBattleState {
  side: 0 | 1; // 0 = P1, 1 = P2
  name: string;
  heroId: string;
  faction: FactionId;
  isAi: boolean;
  hp: number;
  maxHp: number;
  shields: number;
  maxShields: number;
  energy: number;
  maxEnergy: number;
  combo: number;
  maxCombo: number;
  comboProtected: boolean;
  correctCount: number;
  totalCount: number;
  totalDamage: number;
  frozenUntil: number; // timestamp ms
  missedWords: Record<string, WordItem>;
  recoveredWords: Record<string, boolean>;
}

export interface BattleEvent {
  type:
    | 'hit'
    | 'miss'
    | 'guard'
    | 'super'
    | 'freeze'
    | 'heal'
    | 'shield_up'
    | 'energy_refund'
    | 'ko';
  actor: 0 | 1;
  target: 0 | 1;
  amount?: number;
  combo?: number;
  faction?: FactionId;
  heroId?: string;
  word?: WordItem;
}

export interface BattleState {
  status: 'running' | 'paused' | 'finished';
  winner: 0 | 1 | null;
  startedAt: number;
  elapsedMs: number;
  skillMode: SkillMode;
  players: [PlayerBattleState, PlayerBattleState];
}

export interface WrongWordEntry {
  en: string;
  zh: string;
  pic?: string;
  wrongCount: number;
  box: number; // 1..5 SRS Leitner box
  dueAt: number;
  lastWrongAt: number;
}

export interface SaveData {
  config: MatchConfig;
  muted: boolean;
  bgmEnabled: boolean;
  customLists: WordList[];
  aiRecords: Record<AiTierId, { wins: number; losses: number }>;
  campaignUnlocked: number; // highest unlocked stage 1..50
  campaignStars: Record<number, number>; // stage -> 1..3
  wrongNotebook: Record<string, WrongWordEntry>;
}
