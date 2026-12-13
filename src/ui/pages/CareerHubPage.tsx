import { useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { getTalentText, resolveBirthTalents } from '../../data/birthTalentsCatalog';
import {
  DREAM_TEAM_CLUB_ID,
  DREAM_TEAM_SQUAD_SPECS,
  DREAM_TEAM_STAFF,
  isDreamTeamClub,
  pickDreamTeamBanter,
} from '../../data/dreamTeamCatalog';
import { ACHIEVEMENTS } from '../../data/eventsAndAchievements';
import {
  I18N,
  PRE_MATCH_INSTRUCTION_LABELS,
  RIVALRY_STATUS_LABELS,
  SCOUT_STATUS_LABELS,
  enforceThaiBilateralSpacing,
  getAttributeLabel,
  getSquadRoleLabel,
  getTacticalStyleLabel,
  tr,
} from '../../data/i18n';
import { LEGACY_BUCKET_LIST, computeRetirementStatueTier } from '../../data/legacyBucketList';
import {
  SIGNATURE_CATEGORY_LABELS,
  SIGNATURE_MOVES_CATALOG,
  SIGNATURE_RARITY_STYLES,
  getSignatureMoveById,
  resolvePlayerSignatureMoves,
} from '../../data/signatureMovesCatalog';
import {
  AGENTS,
  LIFESTYLE_ASSETS,
  NATIONS,
  PLAYSTYLE_TRAITS,
  TACTICAL_ROLE_ARCHETYPES,
} from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import {
  MAX_BLOCK_ACTIONS,
  MAX_BLOCK_FREE_RESTS,
  MAX_BLOCK_PAID_PHYSIOS,
  MAX_WEEKLY_ACTIONS,
  acceptTransferOffer,
  advanceThreeWeekBlock,
  applyTraining,
  generateTransferOffers,
  getAssetEffectiveCost,
  getAttributeXpThreshold,
  getBootRepairCost,
  getClubDisplayName,
  getEffectivePotentialCeiling,
  getPhysioClinicCost,
  getStadiumDisplayName,
  getWeeklyTaxRate,
  previewNextFixtureAdvance,
  purchaseLifestyleAsset,
  repairMatchBoots,
  resolveFixtureClub,
  simulateManagerMatchWeek,
  toggleEquipSignatureMove,
  usePainkillersForInjury,
} from '../../engine/careerEngine';
import { DIFFICULTY_PROFILES, LEGEND_BADGE_CATALOG } from '../../engine/difficultyConfig';
import {
  pickWeeklyLifeEvent,
} from '../../engine/lifeEventsEngine';
import {
  applyOffPitchActivity,
  ensureOffPitchProfile,
  getAvailableOffPitchActivities,
  getAvailableSponsorDeals,
  getForeignLanguageFluency,
  isPlayerPlayingAbroad,
  signSponsorDeal,
} from '../../engine/offPitchEngine';
import {
  applyRehabRegimen,
  applySidelinedStudy,
  getIntensiveRehabCost,
} from '../../engine/rehabEngine';
import { syncSquadRivalry } from '../../engine/squadRivalrySystem';
import {
  acceptLoyaltyCounterOffer,
  computeScoutWatchlist,
  negotiateTransferOffer,
} from '../../engine/transferPoachingEngine';
import {
  CLUB_FACILITY_META,
  COACHING_LICENSE_LABELS,
  COACHING_LICENSE_ORDER,
  DEFENSIVE_LINE_LABELS,
  FORMATION_LAYOUTS,
  MANAGER_FORMATIONS,
  MANAGER_FORMATION_LABELS,
  PASSING_TEMPO_LABELS,
  PRESSING_INTENSITY_LABELS,
  TEAM_TALK_LABELS,
  acceptManagerJobOffer,
  addressSquadEgo,
  applyPreMatchTeamTalk,
  enrollCoachingLicenseCourse,
  enrichManagerModeState,
  getNextManagerFixture,
  getOwnershipUpgradeCost,
  promoteAcademyWonderkid,
  setManagerTactics,
  toggleSquadStarter,
  upgradeOwnedClubFacility,
} from '../../engine/managerCareerEngine';
import type {
  Attributes,
  ClubFacilityKey,
  CoachingLicenseTier,
  ContinentId,
  DefensiveLineHeight,
  Fixture,
  Language,
  LegacyBucketListItem,
  LifeEvent,
  ManagerFormation,
  ManagerModeState,
  OffPitchActivityCategory,
  PassingTempo,
  PlayerState,
  PreMatchInstruction,
  PressingIntensity,
  RehabMode,
  ResolvedLifeEventResult,
  SignatureMoveCategory,
  SquadRole,
  TacticalStyle,
  TeamTalkType,
  TrainingFocus,
  TransferOffer,
  WorldState,
} from '../../engine/types';
import { AnimatedNumber, PixelStatBar, usePixelFx } from '../PixelFx';
import { CareerScrapbookModal } from '../CareerScrapbookModal';
import { LifeEventModal } from '../LifeEventModal';
import { LockerRoomChatModal } from '../LockerRoomChatModal';
import { PixelIcon } from '../PixelIcon';
import { PixelClubCrest, PixelNationCrest, PixelPortrait } from '../PixelPortrait';
import { PixelTrophy } from '../PixelTrophy';
import { MatchVsBanner, TeamBanner } from '../TeamBanner';
import { TrophyCabinetPanel } from '../TrophyCabinetPanel';
import { getRoleTagLabel } from '../../engine/lockerRoomEngine';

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
  onPlayManagerMatch?: () => void;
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
  onPlayManagerMatch,
  onRetire,
}: CareerHubPageProps) {
  const [tab, setTab] = useState<CareerTab>('overview');
  const [mgrTab, setMgrTab] = useState<'dugout' | 'tactics' | 'squad' | 'jobs' | 'cabinet'>('dugout');
  const [hubOutfitMode, setHubOutfitMode] = useState<'match_kit' | 'off_pitch'>('match_kit');
  const [activeEvent, setActiveEvent] = useState<LifeEvent | null>(null);
  const [eventQueue, setEventQueue] = useState<LifeEvent[]>([]);
  const [dreamBanterSeed, setDreamBanterSeed] = useState<number>(1);
  const [resolvedEventResult, setResolvedEventResult] = useState<ResolvedLifeEventResult | null>(
    null,
  );
  const [negotiatingOffer, setNegotiatingOffer] = useState<TransferOffer | null>(null);
  const [negWage, setNegWage] = useState<number>(0);
  const [negBonus, setNegBonus] = useState<number>(0);
  const [negClause, setNegClause] = useState<number>(0);
  const [negYears, setNegYears] = useState<number>(3);
  const [negRole, setNegRole] = useState<SquadRole>('starter');
  const [negFeedback, setNegFeedback] = useState<string>('');
  const [feedbackBanner, setFeedbackBanner] = useState<string>('');
  const [offPitchCat, setOffPitchCat] = useState<'all' | OffPitchActivityCategory>('all');
  const [bucketCat, setBucketCat] = useState<'all' | LegacyBucketListItem['category']>('all');
  const [showLedgerHistory, setShowLedgerHistory] = useState(false);
  const [showLockerChat, setShowLockerChat] = useState(false);
  const [showScrapbook, setShowScrapbook] = useState(false);
  const [sigCategoryFilter, setSigCategoryFilter] = useState<'ALL' | SignatureMoveCategory>('ALL');
  const [showFullSigCatalog, setShowFullSigCatalog] = useState(false);
  const [continentFilter, setContinentFilter] = useState<'all' | ContinentId>('all');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(
    world.clubs[player.contract.clubId]?.leagueId ?? world.leagues[0]?.id ?? '',
  );

  const club = world.clubs[player.contract.clubId] ?? resolveFixtureClub(player.contract.clubId, world);
  const nation = world.nations.find((n) => n.id === player.birth.nationId) ?? NATIONS[0]!;
  const roleArchetype = TACTICAL_ROLE_ARCHETYPES[player.primaryRole];
  const playerLeague =
    world.leagues.find((l) => l.id === club.leagueId) ?? world.leagues[0];
  const filteredLeagues =
    continentFilter === 'all'
      ? world.leagues
      : world.leagues.filter((l) => l.continent === continentFilter);
  const activeLeague =
    filteredLeagues.find((l) => l.id === selectedLeagueId) ??
    filteredLeagues[0] ??
    playerLeague;

  const { emitFloatingText, emitConfetti, emitSparks } = usePixelFx();

  const squadRivalry =
    player.squadRivalry ??
    syncSquadRivalry(player, world.teammates, club, `${world.seed}_${player.contract.clubId}`);
  const scoutWatchlist =
    world.scoutWatchlist && world.scoutWatchlist.length > 0
      ? world.scoutWatchlist
      : computeScoutWatchlist(player, world);
  const activeLoyaltyOffer =
    world.loyaltyCounterOffer &&
    world.loyaltyCounterOffer.clubId === player.contract.clubId &&
    world.loyaltyCounterOffer.expiresWeek >= world.week
      ? world.loyaltyCounterOffer
      : null;

  const openNegotiationModal = (offer: TransferOffer) => {
    pixelAudio.playSfx('click');
    setNegotiatingOffer(offer);
    setNegWage(offer.weeklyWage);
    setNegBonus(offer.signingBonus ?? offer.weeklyWage * 4);
    setNegClause(offer.releaseClause);
    setNegYears(offer.years);
    setNegRole(offer.squadRole);
    setNegFeedback('');
  };

  const nextFixture = world.fixtures.find(
    (f) =>
      !f.played &&
      f.week >= world.week &&
      (f.isNationalTeam
        ? player.nationalTeamCapped &&
          (f.homeClubId === `nat_${player.birth.nationId}` ||
            f.awayClubId === `nat_${player.birth.nationId}`)
        : f.homeClubId === club.id || f.awayClubId === club.id),
  );
  const matchDueNow = Boolean(nextFixture && nextFixture.week === world.week && !player.injury);

  const allocatedActions = player.allocatedBlockActions ?? MAX_BLOCK_ACTIONS;
  const allocatedFreeRests = player.allocatedFreeRests ?? MAX_BLOCK_FREE_RESTS;
  const advancePreview = previewNextFixtureAdvance(player, world);
  const difficultyProfile = DIFFICULTY_PROFILES[player.difficultyMode ?? 'normal'];
  const weeklyActionsLeft = player.weeklyActionsRemaining ?? allocatedActions;
  const freeRestsUsed =
    player.weeklyFreeRestsUsed ?? (player.weeklyFreeRestUsed ? allocatedFreeRests : 0);
  const paidPhysiosUsed =
    player.weeklyPaidPhysiosUsed ?? (player.weeklyPaidPhysioUsed ? MAX_BLOCK_PAID_PHYSIOS : 0);
  const freeRestLimitReached = freeRestsUsed >= allocatedFreeRests;
  const paidPhysioLimitReached = paidPhysiosUsed >= MAX_BLOCK_PAID_PHYSIOS;
  const freeRestsLeft = Math.max(0, allocatedFreeRests - freeRestsUsed);
  const paidPhysiosLeft = Math.max(0, MAX_BLOCK_PAID_PHYSIOS - paidPhysiosUsed);
  const rehabSessionsUsed =
    player.injury?.rehabSessionsUsed ?? (player.injury?.rehabChosenThisWeek ? 3 : 0);
  const rehabSessionsLeft = Math.max(0, 3 - rehabSessionsUsed);
  const rehabQuotaDone = rehabSessionsUsed >= 3;
  const sidelinedStudyUsed =
    player.injury?.sidelinedStudySessionsUsed ??
    (player.injury?.sidelinedStudyUsedThisWeek ? 3 : 0);
  const sidelinedStudyLeft = Math.max(0, 3 - sidelinedStudyUsed);
  const sidelinedStudyQuotaDone = sidelinedStudyUsed >= 3;
  const physioCost = getPhysioClinicCost(player);
  const bootDurability = player.bootDurability ?? 100;
  const bootRepairCost = getBootRepairCost(player);
  const effectiveCeiling = getEffectivePotentialCeiling(player);
  const weeklyTaxPct = Math.round(
    getWeeklyTaxRate(player.contract.weeklyWage, player.difficultyMode) * 100,
  );
  const currentAgent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const offPitch = ensureOffPitchProfile(player);
  const playingAbroad = isPlayerPlayingAbroad(player, world);
  const localLanguageFluency = getForeignLanguageFluency(player, club.nationId);
  const availableOffPitchActivities = getAvailableOffPitchActivities(player, world);
  const filteredOffPitchActivities =
    offPitchCat === 'all'
      ? availableOffPitchActivities
      : availableOffPitchActivities.filter((a) => a.category === offPitchCat);
  const availableSponsorDeals = getAvailableSponsorDeals(player, club);
  const intensiveRehabCost = getIntensiveRehabCost(player);

  const handleRehabRegimen = (mode: RehabMode, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const res = applyRehabRegimen(player, mode, club);
    if (!res.ok) {
      pixelAudio.playSfx('groan');
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(language, 'Unavailable', 'ทำไม่ได้'),
        'rose',
      );
      setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
      return;
    }
    if (res.cleared) {
      pixelAudio.playSfx('celebrate');
      emitConfetti(rect.left + rect.width / 2, rect.top);
    } else if (mode === 'rush_return') {
      pixelAudio.playSfx('injury');
      emitSparks(rect.left + rect.width / 2, rect.top, 'rose', 6);
    } else {
      pixelAudio.playSfx('stamp');
      emitSparks(rect.left + rect.width / 2, rect.top, 'emerald', 6);
    }
    setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
    onUpdateState(res.player, world);
  };

  const handleSidelinedStudy = (
    focus: 'film_room' | 'dressing_room',
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const workingWorld: WorldState = {
      ...world,
      teammates: world.teammates.map((tm) => ({ ...tm })),
    };
    const res = applySidelinedStudy(player, focus, workingWorld);
    if (!res.ok) {
      pixelAudio.playSfx('groan');
      setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
      return;
    }
    pixelAudio.playSfx('stamp');
    emitSparks(rect.left + rect.width / 2, rect.top, 'sky', 6);
    setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
    onUpdateState(res.player, workingWorld);
  };

  const handleDoOffPitchActivity = (
    activityId: string,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const workingWorld: WorldState = {
      ...world,
      teammates: world.teammates.map((tm) => ({ ...tm })),
      newsFeed: [...world.newsFeed],
    };
    const res = applyOffPitchActivity(player, activityId, workingWorld, world.seed);
    if (!res.ok) {
      pixelAudio.playSfx('groan');
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(language, 'Blocked', 'ไม่พร้อม'),
        'rose',
      );
      setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
      return;
    }
    pixelAudio.playSfx('celebrate');
    emitSparks(rect.left + rect.width / 2, rect.top, 'emerald', 6);
    if (res.newsItem) {
      workingWorld.newsFeed = [res.newsItem, ...workingWorld.newsFeed].slice(0, 30);
    }
    setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
    onUpdateState(res.player, workingWorld);
  };

  const handleSignSponsor = (dealId: string, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const res = signSponsorDeal(player, dealId, club, world);
    if (!res.ok) {
      pixelAudio.playSfx('groan');
      setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
      return;
    }
    pixelAudio.playSfx('coin');
    emitConfetti(rect.left + rect.width / 2, rect.top);
    const nextWorld: WorldState = res.newsItem
      ? { ...world, newsFeed: [res.newsItem, ...world.newsFeed].slice(0, 30) }
      : world;
    setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
    onUpdateState(res.player, nextWorld);
  };

  const handleAdvanceThreeWeekBlock = (e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('swoosh');
    const res = advanceThreeWeekBlock(player, world);
    const rect = e.currentTarget.getBoundingClientRect();
    if (res.triggeredEvents.length > 0) {
      pixelAudio.playSfx('camera');
      setResolvedEventResult(null);
      setActiveEvent(res.triggeredEvents[0] ?? null);
      setEventQueue(res.triggeredEvents.slice(1));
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
    } else if (res.stoppedForMatch) {
      const nextCap = res.player.allocatedBlockActions ?? MAX_BLOCK_ACTIONS;
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(
          language,
          `Matchday W${res.world.week}`,
          enforceThaiBilateralSpacing(`วันแข่ง สัปดาห์ ${res.world.week}`),
        ),
        'emerald',
      );
      setFeedbackBanner(
        tr(
          language,
          `Advanced ${res.weeksAdvanced} wk(s) and paused at Week ${res.world.week} for your matchday! Action points reset to ${nextCap}/${nextCap}.`,
          enforceThaiBilateralSpacing(
            `ข้ามเวลา ${res.weeksAdvanced} สัปดาห์แล้วหยุดรอวันแข่งที่สัปดาห์ ${res.world.week} พร้อมรีเซ็ตแต้มกิจกรรมเป็น ${nextCap}/${nextCap}`,
          ),
        ),
      );
    } else {
      const nextCap = res.player.allocatedBlockActions ?? MAX_BLOCK_ACTIONS;
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(
          language,
          `+${res.weeksAdvanced} Wks (W${res.world.week})`,
          enforceThaiBilateralSpacing(`+ ${res.weeksAdvanced} สัปดาห์ (W${res.world.week})`),
        ),
        'sky',
      );
      setFeedbackBanner(
        tr(
          language,
          `Advanced ${res.weeksAdvanced}-week block to Week ${res.world.week}. ${nextCap}/${nextCap} actions ready!`,
          enforceThaiBilateralSpacing(
            `ข้ามรอบ ${res.weeksAdvanced} สัปดาห์สู่สัปดาห์ที่ ${res.world.week} เรียบร้อย พร้อมลุย ${nextCap}/${nextCap} แต้ม`,
          ),
        ),
      );
    }
    onUpdateState(res.player, res.world);
  };

  const handleTrain = (focus: TrainingFocus, e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const res = applyTraining(player, focus, club);
    if (res.blockedReason) {
      pixelAudio.playSfx('groan');
      const blockToast: Record<NonNullable<typeof res.blockedReason>, { en: string; th: string }> = {
        no_actions: {
          en: `0/${allocatedActions} Actions`,
          th: enforceThaiBilateralSpacing(`ครบ 0/${allocatedActions} แต้มแล้ว`),
        },
        rest_limit: {
          en: `Rest Used (${allocatedFreeRests}/${allocatedFreeRests})`,
          th: enforceThaiBilateralSpacing(`พักฟรีครบ ${allocatedFreeRests}/${allocatedFreeRests}`),
        },
        physio_limit: {
          en: `Physio Used (${MAX_BLOCK_PAID_PHYSIOS}/${MAX_BLOCK_PAID_PHYSIOS})`,
          th: enforceThaiBilateralSpacing(`คลินิกครบ ${MAX_BLOCK_PAID_PHYSIOS}/${MAX_BLOCK_PAID_PHYSIOS}`),
        },
        no_funds: { en: 'Need Funds!', th: 'เงินทุนไม่พอ!' },
        injured: { en: 'Injured!', th: 'บาดเจ็บอยู่!' },
        low_energy: { en: 'Low Energy!', th: 'พลังงานไม่พอ!' },
      };
      const blockBanner: Record<NonNullable<typeof res.blockedReason>, { en: string; th: string }> = {
        no_actions: I18N.weeklyActionsExhausted,
        rest_limit: I18N.freeRestUsedLabel,
        physio_limit: I18N.physioUsedLabel,
        no_funds: {
          en: `Need $${physioCost.toLocaleString()} for the Sports Physio Clinic.`,
          th: `ต้องใช้เงิน $${physioCost.toLocaleString()} สำหรับคลินิกกายภาพบำบัด`,
        },
        injured: {
          en: 'You are injured—use Rest & Recovery or the Physio Clinic.',
          th: 'คุณบาดเจ็บอยู่ กรุณาเลือกพักผ่อนฟื้นฟูหรือคลินิกกายภาพบำบัด',
        },
        low_energy: {
          en: 'Not enough energy for training—rest first.',
          th: 'พลังงานไม่เพียงพอสำหรับซ้อม กรุณาพักฟื้นก่อน',
        },
      };
      const t = blockToast[res.blockedReason];
      const b = blockBanner[res.blockedReason];
      emitFloatingText(rect.left + rect.width / 2, rect.top, tr(language, t.en, t.th), 'rose');
      setFeedbackBanner(tr(language, b.en, b.th));
      return;
    }

    if (res.overtrainingInjury) {
      pixelAudio.playSfx('injury');
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(language, 'Overtraining Strain!', 'เจ็บจากการโหมซ้อม!'),
        'rose',
      );
      setFeedbackBanner(
        tr(
          language,
          `Overtraining below 30% energy triggered ${res.overtrainingInjury.nameEn} (${res.overtrainingInjury.weeksRemaining} weeks).`,
          `การฝืนซ้อมตอนพลังงานต่ำกว่า 30% ทำให้เกิดอาการ ${res.overtrainingInjury.nameTh} (พัก ${res.overtrainingInjury.weeksRemaining} สัปดาห์)`,
        ),
      );
      onUpdateState(res.player, world);
      return;
    }

    if (focus === 'recovery' || focus === 'physio_clinic') {
      pixelAudio.playSfx('stamp');
      emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 'sky', 6);
      const gainEnergy = focus === 'recovery' ? 20 : 10;
      emitFloatingText(
        rect.left + rect.width / 2,
        rect.top,
        tr(language, `+${gainEnergy} Energy`, `+ ${gainEnergy} พลังงาน`),
        'sky',
      );
      setFeedbackBanner(
        focus === 'recovery'
          ? tr(
              language,
              `Rest & recovery complete (+20 Energy, 0 AP used). ${res.player.weeklyActionsRemaining ?? 0}/${res.player.allocatedBlockActions ?? MAX_WEEKLY_ACTIONS} actions left.`,
              enforceThaiBilateralSpacing(
                `พักผ่อนฟื้นฟูเรียบร้อย (+ 20 พลังงาน ไม่เสีย AP) เหลือแต้มกิจกรรม ${res.player.weeklyActionsRemaining ?? 0}/${res.player.allocatedBlockActions ?? MAX_WEEKLY_ACTIONS}`,
              ),
            )
          : tr(
              language,
              `Sports Physio Clinic session complete (+10 Energy, faster rehab, -$${physioCost.toLocaleString()}).`,
              enforceThaiBilateralSpacing(
                `เข้าคลินิกกายภาพบำบัดเรียบร้อย (+ 10 พลังงาน ฟื้นฟูไวขึ้น - $${physioCost.toLocaleString()})`,
              ),
            ),
      );
      onUpdateState(res.player, world);
      return;
    }

    const unlockedTrait = res.player.unlockedTraits.length > player.unlockedTraits.length;
    const unlockedSigMove = res.unlockedSignatureMoveId
      ? getSignatureMoveById(res.unlockedSignatureMoveId)
      : undefined;
    const leveledLocalized = res.gainedStats.map((s) => getAttributeLabel(s, language));
    const xpLocalized = res.xpGainedStats.map((s) => getAttributeLabel(s, language));
    pixelAudio.playSfx(
      unlockedTrait || unlockedSigMove || leveledLocalized.length > 0 ? 'celebrate' : 'stamp',
    );
    if (unlockedTrait || unlockedSigMove) {
      emitConfetti(rect.left + rect.width / 2, rect.top);
    } else {
      emitSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 'emerald', 6);
    }
    emitFloatingText(
      rect.left + rect.width / 2,
      rect.top,
      unlockedSigMove
        ? tr(language, 'NEW SIGNATURE MOVE!', 'ปลดล็อกท่าไม้ตายใหม่!')
        : leveledLocalized.length > 0
          ? `+1 ${leveledLocalized.slice(0, 2).join(', ')}`
          : `+XP ${xpLocalized.slice(0, 2).join(', ')}`,
      unlockedSigMove ? 'gold' : 'emerald',
    );
    setFeedbackBanner(
      unlockedSigMove
        ? tr(
            language,
            `Breakthrough Mastery! Unlocked new Signature Move: ${unlockedSigMove.nameEn}!`,
            enforceThaiBilateralSpacing(
              `ซ้อมทะลุขีดจำกัด! ปลดล็อกท่าไม้ตายใหม่: ${unlockedSigMove.nameTh}!`,
            ),
          )
        : leveledLocalized.length > 0
          ? tr(
              language,
              `Breakthrough drill! +1 Level Up: ${leveledLocalized.join(', ')}. XP trained: ${xpLocalized.join(', ')}.`,
              `ซ้อมก้าวกระโดด! อัปเลเวล +1 : ${leveledLocalized.join(', ')} (ได้รับ XP : ${xpLocalized.join(', ')})`,
            )
          : tr(
              language,
              `Drill complete! Accumulated training XP in: ${xpLocalized.join(', ')}.`,
              `ซ้อมเสร็จสมบูรณ์! สะสมค่าประสบการณ์ XP ในด้าน: ${xpLocalized.join(', ')}`,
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

  const handleToggleSignatureMove = (moveId: string) => {
    pixelAudio.playSfx('click');
    const updated = toggleEquipSignatureMove(player, moveId);
    if (updated === player) return;
    onUpdateState(updated, world);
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
    const signedClub =
      res.world.clubs[offer.clubId] ?? resolveFixtureClub(offer.clubId, res.world);
    setContinentFilter('all');
    setSelectedLeagueId(signedClub.leagueId);
    setFeedbackBanner(
      tr(
        language,
        `Signed for ${signedClub.name}!`,
        `เซ็นสัญญาเข้าร่วมทีม ${getClubDisplayName(signedClub, 'th')} เรียบร้อยแล้ว`,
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

  const triggerManagerLifeEvent = (
    basePlayer: PlayerState,
    baseWorld: WorldState,
    baseManager: ManagerModeState,
    seedSuffix: string,
  ) => {
    const managerPlayerContext: PlayerState = {
      ...basePlayer,
      contract: {
        ...basePlayer.contract,
        clubId: baseManager.clubId,
      },
    };
    const picked = pickWeeklyLifeEvent(
      managerPlayerContext,
      baseWorld,
      `MGR::${baseWorld.seed}::${baseWorld.season}::${baseWorld.week}::${seedSuffix}`,
      { isManagerMode: true },
    );
    let updatedPlayer = basePlayer;
    if (picked.consumedFollowUpIndex !== null && basePlayer.pendingFollowUps) {
      updatedPlayer = {
        ...basePlayer,
        pendingFollowUps: basePlayer.pendingFollowUps.filter(
          (_, idx) => idx !== picked.consumedFollowUpIndex,
        ),
      };
    }
    pixelAudio.playSfx('camera');
    setResolvedEventResult(null);
    setActiveEvent(picked.event);
    setEventQueue([]);
    return updatedPlayer;
  };

  const lifeEventModalNode = activeEvent ? (
    <LifeEventModal
      event={activeEvent}
      resolvedResult={resolvedEventResult}
      player={
        managerMode?.active
          ? {
              ...player,
              contract: { ...player.contract, clubId: managerMode.clubId },
            }
          : player
      }
      world={world}
      language={language}
      isManagerMode={Boolean(managerMode?.active)}
      onResolve={(res) => {
        setResolvedEventResult(res);
        if (managerMode?.active) {
          const trustDelta = Math.round(res.deltaSummary.managerTrust * 0.7);
          const repDelta = Math.round(res.deltaSummary.fame * 0.45);
          const squadMoraleDelta = Math.round(
            (res.deltaSummary.morale + (res.deltaSummary.teammateBond ?? 0)) * 0.4,
          );
          const nextMgr: ManagerModeState = {
            ...managerMode,
            boardConfidence: Math.max(
              5,
              Math.min(100, (managerMode.boardConfidence ?? 55) + trustDelta),
            ),
            reputation: Math.max(
              10,
              Math.min(99, (managerMode.reputation ?? 48) + repDelta),
            ),
            squad: managerMode.squad
              ? managerMode.squad.map((m) => ({
                  ...m,
                  morale: Math.max(15, Math.min(100, m.morale + squadMoraleDelta)),
                }))
              : managerMode.squad,
          };
          onUpdateState(res.player, res.world ?? world, nextMgr);
        } else {
          onUpdateState(res.player, res.world ?? world);
        }
      }}
      onContinue={() => {
        if (resolvedEventResult) {
          setFeedbackBanner(
            tr(
              language,
              resolvedEventResult.narrativeEn,
              resolvedEventResult.narrativeTh,
            ),
          );
        }
        setResolvedEventResult(null);
        if (eventQueue.length > 0) {
          const [nextEvt, ...restQueue] = eventQueue;
          setActiveEvent(nextEvt ?? null);
          setEventQueue(restQueue);
          pixelAudio.playSfx('camera');
        } else {
          setActiveEvent(null);
        }
      }}
    />
  ) : null;

  // If retired & managing a club or national team
  if (managerMode && managerMode.active) {
    const mgr = enrichManagerModeState(managerMode, player, world);
    const mgrClub = resolveFixtureClub(mgr.clubId, world);
    const nextMgrFixture = getNextManagerFixture(mgr, world);
    const homeOpp = resolveFixtureClub(nextMgrFixture.homeClubId, world);
    const awayOpp = resolveFixtureClub(nextMgrFixture.awayClubId, world);
    const curLicense: CoachingLicenseTier = mgr.licenseTier ?? 'continental_c';
    const curLicenseIdx = COACHING_LICENSE_ORDER.indexOf(curLicense);
    const curLicenseInfo = COACHING_LICENSE_LABELS[curLicense];
    const nextLicenseTier =
      curLicenseIdx >= 0 && curLicenseIdx < COACHING_LICENSE_ORDER.length - 1
        ? COACHING_LICENSE_ORDER[curLicenseIdx + 1]!
        : null;
    const mgrTactics = mgr.tactics ?? {
      formation: '4-3-3' as ManagerFormation,
      tacticalStyle: mgr.tacticalStyle,
      pressingIntensity: 'balanced' as PressingIntensity,
      defensiveLine: 'medium' as DefensiveLineHeight,
      passingTempo: 'mixed' as PassingTempo,
      keyInstruction: 'control_midfield' as PreMatchInstruction,
    };
    const mgrSquad = mgr.squad ?? [];
    const starters = mgrSquad.filter((s) => s.startingXI);
    const benchPlayers = mgrSquad.filter((s) => !s.startingXI);
    const mgrLeague =
      world.leagues.find((l) => l.id === mgrClub.leagueId) ??
      world.leagues.find((l) => l.standings.some((r) => r.clubId === mgrClub.id));
    const mgrRankIdx = mgrLeague
      ? mgrLeague.standings.findIndex((r) => r.clubId === mgrClub.id)
      : -1;
    const mgrRank = mgrRankIdx >= 0 ? mgrRankIdx + 1 : 1;
    const pitchDots = FORMATION_LAYOUTS[mgrTactics.formation] ?? FORMATION_LAYOUTS['4-3-3'];

    const MGR_TABS: {
      id: 'dugout' | 'tactics' | 'squad' | 'jobs' | 'cabinet';
      en: string;
      th: string;
      icon: Parameters<typeof PixelIcon>[0]['id'];
      activeClass: string;
    }[] = [
      { id: 'dugout', en: 'Dugout & Board', th: 'ซุ้มม้านั่งและบอร์ด', icon: 'kit', activeClass: 'pixel-btn-gold' },
      { id: 'tactics', en: 'Tactics Board', th: 'กระดานแท็กติก', icon: 'tactics', activeClass: 'pixel-btn-emerald' },
      { id: 'squad', en: 'Squad & Youth', th: 'ขุมกำลังและอคาเดมี', icon: 'shield', activeClass: 'pixel-btn-sapphire' },
      { id: 'jobs', en: 'Job Market', th: 'ตลาดงานโค้ช', icon: 'globe', activeClass: 'pixel-btn-teal' },
      { id: 'cabinet', en: 'Trophy Cabinet', th: 'ตู้ถ้วยแชมป์', icon: 'trophy', activeClass: 'pixel-btn-gold' },
    ];

    const mgrAttrList: {
      key: keyof NonNullable<ManagerModeState['managerStats']>;
      en: string;
      th: string;
    }[] = [
      { key: 'tacticalKnowledge', en: 'Tactical Knowledge', th: 'ความรู้แท็กติก' },
      { key: 'manManagement', en: 'Man Management', th: 'บริหารจิตวิทยานักเตะ' },
      { key: 'youthDevelopment', en: 'Youth Development', th: 'ปั้นดาวรุ่งอคาเดมี' },
      { key: 'attackingCoaching', en: 'Attacking Coaching', th: 'ฝึกสอนเกมรุก' },
      { key: 'defensiveOrganization', en: 'Defensive Organization', th: 'จัดระเบียบเกมรับ' },
      { key: 'mediaComposure', en: 'Media Composure', th: 'รับมือสื่อมวลชน' },
    ];

    return (
      <div className="min-h-screen py-5 px-3 sm:px-6 max-w-6xl mx-auto space-y-4">
        {/* Persistent Manager Header */}
        <header className="pixel-panel-gold p-4 sm:p-5 pr-16 sm:pr-32 space-y-4 overflow-hidden">
          <div
            className="-mx-4 sm:-mx-5 -mr-16 sm:-mr-32 -mt-4 sm:-mt-5 h-2.5 border-b border-amber-300/40"
            style={{
              background: `linear-gradient(90deg, ${mgrClub.primaryColor}, ${mgrClub.accentColor}, ${mgrClub.secondaryColor})`,
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="pixel-well p-1.5 shrink-0">
                <PixelPortrait
                  appearance={{ ...player.appearance, kitStyle: 5 }}
                  kitPrimary={mgrClub.primaryColor}
                  kitSecondary={mgrClub.secondaryColor}
                  kitAccent={mgrClub.accentColor}
                  mood="confident"
                  size={76}
                />
              </div>
              <div className="pixel-ovr-shield bg-amber-400 text-slate-950 px-2.5 py-2 flex flex-col items-center justify-center shrink-0 min-w-[54px] shadow-[0_3px_0_#04070e]">
                <span className="font-pixel text-[7px] tracking-wider uppercase opacity-80">REP</span>
                <span className="font-pixel text-sm leading-none mt-0.5 tabular-nums">
                  <AnimatedNumber value={mgr.reputation ?? 48} />
                </span>
              </div>
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-pixel text-[9px] text-amber-300 bg-slate-950/80 border border-amber-400/50 px-2 py-0.5">
                    {tr(language, 'HEAD COACH HQ', 'ศูนย์บัญชาการผู้จัดการทีม')}
                  </span>
                  <span className="bg-emerald-950/90 border border-emerald-500/70 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                    {tr(language, curLicenseInfo.en, curLicenseInfo.th)}
                  </span>
                  {mgr.customClubCreated && (
                    <span className="bg-amber-950/90 border border-amber-400 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      {tr(language, 'Owner-Manager', 'เจ้าของและผู้จัดการ')}
                    </span>
                  )}
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-white truncate">{player.name}</h1>
                <div className="flex items-center gap-2 text-xs text-emerald-300 font-bold flex-wrap">
                  <PixelClubCrest club={mgrClub} size={20} />
                  <span>
                    {getClubDisplayName(mgrClub, language)} · {tr(language, 'Season', 'ฤดูกาล')}{' '}
                    <AnimatedNumber value={world.season} /> · {tr(language, 'Week', 'สัปดาห์')}{' '}
                    <AnimatedNumber value={world.week} />
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onPlayManagerMatch && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('whistle');
                    onPlayManagerMatch();
                  }}
                  className="pixel-btn pixel-btn-emerald px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2"
                >
                  <PixelIcon id="play" size={16} />
                  <span>{tr(language, 'Coach Live 2D Match', 'คุมทีมสดข้างสนาม 2D')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('click');
                  const res = simulateManagerMatchWeek(mgr, world);
                  setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
                  const hasDueFollowUp = (player.pendingFollowUps ?? []).some(
                    (fu) =>
                      res.world.season > fu.triggerSeason ||
                      (res.world.season === fu.triggerSeason && res.world.week >= fu.triggerWeek),
                  );
                  const shouldTriggerEvent =
                    hasDueFollowUp || (res.world.week + res.world.season * 7) % 3 === 0;
                  const nextPlayer = shouldTriggerEvent
                    ? triggerManagerLifeEvent(
                        player,
                        res.world,
                        res.manager,
                        `SIM::${res.manager.wins + res.manager.draws + res.manager.losses}`,
                      )
                    : player;
                  onUpdateState(nextPlayer, res.world, res.manager);
                }}
                className="pixel-btn pixel-btn-gold px-3.5 py-2.5 text-xs font-bold flex items-center gap-2"
              >
                <PixelIcon id="arrow_right" size={14} />
                <span>{tr(language, 'Quick Sim Matchday', 'จำลองผลนัดนี้ทันที')}</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => pixelAudio.playSfx('hover')}
                onClick={() => {
                  const nextPlayer = triggerManagerLifeEvent(
                    player,
                    world,
                    mgr,
                    `PRESS::${Object.keys(player.seenEventHistory ?? {}).length}`,
                  );
                  if (nextPlayer !== player) {
                    onUpdateState(nextPlayer, world, mgr);
                  }
                }}
                className="pixel-btn pixel-btn-sapphire px-3 py-2.5 text-xs font-bold flex items-center gap-1.5"
              >
                <PixelIcon id="mic" size={14} />
                <span>{tr(language, 'Touchline Event', 'เหตุการณ์ข้างสนาม')}</span>
              </button>
            </div>
          </div>
        </header>

        {/* 4 Summary Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="pixel-panel border-sky-400/50 p-3 text-center space-y-1">
            <p className="text-[11px] text-sky-200 font-bold">
              {tr(language, 'Career Record (W-D-L)', 'สถิติคุมทีม (ชนะ-เสมอ-แพ้)')}
            </p>
            <div className="pixel-well py-1.5 px-2">
              <p className="font-pixel text-sm text-white tabular-nums">
                <AnimatedNumber value={mgr.wins} />-<AnimatedNumber value={mgr.draws} />-<AnimatedNumber value={mgr.losses} />
              </p>
            </div>
            {mgrLeague && (
              <p className="text-[11px] text-sky-300">
                {tr(language, `League Pos #${mgrRank}`, enforceThaiBilateralSpacing(`อันดับตาราง #${mgrRank}`))}
              </p>
            )}
          </div>
          <div className="pixel-panel-emerald p-3 text-center space-y-1">
            <p className="text-[11px] text-emerald-200 font-bold">
              {tr(language, 'Board Trust & Target', 'ความเชื่อมั่นบอร์ดและเป้าหมาย')}
            </p>
            <div className="pixel-well py-1.5 px-2 space-y-1">
              <p className="font-pixel text-sm text-emerald-300 tabular-nums">
                <AnimatedNumber value={mgr.boardConfidence} />%
              </p>
              <PixelStatBar value={mgr.boardConfidence} color="emerald" heightClass="h-1.5" />
            </div>
            <p className="text-[11px] text-emerald-100 line-clamp-1">
              {mgr.boardObjective
                ? tr(language, mgr.boardObjective.summaryEn, mgr.boardObjective.summaryTh)
                : tr(language, 'Upper Half Finish', 'จบครึ่งบนของตาราง')}
            </p>
          </div>
          <div className="pixel-panel-gold p-3 text-center space-y-1">
            <p className="text-[11px] text-amber-200 font-bold">
              {tr(language, 'Reputation & Trophies', 'ชื่อเสียงและถ้วยแชมป์')}
            </p>
            <div className="pixel-well py-1.5 px-2">
              <p className="font-pixel text-sm text-amber-300 tabular-nums">
                <AnimatedNumber value={mgr.reputation ?? 48} /> {tr(language, 'REP', 'ชื่อเสียง')} ·{' '}
                <AnimatedNumber value={mgr.managedTrophies?.length ?? mgr.trophiesWon} />
              </p>
            </div>
            <p className="text-[11px] text-amber-100">
              {tr(language, mgrTactics.formation, mgrTactics.formation)} · {getTacticalStyleLabel(mgrTactics.tacticalStyle, language)}
            </p>
          </div>
          <div className="pixel-panel border-cyan-400/50 p-3 text-center space-y-1">
            <p className="text-[11px] text-cyan-200 font-bold">
              {tr(language, 'Player Legacy Score', 'คะแนนตำนานสมัยค้าแข้ง')}
            </p>
            <div className="pixel-well py-1.5 px-2">
              <p className="font-pixel text-sm text-cyan-300 tabular-nums">
                <AnimatedNumber value={player.ending?.legacyScore ?? 0} />
              </p>
            </div>
            <p className="text-[11px] text-cyan-100">
              {tr(language, `Seasons Managed: ${mgr.seasonsManaged}`, enforceThaiBilateralSpacing(`คุมทีมแล้ว ${mgr.seasonsManaged} ฤดูกาล`))}
            </p>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackBanner && (
          <div className="pixel-panel-emerald p-3 flex items-center justify-between gap-2 text-xs text-emerald-100">
            <span>{feedbackBanner}</span>
            <button
              type="button"
              onClick={() => setFeedbackBanner('')}
              className="pixel-btn pixel-btn-slate px-2 py-0.5 text-[10px]"
            >
              {tr(language, 'Dismiss', 'ปิด')}
            </button>
          </div>
        )}

        {/* 5 Manager Tabs */}
        <nav className="flex flex-wrap gap-2">
          {MGR_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                setMgrTab(t.id);
              }}
              className={`pixel-btn px-3 py-2 text-xs font-bold flex items-center gap-1.5 ${
                mgrTab === t.id ? t.activeClass : 'pixel-btn-slate'
              }`}
            >
              <PixelIcon id={t.icon} size={14} />
              <span>{tr(language, t.en, enforceThaiBilateralSpacing(t.th))}</span>
            </button>
          ))}
        </nav>

        {/* TAB 1: DUGOUT & BOARD */}
        {mgrTab === 'dugout' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Next Fixture + Dressing Room Team Talk */}
            <section className="pixel-panel p-4 space-y-3">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="ball" size={16} />
                <span>{tr(language, 'Next Fixture & Dressing Room Talk', 'แมตช์ถัดไปและคำพูดปลุกใจก่อนเกม')}</span>
              </h2>
              <MatchVsBanner
                homeClub={homeOpp}
                awayClub={awayOpp}
                language={language}
                competitionTitle={tr(
                  language,
                  nextMgrFixture.competitionNameEn,
                  nextMgrFixture.competitionNameTh,
                )}
                weekLabel={tr(
                  language,
                  `Week ${nextMgrFixture.week}`,
                  enforceThaiBilateralSpacing(`สัปดาห์ ${nextMgrFixture.week}`),
                )}
                isDerby={nextMgrFixture.isDerby}
                isNationalTeam={nextMgrFixture.isNationalTeam}
                compact
              />

              <div className="space-y-2">
                <p className="text-xs font-bold text-emerald-300">
                  {tr(language, 'Deliver Pre-Match Team Talk', 'กล่าวปลุกใจลูกทีมในห้องแต่งตัว')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(TEAM_TALK_LABELS) as TeamTalkType[]).map((talkKey) => {
                    const lbl = TEAM_TALK_LABELS[talkKey];
                    const active = mgr.lastTeamTalk?.type === talkKey;
                    return (
                      <button
                        key={talkKey}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          const nextMgr = applyPreMatchTeamTalk(mgr, talkKey);
                          setFeedbackBanner(
                            tr(language, nextMgr.lastTeamTalk?.summaryEn ?? lbl.en, nextMgr.lastTeamTalk?.summaryTh ?? lbl.th),
                          );
                          onUpdateState(player, world, nextMgr);
                        }}
                        className={`pixel-btn p-2 text-left text-xs ${
                          active ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                        }`}
                      >
                        <div className="font-bold">{tr(language, lbl.en, lbl.th)}</div>
                        <div className="text-[10px] opacity-85 mt-0.5">
                          {tr(language, lbl.descEn, lbl.descTh)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Coaching License & Attributes */}
            <section className="pixel-panel p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="star" size={16} />
                  <span>{tr(language, 'Coaching Badges & Manager Profile', 'ใบอนุญาตโค้ชและโปรไฟล์ผู้จัดการทีม')}</span>
                </h2>
                <span className="text-xs font-bold text-emerald-300">
                  {curLicenseInfo.shortEn}
                </span>
              </div>

              <div className="pixel-panel-dark p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    {tr(language, curLicenseInfo.en, curLicenseInfo.th)}
                  </span>
                  {nextLicenseTier && (
                    <span className="text-amber-300 tabular-nums">
                      {tr(
                        language,
                        `Next: ${COACHING_LICENSE_LABELS[nextLicenseTier].shortEn} (${mgr.licenseProgress ?? 0}%)`,
                        enforceThaiBilateralSpacing(`ขั้นถัดไป ${COACHING_LICENSE_LABELS[nextLicenseTier].shortEn} (${mgr.licenseProgress ?? 0}%)`),
                      )}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300">
                  {tr(language, curLicenseInfo.descEn, curLicenseInfo.descTh)}
                </p>
                {nextLicenseTier && (
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('celebrate');
                      const res = enrollCoachingLicenseCourse(mgr, player);
                      setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
                      onUpdateState(player, world, res.manager);
                    }}
                    className="pixel-btn pixel-btn-gold w-full py-2 text-xs font-bold"
                  >
                    {tr(
                      language,
                      `Attend Coaching Course (+50% to ${COACHING_LICENSE_LABELS[nextLicenseTier].en})`,
                      enforceThaiBilateralSpacing(`เข้าอบรมหลักสูตรโค้ช (+50% สู่ ${COACHING_LICENSE_LABELS[nextLicenseTier].th})`),
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {mgrAttrList.map((attr) => {
                  const val = mgr.managerStats?.[attr.key] ?? 60;
                  return (
                    <div key={attr.key} className="pixel-panel-dark p-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-200">{tr(language, attr.en, enforceThaiBilateralSpacing(attr.th))}</span>
                        <span className="font-bold text-amber-300 tabular-nums">{val}</span>
                      </div>
                      <PixelStatBar value={val} color="emerald" />
                    </div>
                  );
                })}
              </div>

              {mgrLeague && mgrLeague.standings.length > 0 && (
                <div className="pixel-panel-dark p-3 space-y-1.5">
                  <p className="text-xs font-bold text-sky-300">
                    {tr(language, `${mgrLeague.nameEn} Standings Snapshot`, enforceThaiBilateralSpacing(`ตารางคะแนน ${mgrLeague.nameTh}`))}
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] tabular-nums">
                    {mgrLeague.standings.slice(0, 8).map((row, idx) => {
                      const rowClub = resolveFixtureClub(row.clubId, world);
                      const isMine = row.clubId === mgrClub.id;
                      return (
                        <div
                          key={row.clubId}
                          className={`flex items-center justify-between px-2 py-1 ${
                            isMine ? 'bg-amber-500/20 border border-amber-400 text-amber-200 font-bold' : 'text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            {idx + 1}. {getClubDisplayName(rowClub, language)}
                          </span>
                          <span>
                            {row.played}P · {row.points}pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Post-Retirement Club Ownership & Infrastructure Upgrades */}
            {mgr.ownershipUpgrades && (
              <section className="lg:col-span-2 pixel-panel-gold p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/35 pb-2">
                  <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <PixelIcon id="building" size={16} />
                    <span>
                      {tr(
                        language,
                        'Club Ownership & Infrastructure Expansion',
                        'การบริหารและอัปเกรดสิ่งอำนวยความสะดวกสโมสร',
                      )}
                    </span>
                  </h2>
                  <span className="text-xs font-bold bg-slate-950/90 border border-amber-400/50 text-amber-200 px-2.5 py-1 tabular-nums">
                    {tr(language, 'Club Budget', 'งบพัฒนาสโมสร')}: $
                    {mgr.ownershipUpgrades.clubBudget.toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {(['stadium', 'academy', 'training', 'scouting', 'branding'] as ClubFacilityKey[]).map(
                    (fKey) => {
                      const meta = CLUB_FACILITY_META[fKey];
                      const curLv =
                        fKey === 'stadium'
                          ? mgr.ownershipUpgrades!.stadiumLevel
                          : fKey === 'academy'
                            ? mgr.ownershipUpgrades!.academyLevel
                            : fKey === 'training'
                              ? mgr.ownershipUpgrades!.trainingLevel
                              : fKey === 'scouting'
                                ? mgr.ownershipUpgrades!.scoutingLevel
                                : mgr.ownershipUpgrades!.brandingLevel;
                      const cost = getOwnershipUpgradeCost(fKey, curLv, player.difficultyMode);
                      const maxed = curLv >= 5;
                      const canAfford = !maxed && mgr.ownershipUpgrades!.clubBudget >= cost;
                      return (
                        <div key={fKey} className="pixel-panel-dark p-3 flex flex-col justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white leading-tight">
                                {tr(language, meta.en, meta.th)}
                              </span>
                              <span className="font-pixel text-[9px] bg-amber-400 text-slate-950 px-1.5 py-0.5 shrink-0">
                                Lv.{curLv}/5
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 leading-snug">
                              {tr(language, meta.descEn, meta.descTh)}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const res = upgradeOwnedClubFacility(mgr, world, player, fKey);
                              if (!res.ok) {
                                pixelAudio.playSfx('groan');
                                setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
                                return;
                              }
                              pixelAudio.playSfx('celebrate');
                              emitSparks(rect.left + rect.width / 2, rect.top, 'gold', 6);
                              setFeedbackBanner(tr(language, res.messageEn, res.messageTh));
                              onUpdateState(res.player, res.world, res.manager);
                            }}
                            className={`pixel-btn w-full py-1.5 px-2 text-[11px] font-bold tabular-nums ${
                              maxed
                                ? 'pixel-btn-emerald opacity-75'
                                : canAfford
                                  ? 'pixel-btn-gold'
                                  : 'pixel-btn-slate opacity-55'
                            }`}
                          >
                            {maxed
                              ? tr(language, 'Max Lv.5', 'สูงสุด Lv.5')
                              : `$${cost.toLocaleString()}`}
                          </button>
                        </div>
                      );
                    },
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: TACTICS BOARD */}
        {mgrTab === 'tactics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Live 2D Tactical Pitch Preview */}
            <section className="pixel-panel p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-amber-300">
                  {tr(language, 'Tactical Formation Board', 'กระดานจัดวางแผนการเล่น')}
                </h2>
                <span className="text-xs font-bold text-emerald-300">
                  {tr(
                    language,
                    MANAGER_FORMATION_LABELS[mgrTactics.formation].en,
                    MANAGER_FORMATION_LABELS[mgrTactics.formation].th,
                  )}
                </span>
              </div>
              <div className="relative w-full aspect-[16/10] bg-emerald-900 border-2 border-emerald-400/70 overflow-hidden">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                  <rect x="0" y="0" width="100" height="100" fill="#14532d" />
                  <rect x="4" y="4" width="92" height="92" fill="none" stroke="#86efac" strokeWidth="1" />
                  <line x1="50" y1="4" x2="50" y2="96" stroke="#86efac" strokeWidth="0.8" />
                  <circle cx="50" cy="50" r="10" fill="none" stroke="#86efac" strokeWidth="0.8" />
                  <rect x="4" y="26" width="14" height="48" fill="none" stroke="#86efac" strokeWidth="0.8" />
                  <rect x="82" y="26" width="14" height="48" fill="none" stroke="#86efac" strokeWidth="0.8" />
                  {pitchDots.map((dot, idx) => (
                    <g key={`${dot.role}_${idx}`}>
                      <rect
                        x={dot.x - 3.6}
                        y={dot.y - 4.8}
                        width="7.2"
                        height="9.6"
                        fill={dot.role === 'GK' ? '#facc15' : mgrClub.primaryColor}
                        stroke="#0f172a"
                        strokeWidth="0.9"
                      />
                      <text
                        x={dot.x}
                        y={dot.y + 1.5}
                        textAnchor="middle"
                        fontSize="3.4"
                        fontWeight="bold"
                        fill={dot.role === 'GK' ? '#0f172a' : '#ffffff'}
                      >
                        {dot.role}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
              <div className="flex flex-wrap gap-2">
                {MANAGER_FORMATIONS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      onUpdateState(player, world, setManagerTactics(mgr, { formation: fmt }));
                    }}
                    className={`pixel-btn px-3 py-1.5 text-xs font-bold ${
                      mgrTactics.formation === fmt ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                    }`}
                  >
                    {fmt.replace('_diamond', ' Diamond')}
                  </button>
                ))}
              </div>
            </section>

            {/* Tactical Philosophy & Sliders */}
            <section className="pixel-panel p-4 space-y-3">
              <h2 className="text-sm font-bold text-amber-300">
                {tr(language, 'Playing Philosophy & Match Instructions', 'ปรัชญาฟุตบอลและคำสั่งแท็กติก')}
              </h2>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-sky-200">{tr(language, 'Tactical Style', 'สไตล์การเล่นหลัก')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {(['gegenpress', 'counter', 'tiki_taka', 'low_block', 'wing_play'] as TacticalStyle[]).map(
                    (tac) => (
                      <button
                        key={tac}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onUpdateState(player, world, setManagerTactics(mgr, { tacticalStyle: tac }));
                        }}
                        className={`pixel-btn px-2.5 py-1.5 text-xs font-bold ${
                          mgrTactics.tacticalStyle === tac ? 'pixel-btn-gold' : 'pixel-btn-slate'
                        }`}
                      >
                        {getTacticalStyleLabel(tac, language)}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-sky-200">{tr(language, 'Pressing Intensity', 'ความเข้มข้นในการเพรสซิ่ง')}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(PRESSING_INTENSITY_LABELS) as PressingIntensity[]).map((pKey) => (
                    <button
                      key={pKey}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        onUpdateState(player, world, setManagerTactics(mgr, { pressingIntensity: pKey }));
                      }}
                      className={`pixel-btn px-2.5 py-1.5 text-xs font-bold ${
                        mgrTactics.pressingIntensity === pKey ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                      }`}
                    >
                      {tr(language, PRESSING_INTENSITY_LABELS[pKey].en, PRESSING_INTENSITY_LABELS[pKey].th)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-sky-200">{tr(language, 'Defensive Line', 'ความสูงแนวรับ')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(DEFENSIVE_LINE_LABELS) as DefensiveLineHeight[]).map((dKey) => (
                      <button
                        key={dKey}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onUpdateState(player, world, setManagerTactics(mgr, { defensiveLine: dKey }));
                        }}
                        className={`pixel-btn px-2 py-1 text-[11px] font-bold ${
                          mgrTactics.defensiveLine === dKey ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
                        }`}
                      >
                        {tr(language, DEFENSIVE_LINE_LABELS[dKey].en, DEFENSIVE_LINE_LABELS[dKey].th)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-sky-200">{tr(language, 'Passing Tempo', 'จังหวะการจ่ายบอล')}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(PASSING_TEMPO_LABELS) as PassingTempo[]).map((tKey) => (
                      <button
                        key={tKey}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onUpdateState(player, world, setManagerTactics(mgr, { passingTempo: tKey }));
                        }}
                        className={`pixel-btn px-2 py-1 text-[11px] font-bold ${
                          mgrTactics.passingTempo === tKey ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
                        }`}
                      >
                        {tr(language, PASSING_TEMPO_LABELS[tKey].en, PASSING_TEMPO_LABELS[tKey].th)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-sky-200">{tr(language, 'Key Match Instruction', 'คำสั่งพิเศษประจำทีม')}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(PRE_MATCH_INSTRUCTION_LABELS) as PreMatchInstruction[]).map((instKey) => {
                    const lbl = PRE_MATCH_INSTRUCTION_LABELS[instKey];
                    return (
                      <button
                        key={instKey}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onUpdateState(player, world, setManagerTactics(mgr, { keyInstruction: instKey }));
                        }}
                        className={`pixel-btn px-2 py-1.5 text-[11px] font-bold ${
                          mgrTactics.keyInstruction === instKey ? 'pixel-btn-gold' : 'pixel-btn-slate'
                        }`}
                      >
                        {tr(language, lbl.en, lbl.th)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: SQUAD & YOUTH ACADEMY */}
        {mgrTab === 'squad' && (
          <section className="pixel-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-amber-300">
                  {tr(language, 'First-Team Selection & Youth Academy', 'การจัดตัว 11 คนแรกและปั้นดาวรุ่งอคาเดมี')}
                </h2>
                <p className="text-xs text-slate-300">
                  {tr(
                    language,
                    `Starting XI: ${starters.length}/11 · Substitutes & Reserves: ${benchPlayers.length}`,
                    enforceThaiBilateralSpacing(`ตัวจริง: ${starters.length}/11 · สำรองและเยาวชน: ${benchPlayers.length}`),
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('celebrate');
                  const res = promoteAcademyWonderkid(mgr, world);
                  setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
                  onUpdateState(player, world, res.manager);
                }}
                className="pixel-btn pixel-btn-emerald px-3.5 py-2 text-xs font-bold"
              >
                {tr(language, 'Promote Academy Wonderkid', 'ดันดาวรุ่งอคาเดมีขึ้นชุดใหญ่')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {mgrSquad.map((sp) => (
                <div
                  key={sp.id}
                  className={`p-3 border space-y-2 ${
                    sp.startingXI
                      ? 'bg-emerald-950/60 border-emerald-500/70'
                      : 'bg-slate-900/80 border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-pixel text-[9px] px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-amber-300">
                          {sp.role}
                        </span>
                        <span className="text-xs font-bold text-white truncate">{sp.name}</span>
                        {sp.isYouthProspect && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-cyan-950 border border-cyan-500 text-cyan-200">
                            {tr(language, 'Youth', 'เยาวชน')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                        {tr(
                          language,
                          `Age ${sp.age} · OVR ${sp.ovr} · POT ${sp.potential} · Form ${sp.form}`,
                          enforceThaiBilateralSpacing(`อายุ ${sp.age} · พลัง ${sp.ovr} · ศักยภาพ ${sp.potential} · ฟอร์ม ${sp.form}`),
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        onUpdateState(player, world, toggleSquadStarter(mgr, sp.id));
                      }}
                      className={`pixel-btn px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                        sp.startingXI ? 'pixel-btn-gold' : 'pixel-btn-sapphire'
                      }`}
                    >
                      {sp.startingXI ? tr(language, 'Starting XI', 'ตัวจริง') : tr(language, 'Send to XI', 'ส่งลงตัวจริง')}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-300 tabular-nums">
                      {tr(
                        language,
                        `Fit ${sp.stamina}% · Morale ${sp.morale}% · Ego ${sp.egoLevel}%`,
                        enforceThaiBilateralSpacing(`ฟิต ${sp.stamina}% · ขวัญ ${sp.morale}% · อีโก้ ${sp.egoLevel}%`),
                      )}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          const res = addressSquadEgo(mgr, sp.id, 'reassure');
                          setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
                          onUpdateState(player, world, res.manager);
                        }}
                        className="pixel-btn pixel-btn-slate px-2 py-0.5 text-[10px]"
                      >
                        {tr(language, 'Reassure', 'ให้กำลังใจ')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          const res = addressSquadEgo(mgr, sp.id, 'discipline');
                          setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
                          onUpdateState(player, world, res.manager);
                        }}
                        className="pixel-btn pixel-btn-crimson px-2 py-0.5 text-[10px]"
                      >
                        {tr(language, 'Discipline', 'คุมวินัย')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: GLOBAL COACHING JOB MARKET & HISTORY */}
        {mgrTab === 'jobs' && (
          <div className="space-y-4">
            <section className="pixel-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-amber-300">
                  {tr(language, 'Global Coaching Job Market (Clubs & National Teams)', 'ตลาดงานผู้จัดการทีมระดับสโมสรและทีมชาติ')}
                </h2>
                <span className="text-xs text-sky-200">
                  {tr(
                    language,
                    `Your Profile: ${curLicenseInfo.shortEn} · Reputation ${mgr.reputation ?? 48}`,
                    enforceThaiBilateralSpacing(`โปรไฟล์ของคุณ: ${curLicenseInfo.shortEn} · ชื่อเสียง ${mgr.reputation ?? 48}`),
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(mgr.jobOffers ?? []).map((offer) => {
                  const offerClub = resolveFixtureClub(offer.clubId, world);
                  const reqLicIdx = COACHING_LICENSE_ORDER.indexOf(offer.requiredLicense);
                  const eligible =
                    curLicenseIdx >= reqLicIdx && (mgr.reputation ?? 48) >= offer.requiredReputation;
                  return (
                    <div key={offer.id} className="pixel-panel-dark p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelClubCrest club={offerClub} size={26} />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-white truncate">
                              {tr(language, offer.clubNameEn, offer.clubNameTh)}
                            </p>
                            <p className="text-[11px] text-amber-300">
                              {offer.isNationalTeam
                                ? tr(language, 'National Team Head Coach', 'หัวหน้าผู้ฝึกสอนทีมชาติ')
                                : tr(language, `Division Tier ${offer.tier}`, enforceThaiBilateralSpacing(`ดิวิชัน ${offer.tier}`))}
                              {' · '}
                              ${offer.weeklySalary.toLocaleString()}/{tr(language, 'wk', 'สัปดาห์')}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!eligible}
                          onClick={() => {
                            pixelAudio.playSfx('stamp');
                            const res = acceptManagerJobOffer(mgr, world, offer.id);
                            setFeedbackBanner(tr(language, res.summaryEn, res.summaryTh));
                            onUpdateState(player, res.world, res.manager);
                          }}
                          className={`pixel-btn px-3 py-1.5 text-xs font-bold shrink-0 ${
                            eligible ? 'pixel-btn-emerald' : 'pixel-btn-slate opacity-60'
                          }`}
                        >
                          {eligible ? tr(language, 'Accept Job', 'รับงานนี้') : tr(language, 'Locked', 'ยังไม่ผ่านเกณฑ์')}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-300">
                        {tr(language, offer.boardExpectationEn, offer.boardExpectationTh)}
                      </p>
                      <p className={`text-[10px] font-bold ${eligible ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {tr(
                          language,
                          `Requires: ${COACHING_LICENSE_LABELS[offer.requiredLicense].shortEn} & Rep ${offer.requiredReputation}+`,
                          enforceThaiBilateralSpacing(
                            `เงื่อนไข: ${COACHING_LICENSE_LABELS[offer.requiredLicense].th} และชื่อเสียง ${offer.requiredReputation}+`,
                          ),
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="pixel-panel p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-amber-300">
                {tr(language, 'Managerial Season History', 'ประวัติการคุมทีมรายฤดูกาล')}
              </h3>
              {!mgr.seasonHistory || mgr.seasonHistory.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {tr(
                    language,
                    'Complete your first season as Head Coach to record your managerial history.',
                    'คุมทีมจบฤดูกาลแรกเพื่อบันทึกประวัติศาสตร์ผู้จัดการทีมของคุณ',
                  )}
                </p>
              ) : (
                <div className="space-y-1.5 text-xs">
                  {mgr.seasonHistory.map((sh) => (
                    <div key={`${sh.season}_${sh.clubName}`} className="pixel-panel-dark p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-amber-300">S{sh.season}</span> ·{' '}
                        <span className="font-bold text-white">{sh.clubName}</span> ({tr(language, sh.leagueNameEn, sh.leagueNameTh)})
                      </div>
                      <div className="text-sky-200 tabular-nums">
                        #{sh.leaguePosition} · {sh.wins}W-{sh.draws}D-{sh.losses}L · {tr(language, 'Trust', 'บอร์ด')} {sh.boardConfidence}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 5: MANAGER TROPHY CABINET & GLOBAL COMPENDIUM */}
        {mgrTab === 'cabinet' && (
          <div className="space-y-4">
            <TrophyCabinetPanel
              language={language}
              trophies={mgr.managedTrophies ?? []}
              awards={(mgr.managerAwards ?? []).map((a, idx) => ({
                season: a.season,
                age: player.age,
                awardId: a.trophyId ?? `mgr_aw_${idx}`,
                trophyId: a.trophyId,
                nameEn: a.nameEn,
                nameTh: a.nameTh,
                clubName: a.clubName,
              }))}
              titleEn="Managerial Silverware & Global Trophy Compendium"
              titleTh="ตู้ถ้วยรางวัลผู้จัดการทีมและสารานุกรมแชมป์โลก"
            />
            {world.allTimeLeaderboards && (
              <section className="pixel-panel p-4 space-y-3">
                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="crown" size={16} />
                  <span>
                    {tr(
                      language,
                      'All-Time World Leaderboards & Era Archives',
                      enforceThaiBilateralSpacing('ทำเนียบสถิติโลกตลอดกาลและทีมแห่งยุค'),
                    )}
                  </span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  {(
                    [
                      { titleEn: 'Career Goals', titleTh: 'ประตูตลอดกาล', rows: world.allTimeLeaderboards.goals, getVal: (e: { careerGoals: number }) => `${e.careerGoals}` },
                      { titleEn: 'Career Assists', titleTh: 'แอสซิสต์ตลอดกาล', rows: world.allTimeLeaderboards.assists, getVal: (e: { careerAssists: number }) => `${e.careerAssists}` },
                      { titleEn: 'Appearances', titleTh: 'ลงสนามตลอดกาล', rows: world.allTimeLeaderboards.appearances, getVal: (e: { careerApps: number }) => `${e.careerApps}` },
                      { titleEn: 'Trophies', titleTh: 'แชมป์ตลอดกาล', rows: world.allTimeLeaderboards.trophies, getVal: (e: { trophiesCount: number }) => `${e.trophiesCount}` },
                    ]
                  ).map((col) => (
                    <div key={col.titleEn} className="pixel-panel-dark p-2.5 space-y-1">
                      <p className="text-[11px] font-bold text-emerald-300">{tr(language, col.titleEn, col.titleTh)}</p>
                      {col.rows.slice(0, 4).map((e, i) => (
                        <div
                          key={`${col.titleEn}_${e.id}`}
                          className={`flex items-center justify-between gap-1 px-1 py-0.5 ${
                            e.isPlayer ? 'bg-amber-500/20 text-amber-200 font-bold' : 'text-slate-300'
                          }`}
                        >
                          <span className="truncate">{i + 1}. {e.name}</span>
                          <span className="tabular-nums shrink-0 font-bold">{col.getVal(e)}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
        {lifeEventModalNode}
      </div>
    );
  }

  return (
    <div className="min-h-screen py-4 px-3 sm:px-6 max-w-6xl mx-auto space-y-4">
      {/* Persistent Top Broadcast Career Banner */}
      <header className="pixel-panel p-4 pr-16 sm:pr-32 space-y-3 overflow-hidden">
        <div
          className="-mx-4 -mr-16 sm:-mr-32 -mt-4 h-2.5 border-b border-sky-400/35"
          style={{
            background: `linear-gradient(90deg, ${club.primaryColor}, ${club.accentColor}, ${club.secondaryColor})`,
          }}
        />

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="pixel-well p-1 relative">
                <PixelPortrait
                  appearance={player.appearance}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  previewOutfitMode={hubOutfitMode}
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
              </div>
              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('click');
                  setHubOutfitMode((m) => (m === 'match_kit' ? 'off_pitch' : 'match_kit'));
                }}
                className="pixel-btn pixel-btn-slate px-2 py-0.5 text-[10px] font-bold whitespace-nowrap"
              >
                {hubOutfitMode === 'match_kit'
                  ? tr(language, 'Match Kit', 'ชุดแข่ง')
                  : tr(language, 'Wardrobe', 'ชุดลำลอง')}
              </button>
            </div>

            <div className="pixel-ovr-shield bg-amber-400 text-slate-950 px-2.5 py-2 flex flex-col items-center justify-center shrink-0 min-w-[54px] shadow-[0_3px_0_#04070e]">
              <span className="font-pixel text-[7px] tracking-wider uppercase opacity-80">
                {player.primaryRole}
              </span>
              <span className="font-pixel text-base leading-none mt-0.5 tabular-nums">
                <AnimatedNumber value={player.ovr} />
              </span>
              <span className="font-pixel text-[6px] tracking-wider opacity-75 mt-0.5">OVR</span>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <PixelNationCrest nation={nation} size={18} />
                <h1 className="text-base sm:text-xl font-bold text-white truncate drop-shadow-[0_2px_0_#04070e]">
                  {player.name}
                </h1>
                <span className="text-[11px] font-bold bg-slate-900 text-cyan-200 border border-cyan-500/45 px-2 py-0.5">
                  {getSquadRoleLabel(player.contract.squadRole, language)}
                </span>
                <span
                  className="text-[10px] font-bold bg-slate-950/90 px-2 py-0.5 border"
                  style={{
                    color: difficultyProfile.badgeColor,
                    borderColor: difficultyProfile.badgeColor,
                  }}
                >
                  {tr(language, difficultyProfile.nameEn, difficultyProfile.nameTh)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-emerald-300 font-bold min-w-0">
                <PixelClubCrest club={club} size={20} className="shrink-0" />
                <span className="truncate">
                  {getClubDisplayName(club, language)}
                  {playerLeague ? ` · ${tr(language, playerLeague.nameEn, playerLeague.nameTh)}` : ''}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap text-xs text-sky-100/90 tabular-nums">
                <span>
                  {tr(language, I18N.seasonLabel.en, I18N.seasonLabel.th)}{' '}
                  <AnimatedNumber value={world.season} /> ·{' '}
                  {tr(language, I18N.weekLabel.en, I18N.weekLabel.th)}{' '}
                  <AnimatedNumber value={world.week} />/40 ·{' '}
                  {tr(language, I18N.ageLabel.en, I18N.ageLabel.th)}{' '}
                  <AnimatedNumber value={player.age} /> ·{' '}
                  {getStadiumDisplayName(club, language)} ({club.stadiumCapacity.toLocaleString()})
                </span>
                <span className="inline-flex items-center gap-1.5 bg-slate-950/90 border border-emerald-500/45 px-2 py-0.5">
                  <span className="text-[10px] font-bold text-emerald-300">
                    {tr(language, I18N.weeklyActionsLabel.en, I18N.weeklyActionsLabel.th)}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    {Array.from({ length: allocatedActions }, (_, pip) => pip).map((pip) => (
                      <span
                        key={pip}
                        className={`w-1.5 h-2 border ${
                          pip < weeklyActionsLeft
                            ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_5px_rgba(52,211,153,0.65)]'
                            : 'bg-slate-800 border-slate-600'
                        }`}
                      />
                    ))}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-200 tabular-nums">
                    {weeklyActionsLeft}/{allocatedActions}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Core Status Bars & Primary CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center w-full sm:w-auto sm:min-w-[290px]">
              <div className="pixel-well px-2.5 py-1.5 space-y-1">
                <p className="text-[10px] text-emerald-200 font-bold">
                  {tr(language, I18N.energyLabel.en, I18N.energyLabel.th)}
                </p>
                <p className="text-xs font-bold text-emerald-300 tabular-nums">
                  <AnimatedNumber value={player.energy} />%
                </p>
                <PixelStatBar value={player.energy} color="emerald" heightClass="h-1.5" />
              </div>
              <div className="pixel-well px-2.5 py-1.5 space-y-1">
                <p className="text-[10px] text-cyan-200 font-bold">
                  {tr(language, I18N.moraleLabel.en, I18N.moraleLabel.th)}
                </p>
                <p className="text-xs font-bold text-cyan-300 tabular-nums">
                  <AnimatedNumber value={player.morale} />%
                </p>
                <PixelStatBar value={player.morale} color="cyan" heightClass="h-1.5" />
              </div>
              <div className="pixel-well px-2.5 py-1.5 space-y-1">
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
                <p className="text-[9px] text-emerald-200/85 tabular-nums mt-0.5">
                  +${player.contract.weeklyWage.toLocaleString()}/w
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
                  onClick={handleAdvanceThreeWeekBlock}
                  className="pixel-btn pixel-btn-sapphire px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-1.5"
                >
                  <PixelIcon id="fast_forward" size={16} />
                  <span>
                    {tr(
                      language,
                      `Advance ${advancePreview.weeksToAdvance} Wk${advancePreview.weeksToAdvance > 1 ? 's' : ''} (+${advancePreview.allocatedAp} AP)`,
                      enforceThaiBilateralSpacing(
                        `ข้ามเวลา ${advancePreview.weeksToAdvance} สัปดาห์ (+ ${advancePreview.allocatedAp} AP)`,
                      ),
                    )}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('click');
                  setShowLockerChat(true);
                }}
                className="pixel-btn pixel-btn-teal px-3 py-2.5 text-xs font-bold flex items-center gap-1.5 relative"
              >
                <PixelIcon id="chat" size={15} />
                <span>{tr(language, 'Club Chat', 'แชทกลุ่มทีม')}</span>
                {(player.lockerRoom?.unreadCount ?? 0) > 0 && (
                  <span className="bg-amber-400 text-slate-950 border border-slate-950 font-pixel text-[8px] px-1 py-0.5 leading-none tabular-nums">
                    {player.lockerRoom?.unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('camera');
                  setShowScrapbook(true);
                }}
                className="pixel-btn pixel-btn-violet px-3 py-2.5 text-xs font-bold flex items-center gap-1.5"
              >
                <PixelIcon id="camera" size={15} />
                <span>{tr(language, 'Scrapbook', 'สมุดภาพ')}</span>
                <span className="bg-slate-950/85 text-amber-300 border border-amber-400/50 px-1 py-0.5 text-[9px] font-pixel leading-none tabular-nums">
                  {player.scrapbook?.length ?? 0}
                </span>
              </button>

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

      {/* Comeback Watch Banner after Clearing an Injury */}
      {!player.injury && player.comebackPending && (
        <div className="pixel-panel-emerald p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-200">
            <PixelIcon id="medical" size={18} />
            <span>
              {tr(
                language,
                `Medical Clearance: Ready for comeback match after ${player.lastCompletedInjuryNameEn ?? 'injury'}!`,
                enforceThaiBilateralSpacing(
                  `ผ่านการประเมินแพทย์: พร้อมลงสนามนัดคัมแบ็กหลังหายจากอาการ ${player.lastCompletedInjuryNameTh ?? 'บาดเจ็บ'}!`,
                ),
              )}
            </span>
          </div>
          <span className="font-pixel text-[10px] bg-emerald-400 text-slate-950 px-2 py-0.5">
            {tr(language, 'COMEBACK WATCH', 'พร้อมคัมแบ็ก')}
          </span>
        </div>
      )}

      {/* Injury Alert Strip */}
      {player.injury && (
        <div className="pixel-panel bg-rose-950/70 border-rose-600 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-rose-200 font-bold flex-wrap">
              <PixelIcon id="bandage" size={18} />
              <span>
                {tr(
                  language,
                  `Injured: ${player.injury.nameEn} (${player.injury.weeksRemaining} weeks left)`,
                  enforceThaiBilateralSpacing(
                    `บาดเจ็บ: ${player.injury.nameTh} (พักอีก ${player.injury.weeksRemaining} สัปดาห์)`,
                  ),
                )}
              </span>
              {player.injury.relapseRisk !== undefined && (
                <span className="text-[10px] bg-slate-950/80 border border-rose-400/50 text-amber-200 px-1.5 py-0.5 tabular-nums">
                  {tr(language, 'Relapse Risk', 'เสี่ยงเจ็บซ้ำ')}: {player.injury.relapseRisk}%
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                setTab('training');
              }}
              className="pixel-btn pixel-btn-gold px-3 py-1.5 text-xs font-bold"
            >
              {tr(language, 'Open Rehab Hub', 'เปิดศูนย์ฟื้นฟูอาการเจ็บ')}
            </button>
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
        {TAB_CONFIG.map((item) => {
          const offerBadgeCount =
            item.id === 'transfers'
              ? world.transferOffers.length + (activeLoyaltyOffer ? 1 : 0)
              : 0;
          const showRehabPip = item.id === 'training' && Boolean(player.injury);
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                setTab(item.id);
              }}
              className={`pixel-btn relative py-2.5 px-2 text-xs font-bold flex items-center justify-center gap-1.5 min-w-0 ${
                isActive ? item.activeClass : 'pixel-btn-slate'
              }`}
            >
              <PixelIcon id={item.icon} size={15} className="shrink-0" />
              <span className="truncate">
                {tr(language, I18N[`tab_${item.id}`].en, I18N[`tab_${item.id}`].th)}
              </span>
              {offerBadgeCount > 0 && (
                <span className="bg-amber-400 text-slate-950 border border-slate-950 font-pixel text-[8px] px-1 py-0.5 leading-none shrink-0 tabular-nums">
                  {offerBadgeCount}
                </span>
              )}
              {showRehabPip && (
                <span
                  aria-label="Injury Alert"
                  className="w-2 h-2 bg-rose-400 border border-slate-950 shrink-0"
                />
              )}
            </button>
          );
        })}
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
                  <span className="text-xs text-sky-200 font-bold tabular-nums">
                    {tr(language, 'Week', 'สัปดาห์')} {nextFixture.week}
                  </span>
                )}
              </div>

              {nextFixture ? (() => {
                const homeSide = resolveFixtureClub(nextFixture.homeClubId, world);
                const awaySide = resolveFixtureClub(nextFixture.awayClubId, world);
                return (
                  <MatchVsBanner
                    homeClub={homeSide}
                    awayClub={awaySide}
                    language={language}
                    competitionTitle={tr(
                      language,
                      nextFixture.competitionNameEn,
                      nextFixture.competitionNameTh,
                    )}
                    weekLabel={tr(
                      language,
                      `Week ${nextFixture.week}`,
                      enforceThaiBilateralSpacing(`สัปดาห์ ${nextFixture.week}`),
                    )}
                    isDerby={nextFixture.isDerby}
                    isNationalTeam={nextFixture.isNationalTeam}
                    rightSlot={
                      matchDueNow ? (
                        <button
                          type="button"
                          onClick={() => {
                            pixelAudio.playSfx('whistle');
                            onPlayMatch(nextFixture);
                          }}
                          className="pixel-btn pixel-btn-emerald px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                        >
                          <PixelIcon id="play" size={14} />
                          <span>{tr(language, I18N.playMatch.en, I18N.playMatch.th)}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold bg-slate-900/90 border border-slate-600 text-sky-200 px-2 py-1 tabular-nums">
                          {tr(
                            language,
                            `In ${nextFixture.week - world.week} wk`,
                            `อีก ${nextFixture.week - world.week} สัปดาห์`,
                          )}
                        </span>
                      )
                    }
                  />
                );
              })() : (
                <div className="pixel-well p-3 text-xs text-slate-300">
                  {tr(
                    language,
                    'No remaining fixtures this season. Advance weeks to conclude the campaign.',
                    'ไม่มีโปรแกรมแข่งที่เหลือในฤดูกาลนี้ กดดำเนินสัปดาห์ต่อเพื่อปิดฤดูกาล',
                  )}
                </div>
              )}
            </section>

            {/* Tactical Role & Assignment */}
            <section className="pixel-panel p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="tactics" size={16} />
                  <span>{tr(language, 'Tactical Role & Assignment', 'บทบาทแท็กติกในทีม')}</span>
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold bg-cyan-950/90 text-cyan-200 px-2 py-0.5 border border-cyan-500/40">
                    {tr(language, I18N.squadHierarchyLabel.en, I18N.squadHierarchyLabel.th)}:{' '}
                    {getSquadRoleLabel(player.contract.squadRole, language)}
                  </span>
                  <span className="font-pixel text-[10px] bg-slate-800 text-emerald-300 px-2 py-0.5 border border-slate-600">
                    {player.primaryRole} · {getTacticalStyleLabel(club.tacticalStyle, language)}
                  </span>
                </div>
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

            {/* Dream Team Dressing Room, Staff & Live Squad Banter */}
            {isDreamTeamClub(club) && (() => {
              const dtQuote = pickDreamTeamBanter(
                world.week * 11 + world.season * 7 + dreamBanterSeed,
                'any',
                'home',
                world.week,
              );
              return (
                <section className="pixel-panel-gold p-4 space-y-3 bg-gradient-to-br from-blue-950/90 via-slate-900 to-amber-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 pb-2">
                    <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                      <PixelIcon id="crown" size={16} />
                      <span>
                        {tr(
                          language,
                          'Dream Team Dressing Room & Staff Board',
                          'บอร์ดห้องแต่งตัวและสตาฟฟ์ ดรีมทีม',
                        )}
                      </span>
                    </h2>
                    <span className="bg-amber-400 text-slate-950 px-2 py-0.5 text-[10px] font-bold">
                      {DREAM_TEAM_CLUB_ID === club.id ? 'DRM · THAI D1' : club.shortCode}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="pixel-well p-2.5 space-y-0.5">
                      <p className="text-[10px] font-bold text-sky-300">
                        {tr(language, 'HEAD COACH', 'กุนซือประจำทีม')}
                      </p>
                      <p className="font-bold text-white">
                        {tr(language, DREAM_TEAM_STAFF.managerName, DREAM_TEAM_STAFF.managerNameTh)}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        {tr(language, DREAM_TEAM_STAFF.managerTitleEn, DREAM_TEAM_STAFF.managerTitleTh)}
                      </p>
                    </div>
                    <div className="pixel-well p-2.5 space-y-0.5">
                      <p className="text-[10px] font-bold text-amber-300">
                        {tr(language, 'MAIN SPONSOR', 'สปอนเซอร์หลัก')}
                      </p>
                      <p className="font-bold text-white">
                        {tr(language, DREAM_TEAM_STAFF.sponsorName, DREAM_TEAM_STAFF.sponsorNameTh)}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        {tr(language, DREAM_TEAM_STAFF.sponsorTitleEn, DREAM_TEAM_STAFF.sponsorTitleTh)}
                      </p>
                    </div>
                    <div className="pixel-well p-2.5 space-y-0.5">
                      <p className="text-[10px] font-bold text-rose-300">
                        {tr(language, 'TOUCHLINE BALL BOY', 'เด็กเก็บบอลข้างสนาม')}
                      </p>
                      <p className="font-bold text-white">
                        {tr(language, DREAM_TEAM_STAFF.ballBoyName, DREAM_TEAM_STAFF.ballBoyNameTh)}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        {tr(language, DREAM_TEAM_STAFF.ballBoyNicknameEn, DREAM_TEAM_STAFF.ballBoyNicknameTh)}
                      </p>
                    </div>
                  </div>

                  <div className="pixel-panel-dark p-3 space-y-2 border-amber-400/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        <PixelIcon id="megaphone" size={14} />
                        <span className="font-bold text-amber-300">{dtQuote.speakerName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-sky-200">
                          {tr(language, dtQuote.roleLabelEn, dtQuote.roleLabelTh)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          setDreamBanterSeed((prev) => prev + 1);
                        }}
                        className="pixel-btn pixel-btn-gold text-slate-950 px-2.5 py-1 text-[11px] font-bold"
                      >
                        {tr(language, 'Next Squad Banter', 'สุ่มฟังเสียงในห้องแต่งตัว')}
                      </button>
                    </div>
                    <p className="text-xs text-slate-100 leading-relaxed">
                      &ldquo;{tr(language, dtQuote.textEn, dtQuote.textTh)}&rdquo;
                    </p>
                  </div>
                </section>
              );
            })()}

            {/* Innate Birth Talents (1 in 8 Billion) */}
            {resolveBirthTalents(player.birth?.talents).length > 0 && (
              <section className="pixel-panel-gold p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/40 pb-2">
                  <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <PixelIcon id="star" size={16} />
                    <span>
                      {tr(
                        language,
                        'Innate Birth Talents (1 in 8 Billion)',
                        'พรสวรรค์ติดตัวตอนเกิด (1 ใน 8 พันล้าน)',
                      )}
                    </span>
                  </h2>
                  <span className="font-pixel text-[10px] text-amber-200 bg-slate-950/75 px-2 py-0.5 border border-amber-400/40">
                    {resolveBirthTalents(player.birth?.talents).length} {tr(language, 'Gifts', 'พรสวรรค์')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {resolveBirthTalents(player.birth?.talents).map((tal) => {
                    const txt = getTalentText(tal, language);
                    const badgeCls =
                      tal.rarity === 'mythic'
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : tal.rarity === 'epic'
                          ? 'bg-fuchsia-900 text-fuchsia-100 border-fuchsia-400/60'
                          : tal.rarity === 'rare'
                            ? 'bg-sky-900 text-sky-100 border-sky-400/60'
                            : 'bg-slate-800 text-slate-200 border-slate-600';
                    return (
                      <div
                        key={tal.id}
                        className={`p-2.5 space-y-1 ${
                          tal.rarity === 'mythic' ? 'pixel-mythic-frame' : 'pixel-well'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-white min-w-0">
                            <PixelIcon id={tal.icon} size={15} className="shrink-0" />
                            <span className="truncate">{txt.name}</span>
                          </span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 border shrink-0 ${badgeCls}`}>
                            {txt.rarityLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-300 font-bold leading-snug">
                          {txt.summary}
                        </p>
                        <p className="text-[11px] text-slate-300 leading-snug">
                          {txt.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Active Signature Moves Loadout Summary */}
            {(() => {
              const { unlocked, equipped } = resolvePlayerSignatureMoves(player);
              return (
                <section className="pixel-panel p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2">
                    <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                      <PixelIcon id="flame" size={16} />
                      <span>{tr(language, I18N.signatureMovesTitle.en, I18N.signatureMovesTitle.th)}</span>
                    </h2>
                    <div className="flex items-center gap-2">
                      <span className="font-pixel text-[10px] text-cyan-200 bg-slate-950/80 px-2 py-0.5 border border-cyan-500/40 tabular-nums">
                        {tr(
                          language,
                          `${equipped.length}/3 Equipped · ${unlocked.length}/50 Unlocked`,
                          enforceThaiBilateralSpacing(
                            `ติดตั้ง ${equipped.length}/3 · ปลดล็อก ${unlocked.length}/50`,
                          ),
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          setTab('training');
                        }}
                        className="pixel-btn pixel-btn-gold px-2.5 py-1 text-[10px] font-bold"
                      >
                        {tr(language, 'Manage Moves', 'จัดการท่าไม้ตาย')}
                      </button>
                    </div>
                  </div>
                  {equipped.length === 0 ? (
                    <p className="text-xs text-slate-300">
                      {tr(
                        language,
                        'No Signature Moves equipped yet. Equip up to 3 in the Training tab!',
                        enforceThaiBilateralSpacing(
                          'ยังไม่ได้ติดตั้งท่าไม้ตาย สามารถติดตั้งได้สูงสุด 3 ท่าในแท็บฝึกซ้อม',
                        ),
                      )}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {equipped.map((move) => {
                        const catMeta = SIGNATURE_CATEGORY_LABELS[move.category];
                        const rarMeta = SIGNATURE_RARITY_STYLES[move.rarity];
                        return (
                          <div
                            key={move.id}
                            className={`${rarMeta.panelClass} ${rarMeta.glowClass} p-2.5 space-y-1.5`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="flex items-center gap-1.5 text-xs font-bold text-white min-w-0">
                                <PixelIcon id={catMeta.icon} size={15} className="shrink-0" />
                                <span className="truncate">{tr(language, move.nameEn, move.nameTh)}</span>
                              </span>
                              <span className={`text-[9px] font-bold px-1 py-0.5 border shrink-0 ${rarMeta.badgeClass}`}>
                                {move.rarity}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-200 leading-snug line-clamp-2">
                              {tr(language, move.descriptionEn, move.descriptionTh)}
                            </p>
                            <div className="flex items-center justify-between text-[10px] text-amber-200 font-bold tabular-nums">
                              <span>
                                {tr(language, 'Stamina', 'พลังกาย')} {move.staminaCost}
                              </span>
                              <span>
                                CD {move.cooldownMinutes} {tr(language, 'min', 'นาที')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}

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
                  <div key={m.label} className="pixel-well p-2.5 space-y-1.5">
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

            {/* 4-Year International & World Championship Cycle */}
            {world.internationalCycle && (
              <section className="pixel-panel p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                  <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <PixelIcon id="flag" size={16} />
                    <span>
                      {tr(
                        language,
                        '4-Year World Championship Cycle',
                        enforceThaiBilateralSpacing('วัฏจักรทีมชาติและฟุตบอลโลก 4 ปี'),
                      )}
                    </span>
                  </h2>
                  <span className="text-[11px] font-bold bg-sky-950 text-sky-200 border border-sky-500/40 px-2 py-0.5 tabular-nums">
                    {tr(
                      language,
                      `Year ${world.internationalCycle.yearInCycle}/4 · Next WC S${world.internationalCycle.nextWorldCupSeason}`,
                      enforceThaiBilateralSpacing(
                        `ปีที่ ${world.internationalCycle.yearInCycle}/4 · ฟุตบอลโลก S${world.internationalCycle.nextWorldCupSeason}`,
                      ),
                    )}
                  </span>
                </div>
                <div className="pixel-panel-dark p-3 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      {tr(
                        language,
                        world.internationalCycle.stageLabelEn,
                        world.internationalCycle.stageLabelTh,
                      )}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 border ${
                        world.internationalCycle.callUpStatus === 'captain' ||
                        world.internationalCycle.callUpStatus === 'key_starter'
                          ? 'bg-emerald-950 text-emerald-200 border-emerald-400'
                          : world.internationalCycle.callUpStatus === 'squad_member'
                            ? 'bg-amber-950 text-amber-200 border-amber-400'
                            : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}
                    >
                      {world.internationalCycle.callUpStatus.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-snug">
                    {tr(
                      language,
                      world.internationalCycle.callUpReasonEn,
                      world.internationalCycle.callUpReasonTh,
                    )}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-cyan-200 tabular-nums">
                    <span>
                      {tr(language, 'Caps', 'ลงเล่นทีมชาติ')}: {player.nationalCaps}
                    </span>
                    <span>
                      {tr(language, 'Goals', 'ประตูทีมชาติ')}: {player.nationalGoals}
                    </span>
                    <span>
                      {tr(language, 'World Cups', 'ฟุตบอลโลก')}: {player.worldCupsPlayed ?? 0} ({player.worldCupsWon ?? 0}{' '}
                      {tr(language, 'Won', 'แชมป์')})
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Lifelong AI Prodigy Rivals */}
            {world.prodigyRivals && world.prodigyRivals.length > 0 && (
              <section className="pixel-panel p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                  <h2 className="text-sm font-bold text-rose-300 flex items-center gap-2">
                    <PixelIcon id="lightning" size={16} />
                    <span>
                      {tr(
                        language,
                        'Lifelong Generation Rivals',
                        enforceThaiBilateralSpacing('คู่แข่งอัจฉริยะร่วมรุ่นตลอดกาล'),
                      )}
                    </span>
                  </h2>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {tr(language, 'You', 'คุณ')}: OVR {player.ovr} · {player.careerGoals}G
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {world.prodigyRivals.map((rv) => {
                    const rvClub = resolveFixtureClub(rv.currentClubId, world);
                    const rvNation = world.nations.find((n) => n.id === rv.nationId);
                    return (
                      <div key={rv.id} className="pixel-panel-dark p-3 space-y-2 text-xs">
                        <div className="flex items-center gap-2.5">
                          <PixelPortrait
                            appearance={rv.appearance}
                            kitPrimary={rvClub.primaryColor}
                            kitSecondary={rvClub.secondaryColor}
                            kitAccent={rvClub.accentColor}
                            kitPattern={rvClub.kitPattern}
                            size={44}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <p className="font-bold text-white truncate">{rv.name}</p>
                              <span className="font-pixel text-[10px] text-amber-300 shrink-0 tabular-nums">
                                OVR {rv.ovr}
                              </span>
                            </div>
                            <p className="text-[11px] text-sky-300 truncate">
                              {rv.primaryRole} · {rvNation ? tr(language, rvNation.nameEn, rvNation.nameTh) : ''} ·{' '}
                              {getClubDisplayName(rvClub, language)}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {tr(language, rv.personalityEn, rv.personalityTh)}
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-center text-[10px] bg-slate-950/80 p-1.5 border border-slate-800 tabular-nums">
                          <div>
                            <div className="text-slate-400">{tr(language, 'Age', 'อายุ')}</div>
                            <div className="font-bold text-white">{rv.age}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">{tr(language, 'Goals', 'ประตู')}</div>
                            <div className="font-bold text-emerald-300">{rv.careerGoals}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">{tr(language, 'Ast', 'จ่าย')}</div>
                            <div className="font-bold text-sky-300">{rv.careerAssists}</div>
                          </div>
                          <div>
                            <div className="text-slate-400">{tr(language, 'Troph', 'แชมป์')}</div>
                            <div className="font-bold text-amber-300">
                              {rv.trophiesCount}
                              {rv.goldenBallWins > 0 ? ` (${rv.goldenBallWins} GB)` : ''}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* World News Feed */}
            <section className="pixel-panel p-4 space-y-2">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="megaphone" size={16} />
                <span>{tr(language, 'Football World Headlines', 'ข่าวสารวงการฟุตบอล')}</span>
              </h2>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {world.newsFeed.map((n) => (
                  <div key={n.id} className="pixel-well p-2.5 text-xs text-slate-200">
                    <span className="text-amber-400 font-bold mr-2 tabular-nums">
                      S{n.season} W{n.week}
                    </span>
                    {tr(language, n.textEn, n.textTh)}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right: Squad Position Rivalry & Dressing Room Teammates */}
          <aside className="lg:col-span-5 space-y-4">
            <section className="pixel-panel p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="target" size={16} />
                  <span>
                    {tr(language, I18N.squadRivalryTitle.en, I18N.squadRivalryTitle.th)}
                  </span>
                </h2>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 border ${
                    squadRivalry.playerStartingStatus === 'captain'
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : squadRivalry.playerStartingStatus === 'starting_xi'
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-500/50'
                        : squadRivalry.playerStartingStatus === 'impact_sub'
                          ? 'bg-amber-950 text-amber-300 border-amber-500/50'
                          : 'bg-rose-950 text-rose-300 border-rose-500/50'
                  }`}
                >
                  {tr(
                    language,
                    RIVALRY_STATUS_LABELS[squadRivalry.playerStartingStatus].en,
                    RIVALRY_STATUS_LABELS[squadRivalry.playerStartingStatus].th,
                  )}
                </span>
              </div>

              <div className="pixel-well p-3 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-emerald-950/55 border border-emerald-500/45 p-2 space-y-0.5">
                    <p className="text-[10px] font-bold text-emerald-300 uppercase">
                      {tr(language, 'YOU', 'คุณ')} ({player.primaryRole})
                    </p>
                    <p className="font-bold text-white truncate">{player.name}</p>
                    <p className="font-pixel text-[11px] text-amber-300 tabular-nums">
                      OVR {player.ovr}
                    </p>
                  </div>
                  <div className="bg-rose-950/45 border border-rose-500/45 p-2 space-y-0.5 text-right">
                    <p className="text-[10px] font-bold text-rose-300 uppercase">
                      {tr(language, 'RIVAL', 'คู่แข่ง')} ({squadRivalry.rivalRole})
                    </p>
                    <p className="font-bold text-white truncate">{squadRivalry.rivalName}</p>
                    <p className="font-pixel text-[11px] text-sky-300 tabular-nums">
                      OVR {squadRivalry.rivalOvr} · {squadRivalry.rivalForm.toFixed(1)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-700/70 pt-2">
                  <span className="text-slate-300">
                    {tr(language, 'Selection Margin', 'ระยะห่างคะแนนคัดตัวจริง')}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      squadRivalry.competitionGap >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {squadRivalry.competitionGap >= 0
                      ? `+${squadRivalry.competitionGap}`
                      : squadRivalry.competitionGap}{' '}
                    {tr(language, 'pts', 'คะแนน')}
                  </span>
                </div>
                <p className="text-[11px] text-sky-100/90 leading-relaxed">
                  {tr(language, squadRivalry.summaryEn, squadRivalry.summaryTh)}
                </p>
              </div>
            </section>

            <section className="pixel-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="user" size={16} />
                  <span>{tr(language, 'Dressing Room Squad', 'เพื่อนร่วมทีมและคู่แข่ง')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setShowLockerChat(true);
                  }}
                  className="pixel-btn pixel-btn-sapphire px-2.5 py-1 text-[11px] font-bold flex items-center gap-1"
                >
                  <PixelIcon id="chat" size={13} />
                  <span>{tr(language, 'Group Chat', 'แชทห้องแต่งตัว')}</span>
                  {(player.lockerRoom?.unreadCount ?? 0) > 0 && (
                    <span className="bg-amber-400 text-slate-950 px-1 text-[9px] font-pixel leading-none py-0.5 tabular-nums">
                      {player.lockerRoom?.unreadCount}
                    </span>
                  )}
                </button>
              </div>
              <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
                {world.teammates.map((tm) => {
                  const dtSpec = isDreamTeamClub(club)
                    ? DREAM_TEAM_SQUAD_SPECS.find(
                        (s) => s.id === tm.id || s.name.toLowerCase() === tm.name.toLowerCase(),
                      )
                    : undefined;
                  const lockerContact = player.lockerRoom?.contacts.find((c) => c.id === tm.id);
                  const activeRoleTag = lockerContact?.roleTag ?? tm.roleTag;
                  return (
                    <div
                      key={tm.id}
                      className="pixel-panel-dark p-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PixelPortrait
                          appearance={tm.appearance}
                          kitPrimary={club.primaryColor}
                          kitSecondary={club.secondaryColor}
                          kitAccent={club.accentColor}
                          kitPattern={club.kitPattern}
                          size={40}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold text-white truncate">{tm.name}</p>
                            {activeRoleTag && activeRoleTag !== 'teammate' ? (
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 border ${
                                  activeRoleTag === 'best_friend'
                                    ? 'bg-emerald-900/90 text-emerald-200 border-emerald-400/60'
                                    : activeRoleTag === 'position_rival' || activeRoleTag === 'tension'
                                      ? 'bg-rose-900/90 text-rose-200 border-rose-400/60'
                                      : activeRoleTag === 'captain'
                                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                                        : 'bg-indigo-900/90 text-indigo-200 border-indigo-400/60'
                                }`}
                              >
                                {getRoleTagLabel(activeRoleTag, language)}
                              </span>
                            ) : tm.isRival ? (
                              <span className="text-[10px] text-rose-400 font-bold">
                                ({tr(language, 'Rival', 'คู่แข่งตำแหน่ง')})
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {tm.role} · OVR {tm.ovr} · {tr(language, 'Age', 'อายุ')} {tm.age}
                          </p>
                          {dtSpec && (
                            <p className="text-[10px] text-amber-300/90 truncate">
                              {tr(language, dtSpec.personalityTagEn, dtSpec.personalityTagTh)}
                            </p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          (lockerContact?.relationship ?? tm.relationship) < 0
                            ? 'text-rose-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {tr(language, 'Bond', 'สนิท')} {lockerContact?.relationship ?? tm.relationship}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* TAB 2: TRAINING & HEALTH */}
      {tab === 'training' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-5 pixel-panel p-4 space-y-3 animate-stagger-in" style={{ '--stagger': 0 } as CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="dumbbell" size={16} />
                <span>
                  {tr(
                    language,
                    'Weekly Training Drills (-14 Energy)',
                    'ตารางซ้อมประจำสัปดาห์ (- 14 พลังงาน)',
                  )}
                </span>
              </h2>
              <div className="flex items-center gap-1.5 bg-slate-950/90 border border-slate-700 px-2 py-1">
                <span className="text-[11px] font-bold text-sky-200">
                  {tr(language, I18N.weeklyActionsLabel.en, I18N.weeklyActionsLabel.th)}
                </span>
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: allocatedActions }, (_, pip) => pip).map((pip) => (
                    <span
                      key={pip}
                      className={`w-1.5 h-2.5 border ${
                        pip < weeklyActionsLeft
                          ? 'bg-emerald-400 border-emerald-200'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
                  {weeklyActionsLeft}/{allocatedActions}
                </span>
              </div>
            </div>

            {player.energy < 30 && (
              <div className="pixel-panel-dark border-rose-500/70 bg-rose-950/75 px-3 py-2 text-xs text-rose-200 font-bold flex items-center gap-2">
                <PixelIcon id="bandage" size={16} />
                <span>
                  {tr(language, I18N.overtrainingWarning.en, I18N.overtrainingWarning.th)}
                </span>
              </div>
            )}

            {weeklyActionsLeft <= 0 && (
              <div className="pixel-panel-dark border-amber-500/60 bg-amber-950/50 px-3 py-2 text-xs text-amber-200 font-bold">
                {tr(language, I18N.weeklyActionsExhausted.en, I18N.weeklyActionsExhausted.th)}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TRAINING_OPTIONS.map((opt) => {
                const disabled = weeklyActionsLeft <= 0 || Boolean(player.injury) || player.energy < 14;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={(e) => handleTrain(opt.id, e)}
                    className={`pixel-btn ${opt.btnClass} text-left p-3 flex items-center justify-between gap-2 ${
                      disabled ? 'opacity-55' : ''
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <PixelIcon id={opt.icon} size={18} />
                      <span className="text-xs font-bold truncate">
                        {tr(language, opt.en, opt.th)}
                      </span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-200/90 shrink-0">-1 AP</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Medical & Rehabilitation Hub when Injured */}
            {player.injury && (
              <div className="pixel-panel border-rose-500/80 bg-rose-950/45 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-500/40 pb-1.5">
                  <h3 className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                    <PixelIcon id="medical" size={15} />
                    <span>
                      {tr(language, 'Medical & Rehabilitation Hub', 'ศูนย์การแพทย์และฟื้นฟูอาการบาดเจ็บ')}
                    </span>
                  </h3>
                  <span className="text-[10px] font-bold bg-slate-950/80 text-amber-300 px-2 py-0.5 tabular-nums">
                    {tr(language, `${player.injury.weeksRemaining} wk left`, `พัก ${player.injury.weeksRemaining} สัปดาห์`)}
                  </span>
                </div>

                <div className="pixel-panel-dark p-2.5 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                    <span className="text-white">
                      {tr(language, player.injury.nameEn, player.injury.nameTh)}
                    </span>
                    <span className="text-[10px] uppercase bg-rose-900 text-rose-100 px-1.5 py-0.5">
                      {player.injury.bodyPart ?? 'muscle'} · {player.injury.severity}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                    <span>{tr(language, 'Relapse Risk', 'ความเสี่ยงบาดเจ็บซ้ำ')}</span>
                    <span className="font-bold text-amber-300">
                      {player.injury.relapseRisk ?? 24}%
                    </span>
                  </div>
                  <PixelStatBar
                    value={player.injury.relapseRisk ?? 24}
                    color={(player.injury.relapseRisk ?? 24) >= 45 ? 'rose' : 'amber'}
                    heightClass="h-1.5"
                  />
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  <div className="flex items-center justify-between text-[11px] text-amber-200 font-bold tabular-nums px-0.5">
                    <span>
                      {tr(language, 'Rehab Quota (3-Week Block)', 'โควตาฟื้นฟูรอบ 3 สัปดาห์')}
                    </span>
                    <span>{rehabSessionsLeft}/3</span>
                  </div>
                  <button
                    type="button"
                    disabled={rehabQuotaDone || weeklyActionsLeft < 1}
                    onClick={(e) => handleRehabRegimen('conservative', e)}
                    className={`pixel-btn pixel-btn-emerald text-left p-2 text-xs space-y-0.5 ${
                      rehabQuotaDone || weeklyActionsLeft < 1 ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>{tr(language, 'Conservative Physiotherapy (Free)', 'กายภาพบำบัดแบบปลอดภัย (ฟรี)')}</span>
                      <span className="text-[10px]">-1 AP</span>
                    </div>
                    <p className="text-[10px] text-emerald-100/90">
                      {tr(
                        language,
                        'Steady healing, drops relapse risk -14% and reduces long-term wear.',
                        'ฟื้นตัวมั่นคง ลดความเสี่ยงเจ็บซ้ำ - 14% และลดความสึกหรอระยะยาว',
                      )}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={
                      rehabQuotaDone ||
                      weeklyActionsLeft < 1 ||
                      player.money < intensiveRehabCost
                    }
                    onClick={(e) => handleRehabRegimen('intensive', e)}
                    className={`pixel-btn pixel-btn-sapphire text-left p-2 text-xs space-y-0.5 ${
                      rehabQuotaDone ||
                      weeklyActionsLeft < 1 ||
                      player.money < intensiveRehabCost
                        ? 'opacity-55'
                        : ''
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold tabular-nums">
                      <span>
                        {tr(
                          language,
                          `Intensive Specialist Rehab ($${intensiveRehabCost.toLocaleString()})`,
                          enforceThaiBilateralSpacing(
                            `คอร์สฟื้นฟูเฉพาะทางเข้มข้น ($${intensiveRehabCost.toLocaleString()})`,
                          ),
                        )}
                      </span>
                      <span className="text-[10px]">-1 AP</span>
                    </div>
                    <p className="text-[10px] text-sky-100/90">
                      {tr(
                        language,
                        'Trims 2-3 weeks from recovery timeline and lowers relapse risk.',
                        'เร่งหายไวขึ้น 2-3 สัปดาห์ พร้อมลดความเสี่ยงเจ็บซ้ำ',
                      )}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleRehabRegimen('rush_return', e)}
                    className="pixel-btn pixel-btn-crimson text-left p-2 text-xs space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span>
                        {tr(language, 'Rush Return Protocol (+28% Relapse Risk)', 'เร่งคืนสนามฉุกเฉิน (+ 28% เสี่ยงเจ็บซ้ำ)')}
                      </span>
                      <span className="text-[10px]">+10 Wear</span>
                    </div>
                    <p className="text-[10px] text-rose-100/90">
                      {tr(
                        language,
                        'Forces early clearance (<=3 wks) or cuts 3 wks with high chronic wear.',
                        'ฝืนลงสนามทันทีหากเหลือ <= 3 สัปดาห์ แต่เพิ่มภาระเรื้อรังสูง',
                      )}
                    </p>
                  </button>
                </div>

                <div className="pt-1 border-t border-rose-500/35 space-y-1.5">
                  <p className="text-[11px] font-bold text-amber-200 tabular-nums">
                    {tr(
                      language,
                      `Sidelined Productivity (${sidelinedStudyLeft}/3 left)`,
                      enforceThaiBilateralSpacing(
                        `พัฒนาตนเองช่วงพักรักษาตัว (เหลือ ${sidelinedStudyLeft}/3 ครั้ง)`,
                      ),
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={sidelinedStudyQuotaDone || weeklyActionsLeft < 1}
                      onClick={(e) => handleSidelinedStudy('film_room', e)}
                      className={`pixel-btn pixel-btn-teal text-left p-2 text-[11px] font-bold ${
                        sidelinedStudyQuotaDone || weeklyActionsLeft < 1 ? 'opacity-55' : ''
                      }`}
                    >
                      {tr(language, 'Film Room Study (+Vision XP)', 'วิเคราะห์เทปเกม (+XP วิสัยทัศน์)')}
                    </button>
                    <button
                      type="button"
                      disabled={sidelinedStudyQuotaDone || weeklyActionsLeft < 1}
                      onClick={(e) => handleSidelinedStudy('dressing_room', e)}
                      className={`pixel-btn pixel-btn-gold text-left p-2 text-[11px] font-bold ${
                        sidelinedStudyQuotaDone || weeklyActionsLeft < 1 ? 'opacity-55' : ''
                      }`}
                    >
                      {tr(language, 'Dressing Room Support (+Trust)', 'หนุนเพื่อนในห้องแต่งตัว (+ความไว้ใจ)')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Dedicated Block Recovery (0 AP Free Rests) & Paid Physiotherapy Limits */}
            <div className="pt-2 border-t-2 border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-emerald-300">
                  {tr(
                    language,
                    'Recovery & Medical Rehab (Period Quota)',
                    'การพักผ่อนและฟื้นฟูร่างกาย (โควตาประจำรอบ)',
                  )}
                </h3>
                <span className="text-[11px] text-slate-400">
                  {tr(language, 'Rest: 0 AP · Physio: 1 AP', enforceThaiBilateralSpacing('พักฟรี 0 AP · คลินิก 1 AP'))}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={freeRestLimitReached}
                  onClick={(e) => handleTrain('recovery', e)}
                  className={`pixel-btn pixel-btn-emerald text-left p-2.5 space-y-1 ${
                    freeRestLimitReached ? 'opacity-55' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <PixelIcon id="medical" size={15} />
                      <span>{tr(language, 'Rest & Recovery', 'พักผ่อนฟื้นฟูกล้ามเนื้อ')}</span>
                    </span>
                    <span className="text-[10px] font-bold bg-slate-950/60 px-1.5 py-0.5 tabular-nums">
                      {freeRestsLeft}/{allocatedFreeRests}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-100/90 tabular-nums">
                    {freeRestLimitReached
                      ? tr(
                          language,
                          `Block quota used (${allocatedFreeRests}/${allocatedFreeRests})`,
                          enforceThaiBilateralSpacing(`ใช้สิทธิ์ฟรีครบ ${allocatedFreeRests}/${allocatedFreeRests} แล้ว`),
                        )
                      : tr(
                          language,
                          `+20 Energy · 0 AP (${freeRestsLeft}/${allocatedFreeRests})`,
                          enforceThaiBilateralSpacing(
                            `+ 20 พลังงาน · ฟรี 0 AP (เหลือ ${freeRestsLeft}/${allocatedFreeRests} ครั้ง)`,
                          ),
                        )}
                  </p>
                </button>

                <button
                  type="button"
                  disabled={weeklyActionsLeft <= 0 || paidPhysioLimitReached || player.money < physioCost}
                  onClick={(e) => handleTrain('physio_clinic', e)}
                  className={`pixel-btn pixel-btn-sapphire text-left p-2.5 space-y-1 ${
                    weeklyActionsLeft <= 0 || paidPhysioLimitReached || player.money < physioCost
                      ? 'opacity-55'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <PixelIcon id="bandage" size={15} />
                      <span>{tr(language, 'Physio Clinic', 'คลินิกกายภาพบำบัด')}</span>
                    </span>
                    <span className="text-[10px] font-bold bg-slate-950/60 px-1.5 py-0.5 tabular-nums">
                      {paidPhysiosLeft}/{MAX_BLOCK_PAID_PHYSIOS}
                    </span>
                  </div>
                  <p className="text-[11px] text-sky-100/90 tabular-nums">
                    {paidPhysioLimitReached
                      ? tr(language, 'Clinic quota used (3/3)', 'ใช้สิทธิ์คลินิกครบ 3/3 แล้ว')
                      : tr(
                          language,
                          `+10 Energy · Faster Heal · $${physioCost.toLocaleString()}`,
                          `+ 10 พลังงาน · หายเจ็บไว · $${physioCost.toLocaleString()}`,
                        )}
                  </p>
                </button>
              </div>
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
            <div className="pt-2 border-t-2 border-slate-700 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <PixelIcon id="flame" size={14} />
                  <span>
                    {tr(
                      language,
                      `Signature Moves Arsenal (${(player.equippedSignatureMoves ?? []).length}/1 Equipped · Locked 1 per Character)`,
                      enforceThaiBilateralSpacing(
                        `ท่าไม้ตาย Signature Move (${(player.equippedSignatureMoves ?? []).length}/1 ติดตั้ง · ล็อก 1 ท่าต่อตัวละคร)`,
                      ),
                    )}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setShowFullSigCatalog((prev) => !prev);
                  }}
                  className="pixel-btn pixel-btn-slate px-2 py-0.5 text-[10px] font-bold"
                >
                  {showFullSigCatalog
                    ? tr(language, 'Show My Signature Move', 'แสดงเฉพาะท่าประจำตัว')
                    : tr(language, 'Browse All 50', 'ดูทั้งหมด 50 ท่า')}
                </button>
              </div>

              <div className="flex flex-wrap gap-1">
                {(['ALL', 'SHOOTING', 'DRIBBLING', 'PASSING', 'DEFENDING', 'GOALTENDING'] as const).map((catKey) => {
                  const active = sigCategoryFilter === catKey;
                  const label =
                    catKey === 'ALL'
                      ? tr(language, 'All Roles', 'ทุกสาย')
                      : tr(language, SIGNATURE_CATEGORY_LABELS[catKey].en, SIGNATURE_CATEGORY_LABELS[catKey].th);
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        setSigCategoryFilter(catKey);
                      }}
                      className={`px-2 py-0.5 text-[10px] font-bold border ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(() => {
                  const unlockedSet = new Set(player.unlockedSignatureMoves ?? []);
                  const equippedSet = new Set(player.equippedSignatureMoves ?? []);
                  const visibleMoves = SIGNATURE_MOVES_CATALOG.filter((m) => {
                    if (!showFullSigCatalog && !unlockedSet.has(m.id)) return false;
                    if (sigCategoryFilter !== 'ALL' && m.category !== sigCategoryFilter) return false;
                    return true;
                  }).sort((a, b) => {
                    const aEq = equippedSet.has(a.id) ? 2 : unlockedSet.has(a.id) ? 1 : 0;
                    const bEq = equippedSet.has(b.id) ? 2 : unlockedSet.has(b.id) ? 1 : 0;
                    return bEq - aEq;
                  });

                  if (visibleMoves.length === 0) {
                    return (
                      <p className="text-[11px] text-slate-400 py-2">
                        {tr(
                          language,
                          'Your character is locked to 1 innate Signature Move from creation and does not belong to this filter.',
                          enforceThaiBilateralSpacing(
                            'ตัวละครนี้ล็อกท่าไม้ตายติดตัวเพียง 1 ท่าตั้งแต่สร้างตัวละคร จึงไม่มีท่าในหมวดนี้',
                          ),
                        )}
                      </p>
                    );
                  }

                  return visibleMoves.map((move) => {
                    const isUnlocked = unlockedSet.has(move.id);
                    const isEquipped = equippedSet.has(move.id);
                    const catMeta = SIGNATURE_CATEGORY_LABELS[move.category];
                    const rarMeta = SIGNATURE_RARITY_STYLES[move.rarity];
                    const deckFull = equippedSet.size >= 1 && !isEquipped;
                    return (
                      <div
                        key={move.id}
                        className={`p-2.5 flex items-start justify-between gap-2 ${
                          isUnlocked ? `${rarMeta.panelClass}` : 'pixel-panel-dark opacity-55'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <PixelIcon id={isUnlocked ? catMeta.icon : 'lock'} size={18} className="shrink-0 mt-0.5" />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 border ${rarMeta.badgeClass}`}>
                                {move.rarity}
                              </span>
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 border ${catMeta.badgeClass}`}>
                                {tr(language, catMeta.en, catMeta.th)}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-white truncate">
                              {tr(language, move.nameEn, move.nameTh)}
                            </p>
                            <p className="text-[11px] text-slate-300 leading-snug">
                              {tr(language, move.descriptionEn, move.descriptionTh)}
                            </p>
                            <p className="text-[10px] text-amber-200 font-bold tabular-nums">
                              {tr(language, 'Stamina', 'พลังกาย')} {move.staminaCost} · CD {move.cooldownMinutes}{' '}
                              {tr(language, 'min', 'นาที')}
                            </p>
                          </div>
                        </div>
                        {isUnlocked ? (
                          <button
                            type="button"
                            disabled={deckFull}
                            onClick={() => handleToggleSignatureMove(move.id)}
                            className={`pixel-btn px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                              isEquipped
                                ? 'pixel-btn-emerald'
                                : deckFull
                                  ? 'pixel-btn-slate opacity-50 cursor-not-allowed'
                                  : 'pixel-btn-gold'
                            }`}
                          >
                            {isEquipped
                              ? tr(language, 'Equipped', 'ใช้งานอยู่')
                              : tr(language, 'Equip', 'ติดตั้ง')}
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 shrink-0 px-1.5 py-1">
                            {tr(language, 'Locked', 'ล็อก')}
                          </span>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 pixel-panel p-4 space-y-3 animate-stagger-in" style={{ '--stagger': 1 } as CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="chart" size={16} />
                <span>{tr(language, '22 Granular Player Attributes', 'ค่าพลังละเอียด 22 ด้าน')}</span>
              </h2>
              <span className="text-[11px] font-bold bg-slate-950/85 border border-cyan-500/40 text-cyan-200 px-2 py-1 tabular-nums">
                {tr(language, 'Effective Ceiling', 'เพดานพัฒนาการประเมิน')}: {effectiveCeiling}
                {(player.potentialCeilingBonus ?? 0) > 0
                  ? ` (+${player.potentialCeilingBonus})`
                  : ''}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(Object.keys(player.attributes) as (keyof Attributes)[]).map((statKey, sIdx) => {
                const val = player.attributes[statKey];
                const statXp = player.attributeXp?.[statKey] ?? 0;
                const xpThreshold = getAttributeXpThreshold(val);
                const xpPct = val >= 99 ? 100 : Math.min(100, Math.round((statXp / xpThreshold) * 100));
                const barColor: 'mythic' | 'emerald' | 'amber' | 'sky' | 'bronze' =
                  val >= 92
                    ? 'mythic'
                    : val >= 85
                      ? 'emerald'
                      : val >= 75
                        ? 'amber'
                        : val >= 60
                          ? 'sky'
                          : 'bronze';
                const tierBadge =
                  val >= 92
                    ? { label: 'MYTHIC', cls: 'bg-amber-400 text-slate-950 border-amber-200' }
                    : val >= 85
                      ? { label: 'ELITE', cls: 'bg-emerald-950 text-emerald-300 border-emerald-500/60' }
                      : val >= 75
                        ? { label: 'PRO', cls: 'bg-amber-950 text-amber-300 border-amber-500/60' }
                        : val >= 60
                          ? { label: 'CORE', cls: 'bg-sky-950 text-sky-300 border-sky-500/60' }
                          : { label: 'DEV', cls: 'bg-slate-900 text-orange-300 border-orange-500/50' };
                const valColorCls =
                  val >= 92
                    ? 'text-amber-300'
                    : val >= 85
                      ? 'text-emerald-300'
                      : val >= 75
                        ? 'text-amber-200'
                        : val >= 60
                          ? 'text-sky-300'
                          : 'text-orange-300';
                return (
                  <div
                    key={statKey}
                    style={{ '--stagger': Math.min(8, Math.floor(sIdx / 3)) } as CSSProperties}
                    className={`animate-stagger-in p-2.5 space-y-1.5 ${
                      val >= 92 ? 'pixel-mythic-frame' : 'pixel-well'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs text-slate-200 font-bold truncate">
                        {getAttributeLabel(statKey, language)}
                      </span>
                      <span className={`text-[8px] font-pixel px-1 py-0.5 border shrink-0 ${tierBadge.cls}`}>
                        {tierBadge.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1">
                        <PixelStatBar value={val} color={barColor} heightClass="h-1.5" />
                      </div>
                      <span className={`font-pixel text-xs tabular-nums shrink-0 ${valColorCls}`}>
                        <AnimatedNumber value={val} />
                      </span>
                    </div>
                    <div className="space-y-0.5 pt-0.5">
                      <div className="flex items-center justify-between text-[10px] text-cyan-200/80 tabular-nums">
                        <span>{tr(language, 'Next Lv XP', 'XP ถัดไป')}</span>
                        <span>{val >= 99 ? 'MAX' : `${statXp}/${xpThreshold}`}</span>
                      </div>
                      <PixelStatBar value={xpPct} color="cyan" heightClass="h-1" />
                    </div>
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
          <div className="pixel-panel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <PixelIcon id="flag" size={18} />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-white">
                    {tr(
                      language,
                      `${nation.nameEn} National Team`,
                      `ทีมชาติ ${nation.nameTh}`,
                    )}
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

              {activeLeague && (
                <select
                  value={activeLeague.id}
                  onChange={(e) => setSelectedLeagueId(e.target.value)}
                  className="bg-slate-950 border-2 border-slate-600 px-3 py-2 text-xs text-white max-w-full"
                >
                  {filteredLeagues.map((lg) => (
                    <option key={lg.id} value={lg.id}>
                      {tr(language, lg.nameEn, lg.nameTh)} ({tr(language, `Tier ${lg.tier}`, `ระดับ ${lg.tier}`)})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-700/80">
              {(
                [
                  'all',
                  'europe',
                  'south_america',
                  'asia',
                  'north_america',
                  'africa',
                  'oceania',
                ] as const
              ).map((cont) => {
                const labelKey =
                  cont === 'all' ? 'allContinents' : (`continent_${cont}` as const);
                return (
                  <button
                    key={cont}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setContinentFilter(cont);
                      const nextList =
                        cont === 'all'
                          ? world.leagues
                          : world.leagues.filter((l) => l.continent === cont);
                      if (nextList.length > 0 && !nextList.some((l) => l.id === selectedLeagueId)) {
                        setSelectedLeagueId(nextList[0]!.id);
                      }
                    }}
                    className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                      continentFilter === cont ? 'pixel-btn-gold' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, I18N[labelKey].en, I18N[labelKey].th)}
                  </button>
                );
              })}
            </div>
          </div>

          {activeLeague && (
          <section className="pixel-panel p-4 overflow-x-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-amber-300">
                {tr(language, activeLeague.nameEn, activeLeague.nameTh)} ·{' '}
                {tr(language, `Tier ${activeLeague.tier}`, `ระดับ ${activeLeague.tier}`)}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                  <span className="w-2.5 h-2.5 bg-amber-400 inline-block" />
                  {tr(language, I18N.championZone.en, I18N.championZone.th)}
                </span>
                {(activeLeague.promoteCount ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                    <span className="w-2.5 h-2.5 bg-emerald-500 inline-block" />
                    {tr(language, I18N.promoteZone.en, I18N.promoteZone.th)} ({activeLeague.promoteCount})
                  </span>
                )}
                {(activeLeague.relegateCount ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                    <span className="w-2.5 h-2.5 bg-rose-600 inline-block" />
                    {tr(language, I18N.relegateZone.en, I18N.relegateZone.th)} ({activeLeague.relegateCount})
                  </span>
                )}
              </div>
            </div>
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-700 text-slate-400">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">{tr(language, 'Club', 'สโมสร')}</th>
                  <th className="py-2 px-2 text-center">{tr(language, 'P', 'แข่ง')}</th>
                  <th className="py-2 px-2 text-center">{tr(language, 'W', 'ชนะ')}</th>
                  <th className="py-2 px-2 text-center">{tr(language, 'D', 'เสมอ')}</th>
                  <th className="py-2 px-2 text-center">{tr(language, 'L', 'แพ้')}</th>
                  <th className="py-2 px-2 text-center">{tr(language, 'GD', 'ได้-เสีย')}</th>
                  <th className="py-2 px-2 text-right">{tr(language, 'Pts', 'คะแนน')}</th>
                </tr>
              </thead>
              <tbody>
                {activeLeague.standings.map((row, idx) => {
                  const rowClub = world.clubs[row.clubId];
                  if (!rowClub) return null;
                  const isMine = row.clubId === club.id;
                  const totalRows = activeLeague.standings.length;
                  const promo = activeLeague.promoteCount ?? 0;
                  const rel = activeLeague.relegateCount ?? 0;
                  const rankBadge =
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : promo > 0 && idx < promo
                        ? 'bg-emerald-500 text-slate-950'
                        : promo === 0 && activeLeague.tier === 1 && idx <= 2
                          ? 'bg-emerald-500 text-slate-950'
                          : rel > 0 && idx >= totalRows - rel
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
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelClubCrest club={rowClub} size={18} className="shrink-0" />
                          <span className="truncate">{getClubDisplayName(rowClub, language)}</span>
                        </div>
                      </td>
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
          )}

          {/* Global Club AI Transfer & Boardroom Ticker */}
          {world.aiReport && world.aiReport.recentMoves.length > 0 && (
            <section className="pixel-panel p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
                  <PixelIcon id="globe" size={16} />
                  <span>
                    {tr(
                      language,
                      'Global Club AI Transfer & Boardroom Ticker',
                      'ความเคลื่อนไหว AI ตลาดนักเตะและบอร์ดบริหารทั่วโลก',
                    )}
                  </span>
                </h2>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {tr(language, `Week ${world.aiReport.lastProcessedWeek}`, `สัปดาห์ ${world.aiReport.lastProcessedWeek}`)}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {world.aiReport.recentMoves.slice(0, 10).map((mv, idx) => {
                  const destClub = world.clubs[mv.toClubId];
                  return (
                    <div
                      key={`${mv.season}_${mv.week}_${mv.playerName}_${idx}`}
                      className="pixel-panel-dark p-2.5 flex items-start gap-2.5 text-xs"
                    >
                      {destClub ? (
                        <PixelClubCrest club={destClub} size={20} className="shrink-0" />
                      ) : (
                        <PixelIcon id="briefcase" size={18} className="shrink-0" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-[10px] text-amber-300 font-bold">
                          <span>S{mv.season} W{mv.week}</span>
                          {mv.fee > 0 && <span>${mv.fee.toLocaleString()}</span>}
                        </div>
                        <p className="text-slate-100 leading-snug">
                          {tr(language, mv.headlineEn, mv.headlineTh)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Living World Era Leaderboards & Team of the Era */}
          {world.allTimeLeaderboards && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="pixel-panel p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                    <PixelIcon id="crown" size={16} />
                    <span>
                      {tr(
                        language,
                        'All-Time World Leaderboards',
                        enforceThaiBilateralSpacing('ทำเนียบดาวซัลโวและสถิติโลกตลอดกาล'),
                      )}
                    </span>
                  </h2>
                  <span className="text-[11px] text-sky-300 tabular-nums">
                    {tr(
                      language,
                      `${world.worldCohortStars?.length ?? 0} Active Cohort Stars`,
                      enforceThaiBilateralSpacing(`ดาวเด่นในระบบ ${world.worldCohortStars?.length ?? 0} คน`),
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="pixel-panel-dark p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-emerald-300">
                      {tr(language, 'Top Career Goals', 'ดาวซัลโวสูงสุดตลอดกาล')}
                    </p>
                    {world.allTimeLeaderboards.goals.slice(0, 5).map((e, idx) => (
                      <div
                        key={e.id}
                        className={`flex items-center justify-between gap-1 px-1.5 py-1 ${
                          e.isPlayer
                            ? 'bg-emerald-950/70 border border-emerald-400 text-amber-300 font-bold'
                            : 'text-slate-200'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {e.name}
                        </span>
                        <span className="tabular-nums font-bold shrink-0">{e.careerGoals}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pixel-panel-dark p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-sky-300">
                      {tr(language, 'Top Career Assists', 'จอมแอสซิสต์ตลอดกาล')}
                    </p>
                    {world.allTimeLeaderboards.assists.slice(0, 5).map((e, idx) => (
                      <div
                        key={e.id}
                        className={`flex items-center justify-between gap-1 px-1.5 py-1 ${
                          e.isPlayer
                            ? 'bg-emerald-950/70 border border-emerald-400 text-amber-300 font-bold'
                            : 'text-slate-200'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {e.name}
                        </span>
                        <span className="tabular-nums font-bold shrink-0">{e.careerAssists}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pixel-panel-dark p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-amber-300">
                      {tr(language, 'Appearances & Caps', 'ลงสนามและติดทีมชาติ')}
                    </p>
                    {world.allTimeLeaderboards.appearances.slice(0, 4).map((e, idx) => (
                      <div
                        key={`app_${e.id}`}
                        className={`flex items-center justify-between gap-1 px-1.5 py-0.5 ${
                          e.isPlayer ? 'text-amber-300 font-bold' : 'text-slate-200'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {e.name}
                        </span>
                        <span className="tabular-nums font-bold shrink-0">{e.careerApps}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pixel-panel-dark p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold text-purple-300">
                      {tr(language, 'Trophies & Best Season', 'แชมป์และฤดูกาลยอดเยี่ยม')}
                    </p>
                    {world.allTimeLeaderboards.trophies.slice(0, 4).map((e, idx) => (
                      <div
                        key={`trp_${e.id}`}
                        className={`flex items-center justify-between gap-1 px-1.5 py-0.5 ${
                          e.isPlayer ? 'text-amber-300 font-bold' : 'text-slate-200'
                        }`}
                      >
                        <span className="truncate">
                          {idx + 1}. {e.name}
                        </span>
                        <span className="tabular-nums font-bold shrink-0">
                          {e.trophiesCount} / {e.bestSeasonGoals}G
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="pixel-panel p-4 space-y-3">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="star" size={16} />
                  <span>
                    {tr(
                      language,
                      'Team of the Era & Living Club Dynasties',
                      enforceThaiBilateralSpacing('ทีมยอดเยี่ยมแห่งยุคและวิวัฒนาการสโมสรโลก'),
                    )}
                  </span>
                </h2>
                {world.teamOfTheEraHistory && world.teamOfTheEraHistory.length > 0 ? (
                  <div className="pixel-panel-dark p-3 space-y-2 text-xs">
                    {(() => {
                      const latestEra =
                        world.teamOfTheEraHistory![world.teamOfTheEraHistory!.length - 1]!;
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-amber-300">
                              {tr(language, 'Era', 'ยุค')} {latestEra.seasonRangeLabel}
                            </span>
                            <span className="text-cyan-200">
                              {tr(language, 'Era Icon', 'นักเตะแห่งยุค')}: {latestEra.bestPlayerName}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {latestEra.xi.slice(0, 6).map((slot, sIdx) => (
                              <span
                                key={`${slot.role}_${sIdx}`}
                                className={`text-[10px] px-1.5 py-0.5 border ${
                                  slot.isPlayer
                                    ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                                    : 'bg-slate-900 text-slate-200 border-slate-700'
                                }`}
                              >
                                {slot.role} {slot.name} ({slot.ovr})
                              </span>
                            ))}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {tr(
                      language,
                      'Every 4-season World Championship cycle permanently archives a global Team of the Era.',
                      enforceThaiBilateralSpacing(
                        'ทุกจบวัฏจักรฟุตบอลโลก 4 ฤดูกาล ระบบจะบันทึกทีมยอดเยี่ยมแห่งยุคไว้อย่างถาวร',
                      ),
                    )}
                  </p>
                )}

                {world.clubEvolution && Object.keys(world.clubEvolution).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    {Object.values(world.clubEvolution)
                      .slice()
                      .sort((a, b) => b.titlesWon - a.titlesWon || b.wealthMomentum - a.wealthMomentum)
                      .slice(0, 4)
                      .map((evo) => {
                        const evoClub = world.clubs[evo.clubId];
                        if (!evoClub) return null;
                        return (
                          <div key={evo.clubId} className="pixel-panel-dark p-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">
                                {getClubDisplayName(evoClub, language)}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {evo.managerName} · {getTacticalStyleLabel(evo.tacticalStyle, language)}
                              </p>
                            </div>
                            <span className="text-amber-300 font-bold tabular-nums shrink-0">
                              {evo.titlesWon}T
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CONTRACTS & MARKET */}
      {tab === 'transfers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-5 space-y-4">
            <div className="pixel-panel p-4 space-y-4">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="contract" size={16} />
                <span>{tr(language, 'Current Contract & Agent', 'สัญญาปัจจุบันและเอเย่นต์')}</span>
              </h2>
              <TeamBanner
                club={club}
                language={language}
                compact
                badgeLabel={tr(language, 'CURRENT CLUB', 'สโมสรปัจจุบัน')}
              />
              <div className="pixel-panel-dark p-3 space-y-1.5 text-xs">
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

              {activeLoyaltyOffer && (
                <div className="pixel-panel-gold p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-amber-200 flex items-center gap-1.5">
                      <PixelIcon id="handshake" size={16} />
                      <span>
                        {tr(language, I18N.loyaltyOfferTitle.en, I18N.loyaltyOfferTitle.th)}
                      </span>
                    </h3>
                    <span className="text-[10px] font-bold bg-slate-950/70 text-amber-300 px-1.5 py-0.5 tabular-nums">
                      {tr(
                        language,
                        `Expires W${activeLoyaltyOffer.expiresWeek}`,
                        enforceThaiBilateralSpacing(`หมดเขต W${activeLoyaltyOffer.expiresWeek}`),
                      )}
                    </span>
                  </div>
                  <p className="text-slate-100 leading-relaxed">
                    {tr(language, activeLoyaltyOffer.reasonEn, activeLoyaltyOffer.reasonTh)}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-2 border border-amber-400/30 tabular-nums">
                    <div>
                      <span className="text-slate-400">{tr(language, 'New Wage', 'ค่าเหนื่อยใหม่')}: </span>
                      <span className="font-bold text-emerald-300">
                        ${activeLoyaltyOffer.weeklyWage.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">{tr(language, 'Bonus', 'โบนัสเซ็น')}: </span>
                      <span className="font-bold text-amber-300">
                        ${activeLoyaltyOffer.signingBonus.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">{tr(language, 'Term', 'ระยะเวลา')}: </span>
                      <span className="font-bold text-white">
                        {activeLoyaltyOffer.years} {tr(language, 'yrs', 'ปี')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">{tr(language, 'Role', 'บทบาท')}: </span>
                      <span className="font-bold text-cyan-300">
                        {getSquadRoleLabel(activeLoyaltyOffer.squadRole, language)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      pixelAudio.playSfx('celebrate');
                      const rect = e.currentTarget.getBoundingClientRect();
                      emitConfetti(rect.left + rect.width / 2, rect.top);
                      const res = acceptLoyaltyCounterOffer(player, world);
                      setFeedbackBanner(
                        tr(
                          language,
                          `Committed your future to ${getClubDisplayName(club, 'en')} with a new loyalty extension!`,
                          enforceThaiBilateralSpacing(
                            `ต่อสัญญาภักดีกับ ${getClubDisplayName(club, 'th')} เรียบร้อย รับโบนัส $${activeLoyaltyOffer.signingBonus.toLocaleString()}`,
                          ),
                        ),
                      );
                      onUpdateState(res.player, res.world);
                    }}
                    className="w-full pixel-btn pixel-btn-emerald py-2 px-3 text-xs font-bold"
                  >
                    {tr(language, I18N.signLoyaltyDeal.en, I18N.signLoyaltyDeal.th)}
                  </button>
                </div>
              )}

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
                            ? tr(language, `${ag.minReputation} Fame`, `ชื่อเสียง ${ag.minReputation}`)
                            : tr(language, 'Hire', 'ว่าจ้าง')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 space-y-4">
            {/* Live Club Scout Radar */}
            <div className="pixel-panel p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
                  <PixelIcon id="radar" size={16} />
                  <span>
                    {tr(language, I18N.scoutWatchlistTitle.en, I18N.scoutWatchlistTitle.th)}
                  </span>
                </h2>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {tr(language, `${scoutWatchlist.length} clubs tracking`, `ติดตามอยู่ ${scoutWatchlist.length} สโมสร`)}
                </span>
              </div>
              {scoutWatchlist.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {tr(
                    language,
                    'Play matches with strong form to attract external club scouts.',
                    'ลงแข่งและทำผลงานให้โดดเด่นเพื่อดึงดูดแมวมองจากสโมสรภายนอก',
                  )}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {scoutWatchlist.map((entry) => {
                    const scoutClub =
                      world.clubs[entry.clubId] ?? resolveFixtureClub(entry.clubId, world);
                    const statusPair = SCOUT_STATUS_LABELS[entry.scoutStatus];
                    return (
                      <div
                        key={entry.clubId}
                        className="pixel-panel-dark p-2.5 space-y-1.5 text-xs relative overflow-hidden"
                      >
                        <div
                          className="h-1 -mx-2.5 -mt-2.5 mb-1.5"
                          style={{
                            background: `linear-gradient(90deg, ${scoutClub.primaryColor}, ${scoutClub.accentColor})`,
                          }}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <PixelClubCrest club={scoutClub} size={20} className="shrink-0" />
                            <span className="font-bold text-white truncate">
                              {getClubDisplayName(scoutClub, language)}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 shrink-0 ${
                              entry.scoutStatus === 'preparing_bid'
                                ? 'bg-amber-400 text-slate-950'
                                : entry.scoutStatus === 'shortlisted'
                                  ? 'bg-emerald-800 text-emerald-100'
                                  : 'bg-slate-800 text-sky-200'
                            }`}
                          >
                            {tr(language, statusPair.en, statusPair.th)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                          <span>
                            {tr(language, 'Prestige', 'ชื่อเสียงทีม')}: {scoutClub.reputation}
                          </span>
                          <span>
                            {tr(language, 'Tactical Fit', 'เข้ากับแผน')}: {entry.tacticalFit}%
                          </span>
                        </div>
                        <p className="text-[11px] text-sky-200/90 leading-snug">
                          {tr(language, entry.reasonEn, entry.reasonTh)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Global Transfer & Loan Offers */}
            <div className="pixel-panel p-4 space-y-3">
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
                    const targetClub =
                      world.clubs[offer.clubId] ?? resolveFixtureClub(offer.clubId, world);
                    const targetNation =
                      world.nations.find((n) => n.id === targetClub.nationId) ?? NATIONS[0]!;
                    const roleText = getSquadRoleLabel(offer.squadRole, language);
                    const status = offer.negotiationStatus ?? 'open';
                    const isWalkedAway = status === 'walked_away';
                    const canNegotiate = !isWalkedAway && status !== 'accepted';
                    return (
                      <div
                        key={offer.id}
                        className={`pixel-panel-dark p-3 space-y-2.5 ${
                          isWalkedAway ? 'opacity-55' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <PixelClubCrest club={targetClub} size={22} />
                              <PixelNationCrest nation={targetNation} size={18} />
                              <span className="text-sm font-bold text-white">
                                {getClubDisplayName(targetClub, language)}
                              </span>
                              <span className="text-xs text-sky-300 font-bold">
                                {tr(language, `Tier ${targetClub.tier}`, `ระดับ ${targetClub.tier}`)}
                              </span>
                              {offer.isRivalClub && (
                                <span className="text-[11px] bg-rose-800 text-rose-200 px-1.5 py-0.5 font-bold">
                                  {tr(language, 'RIVAL CLUB', 'ทีมคู่อริ')}
                                </span>
                              )}
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 ${
                                  status === 'accepted'
                                    ? 'bg-emerald-700 text-emerald-100'
                                    : status === 'countered'
                                      ? 'bg-amber-600 text-slate-950'
                                      : isWalkedAway
                                        ? 'bg-rose-800 text-rose-100'
                                        : 'bg-slate-800 text-cyan-200'
                                }`}
                              >
                                {status === 'accepted'
                                  ? tr(language, 'Terms Agreed', 'ตกลงเงื่อนไขแล้ว')
                                  : status === 'countered'
                                    ? tr(language, 'Countered', 'ยื่นข้อเสนอสวน')
                                    : isWalkedAway
                                      ? tr(language, 'Walked Away', 'ถอนข้อเสนอแล้ว')
                                      : tr(language, 'Open Offer', 'เปิดเจรจา')}
                              </span>
                            </div>
                            <p className="text-xs text-slate-200 tabular-nums">
                              {tr(
                                language,
                                `$${offer.weeklyWage.toLocaleString()}/wk · ${offer.years}y · ${roleText}${offer.isLoan ? ' (Loan)' : ''}`,
                                enforceThaiBilateralSpacing(
                                  `$${offer.weeklyWage.toLocaleString()} / สัปดาห์ · ${offer.years} ปี · ${roleText}${offer.isLoan ? ' (ยืมตัว)' : ''}`,
                                ),
                              )}{' '}
                              · {getStadiumDisplayName(targetClub, language)}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 tabular-nums">
                              {offer.signingBonus !== undefined && (
                                <span className="text-amber-300">
                                  {tr(language, 'Bonus', 'โบนัสเซ็น')}: ${offer.signingBonus.toLocaleString()}
                                </span>
                              )}
                              <span>
                                {tr(language, 'Clause', 'ค่าฉีกสัญญา')}: ${offer.releaseClause.toLocaleString()}
                              </span>
                              {offer.tacticalFit !== undefined && (
                                <span className="text-emerald-300">
                                  {tr(language, 'Fit', 'เข้ากับแผน')}: {offer.tacticalFit}%
                                </span>
                              )}
                              {offer.clubPrestige !== undefined && (
                                <span className="text-cyan-300">
                                  {tr(language, 'Prestige', 'ชื่อเสียง')}: {offer.clubPrestige}
                                </span>
                              )}
                              {offer.continentalCompEn && offer.continentalCompTh && (
                                <span className="text-sky-200">
                                  {tr(language, offer.continentalCompEn, offer.continentalCompTh)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                            <button
                              type="button"
                              disabled={isWalkedAway}
                              onClick={(e) => handleAcceptOffer(offer, e)}
                              className={`pixel-btn pixel-btn-emerald px-3 py-1.5 text-xs font-bold ${
                                isWalkedAway ? 'opacity-50' : ''
                              }`}
                            >
                              {tr(language, 'Sign Contract', 'เซ็นสัญญา')}
                            </button>
                            {canNegotiate && (
                              <button
                                type="button"
                                onClick={() => openNegotiationModal(offer)}
                                className="pixel-btn pixel-btn-gold px-3 py-1.5 text-xs font-bold"
                              >
                                {tr(language, I18N.negotiateOfferBtn.en, I18N.negotiateOfferBtn.th)}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                pixelAudio.playSfx('click');
                                onUpdateState(player, {
                                  ...world,
                                  transferOffers: world.transferOffers.filter((o) => o.id !== offer.id),
                                });
                              }}
                              className="pixel-btn pixel-btn-slate px-2.5 py-1.5 text-xs font-bold"
                            >
                              {tr(language, I18N.declineOfferBtn.en, I18N.declineOfferBtn.th)}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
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
              <p className="text-slate-300">
                {tr(language, 'Progressive Income Tax', 'อัตราภาษีรายได้ก้าวหน้า')}: {weeklyTaxPct}% ·{' '}
                {tr(language, 'Agent Fee', 'ค่านายหน้า')}: {currentAgent.commissionPct}%
              </p>
            </div>

            {player.lastFinancialStatement && (
              <div className="pixel-panel-dark p-3 space-y-2 text-[11px] tabular-nums">
                <div className="flex items-center justify-between gap-2 border-b border-slate-700 pb-1">
                  <span className="font-bold text-amber-300">
                    {tr(
                      language,
                      `Financial Statement (S${player.lastFinancialStatement.season} W${player.lastFinancialStatement.startWeek}-${player.lastFinancialStatement.endWeek})`,
                      enforceThaiBilateralSpacing(
                        `งบการเงินรอบล่าสุด (S${player.lastFinancialStatement.season} W${player.lastFinancialStatement.startWeek}-${player.lastFinancialStatement.endWeek})`,
                      ),
                    )}
                  </span>
                  {(player.financialHistory?.length ?? 0) > 1 && (
                    <button
                      type="button"
                      onClick={() => setShowLedgerHistory((s) => !s)}
                      className="text-[10px] font-bold text-sky-300 underline"
                    >
                      {showLedgerHistory
                        ? tr(language, 'Hide Log', 'ซ่อนประวัติ')
                        : tr(language, `History (${player.financialHistory?.length})`, enforceThaiBilateralSpacing(`ประวัติ (${player.financialHistory?.length})`))}
                    </button>
                  )}
                </div>
                <div className="space-y-1 text-slate-300">
                  <div className="flex justify-between">
                    <span>{tr(language, 'Opening Balance', 'ยอดยกมา')}</span>
                    <span className="text-white font-bold">${player.lastFinancialStatement.openingBalance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>+ {tr(language, 'Wages & Bonuses', 'ค่าเหนื่อยและโบนัส')}</span>
                    <span>+${(player.lastFinancialStatement.wageIncome + player.lastFinancialStatement.bonusIncome).toLocaleString()}</span>
                  </div>
                  {(player.lastFinancialStatement.sponsorIncome +
                    player.lastFinancialStatement.businessIncome +
                    player.lastFinancialStatement.rentalIncome) > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>+ {tr(language, 'Sponsors, Ventures & Rent', 'สปอนเซอร์ ธุรกิจ และค่าเช่า')}</span>
                      <span>
                        +$
                        {(
                          player.lastFinancialStatement.sponsorIncome +
                          player.lastFinancialStatement.businessIncome +
                          player.lastFinancialStatement.rentalIncome
                        ).toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-rose-300">
                    <span>- {tr(language, 'Living, Staff & Upkeep', 'ครองชีพ ทีมงาน และสัตว์เลี้ยง')}</span>
                    <span>
                      -$
                      {(
                        player.lastFinancialStatement.livingExpenses +
                        player.lastFinancialStatement.staffExpenses +
                        player.lastFinancialStatement.petAndUpkeepExpenses
                      ).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-rose-300">
                    <span>- {tr(language, 'Tax & Agent Fees', 'ภาษีและค่านายหน้า')}</span>
                    <span>
                      -$
                      {(
                        player.lastFinancialStatement.taxPaid +
                        player.lastFinancialStatement.agentCommissionPaid
                      ).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-700 pt-1 font-bold">
                    <span className="text-amber-200">{tr(language, 'Closing Balance', 'ยอดคงเหลือสุทธิ')}</span>
                    <span className="text-amber-300">${player.lastFinancialStatement.closingBalance.toLocaleString()}</span>
                  </div>
                </div>
                {showLedgerHistory && player.financialHistory && (
                  <div className="border-t border-slate-700 pt-1.5 space-y-1 max-h-32 overflow-y-auto">
                    {player.financialHistory.slice(0, 6).map((stmt) => (
                      <div key={stmt.periodKey} className="flex justify-between text-[10px] text-slate-400">
                        <span>S{stmt.season} W{stmt.startWeek}-{stmt.endWeek}</span>
                        <span className={stmt.netCashFlow >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          {stmt.netCashFlow >= 0 ? '+' : '-'}${Math.abs(stmt.netCashFlow).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="pixel-panel-dark p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <PixelIcon id="boot" size={14} />
                  <span>{tr(language, I18N.bootDurabilityLabel.en, I18N.bootDurabilityLabel.th)}</span>
                </span>
                <span
                  className={`tabular-nums ${
                    bootDurability > 50
                      ? 'text-emerald-300'
                      : bootDurability > 25
                        ? 'text-amber-300'
                        : 'text-rose-300'
                  }`}
                >
                  {bootDurability}%
                </span>
              </div>
              <PixelStatBar
                value={bootDurability}
                color={bootDurability > 50 ? 'emerald' : bootDurability > 25 ? 'amber' : 'rose'}
                heightClass="h-2"
              />
              <button
                type="button"
                disabled={bootDurability >= 100 || player.money < bootRepairCost}
                onClick={(e) => {
                  const next = repairMatchBoots(player);
                  if (next === player) {
                    pixelAudio.playSfx('groan');
                    return;
                  }
                  pixelAudio.playSfx('coin');
                  const rect = e.currentTarget.getBoundingClientRect();
                  emitFloatingText(
                    rect.left + rect.width / 2,
                    rect.top,
                    `-$${bootRepairCost.toLocaleString()}`,
                    'gold',
                  );
                  setFeedbackBanner(
                    tr(
                      language,
                      `Match boots re-studded and restored to 100% (-$${bootRepairCost.toLocaleString()}).`,
                      `ซ่อมบำรุงสตั๊ดกลับสู่สภาพ 100% เรียบร้อย (- $${bootRepairCost.toLocaleString()})`,
                    ),
                  );
                  onUpdateState(next, world);
                }}
                className={`w-full pixel-btn pixel-btn-sapphire py-2 px-3 text-xs font-bold ${
                  bootDurability >= 100 || player.money < bootRepairCost ? 'opacity-55' : ''
                }`}
              >
                {bootDurability >= 100
                  ? tr(language, 'Boots in Mint Condition (100%)', 'รองเท้าสตั๊ดสภาพสมบูรณ์ (100%)')
                  : `${tr(language, I18N.repairBootsLabel.en, I18N.repairBootsLabel.th)} ($${bootRepairCost.toLocaleString()})`}
              </button>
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
                const picked = pickWeeklyLifeEvent(
                  player,
                  world,
                  `MANUAL::${world.seed}::${world.season}::${world.week}::${player.careerAppearances}`,
                );
                if (picked.consumedFollowUpIndex !== null && player.pendingFollowUps) {
                  const nextPending = player.pendingFollowUps.filter(
                    (_, idx) => idx !== picked.consumedFollowUpIndex,
                  );
                  onUpdateState({ ...player, pendingFollowUps: nextPending }, world);
                }
                setResolvedEventResult(null);
                setActiveEvent(picked.event);
              }}
              className="w-full pixel-btn pixel-btn-gold py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-2"
            >
              <PixelIcon id="mic" size={15} />
              <span>{tr(language, 'Handle Off-Pitch Event', 'จัดการเหตุการณ์นอกสนาม')}</span>
            </button>
          </section>

          <section className="lg:col-span-8 space-y-4">
            {/* Foreign Language Fluency & Off-Pitch Life Activities */}
            <div className="pixel-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="book" size={16} />
                  <span>
                    {tr(
                      language,
                      'Weekly Off-Pitch Activities & Social Life',
                      'กิจกรรมชีวิตนอกสนามประจำสัปดาห์',
                    )}
                  </span>
                </h2>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                  <span className="bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-2 py-0.5">
                    AP: {weeklyActionsLeft}/{MAX_WEEKLY_ACTIONS}
                  </span>
                  <span className="bg-sky-950 text-sky-200 border border-sky-500/40 px-2 py-0.5">
                    {tr(language, 'Squad Chem', 'เคมีทีม')}:{' '}
                    {offPitch.teammateChemistryBoost >= 0 ? '+' : ''}
                    {offPitch.teammateChemistryBoost}
                  </span>
                  <span className="bg-slate-900 text-amber-200 border border-amber-500/35 px-2 py-0.5">
                    {tr(language, 'Media Savvy', 'ทักษะสื่อ')}: {offPitch.mediaSavvy}
                  </span>
                </div>
              </div>

              {playingAbroad && (
                <div className="pixel-panel-dark p-2.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-cyan-200">
                      {tr(
                        language,
                        `Foreign Language Fluency (${club.nationId.toUpperCase()})`,
                        enforceThaiBilateralSpacing(
                          `ความคล่องแคล่วภาษาท้องถิ่น (${club.nationId.toUpperCase()})`,
                        ),
                      )}
                    </span>
                    <span className="text-emerald-300 tabular-nums">{localLanguageFluency}%</span>
                  </div>
                  <PixelStatBar value={localLanguageFluency} color="cyan" heightClass="h-1.5" />
                  <p className="text-[10px] text-slate-300">
                    {tr(
                      language,
                      'Higher fluency increases teammate pass frequency and tactical understanding abroad.',
                      'ยิ่งสื่อสารคล่อง เพื่อนร่วมทีมต่างแดนยิ่งจ่ายบอลให้บ่อยขึ้นในแมตช์',
                    )}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', en: 'All Activities', th: 'ทุกหมวด' },
                    { id: 'mastery', en: 'Mastery & Study', th: 'พัฒนาตนเอง' },
                    { id: 'social', en: 'Social & Squad', th: 'สังคมและเพื่อนร่วมทีม' },
                    { id: 'business', en: 'Business & Media', th: 'ธุรกิจและสื่อ' },
                    { id: 'community', en: 'Community', th: 'เพื่อสังคม' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setOffPitchCat(cat.id);
                    }}
                    className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                      offPitchCat === cat.id ? 'pixel-btn-gold' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(language, cat.en, cat.th)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                {filteredOffPitchActivities.map((act) => {
                  const doneThisWeek = offPitch.completedActivitiesThisWeek.includes(act.id);
                  const disabled =
                    doneThisWeek ||
                    weeklyActionsLeft < act.apCost ||
                    player.money < act.cost;
                  return (
                    <div
                      key={act.id}
                      className="pixel-panel-dark p-2.5 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start gap-2">
                        <PixelIcon id={act.icon} size={18} className="shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-bold text-white leading-snug">
                            {tr(language, act.nameEn, act.nameTh)}
                          </p>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {tr(language, act.descEn, act.descTh)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                        <span className="text-[11px] font-bold text-amber-300 tabular-nums">
                          {act.cost > 0 ? `$${act.cost.toLocaleString()}` : tr(language, 'Free', 'ฟรี')}{' '}
                          · -{act.apCost} AP
                        </span>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={(e) => handleDoOffPitchActivity(act.id, e)}
                          className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                            doneThisWeek
                              ? 'pixel-btn-emerald opacity-75'
                              : disabled
                                ? 'pixel-btn-slate opacity-50'
                                : 'pixel-btn-teal'
                          }`}
                        >
                          {doneThisWeek
                            ? tr(language, 'Done', 'ทำแล้ว')
                            : tr(language, 'Start', 'ทำกิจกรรม')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Commercial Brand Sponsorships */}
            <div className="pixel-panel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <PixelIcon id="briefcase" size={16} />
                  <span>{tr(language, 'Commercial Sponsor Deals', 'สัญญาพรีเซนเตอร์และสปอนเซอร์')}</span>
                </h2>
                {offPitch.activeSponsor && (
                  <span className="text-[11px] font-bold bg-emerald-950 text-emerald-200 border border-emerald-500/40 px-2 py-0.5 tabular-nums">
                    {tr(language, offPitch.activeSponsor.brandEn, offPitch.activeSponsor.brandTh)} · $
                    {offPitch.activeSponsor.weeklyPayout.toLocaleString()}/wk ({offPitch.activeSponsor.weeksRemaining}w)
                  </span>
                )}
              </div>

              {availableSponsorDeals.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {tr(
                    language,
                    'Raise your global Fame (8+) and match consistency to unlock brand partnerships.',
                    'สะสมชื่อเสียงระดับ 8 ขึ้นไปและรักษาผลงานในสนามเพื่อปลดล็อกสัญญาพรีเซนเตอร์',
                  )}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {availableSponsorDeals.map((deal) => {
                    const isCurrent = offPitch.activeSponsor?.dealId === deal.id;
                    return (
                      <div
                        key={deal.id}
                        className="pixel-panel-dark p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <PixelIcon id={deal.icon} size={18} className="shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="font-bold text-white truncate">
                              {tr(language, deal.brandEn, deal.brandTh)}
                            </p>
                            <p className="text-[11px] text-emerald-300 tabular-nums">
                              +${deal.signingBonus.toLocaleString()} · ${deal.weeklyPayout.toLocaleString()}/wk ({deal.durationWeeks}w)
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isCurrent}
                          onClick={(e) => handleSignSponsor(deal.id, e)}
                          className={`pixel-btn px-2.5 py-1 text-[11px] font-bold shrink-0 ${
                            isCurrent ? 'pixel-btn-emerald' : 'pixel-btn-gold'
                          }`}
                        >
                          {isCurrent
                            ? tr(language, 'Active', 'ใช้งานอยู่')
                            : tr(language, 'Sign Deal', 'เซ็นสัญญา')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Lifestyle, Recovery Staff, Investments & Charity */}
            <div className="pixel-panel p-4 space-y-3">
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
                  const cycle = owned ? offPitch.ventureCycles[asset.id] : undefined;
                  const effCost = getAssetEffectiveCost(asset, player.difficultyMode);
                  return (
                    <div
                      key={asset.id}
                      className="pixel-panel-dark p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <PixelIcon id={asset.icon} size={20} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold text-white">
                              {tr(language, asset.nameEn, asset.nameTh)}
                            </p>
                            {cycle && (
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 border uppercase ${
                                  cycle.cycleStatus === 'boom'
                                    ? 'bg-emerald-950 text-emerald-200 border-emerald-400'
                                    : cycle.cycleStatus === 'dip'
                                      ? 'bg-rose-950 text-rose-200 border-rose-400'
                                      : 'bg-sky-950 text-sky-200 border-sky-400'
                                }`}
                              >
                                {cycle.cycleStatus} · ${cycle.lastNetProfit.toLocaleString()}/wk
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {tr(language, asset.descEn, asset.descTh)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-bold text-amber-300 tabular-nums">
                          ${effCost.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          disabled={owned || player.money < effCost}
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
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: TROPHIES, RECORDS & ACHIEVEMENTS */}
      {tab === 'legacy' && (
        <div className="space-y-4">
          <TrophyCabinetPanel
            language={language}
            trophies={player.trophiesWon}
            awards={player.awardsWon}
          />

          {/* Retirement Statue Progress & 28-Goal Career Bucket List */}
          {(() => {
            const doneMap = player.legacyBucketList ?? {};
            const doneCount = Object.keys(doneMap).length;
            const statueTier = player.retirementStatueTier ?? computeRetirementStatueTier(doneMap);
            const filteredBucket =
              bucketCat === 'all'
                ? LEGACY_BUCKET_LIST
                : LEGACY_BUCKET_LIST.filter((item) => item.category === bucketCat);
            const statueTitleEn =
              statueTier === 'mythic'
                ? 'MYTHIC IMMORTAL STATUE'
                : statueTier === 'gold'
                  ? 'GOLDEN LEGEND STATUE'
                  : statueTier === 'silver'
                    ? 'SILVER HERO STATUE'
                    : 'BRONZE PIONEER STATUE';
            const statueTitleTh = enforceThaiBilateralSpacing(
              statueTier === 'mythic'
                ? 'รูปปั้นตำนานระดับมหากาพย์ Mythic'
                : statueTier === 'gold'
                  ? 'รูปปั้นตำนานทองคำ'
                  : statueTier === 'silver'
                    ? 'รูปปั้นวีรบุรุษเงิน'
                    : 'รูปปั้นผู้บุกเบิกสัมฤทธิ์',
            );
            return (
              <section className="pixel-panel-gold p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-400/35 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="pixel-well p-2 shrink-0">
                      <PixelTrophy trophyId="retirement_statue" size={52} />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-sm font-bold text-amber-300">
                        {tr(
                          language,
                          `Career Bucket List & Retirement Statue (${doneCount}/${LEGACY_BUCKET_LIST.length})`,
                          enforceThaiBilateralSpacing(
                            `ทำเนียบภารกิจเกียรติยศและรูปปั้นตำนาน (${doneCount}/${LEGACY_BUCKET_LIST.length})`,
                          ),
                        )}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-pixel text-[10px] bg-slate-950/90 text-amber-300 border border-amber-400/50 px-2 py-0.5">
                          {tr(language, statueTitleEn, statueTitleTh)}
                        </span>
                        {(player.legendBadges ?? []).map((bid) => {
                          const def = LEGEND_BADGE_CATALOG[bid];
                          if (!def) return null;
                          return (
                            <span
                              key={bid}
                              className="text-[10px] font-bold bg-rose-950 text-amber-200 border border-amber-400 px-2 py-0.5"
                            >
                              {tr(language, def.nameEn, def.nameTh)}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', en: 'All', th: 'ทั้งหมด' },
                        { id: 'club', en: 'Club', th: 'สโมสร' },
                        { id: 'stats', en: 'Stats', th: 'สถิติ' },
                        { id: 'international', en: 'Intl', th: 'ทีมชาติ' },
                        { id: 'individual', en: 'Awards', th: 'รางวัล' },
                        { id: 'wealth', en: 'Wealth', th: 'ทรัพย์สิน' },
                        { id: 'legend', en: 'Legend', th: 'ตำนาน' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          setBucketCat(cat.id);
                        }}
                        className={`pixel-btn px-2 py-1 text-[10px] font-bold ${
                          bucketCat === cat.id ? 'pixel-btn-gold' : 'pixel-btn-slate'
                        }`}
                      >
                        {tr(language, cat.en, cat.th)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {filteredBucket.map((item) => {
                    const completedAt = doneMap[item.id];
                    const unlocked = Boolean(completedAt);
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 border-2 flex items-start gap-2.5 ${
                          unlocked ? 'pixel-panel-emerald' : 'pixel-panel-dark opacity-65'
                        }`}
                      >
                        <PixelIcon id={unlocked ? item.icon : 'lock'} size={18} className="shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-bold text-white leading-snug">
                            {tr(language, item.nameEn, item.nameTh)}
                          </p>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {tr(language, item.descEn, item.descTh)}
                          </p>
                          <p className="text-[10px] font-bold text-amber-300 tabular-nums">
                            +${item.cashReward.toLocaleString()} · +{item.fameReward} {tr(language, 'Fame', 'ชื่อเสียง')}
                            {completedAt ? ` · S${completedAt.season}` : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

      {/* Interactive Branching Off-Pitch Life Event Modal */}
      {lifeEventModalNode}

      {/* Multi-Round Contract Counter-Negotiation Modal */}
      {negotiatingOffer && (() => {
        const targetClub =
          world.clubs[negotiatingOffer.clubId] ??
          resolveFixtureClub(negotiatingOffer.clubId, world);
        const baseWage = negotiatingOffer.initialWage ?? negotiatingOffer.weeklyWage;
        const minWage = Math.max(400, Math.round(baseWage * 0.8));
        const maxWage = Math.max(minWage + 1000, Math.round(baseWage * 1.65));
        const baseBonus = negotiatingOffer.signingBonus ?? baseWage * 4;
        const maxBonus = Math.max(1000, Math.round(baseBonus * 1.8));
        const roundsLeft = negotiatingOffer.negotiationRoundsLeft ?? 3;
        const greedVal = negotiatingOffer.greedMeter ?? 0;
        const status = negotiatingOffer.negotiationStatus ?? 'open';
        const isClosed = status === 'walked_away';

        return typeof document !== 'undefined' ? createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-[1px] flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto bg-[#0b101d] border-2 border-amber-400/75 shadow-[0_0_0_2px_#04070e,0_12px_36px_rgba(0,0,0,0.85)] animate-modal-in">
              <div
                className="h-2 w-full"
                style={{
                  background: `linear-gradient(90deg, ${targetClub.primaryColor} 0%, ${targetClub.accentColor} 50%, ${targetClub.primaryColor} 100%)`,
                }}
              />
              <div className="p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-700 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelClubCrest club={targetClub} size={22} className="shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-bold text-amber-300 truncate">
                      {tr(language, I18N.negotiateOfferBtn.en, I18N.negotiateOfferBtn.th)} ·{' '}
                      {getClubDisplayName(targetClub, language)}
                    </h2>
                    <p className="text-[11px] text-slate-300 tabular-nums">
                      {tr(
                        language,
                        `Rounds Remaining: ${roundsLeft}`,
                        enforceThaiBilateralSpacing(`เหลือโอกาสเจรจา: ${roundsLeft} รอบ`),
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setNegotiatingOffer(null);
                  }}
                  className="pixel-btn pixel-btn-slate px-2.5 py-1 text-xs font-bold"
                >
                  {tr(language, I18N.close.en, I18N.close.th)}
                </button>
              </div>

              <div className="pixel-panel-dark p-2.5 space-y-1 text-xs">
                <div className="flex items-center justify-between font-bold">
                  <span className="text-slate-200">
                    {tr(language, 'Club Patience Strain', 'ความตึงเครียดของบอร์ดบริหาร')}
                  </span>
                  <span
                    className={`tabular-nums ${
                      greedVal >= 75 ? 'text-rose-300' : greedVal >= 45 ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {greedVal}%
                  </span>
                </div>
                <PixelStatBar
                  value={Math.min(100, greedVal)}
                  color={greedVal >= 75 ? 'rose' : greedVal >= 45 ? 'amber' : 'emerald'}
                  heightClass="h-1.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="pixel-panel-dark p-2.5 space-y-1">
                  <div className="flex items-center justify-between font-bold gap-1">
                    <span className="text-slate-200 truncate">
                      {tr(language, 'Weekly Wage', 'ค่าเหนื่อย/สัปดาห์')}
                    </span>
                    <span className="text-emerald-300 tabular-nums shrink-0">${negWage.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min={minWage}
                    max={maxWage}
                    step={Math.max(100, Math.round((maxWage - minWage) / 30))}
                    value={negWage}
                    disabled={isClosed || status === 'accepted'}
                    onChange={(e) => setNegWage(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div className="pixel-panel-dark p-2.5 space-y-1">
                  <div className="flex items-center justify-between font-bold gap-1">
                    <span className="text-slate-200 truncate">
                      {tr(language, 'Signing Bonus', 'โบนัสเซ็นสัญญา')}
                    </span>
                    <span className="text-amber-300 tabular-nums shrink-0">${negBonus.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={maxBonus}
                    step={Math.max(250, Math.round(maxBonus / 30))}
                    value={negBonus}
                    disabled={isClosed || status === 'accepted'}
                    onChange={(e) => setNegBonus(Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>

                <div className="pixel-panel-dark p-2.5 space-y-1 sm:col-span-2">
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-slate-200">
                      {tr(language, 'Release Clause', 'ค่าฉีกสัญญา')}
                    </span>
                    <span className="text-sky-300 tabular-nums">${negClause.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min={Math.max(50000, Math.round(negotiatingOffer.releaseClause * 0.65))}
                    max={Math.max(200000, Math.round(negotiatingOffer.releaseClause * 1.6))}
                    step={Math.max(5000, Math.round(negotiatingOffer.releaseClause * 0.05))}
                    value={negClause}
                    disabled={isClosed || status === 'accepted'}
                    onChange={(e) => setNegClause(Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>

                <div className="pixel-panel-dark p-2.5 space-y-1.5 sm:col-span-2">
                  <span className="font-bold text-slate-200 block">
                    {tr(language, 'Contract Length & Squad Role', 'ระยะสัญญาและบทบาทในทีม')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 2, 3, 4, 5].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        disabled={isClosed || status === 'accepted'}
                        onClick={() => setNegYears(yr)}
                        className={`pixel-btn px-2 py-0.5 text-[11px] font-bold ${
                          negYears === yr ? 'pixel-btn-gold' : 'pixel-btn-slate'
                        }`}
                      >
                        {yr} {tr(language, 'yr', 'ปี')}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['prospect', 'rotation', 'starter', 'key_star', 'captain'] as SquadRole[]).map(
                      (r) => (
                        <button
                          key={r}
                          type="button"
                          disabled={isClosed || status === 'accepted'}
                          onClick={() => setNegRole(r)}
                          className={`pixel-btn px-2 py-0.5 text-[11px] font-bold ${
                            negRole === r ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
                          }`}
                        >
                          {getSquadRoleLabel(r, language)}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </div>

              {negFeedback && (
                <p
                  className={`p-2.5 text-xs font-bold border ${
                    status === 'accepted'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                      : isClosed
                        ? 'bg-rose-950/80 border-rose-500 text-rose-200'
                        : 'bg-amber-950/80 border-amber-500 text-amber-200'
                  }`}
                >
                  {negFeedback}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {status !== 'accepted' && !isClosed && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = negotiateTransferOffer(negotiatingOffer, player, world, {
                        weeklyWage: negWage,
                        signingBonus: negBonus,
                        releaseClause: negClause,
                        squadRole: negRole,
                        years: negYears,
                      });
                      pixelAudio.playSfx(
                        res.outcome === 'accepted'
                          ? 'celebrate'
                          : res.outcome === 'walked_away'
                            ? 'groan'
                            : 'stamp',
                      );
                      const nextOffers = world.transferOffers.map((o) =>
                        o.id === negotiatingOffer.id ? res.updatedOffer : o,
                      );
                      const nextWorld = { ...world, transferOffers: nextOffers };
                      setNegotiatingOffer(res.updatedOffer);
                      setNegWage(res.updatedOffer.weeklyWage);
                      setNegBonus(res.updatedOffer.signingBonus ?? res.updatedOffer.weeklyWage * 4);
                      setNegClause(res.updatedOffer.releaseClause);
                      setNegRole(res.updatedOffer.squadRole);
                      setNegYears(res.updatedOffer.years);
                      setNegFeedback(tr(language, res.messageEn, res.messageTh));
                      onUpdateState(player, nextWorld);
                    }}
                    className="flex-1 pixel-btn pixel-btn-gold py-2.5 px-3 text-xs font-bold"
                  >
                    {tr(language, 'Submit Counter-Proposal', 'ยื่นข้อเสนอต่อรอง')}
                  </button>
                )}

                {!isClosed && (
                  <button
                    type="button"
                    onClick={(e) => {
                      const latest =
                        world.transferOffers.find((o) => o.id === negotiatingOffer.id) ??
                        negotiatingOffer;
                      setNegotiatingOffer(null);
                      handleAcceptOffer(latest, e);
                    }}
                    className="flex-1 pixel-btn pixel-btn-emerald py-2.5 px-3 text-xs font-bold"
                  >
                    {tr(language, 'Sign Contract', 'เซ็นสัญญา')}
                  </button>
                )}
              </div>
              </div>
            </div>
          </div>,
          document.body,
        ) : null;
      })()}

      <LockerRoomChatModal
        open={showLockerChat}
        language={language}
        player={player}
        world={world}
        onClose={() => setShowLockerChat(false)}
        onUpdateState={(nextPlayer, nextWorld) => onUpdateState(nextPlayer, nextWorld)}
      />

      <CareerScrapbookModal
        open={showScrapbook}
        language={language}
        player={player}
        onClose={() => setShowScrapbook(false)}
      />
    </div>
  );
}
