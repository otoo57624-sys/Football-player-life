import { useEffect, useState } from 'react';
import { pixelAudio } from './engine/audio';
import {
  addHallOfFameEntry,
  applyMatchResult,
  deleteSaveSlot,
  generateStartingClubOffers,
  loadHallOfFame,
  loadSaveSlots,
  normalizeLoadedSlot,
  resolveFixtureClub,
  retirePlayerAndCreateEnding,
  saveGameSlot,
  selectStartingClubOffer,
  updateHallOfFameManagerRecord,
} from './engine/careerEngine';
import {
  createManagerCareerWithPath,
  finalizeManagerMatch,
  getNextManagerFixture,
} from './engine/managerCareerEngine';
import { createManagerMatchSession, createMatchSession } from './engine/matchEngine';
import type {
  AppearanceConfig,
  BirthDestiny,
  CustomClubDraft,
  DifficultyMode,
  Fixture,
  GameScreen,
  Gender,
  HallOfFameEntry,
  ManagerEntryPath,
  ManagerModeState,
  MatchSession,
  PlayerState,
  PositionGroup,
  SaveSlot,
  SettingsState,
  StartingClubOffer,
  WorldState,
} from './engine/types';
import { createInitialPlayerState, generateWorldUniverse } from './engine/worldGen';
import { PixelFxProvider, StadiumAtmosphere } from './ui/PixelFx';
import { GlobalSettingsButton } from './ui/SettingsModal';
import { StartingClubOffersModal } from './ui/StartingClubOffersModal';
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
  audioMode: 'auto',
  jukeboxLoop: 'playlist',
  selectedTrackId: 'bgm_one_in_8b_anthem',
};

function computeAutoFitScale(width: number, height: number): number {
  let scale = 1;
  if (width < 400) scale = 0.85;
  else if (width < 640) scale = 0.92;
  else if (width < 1024) scale = 0.96;
  else if (width >= 1600) scale = 1.06;

  if (height < 640) {
    scale = Math.min(scale, 0.9);
  }
  return scale;
}

