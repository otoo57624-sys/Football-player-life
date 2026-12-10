import { useEffect, useState } from 'react';
import { pixelAudio } from './engine/audio';
import {
  addHallOfFameEntry,
  applyMatchResult,
  createManagerModeFromCareer,
  deleteSaveSlot,
  loadHallOfFame,
  loadSaveSlots,
  normalizeLoadedSlot,
  retirePlayerAndCreateEnding,
  saveGameSlot,
} from './engine/careerEngine';
import { createMatchSession } from './engine/matchEngine';
import type {
  AppearanceConfig,
  BirthDestiny,
  Fixture,
  GameScreen,
  Gender,
  HallOfFameEntry,
  ManagerModeState,
  MatchSession,
  PlayerState,
  PositionGroup,
  SaveSlot,
  SettingsState,
  WorldState,
} from './engine/types';
import { createInitialPlayerState, generateWorldUniverse } from './engine/worldGen';
import { PixelFxProvider, StadiumAtmosphere } from './ui/PixelFx';
import { GlobalSettingsButton } from './ui/SettingsModal';
import { CareerHubPage } from './ui/pages/CareerHubPage';
import { CreatePlayerPage } from './ui/pages/CreatePlayerPage';
import { EndingPage } from './ui/pages/EndingPage';
import { HallOfFamePage } from './ui/pages/HallOfFamePage';
import { MatchPage } from './ui/pages/MatchPage';
import { TitlePage } from './ui/pages/TitlePage';

const SETTINGS_STORAGE_KEY = 'fpl_1in8b_settings_v1';

const DEFAULT_SETTINGS: SettingsState = {
  language: 'th',
  thaiFont: 'chakra',
  uiScale: 100,
  autoFit: true,
  bgmVolume: 0.35,
  sfxVolume: 0.65,
  bgmMuted: false,
  sfxMuted: false,
  matchSpeed: 1,
  reducedMotion: false,
};

