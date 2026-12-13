import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACCESSORIES_CATALOG,
  EXPANDED_APPEARANCE_LIMITS,
  EXPRESSIONS_CATALOG,
  EYEBROW_STYLES,
  EYE_COLORS_CATALOG,
  EYE_SHAPES,
  FACE_SHAPES,
  FACIAL_HAIRS,
  HAIR_HIGHLIGHTS,
  HAIR_PALETTES_CATALOG,
  HAIR_STYLES,
  KIT_STYLES_CATALOG,
  MARKINGS_CATALOG,
  OFF_PITCH_OUTFITS_CATALOG,
  SKIN_PALETTES_CATALOG,
  WRIST_GEAR_CATALOG,
} from '../data/appearanceCatalog.ts';
import {
  BIRTH_TALENTS_BY_ID,
  BIRTH_TALENTS_CATALOG,
  BIRTH_TALENT_RARITY_LABELS,
  computeTalentModifiers,
  getTalentText,
  resolveBirthTalents,
  rollBirthTalents,
} from '../data/birthTalentsCatalog.ts';
import {
  DREAM_TEAM_CLUB_ID,
  DREAM_TEAM_SQUAD_SPECS,
  DREAM_TEAM_STAFF,
  isDreamTeamClub,
} from '../data/dreamTeamCatalog.ts';
import { GLOBAL_LEAGUE_CATALOG } from '../data/globalClubsCatalog.ts';
import { ACHIEVEMENTS, LIFE_EVENTS } from '../data/eventsAndAchievements.ts';
import {
  ATTRIBUTE_LABELS,
  I18N,
  SQUAD_ROLE_LABELS,
  TACTICAL_STYLE_LABELS,
  enforceThaiBilateralSpacing,
  getAttributeLabel,
  getSquadRoleLabel,
  getTacticalStyleLabel,
  tr,
} from '../data/i18n.ts';
import {
  MUSIC_CATALOG,
  MUSIC_MOOD_LABELS,
  findMusicTrack,
  getAutoMoodPrimaryTrack,
  getTrackTitle,
  getTracksByMood,
} from '../data/musicCatalog.ts';
import { LEGACY_BUCKET_LIST, computeRetirementStatueTier, evaluateLegacyBucketList } from '../data/legacyBucketList.ts';
import {
  SIGNATURE_CATEGORY_LABELS,
  SIGNATURE_MOVES_BY_ID,
  SIGNATURE_MOVES_CATALOG,
  SIGNATURE_RARITY_STYLES,
  buildHighlightSignatureOptions,
  rollStartingSignatureMove,
} from '../data/signatureMovesCatalog.ts';
import {
  TROPHY_BY_ID,
  TROPHY_COMPENDIUM,
  resolveCompetitionMetadata,
  resolveCompetitionTrophyId,
} from '../data/trophyCompendium.ts';
import {
  AGENTS,
  EYE_COLORS,
  HAIR_PALETTES,
  LIFESTYLE_ASSETS,
  NATIONS,
  PLAYSTYLE_TRAITS,
  SKIN_PALETTES,
  TACTICAL_ROLE_ARCHETYPES,
} from '../data/worldCatalog.ts';
import { pixelAudio } from '../engine/audio.ts';
import {
  MAX_BLOCK_ACTIONS,
  MAX_BLOCK_FREE_RESTS,
  MAX_BLOCK_PAID_PHYSIOS,
  MAX_WEEKLY_ACTIONS,
  acceptTransferOffer,
  addHallOfFameEntry,
  advanceThreeWeekBlock,
  advanceWeek,
  applyMatchResult,
  applyTraining,
  createManagerModeFromCareer,
  generateStartingClubOffers,
  generateTransferOffers,
  getAssetEffectiveCost,
  getAttributeXpThreshold,
  getBootRepairCost,
  getEffectivePotentialCeiling,
  getPhysioClinicCost,
  getWeeklyTaxRate,
  grantSignatureMoveUnlock,
  hasPlayableMatchInWeek,
  normalizeLoadedSlot,
  previewNextFixtureAdvance,
  purchaseLifestyleAsset,
  repairMatchBoots,
  resolveFixtureClub,
  resolveLifeEventChoice,
  retirePlayerAndCreateEnding,
  selectStartingClubOffer,
  simulateManagerMatchWeek,
  toggleEquipSignatureMove,
  updateHallOfFameManagerRecord,
} from '../engine/careerEngine.ts';
import { DIFFICULTY_PROFILES, evaluateLegendBadges } from '../engine/difficultyConfig.ts';
import {
  buildInternationalCycleState,
  resolveSeasonWorldCupAndContinentalCycle,
} from '../engine/internationalCycleEngine.ts';
import {
  evolveLivingWorldSeason,
  stepRivalsWeekly,
} from '../engine/rivalsAndHistoryEngine.ts';
import {
  CLUB_FACILITY_META,
  COACHING_LICENSE_ORDER,
  FORMATION_LAYOUTS,
  MANAGER_FORMATIONS,
  acceptManagerJobOffer,
  addressSquadEgo,
  applyPreMatchTeamTalk,
  createManagerCareerWithPath,
  enrollCoachingLicenseCourse,
  finalizeManagerMatch,
  getNextManagerFixture,
  getOwnershipUpgradeCost,
  promoteAcademyWonderkid,
  setManagerTactics,
  toggleSquadStarter,
  upgradeOwnedClubFacility,
} from '../engine/managerCareerEngine.ts';
import {
  applyManagerTouchlineShout,
  createManagerMatchSession,
  createMatchSession,
  deliverManagerMatchTeamTalk,
  getFormationPitchSlots,
  getMatchHalfBadge,
  makeManagerSubstitution,
  resolveHighlightChoice,
  stepMatchMinute,
  switchManagerFormationInMatch,
} from '../engine/matchEngine.ts';
import {
  CURATED_LIFE_EVENTS,
  pickWeeklyLifeEvent,
  resolveEventNarrative,
  resolveInteractiveLifeEvent,
} from '../engine/lifeEventsEngine.ts';
import {
  generateLockerRoomThread,
  recordCareerMemory,
  replyToLockerRoomMessage,
  syncLockerRoomContacts,
} from '../engine/lockerRoomEngine.ts';
import {
  PERSONAL_STORY_EVENTS,
  evaluateEligiblePersonalStories,
} from '../engine/personalStoriesEngine.ts';
import { captureScrapbookMilestone } from '../engine/scrapbookEngine.ts';
import {
  buildOppositionScoutingReport,
  evaluatePrecisionTiming,
  generateHighlightTacticalCue,
  getOffBallCommandImpact,
  getPreMatchAndHalftimeOddsDelta,
} from '../engine/matchTacticsEngine.ts';
import {
  OFF_PITCH_ACTIVITIES,
  SPONSOR_DEALS,
} from '../data/offPitchCatalog.ts';
import {
  applyOffPitchActivity,
  getAvailableOffPitchActivities,
  getAvailableSponsorDeals,
  getForeignLanguageFluency,
  processWeeklyOffPitchEconomy,
  signSponsorDeal,
} from '../engine/offPitchEngine.ts';
import {
  INJURY_CATALOG,
  applyRehabRegimen,
  applySidelinedStudy,
  createStructuredInjury,
  getIntensiveRehabCost,
} from '../engine/rehabEngine.ts';
import { syncSquadRivalry } from '../engine/squadRivalrySystem.ts';
import {
  acceptLoyaltyCounterOffer,
  computeScoutWatchlist,
  evaluateProactivePoachingBids,
  negotiateTransferOffer,
} from '../engine/transferPoachingEngine.ts';
import { runWeeklyGlobalClubAi } from '../engine/worldAiEngine.ts';
import {
  createInitialPlayerState,
  formatCleanClubShortCode,
  generateSeasonFixturesForLeague,
  generateWorldUniverse,
  rollBirthDestiny,
  rollRandomAppearance,
} from '../engine/worldGen.ts';
import type {
  Attributes,
  AppearanceConfig,
  BirthDestiny,
  Club,
  ContinentId,
  Fixture,
  Gender,
  MatchSession,
  PlayerRole,
  PlayerState,
  SaveSlot,
  SettingsState,
  SquadRole,
  TacticalStyle,
  WorldState,
} from '../engine/types.ts';
import { HeroicCutInOverlay } from '../ui/HeroicCutInOverlay.tsx';
import {
  AnimatedNumber,
  PixelFxProvider,
  PixelStatBar,
  StadiumAtmosphere,
} from '../ui/PixelFx.tsx';
import { PixelClubCrest } from '../ui/PixelPortrait.tsx';
import { PixelTrophy } from '../ui/PixelTrophy.tsx';
import { TrophyCabinetPanel } from '../ui/TrophyCabinetPanel.tsx';
import { resolveHeraldicCrest } from '../ui/clubCrestRenderer.tsx';

function testZeroUnicodeEmojis(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const targets = ['src', 'index.html', 'PROGRESS.md', 'MASTER_PROMPT.md'];

  const scanFile = (filePath: string) => {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(
      emojiRegex.test(content),
      false,
      `Unicode emoji detected in ${filePath}`,
    );
  };

  const walkDir = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkDir(full);
      else if (/\.(ts|tsx|css|html|md)$/.test(entry.name)) scanFile(full);
    }
  };

  for (const target of targets) {
    if (!fs.existsSync(target)) continue;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) walkDir(target);
    else scanFile(target);
  }
}

function testThaiBilateralSpacing(): void {
  const sample = enforceThaiBilateralSpacing('ลงเล่นครบ100นัดในลีกTier 1แล้ว');
  assert.equal(sample, 'ลงเล่นครบ 100 นัดในลีก Tier 1 แล้ว');

  const runtimeFormatted = tr('th', 'Season {s} OVR {o}', 'ฤดูกาล{s}พลัง{o}', {
    s: 3,
    o: 82,
  });
  assert.equal(runtimeFormatted, 'ฤดูกาล 3 พลัง 82');

  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  for (const [key, pair] of Object.entries(I18N)) {
    assert.ok(pair.en.length > 0 && pair.th.length > 0, `Missing translation for ${key}`);
    const spaced = enforceThaiBilateralSpacing(pair.th);
    assert.equal(collisionRegex.test(spaced), false, `Spacing collision in I18N.${key}`);
  }

  for (const trait of PLAYSTYLE_TRAITS) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(trait.nameTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(trait.descTh)), false);
  }

  for (const role of Object.keys(TACTICAL_ROLE_ARCHETYPES) as PlayerRole[]) {
    const arch = TACTICAL_ROLE_ARCHETYPES[role];
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(arch.archetypeTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(arch.dutyTh)), false);
  }

  for (const agent of AGENTS) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(agent.nameTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(agent.specialtyTh)), false);
  }

  for (const asset of LIFESTYLE_ASSETS) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(asset.nameTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(asset.descTh)), false);
  }

  for (const evt of LIFE_EVENTS) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(evt.titleTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(evt.bodyTh)), false);
  }

  for (const ach of ACHIEVEMENTS) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(ach.nameTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(ach.descTh)), false);
  }
}

function testEtheriaCatalogAndContent(): void {
  assert.equal(SKIN_PALETTES.length, 12);
  assert.equal(HAIR_PALETTES.length, 42);
  assert.equal(EYE_COLORS.length, 14);
  assert.ok(NATIONS.length >= 20);
  assert.equal(ACHIEVEMENTS.length, 30);

  const roles: PlayerRole[] = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'LB', 'RB', 'CB', 'GK'];
  for (const role of roles) {
    assert.ok(TACTICAL_ROLE_ARCHETYPES[role], `Missing tactical role archetype for ${role}`);
  }

  const eventIds = new Set(LIFE_EVENTS.map((e) => e.id));
  assert.equal(eventIds.has('evt_shady_bribe'), false, 'Shady bribe crime event must not exist');
  assert.ok(eventIds.has('evt_benched_comeback'));
  assert.ok(eventIds.has('evt_tactical_overhaul'));
  assert.ok(eventIds.has('evt_form_drought'));
  assert.ok(eventIds.has('evt_boot_deal'));
  assert.ok(eventIds.has('evt_transfer_rumors'));

  const achIds = new Set(ACHIEVEMENTS.map((a) => a.id));
  assert.ok(achIds.has('ach_playmaker_award'));
  assert.ok(achIds.has('ach_golden_glove'));
  assert.ok(achIds.has('ach_motm_25'));

  const rolledLook = rollRandomAppearance('STUDIO-SEED-1', 'male');
  assert.ok(rolledLook.skinTone >= 0 && rolledLook.skinTone < EXPANDED_APPEARANCE_LIMITS.skinTone);
  assert.ok(rolledLook.hairStyle >= 0 && rolledLook.hairStyle < EXPANDED_APPEARANCE_LIMITS.hairStyle);
  assert.ok(rolledLook.hairColor >= 0 && rolledLook.hairColor < EXPANDED_APPEARANCE_LIMITS.hairColor);
  assert.ok((rolledLook.hairHighlight ?? 0) >= 0 && (rolledLook.hairHighlight ?? 0) < EXPANDED_APPEARANCE_LIMITS.hairHighlight);
  assert.ok((rolledLook.highlightColor ?? 0) >= 0 && (rolledLook.highlightColor ?? 0) < EXPANDED_APPEARANCE_LIMITS.highlightColor);
  assert.ok((rolledLook.faceShape ?? 0) >= 0 && (rolledLook.faceShape ?? 0) < EXPANDED_APPEARANCE_LIMITS.faceShape);
  assert.ok((rolledLook.expression ?? 0) >= 0 && (rolledLook.expression ?? 0) < EXPANDED_APPEARANCE_LIMITS.expression);
  assert.ok((rolledLook.offPitchOutfit ?? 0) >= 0 && (rolledLook.offPitchOutfit ?? 0) < EXPANDED_APPEARANCE_LIMITS.offPitchOutfit);
  assert.ok((rolledLook.wristGear ?? 0) >= 0 && (rolledLook.wristGear ?? 0) < EXPANDED_APPEARANCE_LIMITS.wristGear);
}

function testFateDeterminismAndSimulation(): void {
  const birthA1 = rollBirthDestiny('DESTINY-ALPHA1');
  const birthA2 = rollBirthDestiny('DESTINY-ALPHA1');
  assert.deepEqual(birthA1, birthA2, 'Same seed must produce identical birth destiny');

  const rolledNations = new Set<string>();
  for (let i = 0; i < 30; i++) {
    rolledNations.add(rollBirthDestiny(`DESTINY-REROLL-${i}`).nationId);
  }
  assert.ok(rolledNations.size >= 5, 'Rerolling seeds should span multiple nations');

  // Legacy 7-field appearance backward compatibility
  const legacyAppearance: AppearanceConfig = {
    skinTone: 2,
    hairStyle: 1,
    hairColor: 0,
    facialHair: 0,
    eyebrowStyle: 0,
    eyeShape: 0,
    eyeColor: 0,
  };

  let world = generateWorldUniverse(birthA1.seed, 'female', birthA1);
  let player = createInitialPlayerState({
    name: 'Test Striker',
    gender: 'female',
    preferredPosition: 'FWD',
    appearance: legacyAppearance,
    birth: birthA1,
    world,
  });

  // Training (including new video_analysis drill)
  const trainRes = applyTraining(player, 'shooting');
  player = trainRes.player;
  assert.ok(player.energy < 92, 'Training should consume energy');
  const videoRes = applyTraining(player, 'video_analysis');
  player = videoRes.player;
  assert.ok(player.sharpness >= 50, 'Video analysis drill should sharpen tactical readiness');

  // Play a full match with highlights
  const club = world.clubs[player.contract.clubId]!;
  const firstFix = world.fixtures.find(
    (f) => f.homeClubId === club.id || f.awayClubId === club.id,
  )!;
  let session = createMatchSession({
    fixture: firstFix,
    homeClub: world.clubs[firstFix.homeClubId]!,
    awayClub: world.clubs[firstFix.awayClubId]!,
    player,
    seed: world.seed,
  });
  session = { ...session, phase: 'playing' };

  let safetyTicks = 0;
  let highlightsSolved = 0;
  let prevSeq = session.ballPhysics?.seq ?? 0;
  assert.ok(session.ballPhysics, 'Initial match session must initialize ballPhysics');

  while (session.phase !== 'fulltime' && safetyTicks < 200) {
    safetyTicks += 1;
    const prevX = session.ballX;
    const prevY = session.ballY;
    const wasGoalFinishing =
      session.lastAnimation?.type === 'goal' && session.lastAnimation.timer <= 1;

    session = stepMatchMinute(session, player);
    assert.ok(session.ballPhysics, 'Every match tick must preserve ballPhysics');
    assert.ok(
      session.ballPhysics.seq >= prevSeq,
      'ballPhysics.seq must never decrease',
    );
    prevSeq = session.ballPhysics.seq;

    if (!wasGoalFinishing && session.lastAnimation?.type !== 'goal') {
      const stepDist = Math.hypot(session.ballX - prevX, session.ballY - prevY);
      assert.ok(
        stepDist <= 28,
        `Open-play ball displacement (${stepDist.toFixed(1)}) must remain continuous without teleporting`,
      );
    }

    if (session.phase === 'halftime') {
      session = { ...session, phase: 'playing' };
    }
    if (session.phase === 'highlight' && session.activeHighlight) {
      const opt = session.activeHighlight.options[0]!;
      const hlUser = session.entities.find((e) => e.isUser);
      const res = resolveHighlightChoice(session, opt.action, world.seed);
      session = res.nextSession;
      assert.ok(session.ballPhysics && session.ballPhysics.seq > prevSeq);
      assert.ok(
        Number.isFinite(session.ballPhysics.vx) &&
          Number.isFinite(session.ballPhysics.vy) &&
          Number.isFinite(session.ballPhysics.vz),
        'Highlight resolution must compute finite 3D ball velocity',
      );
      if (hlUser && hlUser.role !== 'GK' && session.lastAnimation && res.outcome !== 'miss') {
        assert.ok(
          Math.abs(session.lastAnimation.startX - hlUser.x) < 0.01 &&
            Math.abs(session.lastAnimation.startY - hlUser.y) < 0.01,
          'Highlight ball trajectory must launch from user entity position',
        );
      }
      prevSeq = session.ballPhysics.seq;
      highlightsSolved += 1;
    }
  }
  assert.equal(session.phase, 'fulltime', 'Match must reach fulltime');
  assert.ok(highlightsSolved >= 2, 'Match should trigger interactive highlight moments');

  const postMatch = applyMatchResult(player, world, session);
  player = postMatch.player;
  world = postMatch.world;
  assert.equal(player.careerAppearances, 1);

  // Transfers & Life Events & Assets
  const offers = generateTransferOffers(player, world);
  assert.ok(offers.length >= 2, 'Transfer market should generate club offers');
  const xferRes = acceptTransferOffer(player, world, offers[0]!);
  player = xferRes.player;
  world = xferRes.world;
  assert.equal(player.clubsPlayedCount, 2);

  player = resolveLifeEventChoice(player, LIFE_EVENTS[0]!.choices[0]!);
  player = purchaseLifestyleAsset(
    { ...player, money: 50000 },
    LIFESTYLE_ASSETS[0]!.id,
  );
  assert.ok(player.ownedAssetIds.includes(LIFESTYLE_ASSETS[0]!.id));

  // Advance through end of season
  for (let w = world.week; w <= 40; w++) {
    const step = advanceWeek(player, world);
    player = step.player;
    world = step.world;
  }
  assert.equal(world.season, 2, 'Advancing past week 40 should roll over to Season 2');
  assert.equal(player.age, 18, 'Player age should increment on new season');

  // Serialization & backward-compatible normalization round-trip
  const slot: SaveSlot = {
    slotId: 'test_slot',
    updatedAt: new Date().toISOString(),
    player,
    world,
    managerMode: null,
  };
  const roundTrip = normalizeLoadedSlot(JSON.parse(JSON.stringify(slot)) as SaveSlot);
  assert.equal(roundTrip.player.name, 'Test Striker');
  assert.equal(roundTrip.world.season, 2);
  assert.equal(roundTrip.player.appearance.faceShape, 0);
  assert.equal(roundTrip.player.appearance.kitStyle, 0);

  // Retirement & Manager Mode
  const retired = retirePlayerAndCreateEnding(player, world);
  assert.ok(retired.player.retired && retired.player.ending !== null);
  const mgr = createManagerModeFromCareer(retired.player, world);
  const mgrMatch = simulateManagerMatchWeek(mgr, world);
  assert.equal(
    mgrMatch.manager.wins + mgrMatch.manager.draws + mgrMatch.manager.losses,
    1,
  );
}

function testUiFxAndMotionModules(): void {
  assert.equal(typeof PixelFxProvider, 'function');
  assert.equal(typeof StadiumAtmosphere, 'function');
  assert.equal(typeof AnimatedNumber, 'function');
  assert.equal(typeof PixelStatBar, 'function');

  const cssContent = fs.readFileSync('src/index.css', 'utf8');
  assert.ok(cssContent.includes('pixel-panel-gold'));
  assert.ok(cssContent.includes('pixel-panel-emerald'));
  assert.ok(cssContent.includes('pixel-panel-ivory'));
  assert.ok(cssContent.includes('pixel-btn-emerald'));
  assert.ok(cssContent.includes('pixel-btn-gold'));
  assert.ok(cssContent.includes('pixel-btn-sapphire'));
  assert.ok(cssContent.includes('pixel-btn-slate'));
  assert.ok(cssContent.includes('pixel-btn-crimson'));
  assert.ok(cssContent.includes('pixel-ripple-expand'));
  assert.ok(cssContent.includes('pixel-ticker-track'));
  assert.ok(cssContent.includes('animate-tab-glow'));
  assert.ok(cssContent.includes('pixel-spark-fly'));
  assert.ok(cssContent.includes('reduced-motion'));

  const portraitSrc = fs.readFileSync('src/ui/PixelPortrait.tsx', 'utf8');
  assert.ok(portraitSrc.includes('viewBox="0 0 64 64"'), 'PixelPortrait must use 64x64 grid');

  const matchSrc = fs.readFileSync('src/engine/matchEngine.ts', 'utf8');
  assert.ok(matchSrc.includes('possessionTeam'), 'Match engine must track team possession');
  assert.ok(matchSrc.includes('carrierId'), 'Match engine must track active ball carrier');
  assert.ok(matchSrc.includes('actionState'), 'Match engine must compute player action states');
  assert.ok(matchSrc.includes('buildBallPhysics'), 'Match engine must compute continuous ballPhysics');
  assert.ok(matchSrc.includes('headingX'), 'Match engine must compute 8-direction heading vectors');
  assert.ok(matchSrc.includes('setPieceType'), 'Match engine must track set pieces');
  assert.ok(matchSrc.includes("'throw_in'") && matchSrc.includes("'corner'"), 'Match engine must support throw-ins and corners');
  assert.ok(matchSrc.includes("'interception'"), 'Match engine must support live pass interceptions');
  assert.ok(matchSrc.includes("'post_rebound'"), 'Match engine must support goalpost ricochets');

  const pitchSrc = fs.readFileSync('src/ui/PitchCanvas.tsx', 'utf8');
  assert.ok(pitchSrc.includes('hoveredAction'), 'PitchCanvas must preview hovered highlight trajectory');
  assert.ok(pitchSrc.includes('paused'), 'PitchCanvas must freeze cleanly when paused');
  assert.ok(pitchSrc.includes('drawGoal3D'), 'PitchCanvas must render 3D goalposts and net waves');
  assert.ok(pitchSrc.includes("'crouch'") && pitchSrc.includes("'catch'"), 'PitchCanvas must render GK crouch and catch poses');
  assert.ok(pitchSrc.includes('particlesRef'), 'PitchCanvas must emit turf and post spark particles');

  const matchPageSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  assert.ok(matchPageSrc.includes('handleSkipToEnd'), 'MatchPage must include Skip to End control');
  assert.ok(matchPageSrc.includes('pauseMatch'), 'MatchPage must include Pause/Resume control');
  assert.ok(matchPageSrc.includes('createPortal'), 'MatchPage must portal decision modals cleanly');
  assert.ok(matchPageSrc.includes('sticky top-1'), 'MatchPage top scoreboard must stay sticky');
  assert.ok(matchPageSrc.includes('min-w-0'), 'MatchPage HUD columns must enforce min-w-0 containment');
  assert.ok(
    matchPageSrc.includes('sessionRef') && matchPageSrc.includes('[isSimulationActive, matchSpeed]'),
    'MatchPage simulation timer must use stable refs so tactic clicks do not reset the interval',
  );
  const hlSectionIdx = matchPageSrc.lastIndexOf("session.phase === 'highlight'");
  const ftSectionIdx = matchPageSrc.lastIndexOf("session.phase === 'fulltime'");
  const hlBlock = matchPageSrc.slice(hlSectionIdx, ftSectionIdx);
  assert.ok(
    hlBlock.includes('fixed inset-0') && hlBlock.includes('z-[60]'),
    'Key Highlight UI must render via dead-center viewport portal at z-[60]',
  );

  const settingsSample: SettingsState = {
    language: 'th',
    thaiFont: 'chakra',
    uiScale: 100,
    autoFit: true,
    bgmVolume: 0.35,
    sfxVolume: 0.65,
    bgmMuted: false,
    sfxMuted: false,
    matchSpeed: 1,
    reducedMotion: true,
  };
  assert.equal(settingsSample.reducedMotion, true);
}

