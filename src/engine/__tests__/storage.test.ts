import { describe, expect, it } from 'vitest';
import {
  exportWordListsJson,
  parseBulkWordText,
  parseImportedWordListsJson,
  recordWrongWords,
} from '../storage';
import type { WordList } from '../../data/types';

describe('storage & parsers', () => {
  it('parses Excel tab, CSV, colon, and CJK-boundary bulk word inputs', () => {
    const raw = [
      'apple\t苹果',
      'ice cream, 冰淇淋',
      'brave: 勇敢的',
      'victory 胜利',
      'apple\t重复忽略',
      'invalid-line-only',
    ].join('\n');

    const parsed = parseBulkWordText(raw);
    expect(parsed).toEqual([
      { en: 'apple', zh: '苹果' },
      { en: 'ice cream', zh: '冰淇淋' },
      { en: 'brave', zh: '勇敢的' },
      { en: 'victory', zh: '胜利' },
    ]);
  });

  it('round-trips JSON word list export and import', () => {
    const sample: WordList[] = [
      {
        id: 'c1',
        name: '单元测试词表',
        grade: '初中',
        unit: 'Unit 1',
        words: [
          { en: 'orbit', zh: '轨道' },
          { en: 'quantum', zh: '量子' },
          { en: 'energy', zh: '能量' },
          { en: 'spirit', zh: '精神' },
        ],
      },
    ];
    const json = exportWordListsJson(sample);
    const imported = parseImportedWordListsJson(json);
    expect(imported).toHaveLength(1);
    expect(imported[0].name).toBe('单元测试词表');
    expect(imported[0].words).toHaveLength(4);
    expect(imported[0].builtin).toBe(false);
  });

  it('tracks SRS wrong-word notebook counts and recovery box progression', () => {
    const nb1 = recordWrongWords({}, [{ en: 'tiger', zh: '老虎' }], [], 1000);
    expect(nb1['tiger'].wrongCount).toBe(1);
    expect(nb1['tiger'].box).toBe(1);

    const nb2 = recordWrongWords(nb1, [], ['tiger'], 2000);
    expect(nb2['tiger'].box).toBe(2);
    expect(nb2['tiger'].dueAt).toBeGreaterThan(2000);
  });
});
