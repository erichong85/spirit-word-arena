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
          background: `linear-gradient(105deg, rgba(6,10,28,0.96) 0%, ${faction.primaryColor}dd 48%, rgba(6,10,28,0.96) 100%)`,
          flexDirection: side === 0 ? 'row' : 'row-reverse',
        }}
      >
        <img
          className="super-cutin-art"
          src={hero.card}
          alt={hero.nameZh}
          style={side === 1 ? { transform: 'scaleX(-1)' } : undefined}
        />
        <div style={{ textAlign: side === 0 ? 'left' : 'right' }}>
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