function testHeroicCutInAndMatchBugfixes(): void {
  assert.equal(typeof HeroicCutInOverlay, 'function');

  // 1. Match Half Status Badges (1'-45+' = First Half, 46'-90+' = Second Half)
  assert.equal(getMatchHalfBadge(0, 'pre_match').code, 'PRE');
  assert.equal(getMatchHalfBadge(1, 'playing').code, '1H');
  assert.equal(getMatchHalfBadge(1, 'playing').th, 'ครึ่งแรก');
  assert.equal(getMatchHalfBadge(45, 'playing').code, '1H');
  assert.equal(getMatchHalfBadge(45, 'playing').th, 'ครึ่งแรก');
  assert.equal(getMatchHalfBadge(45, 'halftime').code, 'HT');
  assert.equal(getMatchHalfBadge(45, 'halftime').th, 'พักครึ่ง');
  assert.equal(getMatchHalfBadge(46, 'playing').code, '2H');
  assert.equal(getMatchHalfBadge(46, 'playing').th, 'ครึ่งหลัง');
  assert.equal(getMatchHalfBadge(93, 'playing').code, '2H');
  assert.equal(getMatchHalfBadge(93, 'playing').th, 'ครึ่งหลัง');
  assert.equal(getMatchHalfBadge(93, 'fulltime').code, 'FT');

  // 2. Authentic Regional Club Names (Zero numbered placeholders like Youth 1 / United 8)
  for (let i = 0; i < 12; i++) {
    const birth = rollBirthDestiny(`CLUB-NAMING-${i}`);
    const world = generateWorldUniverse(birth.seed, 'male', birth);
    for (const club of Object.values(world.clubs)) {
      assert.equal(
        /\s\d+$/.test(club.name),
        false,
        `Club "${club.name}" must not end with a raw numbered placeholder`,
      );
      assert.equal(club.name.includes('Youth 1'), false);
      assert.equal(club.name.includes('Youth 8'), false);
    }
  }

  // 3. CreatePlayerPage has zero ??? placeholders & MatchEngine banners cleaned up
  const createSrc = fs.readFileSync('src/ui/pages/CreatePlayerPage.tsx', 'utf8');
  assert.equal(createSrc.includes('???'), false, 'CreatePlayerPage must not contain raw ??? placeholders');

  const cutInSrc = fs.readFileSync('src/ui/HeroicCutInOverlay.tsx', 'utf8');
  assert.ok(cutInSrc.includes('player.appearance'), 'HeroicCutInOverlay must sync with player.appearance');
  assert.ok(cutInSrc.includes('club.primaryColor') && cutInSrc.includes('club.secondaryColor'), 'HeroicCutInOverlay must sync with active club kit colors');
  assert.ok(cutInSrc.includes('SKIN_PALETTES') && cutInSrc.includes('HAIR_PALETTES') && cutInSrc.includes('EYE_COLORS'));
  assert.ok(cutInSrc.includes('shapeRendering="crispEdges"'));

  const pitchSrc = fs.readFileSync('src/ui/PitchCanvas.tsx', 'utf8');
  assert.ok(pitchSrc.includes('camRef') && pitchSrc.includes('cameraMode'), 'PitchCanvas must implement dynamic broadcast camera zoom/pan');
  assert.ok(pitchSrc.includes('isFacingBack') && pitchSrc.includes('isSideView'), 'PitchCanvas must render 8-directional player orientation');

  // 4. Player-Only Heroic Cut-In Triggers (goals, assists, GK saves ONLY—never AI teammates/opponents)
  const birth = rollBirthDestiny('HERO-CUTIN-SEED-9');
  const world = generateWorldUniverse(birth.seed, 'male', birth);
  const attacker = createInitialPlayerState({
    name: 'Hero Striker',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('HERO-LOOK', 'male'),
    birth,
    world,
  });
  const boostedAttacker = {
    ...attacker,
    attributes: {
      ...attacker.attributes,
      finishing: 99,
      composure: 99,
      shotPower: 99,
      shortPassing: 99,
      vision: 99,
    },
  };
  const club = world.clubs[boostedAttacker.contract.clubId]!;
  const fix = world.fixtures.find((f) => f.homeClubId === club.id || f.awayClubId === club.id)!;
  const baseSess = createMatchSession({
    fixture: fix,
    homeClub: world.clubs[fix.homeClubId]!,
    awayClub: world.clubs[fix.awayClubId]!,
    player: boostedAttacker,
    seed: world.seed,
  });

  // Verify background AI steps never emit heroicCutIn even if AI scores
  let bgTick: MatchSession = { ...baseSess, phase: 'playing' };
  for (let m = 1; m <= 40; m++) {
    bgTick = stepMatchMinute({ ...bgTick, highlightsRemaining: [] }, boostedAttacker);
    assert.equal(bgTick.pendingHeroicCutIn ?? null, null, 'Background AI ticks must never trigger Heroic Cut-In');
    if (bgTick.phase === 'halftime') bgTick = { ...bgTick, phase: 'playing' };
  }

  // Trigger guaranteed player goal and verify player_goal cut-in
  const goalHighlightSession = {
    ...baseSess,
    phase: 'highlight' as const,
    activeHighlight: {
      id: 'hl_test_goal',
      minute: 22,
      scenario: 'one_on_one' as const,
      titleEn: 'Breakaway',
      titleTh: 'หลุดเดี่ยว',
      promptEn: '1v1',
      promptTh: 'ดวลเดี่ยว',
      defenderPressure: 10,
      options: [
        {
          action: 'finesse_shot' as const,
          labelEn: 'Finesse',
          labelTh: 'ปั่นโค้ง',
          descEn: 'Aim corner',
          descTh: 'เสียบมุม',
          successOdds: 100,
          riskLevel: 'low' as const,
        },
        {
          action: 'power_shot' as const,
          labelEn: 'Power',
          labelTh: 'ยิงเต็มข้อ',
          descEn: 'Blast it',
          descTh: 'ซัดเต็มแรง',
          successOdds: 0,
          riskLevel: 'high' as const,
        },
      ],
    },
  };

  const goalRes = resolveHighlightChoice(goalHighlightSession, 'finesse_shot', 'HERO-G');
  assert.equal(goalRes.outcome, 'goal');
  assert.equal(goalRes.heroicCutIn?.kind, 'player_goal');
  assert.equal(goalRes.heroicCutIn?.isUserHero, true);
  assert.equal(goalRes.nextSession.pendingHeroicCutIn?.kind, 'player_goal');

  // Missed shot must NOT trigger Heroic Cut-In
  const missRes = resolveHighlightChoice(goalHighlightSession, 'power_shot', 'HERO-M');
  assert.notEqual(missRes.outcome, 'goal');
  assert.equal(missRes.heroicCutIn, null);
  assert.equal(missRes.nextSession.pendingHeroicCutIn, null);

  // Check assist cut-in trigger
  let foundAssist = false;
  for (let s = 0; s < 25 && !foundAssist; s++) {
    const astSess = {
      ...goalHighlightSession,
      activeHighlight: {
        ...goalHighlightSession.activeHighlight,
        id: `hl_ast_${s}`,
        options: [
          {
            action: 'layoff_pass' as const,
            labelEn: 'Square Pass',
            labelTh: 'จ่ายถวายพาน',
            descEn: 'Tap across',
            descTh: 'จ่ายให้เพื่อนยิง',
            successOdds: 100,
            riskLevel: 'low' as const,
          },
        ],
      },
    };
    const astRes = resolveHighlightChoice(astSess, 'layoff_pass', `AST-${s}`);
    if (astRes.outcome === 'goal') {
      assert.equal(astRes.heroicCutIn?.kind, 'player_assist');
      assert.equal(astRes.heroicCutIn?.isUserHero, true);
      foundAssist = true;
    } else {
      assert.equal(astRes.heroicCutIn, null);
    }
  }
  assert.ok(foundAssist, 'Successful decisive assist leading to goal must trigger player_assist cut-in');

  // Check GK heroic save cut-in vs conceded shot
  const gkSaveSess = {
    ...goalHighlightSession,
    activeHighlight: {
      ...goalHighlightSession.activeHighlight,
      id: 'hl_gk_save',
      scenario: 'gk_penalty_faceoff' as const,
      options: [
        {
          action: 'gk_reflex_parry' as const,
          labelEn: 'Reflex Parry',
          labelTh: 'ปัดบอลด้วยปฏิกิริยา',
          descEn: 'Save',
          descTh: 'เซฟลูกยิง',
          successOdds: 100,
          riskLevel: 'low' as const,
        },
        {
          action: 'gk_dive_left' as const,
          labelEn: 'Dive Left',
          labelTh: 'พุ่งปัดซ้าย',
          descEn: 'Dive',
          descTh: 'พุ่งซ้าย',
          successOdds: 0,
          riskLevel: 'medium' as const,
        },
      ],
    },
  };
  const saveRes = resolveHighlightChoice(gkSaveSess, 'gk_reflex_parry', 'GK-S');
  assert.equal(saveRes.outcome, 'saved');
  assert.equal(saveRes.heroicCutIn?.kind, 'player_save');
  assert.equal(saveRes.heroicCutIn?.isUserHero, true);

  const concedeRes = resolveHighlightChoice(gkSaveSess, 'gk_dive_left', 'GK-F');
  assert.equal(concedeRes.outcome, 'miss');
  assert.equal(concedeRes.heroicCutIn, null);

  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;
  for (const evt of [goalRes.heroicCutIn, saveRes.heroicCutIn]) {
    assert.ok(evt);
    assert.equal(collisionRegex.test(evt.bannerTh), false);
    assert.equal(collisionRegex.test(evt.subtitleTh), false);
  }
}

function testGlobalCatalogAndLeaguesExpansion(): void {
  assert.equal(typeof PixelClubCrest, 'function');
  assert.ok(NATIONS.length >= 32, `Expected >= 32 nations, got ${NATIONS.length}`);

  const continents = new Set<ContinentId>(
    NATIONS.map((n) => n.continent).filter((c): c is ContinentId => Boolean(c)),
  );
  for (const cont of [
    'europe',
    'south_america',
    'asia',
    'north_america',
    'africa',
    'oceania',
  ] as ContinentId[]) {
    assert.ok(continents.has(cont), `Missing continent ${cont}`);
  }

  assert.ok(
    GLOBAL_LEAGUE_CATALOG.length >= 38,
    `Expected >= 38 curated leagues, got ${GLOBAL_LEAGUE_CATALOG.length}`,
  );

  const curatedClubsTotal = GLOBAL_LEAGUE_CATALOG.reduce((sum, lg) => sum + lg.clubs.length, 0);
  assert.ok(
    curatedClubsTotal >= 400,
    `Expected >= 400 curated clubs, got ${curatedClubsTotal}`,
  );

  // Strict 100% copyright/trademark safety scan across all leagues, clubs, and stadiums
  const bannedTrademarkRegex =
    /\b(Manchester United|Manchester City|Real Madrid|FC Barcelona|Liverpool FC|Arsenal FC|Chelsea FC|Tottenham Hotspur|Bayern Munich|Borussia Dortmund|Paris Saint-Germain|Juventus|AC Milan|Inter Milan|FIFA|UEFA|CONMEBOL|CONCACAF|AFC Champions|Premier League|La Liga|Bundesliga|Serie A|Ligue 1|Old Trafford|Anfield|Camp Nou|Santiago Bernabeu|Allianz Arena|San Siro|Wembley|Maracana|Thai League|Muangthong|Buriram United|BG Pathum|Port FC|Chonburi FC)\b/i;

  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  for (const n of NATIONS) {
    assert.equal(emojiRegex.test(n.nameTh), false);
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(n.nameTh)),
      false,
      `Thai spacing collision in Nation ${n.id}: ${n.nameTh}`,
    );
  }

  const codesByNation = new Map<string, Set<string>>();
  for (const lg of GLOBAL_LEAGUE_CATALOG) {
    const set = codesByNation.get(lg.nationId) ?? new Set<string>();
    for (const cl of lg.clubs) {
      assert.equal(
        set.has(cl.code),
        false,
        `Duplicate club code ${cl.code} in nation ${lg.nationId}`,
      );
      set.add(cl.code);
    }
    codesByNation.set(lg.nationId, set);
  }

  for (const lg of GLOBAL_LEAGUE_CATALOG) {
    assert.equal(bannedTrademarkRegex.test(lg.nameEn), false, `Trademark in league: ${lg.nameEn}`);
    assert.equal(emojiRegex.test(lg.nameTh), false);
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(lg.nameTh)),
      false,
      `Thai spacing collision in league ${lg.id}: ${lg.nameTh}`,
    );

    const nationCodes = codesByNation.get(lg.nationId)!;
    for (const cl of lg.clubs) {
      assert.equal(bannedTrademarkRegex.test(cl.nameEn), false, `Trademark in club: ${cl.nameEn}`);
      assert.equal(
        bannedTrademarkRegex.test(cl.stadiumEn),
        false,
        `Trademark in stadium: ${cl.stadiumEn}`,
      );
      assert.ok(cl.capacity >= 300, `Invalid stadium capacity for ${cl.nameEn}`);
      assert.ok(cl.kitPattern.length > 0 && cl.crest.shape.length > 0);
      if (cl.rivalCode) {
        assert.ok(
          nationCodes.has(cl.rivalCode),
          `Dangling rivalCode ${cl.rivalCode} for ${cl.code} in ${lg.nationId}`,
        );
      }
      assert.equal(emojiRegex.test(cl.nameTh), false);
      assert.equal(emojiRegex.test(cl.stadiumTh), false);
      assert.equal(
        collisionRegex.test(enforceThaiBilateralSpacing(cl.nameTh)),
        false,
        `Thai spacing collision in club ${cl.code}: ${cl.nameTh}`,
      );
      assert.equal(
        collisionRegex.test(enforceThaiBilateralSpacing(cl.stadiumTh)),
        false,
        `Thai spacing collision in stadium ${cl.code}: ${cl.stadiumTh}`,
      );
    }
  }

  // World generation instantiates all 38+ leagues and 400+ clubs cleanly
  const birth = rollBirthDestiny('GLOBAL-EXPANSION-SEED-42');
  let world = generateWorldUniverse(birth.seed, 'male', birth);
  assert.ok(world.leagues.length >= 38, `World leagues count ${world.leagues.length} < 38`);
  assert.ok(Object.keys(world.clubs).length >= 400, `World clubs count < 400`);

  let player = createInitialPlayerState({
    name: 'Global Wonderkid',
    gender: 'male',
    preferredPosition: 'CM',
    appearance: rollRandomAppearance('GLOBAL-LOOK-42', 'male'),
    birth,
    world,
  });

  // National team club resolver works dynamically for any nation
  const natHome = resolveFixtureClub(`nat_${birth.nationId}`, world);
  const natAway = resolveFixtureClub('nat_bra', world);
  assert.ok(natHome.name.includes('National XI'));
  assert.ok(natHome.stadiumCapacity >= 40000);
  assert.equal(natAway.nationId, 'bra');

  // Verify international tournament fixtures are generated in season calendar
  const intlFixtures = world.fixtures.filter((f) => f.isNationalTeam);
  assert.ok(intlFixtures.length >= 2, 'Expected national team fixtures in season calendar');

  const sampleNatSess = createMatchSession({
    fixture: intlFixtures[0]!,
    homeClub: resolveFixtureClub(intlFixtures[0]!.homeClubId, world),
    awayClub: resolveFixtureClub(intlFixtures[0]!.awayClubId, world),
    player: { ...player, nationalTeamCapped: true },
    seed: world.seed,
  });
  assert.equal(sampleNatSess.fixture.isNationalTeam, true);
  assert.ok(sampleNatSess.homeClub.stadiumCapacity >= 40000);

  // Parallel global standings simulation updates non-user leagues as weeks advance
  const step5 = advanceWeek(player, world);
  player = step5.player;
  world = step5.world;
  const engT1AfterWeek1 = world.leagues.find((l) => l.id === 'lg_eng_t1');
  assert.ok(engT1AfterWeek1 && engT1AfterWeek1.standings.some((r) => r.played > 0));

  // Verify Multi-Division Promotion & Relegation on season transition
  const t1ClubIdsBefore = [...(world.leagues.find((l) => l.id === 'lg_eng_t1')!.clubIds)];
  const t2ClubIdsBefore = [...(world.leagues.find((l) => l.id === 'lg_eng_t2')!.clubIds)];
  let sWorld = world;
  let sPlayer = player;
  for (let w = sWorld.week; w <= 40; w++) {
    const res = advanceWeek(sPlayer, sWorld);
    sPlayer = res.player;
    sWorld = res.world;
  }
  assert.equal(sWorld.season, world.season + 1);
  const t1ClubIdsAfter = new Set(sWorld.leagues.find((l) => l.id === 'lg_eng_t1')!.clubIds);
  const t2ClubIdsAfter = new Set(sWorld.leagues.find((l) => l.id === 'lg_eng_t2')!.clubIds);
  const movedUp = t2ClubIdsBefore.filter((id) => t1ClubIdsAfter.has(id));
  const movedDown = t1ClubIdsBefore.filter((id) => t2ClubIdsAfter.has(id));
  assert.equal(movedUp.length, 2, 'Exactly 2 clubs should promote from England T2 to T1');
  assert.equal(movedDown.length, 2, 'Exactly 2 clubs should relegate from England T1 to T2');

  // Legacy save backward-compatibility migration check (clubs stripped of new fields)
  const sampleClub = Object.values(world.clubs)[0]!;
  const legacyClub = { ...sampleClub } as Partial<Club>;
  delete legacyClub.crest;
  delete legacyClub.kitPattern;
  delete legacyClub.continent;
  delete legacyClub.nameTh;
  delete legacyClub.stadiumNameTh;
  delete legacyClub.ambition;

  const legacySlot: SaveSlot = {
    slotId: 'legacy_backfill_test',
    updatedAt: new Date().toISOString(),
    player,
    world: {
      ...world,
      clubs: { ...world.clubs, [sampleClub.id]: legacyClub as Club },
    },
    managerMode: null,
  };
  const migrated = normalizeLoadedSlot(legacySlot);
  const migratedClub = migrated.world.clubs[sampleClub.id]!;
  assert.ok(migratedClub.crest && migratedClub.crest.shape);
  assert.ok(migratedClub.kitPattern);
  assert.ok(migratedClub.continent);
  assert.ok(migratedClub.nameTh && migratedClub.stadiumNameTh);
  assert.ok(typeof migratedClub.ambition === 'number');
}

function testAuditHardeningAndLocalization(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. All 22 attributes + energy, 5 tactical styles, and 5 squad roles are localized cleanly
  const expectedAttrs: (keyof Attributes | 'energy')[] = [
    'acceleration',
    'sprintSpeed',
    'finishing',
    'shotPower',
    'longShots',
    'shortPassing',
    'vision',
    'crossing',
    'dribbling',
    'ballControl',
    'tackling',
    'marking',
    'heading',
    'stamina',
    'strength',
    'agility',
    'composure',
    'workRate',
    'positioning',
    'reflexes',
    'handling',
    'distribution',
    'energy',
  ];
  for (const attr of expectedAttrs) {
    const pair = ATTRIBUTE_LABELS[attr];
    assert.ok(pair && pair.en.length > 0 && pair.th.length > 0, `Missing attribute label for ${attr}`);
    const enLabel = getAttributeLabel(attr, 'en');
    const thLabel = getAttributeLabel(attr, 'th');
    assert.notEqual(enLabel, attr);
    assert.notEqual(thLabel, attr);
    assert.equal(emojiRegex.test(thLabel), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(thLabel)), false);
  }

  for (const style of ['gegenpress', 'counter', 'tiki_taka', 'low_block', 'wing_play'] as TacticalStyle[]) {
    const pair = TACTICAL_STYLE_LABELS[style];
    assert.ok(pair && pair.en.length > 0 && pair.th.length > 0);
    const thLabel = getTacticalStyleLabel(style, 'th');
    assert.equal(emojiRegex.test(thLabel), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(thLabel)), false);
  }

  for (const role of ['prospect', 'rotation', 'starter', 'key_star', 'captain'] as SquadRole[]) {
    const pair = SQUAD_ROLE_LABELS[role];
    assert.ok(pair && pair.en.length > 0 && pair.th.length > 0);
    const thLabel = getSquadRoleLabel(role, 'th');
    assert.equal(emojiRegex.test(thLabel), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(thLabel)), false);
  }

  // 2. normalizeLoadedSlot repairs NaN values, negative appearance indices, and malformed arrays
  const birth = rollBirthDestiny('AUDIT-HARDENING-SEED-1');
  const world = generateWorldUniverse(birth.seed, 'male', birth);
  const player = createInitialPlayerState({
    name: 'Hardening Tester',
    gender: 'male',
    preferredPosition: 'CM',
    appearance: {
      skinTone: -5,
      hairStyle: 99,
      hairColor: Number.NaN,
      facialHair: -2,
      eyebrowStyle: 12,
      eyeShape: -1,
      eyeColor: 40,
      faceShape: -3,
      marking: 99,
      accessory: -7,
      kitStyle: 88,
    },
    birth,
    world,
  });

  const corruptedSlot = {
    slotId: 'corrupted_audit_slot',
    updatedAt: '',
    player: {
      ...player,
      age: Number.NaN,
      ovr: Number.POSITIVE_INFINITY,
      energy: -50,
      morale: 999,
      sharpness: Number.NaN,
      money: Number.NaN,
      careerAppearances: -3,
      trophiesWon: 'broken' as unknown as string[],
      ownedAssetIds: null as unknown as string[],
      attributes: {
        ...player.attributes,
        finishing: Number.NaN,
        stamina: 250,
      },
    },
    world,
    managerMode: null,
  } as unknown as SaveSlot;

  const repaired = normalizeLoadedSlot(corruptedSlot);
  assert.ok(Number.isFinite(repaired.player.age) && repaired.player.age >= 15);
  assert.ok(Number.isFinite(repaired.player.ovr) && repaired.player.ovr >= 30 && repaired.player.ovr <= 99);
  assert.ok(repaired.player.energy >= 0 && repaired.player.energy <= 100);
  assert.ok(repaired.player.morale >= 0 && repaired.player.morale <= 100);
  assert.ok(Number.isFinite(repaired.player.sharpness));
  assert.ok(Number.isFinite(repaired.player.money));
  assert.ok(repaired.player.careerAppearances >= 0);
  assert.ok(Array.isArray(repaired.player.trophiesWon));
  assert.ok(Array.isArray(repaired.player.ownedAssetIds));
  assert.ok(Number.isFinite(repaired.player.attributes.finishing));
  assert.ok(repaired.player.attributes.stamina <= 99);
  assert.ok(repaired.player.appearance.skinTone >= 0 && repaired.player.appearance.skinTone < EXPANDED_APPEARANCE_LIMITS.skinTone);
  assert.ok(repaired.player.appearance.hairStyle >= 0 && repaired.player.appearance.hairStyle < EXPANDED_APPEARANCE_LIMITS.hairStyle);
  assert.ok(repaired.player.appearance.hairColor >= 0 && repaired.player.appearance.hairColor < EXPANDED_APPEARANCE_LIMITS.hairColor);
  assert.ok((repaired.player.appearance.offPitchOutfit ?? 0) >= 0 && (repaired.player.appearance.offPitchOutfit ?? 0) < EXPANDED_APPEARANCE_LIMITS.offPitchOutfit);

  // 3. applyMatchResult sanitizes NaN match stats and resolves missing clubs safely
  const club = resolveFixtureClub(repaired.player.contract.clubId, repaired.world);
  const firstFix = repaired.world.fixtures.find(
    (f) => f.homeClubId === club.id || f.awayClubId === club.id,
  )!;
  const sess = createMatchSession({
    fixture: firstFix,
    homeClub: resolveFixtureClub(firstFix.homeClubId, repaired.world),
    awayClub: resolveFixtureClub(firstFix.awayClubId, repaired.world),
    player: repaired.player,
    seed: repaired.world.seed,
  });
  const nanSession: MatchSession = {
    ...sess,
    phase: 'fulltime',
    homeGoals: Number.NaN,
    awayGoals: 1,
    playerGoals: Number.NaN,
    playerAssists: 1,
    playerSaves: Number.NaN,
    playerRating: Number.NaN,
    playerStamina: Number.NaN,
    distanceKm: Number.NaN,
  };
  const applied = applyMatchResult(repaired.player, repaired.world, nanSession);
  assert.ok(Number.isFinite(applied.player.careerGoals));
  assert.ok(Number.isFinite(applied.player.energy));
  assert.ok(Number.isFinite(applied.player.money));

  const missingClubFallback = resolveFixtureClub('non_existent_club_id_999', repaired.world);
  assert.ok(missingClubFallback.id.length > 0 && missingClubFallback.name.length > 0);
  const emptyClubsFallback = resolveFixtureClub('non_existent_club_id_999', {
    ...repaired.world,
    clubs: {},
  });
  assert.equal(emptyClubsFallback.id, 'non_existent_club_id_999');
  assert.equal(emptyClubsFallback.name, 'Independent FC');

  // 4. Empty opponent pool & missing club guard in manager simulation / retirement / transfer
  const singleClubId = club.id;
  const sparseWorld = {
    ...repaired.world,
    clubs: { [singleClubId]: club },
  };
  const mgrFromSparse = createManagerModeFromCareer(repaired.player, sparseWorld);
  const simSparse = simulateManagerMatchWeek(mgrFromSparse, sparseWorld);
  assert.equal(simSparse.manager.wins + simSparse.manager.draws + simSparse.manager.losses, 1);
  assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(simSparse.summaryTh)), false);

  const retiredSparse = retirePlayerAndCreateEnding(repaired.player, sparseWorld);
  assert.ok(retiredSparse.player.retired && retiredSparse.player.ending !== null);

  // 5. UI source regression checks for raw template leaks
  const careerHubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  assert.equal(careerHubSrc.includes('({statKey})'), false, 'Raw statKey interpolation must not exist');
  assert.ok(careerHubSrc.includes('ชื่อเสียง ${ag.minReputation}'), 'Agent fame requirement must be localized in Thai');
  assert.ok(careerHubSrc.includes('getAttributeLabel('), 'CareerHubPage must use getAttributeLabel');
  assert.ok(careerHubSrc.includes('getSquadRoleLabel('), 'CareerHubPage must use getSquadRoleLabel');
  assert.equal(careerHubSrc.includes('Role: {offer.squadRole}'), false, 'Raw squadRole label must use getSquadRoleLabel');
  assert.equal(careerHubSrc.includes('styleLabels'), false, 'CareerHubPage must use shared getTacticalStyleLabel');

  const hallSrc = fs.readFileSync('src/ui/pages/HallOfFamePage.tsx', 'utf8');
  assert.ok(hallSrc.includes('นัด ·') && hallSrc.includes('ถ้วยแชมป์'), 'HallOfFamePage must localize Apps/G/Trophies labels in Thai');
}

