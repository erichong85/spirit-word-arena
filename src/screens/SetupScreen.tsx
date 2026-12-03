import React, { useMemo, useState } from 'react';
import type {
  GradeLevel,
  MatchConfig,
  MatchLength,
  QuestionMode,
  SkillMode,
  WordList,
} from '../data/types';
import { listHasAllPictures, listHasAnyPictures } from '../data/wordLists';
import { audioEngine } from '../engine/audioEngine';
import { PlayModeSelector } from '../components/PlayModeSelector';

interface SetupScreenProps {
  config: MatchConfig;
  wordLists: WordList[];
  onChangeConfig: (patch: Partial<MatchConfig>) => void;
  onBack: () => void;
  onManageLists: () => void;
  onNextToHeroes: () => void;
}

const GRADE_FILTERS: Array<'全部' | GradeLevel | '我的'> = [
  '全部',
  '小学',
  '初中',
  '高中',
  '我的',
];

const MATCH_LENGTHS: Array<{ id: MatchLength; label: string; hp: number }> = [
  { id: 'short', label: '短局 (1200血)', hp: 1200 },
  { id: 'standard', label: '标准 (2000血)', hp: 2000 },
  { id: 'long', label: '长局 (3000血)', hp: 3000 },
];

const TIME_OPTIONS = [5, 8, 10, 15, 0];

