import React from 'react';
import { FACTIONS } from '../data/factions';
import { getHeroById } from '../data/heroes';

interface SuperCutInProps {
  heroId: string;
  side: 0 | 1;
}

export const SuperCutIn: React.FC<SuperCutInProps> = ({ heroId, side }) => {
  const hero = getHeroById(heroId);
  const faction = FACTIONS[hero.faction];

  return (
    <div className="super-cutin">
      <div
        className="super-cutin-band"
        style={{
          background: `
            repeating-linear-gradient(
              -14deg,
              rgba(255,255,255,0.09) 0px,
              rgba(255,255,255,0.09) 4px,
              transparent 4px,
              transparent 22px
            ),
            linear-gradient(105deg, rgba(5,8,20,0.97) 0%, ${faction.primaryColor}e6 46%, rgba(5,8,20,0.97) 100%)
          `,
          flexDirection: side === 0 ? 'row' : 'row-reverse',
        }}
      >
        <img
          className="super-cutin-art"
          src={hero.card}
          alt={hero.nameZh}
          style={{
            transform: side === 1 ? 'scaleX(-1)' : undefined,
            filter: `drop-shadow(0 0 28px ${faction.secondaryColor}) drop-shadow(0 18px 34px rgba(0,0,0,0.9))`,
          }}
        />
        <div
          style={{
            textAlign: side === 0 ? 'left' : 'right',
            animation: 'cutInTitleSlam 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          <div className="super-cutin-sub">
            {faction.nameEn} · {hero.superEn}
          </div>
          <h2 className="super-cutin-title">{hero.superZh}</h2>
          <div className="super-cutin-line">“{hero.superLine}”</div>
        </div>
      </div>
    </div>
  );
};