function testProgressionBalanceOverhaul(): void {
  assert.equal(MAX_WEEKLY_ACTIONS, 9);
  assert.equal(MAX_BLOCK_ACTIONS, 9);
  assert.equal(MAX_BLOCK_FREE_RESTS, 3);
  assert.equal(MAX_BLOCK_PAID_PHYSIOS, 3);
  assert.equal(getAttributeXpThreshold(60), 100);
  assert.equal(getAttributeXpThreshold(70), 240);
  assert.equal(getAttributeXpThreshold(80), 520);
  assert.equal(getAttributeXpThreshold(90), 950);

  assert.equal(getWeeklyTaxRate(500), 0.06);
  assert.equal(getWeeklyTaxRate(3000), 0.12);
  assert.equal(getWeeklyTaxRate(10000), 0.18);
  assert.equal(getWeeklyTaxRate(30000), 0.24);

  const birth = rollBirthDestiny('BALANCE-OVERHAUL-SEED-7');
  let world = generateWorldUniverse(birth.seed, 'male', birth);
  let player = createInitialPlayerState({
    name: 'Balanced Prospect',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('BAL-LOOK', 'male'),
    birth,
    world,
  });
  const club = world.clubs[player.contract.clubId]!;
  assert.ok(
    player.weeklyActionsRemaining === 3 ||
      player.weeklyActionsRemaining === 6 ||
      player.weeklyActionsRemaining === 9,
  );
  assert.equal(player.weeklyActionsRemaining, player.allocatedBlockActions);
  assert.equal(player.weeklyFreeRestsUsed, 0);
  assert.equal(player.weeklyPaidPhysiosUsed, 0);
  assert.equal(player.weeklyFreeRestUsed, false);
  assert.equal(player.weeklyPaidPhysioUsed, false);
  assert.equal(player.bootDurability, 100);

  // 1. Free rest cap (3/block, +20 energy, costs 0 AP!) + Paid Physio Clinic cap (3/block, +10 energy, costs 1 AP + funds)
  let curP: PlayerState = {
    ...player,
    energy: 15,
    money: 50000,
    weeklyActionsRemaining: 9,
    allocatedBlockActions: 9,
    allocatedFreeRests: 3,
  };
  for (let i = 1; i <= 3; i++) {
    const restRes = applyTraining(curP, 'recovery', club);
    assert.equal(restRes.blockedReason, undefined, `Free rest #${i} should succeed`);
    curP = restRes.player;
    assert.equal(curP.weeklyFreeRestsUsed, i);
  }
  assert.equal(curP.weeklyFreeRestUsed, true);
  assert.equal(curP.weeklyActionsRemaining, 9, 'Free rest must cost 0 AP');
  const rest4 = applyTraining(curP, 'recovery', club);
  assert.equal(rest4.blockedReason, 'rest_limit', 'Fourth free rest in the same 3-week block must be blocked');

  const physioCost = getPhysioClinicCost(curP);
  assert.ok(physioCost > 0, 'Physio clinic cost must be positive');
  for (let i = 1; i <= 3; i++) {
    const physioRes = applyTraining(curP, 'physio_clinic', club);
    assert.equal(physioRes.blockedReason, undefined, `Physio session #${i} should succeed`);
    curP = physioRes.player;
    assert.equal(curP.weeklyPaidPhysiosUsed, i);
  }
  assert.equal(curP.weeklyPaidPhysioUsed, true);
  assert.equal(curP.weeklyActionsRemaining, 6);
  const physio4 = applyTraining(curP, 'physio_clinic', club);
  assert.equal(physio4.blockedReason, 'physio_limit', 'Fourth paid physio clinic in the same 3-week block must be blocked');

  // Remaining 6 actions succeed (total 9/9 including 3 physio + 6 drills), 10th action blocked by no_actions until advanceWeek resets to 1-week quota (3 AP)
  curP = { ...curP, energy: 99 };
  const focuses = ['shooting', 'passing', 'dribbling', 'tactics', 'video_analysis', 'defending'] as const;
  for (const f of focuses) {
    const act = applyTraining(curP, f, club);
    assert.equal(act.blockedReason, undefined, `Drill ${f} should succeed`);
    curP = act.player;
  }
  assert.equal(curP.weeklyActionsRemaining, 0);

  const act10 = applyTraining(curP, 'passing', club);
  assert.equal(act10.blockedReason, 'no_actions');

  const nextWeekRes = advanceWeek(curP, world);
  assert.equal(nextWeekRes.player.weeklyActionsRemaining, 3);
  assert.equal(nextWeekRes.player.allocatedBlockActions, 3);
  assert.equal(nextWeekRes.player.allocatedFreeRests, 1);
  assert.equal(nextWeekRes.player.weeklyFreeRestsUsed, 0);
  assert.equal(nextWeekRes.player.weeklyPaidPhysiosUsed, 0);
  assert.equal(nextWeekRes.player.weeklyFreeRestUsed, false);
  assert.equal(nextWeekRes.player.weeklyPaidPhysioUsed, false);

  // 2. Non-linear high-OVR XP curve prevents single-drill stat jumping at 85+
  const elitePlayer = {
    ...player,
    energy: 95,
    attributes: {
      ...player.attributes,
      finishing: 88,
      shotPower: 87,
      longShots: 86,
      composure: 88,
    },
    attributeXp: { finishing: 0, shotPower: 0, longShots: 0, composure: 0 },
  };
  const eliteDrill = applyTraining(elitePlayer, 'shooting', club);
  assert.equal(eliteDrill.blockedReason, undefined);
  assert.equal(eliteDrill.xpGainedStats.length, 4);
  assert.equal(eliteDrill.gainedStats.length, 0, '85+ rating requires 950 XP so 1 drill adds XP without instant +1');
  assert.ok((eliteDrill.player.attributeXp.finishing ?? 0) > 0);
  assert.ok(getEffectivePotentialCeiling(elitePlayer) >= elitePlayer.birth.hiddenPotentialCeiling);

  // 3. Overtraining risk below 30% energy triggers muscular strain across vulnerable seeds
  let triggeredOvertrain = false;
  for (let i = 0; i < 40 && !triggeredOvertrain; i++) {
    const fatigued = {
      ...player,
      age: 18 + (i % 5),
      energy: 18,
      weeklyActionsRemaining: 9,
      birth: { ...player.birth, injuryProneness: 90 },
    };
    const res = applyTraining(fatigued, 'physical', club);
    if (res.overtrainingInjury) triggeredOvertrain = true;
  }
  assert.ok(triggeredOvertrain, 'Training repeatedly below 30% energy must trigger overtraining injury risk');

  // 4. Squad hierarchy earned promotion & boot wear/repair
  const firstFix = world.fixtures.find((f) => f.homeClubId === club.id || f.awayClubId === club.id)!;
  const mockSess = createMatchSession({
    fixture: firstFix,
    homeClub: resolveFixtureClub(firstFix.homeClubId, world),
    awayClub: resolveFixtureClub(firstFix.awayClubId, world),
    player,
    seed: world.seed,
  });
  const highRatingSess: MatchSession = {
    ...mockSess,
    phase: 'fulltime',
    homeGoals: 3,
    awayGoals: 0,
    playerGoals: 2,
    playerRating: 9.2,
    playerStamina: 75,
  };
  const prospectReady = {
    ...player,
    managerTrust: 80,
    seasonAppearances: 6,
    bootDurability: 90,
    contract: { ...player.contract, squadRole: 'prospect' as SquadRole },
  };
  const matchPost = applyMatchResult(prospectReady, world, highRatingSess);
  assert.equal(matchPost.player.contract.squadRole, 'rotation', 'Strong performance & trust should promote prospect -> rotation');
  assert.ok((matchPost.player.bootDurability ?? 100) < 90, 'Match should wear down boot durability');

  const repairCost = getBootRepairCost(matchPost.player);
  const repairedBoots = repairMatchBoots({ ...matchPost.player, money: 5000 });
  assert.equal(repairedBoots.bootDurability, 100);
  assert.equal(repairedBoots.money, 5000 - repairCost);

  // 5. UI Thai localization regression checks for CareerHubPage progression & league headers
  const careerHubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  assert.ok(careerHubSrc.includes('weeklyActionsExhausted'));
  assert.ok(careerHubSrc.includes('overtrainingWarning'));
  assert.ok(careerHubSrc.includes('physio_clinic'));
  assert.ok(careerHubSrc.includes('repairMatchBoots'));
  assert.ok(careerHubSrc.includes("tr(language, 'P', 'แข่ง')"));
  assert.ok(careerHubSrc.includes("tr(language, 'Pts', 'คะแนน')"));
}

function testAaaSystemsIntegration(): void {
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. Life Events Engine: 60+ curated scenarios, token replacement, dice rolls, storyFlags & follow-up chains
  assert.ok(CURATED_LIFE_EVENTS.length >= 60, `Expected >= 60 curated events, got ${CURATED_LIFE_EVENTS.length}`);
  for (const evt of CURATED_LIFE_EVENTS) {
    const minChoices = evt.stageTag === 'chain' ? 1 : 2;
    assert.ok(evt.choices.length >= minChoices, `Event ${evt.id} must have >= ${minChoices} choice(s)`);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(evt.titleTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(evt.bodyTh)), false);
    for (const c of evt.choices) {
      assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(c.labelTh)), false);
      assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(c.resultTh)), false);
      if (c.stanceTh) assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(c.stanceTh)), false);
      if (c.criticalTh) assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(c.criticalTh)), false);
      if (c.backfireTh) assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(c.backfireTh)), false);
    }
  }

  const birth = rollBirthDestiny('AAA-INDIE-SEED-88');
  let world = generateWorldUniverse(birth.seed, 'male', birth);
  let player = createInitialPlayerState({
    name: 'Kenji Takahashi',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('AAA-LOOK', 'male'),
    birth,
    world,
  });

  // Ensure initial squadRivalry & empty story state
  assert.ok(player.squadRivalry && player.squadRivalry.rivalName.length > 0);
  assert.deepEqual(player.storyFlags, {});
  assert.deepEqual(player.pendingFollowUps, []);

  // Narrative token expansion & follow-up chain firing
  const chainStarter = CURATED_LIFE_EVENTS.find((e) => e.choices.some((c) => Boolean(c.triggersFollowUp)))!;
  assert.ok(chainStarter, 'Expected at least one event triggering a multi-week follow-up');
  const chainChoice = chainStarter.choices.find((c) => Boolean(c.triggersFollowUp))!;
  const narrative = resolveEventNarrative(chainStarter, player, world);
  assert.equal(narrative.bodyEn.includes('{playerName}'), false);
  assert.equal(narrative.bodyEn.includes('{clubName}'), false);

  const pickedEvt = pickWeeklyLifeEvent(player, world, 'PICK-TEST-SEED');
  assert.ok(pickedEvt.event.id.length > 0 && pickedEvt.consumedFollowUpIndex === null);

  const eventRes = resolveInteractiveLifeEvent(player, world, chainStarter, chainChoice, 'CHAIN-TEST-SEED');
  assert.ok(['critical', 'success', 'backfire'].includes(eventRes.tier));
  assert.ok(eventRes.player.pendingFollowUps && eventRes.player.pendingFollowUps.length > 0);

  // Advance weeks until scheduled follow-up fires deterministically
  let chainStateP = eventRes.player;
  let chainStateW = world;
  let firedFollowUp = false;
  const dueWeek = chainStateP.pendingFollowUps![0]!.triggerWeek;
  const dueSeason = chainStateP.pendingFollowUps![0]!.triggerSeason;
  for (let i = 0; i < 12; i++) {
    const adv = advanceWeek(chainStateP, chainStateW);
    chainStateP = adv.player;
    chainStateW = adv.world;
    if (
      (chainStateW.season > dueSeason || (chainStateW.season === dueSeason && chainStateW.week >= dueWeek)) &&
      adv.triggeredEvent?.id === chainChoice.triggersFollowUp!.eventId
    ) {
      firedFollowUp = true;
      break;
    }
  }
  assert.ok(firedFollowUp, 'Scheduled follow-up event must fire once due during advanceWeek');

  // 2. Transfer Poaching, Scout Radar, Loyalty Counter-Offer & Multi-Round Negotiations
  const hotPlayer: typeof player = {
    ...player,
    ovr: 84,
    fame: 78,
    managerTrust: 82,
    fanApproval: 84,
    recentMatchRatings: [8.4, 8.6, 8.2],
    contract: { ...player.contract, weeklyWage: 2500, squadRole: 'starter' },
  };
  const watchlist = computeScoutWatchlist(hotPlayer, world);
  assert.ok(watchlist.length > 0 && watchlist[0]!.tacticalFit >= 42);

  const poachRes = evaluateProactivePoachingBids(hotPlayer, world, 'window', 'POACH-SEED');
  assert.ok(poachRes.newOffers.length > 0, 'High-OVR hot streak player should attract proactive bids');
  const firstOffer = poachRes.newOffers[0]!;
  assert.ok(firstOffer.tacticalFit !== undefined && firstOffer.clubPrestige !== undefined);

  // Reasonable demand -> accepted
  const acceptNeg = negotiateTransferOffer(
    firstOffer,
    hotPlayer,
    world,
    {
      weeklyWage: Math.round(firstOffer.weeklyWage * 1.04),
      signingBonus: Math.round((firstOffer.signingBonus ?? firstOffer.weeklyWage * 4) * 1.05),
      releaseClause: firstOffer.releaseClause,
      squadRole: firstOffer.squadRole,
      years: firstOffer.years,
    },
    'NEG-ACCEPT',
  );
  assert.equal(acceptNeg.outcome, 'accepted');

  // Moderate push -> countered
  const counterNeg = negotiateTransferOffer(
    firstOffer,
    hotPlayer,
    world,
    {
      weeklyWage: Math.round(firstOffer.weeklyWage * 1.32),
      signingBonus: Math.round((firstOffer.signingBonus ?? firstOffer.weeklyWage * 4) * 1.35),
      releaseClause: firstOffer.releaseClause,
      squadRole: firstOffer.squadRole,
      years: firstOffer.years,
    },
    'NEG-COUNTER',
  );
  assert.equal(counterNeg.outcome, 'countered');
  assert.equal(counterNeg.updatedOffer.negotiationRoundsLeft, 2);

  // Absurd demand -> walked_away
  const walkNeg = negotiateTransferOffer(
    firstOffer,
    hotPlayer,
    world,
    {
      weeklyWage: Math.round(firstOffer.weeklyWage * 2.2),
      signingBonus: Math.round((firstOffer.signingBonus ?? firstOffer.weeklyWage * 4) * 3),
      releaseClause: firstOffer.releaseClause,
      squadRole: 'captain',
      years: firstOffer.years,
    },
    'NEG-WALK',
  );
  assert.equal(walkNeg.outcome, 'walked_away');

  // Signing bonus payout on acceptTransferOffer + Loyalty Counter-Offer acceptance
  const signedTransfer = acceptTransferOffer(hotPlayer, world, acceptNeg.updatedOffer);
  assert.equal(
    signedTransfer.player.money,
    hotPlayer.money + (acceptNeg.updatedOffer.signingBonus ?? 0),
  );
  if (poachRes.loyaltyCounterOffer) {
    const worldWithLoyalty = { ...world, loyaltyCounterOffer: poachRes.loyaltyCounterOffer };
    const loyalRes = acceptLoyaltyCounterOffer(hotPlayer, worldWithLoyalty);
    assert.equal(loyalRes.player.contract.weeklyWage, poachRes.loyaltyCounterOffer.weeklyWage);
    assert.equal(loyalRes.world.loyaltyCounterOffer, null);
  }

  // 3. Squad Rivalry & Legacy Save Migration
  const club = world.clubs[player.contract.clubId]!;
  const captainRivalry = syncSquadRivalry(
    { ...player, ovr: 88, contract: { ...player.contract, squadRole: 'captain' } },
    world.teammates,
    club,
  );
  assert.equal(captainRivalry.playerStartingStatus, 'captain');
  const subRivalry = syncSquadRivalry(
    { ...player, ovr: 50, managerTrust: 25, sharpness: 40 },
    world.teammates,
    club,
  );
  assert.equal(subRivalry.playerStartingStatus, 'impact_sub');

  const legacySlot: SaveSlot = {
    slotId: 'slot_aaa_legacy',
    updatedAt: new Date().toISOString(),
    player: { ...player, squadRivalry: undefined, storyFlags: undefined, pendingFollowUps: undefined, recentMatchRatings: undefined },
    world: { ...world, scoutWatchlist: undefined, loyaltyCounterOffer: undefined },
    managerMode: null,
  };
  const normalized = normalizeLoadedSlot(legacySlot);
  assert.ok(normalized.player.squadRivalry !== null && normalized.player.squadRivalry !== undefined);
  assert.ok(Array.isArray(normalized.world.scoutWatchlist));

  // 4. Match Tactics Engine & Interactive Precision Timing
  const oppClub = Object.values(world.clubs).find((c) => c.id !== club.id)!;
  const scouting = buildOppositionScoutingReport(oppClub);
  assert.ok(scouting.oppStrength > 0 && scouting.recommendedInstruction.length > 0);
  assert.ok(getOffBallCommandImpact('make_run', 1).attackBonus > getOffBallCommandImpact('hold_conserve', 1).attackBonus);
  assert.ok(getPreMatchAndHalftimeOddsDelta(scouting.recommendedInstruction, 'exploit_flanks', scouting, 'wing_cross') >= 9);

  const cue = generateHighlightTacticalCue('one_on_one', oppClub, 42, world.seed);
  assert.ok(cue.bonusActions.length > 0 && cue.oddsBonus === 12);

  assert.equal(evaluatePrecisionTiming(0.5).grade, 'sweet_spot');
  assert.equal(evaluatePrecisionTiming(0.25).grade, 'good');
  assert.equal(evaluatePrecisionTiming(0.95).grade, 'mistimed');

  const firstFix = world.fixtures.find((f) => f.homeClubId === club.id || f.awayClubId === club.id)!;
  const sess = createMatchSession({
    fixture: firstFix,
    homeClub: resolveFixtureClub(firstFix.homeClubId, world),
    awayClub: resolveFixtureClub(firstFix.awayClubId, world),
    player,
    seed: world.seed,
  });
  assert.ok(sess.scoutingReport !== undefined);
  assert.equal(sess.offBallCommand, 'make_run');
  let hlSess: MatchSession = { ...sess, phase: 'playing' };
  for (let m = 0; m < 95 && hlSess.phase !== 'highlight'; m++) {
    hlSess = stepMatchMinute(hlSess, player);
  }
  if (hlSess.phase === 'highlight' && hlSess.activeHighlight) {
    assert.ok(hlSess.activeHighlight.tacticalCue !== undefined);
    const chosenAction = hlSess.activeHighlight.options[0]!.action;
    const resolvedHl = resolveHighlightChoice(hlSess, chosenAction, world.seed, 0.5);
    assert.equal(resolvedHl.nextSession.lastTimingGrade, 'sweet_spot');
    assert.equal(resolvedHl.nextSession.lastTimingScore, 100);
  }

  // 5. UI integration checks for CareerHubPage & MatchPage AAA panels
  const careerHubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  const lifeEventModalSrc = fs.readFileSync('src/ui/LifeEventModal.tsx', 'utf8');
  assert.ok(careerHubSrc.includes('LifeEventModal') && lifeEventModalSrc.includes('resolveInteractiveLifeEvent'));
  assert.ok(careerHubSrc.includes('negotiateTransferOffer'));
  assert.ok(careerHubSrc.includes('acceptLoyaltyCounterOffer'));
  assert.ok(careerHubSrc.includes('computeScoutWatchlist'));
  assert.ok(careerHubSrc.includes('syncSquadRivalry'));

  const matchPageSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  assert.ok(matchPageSrc.includes('scoutingReport'));
  assert.ok(matchPageSrc.includes('halftimeAdjustment'));
  assert.ok(matchPageSrc.includes('offBallCommand'));
  assert.ok(matchPageSrc.includes('tacticalCue'));
  assert.ok(matchPageSrc.includes('precisionTimingLabel'));
  assert.ok(matchPageSrc.includes('cursorToUse'));
}