function loadInitialSettings(): SettingsState {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SettingsState>;
    const lang = parsed.language === 'en' || parsed.language === 'th' ? parsed.language : DEFAULT_SETTINGS.language;
    const thaiFont =
      parsed.thaiFont === 'chakra' || parsed.thaiFont === 'noto-serif' || parsed.thaiFont === 'ibm-plex'
        ? parsed.thaiFont
        : DEFAULT_SETTINGS.thaiFont;
    const uiScale =
      typeof parsed.uiScale === 'number' && Number.isFinite(parsed.uiScale)
        ? Math.min(150, Math.max(50, Math.round(parsed.uiScale)))
        : DEFAULT_SETTINGS.uiScale;
    const bgmVolume =
      typeof parsed.bgmVolume === 'number' && Number.isFinite(parsed.bgmVolume)
        ? Math.min(1, Math.max(0, parsed.bgmVolume))
        : DEFAULT_SETTINGS.bgmVolume;
    const sfxVolume =
      typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
        ? Math.min(1, Math.max(0, parsed.sfxVolume))
        : DEFAULT_SETTINGS.sfxVolume;
    const matchSpeed =
      parsed.matchSpeed === 1 ||
      parsed.matchSpeed === 2 ||
      parsed.matchSpeed === 3 ||
      parsed.matchSpeed === 4 ||
      parsed.matchSpeed === 5
        ? parsed.matchSpeed
        : DEFAULT_SETTINGS.matchSpeed;
    const audioMode =
      parsed.audioMode === 'auto' || parsed.audioMode === 'manual'
        ? parsed.audioMode
        : DEFAULT_SETTINGS.audioMode;
    const jukeboxLoop =
      parsed.jukeboxLoop === 'playlist' || parsed.jukeboxLoop === 'single'
        ? parsed.jukeboxLoop
        : DEFAULT_SETTINGS.jukeboxLoop;
    const selectedTrackId =
      typeof parsed.selectedTrackId === 'string' && parsed.selectedTrackId.trim().length > 0
        ? parsed.selectedTrackId
        : DEFAULT_SETTINGS.selectedTrackId;
    return {
      language: lang,
      thaiFont,
      uiScale,
      autoFit: typeof parsed.autoFit === 'boolean' ? parsed.autoFit : DEFAULT_SETTINGS.autoFit,
      bgmVolume,
      sfxVolume,
      bgmMuted: Boolean(parsed.bgmMuted),
      sfxMuted: Boolean(parsed.sfxMuted),
      matchSpeed,
      reducedMotion: Boolean(parsed.reducedMotion),
      audioMode,
      jukeboxLoop,
      selectedTrackId,
    };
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
  const [pendingStartingOffers, setPendingStartingOffers] = useState<StartingClubOffer[] | null>(
    null,
  );

  const [autoFitScale, setAutoFitScale] = useState<number>(() =>
    typeof window !== 'undefined'
      ? computeAutoFitScale(window.innerWidth, window.innerHeight)
      : 1,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setAutoFitScale(computeAutoFitScale(window.innerWidth, window.innerHeight));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    pixelAudio.updateSettings(settings);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      } catch {
        /* ignore storage restrictions */
      }
      document.documentElement.lang = settings.language;
    }
  }, [settings]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    pixelAudio.prefetchMainTheme();
    const handleFirstGesture = () => {
      pixelAudio.unlock();
      if (pixelAudio.isUnlocked() && !pixelAudio.hasPendingUnlockPlay()) {
        window.removeEventListener('click', handleFirstGesture, true);
        window.removeEventListener('touchend', handleFirstGesture, true);
        window.removeEventListener('keydown', handleFirstGesture, true);
      }
    };
    window.addEventListener('click', handleFirstGesture, { passive: true, capture: true });
    window.addEventListener('touchend', handleFirstGesture, { passive: true, capture: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true, capture: true });
    return () => {
      window.removeEventListener('click', handleFirstGesture, true);
      window.removeEventListener('touchend', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
    };
  }, []);

  useEffect(() => {
    if (screen === 'TITLE' || screen === 'CREATE') {
      pixelAudio.setMood('title_anthem');
    } else if (screen === 'HALL_OF_FAME' || screen === 'ENDING') {
      pixelAudio.setMood('triumph_legacy');
    } else if (screen === 'MATCH') {
      const isBoss =
        Boolean(matchSession?.fixture.isDerby) ||
        matchSession?.fixture.competitionType === 'continental_cup' ||
        matchSession?.fixture.competitionType === 'global_club_cup' ||
        matchSession?.fixture.competitionType === 'continental_nations_cup' ||
        matchSession?.fixture.competitionType === 'world_cup';
      pixelAudio.setMood(isBoss ? 'derby_boss' : 'match_hype');
    } else {
      pixelAudio.setMood('hub_upbeat');
    }
  }, [screen, matchSession?.fixture.competitionType, matchSession?.fixture.isDerby]);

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
    difficultyMode?: DifficultyMode;
    innateSignatureMoveId?: string;
  }) => {
    const newWorld = generateWorldUniverse(params.birth.seed, params.gender, params.birth);
    const newPlayer = createInitialPlayerState({ ...params, world: newWorld });
    const offers = generateStartingClubOffers(newPlayer, params.birth, newWorld);
    const newSlotId = `slot_${Date.now()}`;
    setActiveSlotId(newSlotId);
    setWorld(newWorld);
    setPlayer(newPlayer);
    setManagerMode(null);
    setMatchSession(null);
    setPendingStartingOffers(offers.length > 0 ? offers : null);
    persistActiveState(newPlayer, newWorld, null, newSlotId);
    setScreen('CAREER');
  };

  const handleSelectStartingOffer = (offer: StartingClubOffer) => {
    if (!player || !world) return;
    const res = selectStartingClubOffer(player, world, offer);
    setPlayer(res.player);
    setWorld(res.world);
    setPendingStartingOffers(null);
    persistActiveState(res.player, res.world, null);
  };

  const handleLoadSlot = (slot: SaveSlot) => {
    const normalized = normalizeLoadedSlot(slot);
    setActiveSlotId(normalized.slotId);
    setPlayer(normalized.player);
    setWorld(normalized.world);
    setManagerMode(normalized.managerMode);
    setMatchSession(null);
    setPendingStartingOffers(null);
    setScreen(normalized.player.retired && !normalized.managerMode?.active ? 'ENDING' : 'CAREER');
  };

  const handlePlayMatch = (fixture: Fixture) => {
    if (!player || !world) return;
    const homeClub = resolveFixtureClub(fixture.homeClubId, world);
    const awayClub = resolveFixtureClub(fixture.awayClubId, world);
    const isHomeUser = fixture.isNationalTeam
      ? fixture.homeClubId === `nat_${player.birth.nationId}`
      : fixture.homeClubId === player.contract.clubId;
    const oppClubId = isHomeUser ? fixture.awayClubId : fixture.homeClubId;
    const matchedRival = !fixture.isNationalTeam
      ? (world.prodigyRivals ?? []).find((r) => r.currentClubId === oppClubId)
      : undefined;
    const session = createMatchSession({
      fixture,
      homeClub,
      awayClub,
      player,
      seed: world.seed,
      rivalInOpponentClub: matchedRival
        ? {
            rivalId: matchedRival.id,
            rivalName: matchedRival.name,
            rivalOvr: matchedRival.ovr,
            rivalGoals: 0,
          }
        : null,
    });
    setMatchSession(session);
    setScreen('MATCH');
  };

  const handleFinishMatch = (finalSession: MatchSession) => {
    if (!player || !world) return;
    if (finalSession.isManagerMatch && managerMode) {
      const res = finalizeManagerMatch({
        manager: managerMode,
        player,
        world,
        fixture: finalSession.fixture,
        homeGoals: finalSession.homeGoals,
        awayGoals: finalSession.awayGoals,
      });
      const nextHof = updateHallOfFameManagerRecord(player, res.manager, res.world);
      setHofEntries(nextHof);
      setManagerMode(res.manager);
      setWorld(res.world);
      setMatchSession(null);
      persistActiveState(player, res.world, res.manager);
      setScreen('CAREER');
      return;
    }
    const res = applyMatchResult(player, world, finalSession);
    setPlayer(res.player);
    setWorld(res.world);
    setMatchSession(null);
    persistActiveState(res.player, res.world);
    setScreen('CAREER');
  };

  const handlePlayManagerMatch = () => {
    if (!world || !managerMode) return;
    const fixture = getNextManagerFixture(managerMode, world);
    const homeClub = resolveFixtureClub(fixture.homeClubId, world);
    const awayClub = resolveFixtureClub(fixture.awayClubId, world);
    const session = createManagerMatchSession({
      fixture,
      homeClub,
      awayClub,
      manager: managerMode,
      seed: world.seed,
    });
    setMatchSession(session);
    setScreen('MATCH');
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

  const handleBecomeManager = (
    path: ManagerEntryPath = 'current_club',
    options?: { offerId?: string; customClub?: CustomClubDraft },
  ) => {
    if (!player || !world) return;
    const { manager, world: nextWorld } = createManagerCareerWithPath(
      player,
      world,
      path,
      options,
    );
    const nextHof = updateHallOfFameManagerRecord(player, manager, nextWorld);
    setHofEntries(nextHof);
    setManagerMode(manager);
    setWorld(nextWorld);
    persistActiveState(player, nextWorld, manager);
    setScreen('CAREER');
  };

  const handleExportJson = () => {
    if (!player || !world) return;
    try {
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
      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch {
      /* ignore blob export error */
    }
  };

  const handleImportJson = (raw: string): boolean => {
    if (typeof raw !== 'string' || !raw.trim()) return false;
    try {
      const parsed = JSON.parse(raw) as Partial<SaveSlot>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.player ||
        typeof parsed.player !== 'object' ||
        typeof parsed.player.name !== 'string' ||
        !parsed.player.contract ||
        typeof parsed.player.contract.clubId !== 'string' ||
        !parsed.world ||
        typeof parsed.world !== 'object' ||
        !Array.isArray(parsed.world.leagues) ||
        !parsed.world.clubs ||
        typeof parsed.world.clubs !== 'object'
      ) {
        return false;
      }
      const normalized = normalizeLoadedSlot(parsed as SaveSlot);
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

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const fontFamily =
      settings.thaiFont === 'noto-serif'
        ? "'Noto Serif Thai', serif"
        : settings.thaiFont === 'ibm-plex'
          ? "'IBM Plex Sans Thai', sans-serif"
          : "'Chakra Petch', sans-serif";
    document.documentElement.style.setProperty('--thai-font', fontFamily);
  }, [settings.thaiFont]);

  const scaleFactor = settings.autoFit ? autoFitScale : settings.uiScale / 100;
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
          autoFitScale={autoFitScale}
          onUpdate={setSettings}
          hasActiveGame={Boolean(player && world && screen !== 'TITLE')}
          onSaveNow={() => {
            if (player && world) persistActiveState(player, world);
          }}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onReturnToTitle={() => {
            setMatchSession(null);
            setPendingStartingOffers(null);
            setScreen('TITLE');
          }}
        />

        {screen === 'CAREER' &&
          pendingStartingOffers &&
          pendingStartingOffers.length > 0 &&
          player &&
          world &&
          !managerMode?.active && (
            <StartingClubOffersModal
              offers={pendingStartingOffers}
              player={player}
              world={world}
              language={settings.language}
              onSelectOffer={handleSelectStartingOffer}
            />
          )}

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
                if (nextMgr !== undefined) {
                  setManagerMode(nextMgr);
                  if (nextMgr && nextPlayer.retired) {
                    setHofEntries(updateHallOfFameManagerRecord(nextPlayer, nextMgr, nextWorld));
                  }
                }
                persistActiveState(
                  nextPlayer,
                  nextWorld,
                  nextMgr !== undefined ? nextMgr : managerMode,
                );
              }}
              onPlayMatch={handlePlayMatch}
              onPlayManagerMatch={handlePlayManagerMatch}
              onRetire={handleRetire}
            />
          )}

          {screen === 'MATCH' && player && world && matchSession && (
            <MatchPage
              language={settings.language}
              player={player}
              world={world}
              seed={world.seed}
              session={matchSession}
              matchSpeed={settings.matchSpeed}
              onChangeSpeed={(spd) => setSettings((prev) => ({ ...prev, matchSpeed: spd }))}
              onUpdateSession={setMatchSession}
              onUpdateCareerState={(nextPlayer, nextWorld) => {
                setPlayer(nextPlayer);
                setWorld(nextWorld);
                persistActiveState(nextPlayer, nextWorld);
              }}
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
