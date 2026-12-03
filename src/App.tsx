import React, { useEffect, useMemo, useState } from 'react';
import { getCampaignStage } from './data/campaign';
import type {
  CampaignStage,
  MatchConfig,
  SaveData,
  ScreenId,
  WordItem,
  WordList,
} from './data/types';
import { audioEngine } from './engine/audioEngine';
import {
  getAllWordLists,
  loadSaveData,
  persistSaveData,
  recordAiResult,
  recordWrongWords,
} from './engine/storage';
import { StageShell } from './components/StageShell';
import { WrongWordsModal } from './components/WrongWordsModal';
import { HomeScreen } from './screens/HomeScreen';
import { SetupScreen } from './screens/SetupScreen';
import { HeroSelectScreen } from './screens/HeroSelectScreen';
import { CampaignScreen } from './screens/CampaignScreen';
import { WordListsScreen } from './screens/WordListsScreen';
import { BattleScreen } from './screens/BattleScreen';

export const App: React.FC = () => {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenId>('home');
  const [prevScreenBeforeLists, setPrevScreenBeforeLists] =
    useState<ScreenId>('home');
  const [battleKey, setBattleKey] = useState(0);
  const [activeBattleConfig, setActiveBattleConfig] = useState<MatchConfig>(
    () => save.config,
  );
  const [showWrongModal, setShowWrongModal] = useState(false);

  const allWordLists = useMemo(() => getAllWordLists(save), [save]);

  useEffect(() => {
    persistSaveData(save);
  }, [save]);

  useEffect(() => {
    audioEngine.setMuted(save.muted);
  }, [save.muted]);

  const updateConfig = (patch: Partial<MatchConfig>) => {
    setSave((prev) => ({
      ...prev,
      config: { ...prev.config, ...patch },
    }));
  };

  const launchStandardBattle = () => {
    const cleanConfig: MatchConfig = {
      ...save.config,
      campaignStage: undefined,
      customWordsOverride: undefined,
      customListTitle: undefined,
    };
    setActiveBattleConfig(cleanConfig);
    setBattleKey((k) => k + 1);
    setScreen('battle');
  };

  const launchCampaignStage = (stage: CampaignStage) => {
    const stageConfig: MatchConfig = {
      ...save.config,
      opponentMode: 'ai',
      p2HeroId: stage.heroId,
      p2Name: stage.opponentTitle,
      campaignStage: stage.stage,
      customWordsOverride: undefined,
      customListTitle: undefined,
    };
    setActiveBattleConfig(stageConfig);
    setBattleKey((k) => k + 1);
    setScreen('battle');
  };

  const launchWrongWordsBattle = (words: WordItem[]) => {
    setShowWrongModal(false);
    const hasAllPics = words.every((w) => Boolean(w.pic));
    const practiceConfig: MatchConfig = {
      ...save.config,
      opponentMode: 'ai',
      questionMode:
        save.config.questionMode === 'picture' && !hasAllPics
          ? 'mixed'
          : save.config.questionMode,
      campaignStage: undefined,
      customWordsOverride: words,
      customListTitle: '错词特训',
    };
    setActiveBattleConfig(practiceConfig);
    setBattleKey((k) => k + 1);
    setScreen('battle');
  };

  const handleMatchFinished = (res: {
    winner: 0 | 1;
    p1Missed: WordItem[];
    p1Recovered: string[];
    p2Missed: WordItem[];
    p2Recovered: string[];
    stars?: number;
    campaignStage?: number;
  }) => {
    setSave((prev) => {
      const nextNotebook = recordWrongWords(
        prev.wrongNotebook,
        activeBattleConfig.opponentMode === 'pvp' && !activeBattleConfig.campaignStage
          ? [...res.p1Missed, ...res.p2Missed]
          : res.p1Missed,
        activeBattleConfig.opponentMode === 'pvp' && !activeBattleConfig.campaignStage
          ? [...res.p1Recovered, ...res.p2Recovered]
          : res.p1Recovered,
      );

      let nextAiRecords = prev.aiRecords;
      let nextUnlocked = prev.campaignUnlocked;
      const nextStars = { ...prev.campaignStars };

      if (res.campaignStage) {
        if (res.winner === 0) {
          nextStars[res.campaignStage] = Math.max(
            nextStars[res.campaignStage] ?? 0,
            res.stars ?? 1,
          );
          if (res.campaignStage >= nextUnlocked && nextUnlocked < 50) {
            nextUnlocked = res.campaignStage + 1;
          }
        }
      } else if (activeBattleConfig.opponentMode === 'ai') {
        nextAiRecords = recordAiResult(
          prev.aiRecords,
          activeBattleConfig.aiTier,
          res.winner === 0,
        );
      }

      return {
        ...prev,
        wrongNotebook: nextNotebook,
        aiRecords: nextAiRecords,
        campaignUnlocked: nextUnlocked,
        campaignStars: nextStars,
      };
    });
  };

  const activeWordList: WordList =
    allWordLists.find((l) => l.id === activeBattleConfig.listId) ??
    allWordLists[0];
  const battleWords =
    activeBattleConfig.customWordsOverride &&
    activeBattleConfig.customWordsOverride.length >= 4
      ? activeBattleConfig.customWordsOverride
      : activeWordList.words;
  const battleListTitle =
    activeBattleConfig.customListTitle ?? activeWordList.name;

  return (
    <StageShell
      muted={save.muted}
      isBattle={screen === 'battle'}
      onToggleMute={() =>
        setSave((prev) => ({ ...prev, muted: !prev.muted }))
      }
    >
      {screen === 'home' && (
        <HomeScreen
          wrongCount={Object.keys(save.wrongNotebook).length}
          p1HeroId={save.config.p1HeroId}
          p2HeroId={save.config.p2HeroId}
          onStartBattleSetup={() => setScreen('setup')}
          onOpenCampaign={() => setScreen('campaign')}
          onOpenWordLists={() => {
            setPrevScreenBeforeLists('home');
            setScreen('lists');
          }}
          onOpenWrongBook={() => setShowWrongModal(true)}
        />
      )}

      {screen === 'setup' && (
        <SetupScreen
          config={save.config}
          wordLists={allWordLists}
          onChangeConfig={updateConfig}
          onBack={() => setScreen('home')}
          onManageLists={() => {
            setPrevScreenBeforeLists('setup');
            setScreen('lists');
          }}
          onNextToHeroes={() => setScreen('heroes')}
        />
      )}

      {screen === 'heroes' && (
        <HeroSelectScreen
          config={save.config}
          aiRecords={save.aiRecords}
          onChangeConfig={updateConfig}
          onBack={() => setScreen('setup')}
          onStartBattle={launchStandardBattle}
        />
      )}

      {screen === 'campaign' && (
        <CampaignScreen
          save={save}
          wordLists={allWordLists}
          onChangeConfig={updateConfig}
          onStartStage={launchCampaignStage}
          onOpenWrongBook={() => setShowWrongModal(true)}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'lists' && (
        <WordListsScreen
          wordLists={allWordLists}
          customLists={save.customLists}
          onSaveCustomList={(list) =>
            setSave((prev) => {
              const idx = prev.customLists.findIndex((l) => l.id === list.id);
              const nextCustom = [...prev.customLists];
              if (idx >= 0) nextCustom[idx] = list;
              else nextCustom.unshift(list);
              return { ...prev, customLists: nextCustom };
            })
          }
          onDeleteCustomList={(id) =>
            setSave((prev) => ({
              ...prev,
              customLists: prev.customLists.filter((l) => l.id !== id),
              config:
                prev.config.listId === id
                  ? { ...prev.config, listId: 'elem-animals' }
                  : prev.config,
            }))
          }
          onImportLists={(lists) =>
            setSave((prev) => ({
              ...prev,
              customLists: [...lists, ...prev.customLists],
            }))
          }
          onBack={() => setScreen(prevScreenBeforeLists)}
        />
      )}

      {screen === 'battle' && (
        <BattleScreen
          key={battleKey}
          config={activeBattleConfig}
          words={battleWords}
          listTitle={battleListTitle}
          aiRecords={save.aiRecords}
          onMatchFinished={handleMatchFinished}
          onRematch={() => setBattleKey((k) => k + 1)}
          onNextCampaignStage={
            activeBattleConfig.campaignStage &&
            activeBattleConfig.campaignStage < 50
              ? () =>
                  launchCampaignStage(
                    getCampaignStage(activeBattleConfig.campaignStage! + 1),
                  )
              : undefined
          }
          onChangeSetup={() =>
            setScreen(activeBattleConfig.campaignStage ? 'campaign' : 'setup')
          }
          onBackHome={() => setScreen('home')}
        />
      )}

      {showWrongModal && (
        <WrongWordsModal
          notebook={save.wrongNotebook}
          questionMode={save.config.questionMode}
          onChangeMode={(questionMode) => updateConfig({ questionMode })}
          onClose={() => setShowWrongModal(false)}
          onPracticeNow={launchWrongWordsBattle}
          onRemoveWord={(key) =>
            setSave((prev) => {
              const next = { ...prev.wrongNotebook };
              delete next[key];
              return { ...prev, wrongNotebook: next };
            })
          }
          onClearAll={() =>
            setSave((prev) => ({ ...prev, wrongNotebook: {} }))
          }
        />
      )}
    </StageShell>
  );
};

export default App;