function testMassiveStudioAudioAndBirthTalents(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. Massive Character Customization & Wardrobe Studio Catalogs
  assert.equal(SKIN_PALETTES_CATALOG.length, 12);
  assert.equal(HAIR_PALETTES_CATALOG.length, 42);
  assert.equal(EYE_COLORS_CATALOG.length, 14);
  assert.equal(FACE_SHAPES.length, 8);
  assert.equal(HAIR_STYLES.length, 34);
  assert.equal(HAIR_HIGHLIGHTS.length, 6);
  assert.equal(FACIAL_HAIRS.length, 14);
  assert.equal(EYEBROW_STYLES.length, 8);
  assert.equal(EYE_SHAPES.length, 8);
  assert.equal(EXPRESSIONS_CATALOG.length, 8);
  assert.equal(MARKINGS_CATALOG.length, 10);
  assert.equal(ACCESSORIES_CATALOG.length, 14);
  assert.equal(WRIST_GEAR_CATALOG.length, 8);
  assert.equal(KIT_STYLES_CATALOG.length, 8);
  assert.equal(OFF_PITCH_OUTFITS_CATALOG.length, 18);

  const labelLists = [
    FACE_SHAPES,
    HAIR_STYLES,
    HAIR_HIGHLIGHTS,
    FACIAL_HAIRS,
    EYEBROW_STYLES,
    EYE_SHAPES,
    EXPRESSIONS_CATALOG,
    MARKINGS_CATALOG,
    ACCESSORIES_CATALOG,
    WRIST_GEAR_CATALOG,
    KIT_STYLES_CATALOG,
    OFF_PITCH_OUTFITS_CATALOG,
  ];
  for (const list of labelLists) {
    for (const item of list) {
      assert.ok(item.en.length > 0 && item.th.length > 0);
      assert.equal(emojiRegex.test(item.th), false);
      assert.equal(
        collisionRegex.test(enforceThaiBilateralSpacing(item.th)),
        false,
        `Thai spacing collision in appearance item: ${item.th}`,
      );
    }
  }

  // 2. Hybrid HTML5 Real Audio Anthem + 30 Original 16-Bit Multi-Channel Chiptune Tracks
  assert.equal(
    MUSIC_CATALOG.length,
    31,
    'Music catalog must contain 1 real MP3 anthem + 30 original 16-bit chiptune tracks',
  );
  assert.ok(fs.existsSync('public/audio/one_in_8_billion.mp3'), 'public/audio/one_in_8_billion.mp3 must exist');
  assert.ok(
    fs.statSync('public/audio/one_in_8_billion.mp3').size > 1_000_000,
    'Real MP3 anthem file must not be truncated or empty',
  );
  const realAnthem = MUSIC_CATALOG[0]!;
  assert.equal(realAnthem.id, 'bgm_one_in_8b_anthem');
  assert.equal(realAnthem.audioSrc, './audio/one_in_8_billion.mp3');
  assert.equal(getAutoMoodPrimaryTrack('title_anthem').id, 'bgm_one_in_8b_anthem');
  assert.equal(
    Boolean(getAutoMoodPrimaryTrack('hub_upbeat').audioSrc),
    false,
    'Moods without real MP3 files must fall back to 16-bit synth tracks automatically',
  );

  const trackIds = new Set<string>();
  for (const track of MUSIC_CATALOG) {
    assert.equal(trackIds.has(track.id), false, `Duplicate track id: ${track.id}`);
    trackIds.add(track.id);
    assert.ok(track.lead.length === 16 || track.lead.length === 32);
    assert.equal(track.harmony.length, track.lead.length);
    assert.equal(track.bass.length, track.lead.length);
    assert.equal(track.drums.length, track.lead.length);
    assert.equal(emojiRegex.test(track.titleTh), false);
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(track.titleTh)),
      false,
      `Thai spacing collision in music title: ${track.titleTh}`,
    );
    assert.ok(getTrackTitle(track, 'en').length > 0 && getTrackTitle(track, 'th').length > 0);
  }
  for (const moodKey of Object.keys(MUSIC_MOOD_LABELS) as (keyof typeof MUSIC_MOOD_LABELS)[]) {
    assert.ok(getTracksByMood(moodKey).length >= 3, `Expected >= 3 tracks for mood ${moodKey}`);
    const label = MUSIC_MOOD_LABELS[moodKey];
    assert.equal(emojiRegex.test(label.th), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(label.th)), false);
  }
  assert.equal(findMusicTrack('non_existent_track_id')?.id, MUSIC_CATALOG[0]!.id);

  // Headless audio engine jukebox API check (Auto Mood primary real track, synth fallback, Manual & Play/Pause)
  pixelAudio.setAudioMode('auto');
  pixelAudio.setMood('title_anthem');
  assert.equal(pixelAudio.getCurrentTrack().id, 'bgm_one_in_8b_anthem');
  pixelAudio.setMood('hub_upbeat');
  assert.equal(Boolean(pixelAudio.getCurrentTrack().audioSrc), false);
  pixelAudio.setMood('title_anthem');
  assert.equal(pixelAudio.getCurrentTrack().id, 'bgm_one_in_8b_anthem');

  pixelAudio.setAudioMode('manual');
  pixelAudio.setLoopMode('single');
  pixelAudio.selectTrack(MUSIC_CATALOG[5]!.id);
  assert.equal(pixelAudio.getCurrentTrack().id, MUSIC_CATALOG[5]!.id);
  assert.equal(pixelAudio.getPlaybackState().audioMode, 'manual');
  assert.equal(pixelAudio.getPlaybackState().loopMode, 'single');
  pixelAudio.nextTrack();
  assert.equal(pixelAudio.getCurrentTrack().id, MUSIC_CATALOG[6]!.id);
  pixelAudio.prevTrack();
  assert.equal(pixelAudio.getCurrentTrack().id, MUSIC_CATALOG[5]!.id);
  assert.equal(pixelAudio.togglePause(), true);
  assert.equal(pixelAudio.togglePause(), false);
  pixelAudio.setAudioMode('auto');
  pixelAudio.setMood('derby_boss');
  assert.equal(pixelAudio.getPlaybackState().mood, 'derby_boss');

  const audioEngineSrc = fs.readFileSync('src/engine/audio.ts', 'utf8');
  assert.ok(
    audioEngineSrc.includes('new Audio(') &&
      audioEngineSrc.includes('fadeInActiveAudio') &&
      audioEngineSrc.includes('fadeOutAndDisposeAudio') &&
      audioEngineSrc.includes('fadeOutSynthAndStop') &&
      audioEngineSrc.includes('bgmSynthGain') &&
      audioEngineSrc.includes('bgmRealGain') &&
      audioEngineSrc.includes('startWebAudioBufferTrack') &&
      audioEngineSrc.includes('fetchAudioArrayBuffer') &&
      audioEngineSrc.includes('isIosOrIpadOs'),
    'Audio engine must implement HTML5 Audio + Web Audio buffer hybrid playback, iOS/iframe fetch support, smooth fade-in/fade-out transitions, and synth fallback',
  );

  // 3. 36 Innate Birth Talents ("1 in 8 Billion") & Gameplay Integration
  assert.equal(BIRTH_TALENTS_CATALOG.length, 36);
  assert.equal(BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'common').length, 14);
  assert.equal(BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'rare').length, 11);
  assert.equal(BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'epic').length, 7);
  assert.equal(BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'mythic').length, 4);

  for (const tal of BIRTH_TALENTS_CATALOG) {
    assert.ok(BIRTH_TALENTS_BY_ID[tal.id]);
    const thTxt = getTalentText(tal, 'th');
    assert.equal(emojiRegex.test(thTxt.name), false);
    assert.equal(emojiRegex.test(thTxt.desc), false);
    assert.equal(collisionRegex.test(thTxt.name), false);
    assert.equal(collisionRegex.test(thTxt.desc), false);
    assert.equal(collisionRegex.test(thTxt.summary), false);
  }
  for (const r of Object.keys(BIRTH_TALENT_RARITY_LABELS) as (keyof typeof BIRTH_TALENT_RARITY_LABELS)[]) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(BIRTH_TALENT_RARITY_LABELS[r].th)), false);
  }

  const rolledA = rollBirthTalents('TALENT-CHECK-SEED');
  const rolledB = rollBirthTalents('TALENT-CHECK-SEED');
  assert.deepEqual(rolledA, rolledB);
  assert.ok(rolledA.length >= 1 && rolledA.length <= 3);
  assert.equal(resolveBirthTalents(rolledA).length, rolledA.length);

  const destinyWithTalents = rollBirthDestiny('DESTINY-TALENT-1');
  assert.ok(Array.isArray(destinyWithTalents.talents) && destinyWithTalents.talents.length >= 1);

  const world = generateWorldUniverse(destinyWithTalents.seed, 'male', destinyWithTalents);
  const basePlayer = createInitialPlayerState({
    name: 'Talent Striker',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('TAL-LOOK', 'male'),
    birth: destinyWithTalents,
    world,
  });
  const club = world.clubs[basePlayer.contract.clubId]!;

  // Verify talent modifiers affect training XP, stamina drain, weekly energy, and life event luck
  const noTalentPlayer = {
    ...basePlayer,
    energy: 90,
    attributes: { ...basePlayer.attributes, finishing: 65 },
    attributeXp: { ...basePlayer.attributeXp, finishing: 0 },
    birth: { ...basePlayer.birth, talents: [] },
  };
  const spongePlayer = {
    ...noTalentPlayer,
    birth: { ...basePlayer.birth, talents: ['tal_sponge_learner'] },
  };
  const trainNoTal = applyTraining(noTalentPlayer, 'shooting', club);
  const trainSponge = applyTraining(spongePlayer, 'shooting', club);
  assert.ok(
    (trainSponge.player.attributeXp.finishing ?? 0) > (trainNoTal.player.attributeXp.finishing ?? 0) ||
      trainSponge.player.attributes.finishing > trainNoTal.player.attributes.finishing,
    'tal_sponge_learner must boost training XP gain',
  );

  const enginePlayer = {
    ...basePlayer,
    energy: 60,
    birth: { ...basePlayer.birth, talents: ['tal_mythic_immortal_engine'] },
  };
  const modsEngine = computeTalentModifiers(enginePlayer.birth.talents);
  assert.equal(modsEngine.staminaDrainMult, 0.7);
  assert.equal(modsEngine.energyRecoveryBonus, 12);

  const weekNoTal = advanceWeek({ ...noTalentPlayer, energy: 50 }, world);
  const weekEngine = advanceWeek({ ...noTalentPlayer, energy: 50, birth: enginePlayer.birth }, world);
  assert.ok(
    weekEngine.player.energy > weekNoTal.player.energy,
    'tal_mythic_immortal_engine must grant bonus weekly energy recovery',
  );

  const evt = CURATED_LIFE_EVENTS[0]!;
  const choice = evt.choices[0]!;
  const luckNoTal = resolveInteractiveLifeEvent(noTalentPlayer, world, evt, choice, 'SAME-EVT-SEED');
  const luckLeader = resolveInteractiveLifeEvent(
    { ...noTalentPlayer, birth: { ...noTalentPlayer.birth, talents: ['tal_captain_born'] } },
    world,
    evt,
    choice,
    'SAME-EVT-SEED',
  );
  assert.equal(luckLeader.rollScore - luckNoTal.rollScore, 12);

  // Legacy save without talents gets deterministic backfill
  const legacyNoTalentsSlot: SaveSlot = {
    slotId: 'legacy_talents_backfill',
    updatedAt: new Date().toISOString(),
    player: { ...basePlayer, birth: { ...basePlayer.birth, talents: undefined } },
    world,
    managerMode: null,
  };
  const backfilledSlot = normalizeLoadedSlot(legacyNoTalentsSlot);
  assert.ok(
    Array.isArray(backfilledSlot.player.birth.talents) && backfilledSlot.player.birth.talents.length >= 1,
    'normalizeLoadedSlot must backfill birth.talents for legacy saves',
  );

  // 4. UI Integration Checks: 4-tab Studio, 1x-5x Match Speed, Centered Highlight Card, Auto/Manual Scale, Jukebox UI
  const matchPageSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  assert.ok(matchPageSrc.includes('[1, 2, 3, 4, 5]'), 'MatchPage must provide 1x to 5x match speed');
  assert.ok(
    matchPageSrc.includes('createPortal') &&
      matchPageSrc.includes('fixed inset-0 z-[60] flex items-center justify-center'),
    'MatchPage Highlight UI must be dead-centered via viewport portal',
  );

  const settingsSrc = fs.readFileSync('src/ui/SettingsModal.tsx', 'utf8');
  assert.ok(settingsSrc.includes('Auto Fit') && settingsSrc.includes('Manual'), 'SettingsModal must support Auto vs Manual scale');
  assert.ok(
    settingsSrc.includes('MUSIC_CATALOG') &&
      settingsSrc.includes('setAudioMode') &&
      settingsSrc.includes('togglePause') &&
      settingsSrc.includes('REAL AUDIO MP3'),
    'SettingsModal must include Stadium & 16-Bit Jukebox controls with real MP3 indicator and Play/Pause',
  );

  const createSrc = fs.readFileSync('src/ui/pages/CreatePlayerPage.tsx', 'utf8');
  assert.ok(createSrc.includes('hairHighlight') && createSrc.includes('offPitchOutfit') && createSrc.includes('wristGear'));
  assert.ok(createSrc.includes('resolveBirthTalents'));

  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  assert.ok(hubSrc.includes('resolveBirthTalents') && hubSrc.includes('previewOutfitMode'));
}

function testEpicExpansionSystems(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. Massive Worldwide Clubs & 18 New Bespoke 16-bit Heraldic Crests
  assert.ok(
    GLOBAL_LEAGUE_CATALOG.length >= 47,
    `Expected >= 47 leagues after worldwide expansion, got ${GLOBAL_LEAGUE_CATALOG.length}`,
  );
  const totalCuratedClubs = GLOBAL_LEAGUE_CATALOG.reduce((sum, lg) => sum + lg.clubs.length, 0);
  assert.ok(
    totalCuratedClubs >= 500,
    `Expected >= 500 curated clubs after worldwide expansion, got ${totalCuratedClubs}`,
  );

  const newEmblems = [
    'trident',
    'rose',
    'phoenix',
    'cockerel',
    'hammers',
    'fox',
    'zebra',
    'kirin',
    'rabbit',
    'shark',
    'beetle',
    'cat',
    'trex',
    'dolphin',
    'crescent',
    'bear_tree',
    'seahorse',
    'bridge',
  ] as const;
  const crestRendererSrc = fs.readFileSync('src/ui/clubCrestRenderer.tsx', 'utf8');
  for (const sym of newEmblems) {
    assert.ok(crestRendererSrc.includes(`case '${sym}':`), `Missing 32x32 pixel crest sprite for ${sym}`);
  }
  const sampleHeraldic = resolveHeraldicCrest({
    id: 'cl_man_red',
    shortCode: 'MNR',
    name: 'Manchester Red',
    kitPattern: 'solid',
    crest: { shape: 'shield', pattern: 'solid', symbol: 'trident' },
  });
  assert.equal(sampleHeraldic.symbol, 'trident');

  // 2. Off-Pitch Life Activities, Language Fluency Abroad, Sponsorships & Business Cycles
  assert.equal(OFF_PITCH_ACTIVITIES.length, 16);
  for (const act of OFF_PITCH_ACTIVITIES) {
    assert.equal(emojiRegex.test(act.nameTh), false);
    assert.equal(emojiRegex.test(act.descTh), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(act.nameTh)), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(act.descTh)), false);
  }
  assert.equal(SPONSOR_DEALS.length, 5);
  for (const sp of SPONSOR_DEALS) {
    assert.equal(emojiRegex.test(sp.brandTh), false);
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(sp.brandTh)), false);
  }

  const destiny = rollBirthDestiny('EPIC-EXPANSION-SEED');
  const world = generateWorldUniverse(destiny.seed, 'male', destiny);
  const abroadClub = Object.values(world.clubs).find(
    (c) => c.nationId !== destiny.nationId && c.tier === 1,
  )!;
  let player = createInitialPlayerState({
    name: 'Global Polyglot',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('POLYGLOT-LOOK', 'male'),
    birth: destiny,
    world,
  });
  player = {
    ...player,
    money: 400000,
    fame: 45,
    integrity: 70,
    weeklyActionsRemaining: 3,
    ownedAssetIds: [...player.ownedAssetIds, 'invest_sports_tech'],
    contract: { ...player.contract, clubId: abroadClub.id },
  };

  const availAbroad = getAvailableOffPitchActivities(player, world);
  assert.ok(availAbroad.some((a) => a.id === 'act_foreign_language_class'));
  const fluencyBefore = getForeignLanguageFluency(player, abroadClub.nationId);
  const langAct = applyOffPitchActivity(player, 'act_foreign_language_class', world, world.seed);
  assert.equal(langAct.ok, true);
  player = langAct.player;
  const fluencyAfter = getForeignLanguageFluency(player, abroadClub.nationId);
  assert.ok(fluencyAfter > fluencyBefore, 'Foreign language class must raise host fluency');

  const socialAct = applyOffPitchActivity(player, 'act_team_dinner_gaming', world, world.seed);
  assert.equal(socialAct.ok, true);
  player = socialAct.player;

  const spDeals = getAvailableSponsorDeals(player, abroadClub);
  assert.ok(spDeals.length >= 2);
  const signedSp = signSponsorDeal(player, spDeals[0]!.id, abroadClub, world);
  assert.equal(signedSp.ok, true);
  player = signedSp.player;
  assert.ok(player.offPitch?.activeSponsor);

  const econRes = processWeeklyOffPitchEconomy(player, world, world.seed);
  player = econRes.player;
  assert.ok(econRes.sponsorPayout > 0);
  assert.ok(player.offPitch?.ventureCycles['invest_sports_tech']);

  // Verify boosted chemistry + fluency increases match teammatePassBoost
  const lowChemSession = createMatchSession({
    fixture: {
      id: 'fx_test_low',
      week: 1,
      competitionType: 'league',
      competitionNameEn: 'Test League',
      competitionNameTh: 'ลีกทดสอบ',
      homeClubId: abroadClub.id,
      awayClubId: Object.values(world.clubs).find((c) => c.id !== abroadClub.id)!.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
    },
    homeClub: abroadClub,
    awayClub: Object.values(world.clubs).find((c) => c.id !== abroadClub.id)!,
    player: { ...player, offPitch: undefined },
    seed: world.seed,
  });
  const highChemSession = createMatchSession({
    fixture: lowChemSession.fixture,
    homeClub: abroadClub,
    awayClub: lowChemSession.awayClub,
    player,
    seed: world.seed,
  });
  assert.ok(
    (highChemSession.teammatePassBoost ?? 0) > (lowChemSession.teammatePassBoost ?? 0),
    'Abroad language fluency & team chemistry must raise match teammatePassBoost',
  );

  // 3. In-Match Psychological/Tactical Highlights & Smarter AI Tactics (Formation, Subs, Double-Mark)
  const psychPairs: Array<[
    'ball_starvation' | 'trash_talk_duel' | 'referee_controversy' | 'tactical_exhaustion' | 'gk_wall_command' | 'defensive_tactical_foul',
    'drop_demand_ball' | 'ice_cold_response' | 'calm_teammate' | 'track_back_defend' | 'organize_wall' | 'last_ditch_tactical_foul',
  ]> = [
    ['ball_starvation', 'drop_demand_ball'],
    ['trash_talk_duel', 'ice_cold_response'],
    ['referee_controversy', 'calm_teammate'],
    ['tactical_exhaustion', 'track_back_defend'],
    ['gk_wall_command', 'organize_wall'],
    ['defensive_tactical_foul', 'last_ditch_tactical_foul'],
  ];

  for (const [scenario, action] of psychPairs) {
    const cue = generateHighlightTacticalCue(scenario, lowChemSession.awayClub, 72, 'PSYCH-CUE');
    assert.ok(cue.bonusActions.length >= 1, `Missing tactical cue for ${scenario}`);
    const mockHighlightSession: MatchSession = {
      ...highChemSession,
      minute: 72,
      phase: 'highlight',
      activeHighlight: {
        id: `hl_${scenario}`,
        minute: 72,
        scenario,
        titleEn: 'Test Psych Scenario',
        titleTh: 'ทดสอบเหตุการณ์จิตวิทยา',
        promptEn: 'Test prompt',
        promptTh: 'ทดสอบ',
        defenderPressure: 30,
        tacticalCue: cue,
        options: [
          {
            action,
            labelEn: 'Action',
            labelTh: 'ตัวเลือก',
            descEn: 'Desc',
            descTh: 'คำอธิบาย',
            successOdds: 72,
            riskLevel: 'low',
          },
        ],
      },
    };
    const resolved = resolveHighlightChoice(mockHighlightSession, action, 'PSYCH-RES', 0.5);
    assert.equal(resolved.nextSession.phase, 'playing');
    assert.equal(resolved.nextSession.activeHighlight, null);
    assert.ok(resolved.nextSession.commentary[0]);
  }

  let aiSess: MatchSession = {
    ...highChemSession,
    phase: 'playing',
    playerGoals: 2,
    homeGoals: 3,
    awayGoals: 0,
    highlightsRemaining: [],
  };
  for (let m = 1; m <= 88; m++) {
    aiSess = stepMatchMinute(aiSess, player);
    if (aiSess.phase === 'halftime') {
      aiSess = { ...aiSess, phase: 'playing' };
    }
    if (aiSess.phase === 'highlight') {
      aiSess = { ...aiSess, phase: 'playing', activeHighlight: null };
    }
  }
  assert.equal(aiSess.aiTacticalState?.doubleMarkingUser, true, 'AI must double-mark 2-goal scorer');
  assert.equal(aiSess.aiTacticalState?.subsUsed, 3, 'AI must make up to 3 substitutions');
  assert.equal(aiSess.aiTacticalState?.formationLabel, '3-4-3', 'Trailing AI must switch to aggressive 3-4-3');

  // 4. Deep Injury & Medical Rehab Hub + Sidelined Study
  assert.ok(INJURY_CATALOG.length >= 7);
  const inj = createStructuredInjury('reckless_tackle', 'REHAB-SEED-1');
  assert.ok(inj.bodyPart && inj.relapseRisk !== undefined);
  let injuredPlayer = { ...player, injury: { ...inj, weeksRemaining: 4, relapseRisk: 32 }, weeklyActionsRemaining: 3 };
  const intensiveCost = getIntensiveRehabCost(injuredPlayer);
  assert.ok(intensiveCost >= 120);

  const consRes = applyRehabRegimen(injuredPlayer, 'conservative', abroadClub);
  assert.equal(consRes.ok, true);
  assert.ok((consRes.player.injury?.relapseRisk ?? 99) < 32);

  const studyRes = applySidelinedStudy(consRes.player, 'film_room', world);
  assert.equal(studyRes.ok, true);
  assert.ok((studyRes.player.attributeXp.vision ?? 0) > (consRes.player.attributeXp.vision ?? 0) || studyRes.player.attributes.vision > consRes.player.attributes.vision);

  const rushRes = applyRehabRegimen({ ...consRes.player, injury: { ...inj, weeksRemaining: 2, relapseRisk: 30 } }, 'rush_return', abroadClub);
  assert.equal(rushRes.ok, true);
  assert.equal(rushRes.cleared, true);
  assert.equal(rushRes.player.comebackPending, true);

  // 5. World AI Global Transfers & Boardroom Activity
  const worldAfterAi = runWeeklyGlobalClubAi(
    { ...world, week: 4, aiReport: { recentMoves: [], lastProcessedWeek: 0 } },
    world.seed,
    player.contract.clubId,
  );
  assert.ok((worldAfterAi.aiReport?.recentMoves.length ?? 0) >= 1, 'World AI must record transfers during window');

  // 6. UI Integration Verification
  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  for (const symbol of ['applyRehabRegimen', 'applySidelinedStudy', 'applyOffPitchActivity', 'signSponsorDeal', 'aiReport', 'ventureCycles', 'comebackPending']) {
    assert.ok(hubSrc.includes(symbol), `CareerHubPage missing Epic Expansion integration: ${symbol}`);
  }
  const matchSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  for (const symbol of ['aiTacticalState', 'doubleMarkingUser', 'psychologicalTagEn', 'createPortal', 'z-[60]']) {
    assert.ok(matchSrc.includes(symbol), `MatchPage missing Epic Expansion integration: ${symbol}`);
  }
  const highlightSlice = matchSrc.slice(matchSrc.lastIndexOf("session.phase === 'highlight'"), matchSrc.indexOf('{activeCutIn &&'));
  assert.ok(
    highlightSlice.includes('fixed inset-0 z-[60] flex items-center justify-center'),
    'MatchPage highlight overlay must render via centered viewport portal',
  );

  const pitchSrc = fs.readFileSync('src/ui/PitchCanvas.tsx', 'utf8');
  assert.ok(pitchSrc.includes('doubleMarkingUser') && pitchSrc.includes('2X'));
}

