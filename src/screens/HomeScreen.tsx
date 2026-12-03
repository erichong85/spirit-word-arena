import React from 'react';
import { getHeroById } from '../data/heroes';
import { audioEngine } from '../engine/audioEngine';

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
  p1HeroId,
  p2HeroId,
  onStartBattleSetup,
  onOpenCampaign,
  onOpenWordLists,
  onOpenWrongBook,
}) => {
  const leftHero = getHeroById(p1HeroId);
  const rightHero = getHeroById(p2HeroId);

  return (
    <div className="home-screen">
      <img
        className="home-bg"
        src="./assets/ui/keyvisual.webp"
        alt="幻灵单词擂台主视觉"
      />
      <div className="home-vignette" />

      <div className="home-hero-showcase">
        <img
          className="home-fighter-left anim-breathe"
          src={leftHero.idle}
          alt={leftHero.nameZh}
        />
        <img
          className="home-fighter-right anim-breathe"
          src={rightHero.idle}
          alt={rightHero.nameZh}
        />
      </div>

      <div className="home-header">
        <div className="home-badge">
          ⚡ 幻灵武道馆 · 5 大流派 · 15 位原创幻灵 · 离线可用
        </div>
        <h1 className="home-title-zh">幻灵单词擂台</h1>
        <div className="home-title-en">SPIRIT WORD ARENA</div>
        <p className="home-subtitle">
          双人同屏抢答出招 · 看图无中文 · 拼写字母重组 · 50 关单人闯关
        </p>
      </div>

      <div className="home-actions">
        <button
          type="button"
          className="btn-primary home-cta-main"
          onClick={() => {
            audioEngine.playClick();
            onStartBattleSetup();
          }}
        >
          🥊 开始对战
        </button>

        <button
          type="button"
          className="btn-secondary home-cta-sub"
          onClick={() => {
            audioEngine.playClick();
            onOpenCampaign();
          }}
        >
          🏆 单人闯关 (50 关)
        </button>

        <button
          type="button"
          className="btn-secondary home-cta-sub"
          onClick={() => {
            audioEngine.playClick();
            onOpenWordLists();
          }}
        >
          📚 词表管理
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
            🔥 错词本 ({wrongCount})
          </button>
        )}
      </div>

      <div className="home-footer-pills">
        <span>⌨️ P1: A S D F · P2: J K L ;</span>
        <span>🖐️ 支持大屏触控双人同时点</span>
        <span>🔊 内置英文朗读 + 错词回炉</span>
        <span>🛡️ 五大流派专属大招 / 公平赛一键切换</span>
      </div>
    </div>
  );
};
