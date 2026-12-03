import React from 'react';
import type { QuestionMode, WordItem, WrongWordEntry } from '../data/types';
import { audioEngine } from '../engine/audioEngine';
import { PlayModeSelector } from './PlayModeSelector';
import { IconCheck, IconSwords, IconVolumeOn } from './Icons';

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
          padding: '26px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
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
            <h3 style={{ margin: 0, fontSize: 30 }}>
              SRS 错词本（共 {entries.length} 词）
            </h3>
            <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 4 }}>
              按错题频次与遗忘曲线排序；满 4 词即可发起错词特训战
            </div>
          </div>
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '9px 20px', fontSize: 17 }}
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
            gap: 10,
            paddingRight: 6,
          }}
        >
          {entries.length === 0 && (
            <div
              style={{
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: 56,
                fontSize: 20,
                color: 'var(--text-2)',
              }}
            >
              目前错词本为空，继续保持。
            </div>
          )}

          {entries.map(([key, item]) => (
            <div
              key={key}
              className="missed-row"
              style={{ border: '1px solid rgba(120, 156, 255, 0.14)' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="spelling-mini-btn"
                  aria-label={`朗读 ${item.en}`}
                  onClick={() => audioEngine.speakWord(item.en)}
                >
                  <IconVolumeOn size={15} />
                </button>
                <div>
                  <strong style={{ fontSize: 20 }}>{item.en}</strong>
                  <div style={{ fontSize: 14, color: '#93c5fd' }}>{item.zh}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    fontSize: 13,
                    padding: '3px 9px',
                    borderRadius: 6,
                    background: 'rgba(255, 90, 54, 0.2)',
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
                  <IconCheck size={14} />
                  <span>移出</span>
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
              style={{ padding: '11px 22px', fontSize: 17 }}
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
              padding: '13px 32px',
              fontSize: 20,
              opacity: canPractice ? 1 : 0.4,
            }}
            onClick={() => {
              audioEngine.playClick();
              onPracticeNow(
                entries.map(([, e]) => ({ en: e.en, zh: e.zh, pic: e.pic })),
              );
            }}
          >
            <IconSwords size={20} />
            <span>发起错词特训战 ({entries.length} 词)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