function testManagerCareerAndTrophyCompendium(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;
  const bannedTrademarkRegex =
    /\b(Manchester United|Manchester City|Real Madrid|FC Barcelona|Liverpool FC|Arsenal FC|Chelsea FC|Tottenham Hotspur|Bayern Munich|Borussia Dortmund|Paris Saint-Germain|Juventus|AC Milan|Inter Milan|FIFA|UEFA|CONMEBOL|CONCACAF|AFC Champions|Premier League|La Liga|Bundesliga|Serie A|Ligue 1|Old Trafford|Anfield|Camp Nou|Santiago Bernabeu|Allianz Arena|San Siro|Wembley|Maracana|Thai League|Muangthong|Buriram United|BG Pathum|Port FC|Chonburi FC)\b/i;

  // 1. Global Trophy Compendium integrity & trademark safety
  assert.ok(TROPHY_COMPENDIUM.length >= 25, 'Expected >= 25 Trophy Compendium entries');
  assert.ok(typeof PixelTrophy === 'function' && typeof TrophyCabinetPanel === 'function');
  for (const t of TROPHY_COMPENDIUM) {
    assert.ok(TROPHY_BY_ID[t.id] === t);
    assert.equal(bannedTrademarkRegex.test(t.nameEn), false, `Trademark in trophy: ${t.nameEn}`);
    assert.equal(bannedTrademarkRegex.test(t.formatEn), false, `Trademark in trophy format: ${t.id}`);
    assert.equal(emojiRegex.test(t.nameTh), false, `Emoji in trophy: ${t.id}`);
    assert.equal(emojiRegex.test(t.formatTh), false);
    assert.equal(collisionRegex.test(t.nameTh), false, `Thai spacing collision in trophy name: ${t.id} -> ${t.nameTh}`);
    assert.equal(collisionRegex.test(t.formatTh), false, `Thai spacing collision in trophy format: ${t.id} -> ${t.formatTh}`);
    assert.equal(collisionRegex.test(t.designDescTh), false, `Thai spacing collision in trophy design: ${t.id}`);
  }

  // Verify resolveCompetitionMetadata & Week 4 Domestic Super Cup generation
  const engSuperMeta = resolveCompetitionMetadata({
    competitionType: 'super_cup',
    nationId: 'eng',
    nationEn: 'England',
    nationTh: 'อังกฤษ',
    continent: 'europe',
    clubReputation: 82,
  });
  assert.equal(engSuperMeta.trophyId, 'tr_eng_super_cup');
  assert.equal(resolveCompetitionTrophyId({ competitionType: 'league', nationId: 'tha', leagueId: 'lg_tha_t1' }), 'tr_tha_t1');

  const birth = rollBirthDestiny('MGR-SYSTEM-TEST-77');
  const world = generateWorldUniverse(birth.seed, 'male', birth);
  const engClub = world.leagues.find((l) => l.id === 'lg_eng_t1')?.clubIds[0] ?? Object.keys(world.clubs)[0]!;
  let player = createInitialPlayerState({
    name: 'Legend Coach',
    gender: 'male',
    preferredPosition: 'CM',
    appearance: rollRandomAppearance('MGR-LOOK-77', 'male'),
    birth,
    world,
  });
  player = {
    ...player,
    age: 35,
    fame: 78,
    contract: { ...player.contract, clubId: engClub },
    retired: true,
    ending: {
      id: 'one_club_immortal',
      titleEn: 'One Club Immortal',
      titleTh: enforceThaiBilateralSpacing('ตำนานผู้ภักดีต่อสโมสรเดียว'),
      epilogueEn: 'Immortal legend.',
      epilogueTh: 'ตำนานตลอดกาล',
      legacyScore: 760,
      icon: 'trophy',
    },
  };

  // 2. Three Manager Career Entry Pathways
  const ladderCareer = createManagerCareerWithPath(player, world, 'ladder_offers');
  assert.equal(ladderCareer.manager.entryPath, 'ladder_offers');
  assert.equal(ladderCareer.manager.licenseTier, 'continental_c');
  assert.ok((ladderCareer.manager.squad?.length ?? 0) >= 16);

  const currentCareer = createManagerCareerWithPath(player, world, 'current_club');
  assert.equal(currentCareer.manager.clubId, engClub);
  assert.equal(currentCareer.manager.entryPath, 'current_club');

  // Super Cup fixture appears in Week 4 with trophyId for Tier 1 clubs
  const superCupFix = currentCareer.world.fixtures.find((f) => f.competitionType === 'super_cup');
  assert.ok(superCupFix && superCupFix.week === 4 && superCupFix.trophyId, 'Week 4 Super Cup fixture with trophyId must exist');

  const customCareer = createManagerCareerWithPath(player, world, 'custom_club', {
    customClub: {
      nameEn: 'Phoenix United FC',
      nameTh: enforceThaiBilateralSpacing('ฟีนิกซ์ ยูไนเต็ด เอฟซี'),
      shortCode: 'PHX',
      nationId: 'eng',
      leagueId: 'lg_eng_t2',
      stadiumNameEn: 'Phoenix Arena',
      stadiumNameTh: enforceThaiBilateralSpacing('สนามฟีนิกซ์ อารีนา'),
      primaryColor: '#dc2626',
      secondaryColor: '#facc15',
      accentColor: '#ffffff',
      kitPattern: 'sash',
      crest: {
        shape: 'shield',
        pattern: 'split',
        symbol: 'star',
      },
    },
  });
  assert.equal(customCareer.manager.customClubCreated, true);
  const customClub = customCareer.world.clubs[customCareer.manager.clubId];
  assert.ok(customClub && customClub.name === 'Phoenix United FC');
  const customLg = customCareer.world.leagues.find((l) => l.id === 'lg_eng_t2')!;
  assert.ok(customLg.clubIds.includes(customClub.id), 'Custom club must be registered into target league');
  assert.ok(customLg.standings.some((r) => r.clubId === customClub.id), 'Custom club must have standings row');

  // 3. Coaching Licenses, Tactics, Squad Selection, Wonderkid, Ego & Team Talk
  let mgr = ladderCareer.manager;
  let mgrWorld = ladderCareer.world;
  const startLicIdx = COACHING_LICENSE_ORDER.indexOf(mgr.licenseTier ?? 'continental_c');
  const course1 = enrollCoachingLicenseCourse(mgr, player);
  const course2 = enrollCoachingLicenseCourse(course1.manager, player);
  mgr = course2.manager;
  assert.equal(
    COACHING_LICENSE_ORDER.indexOf(mgr.licenseTier ?? 'continental_c'),
    startLicIdx + 1,
    'Two coaching courses (+50% +50%) must graduate license tier',
  );

  for (const fmt of MANAGER_FORMATIONS) {
    assert.equal(FORMATION_LAYOUTS[fmt].length, 11, `Formation ${fmt} must define 11 slots`);
  }
  mgr = setManagerTactics(mgr, {
    formation: '4-2-3-1',
    tacticalStyle: 'tiki_taka',
    pressingIntensity: 'gegenpress',
    defensiveLine: 'high',
    passingTempo: 'short',
  });
  assert.equal(mgr.tactics?.formation, '4-2-3-1');
  assert.equal(mgr.tacticalStyle, 'tiki_taka');

  const benchCandidate = (mgr.squad ?? []).find((p) => !p.startingXI && p.role !== 'GK');
  assert.ok(benchCandidate);
  mgr = toggleSquadStarter(mgr, benchCandidate!.id);
  assert.equal(mgr.squad?.find((p) => p.id === benchCandidate!.id)?.startingXI, true);
  assert.equal((mgr.squad ?? []).filter((p) => p.startingXI).length, 11);

  const youthRes = promoteAcademyWonderkid(mgr, mgrWorld);
  mgr = youthRes.manager;
  assert.equal(youthRes.promoted.isYouthProspect, true);

  const egoRes = addressSquadEgo(mgr, benchCandidate!.id, 'reassure');
  mgr = egoRes.manager;
  assert.equal(collisionRegex.test(egoRes.summaryTh), false);

  mgr = applyPreMatchTeamTalk(mgr, 'inspirational');
  assert.equal(mgr.lastTeamTalk?.type, 'inspirational');

  // Job offers & acceptance
  assert.ok((mgr.jobOffers?.length ?? 0) >= 4);
  const eligibleOffer = mgr.jobOffers!.find(
    (o) =>
      COACHING_LICENSE_ORDER.indexOf(o.requiredLicense) <= COACHING_LICENSE_ORDER.indexOf(mgr.licenseTier ?? 'continental_c') &&
      (mgr.reputation ?? 0) >= o.requiredReputation,
  );
  if (eligibleOffer) {
    const jobRes = acceptManagerJobOffer(mgr, mgrWorld, eligibleOffer.id);
    assert.equal(jobRes.accepted, true);
    assert.equal(jobRes.manager.clubId, eligibleOffer.clubId);
  }

  // 4. Live 2D Touchline Coaching Match Engine
  const fix = getNextManagerFixture(mgr, mgrWorld);
  let mgrSession = createManagerMatchSession({
    fixture: fix,
    homeClub: resolveFixtureClub(fix.homeClubId, mgrWorld),
    awayClub: resolveFixtureClub(fix.awayClubId, mgrWorld),
    manager: mgr,
    seed: mgrWorld.seed,
  });
  assert.equal(mgrSession.isManagerMatch, true);
  assert.equal(getFormationPitchSlots('3-5-2', 'home').length, 11);

  mgrSession = switchManagerFormationInMatch(mgrSession, '3-5-2');
  assert.equal(mgrSession.managerFormation, '3-5-2');

  mgrSession = applyManagerTouchlineShout(mgrSession, 'high_press');
  assert.equal(mgrSession.activeTouchlineShout, 'high_press');

  mgrSession = deliverManagerMatchTeamTalk(mgrSession, 'tactical_focus');
  assert.equal(mgrSession.teamTalkType, 'tactical_focus');

  const benchSub = mgrSession.managerBench?.[0];
  const managedTeam = mgrSession.isHomeUser ? 'home' : 'away';
  const outEnt = mgrSession.entities.find((e) => e.team === managedTeam && e.role !== 'GK');
  if (benchSub && outEnt) {
    mgrSession = makeManagerSubstitution(mgrSession, outEnt.id, benchSub.id);
    assert.equal(mgrSession.managerSubsUsed, 1);
  }

  mgrSession = { ...mgrSession, phase: 'playing' };
  let highlightTriggered = false;
  let reachedHalftime = false;
  for (let step = 0; step < 110 && mgrSession.phase !== 'fulltime'; step++) {
    mgrSession = stepMatchMinute(mgrSession, player);
    if (mgrSession.phase === 'highlight') highlightTriggered = true;
    if (mgrSession.phase === 'halftime') {
      reachedHalftime = true;
      mgrSession = deliverManagerMatchTeamTalk(mgrSession, 'inspirational');
      mgrSession = { ...mgrSession, phase: 'playing' };
    }
  }
  assert.equal(highlightTriggered, false, 'Live Manager 2D Match must never pause for solo player highlights');
  assert.equal(reachedHalftime, true, 'Live Manager 2D Match must pause at halftime');
  assert.equal(mgrSession.phase, 'fulltime', 'Live Manager 2D Match must reach fulltime');

  // Trophy awarding in Super Cup final via finalizeManagerMatch
  const finalFix = {
    ...fix,
    competitionType: 'super_cup' as const,
    competitionNameEn: 'English Charity Shield',
    competitionNameTh: enforceThaiBilateralSpacing('แชริตี ชิลด์ อังกฤษ'),
    trophyId: 'tr_eng_super_cup',
  };
  const finRes = finalizeManagerMatch({
    manager: mgr,
    player,
    world: mgrWorld,
    fixture: finalFix,
    homeGoals: finalFix.homeClubId === mgr.clubId ? 3 : 1,
    awayGoals: finalFix.homeClubId === mgr.clubId ? 1 : 3,
  });
  assert.ok(finRes.wonTrophy && finRes.wonTrophy.trophyId === 'tr_eng_super_cup');
  assert.ok((finRes.manager.managedTrophies?.length ?? 0) >= 1);

  // Backward compatibility migration for legacy manager save
  const legacyMgrSlot: SaveSlot = {
    slotId: 'legacy_mgr_migration',
    updatedAt: new Date().toISOString(),
    player,
    world: mgrWorld,
    managerMode: {
      active: true,
      clubId: engClub,
      tacticalStyle: 'gegenpress',
      seasonsManaged: 1,
      wins: 4,
      draws: 1,
      losses: 2,
      trophiesWon: 0,
      boardConfidence: 72,
    },
  };
  const normMgr = normalizeLoadedSlot(legacyMgrSlot);
  assert.ok(normMgr.managerMode?.tactics && normMgr.managerMode.squad && normMgr.managerMode.squad.length >= 11);
  assert.ok(normMgr.managerMode?.licenseTier && normMgr.managerMode.jobOffers);

  // Hall of Fame managerRecord update with temporary localStorage mock
  const memStore: Record<string, string> = {};
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => memStore[k] ?? null,
      setItem: (k: string, v: string) => {
        memStore[k] = v;
      },
      removeItem: (k: string) => {
        delete memStore[k];
      },
    },
  };
  try {
    addHallOfFameEntry({
      id: 'hof_mgr_test_1',
      name: player.name,
      gender: player.gender,
      nationId: player.birth.nationId,
      primaryRole: player.primaryRole,
      peakOvr: player.ovr,
      careerAppearances: 400,
      careerGoals: 120,
      careerAssists: 80,
      trophiesCount: 3,
      awardsCount: 1,
      endingId: 'one_club_immortal',
      endingTitleEn: 'One Club Immortal',
      endingTitleTh: 'ตำนานตลอดกาล',
      legacyScore: 760,
      appearance: player.appearance,
      kitPrimary: '#dc2626',
      kitSecondary: '#facc15',
      inductedDate: new Date().toISOString(),
    });
    const updatedHof = updateHallOfFameManagerRecord(player, finRes.manager, finRes.world);
    assert.ok(updatedHof[0]?.managerRecord && updatedHof[0].managerRecord.managerTrophiesCount >= 1);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }

  // 5. UI Source Integration Checks
  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  for (const sym of ['TrophyCabinetPanel', 'onPlayManagerMatch', 'enrollCoachingLicenseCourse', 'FORMATION_LAYOUTS', 'promoteAcademyWonderkid']) {
    assert.ok(hubSrc.includes(sym), `CareerHubPage missing manager/trophy integration: ${sym}`);
  }
  const matchSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  for (const sym of ['isManagerMatch', 'switchManagerFormationInMatch', 'applyManagerTouchlineShout', 'makeManagerSubstitution', 'deliverManagerMatchTeamTalk']) {
    assert.ok(matchSrc.includes(sym), `MatchPage missing live manager coaching integration: ${sym}`);
  }
  const endingSrc = fs.readFileSync('src/ui/pages/EndingPage.tsx', 'utf8');
  for (const sym of ['TrophyCabinetPanel', 'ladder_offers', 'custom_club', 'onBecomeManager']) {
    assert.ok(endingSrc.includes(sym), `EndingPage missing 3-path manager/trophy integration: ${sym}`);
  }
  const hofSrc = fs.readFileSync('src/ui/pages/HallOfFamePage.tsx', 'utf8');
  for (const sym of ['managerRecord', 'PixelTrophy', 'managers']) {
    assert.ok(hofSrc.includes(sym), `HallOfFamePage missing managerial legend integration: ${sym}`);
  }

  // 6. Club Crest Visual Uniqueness across Catalog, Dynamic Tier-0 Starters & Legacy Save Migration
  const worldSigSet = new Set<string>();
  for (const cl of Object.values(world.clubs)) {
    const sig = `${cl.primaryColor.toLowerCase()}|${cl.secondaryColor.toLowerCase()}|${cl.crest?.shape}|${cl.crest?.pattern}|${cl.crest?.symbol}`;
    assert.equal(worldSigSet.has(sig), false, `Duplicate club crest visual signature detected for ${cl.id} (${cl.name}): ${sig}`);
    worldSigSet.add(sig);
  }

  // Dynamic Tier 0 starter clubs in different nations (e.g. ned, jpn, ksa) must NOT share identical crest/colors
  const starterCrestSigs = new Set<string>();
  for (const nid of ['ned', 'jpn', 'ksa', 'bra', 'ger']) {
    const nat = NATIONS.find((n) => n.id === nid) ?? birth;
    const natBirth = { ...birth, nationId: nid, regionTier: nat.regionTier ?? birth.regionTier };
    const natWorld = generateWorldUniverse(`CREST-${nid}`, 'male', natBirth);
    const starterId = Object.keys(natWorld.clubs).find((id) => id === `club_${nid}_t0_0`);
    assert.ok(starterId, `Expected dynamic Tier 0 starter club for ${nid}`);
    const stClub = natWorld.clubs[starterId!]!;
    assert.ok(stClub.crest, `Expected crest on starter club ${nid}`);
    const sig = `${stClub.primaryColor}|${stClub.secondaryColor}|${stClub.crest.shape}|${stClub.crest.pattern}|${stClub.crest.symbol}`;
    assert.equal(starterCrestSigs.has(sig), false, `Tier 0 starter clubs must have distinct pixel crests across nations (${nid}: ${sig})`);
    starterCrestSigs.add(sig);
  }

  // Legacy identical Tier-0 save slots must retroactively upgrade to unique crests on normalizeLoadedSlot
  const makeLegacyStarterSlot = (nid: string, nameEn: string): SaveSlot => ({
    slotId: `legacy_${nid}`,
    updatedAt: new Date().toISOString(),
    player: { ...player, contract: { ...player.contract, clubId: `club_${nid}_t0_0` } },
    world: {
      ...world,
      clubs: {
        ...world.clubs,
        [`club_${nid}_t0_0`]: {
          id: `club_${nid}_t0_0`,
          name: nameEn,
          shortCode: nid.toUpperCase(),
          nationId: nid,
          leagueId: `lg_${nid}_t0`,
          tier: 0,
          reputation: 22,
          budget: 25000,
          stadiumName: `${nameEn} Pitch`,
          stadiumCapacity: 1000,
          tacticalStyle: 'gegenpress',
          managerName: 'Coach',
          managerPatience: 70,
          primaryColor: '#dc2626',
          secondaryColor: '#f8fafc',
          accentColor: '#facc15',
          kitPattern: 'solid',
          crest: { shape: 'shield', pattern: 'split', symbol: 'lion' },
          attackRating: 48,
          midfieldRating: 48,
          defenseRating: 48,
        },
      },
    },
    managerMode: null,
  });

  const upNed = normalizeLoadedSlot(makeLegacyStarterSlot('ned', 'Amstel Youth XI')).world.clubs['club_ned_t0_0']!;
  const upJpn = normalizeLoadedSlot(makeLegacyStarterSlot('jpn', 'Shibuya Street FC')).world.clubs['club_jpn_t0_0']!;
  const upKsa = normalizeLoadedSlot(makeLegacyStarterSlot('ksa', 'Najd Oasis Youth')).world.clubs['club_ksa_t0_0']!;
  assert.ok(upNed.crest && upJpn.crest && upKsa.crest, 'Upgraded legacy starter clubs must have crests');
  const upgradedSigs = new Set([
    `${upNed.primaryColor}|${upNed.secondaryColor}|${upNed.crest.shape}|${upNed.crest.pattern}|${upNed.crest.symbol}`,
    `${upJpn.primaryColor}|${upJpn.secondaryColor}|${upJpn.crest.shape}|${upJpn.crest.pattern}|${upJpn.crest.symbol}`,
    `${upKsa.primaryColor}|${upKsa.secondaryColor}|${upKsa.crest.shape}|${upKsa.crest.pattern}|${upKsa.crest.symbol}`,
  ]);
  assert.equal(upgradedSigs.size, 3, 'Legacy generic Tier 0 save slots must upgrade to distinct club crests');
}

function testCrestsBannersAndAllPositionDecisions() {
  // 1. 48x48 Pixel Club Crest Renderer & TeamBanner / MatchVsBanner checks
  const crestSrc = fs.readFileSync('src/ui/clubCrestRenderer.tsx', 'utf8');
  assert.ok(crestSrc.includes('viewBox="0 0 48 48"'), 'ClubCrestRenderer must render at crisp 48x48 pixel art');
  assert.ok(crestSrc.includes('shapeRendering="crispEdges"'), 'ClubCrestRenderer must use crispEdges');

  const bannerSrc = fs.readFileSync('src/ui/TeamBanner.tsx', 'utf8');
  assert.ok(bannerSrc.includes('export function TeamBanner'), 'TeamBanner component must exist');
  assert.ok(bannerSrc.includes('export function MatchVsBanner'), 'MatchVsBanner component must exist');
  assert.ok(bannerSrc.includes('shapeRendering="crispEdges"'), 'TeamBanner must use crispEdges');

  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  const matchSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  const endingSrc = fs.readFileSync('src/ui/pages/EndingPage.tsx', 'utf8');
  assert.ok(hubSrc.includes('MatchVsBanner') && hubSrc.includes('TeamBanner'), 'CareerHubPage must integrate TeamBanner & MatchVsBanner');
  assert.ok(matchSrc.includes('MatchVsBanner') && matchSrc.includes('GK DECISION') && matchSrc.includes('DEFENSIVE DUEL'), 'MatchPage must integrate MatchVsBanner & GK/DEF highlight badges');
  assert.ok(endingSrc.includes('TeamBanner'), 'EndingPage must integrate TeamBanner');

  // 2. All-Position In-Match Decisions (GK, CB, LB, RB, CDM, CM, CAM, LW, RW, ST)
  const seed = 'ALL_POS_DECISIONS_SEED';
  const gender: Gender = 'male';
  const birth = rollBirthDestiny(seed);
  const world = generateWorldUniverse(seed, gender, birth);
  const roles: PlayerRole[] = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
  const allClubs = Object.values(world.clubs);
  const homeClub = allClubs[0]!;
  const awayClub = allClubs[1]!;

  const gkSeen = new Set<string>();
  const cbSeen = new Set<string>();
  const fbSeen = new Set<string>();

  for (const role of roles) {
    const preferredPosition =
      role === 'GK'
        ? 'GK'
        : role === 'CB' || role === 'LB' || role === 'RB'
          ? 'DEF'
          : role === 'CDM'
            ? 'DM'
            : role === 'CM'
              ? 'CM'
              : role === 'CAM'
                ? 'AM'
                : 'FWD';
    const basePlayerRaw = createInitialPlayerState({
      name: `Test ${role}`,
      gender,
      preferredPosition,
      birth,
      appearance: rollRandomAppearance(`${seed}_${role}`, gender),
      world,
    });
    const basePlayer = { ...basePlayerRaw, primaryRole: role };

    const trials = role === 'GK' || role === 'CB' ? 90 : 28;
    for (let k = 0; k < trials; k++) {
      const fix: Fixture = {
        id: `fix_${role}_${k}`,
        week: 5 + k,
        competitionType: 'league',
        competitionNameEn: 'National League',
        competitionNameTh: 'ลีกแห่งชาติ',
        homeClubId: homeClub.id,
        awayClubId: awayClub.id,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
      };
      const sess0 = createMatchSession({
        fixture: fix,
        homeClub,
        awayClub,
        player: { ...basePlayer, contract: { ...basePlayer.contract, clubId: homeClub.id } },
        seed: `${seed}::${role}::${k}`,
      });
      sess0.phase = 'playing';
      sess0.highlightsRemaining = [22 + (k % 55)];
      let cur = sess0;
      for (let m = 0; m < 82; m++) {
        cur = stepMatchMinute(cur, basePlayer);
        if (cur.phase === 'highlight' && cur.activeHighlight) break;
      }
      if (cur.phase === 'highlight' && cur.activeHighlight) {
        const hl = cur.activeHighlight;
        assert.equal(hl.options.length, 4, `${role} highlight must have 4 options`);
        if (role === 'GK') {
          gkSeen.add(hl.scenario);
          assert.notEqual(hl.scenario, 'one_on_one', 'GK must never receive striker one_on_one');
          assert.notEqual(hl.scenario, 'penalty_kick', 'GK must never receive attacker penalty_kick');
        } else if (role === 'CB') {
          cbSeen.add(hl.scenario);
          assert.notEqual(hl.scenario, 'one_on_one', 'CB must never receive striker one_on_one');
          assert.notEqual(hl.scenario, 'penalty_kick', 'CB must never receive penalty_kick');
        } else if (role === 'LB' || role === 'RB') {
          fbSeen.add(hl.scenario);
          assert.notEqual(hl.scenario, 'penalty_kick', 'Fullbacks must not default to penalty_kick');
        }

        // Every option resolves cleanly without NaN/Infinity & honors Thai bilateral spacing
        const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;
        assert.ok(!collisionRegex.test(hl.titleTh), `Thai spacing failed on highlight title: ${hl.titleTh}`);
        assert.ok(!collisionRegex.test(hl.promptTh), `Thai spacing failed on highlight prompt: ${hl.promptTh}`);

        const hlUser = cur.entities.find((e) => e.isUser);
        for (const opt of hl.options) {
          assert.ok(!collisionRegex.test(opt.labelTh), `Thai spacing failed on option label: ${opt.labelTh}`);
          assert.ok(!collisionRegex.test(opt.descTh), `Thai spacing failed on option desc: ${opt.descTh}`);
          const res = resolveHighlightChoice(cur, opt.action, `${seed}::res::${role}::${k}`, 0.5);
          assert.ok(Number.isFinite(res.nextSession.playerRating), 'playerRating must remain finite');
          if (res.nextSession.ballPhysics) {
            assert.ok(Number.isFinite(res.nextSession.ballPhysics.x), 'ballPhysics.x must remain finite');
            assert.ok(Number.isFinite(res.nextSession.ballPhysics.y), 'ballPhysics.y must remain finite');
          }
          if (hlUser && hlUser.role !== 'GK' && res.nextSession.lastAnimation && res.outcome !== 'miss') {
            assert.ok(
              Math.abs(res.nextSession.lastAnimation.startX - hlUser.x) < 0.01 &&
                Math.abs(res.nextSession.lastAnimation.startY - hlUser.y) < 0.01,
              `Outfield action ${opt.action} start coordinates must originate from active user player`,
            );
          }
        }
      }
    }
  }

  assert.ok(
    gkSeen.has('gk_sweeper_rush') && gkSeen.has('gk_distribution_launch') && gkSeen.has('gk_corner_command'),
    `Expected GK to experience all new GK scenarios across trials, saw: ${[...gkSeen].join(', ')}`,
  );
  assert.ok(
    cbSeen.has('def_recovery_channel') && cbSeen.has('def_tactical_duel') && cbSeen.has('def_build_up_press') && cbSeen.has('def_set_piece_marking'),
    `Expected CB to experience all new DEF scenarios across trials, saw: ${[...cbSeen].join(', ')}`,
  );
  assert.ok(
    fbSeen.has('def_recovery_channel') && fbSeen.has('def_tactical_duel') && fbSeen.has('def_build_up_press'),
    `Expected Fullbacks to experience defensive recovery/duel/build-up scenarios, saw: ${[...fbSeen].join(', ')}`,
  );
}

