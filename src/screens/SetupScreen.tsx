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
import { IconBack, IconBook, IconVolumeOff, IconVolumeOn } from '../components/Icons';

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

const MATCH_LENGTHS: Array<{ id: MatchLength; label: string }> = [
  { id: 'short', label: '短局 (1200血)' },
  { id: 'standard', label: '标准 (2000血)' },
  { id: 'long', label: '长局 (3000血)' },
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
          <h2 className="page-title">选词表与规则</h2>
        </div>
      </div>

      <div className="setup-grid">
        <div className="glass-panel setup-col">
          <div className="setup-col-head">
            <h3 className="setup-col-title">词表 ({filteredLists.length})</h3>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '8px 18px', fontSize: 16 }}
              onClick={() => {
                audioEngine.playClick();
                onManageLists();
              }}
            >
              <IconBook size={17} />
              <span>管理词表</span>
            </button>
          </div>

          <div className="filter-row">
            {GRADE_FILTERS.map((g) => (
              <button
                key={g}
                type="button"
                className={`chip-btn ${filter === g ? 'active' : ''}`}
                style={{ padding: '7px 16px', fontSize: 16 }}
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
                      {list.builtin ? list.grade : '我的'}
                    </span>
                  </div>
                  <div className="wordlist-card-meta">
                    <span>{list.words.length} 词</span>
                    {isAllPic ? (
                      <span className="pic-badge">全配图</span>
                    ) : (
                      <span>{list.unit}</span>
                    )}
                  </div>
                </button>
              );
            })}
            {filteredLists.length === 0 && (
              <div style={{ color: 'var(--text-2)', padding: 20, fontSize: 17 }}>
                暂无自定义词表，点击右上角「管理词表」新建或导入。
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel setup-col">
          <div className="setup-col-head">
            <h3 className="setup-col-title">对战配置</h3>
          </div>

          <PlayModeSelector
            mode={config.questionMode}
            anyPics={anyPics}
            allPics={allPics}
            wordCount={activeList?.words.length}
            onChangeMode={(questionMode) => onChangeConfig({ questionMode })}
          />

          <div className="option-group">
            <div className="option-label">对局长度</div>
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
            <div className="option-label">每题时间</div>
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
                  { id: 'faction', label: '流派专属大招' },
                  { id: 'fair', label: '经典公平 (统一 300 伤)' },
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
                ? '炙阳 340 伤 · 极寒冰冻 1.5s · 疾电返能保连 · 星机补盾 · 青灵回血 120'
                : '全英雄统一 300 伤大招，纯拼词汇量与手速'}
            </div>
          </div>

          <div className="option-group" style={{ marginBottom: 0 }}>
            <div className="option-label">读单词</div>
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
                <IconVolumeOn size={17} />
                <span>开启朗读</span>
              </button>
              <button
                type="button"
                className={`chip-btn ${!config.ttsEnabled ? 'active' : ''}`}
                onClick={() => {
                  audioEngine.playClick();
                  onChangeConfig({ ttsEnabled: false });
                }}
              >
                <IconVolumeOff size={17} />
                <span>关闭</span>
              </button>
            </div>
            {config.ttsEnabled && !hasVoice && (
              <div className="option-hint" style={{ color: '#fca5a5' }}>
                当前浏览器未检测到本地英文语音包，将回退系统默认语音。
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="page-bottombar">
        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '14px 34px', fontSize: 21 }}
          onClick={() => {
            audioEngine.playClick();
            onBack();
          }}
        >
          <IconBack size={20} />
          <span>返回</span>
        </button>

        <button
          type="button"
          className="btn-primary"
          style={{ padding: '16px 52px', fontSize: 25 }}
          onClick={() => {
            audioEngine.playClick();
            onNextToHeroes();
          }}
        >
          <span>选英雄 →</span>
        </button>
      </div>
    </div>
  );
};
