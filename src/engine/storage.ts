import { BUILTIN_WORD_LISTS } from '../data/wordLists';
import type {
  AiTierId,
  MatchConfig,
  SaveData,
  WordItem,
  WordList,
  WrongWordEntry,
} from '../data/types';

const STORAGE_KEY = 'spirit-word-arena:v1';
const MAX_WRONG_WORDS = 500;
const SRS_INTERVALS_MS = [
  1000 * 60 * 10, // box 1: 10 min
  1000 * 60 * 60 * 6, // box 2: 6 hr
  1000 * 60 * 60 * 24, // box 3: 1 day
  1000 * 60 * 60 * 72, // box 4: 3 days
  1000 * 60 * 60 * 168, // box 5: 7 days
];

const memoryFallback = new Map<string, string>();

export const DEFAULT_CONFIG: MatchConfig = {
  listId: 'elem-animals',
  questionMode: 'picture',
  matchLength: 'standard',
  timeLimitSec: 10,
  ttsEnabled: true,
  skillMode: 'faction',
  opponentMode: 'pvp',
  aiTier: 'classmate',
  p1HeroId: 'leo',
  p2HeroId: 'shiba',
  p1Name: '',
  p2Name: '',
};

export function createDefaultSaveData(): SaveData {
  return {
    config: { ...DEFAULT_CONFIG },
    muted: false,
    bgmEnabled: true,
    customLists: [],
    aiRecords: {
      rookie: { wins: 0, losses: 0 },
      junior: { wins: 0, losses: 0 },
      classmate: { wins: 0, losses: 0 },
      rep: { wins: 0, losses: 0 },
      ace: { wins: 0, losses: 0 },
    },
    campaignUnlocked: 1,
    campaignStars: {},
    wrongNotebook: {},
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(STORAGE_KEY)
        : memoryFallback.get(STORAGE_KEY);
    if (!raw) return createDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSaveData();
    return {
      ...defaults,
      ...parsed,
      config: { ...defaults.config, ...(parsed.config ?? {}) },
      aiRecords: { ...defaults.aiRecords, ...(parsed.aiRecords ?? {}) },
      customLists: Array.isArray(parsed.customLists) ? parsed.customLists : [],
      campaignStars: parsed.campaignStars ?? {},
      wrongNotebook: parsed.wrongNotebook ?? {},
    };
  } catch {
    return createDefaultSaveData();
  }
}

export function persistSaveData(data: SaveData): void {
  const serialized = JSON.stringify(data);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } else {
      memoryFallback.set(STORAGE_KEY, serialized);
    }
  } catch {
    memoryFallback.set(STORAGE_KEY, serialized);
  }
}

export function getAllWordLists(save: SaveData): WordList[] {
  return [...BUILTIN_WORD_LISTS, ...save.customLists];
}

export function recordWrongWords(
  notebook: Record<string, WrongWordEntry>,
  missed: WordItem[],
  recoveredKeys: string[],
  now = Date.now(),
): Record<string, WrongWordEntry> {
  const next = { ...notebook };

  for (const w of missed) {
    const key = w.en.trim().toLowerCase();
    if (!key) continue;
    const existing = next[key];
    next[key] = {
      en: w.en,
      zh: w.zh,
      pic: w.pic ?? existing?.pic,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      box: 1,
      dueAt: now + SRS_INTERVALS_MS[0],
      lastWrongAt: now,
    };
  }

  for (const recKey of recoveredKeys) {
    const key = recKey.toLowerCase();
    const entry = next[key];
    if (entry) {
      const nextBox = Math.min(5, entry.box + 1);
      next[key] = {
        ...entry,
        box: nextBox,
        dueAt: now + SRS_INTERVALS_MS[nextBox - 1],
      };
    }
  }

  // Enforce 500-entry cap by pruning oldest mastered entries
  const keys = Object.keys(next);
  if (keys.length > MAX_WRONG_WORDS) {
    keys
      .sort((a, b) => {
        if (next[b].box !== next[a].box) return next[b].box - next[a].box;
        return next[a].lastWrongAt - next[b].lastWrongAt;
      })
      .slice(0, keys.length - MAX_WRONG_WORDS)
      .forEach((k) => {
        delete next[k];
      });
  }

  return next;
}