function testMatchQualityPhysicsSpritesAndClubCodes(): void {
  // 1. Tactic-switch continuity during live match (Player Mode & Manager Mode)
  const seed = 'MATCH_QUALITY_AND_CLUB_CODE_SEED';
  const birth = rollBirthDestiny(seed);
  const world = generateWorldUniverse(seed, 'male', birth);
  const player = createInitialPlayerState({
    name: 'Kitsada Test',
    gender: 'male',
    preferredPosition: 'FWD',
    birth,
    appearance: rollRandomAppearance(seed, 'male'),
    world,
  });
  const clubs = Object.values(world.clubs);
  const homeClub = world.clubs[player.contract.clubId] ?? clubs[0]!;
  const awayClub = clubs.find((c) => c.id !== homeClub.id) ?? clubs[1]!;
  const playerFix: Fixture = {
    id: 'fix_tactic_continuity',
    week: 10,
    competitionType: 'league',
    competitionNameEn: 'National League',
    competitionNameTh: 'ลีกแห่งชาติ',
    homeClubId: homeClub.id,
    awayClubId: awayClub.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
  };

  let pSess = createMatchSession({
    fixture: playerFix,
    homeClub,
    awayClub,
    player,
    seed: `${seed}::player`,
  });
  pSess.phase = 'playing';
  pSess.highlightsRemaining = []; // Keep uninterrupted continuous play from 24' to 35'
  pSess.minute = 24;
  let prevSeq = pSess.ballPhysics?.seq ?? 0;
  for (let tick = 0; tick < 12; tick++) {
    if (tick === 2) {
      pSess = { ...pSess, mentality: 'attacking', offBallCommand: 'make_run' };
    } else if (tick === 5) {
      pSess = { ...pSess, mentality: 'defensive', offBallCommand: 'high_press' };
    } else if (tick === 8) {
      pSess = { ...pSess, mentality: 'balanced', offBallCommand: 'drop_deep' };
    }
    const prevMinute = pSess.minute;
    pSess = stepMatchMinute(pSess, player);
    assert.equal(pSess.minute, prevMinute + 1, 'Player match clock must increment strictly +1 across tactic switches');
    assert.ok(pSess.ballPhysics, 'ballPhysics must remain defined every tick');
    assert.ok(pSess.ballPhysics.seq > prevSeq, 'ballPhysics.seq must strictly increase every tick');
    prevSeq = pSess.ballPhysics.seq;
    assert.ok(
      Number.isFinite(pSess.ballPhysics.x) &&
        pSess.ballPhysics.x >= 0 &&
        pSess.ballPhysics.x <= 100 &&
        Number.isFinite(pSess.ballPhysics.y) &&
        pSess.ballPhysics.y >= 0 &&
        pSess.ballPhysics.y <= 100,
      'Player match ball coordinates must stay finite and bounded',
    );
    for (const ent of pSess.entities) {
      assert.ok(
        Number.isFinite(ent.x) &&
          ent.x >= 0 &&
          ent.x <= 100 &&
          Number.isFinite(ent.y) &&
          ent.y >= 0 &&
          ent.y <= 100,
        `Entity ${ent.id} must stay finite and bounded after tactic switch`,
      );
    }
  }

  // Manager Mode: live formation switches, touchline shouts, and substitutions during 24'-35'
  const { manager: mgrState, world: mgrWorld } = createManagerCareerWithPath(player, world, 'current_club');
  const mgrClub = mgrWorld.clubs[mgrState.clubId] ?? homeClub;
  const mgrOpp = clubs.find((c) => c.id !== mgrClub.id) ?? awayClub;
  const mgrFix: Fixture = {
    id: 'fix_mgr_tactic_continuity',
    week: 11,
    competitionType: 'league',
    competitionNameEn: 'National League',
    competitionNameTh: 'ลีกแห่งชาติ',
    homeClubId: mgrClub.id,
    awayClubId: mgrOpp.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
  };
  let mSess = createManagerMatchSession({
    fixture: mgrFix,
    homeClub: mgrClub,
    awayClub: mgrOpp,
    manager: mgrState,
    seed: `${seed}::mgr`,
  });
  mSess.phase = 'playing';
  mSess.minute = 24;
  let mgrSeq = mSess.ballPhysics?.seq ?? 0;
  for (let tick = 0; tick < 12; tick++) {
    if (tick === 2) {
      mSess = switchManagerFormationInMatch(mSess, '4-2-3-1');
    } else if (tick === 4) {
      mSess = applyManagerTouchlineShout(mSess, 'high_press');
    } else if (tick === 6 && mSess.managerBench && mSess.managerBench.length > 0) {
      const managedTeam = mSess.isHomeUser ? 'home' : 'away';
      const starter = mSess.entities.find((e) => e.team === managedTeam && e.role !== 'GK');
      const subIn = mSess.managerBench[0]!;
      if (starter) {
        mSess = makeManagerSubstitution(mSess, starter.id, subIn.id);
      }
    } else if (tick === 9) {
      mSess = switchManagerFormationInMatch(mSess, '3-5-2');
      mSess = applyManagerTouchlineShout(mSess, 'push_forward');
    }
    const prevMinute = mSess.minute;
    mSess = stepMatchMinute(mSess, player);
    assert.equal(mSess.minute, prevMinute + 1, 'Manager match clock must advance +1 every tick across live tactics');
    assert.ok(mSess.ballPhysics && mSess.ballPhysics.seq > mgrSeq, 'Manager ballPhysics.seq must advance every tick');
    mgrSeq = mSess.ballPhysics.seq;
    for (const ent of mSess.entities) {
      assert.ok(
        Number.isFinite(ent.x) &&
          ent.x >= 0 &&
          ent.x <= 100 &&
          Number.isFinite(ent.y) &&
          ent.y >= 0 &&
          ent.y <= 100 &&
          Number.isFinite(ent.targetX) &&
          Number.isFinite(ent.targetY),
        `Manager entity ${ent.id} must remain finite and bounded`,
      );
    }
  }

  // 2. Real goal-line, save deflection, post rebound, and miss bounds in resolveHighlightChoice
  let verifiedNonGoalOutcomes = 0;
  for (let k = 0; k < 60; k++) {
    let sess = createMatchSession({
      fixture: playerFix,
      homeClub,
      awayClub,
      player,
      seed: `${seed}::shot_physics::${k}`,
    });
    sess.phase = 'playing';
    sess.highlightsRemaining = [20 + (k % 50)];
    for (let m = 0; m < 76; m++) {
      sess = stepMatchMinute(sess, player);
      if (sess.phase === 'highlight' && sess.activeHighlight) break;
    }
    if (sess.phase === 'highlight' && sess.activeHighlight) {
      for (const opt of sess.activeHighlight.options) {
        for (const timing of [0.12, 0.5, 0.94]) {
          const res = resolveHighlightChoice(sess, opt.action, `${seed}::res::${k}::${opt.action}`, timing);
          const anim = res.nextSession.lastAnimation;
          const bp = res.nextSession.ballPhysics;
          const isRealGoal = anim?.type === 'goal';
          if (isRealGoal) {
            assert.ok(
              bp?.kind === 'goal_net' || bp?.kind === 'chip' || bp?.kind === 'shot_finesse',
              `Real goal animation (${opt.action}) must use goal_net, chip, or shot_finesse (got ${bp?.kind})`,
            );
            assert.equal(res.nextSession.refereeSignal, 'goal', `Real goal (${opt.action}) must set refereeSignal=goal`);
          } else if (res.outcome === 'miss' || res.outcome === 'saved' || bp?.kind === 'post_rebound' || bp?.kind === 'save_deflect') {
            verifiedNonGoalOutcomes += 1;
            assert.notEqual(bp?.kind, 'goal_net', `Non-goal outcome (${res.outcome} / ${opt.action}) must never use goal_net`);
            const endX = anim?.endX ?? bp?.targetX ?? 50;
            const endY = anim?.endY ?? bp?.targetY ?? 50;
            const insideGoalMouth = (endX >= 93.8 || endX <= 6.2) && endY >= 39.5 && endY <= 60.5;
            assert.equal(
              insideGoalMouth,
              false,
              `Non-goal outcome (${res.outcome} / ${opt.action}) must never finish inside goal mouth (got ${endX}, ${endY})`,
            );
            if (bp) {
              const bpInsideGoalMouth = (bp.targetX >= 93.8 || bp.targetX <= 6.2) && bp.targetY >= 39.5 && bp.targetY <= 60.5;
              assert.equal(
                bpInsideGoalMouth,
                false,
                `Non-goal ballPhysics target (${res.outcome} / ${opt.action}) must stay outside goal mouth (got ${bp.targetX}, ${bp.targetY})`,
              );
            }
          }
        }
      }
    }
  }
  assert.ok(verifiedNonGoalOutcomes >= 10, 'Expected sufficient non-goal highlight outcomes to verify goal-line boundaries');

  // 3. Source invariants for PitchCanvas 4-direction sprites, net gate, viewport locking, and z-index hierarchy
  const pitchSrc = fs.readFileSync('src/ui/PitchCanvas.tsx', 'utf8');
  assert.ok(pitchSrc.includes('isGoalOutcome'), 'PitchCanvas must gate net penetration/ripples on real goal outcomes');
  assert.ok(pitchSrc.includes('hasBounced'), 'PitchCanvas must render two-stage post ricochets and keeper parries');
  assert.ok(
    pitchSrc.includes('isFacingBack') && pitchSrc.includes('isFacingFront') && pitchSrc.includes('isSideView'),
    'PitchCanvas must render distinct 4-direction sprites (Back, Front, Left/Right Side)',
  );
  assert.ok(pitchSrc.includes('jersey back number patch'), 'PitchCanvas must draw jersey number patch on back-facing player sprites');

  const matchPageSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  assert.ok(matchPageSrc.includes('overflow-x-clip'), 'MatchPage root must use overflow-x-clip to keep sticky scoreboard working');
  assert.ok(matchPageSrc.includes('z-[60]') && matchPageSrc.includes('z-[62]'), 'MatchPage highlight & fulltime portals must use z-[60]/z-[62]');

  const heroSrc = fs.readFileSync('src/ui/HeroicCutInOverlay.tsx', 'utf8');
  assert.ok(heroSrc.includes('z-[65]'), 'HeroicCutInOverlay must layer at z-[65] above match highlight portals');

  const settingsSrc = fs.readFileSync('src/ui/SettingsModal.tsx', 'utf8');
  assert.ok(
    settingsSrc.includes('z-[70]') && settingsSrc.includes('z-[75]'),
    'Global Pixel Gear Settings button and modal must layer at z-[70]/z-[75] above all match modals',
  );

  const indexCssSrc = fs.readFileSync('src/index.css', 'utf8');
  assert.ok(indexCssSrc.includes('overflow-x: clip'), 'index.css must use overflow-x: clip rather than hidden on root');

  const appSrc = fs.readFileSync('src/App.tsx', 'utf8');
  assert.ok(appSrc.includes('--thai-font'), 'App.tsx must sync --thai-font CSS variable onto documentElement for portals');

  // 4. Clean Club Abbreviations & Legacy Save Sanitization
  assert.equal(formatCleanClubShortCode('DBN_G', 'Durban Club'), 'DBN');
  assert.equal(formatCleanClubShortCode('CPT_M', 'Cape Town'), 'CPT');
  assert.equal(formatCleanClubShortCode('REC_E', 'Recife'), 'REC');
  assert.equal(formatCleanClubShortCode('__ab-1_', 'Fallback'), 'AB1');

  for (const club of Object.values(world.clubs)) {
    assert.ok(
      /^[A-Z0-9]{2,3}$/.test(club.shortCode),
      `Club ${club.name} shortCode "${club.shortCode}" must contain only 2-3 clean alphanumeric chars`,
    );
    assert.equal(club.shortCode.includes('_'), false, `Club shortCode "${club.shortCode}" must not contain underscore`);
  }

  // Legacy slot sanitization checks (DBN_G shortCode + legacy 'ด้วยวัย X สัปดาห์' news item)
  const legacySlot: SaveSlot = {
    slotId: 'legacy_sanitize_test',
    updatedAt: new Date().toISOString(),
    player,
    world: {
      ...world,
      clubs: {
        ...world.clubs,
        [homeClub.id]: {
          ...homeClub,
          shortCode: 'DBN_G',
        },
      },
      newsFeed: [
        {
          id: 'legacy_age_news',
          week: 2,
          season: 1,
          textEn: 'Signs pro contract at age 16 weeks',
          textTh: 'เซ็นสัญญาอาชีพด้วยวัย 16 สัปดาห์ กับทีมทดสอบ',
        },
      ],
    },
    managerMode: null,
  };
  const sanitizedSlot = normalizeLoadedSlot(legacySlot);
  assert.equal(sanitizedSlot.world.clubs[homeClub.id]?.shortCode, 'DBN', 'normalizeLoadedSlot must sanitize DBN_G to DBN');
  assert.equal(
    sanitizedSlot.world.newsFeed[0]?.textTh.includes('สัปดาห์'),
    false,
    'normalizeLoadedSlot must sanitize legacy สัปดาห์ player age news to ปี',
  );
  assert.ok(
    sanitizedSlot.world.newsFeed[0]?.textTh.includes('ด้วยวัย 16 ปี'),
    'normalizeLoadedSlot must convert legacy ด้วยวัย 16 สัปดาห์ to ด้วยวัย 16 ปี',
  );

  // 5. Pro / Transfer Signing News displays age in years (ปี), never weeks (สัปดาห์)
  const transferTarget = awayClub;
  const transferOffer = {
    id: 'offer_age_years_test',
    clubId: transferTarget.id,
    weeklyWage: 5000,
    signingBonus: 12000,
    years: 3,
    appearanceBonus: 250,
    goalBonus: 400,
    squadRole: 'starter' as SquadRole,
    isLoan: false,
    isRivalClub: false,
    expiresWeek: world.week + 2,
    releaseClause: 250000,
  };
  const accepted = acceptTransferOffer(player, world, transferOffer);
  const transferNews = accepted.world.newsFeed[0];
  assert.ok(transferNews, 'acceptTransferOffer must prepend signing news');
  assert.ok(
    transferNews.textTh.includes(`ด้วยวัย ${player.age} ปี`),
    `Signing Thai headline must display age in ปี (got: ${transferNews.textTh})`,
  );
  assert.ok(
    transferNews.textEn.includes(`at age ${player.age}`),
    `Signing English headline must display age in years (got: ${transferNews.textEn})`,
  );
  assert.equal(
    /ด้วยวัย\s+\d+\s+สัปดาห์/.test(transferNews.textTh),
    false,
    'Signing headline must never express player age in สัปดาห์',
  );
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;
  assert.equal(
    collisionRegex.test(transferNews.textTh),
    false,
    `Signing Thai headline must obey bilateral spacing: ${transferNews.textTh}`,
  );
}

function testNextLevelStadiumSetPiecesAndMomentum() {
  const seed = 'next_level_stadium_seed';
  const birth = rollBirthDestiny(seed);
  const world = generateWorldUniverse(seed, 'male', birth);
  const makePlayer = (pos: 'FWD' | 'GK' | 'CB') => {
    const base = createInitialPlayerState({
      name: `Test ${pos}`,
      gender: 'male',
      preferredPosition: pos === 'CB' ? 'DEF' : pos,
      birth,
      appearance: rollRandomAppearance(`${seed}_${pos}`, 'male'),
      world,
    });
    return pos === 'CB' ? { ...base, primaryRole: 'CB' as const } : base;
  };

  const striker = makePlayer('FWD');
  const gk = makePlayer('GK');
  const cb = makePlayer('CB');
  const clubs = Object.values(world.clubs);
  const homeClub = world.clubs[striker.contract.clubId] ?? clubs[0]!;
  const awayClub = clubs.find((c) => c.id !== homeClub.id) ?? clubs[1]!;
  const fix: Fixture = {
    id: 'fix_next_level_test',
    week: 12,
    competitionType: 'league',
    competitionNameEn: 'National League',
    competitionNameTh: 'ลีกแห่งชาติ',
    homeClubId: homeClub.id,
    awayClubId: awayClub.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
  };

  // 1. Sunset weather generation across deterministic seeds + initial momentumHome = 50
  const seenWeathers = new Set<string>();
  for (let i = 0; i < 48; i++) {
    const s = createMatchSession({
      fixture: fix,
      homeClub,
      awayClub,
      player: striker,
      seed: `weather_seed_${i}`,
    });
    seenWeathers.add(s.weather);
    assert.equal(s.momentumHome, 50, 'New match session must initialize momentumHome at 50');
  }
  assert.ok(seenWeathers.has('sunset'), 'Expected sunset weather to be generated in match sessions');
  assert.ok(seenWeathers.has('night') && seenWeathers.has('rain'), 'Expected night and rain conditions');

  const iconSrc = fs.readFileSync('src/ui/PixelIcon.tsx', 'utf8');
  assert.ok(iconSrc.includes('sunset:'), 'PixelIcon.tsx must include a 24x24 sunset pixel icon');

  // 2. Separate Free Kick, Penalty Kick, and Corner Kick scenarios with target-zone options via stepMatchMinute
  let sawFreeKick = false;
  let sawPenaltyKick = false;
  let sawCornerKick = false;
  for (let i = 0; i < 220; i++) {
    const hlMin = 10 + (i % 70);
    const iterFix = { ...fix, id: `fix_set_piece_${i}` };
    const s = createMatchSession({
      fixture: iterFix,
      homeClub,
      awayClub,
      player: striker,
      seed: `set_piece_seed_${i}`,
    });
    const next = stepMatchMinute(
      { ...s, phase: 'playing', minute: hlMin - 1, highlightsRemaining: [hlMin] },
      striker,
    );
    const hl = next.activeHighlight;
    if (!hl) continue;
    if (hl.scenario === 'free_kick') {
      sawFreeKick = true;
      const acts = hl.options.map((o) => o.action);
      assert.ok(
        acts.includes('top_corner_curl') && acts.includes('low_under_wall'),
        'free_kick highlight must offer target-zone choices (top_corner_curl, low_under_wall)',
      );
    } else if (hl.scenario === 'penalty_kick') {
      sawPenaltyKick = true;
      const acts = hl.options.map((o) => o.action);
      assert.ok(
        acts.includes('placed_corner_pen') && acts.includes('panenka_chip'),
        'penalty_kick highlight must offer target-zone choices (placed_corner_pen, panenka_chip)',
      );
    } else if (hl.scenario === 'corner_kick') {
      sawCornerKick = true;
      const acts = hl.options.map((o) => o.action);
      assert.ok(
        acts.includes('far_post_whip') &&
          acts.includes('near_post_flick') &&
          acts.includes('short_corner_play'),
        'corner_kick highlight must offer delivery choices (far_post_whip, near_post_flick, short_corner_play)',
      );
    }
    if (sawFreeKick && sawPenaltyKick && sawCornerKick) break;
  }
  assert.ok(sawFreeKick, 'Attacker must experience interactive free_kick set-piece highlights');
  assert.ok(sawPenaltyKick, 'Attacker must experience interactive penalty_kick set-piece highlights');
  assert.ok(sawCornerKick, 'Attacker must experience interactive corner_kick set-piece highlights');

  // GK and CB must remain strictly excluded from attacker corner_kick & penalty_kick
  for (let i = 0; i < 80; i++) {
    const sGk = createMatchSession({
      fixture: fix,
      homeClub,
      awayClub,
      player: gk,
      seed: `gk_sp_guard_${i}`,
    });
    const nextGk = stepMatchMinute(
      { ...sGk, phase: 'playing', minute: 39, highlightsRemaining: [40] },
      gk,
    );
    if (nextGk.activeHighlight) {
      assert.notEqual(nextGk.activeHighlight.scenario, 'corner_kick', 'GK must not receive attacking corner_kick');
      assert.notEqual(nextGk.activeHighlight.scenario, 'penalty_kick', 'GK must not receive attacking penalty_kick');
    }

    const sCb = createMatchSession({
      fixture: fix,
      homeClub,
      awayClub,
      player: cb,
      seed: `cb_sp_guard_${i}`,
    });
    const nextCb = stepMatchMinute(
      { ...sCb, phase: 'playing', minute: 39, highlightsRemaining: [40] },
      cb,
    );
    if (nextCb.activeHighlight) {
      assert.notEqual(nextCb.activeHighlight.scenario, 'corner_kick', 'CB must not receive attacking corner_kick kicker scenario');
      assert.notEqual(nextCb.activeHighlight.scenario, 'penalty_kick', 'CB must not receive attacking penalty_kick');
    }
  }

  // 3. Momentum gauge bounds + Manager touchlineBanner emission
  let prog = createMatchSession({
    fixture: fix,
    homeClub,
    awayClub,
    player: striker,
    seed: 'momentum_test',
  });
  prog = { ...prog, phase: 'playing', highlightsRemaining: [] };
  for (let m = 0; m < 15; m++) {
    prog = stepMatchMinute(prog, striker);
    const mh = prog.momentumHome ?? 50;
    assert.ok(mh >= 10 && mh <= 90, `momentumHome must remain clamped [10, 90] (got ${mh})`);
  }

  const { manager: mgrState, world: mgrWorld } = createManagerCareerWithPath(
    striker,
    world,
    'current_club',
  );
  const mgrHomeClub = mgrWorld.clubs[mgrState.clubId] ?? homeClub;
  const mgrAwayClub = clubs.find((c) => c.id !== mgrHomeClub.id) ?? awayClub;
  const mgrBannerFix: Fixture = {
    ...fix,
    id: 'fix_mgr_banner_test',
    homeClubId: mgrHomeClub.id,
    awayClubId: mgrAwayClub.id,
  };
  const mgrSess = {
    ...createManagerMatchSession({
      fixture: mgrBannerFix,
      homeClub: mgrHomeClub,
      awayClub: mgrAwayClub,
      manager: mgrState,
      seed: 'mgr_banner_test',
    }),
    phase: 'playing' as const,
  };
  const shouted = applyManagerTouchlineShout(mgrSess, 'push_forward');
  assert.ok(shouted.touchlineBanner, 'applyManagerTouchlineShout must emit touchlineBanner');
  assert.notEqual(shouted.momentumHome, 50, 'applyManagerTouchlineShout must shift momentumHome');

  // 4. PitchCanvas & MatchPage source invariants for stadium atmosphere, skill poses & momentum HUD
  const pitchSrc = fs.readFileSync('src/ui/PitchCanvas.tsx', 'utf8');
  assert.ok(pitchSrc.includes("sess.weather === 'sunset'"), 'PitchCanvas must render Golden Sunset lighting');
  assert.ok(pitchSrc.includes('camera flashes'), 'PitchCanvas must render camera flashes in stadium stands');
  assert.ok(pitchSrc.includes('isKneeSlide') && pitchSrc.includes('isDribbling'), 'PitchCanvas must render knee-slide celebrations and dribble animations');
  assert.ok(pitchSrc.includes('top_corner_curl') && pitchSrc.includes('panenka_chip'), 'PitchCanvas must render directional preview lanes for new set-piece options');

  const matchPageSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  assert.ok(matchPageSrc.includes('MOMENTUM'), 'MatchPage must render the live Match Momentum Tug-of-War gauge');
  assert.ok(matchPageSrc.includes('SET PIECE TARGET'), 'MatchPage must badge set-piece highlights cleanly');
  assert.ok(matchPageSrc.includes('touchlineBanner'), 'MatchPage must render animated manager touchline banners');
}

function testThreeWeekBlockOffersAndDreamTeam(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. Dream Team Club & Odd-Team Thai Division 1 Round-Robin Schedule Integrity
  const thaiBirth = {
    ...rollBirthDestiny('THAI-DREAM-TEAM-2026'),
    nationId: 'tha',
    regionTier: 3 as const,
  };
  const world = generateWorldUniverse(thaiBirth.seed, 'male', thaiBirth);
  const thaiT1 = world.leagues.find((l) => l.id === 'lg_tha_t1')!;
  assert.ok(thaiT1, 'lg_tha_t1 must exist');
  assert.equal(thaiT1.clubIds.length, 15, 'Thai Top Division must have 15 clubs including Dream Team');
  assert.ok(thaiT1.clubIds.includes(DREAM_TEAM_CLUB_ID), 'Dream Team must be in lg_tha_t1');

  const dtClub = world.clubs[DREAM_TEAM_CLUB_ID]!;
  assert.ok(dtClub && isDreamTeamClub(dtClub));
  assert.equal(dtClub.name, 'Dream Team');
  assert.equal(dtClub.nameTh, 'ดรีมทีม');
  assert.equal(dtClub.stadiumName, 'Daniel Golden Dome');
  assert.equal(dtClub.reputation, 79);
  assert.equal(dtClub.managerName, DREAM_TEAM_STAFF.managerName);

  // Odd-team schedule must never emit '__BYE__' fixtures and must give every lg_tha_t1 club 28 matches
  const directThaiT1Fixtures = generateSeasonFixturesForLeague(
    thaiT1,
    world.clubs,
    1,
    undefined,
    DREAM_TEAM_CLUB_ID,
  );
  assert.equal(
    directThaiT1Fixtures.some((f) => f.homeClubId === '__BYE__' || f.awayClubId === '__BYE__'),
    false,
    'BYE placeholder clubs must never leak into fixtures',
  );
  const dtLeagueFixtures = directThaiT1Fixtures.filter(
    (f) => f.competitionType === 'league' && (f.homeClubId === DREAM_TEAM_CLUB_ID || f.awayClubId === DREAM_TEAM_CLUB_ID),
  );
  assert.equal(dtLeagueFixtures.length, 28, '15-team double round-robin must schedule 28 league matches per club');

  // 2. Prestige-Gated Randomized Starting Club Offers (Dream Team Rare ~5-8% Spawn)
  let dreamOfferCount = 0;
  let dreamOfferResult: {
    offers: ReturnType<typeof generateStartingClubOffers>;
    player: PlayerState;
    world: WorldState;
    birth: BirthDestiny;
  } | null = null;
  for (let i = 0; i < 240; i++) {
    const probeBirth: BirthDestiny = {
      ...rollBirthDestiny(`THAI-RARITY-PROBE-${i}`),
      nationId: 'tha',
      regionTier: (i % 3 === 0 ? 1 : i % 3 === 1 ? 2 : 3) as 1 | 2 | 3,
    };
    const probeWorld = generateWorldUniverse(probeBirth.seed, 'male', probeBirth);
    const probePlayer = createInitialPlayerState({
      name: `Thai Probe ${i}`,
      gender: 'male',
      preferredPosition: 'CM',
      appearance: rollRandomAppearance(`PROBE-LOOK-${i}`, 'male'),
      birth: probeBirth,
      world: probeWorld,
    });
    const probeOffers = generateStartingClubOffers(probePlayer, probeBirth, probeWorld);
    assert.ok(
      probeOffers.length >= 3 && probeOffers.length <= 5,
      `Expected 3-5 starting club offers, got ${probeOffers.length}`,
    );
    if (probeOffers.some((o) => o.clubId === DREAM_TEAM_CLUB_ID)) {
      dreamOfferCount += 1;
      if (!dreamOfferResult) {
        dreamOfferResult = {
          offers: probeOffers,
          player: probePlayer,
          world: probeWorld,
          birth: probeBirth,
        };
      }
    }
  }
  assert.ok(
    dreamOfferCount >= 2 && dreamOfferCount <= 48,
    `Dream Team offer rate must be prestige-gated (~5-8%), got ${dreamOfferCount}/240`,
  );
  assert.ok(dreamOfferResult, 'Must hit at least one Dream Team rare offer within 240 seeds');

  // Non-Thai birth also receives 3-5 randomized starting offers
  const engBirth = { ...rollBirthDestiny('ENG-OFFERS-SEED'), nationId: 'eng', regionTier: 1 as const };
  const engWorld = generateWorldUniverse(engBirth.seed, 'male', engBirth);
  const engPlayer = createInitialPlayerState({
    name: 'London Kid',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('ENG-LOOK', 'male'),
    birth: engBirth,
    world: engWorld,
  });
  const engOffers = generateStartingClubOffers(engPlayer, engBirth, engWorld);
  assert.ok(engOffers.length >= 3 && engOffers.length <= 5);

  const dreamOffer = dreamOfferResult.offers.find((o) => o.clubId === DREAM_TEAM_CLUB_ID)!;
  assert.ok(isDreamTeamClub(dreamOffer.clubId));
  const signedRes = selectStartingClubOffer(dreamOfferResult.player, dreamOfferResult.world, dreamOffer);
  assert.equal(signedRes.player.contract.clubId, DREAM_TEAM_CLUB_ID);
  assert.equal(signedRes.player.contract.weeklyWage, dreamOffer.weeklyWage);
  assert.equal(signedRes.player.money, dreamOfferResult.player.money + dreamOffer.signingBonus);
  assert.equal(signedRes.world.teammates.length, 22, 'Dream Team player mode must spawn all 22 named squadmates');
  const signedDtLeagueFixtures = signedRes.world.fixtures.filter(
    (f) => f.competitionType === 'league' && (f.homeClubId === DREAM_TEAM_CLUB_ID || f.awayClubId === DREAM_TEAM_CLUB_ID),
  );
  assert.equal(signedDtLeagueFixtures.length, 28, 'Signed Dream Team schedule must generate all 28 Thai D1 league fixtures');

  // Verify iconic Dream Team roster names in both Player mode and Manager mode
  const expectedNames = ['Ohm', 'Smart', 'Ter', 'Korn', 'Mhee Pooh', 'Wai', 'Bonus', 'Natee', 'Jeng', 'Man', 'iPhone', 'Gino', 'Klang-To', 'Khon Khao Bok Ku Mai Kaeng', 'Kaew'];
  for (const nm of expectedNames) {
    assert.ok(
      signedRes.world.teammates.some((tm) => tm.name === nm),
      `Missing Dream Team teammate ${nm} in Player Mode`,
    );
  }
  assert.equal(DREAM_TEAM_SQUAD_SPECS.length, 22);

  const mgrDream = createManagerCareerWithPath(
    { ...signedRes.player, retired: true, age: 34, contract: { ...signedRes.player.contract, clubId: DREAM_TEAM_CLUB_ID } },
    signedRes.world,
    'current_club',
  );
  for (const nm of expectedNames) {
    assert.ok(
      (mgrDream.manager.squad ?? []).some((sq) => sq.name === nm),
      `Missing Dream Team squad player ${nm} in Manager Mode`,
    );
  }

  // 3. 3-Week Progression Block: Match-Stop Guard, 9/9 AP Reset & Multi-Event Queue
  const dtWorld = signedRes.world;
  const dtPlayer = signedRes.player;
  const matchGapWorld: WorldState = {
    ...dtWorld,
    week: 1,
    fixtures: dtWorld.fixtures.map((f) =>
      f.homeClubId === DREAM_TEAM_CLUB_ID || f.awayClubId === DREAM_TEAM_CLUB_ID
        ? { ...f, played: f.week < 3, week: f.week < 3 ? f.week : Math.max(3, f.week) }
        : f,
    ),
  };
  // Put an explicit fixture at week 3 so advancing from week 1 stops cleanly at week 3 after 2 weeks
  const stopTestWorld: WorldState = {
    ...matchGapWorld,
    fixtures: [
      {
        id: 'fx_stop_w3',
        week: 3,
        competitionType: 'league',
        competitionNameEn: 'Thai Top Division',
        competitionNameTh: 'ไทยลีก 1',
        homeClubId: DREAM_TEAM_CLUB_ID,
        awayClubId: thaiT1.clubIds.find((id) => id !== DREAM_TEAM_CLUB_ID)!,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
      },
      ...matchGapWorld.fixtures.filter((f) => f.week !== 2),
    ],
  };
  const stopRes = advanceThreeWeekBlock(
    { ...dtPlayer, injury: null, weeklyActionsRemaining: 0 },
    stopTestWorld,
  );
  assert.equal(stopRes.stoppedForMatch, true, 'advanceThreeWeekBlock must stop early when a playable match is reached');
  assert.equal(stopRes.weeksAdvanced, 2);
  assert.equal(stopRes.world.week, 3);
  assert.equal(hasPlayableMatchInWeek(stopRes.player, stopRes.world), true);
  assert.equal(stopRes.player.weeklyActionsRemaining, 6, '2-week advance grants 2 x 3 = 6 AP');
  assert.equal(stopRes.player.allocatedBlockActions, 6);
  assert.equal(stopRes.player.allocatedFreeRests, 2);

  // No-match 3-week block advances full 3 weeks
  const noMatchWorld: WorldState = {
    ...stopTestWorld,
    week: 1,
    fixtures: [],
  };
  const clearBlockRes = advanceThreeWeekBlock(
    { ...dtPlayer, injury: null, weeklyActionsRemaining: 0 },
    noMatchWorld,
  );
  assert.equal(clearBlockRes.stoppedForMatch, false);
  assert.equal(clearBlockRes.weeksAdvanced, 3);
  assert.equal(clearBlockRes.world.week, 4);
  assert.equal(clearBlockRes.player.weeklyActionsRemaining, 9);

  // Backward compatibility migration for legacy 3 AP & boolean rest/physio flags
  const legacyBlockSlot: SaveSlot = {
    slotId: 'legacy_block_mig',
    updatedAt: new Date().toISOString(),
    player: {
      ...dtPlayer,
      weeklyActionsRemaining: 2,
      weeklyFreeRestsUsed: undefined,
      weeklyPaidPhysiosUsed: undefined,
      weeklyFreeRestUsed: true,
      weeklyPaidPhysioUsed: true,
      injury: {
        id: 'inj_hamstring',
        nameEn: 'Hamstring Strain',
        nameTh: 'กล้ามเนื้อแฮมสตริงตึง',
        severity: 'minor',
        weeksRemaining: 3,
        usedPainkillers: false,
        rehabChosenThisWeek: true,
        sidelinedStudyUsedThisWeek: true,
      },
    },
    world: dtWorld,
    managerMode: null,
  };
  const normBlock = normalizeLoadedSlot(legacyBlockSlot);
  assert.equal(normBlock.player.weeklyActionsRemaining, 2);
  assert.equal(normBlock.player.weeklyFreeRestsUsed, 3);
  assert.equal(normBlock.player.weeklyPaidPhysiosUsed, 3);
  assert.equal(normBlock.player.injury?.rehabSessionsUsed, 3);
  assert.equal(normBlock.player.injury?.sidelinedStudySessionsUsed, 3);

  // 4. Dream Team Match Banter Bubbles & Exclusive Life Events
  const oppClub = dtWorld.clubs[thaiT1.clubIds.find((id) => id !== DREAM_TEAM_CLUB_ID)!]!;
  let dtSess = createMatchSession({
    fixture: dtLeagueFixtures[0]!,
    homeClub: dtClub,
    awayClub: oppClub,
    player: dtPlayer,
    seed: dtWorld.seed,
  });
  assert.ok(dtSess.activeBanterBubble, 'Dream Team match session must initialize live banter speech bubble');
  dtSess = { ...dtSess, phase: 'playing', highlightsRemaining: [] };
  let sawMinuteBanterChange = false;
  const firstBanterId = dtSess.activeBanterBubble?.id;
  for (let m = 1; m <= 16; m++) {
    dtSess = stepMatchMinute(dtSess, dtPlayer);
    if (dtSess.activeBanterBubble && dtSess.activeBanterBubble.id !== firstBanterId) {
      sawMinuteBanterChange = true;
    }
  }
  assert.ok(sawMinuteBanterChange, 'Dream Team match must rotate activeBanterBubble commentary dynamically');

  // Verify Dream Team exclusive events stay strictly scoped to Dream Team & comply with Thai spacing + zero emoji
  const dtExclusiveEvents = CURATED_LIFE_EVENTS.filter((e) => e.clubId === DREAM_TEAM_CLUB_ID);
  assert.ok(dtExclusiveEvents.length >= 5, 'Expected >= 5 Dream Team exclusive life events');
  for (const evt of dtExclusiveEvents) {
    assert.equal(emojiRegex.test(evt.titleTh) || emojiRegex.test(evt.bodyTh), false);
    assert.equal(collisionRegex.test(evt.titleTh), false, `Thai spacing collision in ${evt.id} title: ${evt.titleTh}`);
    assert.equal(collisionRegex.test(evt.bodyTh), false, `Thai spacing collision in ${evt.id} body: ${evt.bodyTh}`);
    for (const ch of evt.choices) {
      assert.equal(collisionRegex.test(ch.labelTh), false, `Thai spacing collision in ${evt.id} choice: ${ch.labelTh}`);
      assert.equal(collisionRegex.test(ch.resultTh), false, `Thai spacing collision in ${evt.id} result: ${ch.resultTh}`);
    }
  }
  for (let s = 0; s < 30; s++) {
    const pickedOther = pickWeeklyLifeEvent(engPlayer, engWorld, `OTHER-CLUB-${s}`);
    assert.notEqual(pickedOther.event.clubId, DREAM_TEAM_CLUB_ID, 'Non-Dream Team clubs must never receive Dream Team exclusive events');
  }

  // 5. UI Source Verification for Offers Modal, 3-Week Block & Match Speech Bubble
  const offersModalSrc = fs.readFileSync('src/ui/StartingClubOffersModal.tsx', 'utf8');
  assert.ok(offersModalSrc.includes('StartingClubOffersModal') && offersModalSrc.includes('DREAM_TEAM_STAFF'));
  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  assert.ok(hubSrc.includes('advanceThreeWeekBlock') && hubSrc.includes('MAX_BLOCK_ACTIONS') && hubSrc.includes('DREAM_TEAM_STAFF'));
  const matchSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  assert.ok(matchSrc.includes('activeBanterBubble'));
}

