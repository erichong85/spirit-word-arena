import React from 'react';
import type { QuestionMode, WordItem, WrongWordEntry } from '../data/types';
import { audioEngine } from '../engine/audioEngine';
import { PlayModeSelector } from './PlayModeSelector';

interface WrongWordsModalProps {
  notebook: Record<string, WrongWordEntry>;
  questionMode: QuestionMode;
  onChangeMode: (mode: QuestionMode) => void;
  onClose: () => void;
  onPracticeNow: (words: WordItem[]) => void;
  onRemoveWord: (key: string) => void;
  onClearAll: () => void;
}

export const WrongWordsModal: React.FC<WrongWordsModalProps> = ({
  notebook,
  questionMode,
  onChangeMode,
  onClose,
  onPracticeNow,
  onRemoveWord,
  onClearAll,
}) => {
  const entries = Object.entries(notebook).sort(
    (a, b) => b[1].wrongCount - a[1].wrongCount || b[1].lastWrongAt - a[1].lastWrongAt,
  );

  const canPractice = entries.length >= 4;
  const anyPics = entries.some(([, e]) => Boolean(e.pic));
  const allPics = entries.length > 0 && entries.every(([, e]) => Boolean(e.pic));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="glass-panel"
        style={{
          width: 1080,
          maxHeight: 860,
          padding: '28px 34px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 32 }}>
              🔥 SRS 错词本（共 {entries.length} 词）
            </h3>
            <div style={{ fontSize: 16, color: 'var(--text-2)', marginTop: 4 }}>
              按答错频次与遗忘曲线排序；攒满 4 个词即可一键发起「错词特训战」
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '10px 22px', fontSize: 18 }}
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <PlayModeSelector
          compact
          mode={questionMode}
          anyPics={anyPics}
          allPics={allPics}
          onChangeMode={onChangeMode}
        />

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            paddingRight: 6,
          }}
        >
          {entries.length === 0 && (
            <div
              style={{
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: 60,
                fontSize: 22,
                color: 'var(--text-2)',
              }}
            >
              🎉 太棒了！目前错词本空空如也。
            </div>
          )}

          {entries.map(([key, item]) => (
            <div
              key={key}
              className="missed-row"
              style={{ border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  className="spelling-mini-btn"
                  onClick={() => audioEngine.speakWord(item.en)}
                >
                  🔊
                </button>
                <div>
                  <strong style={{ fontSize: 21 }}>{item.en}</strong>
                  <div style={{ fontSize: 15, color: '#93c5fd' }}>{item.zh}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    fontSize: 14,
                    padding: '3px 10px',
                    borderRadius: 8,
                    background: 'rgba(255, 90, 54, 0.22)',
                    color: '#fca5a5',
                  }}
                >
                  错 {item.wrongCount} 次 · Box {item.box}
                </span>
                <button
                  type="button"
                  className="spelling-mini-btn"
                  title="标记已掌握并移出"
                  onClick={() => onRemoveWord(key)}
                >
                  ✓ 移出
                </button>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          {entries.length > 0 ? (
            <button
              type="button"
              className="btn-danger"
              style={{ padding: '12px 24px', fontSize: 18 }}
              onClick={onClearAll}
            >
              清空错词本
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            disabled={!canPractice}
            className="btn-primary"
            style={{
              padding: '14px 36px',
              fontSize: 22,
              opacity: canPractice ? 1 : 0.4,
            }}
            onClick={() => {
              audioEngine.playClick();
              onPracticeNow(
                entries.map(([, e]) => ({ en: e.en, zh: e.zh, pic: e.pic })),
              );
            }}
          >
            ⚔️ 发起错词特训战 ({entries.length} 词)
          </button>
        </div>
      </div>
    </div>
  );
};
