import React from 'react';
import type { QuestionMode } from '../data/types';
import { audioEngine } from '../engine/audioEngine';
import { IconGrid, IconKeyboard, IconShuffle } from './Icons';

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
  { id: 'picture', label: '看图选词 (无中文)', desc: '纯图 + 完整英文四选一，原版同款沉浸玩法' },
  { id: 'zh2en', label: '看中文选完整英文', desc: '显示中文释义，直接点击 4 个完整英文单词' },
  { id: 'en2zh', label: '看英文选中文', desc: '显示完整英文单词，直接点击 4 个中文释义' },
  { id: 'choice_mixed', label: '四选一轮换', desc: '看图 / 中选英 / 英选中随机切换，不含拼写' },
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
          gap: 8,
          padding: '9px 14px',
          borderRadius: 10,
          background: '#0c1638',
          border: '1.5px solid rgba(120, 156, 255, 0.22)',
          marginBottom: 12,
        }}
      >
        <span style={{ fontSize: 16, fontWeight: 900, color: 'var(--gold)', marginRight: 4 }}>
          玩法模式
        </span>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'choice' ? 'active' : ''}`}
          style={{ padding: '6px 14px', fontSize: 16 }}
          onClick={() => pickTopStyle('choice')}
        >
          <IconGrid size={16} />
          <span>点击选完整单词</span>
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'spelling' ? 'active' : ''}`}
          style={{ padding: '6px 14px', fontSize: 16 }}
          onClick={() => pickTopStyle('spelling')}
        >
          <IconKeyboard size={16} />
          <span>拼写重组</span>
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'mixed' ? 'active' : ''}`}
          style={{ padding: '6px 14px', fontSize: 16 }}
          onClick={() => pickTopStyle('mixed')}
        >
          <IconShuffle size={16} />
          <span>混合</span>
        </button>

        {topStyle === 'choice' && (
          <>
            <span style={{ color: 'rgba(255,255,255,0.2)', margin: '0 4px' }}>|</span>
            {CHOICE_SUBMODES.map((sub) => {
              const disabled = sub.id === 'picture' && !anyPics;
              return (
                <button
                  key={sub.id}
                  type="button"
                  disabled={disabled}
                  className={`chip-btn ${mode === sub.id ? 'active' : ''}`}
                  style={{
                    padding: '5px 12px',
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

  const activeDesc =
    topStyle === 'spelling'
      ? '点选乱序字母块（单人可直接敲键盘）拼出完整单词'
      : topStyle === 'mixed'
        ? '四选一点选与字母拼写重组随机交替出题'
        : mode === 'picture' && allPics && wordCount
          ? `当前词表 ${wordCount} 个词全部配有 3D 词图，全程不出现中文`
          : CHOICE_SUBMODES.find((s) => s.id === mode)?.desc ?? '';

  return (
    <div className="option-group">
      <div className="option-label">答题玩法</div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr 0.72fr',
          gap: 9,
          marginBottom: 8,
        }}
      >
        <button
          type="button"
          className={`chip-btn ${topStyle === 'choice' ? 'active' : ''}`}
          style={{ padding: '10px 14px', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}
          onClick={() => pickTopStyle('choice')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 18, fontWeight: 900 }}>
            <IconGrid size={18} />
            <span>点击选词 (四选一)</span>
          </div>
          <div style={{ fontSize: 13, opacity: 0.78 }}>给完整单词直接点选</div>
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'spelling' ? 'active' : ''}`}
          style={{ padding: '10px 14px', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}
          onClick={() => pickTopStyle('spelling')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 18, fontWeight: 900 }}>
            <IconKeyboard size={18} />
            <span>拼写重组</span>
          </div>
          <div style={{ fontSize: 13, opacity: 0.78 }}>字母块 / 键盘拼词</div>
        </button>

        <button
          type="button"
          className={`chip-btn ${topStyle === 'mixed' ? 'active' : ''}`}
          style={{ padding: '10px 14px', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}
          onClick={() => pickTopStyle('mixed')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 18, fontWeight: 900 }}>
            <IconShuffle size={18} />
            <span>混合</span>
          </div>
          <div style={{ fontSize: 13, opacity: 0.78 }}>点选 + 拼写</div>
        </button>
      </div>

      {topStyle === 'choice' && (
        <div className="option-row" style={{ marginTop: 6 }}>
          {CHOICE_SUBMODES.map((sub) => {
            const disabled = sub.id === 'picture' && !anyPics;
            return (
              <button
                key={sub.id}
                type="button"
                disabled={disabled}
                className={`chip-btn ${mode === sub.id ? 'active' : ''}`}
                style={{
                  padding: '7px 13px',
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
        </div>
      )}

      <div className="option-hint">{activeDesc}</div>
    </div>
  );
};