function testUnifiedEditionSystems(): void {
  const birth = rollBirthDestiny('UNIFIED-EDITION-SEED-2026');
  const world = generateWorldUniverse(birth.seed, 'male', birth);
  const basePlayer = createInitialPlayerState({
    name: 'Unified Legend',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('UNIFIED-LOOK', 'male'),
    birth,
    world,
    difficultyMode: 'legend',
  });

  // 1. Difficulty Mode scaling, timing window & Legend Badges
  assert.equal(basePlayer.difficultyMode, 'legend');
  assert.equal(evaluatePrecisionTiming(0.59, 'normal').grade, 'sweet_spot');
  assert.notEqual(
    evaluatePrecisionTiming(0.595, 'legend').grade,
    'sweet_spot',
    'Legend difficulty has tighter timing sweet spot (0.085 vs 0.13)',
  );
  assert.ok(
    getWeeklyTaxRate(15000, 'legend') > getWeeklyTaxRate(15000, 'normal'),
    'Legend difficulty tax rate must exceed Normal',
  );
  const villaAsset = LIFESTYLE_ASSETS.find((a) => a.id === 'house_villa') ?? LIFESTYLE_ASSETS.find((a) => a.category === 'rental')!;
  if (villaAsset.category === 'rental' || villaAsset.category === 'investment') {
    assert.ok(
      getAssetEffectiveCost(villaAsset, 'legend') > getAssetEffectiveCost(villaAsset, 'normal'),
      'Hardcore/Legend business & rental costs must scale above Normal',
    );
  }
  const legendWithHonors = {
    ...basePlayer,
    careerAppearances: 200,
    careerGoals: 320,
    trophiesWon: [
      { season: 4, nameEn: 'World Crown', nameTh: 'แชมป์โลก', type: 'world_cup' as const },
      { season: 5, nameEn: 'League Crown', nameTh: 'แชมป์ลีก', type: 'league' as const },
    ],
  };
  const legendBadges = evaluateLegendBadges(legendWithHonors);
  assert.ok(legendBadges.includes('legend_survivor') && legendBadges.includes('legend_300_goals') && legendBadges.includes('legend_world_champion'));

  // 2. Fixture-driven advance preview & AP-free rests
  const preview = previewNextFixtureAdvance(basePlayer, world);
  assert.ok(preview.weeksToAdvance >= 1 && preview.weeksToAdvance <= 3);
  assert.equal(preview.allocatedAp, preview.weeksToAdvance * 3);
  assert.equal(preview.allocatedRests, preview.weeksToAdvance);

  // 3. Auditable FinancialPeriodBreakdown & idempotency
  const advRes = advanceThreeWeekBlock(
    { ...basePlayer, money: 10000, contract: { ...basePlayer.contract, weeklyWage: 2500 } },
    world,
  );
  const stmt = advRes.player.lastFinancialStatement;
  assert.ok(stmt, 'Advancing time must record FinancialPeriodBreakdown');
  assert.equal(
    stmt.openingBalance + stmt.totalIncome - stmt.totalExpenses,
    stmt.closingBalance,
    'Financial ledger arithmetic must balance exactly',
  );
  assert.equal(advRes.player.money, stmt.closingBalance);
  const dupKeyCheck = advanceThreeWeekBlock(advRes.player, world);
  assert.equal(dupKeyCheck.player.lastFinancialStatement?.periodKey, stmt.periodKey);
  assert.equal(dupKeyCheck.player.money, stmt.closingBalance, 'Re-running same periodKey must be idempotent');

  // Verify match bonus settlement does not double-count into next weekly ledger
  const sampleClub = resolveFixtureClub(basePlayer.contract.clubId, world);
  const bonusFix: Fixture = {
    id: 'fx_bonus_audit',
    week: world.week,
    competitionType: 'league',
    competitionNameEn: 'Audit League',
    competitionNameTh: 'ลีกทดสอบบัญชี',
    homeClubId: sampleClub.id,
    awayClubId: sampleClub.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
  };
  const bonusSess: MatchSession = {
    ...createMatchSession({
      fixture: bonusFix,
      homeClub: sampleClub,
      awayClub: sampleClub,
      player: basePlayer,
      seed: world.seed,
    }),
    phase: 'fulltime',
    homeGoals: 2,
    awayGoals: 0,
    playerGoals: 2,
    playerRating: 8.4,
  };
  const postBonus = applyMatchResult(
    { ...basePlayer, money: 10000, contract: { ...basePlayer.contract, appearanceBonus: 300, goalBonus: 400 } },
    world,
    bonusSess,
  );
  const mStmt = postBonus.player.lastFinancialStatement;
  assert.ok(mStmt && mStmt.bonusIncome > 0);
  assert.equal(mStmt.openingBalance + mStmt.totalIncome - mStmt.totalExpenses, mStmt.closingBalance);
  const afterMatchAdv = advanceThreeWeekBlock(postBonus.player, postBonus.world);
  const aStmt = afterMatchAdv.player.lastFinancialStatement!;
  assert.equal(aStmt.openingBalance + aStmt.totalIncome - aStmt.totalExpenses, aStmt.closingBalance);
  assert.equal(afterMatchAdv.player.money, aStmt.closingBalance);

  // 4. 28-Goal Legacy Bucket List & Retirement Statue tiers
  assert.equal(LEGACY_BUCKET_LIST.length, 28, 'Unified Edition must define 28 Legacy Bucket List milestones');
  const richHero: PlayerState = {
    ...legendWithHonors,
    ovr: 92,
    careerAppearances: 520,
    careerAssists: 160,
    bestSeasonGoals: 42,
    oneClubSeasons: 9,
    captainSeasons: 6,
    nationalTeamCapped: true,
    nationalCaps: 110,
    nationalGoals: 65,
    nationalCaptain: true,
    careerEarnings: 55_000_000,
    money: 15_000_000,
    worldCupsWon: 1,
    trophiesWon: [
      ...legendWithHonors.trophiesWon,
      { season: 5, nameEn: 'Domestic Cup', nameTh: 'บอลถ้วยในประเทศ', type: 'domestic_cup' as const },
    ],
    awardsWon: [
      { season: 5, age: 23, awardId: 'world_best', nameEn: 'World Golden Ball', nameTh: 'ลูกบอลทองคำ', clubName: 'Dream Team' },
      { season: 5, age: 23, awardId: 'golden_boot', nameEn: 'Golden Boot', nameTh: 'รองเท้าทองคำ', clubName: 'Dream Team' },
      { season: 6, age: 24, awardId: 'golden_boot', nameEn: 'Golden Boot', nameTh: 'รองเท้าทองคำ', clubName: 'Dream Team' },
    ],
  };
  const bktEval = evaluateLegacyBucketList(richHero, world);
  assert.ok(Object.keys(bktEval.player.legacyBucketList ?? {}).length >= 12);
  const mythicTier = computeRetirementStatueTier(
    Object.fromEntries(LEGACY_BUCKET_LIST.slice(0, 22).map((b) => [b.id, { season: 10, week: 1 }])),
  );
  assert.equal(mythicTier, 'mythic');

  // 5. Lifelong AI Prodigy Rivals & Head-to-Head Match Detection
  assert.equal(world.prodigyRivals?.length, 2, 'World must generate 2 lifelong AI prodigy rivals');
  const rival0 = world.prodigyRivals![0]!;
  const rivalClub = resolveFixtureClub(rival0.currentClubId, world);
  const dummyFix: Fixture = {
    id: 'fx_rival_clash',
    week: world.week,
    competitionType: 'league',
    competitionNameEn: 'Clash League',
    competitionNameTh: 'ลีกปะทะคู่แข่ง',
    homeClubId: basePlayer.contract.clubId,
    awayClubId: rivalClub.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
  };
  const clashSess = createMatchSession({
    fixture: dummyFix,
    homeClub: resolveFixtureClub(basePlayer.contract.clubId, world),
    awayClub: rivalClub,
    player: basePlayer,
    seed: world.seed,
    rivalInOpponentClub: {
      rivalId: rival0.id,
      rivalName: rival0.name,
      rivalOvr: rival0.ovr,
      rivalGoals: 0,
    },
  });
  assert.equal(clashSess.rivalInOpponentClub?.rivalName, rival0.name);

  // 6. 4-Year World Championship Cycle & 30-Season Living World Bounds
  assert.ok(world.internationalCycle, 'World must initialize internationalCycle');
  let simWorld: WorldState = {
    ...world,
    season: 4,
    internationalCycle: buildInternationalCycleState(4, world, richHero),
  };
  const wcRes = resolveSeasonWorldCupAndContinentalCycle(richHero, simWorld);
  assert.ok((wcRes.internationalCycle.worldCupWinnersHistory.length ?? 0) >= 1, 'Season 4 must archive World Cup champion');

  let longPlayer = { ...richHero };
  for (let s = 1; s <= 32; s++) {
    const stepRivals = stepRivalsWeekly(simWorld, longPlayer, 20);
    simWorld = {
      ...simWorld,
      season: s,
      prodigyRivals: stepRivals.rivals,
    };
    const evo = evolveLivingWorldSeason(longPlayer, simWorld);
    simWorld = {
      ...simWorld,
      ...evo,
    };
  }
  assert.ok((simWorld.worldCohortStars?.length ?? 0) <= 44, 'Active AI star cohort must remain strictly bounded <= 44 across 32 seasons');
  assert.ok((simWorld.teamOfTheEraHistory?.length ?? 0) >= 7, 'Every 4-season World Cup cycle must archive Team of the Era');
  assert.ok((simWorld.allTimeLeaderboards?.goals.length ?? 0) >= 5, 'All-time leaderboards must remain populated');

  // 7. Post-Retirement Club Ownership Upgrades
  const retired = retirePlayerAndCreateEnding(longPlayer, simWorld);
  const mgrInit = createManagerCareerWithPath(retired.player, simWorld, 'current_club');
  const upgCost = getOwnershipUpgradeCost('stadium', 1, retired.player.difficultyMode);
  assert.ok(upgCost > 0);
  const richMgr = {
    ...mgrInit.manager,
    ownershipUpgrades: {
      ...(mgrInit.manager.ownershipUpgrades ?? {
        clubBudget: 5_000_000,
        stadiumLevel: 1,
        academyLevel: 1,
        trainingLevel: 1,
        scoutingLevel: 1,
        brandingLevel: 1,
        totalInvested: 0,
      }),
      clubBudget: 5_000_000,
    },
  };
  const upgRes = upgradeOwnedClubFacility(richMgr, simWorld, retired.player, 'stadium');
  assert.equal(upgRes.ok, true);
  assert.equal(upgRes.manager.ownershipUpgrades?.stadiumLevel, 2);
  assert.ok(Object.keys(CLUB_FACILITY_META).length === 5);

  // 8. Legacy Save Slot Migration
  const oldSaveSlot: SaveSlot = {
    slotId: 'old_pre_unified',
    updatedAt: new Date().toISOString(),
    player: {
      ...basePlayer,
      difficultyMode: undefined,
      allocatedBlockActions: undefined,
      allocatedFreeRests: undefined,
      legacyBucketList: undefined,
    },
    world: {
      ...world,
      prodigyRivals: undefined,
      internationalCycle: undefined,
      worldCohortStars: undefined,
      allTimeLeaderboards: undefined,
    },
    managerMode: null,
  };
  const migrated = normalizeLoadedSlot(oldSaveSlot);
  assert.equal(migrated.player.difficultyMode, 'normal');
  assert.ok((migrated.world.prodigyRivals?.length ?? 0) === 2);
  assert.ok(migrated.world.internationalCycle);
  assert.ok((migrated.world.worldCohortStars?.length ?? 0) <= 44);
  assert.ok((DIFFICULTY_PROFILES.legend.ownershipThresholdMult ?? 1) > 1);
}

function testPart1MemoryStoriesAndScrapbook(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. Personal Stories Registry (50+ scenarios) + Zero Emoji + Clean Thai Spacing
  assert.ok(
    PERSONAL_STORY_EVENTS.length >= 50,
    `Expected >= 50 Personal Story scenarios, got ${PERSONAL_STORY_EVENTS.length}`,
  );
  for (const evt of PERSONAL_STORY_EVENTS) {
    assert.equal(emojiRegex.test(evt.titleTh) || emojiRegex.test(evt.bodyTh), false);
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(evt.titleTh)),
      false,
      `Thai spacing collision in ${evt.id} title`,
    );
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(evt.bodyTh)),
      false,
      `Thai spacing collision in ${evt.id} body`,
    );
  }

  // 2. Locker-Room Group Chat, Character Memory & Dynamic Relationship Tags
  const birth = { ...rollBirthDestiny('PART1-MEMORY-SEED'), nationId: 'eng', regionTier: 1 as const };
  let world = generateWorldUniverse(birth.seed, 'male', birth);
  let player = createInitialPlayerState({
    name: 'Kai Sterling',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('KAI-LOOK', 'male'),
    birth,
    world,
  });
  const offers = generateStartingClubOffers(player, birth, world);
  const pickedStart = selectStartingClubOffer(player, world, offers[0]!);
  player = pickedStart.player;
  world = pickedStart.world;

  assert.ok(player.lockerRoom && player.lockerRoom.contacts.length <= 15);
  assert.ok((player.lockerRoom?.messages.length ?? 0) >= 1, 'Initial club selection should spark welcome chat');

  // Record CareerMemory entries and verify 45-entry pruning & callback trigger
  for (let i = 1; i <= 50; i++) {
    player = recordCareerMemory(player, {
      id: `mem_batch_${i}`,
      kind: i === 1 ? 'debut_goal_assist' : i === 2 ? 'penalty_miss' : 'comeback_win',
      season: i > 40 ? 2 : 1,
      week: ((i - 1) % 40) + 1,
      clubId: player.contract.clubId,
      clubName: world.clubs[player.contract.clubId]?.name ?? 'Club',
      opponentName: 'Old Rivals FC',
      summaryEn: `Memory moment #${i}`,
      summaryTh: `ความทรงจำช่วงเวลาที่ ${i}`,
      tone: 'triumph',
      importance: i <= 2 ? 10 : 5,
    });
  }
  assert.equal(player.careerMemories?.length, 45, 'Career memories must be pruned at 45 entries max');
  assert.ok(
    player.careerMemories?.some((m) => m.id === 'mem_batch_1'),
    'High-importance memories must survive pruning',
  );

  const hubThreadPlayer = generateLockerRoomThread({
    player,
    world,
    context: 'hub',
    forceRefresh: true,
    seed: 'LOCKER-MEM-TEST',
  });
  const latestMsg = hubThreadPlayer.lockerRoom?.messages[hubThreadPlayer.lockerRoom.messages.length - 1];
  assert.ok(latestMsg && latestMsg.replyOptions && latestMsg.replyOptions.length >= 2);
  const chosenReply = latestMsg!.replyOptions![0]!;
  const afterReply = replyToLockerRoomMessage(hubThreadPlayer, world, latestMsg!.id, chosenReply.id);
  const updatedMsg = afterReply.player.lockerRoom?.messages.find((m) => m.id === latestMsg!.id);
  assert.equal(updatedMsg?.selectedReplyId, chosenReply.id);
  assert.ok(updatedMsg?.playerReplyTextEn && updatedMsg?.followupTextEn);

  // Relationship promotion to best_friend (>=72) and clamping at [-100, +100]
  const promoTargetId = afterReply.player.lockerRoom!.contacts.find(
    (c) => c.stillSameClub && c.role !== 'COACH' && c.roleTag !== 'captain',
  )!.id;
  const boostedWorld: WorldState = {
    ...afterReply.world,
    teammates: afterReply.world.teammates.map((tm) =>
      tm.id === promoTargetId ? { ...tm, relationship: 98, isRival: false } : tm,
    ),
  };
  const syncedBoosted = syncLockerRoomContacts(afterReply.player, boostedWorld);
  const firstTmContact = syncedBoosted.contacts.find((c) => c.id === promoTargetId);
  assert.ok(
    firstTmContact && firstTmContact.relationship === 98 && firstTmContact.roleTag === 'best_friend',
    `Expected best_friend promotion at rel=98, got rel=${firstTmContact?.relationship} tag=${firstTmContact?.roleTag}`,
  );

  // 3. Context-Aware Personal Stories Triggered Strictly By Save History
  const clubIds = Object.keys(world.clubs).filter((id) => id !== player.contract.clubId);
  const formerClubId = clubIds[0]!;
  const formerClubObj = world.clubs[formerClubId];
  const oppFinalId = clubIds[1] ?? formerClubId;
  const oppFinalObj = world.clubs[oppFinalId];
  const historyRichPlayer: PlayerState = {
    ...afterReply.player,
    matchesWithoutGoalOrAssist: 6,
    losingStreak: 4,
    formerClubs: [
      {
        clubId: formerClubId,
        clubName: formerClubObj?.name ?? 'Old Club',
        clubNameTh: formerClubObj?.nameTh ?? formerClubObj?.name ?? 'สโมสรเก่า',
        nationId: formerClubObj?.nationId ?? 'eng',
        joinedSeason: 1,
        leftSeason: 2,
        appearances: 34,
        goals: 12,
        trophies: 1,
        isFirstClub: true,
        firstCoachName: formerClubObj?.managerName ?? 'Old Gaffer',
        exitTone: 'rivalry',
      },
    ],
    lostCupFinals: [
      {
        season: 2,
        competitionType: 'domestic_cup',
        competitionNameEn: 'National Cup',
        competitionNameTh: 'ฟุตบอลถ้วย',
        opponentClubId: oppFinalId,
        opponentName: oppFinalObj?.name ?? 'Final Foe',
        opponentNameTh: oppFinalObj?.nameTh ?? oppFinalObj?.name ?? 'คู่ชิงชนะเลิศ',
        scoreLabel: '1-2',
      },
    ],
  };
  const eligibleStories = evaluateEligiblePersonalStories(historyRichPlayer, boostedWorld);
  assert.ok(
    eligibleStories.some(
      (s) =>
        s.event.id === 'ps_form_drought_media_storm' ||
        s.event.id === 'ps_form_losing_streak_crisis' ||
        s.event.id === 'ps_trophy_cup_final_rematch' ||
        s.event.id.startsWith('ps_roots_'),
    ),
    'Save history (drought, former club, lost final) must unlock context-specific Personal Stories',
  );
  // Strict gating: non-Dream-Team player must not receive Dream-Team personal stories
  assert.equal(
    eligibleStories.some((s) => s.event.clubId === DREAM_TEAM_CLUB_ID),
    false,
    'Non-Dream-Team club must never evaluate Dream-Team personal stories as eligible',
  );

  // 4. 16-Bit Polaroid Scrapbook Milestone Captures (All 7 Kinds + Dedup)
  const homeClub = world.clubs[player.contract.clubId]!;
  const oppClub = world.clubs[formerClubId]!;
  let albumPlayer = player;
  const milestoneKinds = [
    'pro_debut',
    'first_goal_or_clean_sheet',
    'first_major_trophy',
    'squad_celebration',
    'golden_award',
    'injury_comeback',
    'farewell_retirement',
  ] as const;
  for (const kind of milestoneKinds) {
    albumPlayer = captureScrapbookMilestone({
      player: albumPlayer,
      world,
      kind,
      milestoneKey: `test_${kind}`,
      club: homeClub,
      opponentClub: oppClub,
      matchScore: '2-1',
      captionEn: `Milestone ${kind}`,
      captionTh: `ความทรงจำสำคัญ ${kind}`,
    });
    // Duplicate key must be ignored
    albumPlayer = captureScrapbookMilestone({
      player: albumPlayer,
      world,
      kind,
      milestoneKey: `test_${kind}`,
      club: homeClub,
      captionEn: `Duplicate ${kind}`,
      captionTh: `ซ้ำ ${kind}`,
    });
  }
  assert.equal(albumPlayer.scrapbook?.length, 7, 'Scrapbook must capture all 7 distinct milestone kinds and deduplicate by milestoneKey');

  // 5. Backward Save Migration for Pre-Part-1 Save Slots
  const prePart1Slot: SaveSlot = {
    slotId: 'pre_part1_save',
    updatedAt: new Date().toISOString(),
    player: {
      ...player,
      formerClubs: undefined,
      lostCupFinals: undefined,
      careerMemories: undefined,
      lockerRoom: undefined,
      scrapbook: undefined,
      seenPersonalStoryIds: undefined,
    },
    world,
    managerMode: null,
  };
  const migratedPart1 = normalizeLoadedSlot(prePart1Slot);
  assert.ok(Array.isArray(migratedPart1.player.formerClubs));
  assert.ok(Array.isArray(migratedPart1.player.lostCupFinals));
  assert.ok(Array.isArray(migratedPart1.player.careerMemories));
  assert.ok(Array.isArray(migratedPart1.player.scrapbook));
  assert.ok(migratedPart1.player.lockerRoom && migratedPart1.player.lockerRoom.contacts.length > 0);

  // 6. UI Component Source Presence Verification
  const offersModalSrc = fs.readFileSync('src/ui/StartingClubOffersModal.tsx', 'utf8');
  assert.ok(offersModalSrc.includes('isDreamTeam') && offersModalSrc.includes('RARE ELITE OFFER'));
  const chatModalSrc = fs.readFileSync('src/ui/LockerRoomChatModal.tsx', 'utf8');
  assert.ok(chatModalSrc.includes('replyToLockerRoomMessage') && chatModalSrc.includes('MEMORY CALLBACK'));
  const scrapbookModalSrc = fs.readFileSync('src/ui/CareerScrapbookModal.tsx', 'utf8');
  assert.ok(scrapbookModalSrc.includes('PolaroidSnapshot'));
  const endingSrc = fs.readFileSync('src/ui/pages/EndingPage.tsx', 'utf8');
  assert.ok(endingSrc.includes('CareerScrapbookModal'));
}