export const SetupScreen: React.FC<SetupScreenProps> = ({
  config,
  wordLists,
  onChangeConfig,
  onBack,
  onManageLists,
  onNextToHeroes,
}) => {
  const [filter, setFilter] = useState<'全部' | GradeLevel | '我的'>('全部');

  const filteredLists = useMemo(() => {
    return wordLists.filter((list) => {
      if (filter === '全部') return true;
      if (filter === '我的') return !list.builtin;
      return list.grade === filter;
    });
  }, [wordLists, filter]);

  const activeList =
    wordLists.find((l) => l.id === config.listId) ?? wordLists[0];
  const allPics = activeList ? listHasAllPictures(activeList) : false;
  const anyPics = activeList ? listHasAnyPictures(activeList) : false;
  const hasVoice = audioEngine.hasEnglishVoice();

  const handleSelectList = (list: WordList) => {
    audioEngine.playClick();
    const nextMode: QuestionMode =
      config.questionMode === 'picture' && !listHasAnyPictures(list)
        ? 'zh2en'
        : config.questionMode;
    onChangeConfig({ listId: list.id, questionMode: nextMode });
  };

  return (
    <div className="page-screen">
      <div className="page-topbar">
        <div className="page-title-group">
          <span className="page-step-badge">STEP 1 · 备战</span>
          <h2 className="page-title">选择词表与对战规则</h2>
        </div>
      </div>

      <div className="setup-grid">
        {/* Left: Word List Picker */}
        <div className="glass-panel setup-col">
          <div className="setup-col-head">
            <h3 className="setup-col-title">📖 选词表 ({filteredLists.length})</h3>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '10px 20px', fontSize: 18 }}
              onClick={() => {
                audioEngine.playClick();
                onManageLists();
              }}
            >
              ⚙️ 管理词表 / 导入
            </button>
          </div>

          <div className="filter-row">
            {GRADE_FILTERS.map((g) => (
              <button
                key={g}
                type="button"
                className={`chip-btn ${filter === g ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.playClick();
                  setFilter(g);
                }}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="wordlist-scroll">
            {filteredLists.map((list) => {
              const selected = list.id === activeList?.id;
              const isAllPic = listHasAllPictures(list);
              return (
                <button
                  key={list.id}
                  type="button"
                  className={`wordlist-card ${selected ? 'selected' : ''}`}
                  onClick={() => handleSelectList(list)}
                >
                  <div className="wordlist-card-top">
                    <span className="wordlist-card-name">{list.name}</span>
                    <span className="grade-tag">
                      {list.builtin ? list.grade : '自定义'}
                    </span>
                  </div>
                  <div className="wordlist-card-meta">
                    <span>{list.words.length} 词</span>
                    {isAllPic ? (
                      <span className="pic-badge">🖼️ 全配图</span>
                    ) : (
                      <span>{list.unit}</span>
                    )}
                  </div>
                </button>
              );
            })}
            {filteredLists.length === 0 && (
              <div style={{ color: 'var(--text-2)', padding: 24, fontSize: 18 }}>
                还没有自定义词表，点击右上角「管理词表」新建或粘贴导入。
              </div>
            )}
          </div>
        </div>

        {/* Right: Match Rules */}
        <div className="glass-panel setup-col">
          <div className="setup-col-head">
            <h3 className="setup-col-title">⚔️ 对战规则配置</h3>
          </div>

          <PlayModeSelector
            mode={config.questionMode}
            anyPics={anyPics}
            allPics={allPics}
            wordCount={activeList?.words.length}
            onChangeMode={(questionMode) => onChangeConfig({ questionMode })}
          />

          <div className="option-group">
            <div className="option-label">对局长度（初始血量）</div>
            <div className="option-row">
              {MATCH_LENGTHS.map((len) => (
                <button
                  key={len.id}
                  type="button"
                  className={`chip-btn ${config.matchLength === len.id ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.playClick();
                    onChangeConfig({ matchLength: len.id });
                  }}
                >
                  {len.label}
                </button>
              ))}
            </div>
          </div>

          <div className="option-group">
            <div className="option-label">每题限时</div>
            <div className="option-row">
              {TIME_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={`chip-btn ${config.timeLimitSec === sec ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.playClick();
                    onChangeConfig({ timeLimitSec: sec });
                  }}
                >
                  {sec === 0 ? '不限时' : `${sec} 秒`}
                </button>
              ))}
            </div>
          </div>

          <div className="option-group">
            <div className="option-label">大招规则</div>
            <div className="option-row">
              {(
                [
                  { id: 'faction', label: '✨ 五大流派专属大招' },
                  { id: 'fair', label: '⚖️ 经典公平 (统一 300 伤)' },
                ] as Array<{ id: SkillMode; label: string }>
              ).map((sm) => (
                <button
                  key={sm.id}
                  type="button"
                  className={`chip-btn ${config.skillMode === sm.id ? 'active' : ''}`}
                  onClick={() => {
                    audioEngine.playClick();
                    onChangeConfig({ skillMode: sm.id });
                  }}
                >
                  {sm.label}
                </button>
              ))}
            </div>
            <div className="option-hint">
              {config.skillMode === 'faction'
                ? '炙阳高爆340 · 极寒冰冻1.5s · 疾电返能保连 · 星机补盾 · 青灵回血120'
                : '所有英雄大招统一造成 300 伤害，100% 纯拼词汇量与手速'}
            </div>
          </div>

          <div className="option-group" style={{ marginBottom: 0 }}>
            <div className="option-label">答完朗读单词 (TTS)</div>
            <div className="option-row">
              <button
                type="button"
                className={`chip-btn ${config.ttsEnabled ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.playClick();
                  onChangeConfig({ ttsEnabled: true });
                  audioEngine.speakWord('ready');
                }}
              >
                🔊 开启朗读
              </button>
              <button
                type="button"
                className={`chip-btn ${!config.ttsEnabled ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.playClick();
                  onChangeConfig({ ttsEnabled: false });
                }}
              >
                🔇 关闭朗读
              </button>
            </div>
            {config.ttsEnabled && !hasVoice && (
              <div className="option-hint" style={{ color: '#fca5a5' }}>
                ⚠️ 当前浏览器未检测到本地英文语音包，将尝试系统默认朗读。
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="page-bottombar">
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '16px 40px', fontSize: 24 }}
          onClick={() => {
            audioEngine.playClick();
            onBack();
          }}
        >
          ← 返回主页
        </button>

        <button
          type="button"
          className="btn-primary"
          style={{ padding: '18px 56px', fontSize: 28 }}
          onClick={() => {
            audioEngine.playClick();
            onNextToHeroes();
          }}
        >
          下一步 · 选英雄 →
        </button>
      </div>
    </div>
  );
};
