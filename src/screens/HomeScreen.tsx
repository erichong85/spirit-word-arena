import React from 'react';
import { HEROES } from '../data/heroes';
import { audioEngine } from '../engine/audioEngine';
import { IconBook, IconFlame, IconSwords, IconTrophy } from '../components/Icons';

interface HomeScreenProps {
  wrongCount: number;
  p1HeroId: string;
  p2HeroId: string;
  onStartBattleSetup: () => void;
  onOpenCampaign: () => void;
  onOpenWordLists: () => void;
  onOpenWrongBook: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  wrongCount,
  onStartBattleSetup,
  onOpenCampaign,
  onOpenWordLists,
  onOpenWrongBook,
}) => {
  return (
    <div className="home-screen">
      <img
        className="home-bg"
        src="./assets/ui/keyvisual.webp?v=2"
        alt="奇迹单词擂台主视觉"
      />
      <div className="home-vignette" />

      <div className="home-header">
        <img
          className="home-logo-img"
          src="./assets/ui/logo.webp?v=2"
          alt="奇迹单词擂台 SPIRIT WORD ARENA"
        />
        <p className="home-subtitle">
          5 大流派 · {HEROES.length} 位超级英雄 · 看图与拼写双模式
        </p>
      </div>

      <div className="home-bottom">
        <div className="home-actions">
          <button
            type="button"
            className="btn-primary home-cta-main"
            onClick={() => {
              audioEngine.playClick();
              onStartBattleSetup();
            }}
          >
            <IconSwords size={30} />
            <span>开始对战</span>
          </button>

          <button
            type="button"
            className="btn-secondary home-cta-sub"
            onClick={() => {
              audioEngine.playClick();
              onOpenCampaign();
            }}
          >
            <IconTrophy size={24} />
            <span>单人闯关</span>
          </button>

          <button
            type="button"
            className="btn-secondary home-cta-sub"
            onClick={() => {
              audioEngine.playClick();
              onOpenWordLists();
            }}
          >
            <IconBook size={24} />
            <span>词表管理</span>
          </button>

          {wrongCount > 0 && (
            <button
              type="button"
              className="btn-secondary home-cta-sub"
              style={{ borderColor: '#ffb03a', color: '#ffd23f' }}
              onClick={() => {
                audioEngine.playClick();
                onOpenWrongBook();
              }}
            >
              <IconFlame size={24} />
              <span>错词本 ({wrongCount})</span>
            </button>
          )}
        </div>

        <div className="home-meta-line">
          双人同屏 · 打电脑 · 单人闯关 · 离线可用 · 3D Icons by{' '}
          <a
            href="https://www.thiings.co"
            target="_blank"
            rel="noreferrer"
            style={{ color: 'inherit', textDecoration: 'underline' }}
          >
            thiings.co
          </a>
        </div>
      </div>
    </div>
  );
};