function testExpanded150EventsAntiRepetitionAndNoSpoilerUI(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. 150+ events, zero duplicate IDs, and domain distribution minimums
  assert.ok(
    CURATED_LIFE_EVENTS.length >= 150,
    `Expected >= 150 CURATED_LIFE_EVENTS, got ${CURATED_LIFE_EVENTS.length}`,
  );
  const idSet = new Set<string>();
  const domainCounts: Record<string, number> = {
    locker_room: 0,
    rivals_derbies: 0,
    media_buzz: 0,
    sponsors_finances: 0,
    manager_boardroom: 0,
    family_personal: 0,
    injury_rehab: 0,
    international_manager: 0,
  };
  const validBackdrops = new Set([
    'training_pitch',
    'locker_room',
    'press_media',
    'stadium_tunnel',
    'boardroom_office',
    'medical_rehab',
    'hometown_night',
    'international_stage',
  ]);

  for (const evt of CURATED_LIFE_EVENTS) {
    assert.equal(idSet.has(evt.id), false, `Duplicate life event ID: ${evt.id}`);
    idSet.add(evt.id);
    assert.ok(evt.domain && evt.domain in domainCounts, `Missing/invalid domain on ${evt.id}`);
    domainCounts[evt.domain!] += 1;
    assert.ok(
      evt.sceneBackdrop && validBackdrops.has(evt.sceneBackdrop),
      `Missing/invalid sceneBackdrop on ${evt.id}`,
    );
    assert.equal(emojiRegex.test(evt.titleTh) || emojiRegex.test(evt.bodyTh), false, `Emoji in ${evt.id}`);
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(evt.titleTh)),
      false,
      `Thai spacing collision in ${evt.id} title`,
    );
    assert.equal(
      collisionRegex.test(enforceThaiBilateralSpacing(evt.bodyTh)),
      false,
      `Thai spacing collision in ${evt.id} body`,
    );
    assert.ok(evt.choices.length >= (evt.chainId || !evt.id.startsWith('evt_chain_') ? 2 : 1), `Expected sufficient choices on ${evt.id}`);
    for (const c of evt.choices) {
      assert.equal(emojiRegex.test(c.labelTh) || emojiRegex.test(c.resultTh), false, `Emoji in choice ${evt.id}.${c.id}`);
      assert.equal(
        collisionRegex.test(enforceThaiBilateralSpacing(c.labelTh)),
        false,
        `Thai spacing collision in ${evt.id}.${c.id} labelTh`,
      );
    }
  }

  assert.ok(domainCounts.locker_room >= 25, `Domain A locker_room < 25: ${domainCounts.locker_room}`);
  assert.ok(domainCounts.rivals_derbies >= 25, `Domain B rivals_derbies < 25: ${domainCounts.rivals_derbies}`);
  assert.ok(domainCounts.media_buzz >= 20, `Domain C media_buzz < 20: ${domainCounts.media_buzz}`);
  assert.ok(domainCounts.sponsors_finances >= 20, `Domain D sponsors_finances < 20: ${domainCounts.sponsors_finances}`);
  assert.ok(domainCounts.manager_boardroom >= 20, `Domain E manager_boardroom < 20: ${domainCounts.manager_boardroom}`);
  assert.ok(domainCounts.family_personal >= 20, `Domain F family_personal < 20: ${domainCounts.family_personal}`);
  assert.ok(domainCounts.injury_rehab >= 15, `Domain G injury_rehab < 15: ${domainCounts.injury_rehab}`);
  assert.ok(domainCounts.international_manager >= 15, `Domain H international_manager < 15: ${domainCounts.international_manager}`);

  // 2. Verify all 18 connected 3-stage story chains
  const chainStages = new Map<string, Set<number>>();
  for (const evt of CURATED_LIFE_EVENTS) {
    if (evt.chainId && evt.chainStage) {
      if (!chainStages.has(evt.chainId)) chainStages.set(evt.chainId, new Set());
      chainStages.get(evt.chainId)!.add(evt.chainStage);
    }
  }
  assert.ok(chainStages.size >= 18, `Expected >= 18 distinct story chains, got ${chainStages.size}`);
  for (const [cid, stages] of chainStages.entries()) {
    assert.ok(
      stages.has(1) && stages.has(2) && stages.has(3),
      `Story chain ${cid} missing stage 1/2/3`,
    );
  }

  // 3. Stage-2+ leak prevention, chain progression, anti-repetition & 120-week cooldown
  const birth = { ...rollBirthDestiny('CHAIN-ANTIREPEAT-99'), nationId: 'eng', regionTier: 1 as const };
  let world = generateWorldUniverse(birth.seed, 'male', birth);
  let player = createInitialPlayerState({
    name: 'Arthur Pendelton',
    gender: 'male',
    preferredPosition: 'CM',
    appearance: rollRandomAppearance('ARTHUR-99', 'male'),
    birth,
    world,
  });
  const offers = generateStartingClubOffers(player, birth, world);
  const signed = selectStartingClubOffer(player, world, offers[0]!);
  player = signed.player;
  world = signed.world;

  // Pick 25 unqueued events in Player Career Mode -> never leak chainStage > 1 or managerEraOnly
  for (let i = 0; i < 25; i++) {
    const picked = pickWeeklyLifeEvent(player, world, `NO-LEAK::${i}`);
    assert.equal(picked.event.chainStage ?? 1, 1, `Unqueued draw leaked stage > 1: ${picked.event.id}`);
    assert.equal(Boolean(picked.event.managerEraOnly), false, `Player mode leaked managerEraOnly event: ${picked.event.id}`);
  }

  // Execute full 3-stage chain end-to-end: ch01_s1 -> ch01_s2 -> ch01_s3
  const s1Evt = CURATED_LIFE_EVENTS.find((e) => e.id === 'ch01_s1_rookie_mentor')!;
  const s1Res = resolveInteractiveLifeEvent(player, world, s1Evt, s1Evt.choices[0]!);
  player = s1Res.player;
  world = s1Res.world ?? world;
  assert.ok(player.seenEventHistory?.['ch01_s1_rookie_mentor']?.count === 1);
  assert.ok(player.pendingFollowUps?.some((f) => f.eventId === 'ch01_s2_rookie_mentor'));

  const s2Trigger = player.pendingFollowUps!.find((f) => f.eventId === 'ch01_s2_rookie_mentor')!;
  const s2World: WorldState = {
    ...world,
    season: s2Trigger.triggerSeason,
    week: s2Trigger.triggerWeek,
  };
  const s2Picked = pickWeeklyLifeEvent(player, s2World, 'S2-TRIGGER');
  assert.equal(s2Picked.event.id, 'ch01_s2_rookie_mentor');
  assert.ok(s2Picked.consumedFollowUpIndex !== null);
  const s2Narrative = resolveEventNarrative(s2Picked.event, player, s2World);
  assert.equal(s2Narrative.bodyEn.includes('{chainMemory}'), false, 'Stage 2 bodyEn must interpolate {chainMemory}');
  assert.equal(s2Narrative.bodyTh.includes('{chainMemory}'), false, 'Stage 2 bodyTh must interpolate {chainMemory}');

  player = {
    ...player,
    pendingFollowUps: (player.pendingFollowUps ?? []).filter((_, idx) => idx !== s2Picked.consumedFollowUpIndex),
  };
  const s2Res = resolveInteractiveLifeEvent(player, s2World, s2Picked.event, s2Picked.event.choices[0]!);
  assert.ok(s2Res.player.pendingFollowUps?.some((f) => f.eventId === 'ch01_s3_rookie_mentor'));

  // Anti-repetition: repeatable event seen this week must not be re-drawn within 120 weeks
  const repeatEvt = CURATED_LIFE_EVENTS.find((e) => !e.oneTimeOnly && (e.chainStage ?? 1) === 1 && !e.managerEraOnly)!;
  const recentSeenPlayer: PlayerState = {
    ...player,
    seenEventHistory: {
      [repeatEvt.id]: {
        count: 1,
        lastSeason: world.season,
        lastWeek: world.week,
        lastOutcome: 'success',
      },
    },
  };
  for (let i = 0; i < 30; i++) {
    const draw = pickWeeklyLifeEvent(recentSeenPlayer, world, `COOLDOWN::${i}`);
    assert.notEqual(draw.event.id, repeatEvt.id, 'Event inside 120-week cooldown must be excluded while unseen events remain');
  }

  // Seen history survives save/load normalization
  const reloadedSlot = normalizeLoadedSlot({
    slotId: 'seen_history_slot',
    updatedAt: new Date().toISOString(),
    player,
    world,
    managerMode: null,
  });
  assert.equal(reloadedSlot.player.seenEventHistory?.['ch01_s1_rookie_mentor']?.count, 1);

  // Manager mode event filter delivers manager-compatible events
  const mgrPick = pickWeeklyLifeEvent(player, world, 'MGR-EVT-1', { isManagerMode: true });
  assert.ok(
    mgrPick.event.managerEraOnly ||
      mgrPick.event.includeInManagerMode ||
      mgrPick.event.domain === 'manager_boardroom',
    `Expected manager-compatible event in Manager Mode, got ${mgrPick.event.id}`,
  );

  // Named teammate bond + attributeDeltas population
  const lrBondEvt = CURATED_LIFE_EVENTS.find((e) => e.id === 'lr_birthday_cake_prank')!;
  const lrRes = resolveInteractiveLifeEvent(player, world, lrBondEvt, lrBondEvt.choices[0]!);
  assert.ok(lrRes.teammateName && typeof lrRes.teammateBondDelta === 'number');
  assert.ok(lrRes.resolvedSceneBackdrop === 'locker_room');

  // 4. UI No-Spoiler & 8-Backdrop Verification
  const modalSrc = fs.readFileSync('src/ui/LifeEventModal.tsx', 'utf8');
  const sceneSrc = fs.readFileSync('src/ui/EventSceneIllustration.tsx', 'utf8');
  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  for (const backdrop of validBackdrops) {
    assert.ok(sceneSrc.includes(`'${backdrop}'`), `EventSceneIllustration missing backdrop: ${backdrop}`);
  }
  assert.ok(sceneSrc.includes('viewBox="0 0 360 110"'), 'EventSceneIllustration must render at 360x110');
  assert.ok(hubSrc.includes('<LifeEventModal') || hubSrc.includes('LifeEventModal'), 'CareerHubPage must use LifeEventModal');
  assert.ok(hubSrc.includes('isManagerMode: true'), 'CareerHubPage must trigger Manager Mode events');
  for (const spoiler of ['targetDc', 'High Risk', 'Medium Risk', 'Safe Approach', 'Roll ${', 'ผลทอย']) {
    assert.equal(modalSrc.includes(spoiler), false, `LifeEventModal must not render spoiler: ${spoiler}`);
    assert.equal(hubSrc.includes(spoiler), false, `CareerHubPage must not render old spoiler: ${spoiler}`);
  }
}

function testSignatureMovesSystem(): void {
  const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
  const collisionRegex = /([\u0E00-\u0E7F][A-Za-z0-9])|([A-Za-z0-9][\u0E00-\u0E7F])/;

  // 1. Verify exact 50 Signature Moves (10 per role) + zero emojis + Thai bilateral spacing
  assert.equal(SIGNATURE_MOVES_CATALOG.length, 50, 'Catalog must contain exactly 50 signature moves');
  const perCategory = {
    SHOOTING: 0,
    DRIBBLING: 0,
    PASSING: 0,
    DEFENDING: 0,
    GOALTENDING: 0,
  };
  const seenIds = new Set<string>();
  for (const move of SIGNATURE_MOVES_CATALOG) {
    assert.equal(seenIds.has(move.id), false, `Duplicate signature move id: ${move.id}`);
    seenIds.add(move.id);
    assert.ok(SIGNATURE_MOVES_BY_ID[move.id] === move);
    perCategory[move.category] += 1;
    assert.ok(move.staminaCost >= 6 && move.staminaCost <= 22);
    assert.ok(move.cooldownMinutes >= 12 && move.cooldownMinutes <= 45);
    assert.ok(move.compatibleScenarios.length >= 1);
    assert.equal(emojiRegex.test(move.nameEn), false);
    assert.equal(emojiRegex.test(move.nameTh), false);
    assert.equal(emojiRegex.test(move.descriptionEn), false);
    assert.equal(emojiRegex.test(move.descriptionTh), false);
    assert.equal(collisionRegex.test(move.nameTh), false, `Thai spacing collision in ${move.id} nameTh: ${move.nameTh}`);
    assert.equal(collisionRegex.test(move.descriptionTh), false, `Thai spacing collision in ${move.id} descriptionTh: ${move.descriptionTh}`);
  }
  assert.deepEqual(perCategory, {
    SHOOTING: 10,
    DRIBBLING: 10,
    PASSING: 10,
    DEFENDING: 10,
    GOALTENDING: 10,
  });
  for (const catMeta of Object.values(SIGNATURE_CATEGORY_LABELS)) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(catMeta.th)), false);
  }
  for (const rarMeta of Object.values(SIGNATURE_RARITY_STYLES)) {
    assert.equal(collisionRegex.test(enforceThaiBilateralSpacing(rarMeta.labelTh)), false);
  }

  // 2. Deterministic Gacha Roll & Position Weighting (GK always rolls Goalkeeping)
  const rollA = rollStartingSignatureMove('SIG-GACHA-SEED-1', 'FWD');
  const rollB = rollStartingSignatureMove('SIG-GACHA-SEED-1', 'FWD');
  assert.equal(rollA.id, rollB.id, 'Starting Signature Move roll must be deterministic');
  for (let i = 0; i < 15; i++) {
    const gkMove = rollStartingSignatureMove(`GK-ROLL-${i}`, 'GK');
    assert.equal(gkMove.category, 'GOALTENDING', 'GK position must roll GOALTENDING signature moves');
  }

  // 3. Initial Player Creation, Equip Max 3 Enforcement & Legacy Save Backfill
  const birth = rollBirthDestiny('SIG-CAREER-SEED-42', 'FWD');
  assert.ok(birth.innateSignatureMoveId && SIGNATURE_MOVES_BY_ID[birth.innateSignatureMoveId]);
  const world = generateWorldUniverse(birth.seed, 'male', birth);
  let player = createInitialPlayerState({
    name: 'Signature Ace',
    gender: 'male',
    preferredPosition: 'FWD',
    appearance: rollRandomAppearance('SIG-LOOK-42', 'male'),
    birth,
    world,
  });
  assert.deepEqual(player.unlockedSignatureMoves, [birth.innateSignatureMoveId]);
  assert.deepEqual(player.equippedSignatureMoves, [birth.innateSignatureMoveId]);

  // Strict 1-signature-move lock: extra grants must NOT unlock a 2nd move
  for (let i = 0; i < 3; i++) {
    const attempt = grantSignatureMoveUnlock(player, `UNLOCK-TEST-${i}`, 'SHOOTING');
    assert.equal(attempt.unlockedMoveId, undefined, 'Rolled character cannot unlock a 2nd signature move');
    player = attempt.player;
  }
  assert.equal(player.unlockedSignatureMoves?.length, 1);
  assert.equal(player.equippedSignatureMoves?.length, 1, 'Max 1 signature move per character enforced');
  const unequippedOnly = toggleEquipSignatureMove(player, player.equippedSignatureMoves![0]!);
  assert.equal(unequippedOnly.equippedSignatureMoves?.length, 0);
  const reEquippedOnly = toggleEquipSignatureMove(unequippedOnly, player.unlockedSignatureMoves![0]!);
  assert.deepEqual(reEquippedOnly.equippedSignatureMoves, [birth.innateSignatureMoveId]);

  // Legacy & multi-move save normalization must lock down to 1 innate signature move
  const legacyNoSigSlot: SaveSlot = {
    slotId: 'legacy_no_sig',
    updatedAt: new Date().toISOString(),
    player: {
      ...player,
      birth: { ...player.birth, innateSignatureMoveId: undefined },
      unlockedSignatureMoves: undefined,
      equippedSignatureMoves: undefined,
    },
    world,
    managerMode: null,
  };
  const restored = normalizeLoadedSlot(legacyNoSigSlot);
  assert.ok(restored.player.birth.innateSignatureMoveId);
  assert.equal(restored.player.unlockedSignatureMoves?.length, 1);
  assert.equal(restored.player.equippedSignatureMoves?.length, 1);

  const multiSigSaveSlot: SaveSlot = {
    slotId: 'legacy_multi_sig',
    updatedAt: new Date().toISOString(),
    player: {
      ...player,
      unlockedSignatureMoves: [birth.innateSignatureMoveId!, 'sig_shoot_01', 'sig_shoot_02'],
      equippedSignatureMoves: [birth.innateSignatureMoveId!, 'sig_shoot_01'],
    },
    world,
    managerMode: null,
  };
  const trimmedMulti = normalizeLoadedSlot(multiSigSaveSlot);
  assert.deepEqual(trimmedMulti.player.unlockedSignatureMoves, [birth.innateSignatureMoveId]);
  assert.deepEqual(trimmedMulti.player.equippedSignatureMoves, [birth.innateSignatureMoveId]);

  // 4. Match Highlight Clutch Execution (strictly 1 signature move max, with 1.1s Cut-In & Cooldown/Stamina)
  const shootMove = SIGNATURE_MOVES_BY_ID['sig_shoot_01']!;
  const equippedPlayer: PlayerState = {
    ...player,
    energy: 92,
    birth: { ...player.birth, innateSignatureMoveId: shootMove.id },
    unlockedSignatureMoves: [shootMove.id],
    equippedSignatureMoves: [shootMove.id, 'sig_shoot_02'],
  };
  const readyOptions = buildHighlightSignatureOptions({
    player: equippedPlayer,
    scenario: 'one_on_one',
    minute: 35,
    playerStamina: 80,
    cooldowns: {},
  });
  assert.equal(readyOptions.length, 1, 'Match highlights must never show more than 1 signature move');
  assert.equal(readyOptions[0]!.moveId, shootMove.id);

  // Cooldown & low stamina gating
  assert.equal(
    buildHighlightSignatureOptions({
      player: equippedPlayer,
      scenario: 'one_on_one',
      minute: 40,
      playerStamina: 80,
      cooldowns: { [shootMove.id]: 55 },
    }).length,
    0,
    'Cooldown must hide signature move until cooldown expires',
  );
  assert.equal(
    buildHighlightSignatureOptions({
      player: equippedPlayer,
      scenario: 'one_on_one',
      minute: 35,
      playerStamina: shootMove.staminaCost - 1,
      cooldowns: {},
    }).length,
    0,
    'Insufficient stamina must hide signature move',
  );

  const fixture = world.fixtures.find(
    (f) => f.homeClubId === player.contract.clubId || f.awayClubId === player.contract.clubId,
  )!;
  const matchSess = createMatchSession({
    fixture,
    homeClub: resolveFixtureClub(fixture.homeClubId, world),
    awayClub: resolveFixtureClub(fixture.awayClubId, world),
    player: equippedPlayer,
    seed: world.seed,
  });
  const hlSession: MatchSession = {
    ...matchSess,
    minute: 42,
    phase: 'highlight',
    playerStamina: 80,
    activeHighlight: {
      id: 'hl_sig_test_42',
      minute: 42,
      scenario: 'one_on_one',
      titleEn: 'Breakaway 1v1',
      titleTh: 'หลุดเดี่ยว 1 ต่อ 1',
      promptEn: 'Keeper narrows the angle!',
      promptTh: 'ผู้รักษาประตูวิ่งออกมาปิดมุม!',
      defenderPressure: 28,
      options: [
        {
          action: 'power_shot',
          labelEn: 'Power Shot',
          labelTh: 'ยิงเต็มข้อ',
          descEn: 'Strike hard.',
          descTh: 'ซัดเต็มแรง',
          successOdds: 62,
          riskLevel: 'medium',
        },
      ],
      signatureOptions: readyOptions,
    },
  };
  const resolvedSig = resolveHighlightChoice(hlSession, 'power_shot', world.seed, 0.5, shootMove.id);
  assert.ok(resolvedSig.heroicCutIn !== null && resolvedSig.heroicCutIn.kind === 'signature_move');
  assert.equal(resolvedSig.heroicCutIn.durationMs, 1100);
  assert.equal(resolvedSig.heroicCutIn.cutInEffectType, shootMove.cutInEffectType);
  assert.equal(resolvedSig.nextSession.ballPhysics?.elementalFx, shootMove.cutInEffectType);
  assert.equal(resolvedSig.nextSession.lastAnimation?.elementalFx, shootMove.cutInEffectType);
  assert.equal(resolvedSig.nextSession.signatureMovesUsed, 1);
  assert.equal(
    resolvedSig.nextSession.playerStamina,
    80 - shootMove.staminaCost,
    'Using a signature move must deduct its staminaCost',
  );
  assert.equal(
    resolvedSig.nextSession.signatureMoveCooldowns?.[shootMove.id],
    42 + shootMove.cooldownMinutes,
    'Using a signature move must apply cooldownMinutes',
  );

  // 5. UI No-Odds-Spoiler check on Signature Move Match buttons
  const matchSrc = fs.readFileSync('src/ui/pages/MatchPage.tsx', 'utf8');
  const sigSectionStart = matchSrc.indexOf('session.activeHighlight.signatureOptions');
  const sigSectionEnd = matchSrc.indexOf('session.activeHighlight.options.map', sigSectionStart);
  const sigSlice = matchSrc.slice(sigSectionStart, sigSectionEnd);
  assert.ok(sigSlice.includes('signatureMoveBadge'));
  assert.ok(sigSlice.includes('signature-aura-btn') && sigSlice.includes('signature-ember-badge'));
  assert.ok(matchSrc.includes('emitSparks'));
  assert.equal(sigSlice.includes('successOdds'), false, 'Signature Move buttons must NOT display win % odds');

  const createSrc = fs.readFileSync('src/ui/pages/CreatePlayerPage.tsx', 'utf8');
  assert.ok(createSrc.includes('rollStartingSignatureMove') && createSrc.includes('innateSignatureTitle'));
  assert.equal(createSrc.includes('handleRerollSignatureMove'), false, 'Signature Move must roll together with Reroll Destiny, not via a separate gacha button');

  const hubSrc = fs.readFileSync('src/ui/pages/CareerHubPage.tsx', 'utf8');
  assert.ok(hubSrc.includes('toggleEquipSignatureMove') && hubSrc.includes('Signature Moves Arsenal'));

  const cutInSrc = fs.readFileSync('src/ui/HeroicCutInOverlay.tsx', 'utf8');
  assert.ok(cutInSrc.includes('FLAME_VOLLEY') && cutInSrc.includes('LIGHTNING_DASH') && cutInSrc.includes('METEOR_SAVE'));
  assert.ok(
    cutInSrc.includes('PixelPortrait') &&
      cutInSrc.includes('animate-slash-left') &&
      cutInSrc.includes('animate-speed-lines') &&
      cutInSrc.includes('animate-banner-micro-shake'),
  );

  const pitchSrc = fs.readFileSync('src/ui/PitchCanvas.tsx', 'utf8');
  assert.ok(
    pitchSrc.includes('hitStopTimerRef') &&
      pitchSrc.includes('shockwavesRef') &&
      pitchSrc.includes('afterimagesRef') &&
      pitchSrc.includes('confettiSeqRef') &&
      pitchSrc.includes('LIGHTNING_DASH') &&
      pitchSrc.includes('FLAME_VOLLEY'),
  );

  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  assert.ok(
    cssSrc.includes('speedLinesScroll') &&
      cssSrc.includes('bannerMicroShake') &&
      cssSrc.includes('1.1s'),
  );
}

testZeroUnicodeEmojis();
testThaiBilateralSpacing();
testEtheriaCatalogAndContent();
testFateDeterminismAndSimulation();
testUiFxAndMotionModules();
testHeroicCutInAndMatchBugfixes();
testGlobalCatalogAndLeaguesExpansion();
testAuditHardeningAndLocalization();
testProgressionBalanceOverhaul();
testAaaSystemsIntegration();
testMassiveStudioAudioAndBirthTalents();
testEpicExpansionSystems();
testManagerCareerAndTrophyCompendium();
testCrestsBannersAndAllPositionDecisions();
testMatchQualityPhysicsSpritesAndClubCodes();
testNextLevelStadiumSetPiecesAndMomentum();
testThreeWeekBlockOffersAndDreamTeam();
testUnifiedEditionSystems();
testPart1MemoryStoriesAndScrapbook();
testExpanded150EventsAntiRepetitionAndNoSpoilerUI();
testSignatureMovesSystem();
console.log('ALL TESTS PASSED: Zero emojis, Thai bilateral spacing, Unified Edition, Part 1 Living Locker Room & Scrapbook, 150+ Illustrated Story-Chain Life Events, and 50 Signature Moves System verified.');