export function recordAiResult(
  records: SaveData['aiRecords'],
  tier: AiTierId,
  won: boolean,
): SaveData['aiRecords'] {
  const cur = records[tier] ?? { wins: 0, losses: 0 };
  return {
    ...records,
    [tier]: {
      wins: cur.wins + (won ? 1 : 0),
      losses: cur.losses + (won ? 0 : 1),
    },
  };
}

/**
 * Parses bulk pasted word lines from Excel (tab-separated), CSV, colons, or whitespace.
 * Example formats:
 *   apple\t苹果
 *   ice cream, 冰淇淋
 *   brave: 勇敢的
 *   tiger 老虎
 */
export function parseBulkWordText(raw: string): WordItem[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const results: WordItem[] = [];
  const seen = new Set<string>();

  for (const line of lines) {
    let en = '';
    let zh = '';

    if (line.includes('\t')) {
      const parts = line.split('\t').map((s) => s.trim());
      en = parts[0] ?? '';
      zh = parts.slice(1).join(' ').trim();
    } else if (/[,，:：|｜]/.test(line)) {
      const idx = line.search(/[,，:：|｜]/);
      en = line.slice(0, idx).trim();
      zh = line.slice(idx + 1).trim();
    } else {
      // Split at first CJK character or multiple spaces
      const cjkIdx = line.search(/[\u4e00-\u9fff]/);
      if (cjkIdx > 0) {
        en = line.slice(0, cjkIdx).trim();
        zh = line.slice(cjkIdx).trim();
      } else {
        const parts = line.split(/\s{2,}/);
        if (parts.length >= 2) {
          en = parts[0].trim();
          zh = parts.slice(1).join(' ').trim();
        } else {
          const tokens = line.split(/\s+/);
          en = tokens[0] ?? '';
          zh = tokens.slice(1).join(' ').trim();
        }
      }
    }

    if (!en || !zh) continue;
    const key = en.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ en, zh });
  }

  return results;
}

export function exportWordListsJson(lists: WordList[]): string {
  return JSON.stringify(
    {
      app: 'spirit-word-arena',
      version: 1,
      exportedAt: new Date().toISOString(),
      lists,
    },
    null,
    2,
  );
}

export function parseImportedWordListsJson(raw: string): WordList[] {
  const parsed = JSON.parse(raw) as { lists?: unknown };
  if (!parsed || !Array.isArray(parsed.lists)) {
    throw new Error('JSON 格式不正确：缺少 lists 数组');
  }
  const valid: WordList[] = [];
  for (const item of parsed.lists) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<WordList>;
    if (!obj.name || !Array.isArray(obj.words) || obj.words.length === 0) {
      continue;
    }
    const cleanWords: WordItem[] = obj.words
      .filter((w) => w && typeof w.en === 'string' && typeof w.zh === 'string')
      .map((w) => ({
        en: w.en.trim(),
        zh: w.zh.trim(),
        pic: typeof w.pic === 'string' ? w.pic : undefined,
      }))
      .filter((w) => w.en && w.zh);

    if (cleanWords.length === 0) continue;

    valid.push({
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: String(obj.name).trim(),
      grade:
        obj.grade === '小学' ||
        obj.grade === '初中' ||
        obj.grade === '高中' ||
        obj.grade === '其他'
          ? obj.grade
          : '其他',
      unit: typeof obj.unit === 'string' ? obj.unit : '导入词表',
      builtin: false,
      words: cleanWords,
    });
  }
  if (valid.length === 0) {
    throw new Error('未找到有效的词表数据');
  }
  return valid;
}
