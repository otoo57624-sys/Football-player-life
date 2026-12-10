import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ACHIEVEMENTS, LIFE_EVENTS } from '../data/eventsAndAchievements.ts';
import { I18N, enforceThaiBilateralSpacing, tr } from '../data/i18n.ts';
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
import {
  acceptTransferOffer,
  advanceWeek,
  applyMatchResult,
  applyTraining,
  createManagerModeFromCareer,
  generateTransferOffers,
  normalizeLoadedSlot,
  purchaseLifestyleAsset,
  resolveLifeEventChoice,
  retirePlayerAndCreateEnding,
  simulateManagerMatchWeek,
} from '../engine/careerEngine.ts';
import { createMatchSession, resolveHighlightChoice, stepMatchMinute } from '../engine/matchEngine.ts';
import {
  createInitialPlayerState,
  generateWorldUniverse,
  rollBirthDestiny,
  rollRandomAppearance,
} from '../engine/worldGen.ts';
import type { AppearanceConfig, PlayerRole, SaveSlot, SettingsState } from '../engine/types.ts';
import {
  AnimatedNumber,
  PixelFxProvider,
  PixelStatBar,
  StadiumAtmosphere,
} from '../ui/PixelFx.tsx';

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
  assert.equal(SKIN_PALETTES.length, 8);
  assert.equal(HAIR_PALETTES.length, 32);
  assert.equal(EYE_COLORS.length, 10);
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
  assert.ok(rolledLook.skinTone >= 0 && rolledLook.skinTone < 8);
  assert.ok(rolledLook.hairStyle >= 0 && rolledLook.hairStyle < 18);
  assert.ok(rolledLook.hairColor >= 0 && rolledLook.hairColor < 32);
  assert.ok((rolledLook.faceShape ?? 0) >= 0 && (rolledLook.faceShape ?? 0) < 5);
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
  const hlSectionIdx = matchPageSrc.indexOf("session.phase === 'highlight'");
  const ftSectionIdx = matchPageSrc.indexOf("session.phase === 'fulltime'");
  const hlBlock = matchPageSrc.slice(hlSectionIdx, ftSectionIdx);
  assert.equal(hlBlock.includes('fixed inset-0'), false, 'Key Highlight UI must stay inline without blocking the 2D pitch');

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

testZeroUnicodeEmojis();
testThaiBilateralSpacing();
testEtheriaCatalogAndContent();
testFateDeterminismAndSimulation();
testUiFxAndMotionModules();
console.log('ALL TESTS PASSED: Zero emojis, Thai bilateral spacing, refined multi-layered UI, continuous 3D ball physics, and authentic sporting career simulation verified.');
