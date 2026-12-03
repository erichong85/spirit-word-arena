import React, { useState } from 'react';
import { CAMPAIGN_STAGES } from '../data/campaign';
import { FACTIONS } from '../data/factions';
import { HEROES, getHeroById } from '../data/heroes';
import type { CampaignStage, MatchConfig, QuestionMode, SaveData, WordList } from '../data/types';
import { listHasAllPictures, listHasAnyPictures } from '../data/wordLists';
import { audioEngine } from '../engine/audioEngine';
import { PlayModeSelector } from '../components/PlayModeSelector';

interface CampaignScreenProps {
  save: SaveData;
  wordLists: WordList[];
  onChangeConfig: (patch: Partial<MatchConfig>) => void;
  onStartStage: (stage: CampaignStage) => void;
  onOpenWrongBook: () => void;
  onBack: () => void;
}

export const CampaignScreen: React.FC<CampaignScreenProps> = ({
  save,
  wordLists,
  onChangeConfig,
  onStartStage,
  onOpenWrongBook,
  onBack,
}) => {
  const initialPage = Math.min(5, Math.ceil(save.campaignUnlocked / 10));
  const [page, setPage] = useState(initialPage);
  const [showHeroModal, setShowHeroModal] = useState(false);

  const pageStages = CAMPAIGN_STAGES.filter((s) => s.page === page);
  const pageFaction = FACTIONS[pageStages[0].faction];
  const activeHero = getHeroById(save.config.p1HeroId);
  const activeList =
    wordLists.find((l) => l.id === save.config.listId) ?? wordLists[0];
  const wrongCount = Object.keys(save.wrongNotebook).length;
  const totalStars = Object.values(save.campaignStars).reduce((a, b) => a + b, 0);

  const cycleWordList = () => {
    audioEngine.playClick();
    const idx = wordLists.findIndex((l) => l.id === activeList.id);
    const next = wordLists[(idx + 1) % wordLists.length];
    const nextMode: QuestionMode =
      save.config.questionMode === 'picture' && !listHasAnyPictures(next)
        ? 'zh2en'
        : save.config.questionMode;
    onChangeConfig({ listId: next.id, questionMode: nextMode });
  };

  return (
    <div className="page-screen">
      <div className="page-topbar">
        <div className="page-title-group">
          <span
            className="page-step-badge"
            style={{
              borderColor: pageFaction.primaryColor,
              color: pageFaction.secondaryColor,
            }}
          >
            第 {page} / 5 章 · {pageFaction.nameZh}主场
          </span>
          <h2 className="page-title">单人闯关 · 50 关试炼</h2>
        </div>

        <div className="campaign-topbar-right">
          <span
            style={{
              fontSize: 22,
              fontWeight: 900,
              color: 'var(--gold)',
              marginRight: 6,
            }}
          >
            ★ {totalStars} / 150
          </span>

          <button
            type="button"
            className="campaign-hero-pill"
            onClick={cycleWordList}
            title="点击切换闯关词表"
          >
            📖 词表：{activeList.name} ↻
          </button>

          <button
            type="button"
            className="campaign-hero-pill"
            style={{ borderColor: '#ffb03a', color: '#ffd23f' }}
            onClick={() => {
              audioEngine.playClick();
              onOpenWrongBook();
            }}
          >
            🔥 错词本 {wrongCount}
          </button>

          <button
            type="button"
            className="campaign-hero-pill"
            onClick={() => {
              audioEngine.playClick();
              setShowHeroModal(true);
            }}
          >
            <img src={activeHero.avatar} alt={activeHero.nameZh} />
            <span>{activeHero.nameZh} · 换英雄</span>
          </button>
        </div>
      </div>

      {/* Playstyle Selector before entering any stage */}
      <PlayModeSelector
        compact
        mode={save.config.questionMode}
        anyPics={listHasAnyPictures(activeList)}
        allPics={listHasAllPictures(activeList)}
        onChangeMode={(questionMode) => onChangeConfig({ questionMode })}
      />

      {/* 5 Chapter Tabs */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        {[1, 2, 3, 4, 5].map((p) => {
          const st = CAMPAIGN_STAGES[(p - 1) * 10];
          const f = FACTIONS[st.faction];
          return (
            <button
              key={p}
              type="button"
              className={`chip-btn ${page === p ? 'active' : ''}`}
              style={
                page === p
                  ? {
                      borderColor: f.primaryColor,
                      color: f.secondaryColor,
                      background: 'rgba(255,255,255,0.12)',
                    }
                  : undefined
              }
              onClick={() => {
                audioEngine.playClick();
                setPage(p);
              }}
            >
              第 {p} 章 · {f.nameZh} ({(p - 1) * 10 + 1}-{p * 10})
            </button>
          );
        })}
      </div>

      {/* 10 Stage Cards */}
      <div className="campaign-grid">
        {pageStages.map((st) => {
          const hero = getHeroById(st.heroId);
          const locked = st.stage > save.campaignUnlocked;
          const stars = save.campaignStars[st.stage] ?? 0;
          const f = FACTIONS[st.faction];

          return (
            <button
              key={st.stage}
              type="button"
              disabled={locked}
              className={`stage-card ${st.isBoss ? 'boss' : ''} ${locked ? 'locked' : ''}`}
              onClick={() => {
                audioEngine.playClick();
                onStartStage(st);
              }}
            >
              {st.isBoss && <span className="stage-boss-tag">BOSS</span>}
              <div className="stage-num">STAGE {st.stage}</div>
              <img
                className="stage-avatar"
                src={hero.avatar}
                alt={hero.nameZh}
                style={{ borderColor: f.primaryColor }}
              />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 20, fontWeight: 900 }}>
                  {st.opponentTitle}
                </div>
                <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 2 }}>
                  HP {st.maxHp} · 命中 {Math.round(st.accuracy * 100)}%
                </div>
              </div>
              <div className="stage-stars">
                {locked ? (
                  <span style={{ fontSize: 20, color: 'var(--text-2)' }}>🔒 未解锁</span>
                ) : (
                  [1, 2, 3].map((i) => (
                    <span
                      key={i}
                      style={{ opacity: i <= stars ? 1 : 0.22 }}
                    >
                      ★
                    </span>
                  ))
                )}
              </div>
            </button>
          );
        })}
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

        <div style={{ fontSize: 18, color: 'var(--text-2)' }}>
          三星条件：获胜 + 正确率 ≥ 90% + 剩余血量 ≥ 50% · 每 10 关为流派总教头 Boss 战
        </div>
      </div>

      {showHeroModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowHeroModal(false)}
        >
          <div
            className="glass-panel"
            style={{ width: 960, padding: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 18,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 28 }}>选择出战幻灵</h3>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '8px 20px', fontSize: 18 }}
                onClick={() => setShowHeroModal(false)}
              >
                关闭
              </button>
            </div>
            <div className="hero-roster-grid" style={{ maxHeight: 520 }}>
              {HEROES.map((h) => {
                const f = FACTIONS[h.faction];
                return (
                  <button
                    key={h.id}
                    type="button"
                    className={`hero-tile ${h.id === save.config.p1HeroId ? 'selected' : ''}`}
                    onClick={() => {
                      audioEngine.playClick();
                      onChangeConfig({ p1HeroId: h.id });
                      setShowHeroModal(false);
                    }}
                  >
                    <img
                      className="hero-tile-avatar"
                      src={h.avatar}
                      alt={h.nameZh}
                      style={{ borderColor: f.primaryColor }}
                    />
                    <span className="hero-tile-name">{h.nameZh}</span>
                    <span style={{ fontSize: 13, color: f.secondaryColor }}>
                      {f.nameZh}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
