import React, { useEffect, useState } from 'react';
import type { QuizOption, QuizQuestion, SpellingTile } from '../data/types';
import { evaluateSpellingAnswer } from '../engine/questionGenerator';
import { audioEngine } from '../engine/audioEngine';
import {
  IconBackspace,
  IconBot,
  IconRefresh,
  IconSnowflake,
  IconVolumeOn,
} from './Icons';

interface QuizPanelProps {
  side: 0 | 1;
  playerName: string;
  isAi: boolean;
  question: QuizQuestion;
  timeLimitSec: number;
  timeLeftMs: number;
  isFrozen: boolean;
  frozenSecLeft: number;
  locked: boolean;
  feedback: { selectedId?: string; isCorrect: boolean } | null;
  enableKeyboardSpelling: boolean;
  onSelectOption: (opt: QuizOption) => void;
  onSubmitSpelling: (isCorrect: boolean) => void;
}

const P1_KEYS = ['A', 'S', 'D', 'F'];
const P2_KEYS = ['J', 'K', 'L', ';'];

export const QuizPanel: React.FC<QuizPanelProps> = ({
  side,
  playerName,
  isAi,
  question,
  timeLimitSec,
  timeLeftMs,
  isFrozen,
  frozenSecLeft,
  locked,
  feedback,
  enableKeyboardSpelling,
  onSelectOption,
  onSubmitSpelling,
}) => {
  const [pickedTileIds, setPickedTileIds] = useState<string[]>([]);

  useEffect(() => {
    setPickedTileIds([]);
  }, [question.uid]);

  const tileMap = new Map<string, SpellingTile>(
    (question.tiles ?? []).map((t) => [t.id, t]),
  );
  const pickedChars = pickedTileIds.map((id) => tileMap.get(id)?.char ?? '');
  const targetLen = question.targetNormalized?.length ?? 0;

  const handlePickTile = (tile: SpellingTile) => {
    if (locked || isFrozen || isAi) return;
    if (pickedTileIds.includes(tile.id)) return;
    if (pickedTileIds.length >= targetLen) return;

    audioEngine.playClick();
    const nextIds = [...pickedTileIds, tile.id];
    setPickedTileIds(nextIds);

    if (nextIds.length === targetLen) {
      const letters = nextIds.map((id) => tileMap.get(id)?.char ?? '');
      const ok = evaluateSpellingAnswer(question, letters);
      onSubmitSpelling(ok);
    }
  };

  const handleBackspace = () => {
    if (locked || isFrozen || pickedTileIds.length === 0) return;
    audioEngine.playClick();
    setPickedTileIds((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (locked || isFrozen || pickedTileIds.length === 0) return;
    audioEngine.playClick();
    setPickedTileIds([]);
  };

  useEffect(() => {
    if (!enableKeyboardSpelling || question.kind !== 'spelling' || isAi) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (locked || isFrozen) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        setPickedTileIds((prev) => prev.slice(0, -1));
        return;
      }
      if (e.key === 'Escape') {
        setPickedTileIds([]);
        return;
      }
      const ch = e.key.toLowerCase();
      if (/^[a-z]$/.test(ch) && question.tiles) {
        const available = question.tiles.find(
          (t) => t.char === ch && !pickedTileIds.includes(t.id),
        );
        if (available) {
          e.preventDefault();
          handlePickTile(available);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = side === 0 ? P1_KEYS : P2_KEYS;
  const pct =
    timeLimitSec > 0
      ? Math.max(0, Math.min(100, (timeLeftMs / (timeLimitSec * 1000)) * 100))
      : 100;
  const secNum = Math.ceil(timeLeftMs / 1000);

  if (isAi) {
    return (
      <div className={`quiz-panel p2 ${isFrozen ? 'frozen' : ''}`}>
        {isFrozen && (
          <div className="quiz-frozen-overlay">
            <IconSnowflake size={42} />
            <span>冰冻中 {frozenSecLeft.toFixed(1)}s</span>
          </div>
        )}
        <div className="quiz-header">
          <div className="quiz-side-id">
            <span style={{ color: 'var(--p2)', fontFamily: 'var(--font-display)' }}>AI</span>
            <span>{playerName}</span>
          </div>
          <span style={{ color: 'var(--text-2)', fontSize: 16 }}>
            自动应战中
          </span>
        </div>
        <div className="ai-status-panel">
          <div style={{ color: isFrozen ? '#2fc8ff' : '#7dd3fc', opacity: 0.85 }}>
            {isFrozen ? <IconSnowflake size={52} /> : <IconBot size={52} />}
          </div>
          <div style={{ fontSize: 25, fontWeight: 900 }}>
            {isFrozen
              ? '被极寒大招冻结，暂停思考'
              : feedback
                ? feedback.isCorrect
                  ? 'AI 抢答命中'
                  : 'AI 答错，为你回血 +100'
                : '思考中...'}
          </div>
          <div style={{ fontSize: 16, color: 'var(--text-2)' }}>
            连对 3 题攒满能量即可释放大招
          </div>
        </div>
      </div>
    );
  }

  let letterCursor = 0;

  return (
    <div
      className={`quiz-panel ${side === 0 ? 'p1' : 'p2'} ${isFrozen ? 'frozen' : ''}`}
    >
      {isFrozen && (
        <div className="quiz-frozen-overlay">
          <IconSnowflake size={42} />
          <span>冰冻中 {frozenSecLeft.toFixed(1)}s</span>
        </div>
      )}

      <div className="quiz-header">
        <div className="quiz-side-id">
          <span
            style={{
              padding: '2px 9px',
              borderRadius: 5,
              background: side === 0 ? 'var(--p1)' : 'var(--p2)',
              color: '#050814',
              fontFamily: 'var(--font-display)',
              fontSize: 17,
            }}
          >
            {side === 0 ? 'P1' : 'P2'}
          </span>
          <span>{playerName}</span>
          {question.isRetry && <span className="retry-pill">错词回炉</span>}
        </div>

        <div className="timer-wrap">
          {timeLimitSec > 0 ? (
            <>
              <span
                className="timer-num"
                style={{ color: secNum <= 3 ? '#ff4757' : '#fff' }}
              >
                {secNum}
              </span>
              <div className="timer-bar">
                <div
                  className="timer-bar-fill"
                  style={{
                    width: `${pct}%`,
                    background:
                      secNum <= 3
                        ? '#ff4757'
                        : side === 0
                          ? 'linear-gradient(90deg, #ff5a36, #ffd23f)'
                          : 'linear-gradient(90deg, #2fc8ff, #93c5fd)',
                  }}
                />
              </div>
            </>
          ) : (
            <span style={{ color: 'var(--text-2)', fontSize: 15 }}>不限时</span>
          )}
        </div>
      </div>

      <div className="quiz-prompt-area">
        {question.promptPic && (
          <img
            className="quiz-prompt-pic"
            src={question.promptPic}
            alt="单词配图"
          />
        )}
        {question.promptText && (
          <div className="quiz-prompt-text">
            <span>{question.promptText}</span>
            {question.kind === 'spelling' && (
              <button
                type="button"
                className="spelling-mini-btn"
                onClick={() => audioEngine.speakWord(question.word.en)}
              >
                <IconVolumeOn size={15} />
                <span>发音</span>
              </button>
            )}
          </div>
        )}
      </div>

      {question.kind === 'spelling' ? (
        <div>
          <div className="spelling-slots">
            {(question.targetDisplayMask ?? []).map((maskChar, idx) => {
              if (!/[a-z]/.test(maskChar)) {
                return <div key={idx} className="spelling-slot space" />;
              }
              const filledChar = pickedChars[letterCursor] ?? '';
              const slotIndex = letterCursor;
              letterCursor += 1;

              let borderColor: string | undefined;
              if (feedback) {
                borderColor = feedback.isCorrect ? '#4cd964' : '#ff4757';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  className={`spelling-slot ${filledChar ? 'filled' : ''}`}
                  style={borderColor ? { borderColor } : undefined}
                  onClick={() => {
                    if (locked || isFrozen || !filledChar) return;
                    audioEngine.playClick();
                    setPickedTileIds((prev) =>
                      prev.filter((_, i) => i !== slotIndex),
                    );
                  }}
                >
                  {feedback && !feedback.isCorrect ? maskChar : filledChar}
                </button>
              );
            })}
          </div>

          <div className="spelling-tiles-row">
            {(question.tiles ?? []).map((tile) => {
              const used = pickedTileIds.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={locked || isFrozen || used}
                  className={`spelling-tile-btn ${used ? 'used' : ''}`}
                  onClick={() => handlePickTile(tile)}
                >
                  {tile.char}
                </button>
              );
            })}
          </div>

          <div className="spelling-actions">
            <button
              type="button"
              className="spelling-mini-btn"
              onClick={handleBackspace}
            >
              <IconBackspace size={15} />
              <span>退格</span>
            </button>
            <button
              type="button"
              className="spelling-mini-btn"
              onClick={handleClear}
            >
              <IconRefresh size={14} />
              <span>清空</span>
            </button>
            {enableKeyboardSpelling && (
              <span style={{ fontSize: 13, color: 'var(--text-2)', alignSelf: 'center' }}>
                支持键盘直接输入
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="quiz-options-grid">
          {(question.options ?? []).map((opt, idx) => {
            const isPicOpt = Boolean(opt.pic);
            let stateClass = '';
            if (feedback) {
              if (opt.isCorrect) stateClass = 'correct';
              else if (feedback.selectedId === opt.id) stateClass = 'wrong';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={locked || isFrozen}
                className={`quiz-opt-btn ${isPicOpt ? 'pic-mode' : ''} ${stateClass}`}
                onClick={() => onSelectOption(opt)}
              >
                <span className="opt-key-hint">{keys[idx]}</span>
                {isPicOpt ? (
                  <img src={opt.pic} alt="选项配图" />
                ) : (
                  <span>{opt.label}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