function loadInitialSettings(): SettingsState {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SettingsState>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [settings, setSettings] = useState<SettingsState>(loadInitialSettings);
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [saveSlots, setSaveSlots] = useState<SaveSlot[]>(() => loadSaveSlots());
  const [hofEntries, setHofEntries] = useState<HallOfFameEntry[]>(() => loadHallOfFame());
  const [activeSlotId, setActiveSlotId] = useState<string>('slot_1');
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [world, setWorld] = useState<WorldState | null>(null);
  const [managerMode, setManagerMode] = useState<ManagerModeState | null>(null);
  const [matchSession, setMatchSession] = useState<MatchSession | null>(null);

  useEffect(() => {
    pixelAudio.updateSettings(settings);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      document.documentElement.lang = settings.language;
    }
  }, [settings]);

  useEffect(() => {
    if (screen === 'TITLE' || screen === 'HALL_OF_FAME') {
      pixelAudio.setTrack('title');
    } else if (screen === 'MATCH') {
      pixelAudio.setTrack(
        matchSession?.fixture.competitionType === 'continental_cup' ||
          matchSession?.fixture.competitionType === 'world_cup'
          ? 'final'
          : 'match',
      );
    } else if (screen === 'ENDING') {
      pixelAudio.setTrack('legacy');
    } else {
      pixelAudio.setTrack('menu');
    }
  }, [screen, matchSession?.fixture.competitionType]);

  const persistActiveState = (
    nextPlayer: PlayerState,
    nextWorld: WorldState,
    nextManager: ManagerModeState | null = managerMode,
    slotId: string = activeSlotId,
  ) => {
    const slots = saveGameSlot({
      slotId,
      updatedAt: new Date().toISOString(),
      player: nextPlayer,
      world: nextWorld,
      managerMode: nextManager,
    });
    setSaveSlots(slots);
  };

  const handleStartCareer = (params: {
    name: string;
    gender: Gender;
    preferredPosition: PositionGroup;
    appearance: AppearanceConfig;
    birth: BirthDestiny;
  }) => {
    const newWorld = generateWorldUniverse(params.birth.seed, params.gender, params.birth);
    const newPlayer = createInitialPlayerState({ ...params, world: newWorld });
    const newSlotId = `slot_${Date.now()}`;
    setActiveSlotId(newSlotId);
    setWorld(newWorld);
    setPlayer(newPlayer);
    setManagerMode(null);
    setMatchSession(null);
    persistActiveState(newPlayer, newWorld, null, newSlotId);
    setScreen('CAREER');
  };

  const handleLoadSlot = (slot: SaveSlot) => {
    setActiveSlotId(slot.slotId);
    setPlayer(slot.player);
    setWorld(slot.world);
    setManagerMode(slot.managerMode);
    setMatchSession(null);
    setScreen(slot.player.retired && !slot.managerMode?.active ? 'ENDING' : 'CAREER');
  };

  const handlePlayMatch = (fixture: Fixture) => {
    if (!player || !world) return;
    const homeClub = world.clubs[fixture.homeClubId]!;
    const awayClub = world.clubs[fixture.awayClubId]!;
    const session = createMatchSession({
      fixture,
      homeClub,
      awayClub,
      player,
      seed: world.seed,
    });
    setMatchSession(session);
    setScreen('MATCH');
  };

  const handleFinishMatch = (finalSession: MatchSession) => {
    if (!player || !world) return;
    const res = applyMatchResult(player, world, finalSession);
    setPlayer(res.player);
    setWorld(res.world);
    setMatchSession(null);
    persistActiveState(res.player, res.world);
    setScreen('CAREER');
  };

  const handleRetire = () => {
    if (!player || !world) return;
    const res = retirePlayerAndCreateEnding(player, world);
    const nextHof = addHallOfFameEntry(res.hofEntry);
    setHofEntries(nextHof);
    setPlayer(res.player);
    persistActiveState(res.player, world);
    setScreen('ENDING');
  };

  const handleBecomeManager = () => {
    if (!player || !world) return;
    const mgr = createManagerModeFromCareer(player, world);
    setManagerMode(mgr);
    persistActiveState(player, world, mgr);
    setScreen('CAREER');
  };

  const handleExportJson = () => {
    if (!player || !world) return;
    const payload: SaveSlot = {
      slotId: activeSlotId,
      updatedAt: new Date().toISOString(),
      player,
      world,
      managerMode,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `football-player-life-${player.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as SaveSlot;
      if (!parsed.player || !parsed.world || !parsed.player.contract) return false;
      const normalized = normalizeLoadedSlot(parsed);
      const importedId = normalized.slotId || `slot_${Date.now()}`;
      setActiveSlotId(importedId);
      setPlayer(normalized.player);
      setWorld(normalized.world);
      setManagerMode(normalized.managerMode ?? null);
      persistActiveState(
        normalized.player,
        normalized.world,
        normalized.managerMode ?? null,
        importedId,
      );
      setScreen(normalized.player.retired && !normalized.managerMode?.active ? 'ENDING' : 'CAREER');
      return true;
    } catch {
      return false;
    }
  };

  const fontClass =
    settings.thaiFont === 'noto-serif'
      ? 'font-thai-noto'
      : settings.thaiFont === 'ibm-plex'
        ? 'font-thai-ibm'
        : 'font-thai-chakra';

  const scaleFactor = settings.autoFit ? 1 : settings.uiScale / 100;
  const reducedMotion = Boolean(settings.reducedMotion);

  return (
    <PixelFxProvider reducedMotion={reducedMotion}>
      <div
        className={`relative min-h-screen pixel-turf-bg safe-area-shell ${fontClass} ${
          reducedMotion ? 'reduced-motion' : ''
        }`}
        style={{
          fontSize: `${Math.round(16 * scaleFactor)}px`,
        }}
      >
        <StadiumAtmosphere reducedMotion={reducedMotion} />

        {/* Persistent Pixel Gear Settings Button on EVERY Screen */}
        <GlobalSettingsButton
          settings={settings}
          onUpdate={setSettings}
          hasActiveGame={Boolean(player && world && screen !== 'TITLE')}
          onSaveNow={() => {
            if (player && world) persistActiveState(player, world);
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onReturnToTitle={() => {
            setMatchSession(null);
            setScreen('TITLE');
          }}
        />

        <div key={screen} className="relative z-10 animate-screen-in">
          {screen === 'TITLE' && (
            <TitlePage
              language={settings.language}
              saveSlots={saveSlots}
              hofCount={hofEntries.length}
              onToggleLanguage={() =>
                setSettings((prev) => ({
                  ...prev,
                  language: prev.language === 'th' ? 'en' : 'th',
                }))
              }
              onStartNewCareer={() => setScreen('CREATE')}
              onLoadSlot={handleLoadSlot}
              onDeleteSlot={(id) => setSaveSlots(deleteSaveSlot(id))}
              onOpenHallOfFame={() => setScreen('HALL_OF_FAME')}
            />
          )}

          {screen === 'CREATE' && (
            <CreatePlayerPage
              language={settings.language}
              onBack={() => setScreen('TITLE')}
              onStartCareer={handleStartCareer}
            />
          )}

          {screen === 'CAREER' && player && world && (
            <CareerHubPage
              language={settings.language}
              player={player}
              world={world}
              managerMode={managerMode}
              onUpdateState={(nextPlayer, nextWorld, nextMgr) => {
                setPlayer(nextPlayer);
                setWorld(nextWorld);
                if (nextMgr !== undefined) setManagerMode(nextMgr);
                persistActiveState(
                  nextPlayer,
                  nextWorld,
                  nextMgr !== undefined ? nextMgr : managerMode,
                );
              }}
              onPlayMatch={handlePlayMatch}
              onRetire={handleRetire}
            />
          )}

          {screen === 'MATCH' && player && world && matchSession && (
            <MatchPage
              language={settings.language}
              player={player}
              seed={world.seed}
              session={matchSession}
              matchSpeed={settings.matchSpeed}
              onChangeSpeed={(spd) => setSettings((prev) => ({ ...prev, matchSpeed: spd }))}
              onUpdateSession={setMatchSession}
              onFinishMatch={handleFinishMatch}
            />
          )}

          {screen === 'ENDING' && player && world && (
            <EndingPage
              language={settings.language}
              player={player}
              world={world}
              onBecomeManager={handleBecomeManager}
              onViewHallOfFame={() => setScreen('HALL_OF_FAME')}
              onReturnToTitle={() => setScreen('TITLE')}
            />
          )}

          {screen === 'HALL_OF_FAME' && (
            <HallOfFamePage
              language={settings.language}
              entries={hofEntries}
              onBack={() => setScreen('TITLE')}
            />
          )}
        </div>
      </div>
    </PixelFxProvider>
  );
}

export default App;
