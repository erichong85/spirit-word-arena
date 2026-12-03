import type {
  QuestionMode,
  QuizKind,
  QuizOption,
  QuizQuestion,
  SpellingTile,
  WordItem,
} from '../data/types';

export interface RetryItem {
  word: WordItem;
  dueTurn: number;
}

export class PlayerQuestionDeck {
  private words: WordItem[];
  private bag: WordItem[] = [];
  private retryQueue: RetryItem[] = [];
  private turn = 0;
  private uidSeq = 0;
  private lastWordEn = '';

  constructor(words: WordItem[]) {
    this.words = words.length > 0 ? [...words] : [{ en: 'cat', zh: '猫' }];
    this.refillBag();
  }

  private refillBag(): void {
    this.bag = shuffle([...this.words]);
    // Avoid immediate repeat across bag boundary when pool has >= 2 words
    if (this.bag.length > 1 && this.bag[this.bag.length - 1].en === this.lastWordEn) {
      const tmp = this.bag[0];
      this.bag[0] = this.bag[this.bag.length - 1];
      this.bag[this.bag.length - 1] = tmp;
    }
  }

  public enqueueRetry(word: WordItem): void {
    const alreadyQueued = this.retryQueue.some(
      (item) => item.word.en.toLowerCase() === word.en.toLowerCase(),
    );
    if (alreadyQueued) return;
    const delay = 2 + Math.floor(Math.random() * 2); // re-ask 2-3 turns later
    this.retryQueue.push({ word, dueTurn: this.turn + delay });
  }

  public next(mode: QuestionMode): QuizQuestion {
    this.turn += 1;

    // 1. Check due retry word ("错词回炉")
    let selectedWord: WordItem | null = null;
    let isRetry = false;
    const dueIdx = this.retryQueue.findIndex(
      (r) => r.dueTurn <= this.turn && r.word.en !== this.lastWordEn,
    );
    if (dueIdx >= 0) {
      selectedWord = this.retryQueue.splice(dueIdx, 1)[0].word;
      isRetry = true;
    } else {
      if (this.bag.length === 0) this.refillBag();
      selectedWord = this.bag.pop()!;
    }

    this.lastWordEn = selectedWord.en;
    const kind = this.resolveKind(mode, selectedWord);
    const uid = `q-${this.turn}-${++this.uidSeq}`;

    if (kind === 'spelling') {
      return buildSpellingQuestion(uid, selectedWord, isRetry);
    }
    return buildChoiceQuestion(uid, kind, selectedWord, this.words, isRetry);
  }

  private resolveKind(mode: QuestionMode, word: WordItem): QuizKind {
    const hasPic = Boolean(word.pic);
    const picCount = this.words.filter((w) => Boolean(w.pic)).length;

    if (mode === 'spelling') return 'spelling';

    if (mode === 'picture') {
      if (hasPic && picCount >= 4) {
        return Math.random() < 0.5 ? 'pic2en' : 'en2pic';
      }
      if (hasPic) return 'pic2en';
      return 'en2zh';
    }

    if (mode === 'en2zh') return 'en2zh';
    if (mode === 'zh2en') return 'zh2en';

    if (mode === 'choice_mixed') {
      const choiceCandidates: QuizKind[] = ['zh2en', 'en2zh'];
      if (hasPic) choiceCandidates.push('pic2en');
      if (hasPic && picCount >= 4) choiceCandidates.push('en2pic');
      return choiceCandidates[
        Math.floor(Math.random() * choiceCandidates.length)
      ];
    }

    // Mixed mode: draw from all valid kinds including spelling
    const candidates: QuizKind[] = ['en2zh', 'zh2en', 'spelling'];
    if (hasPic) candidates.push('pic2en');
    if (hasPic && picCount >= 4) candidates.push('en2pic');
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
}

export function buildChoiceQuestion(
  uid: string,
  kind: Exclude<QuizKind, 'spelling'>,
  word: WordItem,
  pool: WordItem[],
  isRetry: boolean,
): QuizQuestion {
  const requirePic = kind === 'en2pic';
  const eligibleDistractors = pool.filter((candidate) => {
    if (candidate.en.toLowerCase() === word.en.toLowerCase()) return false;
    if (candidate.zh === word.zh) return false;
    if (requirePic && !candidate.pic) return false;
    return true;
  });

  const picked = shuffle(eligibleDistractors).slice(0, 3);
  const allChoices = shuffle([word, ...picked]);

  const options: QuizOption[] = allChoices.map((item, idx) => {
    const isCorrect = item.en.toLowerCase() === word.en.toLowerCase();
    if (kind === 'pic2en' || kind === 'zh2en') {
      return { id: `${uid}-opt-${idx}`, label: item.en, isCorrect };
    }
    if (kind === 'en2pic') {
      return {
        id: `${uid}-opt-${idx}`,
        label: item.en,
        pic: item.pic,
        isCorrect,
      };
    }
    // en2zh
    return { id: `${uid}-opt-${idx}`, label: item.zh, isCorrect };
  });

  if (kind === 'pic2en') {
    return {
      uid,
      kind,
      word,
      isRetry,
      promptPic: word.pic,
      options,
    };
  }
  if (kind === 'en2pic') {
    return {
      uid,
      kind,
      word,
      isRetry,
      promptText: word.en,
      options,
    };
  }
  if (kind === 'zh2en') {
    return {
      uid,
      kind,
      word,
      isRetry,
      promptText: word.zh,
      options,
    };
  }
  return {
    uid,
    kind: 'en2zh',
    word,
    isRetry,
    promptText: word.en,
    options,
  };
}

const CONFUSABLE_LETTERS = 'etaoinshrdlcumwfgypbvkjxqz';

export function buildSpellingQuestion(
  uid: string,
  word: WordItem,
  isRetry: boolean,
): QuizQuestion {
  const normalized = word.en.trim().toLowerCase();
  const mask = normalized.split('');
  const targetLetters = mask.filter((ch) => /[a-z]/.test(ch));

  // Add 2-3 distractor letters (capped for very long words so tiles fit comfortably)
  const distractorCount = targetLetters.length >= 9 ? 2 : 3;
  const distractors: string[] = [];
  for (let i = 0; i < distractorCount; i++) {
    const pick =
      CONFUSABLE_LETTERS[
        Math.floor(Math.random() * CONFUSABLE_LETTERS.length)
      ];
    distractors.push(pick);
  }

  const rawChars = shuffle([...targetLetters, ...distractors]);
  const tiles: SpellingTile[] = rawChars.map((char, idx) => ({
    id: `${uid}-tile-${idx}`,
    char,
  }));

  return {
    uid,
    kind: 'spelling',
    word,
    isRetry,
    promptText: word.zh,
    promptPic: word.pic,
    targetNormalized: targetLetters.join(''),
    targetDisplayMask: mask,
    tiles,
  };
}

export function evaluateSpellingAnswer(
  question: QuizQuestion,
  typedLetters: string[],
): boolean {
  if (!question.targetNormalized) return false;
  return typedLetters.join('').toLowerCase() === question.targetNormalized;
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
