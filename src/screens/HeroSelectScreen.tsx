import React, { useState } from 'react';
import { FACTIONS, FACTION_ORDER } from '../data/factions';
import { HEROES, getHeroById } from '../data/heroes';
import type { AiTierId, FactionId, MatchConfig, SaveData } from '../data/types';
import { AI_TIERS } from '../engine/aiController';
import { audioEngine } from '../engine/audioEngine';
import {
  IconBack,
  IconBot,
  IconRefresh,
  IconShuffle,
  IconSwords,
  IconUsers,
} from '../components/Icons';

interface HeroSelectScreenProps {
  config: MatchConfig;
  aiRecords: SaveData['aiRecords'];
  onChangeConfig: (patch: Partial<MatchConfig>) => void;
  onBack: () => void;
  onStartBattle: () => void;
}

export const HeroSelectScreen: React.FC<HeroSelectScreenProps> = ({
  config,
  aiRecords,
  onChangeConfig,
  onBack,
  onStartBattle,
}) => {
  const [p1FactionFilter, setP1FactionFilter] = useState<'all' | FactionId>('all');
  const [p2FactionFilter, setP2FactionFilter] = useState<'all' | FactionId>('all');

  const p1Hero = getHeroById(config.p1HeroId);
  const p2Hero = getHeroById(config.p2HeroId);
  const p1Faction = FACTIONS[p1Hero.faction];
  const p2Faction = FACTIONS[p2Hero.faction];

  const randomHero = (side: 0 | 1) => {
    audioEngine.playClick();
    const pick = HEROES[Math.floor(Math.random() * HEROES.length)];
    if (side === 0) onChangeConfig({ p1HeroId: pick.id });
    else onChangeConfig({ p2HeroId: pick.id });
  };

  const renderHeroGrid = (
    selectedId: string,
    filter: 'all' | FactionId,
    onPick: (id: string) => void,
  ) => {
    const list =
      filter === 'all' ? HEROES : HEROES.filter((h) => h.faction === filter);
    return (
      <div className="hero-roster-grid">
        {list.map((hero) => {
          const f = FACTIONS[hero.faction];
          return (
            <button
              key={hero.id}
              type="button"
              className={`hero-tile ${hero.id === selectedId ? 'selected' : ''}`}
              onClick={() => {
                audioEngine.playClick();
                onPick(hero.id);
              }}
            >
              <img
                className="hero-tile-avatar"
                src={hero.avatar}
                alt={hero.nameZh}
                style={{ borderColor: f.primaryColor }}
              />
              <span className="hero-tile-name">{hero.nameZh}</span>
              <span style={{ fontSize: 12, color: f.secondaryColor }}>
                {f.nameZh}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="page-screen">
      <div className="page-topbar">
        <div className="page-title-group">
          <span className="page-step-badge">STEP 2 · 选英雄</span>
          <h2 className="page-title">挑选出战幻灵</h2>
        </div>

        <div className="mode-switch">
          <button
            type="button"
            className={`mode-switch-btn ${config.opponentMode === 'pvp' ? 'active' : ''}`}
            onClick={() => {
              audioEngine.playClick();
              onChangeConfig({ opponentMode: 'pvp' });
            }}
          >
            <IconUsers size={19} />
            <span>同学</span>
          </button>
          <button
            type="button"
            className={`mode-switch-btn ${config.opponentMode === 'ai' ? 'active' : ''}`}
            onClick={() => {
              audioEngine.playClick();
              onChangeConfig({ opponentMode: 'ai' });
            }}
          >
            <IconBot size={19} />
            <span>电脑</span>
          </button>
        </div>
      </div>

      <div className="hero-select-split">
        <div className="glass-panel hero-side-panel p1">
          <div className="hero-preview-row">
            <img
              className="hero-preview-img"
              src={p1Hero.card}
              alt={p1Hero.nameZh}
            />
            <div className="hero-preview-info">
              <span
                className="hero-side-tag"
                style={{ background: 'rgba(255, 90, 54, 0.22)', color: '#ff8a6b' }}
              >
                P1 · {p1Faction.nameZh}
              </span>
              <div className="hero-name-line">
                <span className="hero-name-zh">{p1Hero.nameZh}</span>
                <span className="hero-name-en">{p1Hero.nameEn}</span>
              </div>
              <div className="hero-role">
                {p1Hero.titleZh} · {p1Hero.titleEn}
              </div>
              <div className="hero-tagline">“{p1Hero.tagline}”</div>
              <div
                className="hero-super-box"
                style={{ borderLeftColor: p1Faction.primaryColor }}
              >
                <strong>大招 · {p1Hero.superZh}</strong>
                <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 3 }}>
                  {config.skillMode === 'faction'
                    ? p1Faction.ultimateSummary
                    : '公平模式：造成 300 伤害'}
                </div>
              </div>
            </div>
          </div>

          <div className="faction-tabs">
            <button
              type="button"
              className={`faction-tab ${p1FactionFilter === 'all' ? 'active' : ''}`}
              onClick={() => setP1FactionFilter('all')}
            >
              全部
            </button>
            {FACTION_ORDER.map((fid) => (
              <button
                key={fid}
                type="button"
                className={`faction-tab ${p1FactionFilter === fid ? 'active' : ''}`}
                style={
                  p1FactionFilter === fid
                    ? { borderColor: FACTIONS[fid].primaryColor, color: FACTIONS[fid].secondaryColor }
                    : undefined
                }
                onClick={() => setP1FactionFilter(fid)}
              >
                {FACTIONS[fid].nameZh}
              </button>
            ))}
          </div>

          {renderHeroGrid(config.p1HeroId, p1FactionFilter, (id) =>
            onChangeConfig({ p1HeroId: id }),
          )}

          <div className="hero-input-row">
            <input
              className="name-input"
              placeholder="P1 名字（可不填）"
              maxLength={12}
              value={config.p1Name}
              onChange={(e) => onChangeConfig({ p1Name: e.target.value })}
            />
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '0 22px', fontSize: 18 }}
              onClick={() => randomHero(0)}
            >
              <IconShuffle size={18} />
              <span>随机</span>
            </button>
          </div>
        </div>

        <div className="glass-panel hero-side-panel p2">
          <div className="hero-preview-row">
            <img
              className="hero-preview-img"
              src={p2Hero.card}
              alt={p2Hero.nameZh}
              style={{ transform: 'scaleX(-1)' }}
            />
            <div className="hero-preview-info">
              <span
                className="hero-side-tag"
                style={{ background: 'rgba(47, 200, 255, 0.22)', color: '#7dd3fc' }}
              >
                {config.opponentMode === 'ai' ? 'AI' : 'P2'} · {p2Faction.nameZh}
              </span>
              <div className="hero-name-line">
                <span className="hero-name-zh">{p2Hero.nameZh}</span>
                <span className="hero-name-en">{p2Hero.nameEn}</span>
              </div>
              <div className="hero-role">
                {p2Hero.titleZh} · {p2Hero.titleEn}
              </div>
              <div className="hero-tagline">“{p2Hero.tagline}”</div>
              <div
                className="hero-super-box"
                style={{ borderLeftColor: p2Faction.primaryColor }}
              >
                <strong>大招 · {p2Hero.superZh}</strong>
                <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 3 }}>
                  {config.skillMode === 'faction'
                    ? p2Faction.ultimateSummary
                    : '公平模式：造成 300 伤害'}
                </div>
              </div>
            </div>
          </div>

          {config.opponentMode === 'pvp' ? (
            <>
              <div className="faction-tabs">
                <button
                  type="button"
                  className={`faction-tab ${p2FactionFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setP2FactionFilter('all')}
                >
                  全部
                </button>
                {FACTION_ORDER.map((fid) => (
                  <button
                    key={fid}
                    type="button"
                    className={`faction-tab ${p2FactionFilter === fid ? 'active' : ''}`}
                    style={
                      p2FactionFilter === fid
                        ? { borderColor: FACTIONS[fid].primaryColor, color: FACTIONS[fid].secondaryColor }
                        : undefined
                    }
                    onClick={() => setP2FactionFilter(fid)}
                  >
                    {FACTIONS[fid].nameZh}
                  </button>
                ))}
              </div>

              {renderHeroGrid(config.p2HeroId, p2FactionFilter, (id) =>
                onChangeConfig({ p2HeroId: id }),
              )}

              <div className="hero-input-row">
                <input
                  className="name-input"
                  placeholder="P2 名字（可不填）"
                  maxLength={12}
                  value={config.p2Name}
                  onChange={(e) => onChangeConfig({ p2Name: e.target.value })}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '0 22px', fontSize: 18 }}
                  onClick={() => randomHero(1)}
                >
                  <IconShuffle size={18} />
                  <span>随机</span>
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <span style={{ fontSize: 20, fontWeight: 800 }}>电脑难度</span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '7px 16px', fontSize: 16 }}
                  onClick={() => randomHero(1)}
                >
                  <IconRefresh size={16} />
                  <span>换一个</span>
                </button>
              </div>

              <div className="ai-tier-grid">
                {AI_TIERS.map((tier) => {
                  const rec = aiRecords[tier.id] ?? { wins: 0, losses: 0 };
                  const played = rec.wins + rec.losses > 0;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      className={`ai-tier-card ${config.aiTier === tier.id ? 'selected' : ''}`}
                      onClick={() => {
                        audioEngine.playClick();
                        onChangeConfig({ aiTier: tier.id as AiTierId });
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <strong style={{ fontSize: 22 }}>{tier.nameZh}</strong>
                        <span
                          style={{
                            fontSize: 14,
                            color: played ? '#ffd23f' : 'var(--text-2)',
                          }}
                        >
                          {played ? `胜 ${rec.wins} · 负 ${rec.losses}` : '还没打过'}
                        </span>
                      </div>
                      <div style={{ fontSize: 15, color: 'var(--text-2)', marginTop: 5 }}>
                        {tier.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
          <span>返回备战</span>
        </button>

        <button
          type="button"
          className="btn-primary"
          style={{ padding: '16px 64px', fontSize: 28, letterSpacing: 4 }}
          onClick={() => {
            audioEngine.playClick();
            onStartBattle();
          }}
        >
          <IconSwords size={26} />
          <span>开战</span>
        </button>
      </div>
    </div>
  );
};
