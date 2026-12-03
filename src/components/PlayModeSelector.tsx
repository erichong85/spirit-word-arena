import React from 'react';
import type { QuestionMode } from '../data/types';
import { audioEngine } from '../engine/audioEngine';

interface PlayModeSelectorProps {
  mode: QuestionMode;
  anyPics: boolean;
  allPics: boolean;
  wordCount?: number;
  compact?: boolean;
  onChangeMode: (mode: QuestionMode) => void;
}

type TopStyle = 'choice' | 'spelling' | 'mixed';

function getTopStyle(mode: QuestionMode): TopStyle {
  if (mode === 'spelling') return 'spelling';
  if (mode === 'mixed') return 'mixed';
  return 'choice';
}

const CHOICE_SUBMODES: Array<{ id: QuestionMode; label: string; desc: string }> = [
  { id: 'picture', label: '🖼️ 看图选词 (无中文)', desc: '纯图 + 完整英文四选一，原版同款沉浸玩法' },
  { id: 'zh2en', label: '🔤 看中文选完整英文', desc: '显示中文释义，直接点击 4 个完整英文单词' },
  { id: 'en2zh', label: '📖 看英文选中文', desc: '显示完整英文单词，直接点击 4 个中文释义' },
  { id: 'choice_mixed', label: '✨ 四选一轮换', desc: '看图 / 中选英 / 英选中随机切换，不含拼写' },
];

export const PlayModeSelector: React.FC<PlayModeSelectorProps> = ({
  mode,
  anyPics,
  allPics,
  wordCount,
  compact = false,
  onChangeMode,
}) => {
  const topStyle = getTopStyle(mode);

  const pickTopStyle = (style: TopStyle) => {
    audioEngine.playClick();
    if (style === 'spelling') {
      onChangeMode('spelling');
    } else if (style === 'mixed') {
      onChangeMode('mixed');
    } else {
      // Switch to click-choice mode (prefer picture if available, else zh2en full English click)
      if (topStyle !== 'choice') {
        onChangeMode(anyPics ? 'picture' : 'zh2en');
      }
    }
  };

  if (compact) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '10px 16px',
          borderRadius: 16,
          background: 'rgba(15, 23, 56, 0.82)',
          border: '1px solid rgba(148, 179, 255, 0.25)',
          marginBottom: 14,
        }}
      >
        <span style={{ fontSize: 18, fontWeight: 900, color: 'var(--gold)', marginRight: 4 }}>
          🎮 选玩法：
        </span>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'choice' ? 'active' : ''}`}
          style={{ padding: '7px 16px', fontSize: 17 }}
          onClick={() => pickTopStyle('choice')}
        >
          🎯 点击选完整单词（四选一）
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'spelling' ? 'active' : ''}`}
          style={{ padding: '7px 16px', fontSize: 17 }}
          onClick={() => pickTopStyle('spelling')}
        >
          ⌨️ 拼写字母重组
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'mixed' ? 'active' : ''}`}
          style={{ padding: '7px 16px', fontSize: 17 }}
          onClick={() => pickTopStyle('mixed')}
        >
          🎲 混合
        </button>

        {topStyle === 'choice' && (
          <>
            <span style={{ color: 'rgba(255,255,255,0.25)', margin: '0 4px' }}>|</span>
            {CHOICE_SUBMODES.map((sub) => {
              const disabled = sub.id === 'picture' && !anyPics;
              return (
                <button
                  key={sub.id}
                  type="button"
                  disabled={disabled}
                  className={`chip-btn ${mode === sub.id ? 'active' : ''}`}
                  style={{
                    padding: '6px 13px',
                    fontSize: 15,
                    opacity: disabled ? 0.32 : 1,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                  }}
                  onClick={() => {
                    audioEngine.playClick();
                    onChangeMode(sub.id);
                  }}
                >
                  {sub.label}
                </button>
              );
            })}
          </>
        )}
      </div>
    );
  }

  // Full variant for SetupScreen
  const activeDesc =
    topStyle === 'spelling'
      ? '显示配图/中文释义，点选乱序字母块（单人可直接敲键盘）拼出完整单词'
      : topStyle === 'mixed'
        ? '四选一点选与字母拼写重组随机交替出现，全面考察认读与拼写'
        : mode === 'picture' && allPics && wordCount
          ? `✨ 当前词表 ${wordCount} 个词全有配图，全程纯图 + 完整英文四选一（无中文）！`
          : CHOICE_SUBMODES.find((s) => s.id === mode)?.desc ?? '';

  return (
    <div className="option-group">
      <div className="option-label">🎮 答题玩法（开局前选择）</div>

      {/* Primary Playstyle Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr 0.72fr',
          gap: 10,
          marginBottom: 10,
        }}
      >
        <button
          type="button"
          className={`chip-btn ${topStyle === 'choice' ? 'active' : ''}`}
          style={{ padding: '12px 14px', textAlign: 'left' }}
          onClick={() => pickTopStyle('choice')}
        >
          <div style={{ fontSize: 19, fontWeight: 900 }}>🎯 点击选词 (四选一)</div>
          <div style={{ fontSize: 13, opacity: 0.82, marginTop: 2 }}>
            给完整单词直接点选 · 原版同款
          </div>
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'spelling' ? 'active' : ''}`}
          style={{ padding: '12px 14px', textAlign: 'left' }}
          onClick={() => pickTopStyle('spelling')}
        >
          <div style={{ fontSize: 19, fontWeight: 900 }}>⌨️ 拼写重组</div>
          <div style={{ fontSize: 13, opacity: 0.82, marginTop: 2 }}>
            点选字母块 / 敲键盘拼词
          </div>
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'mixed' ? 'active' : ''}`}
          style={{ padding: '12px 14px', textAlign: 'left' }}
          onClick={() => pickTopStyle('mixed')}
        >
          <div style={{ fontSize: 19, fontWeight: 900 }}>🎲 全混合</div>
          <div style={{ fontSize: 13, opacity: 0.82, marginTop: 2 }}>
            点选 + 拼写
          </div>
        </button>
      </div>

      {/* Sub-mode chips when Click-Choice is selected */}
      {topStyle === 'choice' && (
        <div className="option-row" style={{ marginTop: 8 }}>
          {CHOICE_SUBMODES.map((sub) => {
            const disabled = sub.id === 'picture' && !anyPics;
            return (
              <button
                key={sub.id}
                type="button"
                disabled={disabled}
                className={`chip-btn ${mode === sub.id ? 'active' : ''}`}
                style={{
                  padding: '8px 14px',
                  fontSize: 16,
                  opacity: disabled ? 0.35 : 1,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                }}
                onClick={() => {
                  audioEngine.playClick();
                  onChangeMode(sub.id);
                }}
              >
                {sub.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="option-hint">{activeDesc}</div>
    </div>
  );
};
