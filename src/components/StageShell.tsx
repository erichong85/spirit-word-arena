import React, { useEffect, useState } from 'react';
import { audioEngine } from '../engine/audioEngine';
import {
  IconExitFullscreen,
  IconFullscreen,
  IconVolumeOff,
  IconVolumeOn,
} from './Icons';

interface StageShellProps {
  muted: boolean;
  isBattle?: boolean;
  onToggleMute: () => void;
  children: React.ReactNode;
}

export const StageShell: React.FC<StageShellProps> = ({
  muted,
  isBattle = false,
  onToggleMute,
  children,
}) => {
  const [scale, setScale] = useState(1);
  const [isPortrait, setIsPortrait] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setScale(Math.min(vw / 1920, vh / 1080));
      setIsPortrait(vh > vw && vw < 900);
    };
    updateScale();
    window.addEventListener('resize', updateScale);

    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', updateScale);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const handleFullscreen = () => {
    audioEngine.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const iconSize = isBattle ? 18 : 22;

  return (
    <div className="stage-viewport">
      <div
        className="stage-canvas"
        style={{
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        <div className={`stage-top-tools ${isBattle ? 'battle-compact' : ''}`}>
          <button
            type="button"
            className="tool-icon-btn"
            onClick={onToggleMute}
            title={muted ? '开启声音' : '静音'}
            aria-label={muted ? '开启声音' : '静音'}
          >
            {muted ? <IconVolumeOff size={iconSize} /> : <IconVolumeOn size={iconSize} />}
          </button>
          <button
            type="button"
            className="tool-icon-btn"
            onClick={handleFullscreen}
            title={isFullscreen ? '退出全屏' : '全屏显示'}
            aria-label={isFullscreen ? '退出全屏' : '全屏显示'}
          >
            {isFullscreen ? (
              <IconExitFullscreen size={iconSize} />
            ) : (
              <IconFullscreen size={iconSize} />
            )}
          </button>
        </div>

        {children}
      </div>

      {isPortrait && (
        <div className="portrait-tip">
          建议横屏或在平板 / 电脑 / 教室大屏游玩，双人同屏体验更佳
        </div>
      )}
    </div>
  );
};
