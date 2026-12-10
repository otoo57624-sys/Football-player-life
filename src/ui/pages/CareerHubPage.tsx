import { useState, type CSSProperties } from 'react';
import { ACHIEVEMENTS, LIFE_EVENTS } from '../../data/eventsAndAchievements';
import { I18N, tr } from '../../data/i18n';
import {
  AGENTS,
  LIFESTYLE_ASSETS,
  PLAYSTYLE_TRAITS,
  TACTICAL_ROLE_ARCHETYPES,
} from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import {
  acceptTransferOffer,
  advanceWeek,
  applyTraining,
  generateTransferOffers,
  purchaseLifestyleAsset,
  resolveLifeEventChoice,
  simulateManagerMatchWeek,
  usePainkillersForInjury,
} from '../../engine/careerEngine';
import type {
  Attributes,
  Fixture,
  Language,
  LifeEvent,
  ManagerModeState,
  PlayerState,
  TacticalStyle,
  TrainingFocus,
  TransferOffer,
  WorldState,
} from '../../engine/types';
import { AnimatedNumber, PixelStatBar, usePixelFx } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelNationCrest, PixelPortrait } from '../PixelPortrait';

type CareerTab = 'overview' | 'training' | 'world' | 'transfers' | 'life' | 'legacy';

type CareerHubPageProps = {
  language: Language;
  player: PlayerState;
  world: WorldState;
  managerMode: ManagerModeState | null;
  onUpdateState: (
    player: PlayerState,
    world: WorldState,
    managerMode?: ManagerModeState | null,
  ) => void;
  onPlayMatch: (fixture: Fixture) => void;
  onRetire: () => void;
};

const TRAINING_OPTIONS: {
  id: TrainingFocus;
  en: string;
  th: string;
  icon: Parameters<typeof PixelIcon>[0]['id'];
  btnClass: string;
}[] = [
  { id: 'shooting', en: 'Shooting & Finishing', th: 'ฝึกซ้อมยิงประตู', icon: 'ball', btnClass: 'pixel-btn-crimson' },
  { id: 'passing', en: 'Passing & Vision', th: 'ฝึกจ่ายบอลและวิสัยทัศน์', icon: 'tactics', btnClass: 'pixel-btn-sapphire' },
  { id: 'dribbling', en: 'Dribbling & Agility', th: 'ฝึกเลี้ยงบอลและความคล่องตัว', icon: 'boot', btnClass: 'pixel-btn-emerald' },
  { id: 'defending', en: 'Defending & Positioning', th: 'ฝึกเกมรับและการยืนตำแหน่ง', icon: 'shield', btnClass: 'pixel-btn-indigo' },
  { id: 'physical', en: 'Gym & Stamina', th: 'ฟิตเนสและความแข็งแกร่ง', icon: 'dumbbell', btnClass: 'pixel-btn-gold' },
  { id: 'goalkeeping', en: 'Goalkeeping Reflexes', th: 'ฝึกปฏิกิริยาผู้รักษาประตู', icon: 'star', btnClass: 'pixel-btn-violet' },
  { id: 'tactics', en: 'Tactical Intelligence', th: 'ศึกษาแท็กติกทีม', icon: 'chart', btnClass: 'pixel-btn-teal' },
  { id: 'video_analysis', en: 'Video & Match Analysis', th: 'วิเคราะห์วิดีโอการแข่ง', icon: 'tactics', btnClass: 'pixel-btn-teal' },
  { id: 'recovery', en: 'Rest & Physio Rehab', th: 'พักฟื้นและกายภาพบำบัด', icon: 'medical', btnClass: 'pixel-btn-emerald' },
];

const TAB_CONFIG: {
  id: CareerTab;
  icon: Parameters<typeof PixelIcon>[0]['id'];
  activeClass: string;
}[] = [
  { id: 'overview', icon: 'kit', activeClass: 'pixel-btn-gold animate-tab-glow' },
  { id: 'training', icon: 'dumbbell', activeClass: 'pixel-btn-emerald animate-tab-glow' },
  { id: 'world', icon: 'globe', activeClass: 'pixel-btn-sapphire animate-tab-glow' },
  { id: 'transfers', icon: 'contract', activeClass: 'pixel-btn-teal animate-tab-glow' },
  { id: 'life', icon: 'home', activeClass: 'pixel-btn-violet animate-tab-glow' },
  { id: 'legacy', icon: 'trophy', activeClass: 'pixel-btn-gold animate-tab-glow' },
];

