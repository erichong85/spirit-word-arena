import { describe, expect, it } from 'vitest';
import { BUILTIN_WORD_LISTS } from '../../data/wordLists';
import {
  PlayerQuestionDeck,
  buildSpellingQuestion,
  evaluateSpellingAnswer,
} from '../questionGenerator';

describe('questionGenerator', () => {
  const animalWords = BUILTIN_WORD_LISTS[0].words;

  it('generates 4 unique choices with exactly 1 correct option in picture mode', () => {
    const deck = new PlayerQuestionDeck(animalWords);
    for (let i = 0; i < 20; i++) {
      const q = deck.next('picture');
      expect(['pic2en', 'en2pic']).toContain(q.kind);
      expect(q.options?.length).toBe(4);
      const correctCount = q.options!.filter((o) => o.isCorrect).length;
      expect(correctCount).toBe(1);
      const uniqueLabels = new Set(q.options!.map((o) => o.label));
      expect(uniqueLabels.size).toBe(4);
    }
  });

  it('builds spelling tile-assembly questions and evaluates multi-word phrases', () => {
    const q = buildSpellingQuestion('u1', { en: 'ice cream', zh: '冰淇淋' }, false);
    expect(q.kind).toBe('spelling');
    expect(q.targetNormalized).toBe('icecream');
    expect(q.targetDisplayMask).toEqual(['i', 'c', 'e', ' ', 'c', 'r', 'e', 'a', 'm']);
    expect((q.tiles?.length ?? 0)).toBeGreaterThanOrEqual(10); // 8 target + distractors

    expect(evaluateSpellingAnswer(q, ['i', 'c', 'e', 'c', 'r', 'e', 'a', 'm'])).toBe(true);
    expect(evaluateSpellingAnswer(q, ['i', 'c', 'e', 'c', 'r', 'e', 'a', 'x'])).toBe(false);
  });

  it('re-queues missed words with isRetry=true after 2-3 turns', () => {
    const deck = new PlayerQuestionDeck(animalWords);
    const first = deck.next('en2zh');
    deck.enqueueRetry(first.word);

    let sawRetry = false;
    for (let i = 0; i < 6; i++) {
      const q = deck.next('en2zh');
      if (q.isRetry && q.word.en === first.word.en) {
        sawRetry = true;
        break;
      }
    }
    expect(sawRetry).toBe(true);
  });

  it('never generates spelling questions in choice_mixed mode', () => {
    const deck = new PlayerQuestionDeck(animalWords);
    for (let i = 0; i < 30; i++) {
      const q = deck.next('choice_mixed');
      expect(q.kind).not.toBe('spelling');
      expect(q.options?.length).toBe(4);
    }
  });
});