export function CareerHubPage({
  language,
  player,
  world,
  managerMode,
  onUpdateState,
  onPlayMatch,
  onRetire,
}: CareerHubPageProps) {
  const [tab, setTab] = useState<CareerTab>('overview');
  const [activeEvent, setActiveEvent] = useState<LifeEvent | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string>('');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(
    world.clubs[player.contract.clubId]?.leagueId ?? world.leagues[0]!.id,
  );

  const club = world.clubs[player.contract.clubId]!;
  const nation = world.nations.find((n) => n.id === player.birth.nationId)!;
  const roleArchetype = TACTICAL_ROLE_ARCHETYPES[player.primaryRole];
  const activeLeague =
    world.leagues.find((l) => l.id === selectedLeagueId) ??
    world.leagues.find((l) => l.id === club.leagueId) ??
    world.leagues[0]!;

  const { emitFloatingText, emitConfetti, emitSparks } = usePixelFx();

  const nextFixture = world.fixtures.find(
    (f) =>
      !f.played &&
      f.week >= world.week &&
      (f.homeClubId === club.id || f.awayClubId === club.id),
  );
  const matchDueNow = Boolean(nextFixture && nextFixture.week === world.week && !player.injury);

  const handleAdvanceWeek = (e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('swoosh');
    const res = advanceWeek(player, world);
    const rect = e.currentTarget.getBoundingClientRect();
    if (res.triggeredEvent) {
      pixelAudio.playSfx('camera');
      setActiveEvent(res.triggeredEvent);
    }
    if (res.seasonEnded) {
      pixelAudio.playSfx('celebrate');
      emitConfetti(rect.left + rect.width / 2, rect.top);
      setFeedbackBanner(
        tr(
          language,
          `Season ${world.season} completed! Advancing to Season ${res.world.season}.`,
          `จบฤดูกาลที่ ${world.season} แล้ว! เข้าสู่ฤดูกาลที่ ${res.world.season}`,
        ),
      );
    } else {
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(language, `Week ${res.world.week}`, `สัปดาห์ ${res.world.week}`),
        'sky',
      );
    }
    onUpdateState(res.player, res.world);
  };

  const handleTrain = (focus: TrainingFocus, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const res = applyTraining(player, focus);
    if (res.gainedStats.length === 0) {
      pixelAudio.playSfx('groan');
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        player.injury
          ? tr(language, 'Injured!', 'บาดเจ็บอยู่!')
          : tr(language, 'Low Energy!', 'พลังงานไม่พอ!'),
        'rose',
      );
      setFeedbackBanner(
        player.injury
          ? tr(language, 'You are injured—select Rest & Physio Rehab.', 'คุณบาดเจ็บอยู่ กรุณาเลือกพักฟื้นและกายภาพบำบัด')
          : tr(language, 'Not enough energy for training—rest first.', 'พลังงานไม่เพียงพอสำหรับซ้อม กรุณาพักฟื้นก่อน'),
      );
      return;
    }
    const unlockedTrait = res.player.unlockedTraits.length > player.unlockedTraits.length;
    pixelAudio.playSfx(unlockedTrait ? 'celebrate' : 'stamp');
    if (unlockedTrait) {
      emitConfetti(rect.left + rect.width / 2, rect.top);
    } else {
      emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 'emerald', 6);
    }
    emitFloatingText(
      rect.left + rect.width / 2,
      rect.top,
      focus === 'recovery'
        ? tr(language, '+22 Energy', '+ 22 พลังงาน')
        : `+${res.gainedStats.slice(0, 2).join(', ')}`,
      focus === 'recovery' ? 'sky' : 'emerald',
    );
    setFeedbackBanner(
      tr(
        language,
        `Training complete! Improved: ${res.gainedStats.join(', ')}.`,
        `ซ้อมเสร็จสมบูรณ์! พัฒนาค่า: ${res.gainedStats.join(', ')}`,
      ),
    );
    onUpdateState(res.player, world);
  };

  const handleToggleTrait = (traitId: PlayerState['unlockedTraits'][number]) => {
    pixelAudio.playSfx('click');
    const equipped = player.equippedTraits;
    if (equipped.includes(traitId)) {
      onUpdateState(
        { ...player, equippedTraits: equipped.filter((t) => t !== traitId) },
        world,
      );
    } else if (equipped.length < 3) {
      onUpdateState({ ...player, equippedTraits: [...equipped, traitId] }, world);
    }
  };

  const handleRequestTransfers = () => {
    pixelAudio.playSfx('camera');
    const offers = generateTransferOffers(player, world);
    onUpdateState(player, { ...world, transferOffers: offers });
    setFeedbackBanner(
      tr(
        language,
        `Your agent gathered ${offers.length} fresh club offers.`,
        `เอเย่นต์ของคุณรวบรวมข้อเสนอย้ายทีมใหม่ได้ ${offers.length} สโมสร`,
      ),
    );
  };

  const handleAcceptOffer = (offer: TransferOffer, e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('celebrate');
    const rect = e.currentTarget.getBoundingClientRect();
    emitConfetti(rect.left + rect.width / 2, rect.top);
    const res = acceptTransferOffer(player, world, offer);
    setSelectedLeagueId(res.world.clubs[res.player.contract.clubId]!.leagueId);
    setFeedbackBanner(
      tr(
        language,
        `Signed for ${res.world.clubs[offer.clubId]!.name}!`,
        `เซ็นสัญญาเข้าร่วมทีม ${res.world.clubs[offer.clubId]!.name} เรียบร้อยแล้ว`,
      ),
    );
    onUpdateState(res.player, res.world);
  };

  const handleBuyAsset = (assetId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const next = purchaseLifestyleAsset(player, assetId);
    const rect = e.currentTarget.getBoundingClientRect();
    if (next === player) {
      pixelAudio.playSfx('groan');
      return;
    }
    pixelAudio.playSfx('coin');
    const spent = player.money - next.money;
    emitFloatingText(
      rect.left + rect.width / 2,
      rect.top,
      `-$${spent.toLocaleString()}`,
      'gold',
    );
    onUpdateState(next, world);
  };

  const handleSendFamilySupport = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (player.money < 1000) {
      pixelAudio.playSfx('groan');
      return;
    }
    pixelAudio.playSfx('coin');
    const rect = e.currentTarget.getBoundingClientRect();
    emitFloatingText(
      rect.left + rect.width / 2,
      rect.top,
      tr(language, '+8 Family Bond', '+ 8 ความรักครอบครัว'),
      'emerald',
    );
    onUpdateState(
      {
        ...player,
        money: player.money - 1000,
        familyBond: Math.min(100, player.familyBond + 8),
        morale: Math.min(100, player.morale + 5),
      },
      world,
    );
  };

  // If retired & managing a club
  if (managerMode && managerMode.active) {
    const mgrClub = world.clubs[managerMode.clubId] ?? club;
    return (
      <div className="min-h-screen py-5 px-3 sm:px-6 max-w-5xl mx-auto space-y-4">
        <div className="pixel-panel-gold p-5 pr-24 sm:pr-32 flex flex-wrap items-center justify-between gap-4 overflow-hidden">
          <div className="pixel-header-gradient -mx-5 -mt-5 w-[calc(100%+7rem)] h-2 mb-1 border-b border-amber-300/30" />
          <div className="flex items-center gap-4">
            <PixelPortrait
              appearance={{ ...player.appearance, kitStyle: 5 }}
              kitPrimary={mgrClub.primaryColor}
              kitSecondary={mgrClub.secondaryColor}
              kitAccent={mgrClub.accentColor}
              mood="confident"
              size={76}
            />
            <div>
              <p className="font-pixel text-[10px] text-amber-300">
                {tr(language, 'MANAGER MODE', 'โหมดผู้จัดการทีม')}
              </p>
              <h1 className="text-xl font-bold text-white">{player.name}</h1>
              <p className="text-xs text-emerald-300 font-bold">
                {mgrClub.name} · {tr(language, 'Season', 'ฤดูกาล')} <AnimatedNumber value={world.season} /> ·{' '}
                {tr(language, 'Week', 'สัปดาห์')} <AnimatedNumber value={world.week} />
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              pixelAudio.playSfx('whistle');
              const res = simulateManagerMatchWeek(managerMode, world);
              setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
              onUpdateState(player, res.world, res.manager);
            }}
            className="pixel-btn pixel-btn-emerald px-5 py-3 text-sm font-bold flex items-center gap-2"
          >
            <PixelIcon id="play" size={16} />
            <span>{tr(language, 'Manage Next Match', 'คุมทีมลงแข่งนัดถัดไป')}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="pixel-panel border-sky-400/50 p-3 text-center">
            <p className="text-xs text-sky-200 font-bold">{tr(language, 'Record (W-D-L)', 'สถิติ (ชนะ-เสมอ-แพ้)')}</p>
            <p className="font-pixel text-sm text-white mt-1">
              <AnimatedNumber value={managerMode.wins} />-<AnimatedNumber value={managerMode.draws} />-<AnimatedNumber value={managerMode.losses} />
            </p>
          </div>
          <div className="pixel-panel-emerald p-3 text-center">
            <p className="text-xs text-emerald-200 font-bold">{tr(language, 'Board Trust', 'ความไว้ใจบอร์ด')}</p>
            <p className="font-pixel text-sm text-emerald-300 mt-1">
              <AnimatedNumber value={managerMode.boardConfidence} />%
            </p>
          </div>
          <div className="pixel-panel-gold p-3 text-center">
            <p className="text-xs text-amber-200 font-bold">{tr(language, 'Tactic', 'แท็กติกหลัก')}</p>
            <p className="font-bold text-sm text-amber-300 mt-1">{managerMode.tacticalStyle}</p>
          </div>
          <div className="pixel-panel border-cyan-400/50 p-3 text-center">
            <p className="text-xs text-cyan-200 font-bold">{tr(language, 'Player Legacy', 'ตำนานสมัยค้าแข้ง')}</p>
            <p className="font-pixel text-sm text-cyan-300 mt-1">
              <AnimatedNumber value={player.ending?.legacyScore ?? 0} />
            </p>
          </div>
        </div>

        <div className="pixel-panel p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">
            {tr(language, 'Select Club Tactical Philosophy', 'เลือกปรัชญาการคุมทีม')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {(['gegenpress', 'counter', 'tiki_taka', 'low_block', 'wing_play'] as TacticalStyle[]).map(
              (tac) => (
                <button
                  key={tac}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    onUpdateState(player, world, { ...managerMode, tacticalStyle: tac });
                  }}
                  className={`pixel-btn px-3 py-2 text-xs font-bold ${
                    managerMode.tacticalStyle === tac
                      ? 'pixel-btn-gold'
                      : 'pixel-btn-slate'
                  }`}
                >
                  {tac}
                </button>
              ),
            )}
          </div>
          {feedbackBanner && (
            <p className="text-xs text-emerald-300 bg-emerald-950/70 border border-emerald-700 p-2.5">
              {feedbackBanner}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-4 px-3 sm:px-6 max-w-6xl mx-auto space-y-4">
      {/* Persistent Top Career Banner */}
      <header className="pixel-panel p-4 pr-16 sm:pr-32 space-y-3 overflow-hidden">
        <div className="pixel-header-gradient -mx-4 -mr-16 sm:-mr-32 -mt-4 h-2 border-b border-sky-400/30" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <PixelPortrait
              appearance={player.appearance}
              kitPrimary={club.primaryColor}
              kitSecondary={club.secondaryColor}
              kitAccent={club.accentColor}
              injured={Boolean(player.injury)}
              tired={player.energy < 35}
              captain={player.contract.squadRole === 'captain' || player.nationalCaptain}
              mood={
                player.morale >= 80
                  ? 'confident'
                  : player.morale >= 60
                    ? 'determined'
                    : player.morale < 40
                      ? 'tense'
                      : 'stoic'
              }
              size={84}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <PixelNationCrest nation={nation} size={18} />
                <h1 className="text-base sm:text-xl font-bold text-white truncate">
                  {player.name}
                </h1>
                <span className="font-pixel text-[11px] bg-amber-400 text-slate-950 px-2 py-0.5 shadow-[0_2px_0_#050a18]">
                  {player.primaryRole} · OVR <AnimatedNumber value={player.ovr} />
                </span>
              </div>
              <p className="text-xs text-emerald-300 font-bold truncate">
                {club.name} · {tr(language, activeLeague.nameEn, activeLeague.nameTh)}
              </p>
              <p className="text-xs text-sky-100/90 tabular-nums">
                {tr(language, I18N.seasonLabel.en, I18N.seasonLabel.th)}{' '}
                <AnimatedNumber value={world.season} /> ·{' '}
                {tr(language, I18N.weekLabel.en, I18N.weekLabel.th)}{' '}
                <AnimatedNumber value={world.week} />/40 ·{' '}
                {tr(language, I18N.ageLabel.en, I18N.ageLabel.th)}{' '}
                <AnimatedNumber value={player.age} />
              </p>
            </div>
          </div>

          {/* Core Status Bars & Primary CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center min-w-[270px]">
              <div className="pixel-panel-dark px-2.5 py-1.5 space-y-1">
                <p className="text-[10px] text-emerald-200 font-bold">
                  {tr(language, I18N.energyLabel.en, I18N.energyLabel.th)}
                </p>
                <p className="text-xs font-bold text-emerald-300 tabular-nums">
                  <AnimatedNumber value={player.energy} />%
                </p>
                <PixelStatBar value={player.energy} color="emerald" heightClass="h-1.5" />
              </div>
              <div className="pixel-panel-dark px-2.5 py-1.5 space-y-1">
                <p className="text-[10px] text-cyan-200 font-bold">
                  {tr(language, I18N.moraleLabel.en, I18N.moraleLabel.th)}
                </p>
                <p className="text-xs font-bold text-cyan-300 tabular-nums">
                  <AnimatedNumber value={player.morale} />%
                </p>
                <PixelStatBar value={player.morale} color="cyan" heightClass="h-1.5" />
              </div>
              <div className="pixel-panel-dark px-2.5 py-1.5 space-y-1">
                <p className="text-[10px] text-amber-200 font-bold">
                  {tr(language, I18N.sharpnessLabel.en, I18N.sharpnessLabel.th)}
                </p>
                <p className="text-xs font-bold text-amber-300 tabular-nums">
                  <AnimatedNumber value={player.sharpness} />%
                </p>
                <PixelStatBar value={player.sharpness} color="amber" heightClass="h-1.5" />
              </div>
              <div className="pixel-panel-gold px-2.5 py-1.5 flex flex-col justify-center">
                <p className="text-[10px] text-amber-200 font-bold">
                  {tr(language, I18N.fundsLabel.en, I18N.fundsLabel.th)}
                </p>
                <p className="text-xs font-bold text-amber-300 tabular-nums mt-0.5">
                  $<AnimatedNumber value={player.money} formatter={(n) => n.toLocaleString()} />
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {matchDueNow && nextFixture ? (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('whistle');
                    onPlayMatch(nextFixture);
                  }}
                  className="pixel-btn pixel-btn-emerald px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-1.5"
                >
                  <PixelIcon id="ball" size={16} />
                  <span>{tr(language, I18N.playMatch.en, I18N.playMatch.th)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAdvanceWeek}
                  className="pixel-btn pixel-btn-sapphire px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-1.5"
                >
                  <PixelIcon id="fast_forward" size={16} />
                  <span>{tr(language, I18N.advanceWeek.en, I18N.advanceWeek.th)}</span>
                </button>
              )}

              {(player.age >= 26 || player.longTermWear >= 60) && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    onRetire();
                  }}
                  className="pixel-btn pixel-btn-gold px-3 py-2.5 text-xs font-bold"
                >
                  {tr(language, I18N.retirePlayer.en, I18N.retirePlayer.th)}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Live World News Scrolling Ticker */}
      {world.newsFeed.length > 0 && (
        <div className="pixel-panel-dark border-cyan-500/45 px-3 py-1.5 flex items-center gap-2.5">
          <span className="font-pixel text-[9px] bg-cyan-400 text-slate-950 px-1.5 py-0.5 shrink-0">
            LIVE
          </span>
          <div className="pixel-ticker-viewport flex-1 text-xs font-bold text-sky-100">
            <div className="pixel-ticker-track">
              {world.newsFeed.slice(0, 6).map((n) => (
                <span key={`a-${n.id}`}>
                  <span className="text-amber-300 mr-1.5">[S{n.season} W{n.week}]</span>
                  {tr(language, n.textEn, n.textTh)}
                </span>
              ))}
              {world.newsFeed.slice(0, 6).map((n) => (
                <span key={`b-${n.id}`}>
                  <span className="text-amber-300 mr-1.5">[S{n.season} W{n.week}]</span>
                  {tr(language, n.textEn, n.textTh)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Injury Alert Strip */}
      {player.injury && (
        <div className="pixel-panel bg-rose-950/70 border-rose-600 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-rose-200 font-bold">
            <PixelIcon id="bandage" size={18} />
            <span>
              {tr(
                language,
                `Injured: ${player.injury.nameEn} (${player.injury.weeksRemaining} weeks left)`,
                `บาดเจ็บ: ${player.injury.nameTh} (พักอีก ${player.injury.weeksRemaining} สัปดาห์)`,
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              pixelAudio.playSfx('injury');
              onUpdateState(usePainkillersForInjury(player), world);
              setFeedbackBanner(
                tr(
                  language,
                  'Injected painkillers to clear match status, increasing long-term physical wear.',
                  'ฉีดยาแก้ปวดเพื่อกลับมาลงสนามทันที แต่เพิ่มความสึกหรอระยะยาวต่อร่างกาย',
                ),
              );
            }}
            className="pixel-btn pixel-btn-crimson px-3 py-1.5 text-xs font-bold"
          >
            {tr(language, 'Risk Painkiller Shot (+Wear)', 'เสี่ยงฉีดยาแก้ปวดลงแข่ง')}
          </button>
        </div>
      )}

      {feedbackBanner && (
        <div className="pixel-panel-dark border-emerald-600 px-3 py-2 text-xs text-emerald-300 flex items-center justify-between gap-2">
          <span>{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner('')}
            className="text-slate-400 hover:text-white font-bold px-1"
          >
            x
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {TAB_CONFIG.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              pixelAudio.playSfx('click');
              setTab(item.id);
            }}
            className={`pixel-btn py-2.5 px-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
              tab === item.id ? item.activeClass : 'pixel-btn-slate'
            }`}
          >
            <PixelIcon id={item.icon} size={15} />
            <span className="truncate">
              {tr(language, I18N[`tab_${item.id}`].en, I18N[`tab_${item.id}`].th)}
            </span>
          </button>
        ))}
      </nav>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-4">
            {/* Next Fixture Card */}
            <section className="pixel-panel p-4 space-y-3">
              <div className="flex items-center justify-between border-b-2 border-slate-700 pb-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="calendar" size={16} />
                  <span>{tr(language, I18N.nextMatch.en, I18N.nextMatch.th)}</span>
                </h2>
                {nextFixture && (
                  <span className="text-xs text-slate-400">
                    {tr(language, 'Week', 'สัปดาห์')} {nextFixture.week}
                  </span>
                )}
              </div>

              {nextFixture ? (
                <div className="pixel-panel-dark p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-emerald-400 font-bold">
                      {tr(language, nextFixture.competitionNameEn, nextFixture.competitionNameTh)}
                    </p>
                    <p className="text-sm sm:text-base font-bold text-white mt-1">
                      {world.clubs[nextFixture.homeClubId]?.name} vs{' '}
                      {world.clubs[nextFixture.awayClubId]?.name}
                    </p>
                  </div>
                  {matchDueNow ? (
                    <button
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('whistle');
                        onPlayMatch(nextFixture);
                      }}
                      className="pixel-btn pixel-btn-emerald px-4 py-2 text-xs font-bold"
                    >
                      {tr(language, I18N.playMatch.en, I18N.playMatch.th)}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">
                      {tr(
                        language,
                        `In ${nextFixture.week - world.week} week(s)`,
                        `อีก ${nextFixture.week - world.week} สัปดาห์`,
                      )}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  {tr(
                    language,
                    'No remaining fixtures this season. Advance weeks to conclude the campaign.',
                    'ไม่มีโปรแกรมแข่งที่เหลือในฤดูกาลนี้ กดดำเนินสัปดาห์ต่อเพื่อปิดฤดูกาล',
                  )}
                </p>
              )}
            </section>

            {/* Tactical Role & Assignment */}
            <section className="pixel-panel p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="tactics" size={16} />
                  <span>{tr(language, 'Tactical Role & Assignment', 'บทบาทแท็กติกในทีม')}</span>
                </h2>
                <span className="font-pixel text-[10px] bg-slate-800 text-emerald-300 px-2 py-0.5 border border-slate-600">
                  {player.primaryRole} · {club.tacticalStyle}
                </span>
              </div>
              <div className="pixel-panel-dark p-3 space-y-1">
                <p className="text-xs sm:text-sm font-bold text-white">
                  {tr(language, roleArchetype.archetypeEn, roleArchetype.archetypeTh)}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {tr(language, roleArchetype.dutyEn, roleArchetype.dutyTh)}
                </p>
              </div>
            </section>

            {/* Reputation & Relationship Gauges */}
            <section className="pixel-panel p-4 space-y-3">
              <h2 className="text-sm font-bold text-amber-300">
                {tr(language, 'Career & Personal Standing', 'สถานะอาชีพและความสัมพันธ์')}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  { label: tr(language, 'Manager Trust', 'ความไว้ใจโค้ช'), val: player.managerTrust, color: 'emerald' as const },
                  { label: tr(language, 'Fan Approval', 'ความนิยมแฟนบอล'), val: player.fanApproval, color: 'sky' as const },
                  { label: tr(language, 'Fame', 'ชื่อเสียงระดับโลก'), val: player.fame, color: 'amber' as const },
                  { label: tr(language, 'Discipline', 'วินัยนักกีฬา'), val: player.discipline, color: 'emerald' as const },
                  { label: tr(language, 'Integrity', 'ความซื่อสัตย์'), val: player.integrity, color: 'sky' as const },
                  { label: tr(language, 'Family Bond', 'ความรักครอบครัว'), val: player.familyBond, color: 'amber' as const },
                ].map((m) => (
                  <div key={m.label} className="pixel-panel-dark p-2.5 space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span className="text-slate-300 truncate">{m.label}</span>
                      <span className="text-amber-300 tabular-nums">
                        <AnimatedNumber value={m.val} />
                      </span>
                    </div>
                    <PixelStatBar value={m.val} color={m.color} heightClass="h-2" />
                  </div>
                ))}
              </div>
            </section>

            {/* World News Feed */}
            <section className="pixel-panel p-4 space-y-2">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="megaphone" size={16} />
                <span>{tr(language, 'Football World Headlines', 'ข่าวสารวงการฟุตบอล')}</span>
              </h2>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {world.newsFeed.map((n) => (
                  <div key={n.id} className="pixel-panel-dark p-2.5 text-xs text-slate-200">
                    <span className="text-amber-400 font-bold mr-2">
                      S{n.season} W{n.week}
                    </span>
                    {tr(language, n.textEn, n.textTh)}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right: Dressing Room Teammates & Rivals */}
          <aside className="lg:col-span-5 pixel-panel p-4 space-y-3">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="user" size={16} />
              <span>{tr(language, 'Dressing Room Squad', 'เพื่อนร่วมทีมและคู่แข่ง')}</span>
            </h2>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {world.teammates.map((tm) => (
                <div
                  key={tm.id}
                  className="pixel-panel-dark p-2.5 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PixelPortrait
                      appearance={tm.appearance}
                      kitPrimary={club.primaryColor}
                      kitSecondary={club.secondaryColor}
                      size={40}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {tm.name}{' '}
                        {tm.isRival && (
                          <span className="text-rose-400">
                            ({tr(language, 'Rival', 'คู่แข่งตำแหน่ง')})
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {tm.role} · OVR {tm.ovr} · {tr(language, 'Age', 'อายุ')} {tm.age}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-300 tabular-nums shrink-0">
                    {tr(language, 'Bond', 'สนิท')} {tm.relationship}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: TRAINING & HEALTH */}
      {tab === 'training' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-5 pixel-panel p-4 space-y-3 animate-stagger-in" style={{ '--stagger': 0 } as CSSProperties}>
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="dumbbell" size={16} />
              <span>{tr(language, 'Weekly Training Drills (-14 Energy)', 'ตารางซ้อมประจำสัปดาห์ (- 14 พลังงาน)')}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRAINING_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={(e) => handleTrain(opt.id, e)}
                  className={`pixel-btn ${opt.btnClass} text-left p-3 flex items-center gap-2.5`}
                >
                  <PixelIcon id={opt.icon} size={18} />
                  <span className="text-xs font-bold">
                    {tr(language, opt.en, opt.th)}
                  </span>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t-2 border-slate-700 space-y-2">
              <h3 className="text-xs font-bold text-amber-300">
                {tr(
                  language,
                  `Signature Playstyle Traits (${player.equippedTraits.length}/3 Equipped)`,
                  `ทักษะประจำตัว Signature Traits (ติดตั้งแล้ว ${player.equippedTraits.length}/3)`,
                )}
              </h3>
              <div className="space-y-2">
                {PLAYSTYLE_TRAITS.map((trait) => {
                  const unlocked = player.unlockedTraits.includes(trait.id);
                  const equipped = player.equippedTraits.includes(trait.id);
                  return (
                    <div
                      key={trait.id}
                      className={`pixel-panel-dark p-2.5 flex items-center justify-between gap-2 ${
                        !unlocked ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <PixelIcon id={unlocked ? trait.icon : 'lock'} size={18} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {tr(language, trait.nameEn, trait.nameTh)}
                          </p>
                          <p className="text-[11px] text-slate-300">
                            {tr(language, trait.descEn, trait.descTh)}
                          </p>
                        </div>
                      </div>
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => handleToggleTrait(trait.id)}
                          className={`pixel-btn px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                            equipped ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                          }`}
                        >
                          {equipped
                            ? tr(language, 'Equipped', 'ใช้งานอยู่')
                            : tr(language, 'Equip', 'ติดตั้ง')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 pixel-panel p-4 space-y-3 animate-stagger-in" style={{ '--stagger': 1 } as CSSProperties}>
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="chart" size={16} />
              <span>{tr(language, '22 Granular Player Attributes', 'ค่าพลังละเอียด 22 ด้าน')}</span>
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(player.attributes) as (keyof Attributes)[]).map((statKey, sIdx) => {
                const val = player.attributes[statKey];
                const barColor = val >= 80 ? 'emerald' : val >= 65 ? 'amber' : 'sky';
                return (
                  <div
                    key={statKey}
                    style={{ '--stagger': Math.min(8, Math.floor(sIdx / 3)) } as CSSProperties}
                    className="pixel-panel-dark animate-stagger-in p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs text-slate-200 font-bold capitalize truncate">
                        {statKey}
                      </span>
                      <span
                        className={`font-pixel text-xs tabular-nums ${
                          val >= 80
                            ? 'text-emerald-300'
                            : val >= 65
                              ? 'text-amber-300'
                              : 'text-sky-300'
                        }`}
                      >
                        <AnimatedNumber value={val} />
                      </span>
                    </div>
                    <PixelStatBar value={val} color={barColor} heightClass="h-1.5" />
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: WORLD & TABLES */}
      {tab === 'world' && (
        <div className="space-y-4">
          <div className="pixel-panel p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PixelIcon id="flag" size={18} />
              <div className="text-xs sm:text-sm">
                <p className="font-bold text-white">
                  {tr(language, nation.nameEn, nation.nameTh)} National Team
                </p>
                <p className="text-slate-300">
                  {player.nationalTeamCapped
                    ? tr(
                        language,
                        `Capped (${player.nationalCaps} Caps · ${player.nationalGoals} Goals)${player.nationalCaptain ? ' · Captain' : ''}`,
                        `ติดทีมชาติแล้ว (${player.nationalCaps} นัด · ${player.nationalGoals} ประตู)${player.nationalCaptain ? ' · กัปตันทีม' : ''}`,
                      )
                    : tr(
                        language,
                        'Not yet capped — keep raising OVR and club form!',
                        'ยังไม่ติดทีมชาติ — พัฒนา OVR และฟอร์มกับสโมสรต่อไป!',
                      )}
                </p>
              </div>
            </div>

            <select
              value={activeLeague.id}
              onChange={(e) => setSelectedLeagueId(e.target.value)}
              className="bg-slate-950 border-2 border-slate-600 px-3 py-2 text-xs text-white"
            >
              {world.leagues.map((lg) => (
                <option key={lg.id} value={lg.id}>
                  {tr(language, lg.nameEn, lg.nameTh)}
                </option>
              ))}
            </select>
          </div>

          <section className="pixel-panel p-4 overflow-x-auto">
            <h2 className="text-sm font-bold text-amber-300 mb-3">
              {tr(language, activeLeague.nameEn, activeLeague.nameTh)}
            </h2>
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-700 text-slate-400">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">{tr(language, 'Club', 'สโมสร')}</th>
                  <th className="py-2 px-2 text-center">P</th>
                  <th className="py-2 px-2 text-center">W</th>
                  <th className="py-2 px-2 text-center">D</th>
                  <th className="py-2 px-2 text-center">L</th>
                  <th className="py-2 px-2 text-center">GD</th>
                  <th className="py-2 px-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody>
                {activeLeague.standings.map((row, idx) => {
                  const rowClub = world.clubs[row.clubId]!;
                  const isMine = row.clubId === club.id;
                  const totalRows = activeLeague.standings.length;
                  const rankBadge =
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : idx <= 2
                        ? 'bg-emerald-500 text-slate-950'
                        : idx >= totalRows - 2
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-800 text-slate-200';
                  return (
                    <tr
                      key={row.clubId}
                      className={`border-b border-slate-800/80 ${
                        isMine
                          ? 'bg-emerald-900/55 text-amber-300 font-bold'
                          : 'text-slate-200 hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2 px-2 tabular-nums">
                        <span className={`inline-block min-w-[24px] text-center px-1 py-0.5 text-[11px] font-bold ${rankBadge}`}>
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2 px-2">{rowClub.name}</td>
                      <td className="py-2 px-2 text-center tabular-nums">{row.played}</td>
                      <td className="py-2 px-2 text-center tabular-nums">{row.won}</td>
                      <td className="py-2 px-2 text-center tabular-nums">{row.drawn}</td>
                      <td className="py-2 px-2 text-center tabular-nums">{row.lost}</td>
                      <td className="py-2 px-2 text-center tabular-nums">
                        {row.goalsFor - row.goalsAgainst}
                      </td>
                      <td className="py-2 px-2 text-right font-bold tabular-nums">{row.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      )}

      {/* TAB 4: CONTRACTS & MARKET */}
      {tab === 'transfers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-5 pixel-panel p-4 space-y-4">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="contract" size={16} />
              <span>{tr(language, 'Current Contract & Agent', 'สัญญาปัจจุบันและเอเย่นต์')}</span>
            </h2>
            <div className="pixel-panel-dark p-3 space-y-1.5 text-xs">
              <p className="text-white font-bold">{club.name}</p>
              <p className="text-emerald-300 tabular-nums">
                {tr(language, 'Weekly Wage', 'ค่าเหนื่อยรายสัปดาห์')}: ${player.contract.weeklyWage.toLocaleString()}
              </p>
              <p className="text-slate-300 tabular-nums">
                {tr(language, 'Years Left', 'สัญญาคงเหลือ')}: {player.contract.yearsRemaining} ·{' '}
                {tr(language, 'Goal Bonus', 'โบนัสยิงประตู')}: ${player.contract.goalBonus}
              </p>
              <p className="text-slate-300 tabular-nums">
                {tr(language, 'Release Clause', 'ค่าฉีกสัญญา')}: ${player.contract.releaseClause.toLocaleString()}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-300">
                {tr(language, 'Sports Agents', 'ตัวแทนนักกีฬา (เอเย่นต์)')}
              </h3>
              {AGENTS.map((ag) => {
                const isMine = player.agentId === ag.id;
                const locked = player.fame < ag.minReputation;
                return (
                  <div
                    key={ag.id}
                    className={`pixel-panel-dark p-2.5 flex items-center justify-between gap-2 ${
                      locked ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {tr(language, ag.nameEn, ag.nameTh)} ({ag.commissionPct}%)
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {tr(language, ag.specialtyEn, ag.specialtyTh)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={locked || isMine}
                      onClick={() => {
                        pixelAudio.playSfx('stamp');
                        onUpdateState({ ...player, agentId: ag.id }, world);
                      }}
                      className={`pixel-btn px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                        isMine ? 'pixel-btn-emerald' : 'pixel-btn-sapphire'
                      }`}
                    >
                      {isMine
                        ? tr(language, 'Active', 'ใช้งานอยู่')
                        : locked
                          ? `${ag.minReputation} Fame`
                          : tr(language, 'Hire', 'ว่าจ้าง')}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-7 pixel-panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-amber-300">
                {tr(language, 'Global Transfer & Loan Offers', 'ข้อเสนอย้ายทีมและยืมตัว')}
              </h2>
              <button
                type="button"
                onClick={handleRequestTransfers}
                className="pixel-btn pixel-btn-sapphire px-3 py-1.5 text-xs font-bold"
              >
                {tr(language, 'Scout Offers', 'ให้เอเย่นต์หาข้อเสนอ')}
              </button>
            </div>

            {world.transferOffers.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                {tr(
                  language,
                  'No active offers right now. Ask your agent to scout interested clubs!',
                  'ยังไม่มีข้อเสนอย้ายทีมในขณะนี้ กดให้เอเย่นต์ช่วยหาสโมสรที่สนใจได้เลย',
                )}
              </p>
            ) : (
              <div className="space-y-2.5">
                {world.transferOffers.map((offer) => {
                  const targetClub = world.clubs[offer.clubId]!;
                  const targetNation = world.nations.find((n) => n.id === targetClub.nationId)!;
                  return (
                    <div
                      key={offer.id}
                      className="pixel-panel-dark p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <PixelNationCrest nation={targetNation} size={18} />
                          <span className="text-sm font-bold text-white">{targetClub.name}</span>
                          <span className="text-xs text-sky-300 font-bold">
                            Tier {targetClub.tier}
                          </span>
                          {offer.isRivalClub && (
                            <span className="text-[11px] bg-rose-800 text-rose-200 px-1.5 py-0.5 font-bold">
                              {tr(language, 'RIVAL CLUB', 'ทีมคู่อริ')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 tabular-nums">
                          ${offer.weeklyWage.toLocaleString()}/wk · {offer.years}y · Role:{' '}
                          {offer.squadRole} {offer.isLoan ? '(Loan)' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleAcceptOffer(offer, e)}
                        className="pixel-btn pixel-btn-emerald px-3.5 py-2 text-xs font-bold"
                      >
                        {tr(language, 'Sign Contract', 'เซ็นสัญญา')}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 5: LIFE & FINANCES */}
      {tab === 'life' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-4 pixel-panel p-4 space-y-3">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="coin" size={16} />
              <span>{tr(language, 'Personal Finances & Family', 'การเงินและครอบครัว')}</span>
            </h2>
            <div className="pixel-panel-dark p-3 space-y-1.5 text-xs tabular-nums">
              <p className="text-amber-300 font-bold text-sm">
                {tr(language, 'Balance', 'ยอดเงินคงเหลือ')}: $
                <AnimatedNumber value={player.money} formatter={(n) => n.toLocaleString()} />
              </p>
              <p className="text-slate-300">
                {tr(language, 'Career Earnings', 'รายได้รวมตลอดอาชีพ')}: $
                <AnimatedNumber value={player.careerEarnings} formatter={(n) => n.toLocaleString()} />
              </p>
              <p className="text-slate-300">
                {tr(language, 'Weekly Living Cost', 'ค่าครองชีพรายสัปดาห์')}: $
                {player.weeklyLivingCost.toLocaleString()}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSendFamilySupport}
              disabled={player.money < 1000}
              className="w-full pixel-btn pixel-btn-emerald py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-2"
            >
              <PixelIcon id="home" size={15} />
              <span>
                {tr(language, 'Send $1,000 to Family (+Bond)', 'ส่งเงิน $1,000 ให้ครอบครัว')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('camera');
                const idx = (world.week + player.careerAppearances) % LIFE_EVENTS.length;
                setActiveEvent(LIFE_EVENTS[idx]!);
              }}
              className="w-full pixel-btn pixel-btn-gold py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-2"
            >
              <PixelIcon id="mic" size={15} />
              <span>{tr(language, 'Handle Off-Pitch Event', 'จัดการเหตุการณ์นอกสนาม')}</span>
            </button>
          </section>

          <section className="lg:col-span-8 pixel-panel p-4 space-y-3">
            <h2 className="text-sm font-bold text-amber-300">
              {tr(
                language,
                'Lifestyle, Recovery Staff, Investments & Charity',
                'ไลฟ์สไตล์ ทีมดูแลส่วนตัว การลงทุน และมูลนิธิ',
              )}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {LIFESTYLE_ASSETS.map((asset) => {
                const owned = player.ownedAssetIds.includes(asset.id);
                return (
                  <div
                    key={asset.id}
                    className="pixel-panel-dark p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start gap-2.5">
                      <PixelIcon id={asset.icon} size={20} />
                      <div>
                        <p className="text-xs font-bold text-white">
                          {tr(language, asset.nameEn, asset.nameTh)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {tr(language, asset.descEn, asset.descTh)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-amber-300 tabular-nums">
                        ${asset.cost.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        disabled={owned || player.money < asset.cost}
                        onClick={(e) => handleBuyAsset(asset.id, e)}
                        className={`pixel-btn px-3 py-1 text-xs font-bold ${
                          owned ? 'pixel-btn-emerald' : 'pixel-btn-sapphire'
                        }`}
                      >
                        {owned
                          ? tr(language, 'Owned', 'ครอบครองแล้ว')
                          : tr(language, 'Acquire', 'ซื้อ / ลงทุน')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: TROPHIES, RECORDS & ACHIEVEMENTS */}
      {tab === 'legacy' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="pixel-panel p-4 space-y-2.5">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="trophy" size={16} />
                <span>
                  {tr(language, 'Trophy Cabinet & Awards', 'ตู้ถ้วยแชมป์และรางวัลส่วนตัว')}
                </span>
              </h2>
              {player.trophiesWon.length === 0 && player.awardsWon.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {tr(language, 'No trophies or individual awards won yet.', 'ยังไม่มีถ้วยแชมป์หรือรางวัลส่วนตัวในขณะนี้')}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {player.trophiesWon.map((t, i) => (
                    <div key={i} className="pixel-panel-dark p-2 text-xs text-amber-200 flex items-center gap-2">
                      <PixelIcon id="trophy" size={14} />
                      <span>
                        S{t.season}: {tr(language, t.nameEn, t.nameTh)}
                      </span>
                    </div>
                  ))}
                  {player.awardsWon.map((a, i) => (
                    <div key={i} className="pixel-panel-dark p-2 text-xs text-sky-200 flex items-center gap-2">
                      <PixelIcon id="medal" size={14} />
                      <span>
                        S{a.season}: {tr(language, a.nameEn, a.nameTh)} ({a.clubName})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="pixel-panel p-4 space-y-2.5">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="chart" size={16} />
                <span>{tr(language, 'World Record Books', 'ทำเนียบสถิติโลก')}</span>
              </h2>
              <div className="space-y-2 text-xs">
                {[
                  {
                    label: tr(language, 'All-Time Career Goals', 'ประตูสูงสุดตลอดกาล'),
                    rec: world.records.mostCareerGoals,
                  },
                  {
                    label: tr(language, 'All-Time Career Assists', 'แอสซิสต์สูงสุดตลอดกาล'),
                    rec: world.records.mostCareerAssists,
                  },
                  {
                    label: tr(language, 'Single-Season Goals', 'ประตูสูงสุดต่อ 1 ฤดูกาล'),
                    rec: world.records.mostSeasonGoals,
                  },
                  {
                    label: tr(language, 'International Caps', 'ลงเล่นทีมชาติมากที่สุด'),
                    rec: world.records.mostNationalCaps,
                  },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="pixel-panel-dark p-2.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-300">{r.label}</span>
                    <span className={r.rec.isPlayer ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                      {r.rec.holder} ({r.rec.value})
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="pixel-panel p-4 space-y-3">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="crown" size={16} />
              <span>
                {tr(
                  language,
                  `Pixel Achievement Registry (${Object.keys(player.unlockedAchievementIds).length}/${ACHIEVEMENTS.length})`,
                  `คลังความสำเร็จ Pixel Art (${Object.keys(player.unlockedAchievementIds).length}/${ACHIEVEMENTS.length})`,
                )}
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = Boolean(player.unlockedAchievementIds[ach.id]);
                return (
                  <div
                    key={ach.id}
                    className={`p-2.5 border-2 flex items-start gap-2.5 ${
                      unlocked
                        ? 'pixel-panel-gold'
                        : 'pixel-panel-dark opacity-50'
                    }`}
                  >
                    <PixelIcon id={unlocked ? ach.icon : 'lock'} size={20} />
                    <div>
                      <p className="text-xs font-bold text-white">
                        {tr(language, ach.nameEn, ach.nameTh)}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        {tr(language, ach.descEn, ach.descTh)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Branching Off-Pitch Life Event Modal */}
      {activeEvent && (
        <div
          className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-3 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel animate-modal-in w-full max-w-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b-2 border-slate-700 pb-2">
              <PixelIcon id={activeEvent.icon} size={20} />
              <h2 className="text-base font-bold text-amber-300">
                {tr(language, activeEvent.titleEn, activeEvent.titleTh)}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {tr(language, activeEvent.bodyEn, activeEvent.bodyTh)}
            </p>
            <div className="space-y-2">
              {activeEvent.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={(e) => {
                    pixelAudio.playSfx('stamp');
                    const rect = e.currentTarget.getBoundingClientRect();
                    const updated = resolveLifeEventChoice(player, choice);
                    if ((choice.effects.money ?? 0) > 0) {
                      pixelAudio.playSfx('coin');
                      emitFloatingText(
                        rect.left + rect.width / 2,
                        rect.top,
                        `+$${choice.effects.money?.toLocaleString()}`,
                        'gold',
                      );
                    } else {
                      emitSparks(rect.left + rect.width / 2, rect.top, 'emerald', 6);
                    }
                    setFeedbackBanner(tr(language, choice.resultEn, choice.resultTh));
                    onUpdateState(updated, world);
                    setActiveEvent(null);
                  }}
                  className="w-full pixel-btn pixel-btn-slate text-left p-3 text-xs sm:text-sm font-bold"
                >
                  {tr(language, choice.labelEn, choice.labelTh)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
