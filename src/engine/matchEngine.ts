import { computeTalentModifiers } from '../data/birthTalentsCatalog';
import { isDreamTeamClub, pickDreamTeamBanter } from '../data/dreamTeamCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import {
  buildHighlightSignatureOptions,
  getSignatureMoveById,
} from '../data/signatureMovesCatalog';
import { getDifficultyProfile } from './difficultyConfig';
import { createRng } from './prng';
import type {
  BallEventKind,
  BallPhysicsState,
  Club,
  Fixture,
  HeroicCutInEvent,
  HighlightActionType,
  HighlightMoment,
  HighlightOption,
  HighlightScenarioType,
  ManagerFormation,
  ManagerModeState,
  MatchSession,
  MatchWeather,
  PitchPlayerEntity,
  PlayerRole,
  PlayerState,
  TeamTalkType,
  TouchlineShout,
} from './types';
import { ROLE_TO_GROUP } from './worldGen';
import {
  FORMATION_LAYOUTS,
  MANAGER_FORMATION_LABELS,
  TEAM_TALK_LABELS,
  TOUCHLINE_SHOUT_LABELS,
} from './managerCareerEngine';
import {
  buildOppositionScoutingReport,
  evaluatePrecisionTiming,
  generateHighlightTacticalCue,
  getOffBallCommandImpact,
  getPreMatchAndHalftimeOddsDelta,
} from './matchTacticsEngine';
import { getForeignLanguageFluency } from './offPitchEngine';

function getDreamTeamSideInSession(homeClub: Club, awayClub: Club): 'home' | 'away' | null {
  if (isDreamTeamClub(homeClub)) return 'home';
  if (isDreamTeamClub(awayClub)) return 'away';
  return null;
}

export function getMatchHalfBadge(
  minute: number,
  phase: MatchSession['phase'],
): { code: 'PRE' | '1H' | 'HT' | '2H' | 'FT'; en: string; th: string } {
  if (phase === 'pre_match' || minute <= 0) {
    return { code: 'PRE', en: 'Pre-Match', th: 'ก่อนเริ่มแข่ง' };
  }
  if (phase === 'halftime') {
    return { code: 'HT', en: 'Half-Time', th: 'พักครึ่ง' };
  }
  if (phase === 'fulltime') {
    return { code: 'FT', en: 'Full Time', th: 'จบเกม' };
  }
  if (minute <= 45) {
    return { code: '1H', en: 'First Half', th: 'ครึ่งแรก' };
  }
  return { code: '2H', en: 'Second Half', th: 'ครึ่งหลัง' };
}

function buildBallPhysics(params: {
  prevSeq: number;
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  kind: BallEventKind;
  spin?: number;
  durationSec?: number;
}): BallPhysicsState {
  const { prevSeq, kind } = params;
  const fromX = Number.isFinite(params.fromX) ? params.fromX : 50;
  const fromY = Number.isFinite(params.fromY) ? params.fromY : 50;
  const targetX = Number.isFinite(params.targetX) ? params.targetX : 50;
  const targetY = Number.isFinite(params.targetY) ? params.targetY : 50;
  const spin = Number.isFinite(params.spin) ? (params.spin ?? 0) : 0;
  const dist = Math.hypot(targetX - fromX, targetY - fromY);
  const defaultDur =
    kind === 'kickoff'
      ? 0.34
      : kind === 'dribble'
        ? 0.24
        : kind === 'shot_power' || kind === 'goal_net'
          ? Math.max(0.24, Math.min(0.45, dist / 68))
          : kind === 'shot_finesse' || kind === 'free_kick'
            ? Math.max(0.32, Math.min(0.54, dist / 46))
            : kind === 'chip' || kind === 'cross' || kind === 'clearance' || kind === 'set_piece' || kind === 'corner' || kind === 'goal_kick'
              ? Math.max(0.42, Math.min(0.72, dist / 33))
              : kind === 'throw_in'
                ? Math.max(0.32, Math.min(0.54, dist / 30))
                : kind === 'save_deflect' || kind === 'post_rebound'
                  ? 0.34
                  : kind === 'interception'
                    ? Math.max(0.2, Math.min(0.36, dist / 48))
                    : Math.max(0.28, Math.min(0.55, dist / 42));

  const durationSec =
    params.durationSec !== undefined && Number.isFinite(params.durationSec)
      ? params.durationSec
      : defaultDur;
  const safeDur = Math.max(0.18, durationSec);
  const vx = (targetX - fromX) / safeDur;
  const vy = (targetY - fromY) / safeDur;
  const vz =
    kind === 'chip'
      ? 33
      : kind === 'goal_kick'
        ? 29
        : kind === 'corner'
          ? 27
          : kind === 'cross' || kind === 'clearance' || kind === 'set_piece'
            ? 25
            : kind === 'free_kick'
              ? 21
              : kind === 'throw_in'
                ? 15
                : kind === 'shot_finesse' || kind === 'through_ball' || kind === 'post_rebound'
                  ? 14
                  : kind === 'shot_power' || kind === 'goal_net' || kind === 'save_deflect'
                    ? 10
                    : kind === 'interception'
                      ? 5
                      : kind === 'pass'
                        ? Math.min(9, dist * 0.45)
                        : 0;

  return {
    x: targetX,
    y: targetY,
    z: 0,
    vx,
    vy,
    vz,
    spin,
    fromX,
    fromY,
    targetX,
    targetY,
    kind,
    seq: prevSeq + 1,
    durationSec: safeDur,
  };
}

const HOME_SLOTS: { role: PlayerRole; x: number; y: number }[] = [
  { role: 'GK', x: 7, y: 50 },
  { role: 'LB', x: 22, y: 18 },
  { role: 'CB', x: 20, y: 39 },
  { role: 'CB', x: 20, y: 61 },
  { role: 'RB', x: 22, y: 82 },
  { role: 'CDM', x: 35, y: 50 },
  { role: 'CM', x: 43, y: 33 },
  { role: 'CAM', x: 47, y: 65 },
  { role: 'LW', x: 58, y: 20 },
  { role: 'RW', x: 58, y: 80 },
  { role: 'ST', x: 64, y: 50 },
];

const AWAY_SLOTS: { role: PlayerRole; x: number; y: number }[] = [
  { role: 'GK', x: 93, y: 50 },
  { role: 'LB', x: 78, y: 82 },
  { role: 'CB', x: 80, y: 61 },
  { role: 'CB', x: 80, y: 39 },
  { role: 'RB', x: 78, y: 18 },
  { role: 'CDM', x: 65, y: 50 },
  { role: 'CM', x: 57, y: 67 },
  { role: 'CAM', x: 53, y: 35 },
  { role: 'LW', x: 42, y: 80 },
  { role: 'RW', x: 42, y: 20 },
  { role: 'ST', x: 36, y: 50 },
];

function buildPitchEntities(
  userRole: PlayerRole,
  isHomeUser: boolean,
): PitchPlayerEntity[] {
  const entities: PitchPlayerEntity[] = [];
  let userPlaced = false;

  HOME_SLOTS.forEach((slot, idx) => {
    const isUser = isHomeUser && !userPlaced && (slot.role === userRole || idx === 10);
    if (isUser) userPlaced = true;
    entities.push({
      id: `h_${idx}`,
      isUser,
      team: 'home',
      role: isUser ? userRole : slot.role,
      x: slot.x,
      y: slot.y,
      targetX: slot.x,
      targetY: slot.y,
      shirtNumber: idx + 1,
      facing: 1,
      headingX: 1,
      headingY: 0,
      actionState: 'idle',
    });
  });

  AWAY_SLOTS.forEach((slot, idx) => {
    const isUser = !isHomeUser && !userPlaced && (slot.role === userRole || idx === 10);
    if (isUser) userPlaced = true;
    entities.push({
      id: `a_${idx}`,
      isUser,
      team: 'away',
      role: isUser ? userRole : slot.role,
      x: slot.x,
      y: slot.y,
      targetX: slot.x,
      targetY: slot.y,
      shirtNumber: idx + 1,
      facing: -1,
      headingX: -1,
      headingY: 0,
      actionState: 'idle',
    });
  });

  return entities;
}

export function getFormationPitchSlots(
  formation: ManagerFormation,
  team: 'home' | 'away',
): { role: PlayerRole; x: number; y: number }[] {
  const slots = FORMATION_LAYOUTS[formation] ?? FORMATION_LAYOUTS['4-3-3'];
  if (team === 'home') {
    return slots.map((s) => ({ ...s }));
  }
  return slots.map((s) => ({
    role: s.role,
    x: 100 - s.x,
    y: 100 - s.y,
  }));
}

export function createManagerMatchSession(params: {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  manager: ManagerModeState;
  seed: string;
}): MatchSession {
  const { fixture, homeClub, awayClub, manager, seed } = params;
  const rng = createRng(`MGR_MATCH::${seed}::${fixture.id}`);
  const isHomeUser = fixture.homeClubId === manager.clubId;
  const weathers: MatchWeather[] = ['clear', 'sunset', 'rain', 'wind', 'night', 'snow'];
  const weather = rng.weightedPick([
    { item: weathers[0]!, weight: 36 },
    { item: weathers[1]!, weight: 16 },
    { item: weathers[2]!, weight: 18 },
    { item: weathers[3]!, weight: 12 },
    { item: weathers[4]!, weight: 14 },
    { item: weathers[5]!, weight: 4 },
  ]);

  const formation: ManagerFormation = manager.tactics?.formation ?? '4-3-3';
  const tacticStyle = manager.tactics?.tacticalStyle ?? manager.tacticalStyle;
  const homeSlots = isHomeUser ? getFormationPitchSlots(formation, 'home') : HOME_SLOTS;
  const awaySlots = !isHomeUser ? getFormationPitchSlots(formation, 'away') : AWAY_SLOTS;

  const entities: PitchPlayerEntity[] = [
    ...homeSlots.map((slot, idx) => ({
      id: `h_${idx}`,
      isUser: false,
      team: 'home' as const,
      role: slot.role,
      x: slot.x,
      y: slot.y,
      targetX: slot.x,
      targetY: slot.y,
      shirtNumber: idx + 1,
      facing: 1 as const,
      headingX: 1,
      headingY: 0,
      actionState: 'idle' as const,
    })),
    ...awaySlots.map((slot, idx) => ({
      id: `a_${idx}`,
      isUser: false,
      team: 'away' as const,
      role: slot.role,
      x: slot.x,
      y: slot.y,
      targetX: slot.x,
      targetY: slot.y,
      shirtNumber: idx + 1,
      facing: -1 as const,
      headingX: -1,
      headingY: 0,
      actionState: 'idle' as const,
    })),
  ];

  const squad = manager.squad ?? [];
  const starters = squad.filter((p) => p.startingXI);
  const avgStamina =
    starters.length > 0
      ? Math.round(starters.reduce((s, p) => s + p.stamina, 0) / starters.length)
      : 88;
  const managerBench = squad
    .filter((p) => !p.startingXI && p.injuredWeeks <= 0)
    .slice(0, 7)
    .map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      ovr: p.ovr,
      stamina: p.stamina,
    }));

  const oppClubObj = isHomeUser ? awayClub : homeClub;
  const scoutingReport = buildOppositionScoutingReport(oppClubObj);
  const oppFormation =
    oppClubObj.tacticalStyle === 'low_block'
      ? '5-3-2'
      : oppClubObj.tacticalStyle === 'tiki_taka'
        ? '4-3-3'
        : oppClubObj.tacticalStyle === 'counter'
          ? '4-4-2'
          : '4-2-3-1';

  const homeNameTh = homeClub.nameTh || homeClub.name;
  const awayNameTh = awayClub.nameTh || awayClub.name;
  const stadiumNameTh = homeClub.stadiumNameTh || homeClub.stadiumName;
  const derbyPrefixEn = fixture.isDerby ? 'DERBY DAY! ' : fixture.isNationalTeam ? 'INTERNATIONAL MATCH! ' : '';
  const derbyPrefixTh = fixture.isDerby ? 'ศึกดาร์บีแมตช์! ' : fixture.isNationalTeam ? 'ศึกทีมชาติ! ' : '';

  const dtSideMgr = getDreamTeamSideInSession(homeClub, awayClub);
  const dtMgrBanter = dtSideMgr
    ? pickDreamTeamBanter(rng.int(1, 999), 'pre_match', dtSideMgr, 0)
    : null;
  const mgrCommentary: MatchSession['commentary'] = [
    {
      id: 'c_mgr_pre',
      minute: 0,
      type: 'info',
      textEn: `${derbyPrefixEn}TOUCHLINE COACHING: ${homeClub.name} vs ${awayClub.name} at ${homeClub.stadiumName}. Formation ${formation} is set!`,
      textTh: enforceThaiBilateralSpacing(
        `${derbyPrefixTh}คุมเกมข้างสนาม: ${homeNameTh} พบ ${awayNameTh} ที่ ${stadiumNameTh} จัดแผน ${formation} พร้อมลุยแล้ว`,
      ),
    },
  ];
  if (dtMgrBanter) {
    mgrCommentary.unshift({
      id: 'c_mgr_dt_pre',
      minute: 0,
      type: 'info',
      textEn: `[${dtMgrBanter.speakerName}] ${dtMgrBanter.textEn}`,
      textTh: enforceThaiBilateralSpacing(`[${dtMgrBanter.speakerName}] ${dtMgrBanter.textTh}`),
    });
  }

  return {
    fixture,
    isHomeUser,
    homeClub,
    awayClub,
    weather,
    minute: 0,
    stoppageTime: rng.int(2, 5),
    phase: 'pre_match',
    mentality: tacticStyle === 'low_block' ? 'defensive' : tacticStyle === 'gegenpress' ? 'attacking' : 'balanced',
    preMatchInstruction: manager.tactics?.keyInstruction ?? scoutingReport.recommendedInstruction,
    scoutingReport,
    homeGoals: 0,
    awayGoals: 0,
    ballX: 50,
    ballY: 50,
    ballTargetX: 50,
    ballTargetY: 50,
    ballPhysics: buildBallPhysics({
      prevSeq: 0,
      fromX: 50,
      fromY: 50,
      targetX: 50,
      targetY: 50,
      kind: 'kickoff',
    }),
    refereeSignal: 'kickoff',
    setPieceType: 'kickoff',
    goalCelebrationTicks: 0,
    possessionHome: 50,
    possessionTeam: 'home',
    carrierId: 'h_10',
    entities,
    playerStamina: Math.max(45, Math.min(100, avgStamina)),
    playerRating: 7.0,
    playerGoals: 0,
    playerAssists: 0,
    playerShots: 0,
    playerShotsOnTarget: 0,
    playerKeyPasses: 0,
    playerTacklesWon: 0,
    playerSaves: 0,
    yellowCards: 0,
    redCarded: false,
    distanceKm: 0,
    motmName: `${isHomeUser ? homeClub.shortCode : awayClub.shortCode} XI`,
    managerFeedbackEn: '',
    managerFeedbackTh: '',
    activeHighlight: null,
    activeBanterBubble: dtMgrBanter,
    lastAnimation: null,
    matchMoraleShift: 0,
    isManagerMatch: true,
    managerFormation: formation,
    managerTacticStyle: tacticStyle,
    managerSubsUsed: 0,
    managerMaxSubs: 5,
    momentumHome: 50,
    teamTalkType: manager.lastTeamTalk?.type ?? 'tactical_focus',
    halftimeTalkDone: false,
    managerBench,
    subbedInIds: [],
    aiTacticalState: {
      mentality: 'balanced',
      formationLabel: oppFormation,
      doubleMarkingUser: false,
      subsUsed: 0,
      lastAdaptationMinute: 0,
    },
    commentary: mgrCommentary,
    highlightsRemaining: [],
  };
}

export function switchManagerFormationInMatch(
  session: MatchSession,
  formation: ManagerFormation,
): MatchSession {
  const managedTeam: 'home' | 'away' = session.isHomeUser ? 'home' : 'away';
  const slots = getFormationPitchSlots(formation, managedTeam);
  const nextEntities = session.entities.map((ent) => {
    if (ent.team !== managedTeam) return ent;
    const slot = slots[ent.shirtNumber - 1];
    if (!slot) return ent;
    const safeX = Number.isFinite(ent.x) ? Math.min(95, Math.max(5, ent.x)) : slot.x;
    const safeY = Number.isFinite(ent.y) ? Math.min(92, Math.max(8, ent.y)) : slot.y;
    const dx = slot.x - safeX;
    const dy = slot.y - safeY;
    const d = Math.hypot(dx, dy);
    return {
      ...ent,
      role: slot.role,
      x: safeX,
      y: safeY,
      targetX: slot.x,
      targetY: slot.y,
      headingX: d > 0.2 ? Number((dx / d).toFixed(3)) : ent.headingX,
      headingY: d > 0.2 ? Number((dy / d).toFixed(3)) : ent.headingY,
      facing: d > 0.2 ? (dx >= 0 ? 1 : -1) : ent.facing,
      actionState: d > 1.5 && ent.role !== 'GK' ? ('run' as const) : ent.actionState,
    };
  });
  const label = MANAGER_FORMATION_LABELS[formation];
  return {
    ...session,
    managerFormation: formation,
    entities: nextEntities,
    commentary: [
      {
        id: `c_mgr_form_${session.minute}_${formation}`,
        minute: session.minute,
        type: 'info' as const,
        textEn: `TOUCHLINE SWITCH: Coach rearranges the shape into ${label.en}!`,
        textTh: enforceThaiBilateralSpacing(`ปรับแผนข้างสนาม: โค้ชสั่งเปลี่ยนระบบเป็น ${label.th}`),
      },
      ...session.commentary,
    ].slice(0, 45),
  };
}

export function applyManagerTouchlineShout(
  session: MatchSession,
  shout: TouchlineShout,
): MatchSession {
  const lbl = TOUCHLINE_SHOUT_LABELS[shout];
  const nextMentality =
    shout === 'push_forward'
      ? 'attacking'
      : shout === 'park_the_bus'
        ? 'defensive'
        : session.mentality;
  const managedTeam: 'home' | 'away' = session.isHomeUser ? 'home' : 'away';
  const dir = session.isHomeUser ? 1 : -1;
  const shiftX =
    shout === 'push_forward' ? dir * 7 : shout === 'park_the_bus' ? -dir * 7 : 0;
  const nextEntities = session.entities.map((ent) => {
    if (ent.team !== managedTeam || ent.role === 'GK') return ent;
    const tx = Math.min(92, Math.max(8, (Number.isFinite(ent.targetX) ? ent.targetX : ent.x) + shiftX));
    const ty =
      shout === 'exploit_flanks' && (ent.role === 'LW' || ent.role === 'RW' || ent.role === 'LB' || ent.role === 'RB')
        ? Math.min(90, Math.max(10, ent.y + (ent.y < 50 ? -6 : 6)))
        : ent.targetY;
    return {
      ...ent,
      targetX: tx,
      targetY: ty,
    };
  });
  const curMom = session.momentumHome ?? 50;
  const momNudge = session.isHomeUser ? 5 : -5;
  return {
    ...session,
    activeTouchlineShout: shout,
    touchlineBanner: {
      en: `SHOUT: ${lbl.en}`,
      th: enforceThaiBilateralSpacing(`สั่งการ: ${lbl.th}`),
      minute: session.minute,
    },
    momentumHome: Math.min(90, Math.max(10, curMom + momNudge)),
    mentality: nextMentality,
    entities: nextEntities,
    matchMoraleShift: (session.matchMoraleShift ?? 0) + 2,
    psychologicalTagEn: lbl.en,
    psychologicalTagTh: lbl.th,
    commentary: [
      {
        id: `c_mgr_shout_${session.minute}_${shout}`,
        minute: session.minute,
        type: 'info' as const,
        textEn: `TOUCHLINE SHOUT: "${lbl.en}" — ${lbl.descEn}`,
        textTh: enforceThaiBilateralSpacing(`ตะโกนสั่งการข้างสนาม: "${lbl.th}" — ${lbl.descTh}`),
      },
      ...session.commentary,
    ].slice(0, 45),
  };
}

export function makeManagerSubstitution(
  session: MatchSession,
  outEntityId: string,
  benchCandidateId: string,
): MatchSession {
  const used = session.managerSubsUsed ?? 0;
  const maxSubs = session.managerMaxSubs ?? 5;
  if (used >= maxSubs) return session;
  const bench = session.managerBench ?? [];
  const candidate = bench.find((b) => b.id === benchCandidateId);
  if (!candidate) return session;

  const managedTeam: 'home' | 'away' = session.isHomeUser ? 'home' : 'away';
  const outEnt = session.entities.find(
    (e) => e.id === outEntityId && e.team === managedTeam && e.role !== 'GK',
  );
  if (!outEnt) return session;

  const nextEntities = session.entities.map((e) =>
    e.id === outEnt.id
      ? {
          ...e,
          actionState: 'run' as const,
        }
      : e,
  );

  const curMom = session.momentumHome ?? 50;
  const momNudge = session.isHomeUser ? 6 : -6;
  return {
    ...session,
    entities: nextEntities,
    managerSubsUsed: used + 1,
    managerBench: bench.filter((b) => b.id !== benchCandidateId),
    subbedInIds: [...(session.subbedInIds ?? []), candidate.id],
    momentumHome: Math.min(90, Math.max(10, curMom + momNudge)),
    touchlineBanner: {
      en: `SUB ON: ${candidate.name} (${candidate.role})`,
      th: enforceThaiBilateralSpacing(`เปลี่ยนตัว: ${candidate.name} (${candidate.role})`),
      minute: session.minute,
    },
    playerStamina: Math.min(100, Number((session.playerStamina + 6).toFixed(1))),
    playerRating: Number(Math.min(10, session.playerRating + 0.15).toFixed(1)),
    commentary: [
      {
        id: `c_mgr_sub_${session.minute}_${candidate.id}`,
        minute: session.minute,
        type: 'info' as const,
        textEn: `SUBSTITUTION (${used + 1}/${maxSubs}): Fresh legs ${candidate.name} (${candidate.role}, OVR ${candidate.ovr}) enters the pitch!`,
        textTh: enforceThaiBilateralSpacing(
          `เปลี่ยนตัวสำรอง (${used + 1}/${maxSubs}): ส่ง ${candidate.name} (${candidate.role} · พลัง ${candidate.ovr}) ลงเติมความสดในสนาม`,
        ),
      },
      ...session.commentary,
    ].slice(0, 45),
  };
}

export function deliverManagerMatchTeamTalk(
  session: MatchSession,
  talkType: TeamTalkType,
): MatchSession {
  const lbl = TEAM_TALK_LABELS[talkType];
  const staminaBoost = talkType === 'calm_encouraging' ? 8 : 5;
  const moraleGain = talkType === 'inspirational' ? 5 : talkType === 'hairdryer' ? 6 : 4;
  return {
    ...session,
    teamTalkType: talkType,
    halftimeTalkDone: session.phase === 'halftime' ? true : session.halftimeTalkDone,
    playerStamina: Math.min(100, Number((session.playerStamina + staminaBoost).toFixed(1))),
    matchMoraleShift: (session.matchMoraleShift ?? 0) + moraleGain,
    psychologicalTagEn: lbl.en,
    psychologicalTagTh: lbl.th,
    commentary: [
      {
        id: `c_mgr_talk_${session.minute}_${talkType}`,
        minute: session.minute,
        type: 'info' as const,
        textEn: `DRESSING ROOM TALK: ${lbl.en} — ${lbl.descEn}`,
        textTh: enforceThaiBilateralSpacing(`ปลุกใจในห้องแต่งตัว: ${lbl.th} — ${lbl.descTh}`),
      },
      ...session.commentary,
    ].slice(0, 45),
  };
}

export function createMatchSession(params: {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  player: PlayerState;
  seed: string;
  rivalInOpponentClub?: MatchSession['rivalInOpponentClub'];
}): MatchSession {
  const { fixture, homeClub, awayClub, player, seed, rivalInOpponentClub } = params;
  const rng = createRng(`MATCH::${seed}::${fixture.id}`);
  const difficultyMode = player.difficultyMode ?? 'normal';
  const diffProfile = getDifficultyProfile(difficultyMode);
  const isHomeUser = fixture.isNationalTeam
    ? fixture.homeClubId === `nat_${player.birth.nationId}`
    : fixture.homeClubId === player.contract.clubId;
  const weathers: MatchWeather[] = ['clear', 'sunset', 'rain', 'wind', 'night', 'snow'];
  const weather = rng.weightedPick([
    { item: weathers[0]!, weight: 36 },
    { item: weathers[1]!, weight: 16 },
    { item: weathers[2]!, weight: 18 },
    { item: weathers[3]!, weight: 12 },
    { item: weathers[4]!, weight: 14 },
    { item: weathers[5]!, weight: 4 },
  ]);

  const highlightCount = rng.int(3, 5);
  const highlightMinutes: number[] = [];
  for (let i = 0; i < highlightCount; i++) {
    const bucket = Math.floor((82 / highlightCount) * i) + 7;
    highlightMinutes.push(Math.min(89, bucket + rng.int(0, 8)));
  }

  const homeNameTh = homeClub.nameTh || homeClub.name;
  const awayNameTh = awayClub.nameTh || awayClub.name;
  const stadiumNameTh = homeClub.stadiumNameTh || homeClub.stadiumName;
  const derbyPrefixEn = fixture.isDerby ? 'DERBY DAY! ' : fixture.isNationalTeam ? 'INTERNATIONAL MATCH! ' : '';
  const derbyPrefixTh = fixture.isDerby ? 'ศึกดาร์บีแมตช์! ' : fixture.isNationalTeam ? 'ศึกทีมชาติ! ' : '';

  const oppClubObj = isHomeUser ? awayClub : homeClub;
  const rawScouting = buildOppositionScoutingReport(oppClubObj);
  const scoutingReport = {
    ...rawScouting,
    oppStrength: Math.min(99, rawScouting.oppStrength + diffProfile.aiOpponentRatingBoost),
  };
  const defaultOffBall =
    player.primaryRole === 'GK'
      ? 'hold_conserve'
      : player.primaryRole === 'CDM' || player.primaryRole === 'CM'
        ? 'drop_deep'
        : 'make_run';

  const oppFormation =
    oppClubObj.tacticalStyle === 'low_block'
      ? '5-3-2'
      : oppClubObj.tacticalStyle === 'tiki_taka'
        ? '4-3-3'
        : oppClubObj.tacticalStyle === 'counter'
          ? '4-4-2'
          : '4-2-3-1';

  const chemBoostRaw = player.offPitch?.teammateChemistryBoost ?? 0;
  const userClubObj = isHomeUser ? homeClub : awayClub;
  const isAbroad = !fixture.isNationalTeam && userClubObj.nationId !== player.birth.nationId;
  const langFluency = isAbroad ? getForeignLanguageFluency(player, userClubObj.nationId) : 100;
  const langDelta = isAbroad ? (langFluency < 40 ? -0.07 : langFluency >= 75 ? 0.05 : 0) : 0;
  const teammatePassBoost = Number(
    Math.max(-0.1, Math.min(0.24, chemBoostRaw * 0.005 + langDelta)).toFixed(3),
  );

  return {
    fixture,
    difficultyMode,
    rivalInOpponentClub,
    isHomeUser,
    homeClub,
    awayClub,
    weather,
    minute: 0,
    stoppageTime: rng.int(2, 5),
    phase: 'pre_match',
    mentality: 'balanced',
    offBallCommand: defaultOffBall,
    preMatchInstruction: scoutingReport.recommendedInstruction,
    scoutingReport,
    homeGoals: 0,
    awayGoals: 0,
    ballX: 50,
    ballY: 50,
    ballTargetX: 50,
    ballTargetY: 50,
    ballPhysics: buildBallPhysics({
      prevSeq: 0,
      fromX: 50,
      fromY: 50,
      targetX: 50,
      targetY: 50,
      kind: 'kickoff',
    }),
    refereeSignal: 'kickoff',
    setPieceType: 'kickoff',
    goalCelebrationTicks: 0,
    possessionHome: 50,
    possessionTeam: 'home',
    carrierId: 'h_10',
    entities: buildPitchEntities(player.primaryRole, isHomeUser),
    playerStamina: Math.max(40, player.energy),
    playerRating: 6.4,
    playerGoals: 0,
    playerAssists: 0,
    playerShots: 0,
    playerShotsOnTarget: 0,
    playerKeyPasses: 0,
    playerTacklesWon: 0,
    playerSaves: 0,
    yellowCards: 0,
    redCarded: false,
    distanceKm: 0,
    motmName: player.name,
    managerFeedbackEn: '',
    managerFeedbackTh: '',
    activeHighlight: null,
    activeBanterBubble: (() => {
      const side = getDreamTeamSideInSession(homeClub, awayClub);
      return side ? pickDreamTeamBanter(rng.int(1, 999), 'pre_match', side, 0) : null;
    })(),
    lastAnimation: null,
    momentumHome: 50,
    matchMoraleShift: 0,
    teammatePassBoost,
    touchesWithoutBallStreak: 0,
    aiTacticalState: {
      mentality: 'balanced',
      formationLabel: oppFormation,
      doubleMarkingUser: false,
      subsUsed: 0,
      lastAdaptationMinute: 0,
    },
    commentary: (() => {
      const list: MatchSession['commentary'] = [
        {
          id: 'c_pre',
          minute: 0,
          type: 'info',
          textEn: `${derbyPrefixEn}${homeClub.name} vs ${awayClub.name} at ${homeClub.stadiumName} (${homeClub.stadiumCapacity.toLocaleString()} seats). Teams line up for kickoff!`,
          textTh: enforceThaiBilateralSpacing(
            `${derbyPrefixTh}${homeNameTh} พบกับ ${awayNameTh} ที่สนาม ${stadiumNameTh} ความจุ ${homeClub.stadiumCapacity.toLocaleString()} ที่นั่ง ทั้ง 2 ฝั่งพร้อมลงสนามแล้ว`,
          ),
        },
      ];
      const dtSide = getDreamTeamSideInSession(homeClub, awayClub);
      if (dtSide) {
        const banter = pickDreamTeamBanter(rng.int(1, 999), 'pre_match', dtSide, 0);
        list.unshift({
          id: 'c_dt_pre',
          minute: 0,
          type: 'info',
          textEn: `[${banter.speakerName}] ${banter.textEn}`,
          textTh: enforceThaiBilateralSpacing(`[${banter.speakerName}] ${banter.textTh}`),
        });
      }
      if (rivalInOpponentClub) {
        list.unshift({
          id: 'c_rival_pre',
          minute: 0,
          type: 'info',
          textEn: `RIVAL CLASH! Lifelong prodigy ${rivalInOpponentClub.rivalName} (OVR ${rivalInOpponentClub.rivalOvr}) starts for ${oppClubObj.name}!`,
          textTh: enforceThaiBilateralSpacing(
            `ศึกคู่แข่งตลอดกาล! ${rivalInOpponentClub.rivalName} (OVR ${rivalInOpponentClub.rivalOvr}) นำทัพ ${oppClubObj.nameTh ?? oppClubObj.name} ดวลกับคุณโดยตรงในนัดนี้`,
          ),
        });
      }
      return list;
    })(),
    highlightsRemaining: highlightMinutes,
    signatureMoveCooldowns: {},
    signatureMovesUsed: 0,
  };
}

function calcOptionOdds(
  base: number,
  statScore: number,
  stamina: number,
  morale: number,
  pressure: number,
  weather: MatchWeather,
  hasTraitBonus: boolean,
): number {
  const staminaMod = stamina < 35 ? -14 : stamina < 55 ? -6 : 3;
  const moraleMod = (morale - 60) * 0.14;
  const weatherMod = weather === 'rain' || weather === 'snow' ? -4 : 0;
  const traitMod = hasTraitBonus ? 9 : 0;
  const raw =
    base + (statScore - 58) * 0.65 + staminaMod + moraleMod - pressure * 0.28 + weatherMod + traitMod;
  return Math.min(94, Math.max(10, Math.round(raw)));
}

function createHighlightMoment(
  session: MatchSession,
  player: PlayerState,
  minute: number,
): HighlightMoment {
  const base = createHighlightMomentBase(session, player, minute);
  const signatureOptions = buildHighlightSignatureOptions({
    player,
    scenario: base.scenario,
    minute,
    playerStamina: session.playerStamina,
    cooldowns: session.signatureMoveCooldowns,
  });
  return {
    ...base,
    signatureOptions,
  };
}

function createHighlightMomentBase(
  session: MatchSession,
  player: PlayerState,
  minute: number,
): HighlightMoment {
  const rng = createRng(`HL::${session.fixture.id}::${minute}::${player.ovr}`);
  const group = ROLE_TO_GROUP[player.primaryRole] ?? 'CM';
  const attrs = player.attributes;
  const traits = new Set(player.equippedTraits);
  const pressure = rng.int(12, 48);

  const scenariosByGroup: Record<typeof group, HighlightScenarioType[]> = {
    FWD: ['one_on_one', 'edge_of_box', 'wing_cross', 'free_kick', 'penalty_kick', 'corner_kick', 'ball_starvation', 'trash_talk_duel'],
    AM: ['edge_of_box', 'midfield_break', 'one_on_one', 'free_kick', 'corner_kick', 'wing_cross', 'ball_starvation', 'trash_talk_duel'],
    CM: ['midfield_break', 'edge_of_box', 'def_build_up_press', 'free_kick', 'corner_kick', 'last_man_defense', 'ball_starvation', 'referee_controversy'],
    DM: ['midfield_break', 'def_tactical_duel', 'def_build_up_press', 'last_man_defense', 'aerial_corner', 'defensive_tactical_foul', 'referee_controversy'],
    DEF: ['def_recovery_channel', 'def_tactical_duel', 'def_build_up_press', 'def_set_piece_marking', 'last_man_defense', 'aerial_corner', 'defensive_tactical_foul', 'trash_talk_duel'],
    GK: ['gk_sweeper_rush', 'gk_distribution_launch', 'gk_corner_command', 'gk_one_on_one', 'gk_penalty_faceoff', 'gk_wall_command', 'referee_controversy'],
  };

  const scenariosByRole: Partial<Record<PlayerState['primaryRole'], HighlightScenarioType[]>> = {
    CB: ['def_tactical_duel', 'def_recovery_channel', 'def_build_up_press', 'def_set_piece_marking', 'last_man_defense', 'aerial_corner', 'defensive_tactical_foul', 'trash_talk_duel', 'referee_controversy'],
    LB: ['def_recovery_channel', 'def_tactical_duel', 'def_build_up_press', 'wing_cross', 'last_man_defense', 'defensive_tactical_foul', 'midfield_break'],
    RB: ['def_recovery_channel', 'def_tactical_duel', 'def_build_up_press', 'wing_cross', 'last_man_defense', 'defensive_tactical_foul', 'midfield_break'],
    LW: ['wing_cross', 'one_on_one', 'edge_of_box', 'midfield_break', 'free_kick', 'corner_kick', 'ball_starvation', 'trash_talk_duel'],
    RW: ['wing_cross', 'one_on_one', 'edge_of_box', 'midfield_break', 'free_kick', 'corner_kick', 'ball_starvation', 'trash_talk_duel'],
  };

  const rolePool = scenariosByRole[player.primaryRole] ?? scenariosByGroup[group] ?? scenariosByGroup.CM;
  let scenario = rng.pick(rolePool);
  if (group !== 'GK' && group !== 'DEF' && (session.touchesWithoutBallStreak ?? 0) >= 8 && rng.chance(0.45)) {
    scenario = 'ball_starvation';
  } else if (group !== 'GK' && minute >= 72 && session.playerStamina <= 58 && rng.chance(0.42)) {
    scenario = group === 'DEF' ? 'def_recovery_channel' : 'tactical_exhaustion';
  } else if (group !== 'GK' && session.fixture.isDerby && minute >= 45 && rng.chance(0.28)) {
    scenario = 'trash_talk_duel';
  } else if (group === 'GK' && minute >= 62 && rng.chance(0.32)) {
    scenario = rng.chance(0.5) ? 'gk_wall_command' : 'gk_corner_command';
  }

  const oppClub = session.isHomeUser ? session.awayClub : session.homeClub;
  const oppName = oppClub.name;
  const tacticalCue = generateHighlightTacticalCue(
    scenario,
    oppClub,
    minute,
    `${session.fixture.id}::${player.ovr}`,
  );
  const preHalfDelta = getPreMatchAndHalftimeOddsDelta(
    session.preMatchInstruction,
    session.halftimeAdjustment,
    session.scoutingReport,
    scenario,
  );

  const tMods = computeTalentModifiers(player.birth?.talents);
  const isBigGame =
    Boolean(session.fixture.isDerby) ||
    session.fixture.competitionType === 'domestic_cup' ||
    session.fixture.competitionType === 'league_cup' ||
    session.fixture.competitionType === 'continental_cup' ||
    session.fixture.competitionType === 'global_club_cup' ||
    session.fixture.competitionType === 'world_cup' ||
    session.fixture.competitionType === 'continental_nations_cup' ||
    session.fixture.competitionType === 'international_qualifier';

  const opt = (
    action: HighlightActionType,
    labelEn: string,
    labelTh: string,
    descEn: string,
    descTh: string,
    odds: number,
    riskLevel: HighlightOption['riskLevel'],
  ): HighlightOption => {
    const cueBonus = tacticalCue.bonusActions.includes(action) ? tacticalCue.oddsBonus : 0;
    const isDeadBallAction =
      action === 'knuckle_free_kick' ||
      action === 'top_corner_curl' ||
      action === 'low_under_wall' ||
      action === 'placed_corner_pen' ||
      action === 'panenka_chip' ||
      action === 'far_post_whip' ||
      action === 'near_post_flick' ||
      action === 'short_corner_play' ||
      scenario === 'free_kick' ||
      scenario === 'penalty_kick' ||
      scenario === 'corner_kick' ||
      scenario === 'aerial_corner' ||
      scenario === 'gk_penalty_faceoff' ||
      scenario === 'gk_corner_command' ||
      scenario === 'gk_wall_command' ||
      scenario === 'def_set_piece_marking';
    const talentBonus =
      tMods.highlightOddsBonus +
      (isBigGame ? tMods.bigGameOddsBonus : 0) +
      (isDeadBallAction ? tMods.deadBallOddsBonus : 0);
    const adjustedOdds = Math.min(95, Math.max(10, odds + preHalfDelta + cueBonus + talentBonus));
    return {
      action,
      labelEn,
      labelTh: enforceThaiBilateralSpacing(labelTh),
      descEn,
      descTh: enforceThaiBilateralSpacing(descTh),
      successOdds: adjustedOdds,
      riskLevel,
    };
  };

  if (scenario === 'one_on_one') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Breakaway 1v1 With the Keeper!',
      titleTh: enforceThaiBilateralSpacing('หลุดเดี่ยว 1 ต่อ 1 ดวลผู้รักษาประตู!'),
      promptEn: `You burst past ${oppName}'s high line! Only the goalkeeper stands before the net.`,
      promptTh: enforceThaiBilateralSpacing(
        `คุณกระชากหนีแนวรับของ ${oppName} ได้สำเร็จ เหลือเพียงผู้รักษาประตูขวางหน้าอยู่ตรงหน้า`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'finesse_shot',
          'Placed Finesse Corner Shot',
          'ปั่นโค้งเสียบเสาไกล',
          'Bend the ball calmly into the far corner.',
          'เน้นความแม่นยำปั่นบอลอ้อมมือผู้รักษาประตู',
          calcOptionOdds(
            56,
            (attrs.finishing + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('poacher'),
          ),
          'low',
        ),
        opt(
          'power_shot',
          'Thunderous Power Drive',
          'ซัดเต็มข้อด้วยพลัง',
          'Blast the ball past the keeper at blistering pace.',
          'หวดเต็มแรงหวังฉีกตาข่ายด้วยความเร็วลูกยิง',
          calcOptionOdds(
            50,
            (attrs.shotPower + attrs.finishing) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('poacher'),
          ),
          'medium',
        ),
        opt(
          'chip_shot',
          'Audacious Lob / Chip Shot',
          'ชิพบอลข้ามหัวสุดเหนือชั้น',
          'Lift a cheeky chip over the rushing keeper.',
          'ตักบอลเบา ๆ ข้ามศีรษะผู้รักษาประตูที่พุ่งออกมา',
          calcOptionOdds(
            38,
            (attrs.dribbling + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('flair_wizard'),
          ),
          'high',
        ),
        opt(
          'layoff_pass',
          'Square Pass to Unmarked Teammate',
          'จ่ายถวายพานให้เพื่อนที่ว่างอยู่',
          'Selfless tap across goal for a guaranteed open-net finish.',
          'ใจกว้างจ่ายให้เพื่อนร่วมทีมที่วิ่งตีคู่มาโล่ง ๆ',
          calcOptionOdds(
            68,
            (attrs.shortPassing + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'free_kick') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Set-Piece Free Kick (22m)',
      titleTh: enforceThaiBilateralSpacing('ฟรีคิกอันตรายระยะ 22 เมตร!'),
      promptEn: `The stadium holds its breath as you pick your target zone over ${oppName}'s four-man wall.`,
      promptTh: enforceThaiBilateralSpacing(
        `ทั้งสนามจับจ้องขณะคุณเล็งมุมสังหารฟรีคิกข้ามกำแพง 4 คนของ ${oppName}`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'top_corner_curl',
          'Top-Corner Whipped Curl',
          'ปั่นโค้งเสียบสามเหลี่ยมมุมบน',
          'Bend the ball gracefully over the wall into the top postage stamp.',
          'บรรจงปั่นไซด์โค้งอ้อมกำแพงพุ่งเสียบสามเหลี่ยมบนอย่างงดงาม',
          calcOptionOdds(
            48,
            (attrs.longShots + attrs.crossing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.68,
            session.weather,
            traits.has('dead_ball'),
          ),
          'medium',
        ),
        opt(
          'low_under_wall',
          'Low Drive Under Jumping Wall',
          'ซัดเลียดลอดใต้กำแพงที่กระโดด',
          'Caught the defenders leaping? Drill a disguised daisy-cutter underneath!',
          'คาดการณ์ว่ากำแพงจะกระโดด หวดบอลพุ่งเรียดลอดใต้สตั๊ดเข้าเสาแรก',
          calcOptionOdds(
            44,
            (attrs.finishing + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.72,
            session.weather,
            traits.has('dead_ball'),
          ),
          'high',
        ),
        opt(
          'knuckle_free_kick',
          'Violent Knuckleball Dip',
          'ซัดลูกส่ายมุดลงใต้คาน',
          'Strike cleanly through the valve for unpredictable mid-air swerve.',
          'อัดหลังเท้าเต็มแรงให้ลูกส่ายกลางอากาศก่อนมุดลงใต้คาน',
          calcOptionOdds(
            42,
            (attrs.shotPower + attrs.longShots) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.75,
            session.weather,
            traits.has('dead_ball'),
          ),
          'high',
        ),
        opt(
          'layoff_pass',
          'Disguised Layoff Routine',
          'เขี่ยเปลี่ยนจุดยิงหลอกกำแพง',
          'Tap sideways to shift the wall angle for a teammate thunderbolt.',
          'แตะเปลี่ยนมุมให้เพื่อนร่วมทีมวิ่งเข้ามาซัดเต็มข้อทำลายจังหวะกำแพง',
          calcOptionOdds(
            64,
            (attrs.shortPassing + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'penalty_kick') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Penalty Spot Showdown (12 Yards)!',
      titleTh: enforceThaiBilateralSpacing('ดวลจุดโทษชี้ชะตา 12 หลา!'),
      promptEn: `${oppName}'s goalkeeper bounces on the line. Pick your target zone and strike cleanly!`,
      promptTh: enforceThaiBilateralSpacing(
        `ผู้รักษาประตูของ ${oppName} โยกตัวข่มอยู่บนเส้นประตู เลือกมุมสังหารจุดโทษเด็ดขาดทันที`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'placed_corner_pen',
          'Placed Low Into Side-Netting',
          'แปเน้นมุมล่างเสียบข้างตาข่าย',
          'Clinical inside-foot finish kissed right inside the bottom upright.',
          'แปด้วยข้างเท้าด้านในส่งบอลเรียดเฉียบคมเสียบโคนเสาข้างตาข่าย',
          calcOptionOdds(
            74,
            (attrs.finishing + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            traits.has('dead_ball'),
          ),
          'low',
        ),
        opt(
          'power_shot',
          'Unstoppable Top-Corner Rocket',
          'ซัดเต็มข้อพุ่งเสียบสามเหลี่ยม',
          'Smack it high into the roof of the net—even guessing right cannot stop it.',
          'หวดเต็มหลังเท้าพุ่งเสียบเพดานตาข่ายด้วยความแรงระดับไร้เทียมทาน',
          calcOptionOdds(
            68,
            (attrs.shotPower + attrs.finishing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('poacher'),
          ),
          'medium',
        ),
        opt(
          'panenka_chip',
          'Audacious Panenka Chip',
          'ชิพปาเนนก้าสุดเหนือชั้นกลางประตู',
          'Ice-cold dink down the center as the keeper dives into thin air.',
          'ตักบอลเบา ๆ กลางประตูอย่างเลือดเย็นปล่อยให้โกล์พุ่งหลงไปอีกทาง',
          calcOptionOdds(
            52,
            (attrs.composure + attrs.dribbling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.72,
            session.weather,
            traits.has('flair_wizard'),
          ),
          'high',
        ),
        opt(
          'finesse_shot',
          'Calm Stutter-Step Slot',
          'ชะงักหลอกจังหวะแล้วแปหนีมือ',
          'Wait for the keeper twitch on your run-up before rolling into open space.',
          'ชะงักจังหวะก้าววิ่งเพื่ออ่านปฏิกิริยาโกล์ก่อนแปสวนทางอย่างเยือกเย็น',
          calcOptionOdds(
            72,
            (attrs.composure + attrs.ballControl) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.52,
            session.weather,
            traits.has('dead_ball'),
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'corner_kick') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Attacking Corner Routine!',
      titleTh: enforceThaiBilateralSpacing('ลูกเตะมุมลุ้นทำประตู!'),
      promptEn: `Takers raise their arm at the flag against ${oppName}. Attack a target zone or work it short!`,
      promptTh: enforceThaiBilateralSpacing(
        `เพื่อนร่วมทีมยกมือส่งสัญญาณที่มุมธงพบ ${oppName} เลือกจุดเข้าทำหรือต่อบอลสั้นทันที`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'far_post_whip',
          'Attack Curled Far-Post Zone',
          'วิ่งโฉบเข้าชาร์จเสาไกล',
          'Peel off your marker at the back post to crash a towering header or volley.',
          'ฉีกตัวประกบไปเสาไกลเพื่อเทคตัวโหม่งหรือวอลเลย์เข้ามุมเปิด',
          calcOptionOdds(
            54,
            (attrs.heading + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('poacher'),
          ),
          'medium',
        ),
        opt(
          'near_post_flick',
          'Near-Post Glance Flick',
          'โฉบเช็ดเปลี่ยนทางที่เสาแรก',
          'Sprint across the front defender to flick an unstoppable header across goal.',
          'พุ่งตัดหน้ากองหลังที่เสาแรกแล้วโหม่งเช็ดเปลี่ยนทางเข้าเสาไกล',
          calcOptionOdds(
            52,
            (attrs.acceleration + attrs.heading) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.72,
            session.weather,
            traits.has('dead_ball'),
          ),
          'medium',
        ),
        opt(
          'first_time_volley',
          'Edge-of-Box Volley Smash',
          'ดักซัดวอลเลย์แถวสองนอกกรอบ',
          'Lurk at the D-arc for a cleared clearance and unleash a thunderous volley!',
          'ดักรอจังหวะบอลเคลียร์หน้าหัวกะโหลกแล้วซัดวอลเลย์ไม่จับเต็มแรง',
          calcOptionOdds(
            45,
            (attrs.longShots + attrs.shotPower) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.78,
            session.weather,
            traits.has('flair_wizard'),
          ),
          'high',
        ),
        opt(
          'short_corner_play',
          'Clever Short-Corner Combination',
          'เล่นลูกเตะมุมสั้นต่อบอลเจาะมุม',
          'Work a crisp 1-2 around the corner quadrant to create a high-percentage cutback.',
          'ต่อบอลสั้นทำชิ่งหนึ่งสองริมกรอบเขตโทษเพื่อเปิดมุมครอสหรือจ่ายยัดสุดคม',
          calcOptionOdds(
            65,
            (attrs.shortPassing + attrs.dribbling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'edge_of_box') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Window at the Edge of the Box',
      titleTh: enforceThaiBilateralSpacing('โอกาสทองหน้ากรอบเขตโทษ'),
      promptEn: `Space opens up 20 yards from ${oppName}'s goal with defenders closing fast.`,
      promptTh: enforceThaiBilateralSpacing(
        `ช่องยิงเปิดกว้างระยะ 20 หลาหน้าประตู ${oppName} ขณะกองหลังกำลังบีบเข้ามา`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'long_strike',
          'Curled Long-Range Strike',
          'ส่องไกลนอกกรอบสุดแรง',
          'Dip the ball sharply under the crossbar.',
          'ส่งบอลพุ่งมุดใต้คานด้วยเทคนิคขั้นสูง',
          calcOptionOdds(
            48,
            (attrs.longShots + attrs.shotPower) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('dead_ball'),
          ),
          'medium',
        ),
        opt(
          'skill_dribble',
          'Skill Dribble Into the Box',
          'เลี้ยงหลบแหวกเข้าเขตโทษ',
          'Beat your marker with quick feet to create chaos.',
          'ใช้ทักษะพลิกบอลหนีตัวประกบเข้าไปในกรอบ',
          calcOptionOdds(
            52,
            (attrs.dribbling + attrs.agility) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('flair_wizard'),
          ),
          'medium',
        ),
        opt(
          'through_ball',
          'Thread Killer Through-Ball',
          'แทงบอลทะลุช่องให้กองหน้า',
          'Slice open the backline with a disguised pass.',
          'จ่ายบอลเฉียบคมตัดแนวรับให้เพื่อนหลุดเข้าไปยิง',
          calcOptionOdds(
            58,
            (attrs.vision + attrs.shortPassing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.8,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
        opt(
          'draw_foul',
          'Shield Ball & Draw Crucial Foul',
          'บังบอลเรียกฟาวล์หน้าเขตโทษ',
          'Protect possession under heavy contact to win a dangerous foul.',
          'ใช้เหลี่ยมบังบอลล่อให้คู่แข่งทำฟาวล์ในพื้นที่อันตราย',
          calcOptionOdds(
            62,
            (attrs.ballControl + attrs.strength) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'midfield_break' || scenario === 'wing_cross') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: scenario === 'wing_cross' ? 'Touchline Counter Surge' : 'Midfield Transition Battle',
      titleTh: enforceThaiBilateralSpacing(
        scenario === 'wing_cross' ? 'เกมโต้กลับทางริมเส้น!' : 'จังหวะชิงความได้เปรียบกลางสนาม',
      ),
      promptEn: `Tempo surges as ${oppName} leaves pockets of space behind their midfield.`,
      promptTh: enforceThaiBilateralSpacing(
        `จังหวะเกมเร่งตัวขึ้นเมื่อ ${oppName} ทิ้งพื้นที่ว่างไว้ด้านหลังแผงมิดฟิลด์`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'through_ball',
          'Split Defense With Through-Ball',
          'จ่ายคิลเลอร์พาสทะลุแนวรับ',
          'Launch an incisive pass behind the fullbacks.',
          'วางบอลทะลุช่องหลังแบ็กคู่แข่งให้ตัวรุกวิ่งฉีก',
          calcOptionOdds(
            56,
            (attrs.vision + attrs.shortPassing) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('orchestrator'),
          ),
          'medium',
        ),
        opt(
          'switch_flank',
          'Switch Play to Weak Flank',
          'วางบอลยาวเปลี่ยนแกนไปฝั่งตรงข้าม',
          'Cross-field diagonal ball to stretch their formation.',
          'เปิดบอลข้ามฟากดึงแนวรับคู่แข่งให้เปิดช่อง',
          calcOptionOdds(
            65,
            (attrs.crossing + attrs.shortPassing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
        opt(
          'first_time_volley',
          'Burst Forward & Drive Into Box',
          'สปรินต์เติมเกมเข้าซัดในกรอบ',
          'Use explosive pace to arrive late and smash on goal.',
          'สปรินต์เต็มสปีดสอดขึ้นไปซัดด้วยจังหวะเดียว',
          calcOptionOdds(
            44,
            (attrs.sprintSpeed + attrs.finishing) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('speed_demon'),
          ),
          'high',
        ),
        opt(
          'high_press',
          'Relentless High-Press Trap',
          'เพรสซิ่งบีบแย่งบอลแดนบน',
          'Sprint to suffocate the ball-carrier and force a turnover.',
          'วิ่งบีบกดดันคู่แข่งจนเสียบอลกลางทาง',
          calcOptionOdds(
            60,
            (attrs.workRate + attrs.stamina) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.8,
            session.weather,
            traits.has('box_to_box'),
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'ball_starvation') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Cut Off From Service: Tactical Isolation!',
      titleTh: enforceThaiBilateralSpacing('ถูกตัดขาดจากบอลในเกม: ก้าวออกมาสร้างจังหวะ!'),
      promptEn: `You have barely touched the ball against ${oppName}'s compact block. How do you change the rhythm?`,
      promptTh: enforceThaiBilateralSpacing(
        `แนวรับของ ${oppName} ปิดตายจนคุณแทบไม่ได้สัมผัสบอลหลายสิบนาที จะแก้เกมอย่างไรดี`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'drop_demand_ball',
          'Drop Deep & Demand the Ball',
          'ถอยต่ำลงมารับบอลและเปิดเกมเอง',
          'Come short between midfield lines to dictate possession.',
          'ขยับถอยมาระหว่างไลน์กองกลางเพื่อเรียกรับบอลและคุมจังหวะทีม',
          calcOptionOdds(
            64,
            (attrs.shortPassing + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
        opt(
          'drift_opposite_flank',
          'Drift Into Opposite Blind-Side Pocket',
          'ฉีกตัวหนีตัวประกบไปริมเส้นอีกฝั่ง',
          'Peel away to the weak wing where defenders forgot to track.',
          'วิ่งฉีกอ้อมไปรับบอลฝั่งที่ว่างเพื่อหนีโซนประกบติด',
          calcOptionOdds(
            58,
            (attrs.positioning + attrs.acceleration) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.8,
            session.weather,
            traits.has('speed_demon'),
          ),
          'medium',
        ),
        opt(
          'rally_teammates',
          'Bark Instructions & Push Teammates Up',
          'กระตุ้นและสั่งเพื่อนร่วมทีมดันไลน์เกมรุก',
          'Raise team tempo and chemistry by demanding sharper forward passes.',
          'ส่งเสียงกระตุ้นเพื่อนร่วมทีมให้กล้าจ่ายบอลขึ้นหน้ามากขึ้น',
          calcOptionOdds(
            62,
            (attrs.composure + attrs.workRate) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'stay_patient_shoulder',
          'Stay Patient on Last Defender Shoulder',
          'อดทนปักหลักรอจังหวะหลุดเช็กไลน์กับกองหลังตัวสุดท้าย',
          'Wait calmly for one killer mistake behind the backline.',
          'นิ่งรอจังหวะเดียวที่แนวรับคู่แข่งเผลอเพื่อฉีกหลุดเดี่ยว',
          calcOptionOdds(
            50,
            (attrs.composure + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            traits.has('poacher'),
          ),
          'high',
        ),
      ],
    };
  }

  if (scenario === 'trash_talk_duel') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Mind Games & Psychological Provocation!',
      titleTh: enforceThaiBilateralSpacing('สงครามประสาท: คู่แข่งยั่วยุและเล่นนอกเกม!'),
      promptEn: `${oppName}'s marker shoves your ribs off the ball and whispers trash-talk in your ear.`,
      promptTh: enforceThaiBilateralSpacing(
        `ตัวประกบของ ${oppName} แอบกระแทกนอกสายตาผู้ตัดสินพร้อมพูดจายั่วยุใส่คุณไม่หยุด`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'ice_cold_response',
          'Ice-Cold Smirk & Focus on Play',
          'นิ่งสยบความเคลื่อนไหวด้วยสมาธิเยือกเย็น',
          'Ignore the noise and glide past on the very next touch.',
          'ไม่หลงกลคำยั่ว ตอบโต้ด้วยการเล่นที่นิ่งและเหนือชั้นกว่า',
          calcOptionOdds(
            65,
            (attrs.composure + player.discipline) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'sell_contact_ref',
          'Use Leverage & Sell Foul to Referee',
          'ชิงเหลี่ยมดึงจังหวะให้ผู้ตัดสินเห็นการทำฟาวล์',
          'Protect space smartly so the referee punishes the rash challenger.',
          'บังเหลี่ยมให้คู่แข่งทำฟาวล์ชัดเจนเพื่อเรียกฟรีคิกหรือใบเหลือง',
          calcOptionOdds(
            58,
            (attrs.ballControl + attrs.agility) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.75,
            session.weather,
            traits.has('flair_wizard'),
          ),
          'medium',
        ),
        opt(
          'channel_pressing',
          'Channel Anger Into Relentless Pressing',
          'เปลี่ยนความเดือดดาลเป็นพลังไล่เพรสซิ่งสุดขีด',
          'Press like a whirlwind to win the ball back cleanly—burns extra stamina.',
          'เปลี่ยนไฟแค้นเป็นการไล่บีบแย่งบอลจนคู่แข่งลนลาน แต่เสียความฟิตเพิ่ม',
          calcOptionOdds(
            61,
            (attrs.workRate + attrs.strength) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('box_to_box'),
          ),
          'medium',
        ),
        opt(
          'fire_back_trash',
          'Clap Back With Fierce Trash-Talk',
          'สวนกลับด้วยคำพูดดุดันไม่ยอมคน',
          'Rattle the defender right back—big morale boost or yellow card risk.',
          'โต้เถียงข่มขวัญคู่แข่งกลับทันควัน อาจปลุกใจทีมหรือเสี่ยงโดนใบเหลือง',
          calcOptionOdds(
            48,
            (player.fame + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            false,
          ),
          'high',
        ),
      ],
    };
  }

  if (scenario === 'referee_controversy') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Flashpoint & Captaincy Temper Check!',
      titleTh: enforceThaiBilateralSpacing('จุดเดือดข้างสนาม: เพื่อนร่วมทีมกำลังฟิวส์ขาด!'),
      promptEn: `After a controversial call against ${oppName}, your teammate storms toward the referee!`,
      promptTh: enforceThaiBilateralSpacing(
        `หลังจังหวะตัดสินสุดกังขาในเกมพบ ${oppName} เพื่อนร่วมทีมของคุณกำลังพุ่งเข้าไปโวยใส่ผู้ตัดสิน`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'calm_teammate',
          'Pull Teammate Back & Restore Composure',
          'รีบดึงสติเพื่อนร่วมทีมก่อนโดนใบแดง',
          'De-escalate the flashpoint, earn huge coach trust and team focus.',
          'เข้าห้ามเพื่อนร่วมทีมให้สงบสติอารมณ์ รับความไว้ใจจากกุนซือเต็มเปี่ยม',
          calcOptionOdds(
            70,
            (attrs.composure + player.discipline) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'demand_urgency',
          'Turn Setback Into Immediate Tempo Surge',
          'ปลุกเร้าทีมให้เร่งจังหวะตอบโต้ทันที',
          'Rally the squad to take the restart quickly and catch them napping.',
          'กระตุ้นเพื่อนให้เล่นเร็วชิงจังหวะแก้แค้นด้วยผลงานในสนาม',
          calcOptionOdds(
            60,
            (attrs.vision + attrs.workRate) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('orchestrator'),
          ),
          'medium',
        ),
        opt(
          'ice_cold_response',
          'Keep Own Distance & Reset Shape',
          'ถอยคุมโซนของตัวเองและจัดระเบียบทีมรอเล่นต่อ',
          'Stay clear of referee tension and protect defensive balance.',
          'ไม่เข้าไปยุ่งกับการโต้เถียงแล้วถอยคุมตำแหน่งให้เรียบร้อย',
          calcOptionOdds(
            68,
            (attrs.positioning + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.5,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'argue_referee',
          'Confront Referee Over Injustice',
          'เข้ากดดันและโต้แย้งผู้ตัดสินด้วยตัวเอง',
          'Demand fairness loudly—fires up fans, high risk of booking.',
          'ประท้วงคำตัดสินอย่างดุดัน ได้ใจแฟนบอลแต่เสี่ยงโดนใบเหลืองสูง',
          calcOptionOdds(
            42,
            (player.fame + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure,
            session.weather,
            false,
          ),
          'high',
        ),
      ],
    };
  }

  if (scenario === 'tactical_exhaustion') {
    const scoreDiff = session.isHomeUser
      ? session.homeGoals - session.awayGoals
      : session.awayGoals - session.homeGoals;
    const isProtecting = scoreDiff >= 0;
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: isProtecting
        ? `Minute ${minute}: Legs Burning Protecting the Lead!`
        : `Minute ${minute}: Exhausted in Late Comeback Push!`,
      titleTh: enforceThaiBilateralSpacing(
        isProtecting
          ? `นาที ${minute}: ขาเริ่มล้าในช่วงรักษาสกอร์ท้ายเกม!`
          : `นาที ${minute}: ร่างกายล้าหนักระหว่างไล่ล่าประตูตีเสมอ!`,
      ),
      promptEn: `Fatigue bites hard against ${oppName} late on. What is your tactical priority?`,
      promptTh: enforceThaiBilateralSpacing(
        `ช่วงท้ายเกมพบ ${oppName} กล้ามเนื้อเริ่มตึงล้าอย่างหนัก คุณจะตัดสินใจรับมืออย่างไร`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'track_back_defend',
          'Grit Teeth & Track Back to Seal Wing',
          'กัดฟันถอยลงมาช่วยปิดพื้นที่เกมรับ',
          'Sacrifice attacking glory to lock down opposition fullbacks.',
          'ยอมทุ่มแรงถอยช่วยเกมรับ ปิดช่องเจาะริมเส้นของคู่แข่งอย่างมีวินัย',
          calcOptionOdds(
            66,
            (attrs.workRate + attrs.stamina) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            traits.has('box_to_box'),
          ),
          'low',
        ),
        opt(
          'gamble_counter',
          'Stay High & Gamble on One Counter',
          'ปักหลักแดนหน้าเสี่ยงรอจังหวะสวนกลับทีเดียว',
          'Save your last sprint for one decisive breakaway strike!',
          'ออมแรงสปรินต์เฮือกสุดท้ายไว้รอจังหวะสวนกลับปิดบัญชี',
          calcOptionOdds(
            48,
            (attrs.sprintSpeed + attrs.finishing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.85,
            session.weather,
            traits.has('speed_demon'),
          ),
          'high',
        ),
        opt(
          'signal_bench',
          'Signal Bench for Compact Tactical Pause',
          'ส่งสัญญาณปรับแท็กติกกับโค้ชเพื่อคุมจังหวะพักหายใจ',
          'Slow tempo smartly to recover stamina and preserve rating.',
          'ประสานงานกับกุนซือชะลอเทมโปเกมเพื่อฟื้นแรงช่วงท้าย',
          calcOptionOdds(
            70,
            (attrs.positioning + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.5,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'rally_teammates',
          'Vocalize Leadership & Keep Line Tight',
          'ตะโกนสั่งการประคองแนวรับและปลุกใจทีม',
          'Guide younger teammates through the final minutes.',
          'สั่งการเพื่อนร่วมทีมให้ยืนระยะอย่างเหนียวแน่นจนจบเกม',
          calcOptionOdds(
            63,
            (attrs.composure + attrs.workRate) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'gk_wall_command') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Command the Box & Mind-Games!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: สั่งการกำแพงและจิตวิทยาดวลลูกนิ่ง!`),
      promptEn: `${oppName} prepares a dangerous late free kick. Your defenders look nervous—take command!`,
      promptTh: enforceThaiBilateralSpacing(
        `${oppName} เตรียมสังหารลูกนิ่งช่วงสำคัญ กองหลังกำลังกังวล จงสั่งการและปั่นประสาทคู่แข่ง`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'organize_wall',
          'Bark Orders & Align 5-Player Wall',
          'ตะโกนจัดกำแพง 5 คนอย่างแม่นยำ',
          'Shut down the near-post window cleanly before the whistle.',
          'จัดตำแหน่งกำแพงปิดมุมใกล้สนิทพร้อมยกระดับความมั่นใจแนวรับ',
          calcOptionOdds(
            66,
            (attrs.positioning + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            traits.has('box_wall'),
          ),
          'low',
        ),
        opt(
          'bluff_penalty_taker',
          'Mind-Game Bluff Step Before the Kick',
          'ขยับก้าวหลอกเชิงจิตวิทยาก่อนคนยิงซัดบอล',
          'Bait the kicker into hitting your stronger side for a dramatic save.',
          'แกล้งเปิดมุมหลอกล่อให้คนยิงเลือกยิงเข้าทางที่ดักรอไว้แล้ว',
          calcOptionOdds(
            56,
            (attrs.reflexes + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.75,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
        opt(
          'gk_reflex_parry',
          'Trust Pure Reflexes & Hold Center',
          'เชื่อใจปฏิกิริยาและยืนคุมโซนกลางประตู',
          'Ignore mind-games and react explosively to the ball flight.',
          'นิ่งรออ่านทิศทางลูกฟุตบอลแล้วพุ่งปัดด้วยความไว',
          calcOptionOdds(
            61,
            (attrs.handling + attrs.reflexes) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('box_wall'),
          ),
          'low',
        ),
        opt(
          'calm_teammate',
          'Steady Shaken Center-Backs First',
          'ปลอบและตั้งสติคู่เซ็นเตอร์แบ็กให้ใจเย็น',
          'Prevent frantic penalty-box fouls from panicked teammates.',
          'เตือนกองหลังไม่ให้เข้าพรวดพลาดเสียจุดโทษช่วงเวลาสำคัญ',
          calcOptionOdds(
            68,
            (attrs.composure + attrs.distribution) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'defensive_tactical_foul') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: 'Breakaway Counter: Split-Second Sacrifice!',
      titleTh: enforceThaiBilateralSpacing('เกมสวนกลับหลุดเดี่ยว: เสี้ยววินาทีชี้ชะตา!'),
      promptEn: `${oppName}'s winger breaks past midfield into wide-open grass—only you can intervene!`,
      promptTh: enforceThaiBilateralSpacing(
        `ตัวรุกความเร็วสูงของ ${oppName} กำลังควบหลุดเดี่ยวกลางสนาม เหลือคุณคนเดียวที่ตามทัน`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'standing_tackle',
          'Clean Shoulder-to-Shoulder Recovery Tackle',
          'เบียดชิงเหลี่ยมและจิ้มบอลออกอย่างสะอาด',
          'Zero card risk if timed right; tough against high-pace forwards.',
          'ไม่เสี่ยงโดนใบหากจังหวะเป๊ะ แต่ต้องใช้ความแม่นยำสูง',
          calcOptionOdds(
            56,
            (attrs.tackling + attrs.sprintSpeed) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.85,
            session.weather,
            traits.has('interceptor'),
          ),
          'medium',
        ),
        opt(
          'last_ditch_tactical_foul',
          'Professional Tactical Pull-Back Foul',
          'ยอมตัดฟาวล์ยุทธวิธีหยุดเกมรุกทันที',
          'Stops a certain 1v1 chance—near-certain yellow card (danger if booked!).',
          'หยุดโอกาสหลุดเดี่ยว 100% แต่แทบการันตีใบเหลืองทันที',
          calcOptionOdds(
            84,
            (attrs.positioning + attrs.strength) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.4,
            session.weather,
            false,
          ),
          'high',
        ),
        opt(
          'offside_trap',
          'Step Up & Force Offside Trap',
          'ก้าวเช็กไลน์ล้ำหน้าพร้อมเพื่อนแนวรับ',
          'Coordinated high-IQ defensive step to nullify the through-run.',
          'ขยับขึ้นพร้อมแนวรับเพื่อจับล้ำหน้าตัดเกมรุกคู่แข่งแบบเหนือชั้น',
          calcOptionOdds(
            58,
            (attrs.positioning + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.75,
            session.weather,
            traits.has('interceptor'),
          ),
          'medium',
        ),
        opt(
          'track_back_defend',
          'Jockey & Delay Into Corner Flag',
          'ถอยประคองดึงจังหวะบีบออกด้านข้าง',
          'Force the attacker wide so teammates can recover behind you.',
          'ชะลอเกมรุกและไล่บีบมุมให้เพื่อนร่วมทีมวิ่งลงมาช่วยทัน',
          calcOptionOdds(
            64,
            (attrs.marking + attrs.stamina) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'gk_one_on_one' || scenario === 'gk_penalty_faceoff') {
    const isPen = scenario === 'gk_penalty_faceoff';
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: isPen ? 'Penalty Mind-Game Showdown!' : 'Last Line of Defense: GK 1v1!',
      titleTh: enforceThaiBilateralSpacing(
        isPen ? 'ดวลจุดโทษชี้ชะตา: จิตวิทยาหน้าปากประตู!' : 'ด่านสุดท้าย: ผู้รักษาประตูดวลเดี่ยว!',
      ),
      promptEn: isPen
        ? `${oppName}'s taker places the ball on the spot. Read their hips, bluff a corner, or gamble on a dive!`
        : `${oppName}'s striker bursts clear on goal. Narrow the angle, read their body shape, and react!`,
      promptTh: enforceThaiBilateralSpacing(
        isPen
          ? `เพชฌฆาตของ ${oppName} วางบอลที่จุดโทษแล้ว อ่านจังหวะสะโพก ขยับหลอกมุม หรือพุ่งปัดเด็ดขาด!`
          : `กองหน้าของ ${oppName} หลุดเดี่ยวง้างเท้าระยะเผาขน จับจังหวะให้ดีแล้วตัดสินใจทันที`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'gk_read_hips',
          'Read Shooter Hips & Plant Foot',
          'นิ่งอ่านสะโพกและเท้าหลักคนยิง',
          'Hold nerve until the final millisecond before springing toward the ball.',
          'คุมสติรอจนเสี้ยววินาทีสุดท้ายเพื่ออ่านทิศทางเท้าหลักก่อนพุ่งตัว',
          calcOptionOdds(
            59,
            (attrs.composure + attrs.reflexes) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('box_wall'),
          ),
          'low',
        ),
        opt(
          isPen ? 'bluff_penalty_taker' : 'gk_rush_out',
          isPen ? 'Bluff Step to Bait Predictable Corner' : 'Spread Body & Rush Off the Line',
          isPen ? 'ขยับหลอกหนึ่งก้าวบีบคนยิงเข้ามุมดัก' : 'พุ่งออกมาปิดมุมลดพื้นที่ยิง',
          isPen
            ? 'Feint left early then explode to your target corner.'
            : 'Aggressively narrow the shooting angle before he settles.',
          isPen
            ? 'แกล้งขยับล่อให้คนยิงเลือกมุมตามแผนที่วางไว้ล่วงหน้า'
            : 'กล้าออกมาบล็อกจังหวะยิงเพื่อลดมุมเปิดของกองหน้า',
          calcOptionOdds(
            55,
            (attrs.positioning + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.68,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
        opt(
          'gk_dive_left',
          'Full-Stretch Dive Left',
          'พุ่งปัดสุดตัวไปทางซ้าย',
          'Commit hard and fast toward the bottom-left corner.',
          'เทตัวพุ่งสุดแขนไปทางมุมซ้ายล่างอย่างรวดเร็ว',
          calcOptionOdds(
            52,
            (attrs.reflexes + attrs.agility) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
        opt(
          'gk_dive_right',
          'Full-Stretch Dive Right',
          'พุ่งปัดสุดตัวไปทางขวา',
          'Gamble on pure explosiveness diving toward the right corner.',
          'พุ่งสุดตัวด้วยความไวไปทางเสาขวาอย่างมั่นใจ',
          calcOptionOdds(
            52,
            (attrs.reflexes + attrs.handling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
      ],
    };
  }

  if (scenario === 'gk_sweeper_rush') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Sweeper-Keeper Dilemma!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: จังหวะสวีปเปอร์คีปเปอร์วัดใจ!`),
      promptEn: `${oppName} lofts a long ball over your high defensive line—race out of the box or hold your line?`,
      promptTh: enforceThaiBilateralSpacing(
        `${oppName} วางบอลยาวข้ามแนวรับที่ดันสูง คุณจะวิ่งออกนอกกรอบมาตัดบอลหรือคุมเส้นประตู?`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'gk_sweeper_clear',
          'Sprint Out & Head / Boot Clear',
          'สปรินต์ออกนอกกรอบโหม่งหรือหวดเคลียร์ทิ้ง',
          'Bold sweeper-keeper rush outside the area—electric save if timed right, lethal if beaten.',
          'วัดใจสปรินต์ออกมาตัดบอลนอกกรอบ 18 หลา สวยงามหากทันแต่เสี่ยงโล่งหากพลาด',
          calcOptionOdds(
            54,
            (attrs.sprintSpeed + attrs.reflexes + attrs.positioning) / 3,
            session.playerStamina,
            player.morale,
            pressure * 0.72,
            session.weather,
            traits.has('box_wall'),
          ),
          'high',
        ),
        opt(
          'gk_hold_line_angle',
          'Stay Anchored & Set Low Angle',
          'ปักหลักคุมเส้นและย่อตัวตั้งมุมป้องกัน',
          'Deny the chipped lob and prepare to smother the first shot.',
          'ไม่เสี่ยงหลุดตำแหน่ง รอดักจังหวะยิงและป้องกันลูกลักไก่ชิพข้ามหัว',
          calcOptionOdds(
            64,
            (attrs.positioning + attrs.handling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.58,
            session.weather,
            traits.has('box_wall'),
          ),
          'low',
        ),
        opt(
          'gk_command_cbs',
          'Bark Orders to Drop Center-Backs',
          'ตะโกนสั่งเซ็นเตอร์แบ็กถอยบีบมุมทันที',
          'Organize your backline to shepherd the forward away from central danger.',
          'สั่งการแนวรับให้วิ่งบีบเข้าประชิดตัวรุกเพื่อลดมุมยิงในกรอบ',
          calcOptionOdds(
            67,
            (attrs.composure + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'gk_rush_out',
          'Half-Advance & Force Early Decision',
          'ขยับก้าวครึ่งทางบีบให้กองหน้าลนลาน',
          'Step to the 12-yard mark to rush the striker into a hurried first-time swing.',
          'ก้าวออกมาระยะ 12 หลา กดดันให้คู่แข่งต้องรีบยิงทั้งที่ยังไม่นิ่ง',
          calcOptionOdds(
            58,
            (attrs.reflexes + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
      ],
    };
  }

  if (scenario === 'gk_distribution_launch') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Clean Claim — Launch or Compose?`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: รับบอลอยู่หมัด เปิดเกมโต้หรือตั้งหลัก?`),
      promptEn: `You clutch the ball cleanly as ${oppName}'s fullbacks scramble back. Choose your distribution!`,
      promptTh: enforceThaiBilateralSpacing(
        `คุณรับบอลเข้าซองอย่างแน่นหนา ขณะแบ็กของ ${oppName} ยังถอยไม่ทัน เลือกจังหวะเปิดเกมทันที`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'gk_counter_launch',
          'Rapid Counter-Attack Volley / Throw',
          'เตะสวนกลับเร็วหรือขว้างยาวให้ปีกทะยาน',
          'Spring an instant breakaway—high chance of an assist or key counter chance!',
          'เปิดบอลยาวแม่นยำให้แนวรุกสปรินต์หลุดเดี่ยว มีลุ้นทำแอสซิสต์จากหน้าประตู',
          calcOptionOdds(
            56,
            (attrs.distribution + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.6,
            session.weather,
            traits.has('orchestrator'),
          ),
          'medium',
        ),
        opt(
          'gk_short_build_pass',
          'Calm Short Pass Out of the Press',
          'จ่ายสั้นเรียดพื้นให้กองหลังขึ้นเกมต่อ',
          'Bypass the first wave calmly to start controlled possession.',
          'จ่ายบอลสั้นอย่างเยือกเย็นฝ่าเพรสซิ่งให้แนวรับต่อบอลขึ้นหน้า',
          calcOptionOdds(
            70,
            (attrs.shortPassing + attrs.distribution) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.45,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'switch_flank',
          'Lofted Diagonal Switch to Opposite Wing',
          'วางบอลโด่งข้ามฟากไปให้แบ็กอีกฝั่งที่ว่าง',
          'Hit the weak-side touchline where defenders cannot recover quickly.',
          'เปิดบอลข้ามแกนไปฝั่งตรงข้ามเพื่อฉีกโซนเพรสซิ่งของคู่แข่ง',
          calcOptionOdds(
            61,
            (attrs.distribution + attrs.crossing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
        opt(
          'gk_slow_tempo_hold',
          'Hold Ball & Slow Match Tempo',
          'กอดบอลประคองจังหวะชะลอเกมคู่แข่ง',
          'Absorb pressure, let teammates breathe, and kill opponent momentum.',
          'ดึงจังหวะเกมให้ช้าลงเพื่อคลายความกดดันและฟื้นฟูรูปขบวนทีม',
          calcOptionOdds(
            78,
            (attrs.composure + attrs.handling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.35,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'gk_corner_command') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Crowded Corner Box Command!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: บัญชาการกรอบเขตโทษรับมือลูกเตะมุม!`),
      promptEn: `${oppName} swings an in-swinging corner straight into your crowded six-yard box!`,
      promptTh: enforceThaiBilateralSpacing(
        `${oppName} เปิดลูกเตะมุมโค้งเข้าเขตอันตรายระยะ 6 หลาท่ามกลางผู้เล่นหนาแน่น`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'gk_punch_clear',
          'Commanding Two-Fist Punch Clear',
          'ทะยานชกบอลทิ้งให้พ้นเขตอันตราย',
          'Power through the crowd and punch the ball clear outside the box.',
          'กระโดดแหวกวงล้อมชกบอลเต็มแรงออกไปไกลจากหน้าประตู',
          calcOptionOdds(
            62,
            (attrs.handling + attrs.strength) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            traits.has('box_wall'),
          ),
          'low',
        ),
        opt(
          'gk_claim_catch',
          'High Aerial Catch Through Traffic',
          'เทคตัวคว้าบอลกลางอากาศอย่างมั่นใจ',
          'Snatch the cross cleanly to kill the threat and keep possession.',
          'กระโดดรับบอลติดมือกลางกลุ่มผู้เล่นเพื่อปิดเกมรุกทันที',
          calcOptionOdds(
            54,
            (attrs.handling + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.72,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
        opt(
          'gk_box_assign',
          'Call Near-Post & Back-Post Marking',
          'สั่งการตัวประกบเสาแรกและเสาไกลให้รัดกุม',
          'Hold the line while directing markers to neutralize the target header.',
          'คุมเส้นประตูพร้อมตะโกนสั่งกองหลังประกบติดตัวโหม่งอันตราย',
          calcOptionOdds(
            66,
            (attrs.composure + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'gk_reflex_parry',
          'Guard Goal Line for Point-Blank Header',
          'ปักหลักเฝ้าเส้นรอปฏิกิริยาปัดลูกโหม่งจ่อ',
          'Trust your cat-like reflexes against a close-range deflection.',
          'ยืนเฝ้าเส้นประตูเตรียมปัดลูกโหม่งระยะเผาขนด้วยปฏิกิริยาไว',
          calcOptionOdds(
            58,
            (attrs.reflexes + attrs.agility) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.68,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
      ],
    };
  }

  if (scenario === 'def_recovery_channel') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Cover the Gap Behind the Line!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: สปรินต์ซ้อนแนวรับปิดช่องว่างหลังไลน์!`),
      promptEn: `${oppName} slips a pass behind your fullback into open space. Act before the winger cuts inside!`,
      promptTh: enforceThaiBilateralSpacing(
        `${oppName} แทงบอลทะลุช่องหลังแนวรับเข้าพื้นที่ว่างริมกรอบ ตัดสินใจสกัดกั้นเดี๋ยวนี้`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'def_sprint_cover',
          'Full-Throttle Diagonal Recovery Sprint',
          'สปรินต์เต็มฝีเท้าวิ่งซ้อนเข้าปิดช่อง',
          'Race across the box to cut the angle and sweep the ball away cleanly.',
          'เร่งสปีดวิ่งตัดมุมเข้าซ้อนแนวรับก่อนตัวรุกจะง้างเท้ายิง',
          calcOptionOdds(
            60,
            (attrs.sprintSpeed + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.72,
            session.weather,
            traits.has('interceptor'),
          ),
          'medium',
        ),
        opt(
          'def_hold_offside_line',
          'Hold Defensive Line & Trigger Trap',
          'คุมไลน์แนวรับให้แน่นและดักล้ำหน้า',
          'Maintain compact team shape and step together to catch the runner offside.',
          'ประสานงานกับเพื่อนแนวรับยืนคุมไลน์สกัดจังหวะหลุดกับดัก',
          calcOptionOdds(
            63,
            (attrs.positioning + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            traits.has('interceptor'),
          ),
          'low',
        ),
        opt(
          'def_step_press_early',
          'Step Up Aggressively to Cut Supply',
          'ขยับขึ้นสูงเข้าบีบก่อนบอลถึงเท้า',
          'Jump the passing lane early—decisive turnover if clean, risky if spun.',
          'พุ่งขยับดักหน้าตัวรุกเพื่อตัดบอลตั้งแต่จังหวะแรก',
          calcOptionOdds(
            54,
            (attrs.acceleration + attrs.tackling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.8,
            session.weather,
            traits.has('interceptor'),
          ),
          'high',
        ),
        opt(
          'def_jockey_wide',
          'Jockey & Shepherd Out Toward Touchline',
          'ถอยประคองดักเหลี่ยมบีบออกเส้นข้าง',
          'Stay patient on your toes and deny any path toward the penalty spot.',
          'ย่อตัวคุมจังหวะบีบมุมไม่ให้คู่แข่งล็อกตัดเข้าในได้',
          calcOptionOdds(
            68,
            (attrs.marking + attrs.agility) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.58,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'def_tactical_duel') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: 1v1 Defensive Showdown!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: ดวล 1 ต่อ 1 วัดเหลี่ยมเกมรับ!`),
      promptEn: `${oppName}'s danger man isolates you 22 yards from goal. Clean win or calculated risk?`,
      promptTh: enforceThaiBilateralSpacing(
        `ตัวจี๊ดของ ${oppName} เลี้ยงจี้เข้าหาคุณหน้ากรอบ 22 หลา จะเข้าสกัดเด็ดขาดหรือดึงจังหวะ?`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'standing_tackle',
          'Crisp Timed Standing Tackle',
          'ก้าวขาจิ้มบอลยืนตำแหน่งอย่างแม่นยำ',
          'Read the dribble touch and win possession cleanly without going to ground.',
          'รอจังหวะคู่แข่งแตะบอลห่างตัวแล้วจิ้มแย่งกลับมาอย่างขาวสะอาด',
          calcOptionOdds(
            62,
            (attrs.tackling + attrs.marking) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('interceptor'),
          ),
          'low',
        ),
        opt(
          'sliding_intercept',
          'Whip-Quick Sliding Intercept',
          'พุ่งสไลด์ดักตัดทางบอลสุดตัว',
          'High-intensity slide to kill the danger—card risk if slightly mistimed.',
          'ทิ้งตัวสไลด์กวาดบอลอย่างเด็ดขาด แต่หากช้าไปเสี่ยงโดนใบเหลือง',
          calcOptionOdds(
            55,
            (attrs.tackling + attrs.agility) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.85,
            session.weather,
            traits.has('interceptor'),
          ),
          'high',
        ),
        opt(
          'def_jockey_wide',
          'Contain & Force Back-Pass Outside',
          'คุมโซนปิดทางยิงและบีบให้คืนหลัง',
          'Disciplined footwork that kills their angle while keeping zero card risk.',
          'ถอยดึงเหลี่ยมปิดเท้าถนัด บังคับให้คู่แข่งต้องจ่ายคืนหลังแทน',
          calcOptionOdds(
            69,
            (attrs.composure + attrs.marking) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.55,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'last_ditch_tactical_foul',
          'Calculated Tactical Stop (Card Risk)',
          'ยอมตัดฟาวล์ยุทธวิธีเบรกเกมอันตราย',
          'Stop the attacker cold before he reaches the box—likely yellow card.',
          'ตัดเกมทันทีก่อนคู่แข่งหลุดเข้ากรอบเขตโทษ แต่เสี่ยงโดนใบเหลืองสูง',
          calcOptionOdds(
            82,
            (attrs.strength + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.42,
            session.weather,
            false,
          ),
          'high',
        ),
      ],
    };
  }

  if (scenario === 'def_build_up_press') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Build-Up Under Fierce Press!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: ออกบอลจากแดนหลังฝ่าวงล้อมเพรสซิ่ง!`),
      promptEn: `Two forwards from ${oppName} hunt you deep in your own third. How do you escape the trap?`,
      promptTh: enforceThaiBilateralSpacing(
        `สองกองหน้าของ ${oppName} พุ่งเข้ามาบีบเพรสซิ่งใส่คุณในแดนตัวเอง คุณจะพาทีมรอดอย่างไร`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'def_progressive_pass',
          'Line-Breaking Vertical Pass',
          'จ่ายบอลคมพุ่งทะลุไลน์เพรสซิ่งขึ้นกลางสนาม',
          'Split the pressing forwards to launch an instant team counter!',
          'แทงบอลเรียดทะลุสองแนวหน้าของคู่แข่งให้กองกลางพลิกเกมรุกทันที',
          calcOptionOdds(
            58,
            (attrs.shortPassing + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.68,
            session.weather,
            traits.has('orchestrator'),
          ),
          'medium',
        ),
        opt(
          'switch_flank',
          'Long Diagonal Switch to Opposite Fullback',
          'วางบอลยาวข้ามฟากไปให้ริมเส้นอีกฝั่ง',
          'Lift the ball cleanly across pitch out of the congested pressing side.',
          'เปิดบอลข้ามแกนหนีโซนรุมเพรสซิ่งไปให้เพื่อนฝั่งที่ว่างโล่ง',
          calcOptionOdds(
            62,
            (attrs.crossing + attrs.shortPassing) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.62,
            session.weather,
            traits.has('orchestrator'),
          ),
          'low',
        ),
        opt(
          'def_carry_forward',
          'Step Past Press & Carry Ball Forward',
          'ล็อกหลบตัวเพรสซิ่งแล้วพาบอลลุยขึ้นหน้าเอง',
          'Show fearless ball-playing poise to stride into open midfield grass.',
          'ใช้ความนิ่งคลึงบอลหนีตัวบีบแล้วเลี้ยงลุยพาบอลขึ้นแดนกลางเอง',
          calcOptionOdds(
            54,
            (attrs.ballControl + attrs.dribbling) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.78,
            session.weather,
            traits.has('flair_wizard'),
          ),
          'high',
        ),
        opt(
          'def_clear_long',
          'No-Nonsense Safety Clearance Upfield',
          'หวดเคลียร์ยาวทิ้งขึ้นหน้าเพื่อความปลอดภัย',
          'Zero-risk hoof down the touchline to reset the defensive shape.',
          'ไม่เสี่ยงเสียบอลหน้าประตู หวดยาวเคลียร์ขึ้นแดนบนให้ทีมตั้งขบวนใหม่',
          calcOptionOdds(
            77,
            (attrs.strength + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.35,
            session.weather,
            false,
          ),
          'low',
        ),
      ],
    };
  }

  if (scenario === 'def_set_piece_marking') {
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: `Minute ${minute}: Set-Piece Box Battle & Marking!`,
      titleTh: enforceThaiBilateralSpacing(`นาที ${minute}: ดวลประกบตัวและป้องกันลูกนิ่งหน้าประตู!`),
      promptEn: `${oppName} loads the box with tall aerial threats for a dangerous set-piece delivery!`,
      promptTh: enforceThaiBilateralSpacing(
        `${oppName} ดันตัวโหม่งร่างยักษ์เข้ามาอัดเต็มกรอบเขตโทษเตรียมโฉบโหม่งลูกนิ่ง`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'def_man_mark_tight',
          'Lock Onto Danger Man Tightly',
          'ประกบติดตัวอันตรายแบบหายใจรดต้นคอ',
          'Use upper-body strength and focus so the striker gets zero clean jump.',
          'ใช้เหลี่ยมและความแข็งแกร่งชิงจังหวะเบียดไม่ให้ตัวเป้าขึ้นโหม่งถนัด',
          calcOptionOdds(
            64,
            (attrs.marking + attrs.strength) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.68,
            session.weather,
            traits.has('interceptor'),
          ),
          'low',
        ),
        opt(
          'def_zonal_clear',
          'Attack Zonal Landing Spot & Clear',
          'คุมโซนจุดตกแล้วพุ่งโหม่งเคลียร์ให้ขาด',
          'Track ball flight first and smash a towering header out of the box.',
          'อ่านวิถีบอลกลางอากาศแล้วเทคตัวโหม่งสกัดออกไปพ้นโซนอันตราย',
          calcOptionOdds(
            62,
            (attrs.heading + attrs.positioning) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            false,
          ),
          'low',
        ),
        opt(
          'aerial_clear',
          'Last-Ditch Goal-Line / Aerial Clearance',
          'พุ่งสกัดเคลียร์บอลจ่อหน้าปากประตู',
          'Throw everything on the line to stop a certain tap-in or header.',
          'ทุ่มสุดตัวเคลียร์บอลออกจากหน้าเส้นประตูอย่างเด็ดขาด',
          calcOptionOdds(
            58,
            (attrs.heading + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.78,
            session.weather,
            false,
          ),
          'medium',
        ),
        opt(
          'offside_trap',
          'Snap Step-Up Offside Trap Together',
          'ก้าวเช็กไลน์ล้ำหน้าพร้อมแนวรับทั้งแผง',
          'Coordinated high-risk step before the kick catches attackers offside.',
          'ส่งสัญญาณก้าวขึ้นพร้อมกันก่อนเปิดบอลเพื่อจับล้ำหน้ายกแผง',
          calcOptionOdds(
            53,
            (attrs.positioning + attrs.vision) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.82,
            session.weather,
            traits.has('interceptor'),
          ),
          'high',
        ),
      ],
    };
  }

  // Defensive scenarios: last_man_defense / aerial_corner
  return {
    id: `hl_${minute}`,
    minute,
    scenario,
    titleEn: scenario === 'aerial_corner' ? 'Towering Corner Duel!' : 'Last-Man Defensive Crisis!',
    titleTh: enforceThaiBilateralSpacing(
      scenario === 'aerial_corner' ? 'ดวลลูกกลางอากาศหน้าปากประตู!' : 'แนวรับวิกฤต: ป้องกันจังหวะหลุดเดี่ยว!',
    ),
    promptEn: `${oppName} threatens to break through on goal—one mistake could concede!`,
    promptTh: enforceThaiBilateralSpacing(
      `${oppName} กำลังจะหลุดเข้าไปยิงประตู ความผิดพลาดเพียงนิดเดียวอาจหมายถึงการเสียประตู`,
    ),
    defenderPressure: pressure,
    tacticalCue,
    options: [
      opt(
        'standing_tackle',
        'Timed Standing Tackle',
        'ดักสกัดยืนตำแหน่งอย่างแม่นยำ',
        'Stay on your feet and poke the ball cleanly.',
        'รอจังหวะก้าวขาจิ้มบอลออกอย่างสะอาดหมดจด',
        calcOptionOdds(
          62,
          (attrs.tackling + attrs.marking) / 2,
          session.playerStamina,
          player.morale,
          pressure * 0.75,
          session.weather,
          traits.has('interceptor'),
        ),
        'low',
      ),
      opt(
        'sliding_intercept',
        'All-or-Nothing Sliding Block',
        'พุ่งสไลด์ตัดบอลเสี่ยงเป็นเสี่ยงตาย',
        'Lunging slide to stop a certain shot—risks a card if mistimed.',
        'ทุ่มสุดตัวสไลด์ขวางทางบอล แต่หากช้าไปเสี่ยงโดนใบเหลืองหรือฟาวล์',
        calcOptionOdds(
          54,
          (attrs.tackling + attrs.agility) / 2,
          session.playerStamina,
          player.morale,
          pressure,
          session.weather,
          traits.has('interceptor'),
        ),
        'high',
      ),
      opt(
        'aerial_clear',
        'Commanding Aerial Clearance',
        'เทคตัวโหม่งเคลียร์ทิ้งขาด',
        'Dominate the air to clear danger away from the box.',
        'ชิงจังหวะกระโดดโหม่งเคลียร์บอลพ้นเขตอันตราย',
        calcOptionOdds(
          60,
          (attrs.heading + attrs.strength) / 2,
          session.playerStamina,
          player.morale,
          pressure * 0.8,
          session.weather,
          false,
        ),
        'low',
      ),
      opt(
        'tactical_foul',
        'Cynical Tactical Foul',
        'ตัดฟาวล์เบรกเกมอันตราย',
        'Stop the counter immediately—virtually guarantees a yellow card.',
        'ยอมเสียฟาวล์หยุดเกมสวนกลับทันที แต่เสี่ยงโดนใบเหลืองสูงมาก',
        calcOptionOdds(
          80,
          (attrs.positioning + attrs.strength) / 2,
          session.playerStamina,
          player.morale,
          pressure * 0.4,
          session.weather,
          false,
        ),
        'high',
      ),
    ],
  };
}

export function stepMatchMinute(session: MatchSession, player: PlayerState): MatchSession {
  if (session.phase !== 'playing') return session;

  const nextMinute = session.minute + 1;
  const rng = createRng(`MIN::${session.fixture.id}::${nextMinute}::${session.mentality}`);
  const next: MatchSession = {
    ...session,
    minute: nextMinute,
    pendingHeroicCutIn: null,
    entities: session.entities.map((e) => ({ ...e })),
    commentary: [...session.commentary],
    highlightsRemaining: session.highlightsRemaining.filter((m) => m >= nextMinute && m <= 89),
    lastAnimation:
      session.lastAnimation && session.lastAnimation.timer > 1
        ? { ...session.lastAnimation, timer: session.lastAnimation.timer - 1 }
        : null,
    touchlineBanner:
      session.touchlineBanner && nextMinute - session.touchlineBanner.minute < 5
        ? session.touchlineBanner
        : null,
  };

  const prevSeq = session.ballPhysics?.seq ?? 0;
  const isGoalCelebrationActive =
    session.lastAnimation?.type === 'goal' && session.lastAnimation.timer > 1;
  const wasGoalFinishing =
    session.lastAnimation?.type === 'goal' && session.lastAnimation.timer <= 1;

  const offBallDir: 1 | -1 = next.isHomeUser ? 1 : -1;
  const offBallImpact = getOffBallCommandImpact(next.offBallCommand ?? 'make_run', offBallDir);

  // Update stamina & distance
  const traits = new Set(player.equippedTraits);
  const tMods = computeTalentModifiers(player.birth?.talents);
  const drainMult =
    (session.mentality === 'attacking' ? 1.25 : session.mentality === 'defensive' ? 0.8 : 1.0) *
    offBallImpact.staminaMult *
    (traits.has('box_to_box') ? 0.8 : 1.0) *
    tMods.staminaDrainMult;
  const staminaDrain = (player.primaryRole === 'GK' ? 0.16 : 0.48) * drainMult;
  const curStamina = Number.isFinite(next.playerStamina) ? next.playerStamina : 60;
  const curDist = Number.isFinite(next.distanceKm) ? next.distanceKm : 0;
  next.playerStamina = Math.max(8, Math.min(100, Number((curStamina - staminaDrain).toFixed(1))));
  next.distanceKm = Math.max(
    0,
    Number((curDist + (player.primaryRole === 'GK' ? 0.045 : 0.115 * offBallImpact.staminaMult)).toFixed(2)),
  );

  // AI Tactical Adaptation & Dynamic Strength Calculation
  const oppTeam: 'home' | 'away' = next.isHomeUser ? 'away' : 'home';
  const oppClubObj = oppTeam === 'home' ? next.homeClub : next.awayClub;
  const aiState = next.aiTacticalState
    ? { ...next.aiTacticalState }
    : {
        mentality: 'balanced' as const,
        formationLabel: '4-2-3-1',
        doubleMarkingUser: false,
        subsUsed: 0,
        lastAdaptationMinute: 0,
      };
  const aiGoalDiff = oppTeam === 'home' ? next.homeGoals - next.awayGoals : next.awayGoals - next.homeGoals;

  if (nextMinute >= 60 && aiGoalDiff < 0 && aiState.mentality !== 'attacking') {
    aiState.mentality = 'attacking';
    aiState.formationLabel = '3-4-3';
    aiState.lastAdaptationMinute = nextMinute;
    aiState.adaptationReasonEn = 'Chasing the game';
    aiState.adaptationReasonTh = 'เร่งเกมบุกทวงประตูคืน';
    next.commentary.unshift({
      id: `c_ai_atk_${nextMinute}`,
      minute: nextMinute,
      type: 'info',
      textEn: `TACTICAL SHIFT: ${oppClubObj.name} switch to an aggressive 3-4-3 setup!`,
      textTh: enforceThaiBilateralSpacing(
        `แท็กติกคู่แข่งเปลี่ยนแผน! ${oppClubObj.nameTh ?? oppClubObj.name} ปรับหมากเป็น 3-4-3 เปิดเกมรุกเต็มพิกัด`,
      ),
    });
  } else if (nextMinute >= 74 && aiGoalDiff > 0 && aiState.mentality !== 'defensive') {
    aiState.mentality = 'defensive';
    aiState.formationLabel = '5-4-1';
    aiState.lastAdaptationMinute = nextMinute;
    aiState.adaptationReasonEn = 'Protecting the lead';
    aiState.adaptationReasonTh = 'แพ็กเกมรับรักษาสกอร์';
    next.commentary.unshift({
      id: `c_ai_def_${nextMinute}`,
      minute: nextMinute,
      type: 'info',
      textEn: `TACTICAL SHIFT: ${oppClubObj.name} drop into a disciplined 5-4-1 low block!`,
      textTh: enforceThaiBilateralSpacing(
        `แท็กติกคู่แข่งเปลี่ยนแผน! ${oppClubObj.nameTh ?? oppClubObj.name} ถอยมาแพ็กแนวรับ 5-4-1 อย่างเหนียวแน่น`,
      ),
    });
  }

  if (
    !aiState.doubleMarkingUser &&
    player.primaryRole !== 'GK' &&
    (next.playerGoals >= 2 || next.playerRating >= 8.2)
  ) {
    aiState.doubleMarkingUser = true;
    aiState.lastAdaptationMinute = nextMinute;
    next.commentary.unshift({
      id: `c_ai_2x_${nextMinute}`,
      minute: nextMinute,
      type: 'info',
      textEn: `DOUBLE-MARKING! ${oppClubObj.name} assign two defenders to shadow ${player.name}!`,
      textTh: enforceThaiBilateralSpacing(
        `โดนประกบซ้อน 2 ชั้น! ${oppClubObj.nameTh ?? oppClubObj.name} สั่งตัวรับ 2 คนตามติด ${player.name} ไม่ให้เล่นง่าย`,
      ),
    });
  }

  if ((nextMinute === 64 || nextMinute === 75 || nextMinute === 83) && aiState.subsUsed < 3) {
    aiState.subsUsed += 1;
    aiState.lastAdaptationMinute = nextMinute;
    next.commentary.unshift({
      id: `c_ai_sub_${nextMinute}`,
      minute: nextMinute,
      type: 'info',
      textEn: `AI SUBSTITUTION: ${oppClubObj.name} bring on fresh legs (#${aiState.subsUsed}) to lift tempo.`,
      textTh: enforceThaiBilateralSpacing(
        `เปลี่ยนตัวสำรองคู่แข่ง: ${oppClubObj.nameTh ?? oppClubObj.name} ส่งแข้งสดคนที่ ${aiState.subsUsed} ลงมาเติมความเร็ว`,
      ),
    });
  }
  next.aiTacticalState = aiState;

  // Move ball & players dynamically on the 2D pitch
  const diffAiBoost = !next.isManagerMatch
    ? getDifficultyProfile(next.difficultyMode ?? player.difficultyMode).aiOpponentRatingBoost
    : 0;
  const aiAttMod = (aiState.mentality === 'attacking' ? 3 : aiState.mentality === 'defensive' ? -2 : 0) + diffAiBoost;
  const aiSubEnergyBoost = aiState.subsUsed * 0.8;
  const mgrTacAttackMod = next.isManagerMatch
    ? (next.mentality === 'attacking' ? 3.5 : next.mentality === 'defensive' ? -2.5 : 0) +
      (next.activeTouchlineShout === 'push_forward' ? 3 : next.activeTouchlineShout === 'exploit_flanks' ? 2.5 : next.activeTouchlineShout === 'park_the_bus' ? -3 : 1.2) +
      ((next.managerSubsUsed ?? 0) * 1.1) +
      ((next.matchMoraleShift ?? 0) * 0.25)
    : 0;
  const homeAttackStr =
    (next.homeClub.attackRating + next.homeClub.midfieldRating) / 2 +
    (next.isHomeUser && next.mentality === 'attacking' ? 4 : 0) +
    (next.isHomeUser
      ? next.isManagerMatch
        ? mgrTacAttackMod
        : offBallImpact.attackBonus
      : aiAttMod + aiSubEnergyBoost);
  const awayAttackStr =
    (next.awayClub.attackRating + next.awayClub.midfieldRating) / 2 +
    (!next.isHomeUser && next.mentality === 'attacking' ? 4 : 0) +
    (!next.isHomeUser
      ? next.isManagerMatch
        ? mgrTacAttackMod
        : offBallImpact.attackBonus
      : aiAttMod + aiSubEnergyBoost);

  const homeShare = Math.round(
    Math.min(68, Math.max(32, 50 + (homeAttackStr - awayAttackStr) * 0.7 + rng.int(-4, 4))),
  );
  const basePoss = Number.isFinite(next.possessionHome) ? next.possessionHome : 50;
  next.possessionHome = Math.min(85, Math.max(15, Math.round((basePoss * 3 + homeShare) / 4)));
  const zonePush = (next.ballX - 50) * 0.35;
  const tacDelta =
    next.isHomeUser
      ? (next.mentality === 'attacking' ? 4 : next.mentality === 'defensive' ? -3 : 0) +
        (next.activeTouchlineShout === 'push_forward' ? 4 : next.activeTouchlineShout === 'park_the_bus' ? -4 : 0)
      : (next.mentality === 'attacking' ? -4 : next.mentality === 'defensive' ? 3 : 0) +
        (next.activeTouchlineShout === 'push_forward' ? -4 : next.activeTouchlineShout === 'park_the_bus' ? 4 : 0);
  const targetMom = Math.min(88, Math.max(12, 50 + (homeShare - 50) * 0.75 + zonePush + tacDelta));
  const curMom = Number.isFinite(next.momentumHome) ? (next.momentumHome ?? 50) : 50;
  next.momentumHome = Math.round(Math.min(90, Math.max(10, curMom * 0.72 + targetMom * 0.28)));

  const managedSlots =
    next.isManagerMatch && next.managerFormation
      ? getFormationPitchSlots(next.managerFormation, next.isHomeUser ? 'home' : 'away')
      : null;

  if (isGoalCelebrationActive) {
    // Keep ball settled inside goal net during celebration while teammates celebrate near corner flag
    const flagX = session.ballX > 50 ? 88 : 12;
    const flagY = session.ballY >= 50 ? 84 : 16;
    const scoringTeam = session.ballX > 50 ? 'home' : 'away';
    for (const ent of next.entities) {
      if (ent.team === scoringTeam && ent.role !== 'GK') {
        ent.actionState = 'celebrate';
        ent.targetX = flagX + rng.float(-6, 6);
        ent.targetY = flagY + rng.float(-6, 6);
        ent.x = ent.x + (ent.targetX - ent.x) * 0.35;
        ent.y = ent.y + (ent.targetY - ent.y) * 0.35;
      } else {
        const isManagedEnt = next.isManagerMatch && ent.team === (next.isHomeUser ? 'home' : 'away');
        const basePool = isManagedEnt && managedSlots ? managedSlots : ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
        const base = basePool[ent.shirtNumber - 1] ?? basePool[0]!;
        ent.actionState = 'idle';
        ent.targetX = base.x;
        ent.targetY = base.y;
        ent.x = ent.x + (base.x - ent.x) * 0.35;
        ent.y = ent.y + (base.y - ent.y) * 0.35;
      }
    }
    next.refereeSignal = 'goal';
    next.setPieceType = 'none';
    next.goalCelebrationTicks = Math.max(0, (session.goalCelebrationTicks ?? 1) - 1);
  } else if (wasGoalFinishing) {
    // Clean center-spot kickoff reset with visible kickoff pass to supporting midfielder
    const kickoffTeam: 'home' | 'away' = session.ballX > 50 ? 'away' : 'home';
    const kickDir = kickoffTeam === 'home' ? 1 : -1;
    const passTargetX = 50 - kickDir * 6;
    const passTargetY = 46;
    const kickerId = kickoffTeam === 'home' ? 'h_10' : 'a_10';
    const receiverId = kickoffTeam === 'home' ? 'h_6' : 'a_6';
    next.possessionTeam = kickoffTeam;
    next.ballX = passTargetX;
    next.ballY = passTargetY;
    next.ballTargetX = passTargetX;
    next.ballTargetY = passTargetY;
    next.carrierId = receiverId;
    next.refereeSignal = 'kickoff';
    next.setPieceType = 'kickoff';
    next.goalCelebrationTicks = 0;
    next.ballPhysics = buildBallPhysics({
      prevSeq,
      fromX: 50,
      fromY: 50,
      targetX: passTargetX,
      targetY: passTargetY,
      kind: 'kickoff',
    });
    for (const ent of next.entities) {
      const isManagedEnt = next.isManagerMatch && ent.team === (next.isHomeUser ? 'home' : 'away');
      const basePool = isManagedEnt && managedSlots ? managedSlots : ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
      const base = basePool[ent.shirtNumber - 1] ?? basePool[0]!;
      const kickSpotX = ent.id === kickerId ? 50 : ent.id === receiverId ? passTargetX : base.x;
      const kickSpotY = ent.id === kickerId ? 50 : ent.id === receiverId ? passTargetY : base.y;
      ent.targetX = kickSpotX;
      ent.targetY = kickSpotY;
      ent.x = kickSpotX;
      ent.y = kickSpotY;
      ent.facing = ent.team === 'home' ? 1 : -1;
      ent.headingX = ent.team === 'home' ? 1 : -1;
      ent.headingY = 0;
      ent.actionState = ent.id === kickerId ? 'pass' : ent.id === receiverId ? 'control' : 'idle';
    }
  } else {
    next.refereeSignal = 'none';
    next.setPieceType = 'none';
    const prevBallX = session.ballX;
    const prevBallY = session.ballY;
    const prevCarrier = next.entities.find((e) => e.id === session.carrierId);
    let possTeam: 'home' | 'away' = rng.chance(homeShare / 100) ? 'home' : 'away';
    const attackDir = possTeam === 'home' ? 1 : -1;
    const isHighlightMinute = !next.isManagerMatch && !next.redCarded && next.highlightsRemaining.includes(nextMinute);
    const userEnt = next.isManagerMatch ? undefined : next.entities.find((e) => e.isUser);

    let passKind: BallEventKind = 'pass';
    let passFromX = prevBallX;
    let passFromY = prevBallY;
    let carrierId = '';
    let isSetPieceTick = false;

    // Organic Set Pieces (Throw-ins, Corners, Goal Kicks) without ball teleporting
    if (!isHighlightMinute && (prevBallY <= 13 || prevBallY >= 87) && rng.chance(0.28)) {
      isSetPieceTick = true;
      next.setPieceType = 'throw_in';
      passKind = 'throw_in';
      passFromX = Math.min(89, Math.max(11, prevBallX));
      passFromY = prevBallY <= 13 ? 9.5 : 90.5;
      const inY = passFromY < 50 ? passFromY + rng.float(10, 15) : passFromY - rng.float(10, 15);
      const inX = Math.min(90, Math.max(10, passFromX + attackDir * rng.float(2, 10)));
      next.ballX = Number(inX.toFixed(2));
      next.ballY = Number(inY.toFixed(2));
      const taker =
        next.entities.find((e) => e.team === possTeam && (e.role === 'LB' || e.role === 'RB')) ??
        next.entities.find((e) => e.team === possTeam && e.role !== 'GK');
      if (taker) {
        taker.x = passFromX;
        taker.y = passFromY;
        taker.actionState = 'pass';
      }
      let bestD = Infinity;
      for (const ent of next.entities) {
        if (ent.team !== possTeam || ent.role === 'GK' || ent.id === taker?.id) continue;
        const d = Math.hypot(ent.x - next.ballX, ent.y - next.ballY);
        if (d < bestD) {
          bestD = d;
          carrierId = ent.id;
        }
      }
    } else if (!isHighlightMinute && (prevBallX >= 84 || prevBallX <= 16) && rng.chance(0.18)) {
      const attackingEnd = (prevBallX >= 84 && possTeam === 'home') || (prevBallX <= 16 && possTeam === 'away');
      if (attackingEnd) {
        isSetPieceTick = true;
        next.setPieceType = 'corner';
        passKind = 'corner';
        passFromX = prevBallX >= 84 ? 91.5 : 8.5;
        passFromY = prevBallY < 50 ? 11.5 : 88.5;
        const targetX = prevBallX >= 84 ? 82 : 18;
        const targetY = 42 + rng.float(0, 16);
        // Clamp displacement from prevBallX/Y so physics remain smoothly bounded
        const dx = targetX - prevBallX;
        const dy = targetY - prevBallY;
        const d = Math.hypot(dx, dy);
        if (d > 24) {
          next.ballX = Number((prevBallX + (dx / d) * 24).toFixed(2));
          next.ballY = Number((prevBallY + (dy / d) * 24).toFixed(2));
        } else {
          next.ballX = Number(targetX.toFixed(2));
          next.ballY = Number(targetY.toFixed(2));
        }
        const cornerTaker =
          next.entities.find((e) => e.team === possTeam && (e.role === 'LW' || e.role === 'RW' || e.role === 'CAM')) ??
          next.entities.find((e) => e.team === possTeam && e.role !== 'GK');
        if (cornerTaker) {
          cornerTaker.x = passFromX;
          cornerTaker.y = passFromY;
          cornerTaker.actionState = 'kick';
        }
        const targetSt = next.entities.find((e) => e.team === possTeam && e.role === 'ST');
        carrierId = targetSt?.id ?? (possTeam === 'home' ? 'h_10' : 'a_10');
      } else {
        isSetPieceTick = true;
        next.setPieceType = 'goal_kick';
        passKind = 'goal_kick';
        passFromX = prevBallX <= 16 ? 8 : 92;
        passFromY = 50;
        const gk = next.entities.find((e) => e.team === possTeam && e.role === 'GK');
        if (gk) {
          gk.x = passFromX;
          gk.y = passFromY;
          gk.actionState = 'kick';
        }
        const gkOutX = prevBallX <= 16 ? 25 : 75;
        const gkOutY = rng.chance(0.5) ? 38 : 62;
        const dx = gkOutX - prevBallX;
        const dy = gkOutY - prevBallY;
        const d = Math.hypot(dx, dy);
        if (d > 24) {
          next.ballX = Number((prevBallX + (dx / d) * 24).toFixed(2));
          next.ballY = Number((prevBallY + (dy / d) * 24).toFixed(2));
        } else {
          next.ballX = Number(gkOutX.toFixed(2));
          next.ballY = Number(gkOutY.toFixed(2));
        }
        const cb = next.entities.find((e) => e.team === possTeam && e.role === 'CB');
        carrierId = cb?.id ?? (possTeam === 'home' ? 'h_2' : 'a_2');
      }
    }

    if (!isSetPieceTick) {
      // Continuous progressive pass / transition kinematics (bounded displacement, zero teleport)
      const rawAdvance = attackDir * rng.float(6, 17);
      const lateralSwitch = rng.chance(0.24) ? rng.float(-19, 19) : rng.float(-11, 11);
      let candX = Math.min(92, Math.max(8, prevBallX + rawAdvance));
      let candY = Math.min(89, Math.max(11, prevBallY + lateralSwitch));

      // If a highlight triggers this minute, route the pass smoothly toward the user's on-pitch feet
      if (isHighlightMinute && userEnt && userEnt.role !== 'GK') {
        candX = userEnt.x;
        candY = userEnt.y;
      }

      // Clamp max continuous pass travel per tick to 22 pitch units
      const rawDist = Math.hypot(candX - prevBallX, candY - prevBallY);
      if (rawDist > 22) {
        const scale = 22 / rawDist;
        candX = prevBallX + (candX - prevBallX) * scale;
        candY = prevBallY + (candY - prevBallY) * scale;
      }

      // Snap target to an actual receiver on possession team near candX/candY for foot-to-foot passes
      let bestDist = Infinity;
      for (const ent of next.entities) {
        if (ent.team !== possTeam) continue;
        if (ent.role === 'GK' && candX > 18 && candX < 82) continue;
        const d = Math.hypot(ent.x - candX, ent.y - candY);
        if (d < bestDist) {
          bestDist = d;
          carrierId = ent.id;
        }
      }
      const userTeamSide: 'home' | 'away' = next.isHomeUser ? 'home' : 'away';
      const userPassBias = Math.max(0.05, Math.min(0.45, 0.16 + (next.teammatePassBoost ?? 0)));
      const canPassToUser =
        !isHighlightMinute &&
        possTeam === userTeamSide &&
        userEnt &&
        userEnt.role !== 'GK' &&
        !next.redCarded &&
        Math.hypot(userEnt.x - prevBallX, userEnt.y - prevBallY) <= 22 &&
        rng.chance(userPassBias);

      if (canPassToUser && userEnt) {
        carrierId = userEnt.id;
      }

      const receiver = next.entities.find((e) => e.id === carrierId);
      if (isHighlightMinute && userEnt && userEnt.role !== 'GK') {
        carrierId = userEnt.id;
        next.ballX = Number(candX.toFixed(2));
        next.ballY = Number(candY.toFixed(2));
        userEnt.x = next.ballX;
        userEnt.y = next.ballY;
      } else if (receiver && bestDist <= 14 && Math.hypot(receiver.x - prevBallX, receiver.y - prevBallY) <= 22) {
        next.ballX = Number(Math.min(93, Math.max(7, receiver.x + attackDir * rng.float(0.5, 3))).toFixed(2));
        next.ballY = Number(Math.min(89, Math.max(11, receiver.y + rng.float(-2, 2))).toFixed(2));
      } else if (canPassToUser && userEnt) {
        next.ballX = Number(Math.min(93, Math.max(7, userEnt.x)).toFixed(2));
        next.ballY = Number(Math.min(89, Math.max(11, userEnt.y)).toFixed(2));
      } else {
        next.ballX = Number(Math.min(93, Math.max(7, candX)).toFixed(2));
        next.ballY = Number(Math.min(89, Math.max(11, candY)).toFixed(2));
      }

      const passDist = Math.hypot(next.ballX - prevBallX, next.ballY - prevBallY);
      const sameCarrier = prevCarrier && prevCarrier.id === carrierId;
      passKind =
        sameCarrier && passDist < 8
          ? 'dribble'
          : Math.abs(next.ballY - prevBallY) > 13
            ? 'cross'
            : passDist > 13
              ? 'through_ball'
              : 'pass';

      // Live Pass Interception Check along the ground pass line
      if (!isHighlightMinute && (passKind === 'pass' || passKind === 'through_ball') && passDist > 5) {
        const segDx = next.ballX - prevBallX;
        const segDy = next.ballY - prevBallY;
        const segLenSq = segDx * segDx + segDy * segDy;
        if (segLenSq > 1) {
          for (const opp of next.entities) {
            if (opp.team === possTeam || opp.role === 'GK') continue;
            const proj = ((opp.x - prevBallX) * segDx + (opp.y - prevBallY) * segDy) / segLenSq;
            if (proj > 0.16 && proj < 0.86) {
              const cx = prevBallX + segDx * proj;
              const cy = prevBallY + segDy * proj;
              const perpDist = Math.hypot(opp.x - cx, opp.y - cy);
              if (perpDist <= 2.6 && rng.chance(0.55)) {
                next.ballX = Number(opp.x.toFixed(2));
                next.ballY = Number(opp.y.toFixed(2));
                possTeam = opp.team;
                carrierId = opp.id;
                passKind = 'interception';
                opp.actionState = 'slide';
                break;
              }
            }
          }
        }
      }
    }

    next.possessionTeam = possTeam;
    next.ballTargetX = next.ballX;
    next.ballTargetY = next.ballY;
    next.carrierId = carrierId || (possTeam === 'home' ? 'h_10' : 'a_10');

    next.ballPhysics = buildBallPhysics({
      prevSeq,
      fromX: passFromX,
      fromY: passFromY,
      targetX: next.ballX,
      targetY: next.ballY,
      kind: passKind,
      spin: passKind === 'corner' ? (passFromY < 50 ? 1.5 : -1.5) : 0,
    });

    const ballBias = (next.ballX - 50) * 0.42;
    const phaseWave = Math.sin(nextMinute * 0.75);
    const flippedPossession = session.possessionTeam !== possTeam;

    // Identify nearest defending presser to ball & nearest attacking support option for passing triangles
    let pressingOppId = '';
    let minPressDist = Infinity;
    let supportTeammateId = '';
    let minSupDist = Infinity;
    for (const cand of next.entities) {
      if (cand.role === 'GK') continue;
      const dist = Math.hypot(cand.x - next.ballX, cand.y - next.ballY);
      if (cand.team !== possTeam && dist < minPressDist) {
        minPressDist = dist;
        pressingOppId = cand.id;
      } else if (cand.team === possTeam && cand.id !== next.carrierId && dist > 6 && dist < minSupDist) {
        minSupDist = dist;
        supportTeammateId = cand.id;
      }
    }

    for (const ent of next.entities) {
      const isManagedEnt = next.isManagerMatch && ent.team === (next.isHomeUser ? 'home' : 'away');
      const basePool = isManagedEnt && managedSlots ? managedSlots : ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
      const base = basePool[ent.shirtNumber - 1] ?? basePool[0]!;
      const isHome = ent.team === 'home';
      const dir = isHome ? 1 : -1;
      const isTeamInPossession = ent.team === possTeam;
      const inAttackingHalf = isHome ? next.ballX > 50 : next.ballX < 50;
      const inFinalThird = isHome ? next.ballX > 62 : next.ballX < 38;
      const isGk = ent.role === 'GK';

      let tx = base.x;
      let ty = base.y;

      if (isGk) {
        // GK shuffles across 6-yard line tracking shot angle and narrows 1v1s
        const dangerClose = isHome ? next.ballX < 28 : next.ballX > 72;
        tx = isHome ? (dangerClose ? 10.5 : 7.5) : dangerClose ? 89.5 : 92.5;
        ty = 50 + Math.max(-11, Math.min(11, (next.ballY - 50) * 0.34));
      } else if (ent.id === next.carrierId) {
        // Carrier dribbles dynamically into open space toward goal/half-space
        const spaceY = next.ballY > 50 ? -rng.float(1, 5) : rng.float(1, 5);
        tx = Math.min(92, Math.max(8, next.ballX + dir * rng.float(2, 6)));
        ty = Math.min(88, Math.max(12, next.ballY + spaceY));
      } else if (!isTeamInPossession && ent.id === pressingOppId) {
        // Nearest defender closes down ball-carrier's angle directly
        tx = next.ballX - dir * 3.5;
        ty = next.ballY + (50 - next.ballY) * 0.14;
      } else if (isTeamInPossession && ent.id === supportTeammateId) {
        // Form passing triangle at open angle ahead/beside the carrier
        const triDirY = next.ballY > 50 ? -13 : 13;
        tx = next.ballX + dir * rng.float(7, 13);
        ty = next.ballY + triDirY + rng.float(-3, 3);
      } else if (ent.role === 'ST') {
        if (isTeamInPossession) {
          // Diagonal shoulder-peel runs between CBs or dropping into half-space
          const runWide = (ent.shirtNumber % 2 === 0 ? 1 : -1) * (phaseWave * 13);
          tx = Math.max(base.x, Math.min(90, next.ballX + dir * 16));
          if (!isHome) tx = Math.min(base.x, Math.max(10, next.ballX + dir * 16));
          ty = 50 + (next.ballY - 50) * -0.25 + runWide;
        } else {
          // Track CB build-up / screen midfield
          tx = 50 + (next.ballX - 50) * 0.55 + dir * 8;
          ty = 50 + (next.ballY - 50) * 0.32;
        }
      } else if (ent.role === 'LW' || ent.role === 'RW') {
        const homeWingY = ent.role === 'LW' ? (isHome ? 14 : 86) : isHome ? 86 : 14;
        const ballOnOppositeFlank = Math.abs(homeWingY - next.ballY) > 36;
        if (isTeamInPossession) {
          // Cut diagonally to back post when ball is on opposite wing, otherwise stretch touchline
          const diagCut = inFinalThird && ballOnOppositeFlank ? (homeWingY < 50 ? 25 : -25) : 0;
          tx = Math.min(91, Math.max(9, next.ballX + dir * (inAttackingHalf ? 15 : 9)));
          ty = homeWingY + diagCut + rng.float(-4, 4);
        } else {
          // Compact defensive midfield shape
          tx = base.x + ballBias * 0.65 - dir * 8;
          ty = homeWingY + (next.ballY - 50) * 0.25;
        }
      } else if (ent.role === 'CAM' || ent.role === 'CM' || ent.role === 'CDM') {
        const laneOffset = ent.role === 'CAM' ? 10 : ent.role === 'CDM' ? -10 : 0;
        const pocketShift = isTeamInPossession ? dir * (8 + laneOffset * 0.5) : -dir * (7 - laneOffset * 0.3);
        const triOffsetY = ent.role === 'CM' ? -14 : ent.role === 'CAM' ? 14 : 0;
        tx = next.ballX * 0.55 + base.x * 0.45 + pocketShift + rng.float(-3, 3);
        ty = 50 + (next.ballY - 50) * 0.48 + triOffsetY;
      } else if (ent.role === 'LB' || ent.role === 'RB') {
        const wingY = ent.role === 'LB' ? (isHome ? 15 : 85) : isHome ? 85 : 15;
        const ballOnMySide = Math.abs(wingY - next.ballY) < 35;
        if (isTeamInPossession) {
          // Overlapping run up the touchline when ball is on my flank; tuck inside when weak-side
          const overlapPush = ballOnMySide && inAttackingHalf ? dir * 24 : dir * 8;
          const weakSideTuck = ballOnMySide ? 0 : wingY < 50 ? 11 : -11;
          tx = base.x + ballBias * 0.5 + overlapPush;
          ty = wingY + weakSideTuck + (next.ballY - 50) * 0.16;
        } else {
          // Compact back-four shift toward ball-side
          tx = Math.min(86, Math.max(14, base.x + ballBias * 0.58 - dir * 6));
          ty = wingY + (next.ballY - 50) * 0.28 + (wingY < 50 ? 6 : -6);
        }
      } else {
        // CBs hold defensive line height & track dangerous channels
        const lineX = isTeamInPossession
          ? Math.min(54, Math.max(20, 22 + (next.ballX - 50) * 0.45))
          : Math.min(44, Math.max(12, 20 + (next.ballX - 50) * 0.5));
        tx = isHome ? lineX : 100 - lineX;
        ty = base.y + (next.ballY - 50) * 0.34;
      }

      if (next.isManagerMatch && ent.team === (next.isHomeUser ? 'home' : 'away') && !isGk) {
        const shout = next.activeTouchlineShout;
        const mentDelta =
          next.mentality === 'attacking' ? dir * 8 : next.mentality === 'defensive' ? -dir * 8 : 0;
        tx += mentDelta;
        if (shout === 'push_forward') {
          tx += dir * 9;
        } else if (shout === 'park_the_bus') {
          tx -= dir * 10;
        } else if (shout === 'exploit_flanks' && (ent.role === 'LW' || ent.role === 'RW' || ent.role === 'LB' || ent.role === 'RB')) {
          ty += ty < 50 ? -9 : 9;
          tx += dir * 4;
        } else if (shout === 'high_press' && !isTeamInPossession) {
          tx = tx * 0.65 + next.ballX * 0.35;
          ty = ty * 0.65 + next.ballY * 0.35;
        }
      } else if (ent.isUser) {
        const mentalityShift =
          next.mentality === 'attacking' ? dir * 10 : next.mentality === 'defensive' ? -dir * 8 : 0;
        const cmdShift = ent.role === 'GK' ? 0 : offBallImpact.shiftX;
        tx += mentalityShift + cmdShift;
        if (next.offBallCommand === 'high_press' && ent.role !== 'GK' && !isTeamInPossession) {
          tx = tx * 0.55 + next.ballX * 0.45;
          ty = ty * 0.55 + next.ballY * 0.45;
        }
      } else if (
        next.aiTacticalState?.doubleMarkingUser &&
        userEnt &&
        ent.team !== userEnt.team &&
        ent.role !== 'GK' &&
        (ent.id === pressingOppId || ent.role === 'CDM' || ent.role === 'CB')
      ) {
        // AI deploys tight double-marking defenders shadowing the hot user
        if (Math.hypot(ent.x - userEnt.x, ent.y - userEnt.y) < 30) {
          tx = tx * 0.48 + (userEnt.x - dir * 3) * 0.52;
          ty = ty * 0.48 + (userEnt.y + (ent.shirtNumber % 2 === 0 ? 4 : -4)) * 0.52;
        }
      }

      next.touchesWithoutBallStreak =
        next.carrierId === userEnt?.id ? 0 : (next.touchesWithoutBallStreak ?? 0) + 1;

      ent.targetX = Math.min(94, Math.max(6, tx + rng.float(-2.2, 2.2)));
      ent.targetY = Math.min(90, Math.max(10, ty + rng.float(-2.2, 2.2)));
      const prevX = ent.x;
      const prevY = ent.y;
      ent.x = ent.x + (ent.targetX - ent.x) * 0.62;
      ent.y = ent.y + (ent.targetY - ent.y) * 0.62;

      const dx = ent.x - prevX;
      const dy = ent.y - prevY;
      const moveDist = Math.hypot(dx, dy);
      if (moveDist > 0.45) {
        ent.headingX = Number((dx / moveDist).toFixed(3));
        ent.headingY = Number((dy / moveDist).toFixed(3));
      } else {
        const bdx = next.ballX - ent.x;
        const bdy = next.ballY - ent.y;
        const bd = Math.hypot(bdx, bdy);
        if (bd > 0.1) {
          ent.headingX = Number((bdx / bd).toFixed(3));
          ent.headingY = Number((bdy / bd).toFixed(3));
        }
      }
      ent.facing = (ent.headingX ?? 1) >= 0 ? 1 : -1;

      const distToBall = Math.hypot(ent.x - next.ballX, ent.y - next.ballY);
      if (ent.actionState === 'slide' && passKind === 'interception' && ent.id === next.carrierId) {
        // Preserve interception slide pose
      } else if (isSetPieceTick && (ent.actionState === 'pass' || ent.actionState === 'kick')) {
        // Preserve set-piece taker kick/throw pose
      } else if (ent.id === next.carrierId) {
        ent.actionState = passKind === 'dribble' ? 'dribble' : 'control';
      } else if (prevCarrier && ent.id === prevCarrier.id && passKind !== 'dribble') {
        ent.actionState = 'pass';
      } else if (flippedPossession && !isTeamInPossession && distToBall < 8 && !isGk) {
        ent.actionState = 'slide';
      } else if ((passKind === 'cross' || passKind === 'corner') && distToBall < 11 && !isGk) {
        ent.actionState = 'header';
      } else if (isGk && (isHome ? next.ballX < 36 : next.ballX > 64)) {
        ent.actionState = 'crouch';
      } else {
        ent.actionState = moveDist > 1.5 ? 'run' : 'idle';
      }
    }

    // Background AI & Managed-Side goal probabilities gated to attacking zone for continuous ball travel
    const mgrOffBonus = next.isManagerMatch
      ? (next.mentality === 'attacking' ? 0.006 : next.mentality === 'defensive' ? -0.004 : 0) +
        (next.activeTouchlineShout === 'push_forward' ? 0.005 : next.activeTouchlineShout === 'park_the_bus' ? -0.005 : 0.002) +
        (next.managerSubsUsed ?? 0) * 0.002
      : 0;
    const mgrDefBonus = next.isManagerMatch
      ? (next.mentality === 'defensive' ? 0.005 : 0) +
        (next.activeTouchlineShout === 'park_the_bus' ? 0.006 : 0)
      : 0;
    const homeGoalChance =
      next.ballX >= 64
        ? 0.026 +
          (next.homeClub.attackRating - next.awayClub.defenseRating + (next.isHomeUser ? -diffAiBoost * 0.5 : diffAiBoost)) *
            0.001 +
          (next.isHomeUser ? mgrOffBonus : -mgrDefBonus)
        : 0;
    const awayGoalChance =
      next.ballX <= 36
        ? 0.025 +
          (next.awayClub.attackRating - next.homeClub.defenseRating + (!next.isHomeUser ? -diffAiBoost * 0.5 : diffAiBoost)) *
            0.001 +
          (!next.isHomeUser ? mgrOffBonus : -mgrDefBonus)
        : 0;

    if (!isHighlightMinute) {
      if (homeGoalChance > 0 && rng.chance(Math.max(0.006, homeGoalChance))) {
        const shooter = next.entities.find((e) => e.id === next.carrierId);
        const sx = shooter ? shooter.x : next.ballX;
        const sy = shooter ? shooter.y : next.ballY;
        const goalY = 47 + rng.float(0, 6);
        next.homeGoals += 1;
        next.momentumHome = Math.min(90, Math.max(10, (next.momentumHome ?? 50) + 12));
        next.ballX = 95;
        next.ballY = goalY;
        next.ballTargetX = 95;
        next.ballTargetY = goalY;
        next.refereeSignal = 'goal';
        next.goalCelebrationTicks = 3;
        next.ballPhysics = buildBallPhysics({
          prevSeq: next.ballPhysics.seq,
          fromX: sx,
          fromY: sy,
          targetX: 95,
          targetY: goalY,
          kind: 'goal_net',
          spin: rng.float(-1.2, 1.2),
        });
        next.lastAnimation = {
          type: 'goal',
          actionKind: 'power',
          startX: sx,
          startY: sy,
          endX: 95,
          endY: goalY,
          timer: 4,
          bannerEn: `${next.homeClub.shortCode} GOAL!!`,
          bannerTh: enforceThaiBilateralSpacing(`${next.homeClub.shortCode} ทำประตูได้!!`),
        };
        for (const ent of next.entities) {
          if (ent.team === 'home' && ent.role !== 'GK') ent.actionState = 'celebrate';
          if (ent.team === 'away' && ent.role === 'GK') ent.actionState = 'dive';
        }
        next.commentary.unshift({
          id: `c_bg_h_${nextMinute}`,
          minute: nextMinute,
          type: 'goal',
          textEn: `GOAL! ${next.homeClub.name} strike through quick team buildup!`,
          textTh: enforceThaiBilateralSpacing(
            `GOAL! ${next.homeClub.name} ต่อบอลเฉียบคมแล้วยิงประตูขึ้นนำได้สำเร็จ`,
          ),
        });
      } else if (awayGoalChance > 0 && rng.chance(Math.max(0.006, awayGoalChance))) {
        const shooter = next.entities.find((e) => e.id === next.carrierId);
        const sx = shooter ? shooter.x : next.ballX;
        const sy = shooter ? shooter.y : next.ballY;
        const goalY = 47 + rng.float(0, 6);
        next.awayGoals += 1;
        next.momentumHome = Math.min(90, Math.max(10, (next.momentumHome ?? 50) - 12));
        next.ballX = 5;
        next.ballY = goalY;
        next.ballTargetX = 5;
        next.ballTargetY = goalY;
        next.refereeSignal = 'goal';
        next.goalCelebrationTicks = 3;
        next.ballPhysics = buildBallPhysics({
          prevSeq: next.ballPhysics.seq,
          fromX: sx,
          fromY: sy,
          targetX: 5,
          targetY: goalY,
          kind: 'goal_net',
          spin: rng.float(-1.2, 1.2),
        });
        next.lastAnimation = {
          type: 'goal',
          actionKind: 'power',
          startX: sx,
          startY: sy,
          endX: 5,
          endY: goalY,
          timer: 4,
          bannerEn: `${next.awayClub.shortCode} GOAL!!`,
          bannerTh: enforceThaiBilateralSpacing(`${next.awayClub.shortCode} ทำประตูได้!!`),
        };
        for (const ent of next.entities) {
          if (ent.team === 'away' && ent.role !== 'GK') ent.actionState = 'celebrate';
          if (ent.team === 'home' && ent.role === 'GK') ent.actionState = 'dive';
        }
        next.commentary.unshift({
          id: `c_bg_a_${nextMinute}`,
          minute: nextMinute,
          type: 'goal',
          textEn: `GOAL! ${next.awayClub.name} finish clinically on the counter!`,
          textTh: enforceThaiBilateralSpacing(
            `GOAL! ${next.awayClub.name} สวนกลับเร็วแล้วยิงประตูเข้าไปอย่างเฉียบขาด`,
          ),
        });
      } else if (nextMinute % 15 === 0) {
        next.commentary.unshift({
          id: `c_info_${nextMinute}`,
          minute: nextMinute,
          type: 'info',
          textEn: `Minute ${nextMinute}: ${next.possessionHome}% - ${100 - next.possessionHome}% possession battle in midfield.`,
          textTh: enforceThaiBilateralSpacing(
            `นาทีที่ ${nextMinute}: ทั้งสองทีมครองบอลสู้กันกลางสนามที่สัดส่วน ${next.possessionHome}% ต่อ ${100 - next.possessionHome}%`,
          ),
        });
      }
    }
  }

  // Dream Team live touchline & squad banter rotation
  const dtSide = getDreamTeamSideInSession(next.homeClub, next.awayClub);
  if (dtSide) {
    const dtScoredNow =
      (dtSide === 'home' && next.homeGoals > session.homeGoals) ||
      (dtSide === 'away' && next.awayGoals > session.awayGoals);
    const shouldBanter =
      dtScoredNow ||
      nextMinute === 3 ||
      nextMinute === 47 ||
      nextMinute % 14 === 0;
    if (shouldBanter) {
      const ctx = dtScoredNow
        ? 'goal'
        : nextMinute === 3
          ? 'pre_match'
          : (dtSide === 'home' ? next.ballX >= 60 : next.ballX <= 40)
            ? 'attack'
            : nextMinute % 28 === 0
              ? 'miss_or_save'
              : 'any';
      const bubble = pickDreamTeamBanter(
        nextMinute * 17 + next.homeGoals * 7 + next.awayGoals * 5,
        ctx,
        dtSide,
        nextMinute,
      );
      next.activeBanterBubble = bubble;
      next.commentary.unshift({
        id: `c_dt_${nextMinute}_${bubble.id}`,
        minute: nextMinute,
        type: 'info',
        textEn: `[${bubble.speakerName}] ${bubble.textEn}`,
        textTh: enforceThaiBilateralSpacing(`[${bubble.speakerName}] ${bubble.textTh}`),
      });
    } else if (next.activeBanterBubble && nextMinute - next.activeBanterBubble.minute >= 9) {
      next.activeBanterBubble = null;
    }
    next.commentary = next.commentary.slice(0, 45);
  }

  // Track whether user club ever trailed during the match
  const curUserGoals = next.isHomeUser ? next.homeGoals : next.awayGoals;
  const curOppGoals = next.isHomeUser ? next.awayGoals : next.homeGoals;
  if (curUserGoals < curOppGoals) {
    next.trailedInMatch = true;
  }

  // Check halftime
  if (nextMinute === 45 && session.minute < 45) {
    next.phase = 'halftime';
    next.commentary.unshift({
      id: 'c_ht',
      minute: 45,
      type: 'info',
      textEn: `Halftime whistle! Score: ${next.homeClub.shortCode} ${next.homeGoals} - ${next.awayGoals} ${next.awayClub.shortCode}.`,
      textTh: enforceThaiBilateralSpacing(
        `หมดเวลาครึ่งแรก! สกอร์ ${next.homeClub.shortCode} ${next.homeGoals} - ${next.awayGoals} ${next.awayClub.shortCode}`,
      ),
    });
    return next;
  }

  // Check highlight trigger (player-mode only)
  if (!next.isManagerMatch && !next.redCarded && next.highlightsRemaining.includes(nextMinute)) {
    next.highlightsRemaining = next.highlightsRemaining.filter((m) => m !== nextMinute);
    next.activeHighlight = createHighlightMoment(next, player, nextMinute);
    next.phase = 'highlight';
    return next;
  }

  // Check fulltime
  if (nextMinute >= 90 + next.stoppageTime) {
    next.phase = 'fulltime';
    next.activeHighlight = null;
    next.highlightsRemaining = [];
    if (next.trailedInMatch && curUserGoals > curOppGoals) {
      next.comebackWin = true;
    }

    if (next.isManagerMatch) {
      const ourGoals = next.isHomeUser ? next.homeGoals : next.awayGoals;
      const oppGoals = next.isHomeUser ? next.awayGoals : next.homeGoals;
      const goalDiff = ourGoals - oppGoals;
      const ourPoss = next.isHomeUser ? next.possessionHome : 100 - next.possessionHome;
      const mgrRating = Number(
        Math.min(
          10.0,
          Math.max(4.8, 6.8 + goalDiff * 0.7 + (ourPoss >= 54 ? 0.3 : 0) + (next.managerSubsUsed ?? 0) * 0.1),
        ).toFixed(1),
      );
      next.playerRating = mgrRating;
      const userSide = next.isHomeUser ? next.homeClub : next.awayClub;
      next.motmName =
        goalDiff > 0
          ? `${userSide.shortCode} Key Tactician`
          : goalDiff === 0
            ? `${next.homeClub.shortCode} Playmaker`
            : `${(next.isHomeUser ? next.awayClub : next.homeClub).shortCode} Forward`;
      if (goalDiff > 0) {
        next.managerFeedbackEn = `Touchline masterclass! Formation ${next.managerFormation ?? '4-3-3'} outmaneuvered the opposition.`;
        next.managerFeedbackTh = enforceThaiBilateralSpacing(
          `แก้เกมข้างสนามระดับมาสเตอร์คลาส! แผน ${next.managerFormation ?? '4-3-3'} เอาชนะคู่แข่งได้อย่างยอดเยี่ยม`,
        );
      } else if (goalDiff === 0) {
        next.managerFeedbackEn = 'Hard-fought tactical draw; substitutions kept the squad competitive until the whistle.';
        next.managerFeedbackTh = enforceThaiBilateralSpacing(
          'เกมชิงเหลี่ยมแท็กติกสุดสูสี การแก้เกมข้างสนามช่วยประคองทีมเก็บแต้มสำคัญได้สำเร็จ',
        );
      } else {
        next.managerFeedbackEn = 'Tough afternoon on the touchline; review defensive compactness and pressing triggers.';
        next.managerFeedbackTh = enforceThaiBilateralSpacing(
          'เกมนี้คู่แข่งจบสกอร์ได้คมกว่า กลับไปปรับความรัดกุมของแนวรับและจังหวะเพรสซิ่งในสนามซ้อม',
        );
      }
    } else {
      const safeRating = Number.isFinite(next.playerRating) ? next.playerRating : 6.4;
      const userRating = Number(Math.min(10.0, Math.max(4.5, safeRating)).toFixed(1));
      next.playerRating = userRating;
      if (userRating >= 8.2) {
        next.motmName = player.name;
        next.managerFeedbackEn = 'Masterclass display. You carried the team on your shoulders!';
        next.managerFeedbackTh = enforceThaiBilateralSpacing(
          'ฟอร์มระดับมาสเตอร์คลาส! คุณแบกทีมไว้บนบ่าได้อย่างยอดเยี่ยมตลอด 90 นาที',
        );
      } else if (userRating >= 6.8) {
        next.motmName = userRating >= 7.4 ? player.name : next.homeClub.shortCode + ' Captain';
        next.managerFeedbackEn = 'Solid shift. Keep sharpening your decision-making in key zones.';
        next.managerFeedbackTh = enforceThaiBilateralSpacing(
          'ผลงานดีและสม่ำเสมอ รักษาความมุ่งมั่นและจังหวะตัดสินใจในพื้นที่สำคัญต่อไป',
        );
      } else {
        next.motmName = next.awayClub.shortCode + ' Star';
        next.managerFeedbackEn = 'Tough match. We need sharper intensity in training this week.';
        next.managerFeedbackTh = enforceThaiBilateralSpacing(
          'เป็นเกมที่ยากลำบาก สัปดาห์นี้ต้องเร่งความเข้มข้นในการฝึกซ้อมให้มากขึ้น',
        );
      }
    }

    next.commentary.unshift({
      id: 'c_ft',
      minute: nextMinute,
      type: 'info',
      textEn: `FULL TIME! Final score: ${next.homeClub.name} ${next.homeGoals} - ${next.awayGoals} ${next.awayClub.name}.`,
      textTh: enforceThaiBilateralSpacing(
        `สิ้นเสียงนกหวีดยาว! จบเกม ${next.homeClub.name} ${next.homeGoals} - ${next.awayClub.name} ${next.awayGoals}`,
      ),
    });
  }

  // Watchdog invariant: guarantee bounded, finite ball & entity coordinates so tactical switches never stall play
  next.ballX = Number.isFinite(next.ballX) ? Math.min(97, Math.max(3, next.ballX)) : 50;
  next.ballY = Number.isFinite(next.ballY) ? Math.min(96, Math.max(4, next.ballY)) : 50;
  next.ballTargetX = Number.isFinite(next.ballTargetX) ? Math.min(97, Math.max(3, next.ballTargetX)) : next.ballX;
  next.ballTargetY = Number.isFinite(next.ballTargetY) ? Math.min(96, Math.max(4, next.ballTargetY)) : next.ballY;

  for (const ent of next.entities) {
    ent.x = Number.isFinite(ent.x) ? Math.min(95, Math.max(5, ent.x)) : 50;
    ent.y = Number.isFinite(ent.y) ? Math.min(92, Math.max(8, ent.y)) : 50;
    ent.targetX = Number.isFinite(ent.targetX) ? Math.min(95, Math.max(5, ent.targetX)) : ent.x;
    ent.targetY = Number.isFinite(ent.targetY) ? Math.min(92, Math.max(8, ent.targetY)) : ent.y;
    if (!Number.isFinite(ent.headingX ?? 1)) ent.headingX = ent.team === 'home' ? 1 : -1;
    if (!Number.isFinite(ent.headingY ?? 0)) ent.headingY = 0;
  }

  if (
    !next.ballPhysics ||
    !Number.isFinite(next.ballPhysics.targetX) ||
    !Number.isFinite(next.ballPhysics.targetY) ||
    next.ballPhysics.seq <= prevSeq
  ) {
    next.ballPhysics = buildBallPhysics({
      prevSeq,
      fromX: Number.isFinite(session.ballX) ? session.ballX : 50,
      fromY: Number.isFinite(session.ballY) ? session.ballY : 50,
      targetX: next.ballX,
      targetY: next.ballY,
      kind: isGoalCelebrationActive ? 'goal_net' : 'pass',
    });
  }

  return next;
}

export function resolveHighlightChoice(
  session: MatchSession,
  requestedAction: HighlightActionType,
  seed: string,
  timingCursor?: number,
  signatureMoveId?: string,
): {
  nextSession: MatchSession;
  outcome: 'goal' | 'saved' | 'miss' | 'tackle_won' | 'foul_card' | 'pass_success';
  heroicCutIn: HeroicCutInEvent | null;
} {
  const hl = session.activeHighlight;
  if (!hl) {
    return {
      nextSession: { ...session, phase: 'playing', pendingHeroicCutIn: null },
      outcome: 'pass_success',
      heroicCutIn: null,
    };
  }

  const sigOpt = signatureMoveId
    ? hl.signatureOptions?.find((s) => s.moveId === signatureMoveId) ??
      (() => {
        const move = getSignatureMoveById(signatureMoveId);
        return move
          ? {
              moveId: move.id,
              nameEn: move.nameEn,
              nameTh: move.nameTh,
              category: move.category,
              rarity: move.rarity,
              staminaCost: move.staminaCost,
              cooldownMinutes: move.cooldownMinutes,
              descriptionEn: move.descriptionEn,
              descriptionTh: move.descriptionTh,
              cutInEffectType: move.cutInEffectType,
              sfxProfile: move.sfxProfile,
              baseAction: move.baseAction,
              powerBonus: move.powerBonus,
            }
          : undefined;
      })()
    : undefined;

  const action: HighlightActionType = sigOpt ? sigOpt.baseAction : requestedAction;
  const baseOption = hl.options.find((o) => o.action === action) ?? hl.options[0];
  if (!baseOption) {
    return {
      nextSession: { ...session, phase: 'playing', activeHighlight: null, pendingHeroicCutIn: null },
      outcome: 'pass_success',
      heroicCutIn: null,
    };
  }
  const option: HighlightOption = sigOpt
    ? {
        ...baseOption,
        action,
        labelEn: sigOpt.nameEn,
        labelTh: sigOpt.nameTh,
      }
    : baseOption;

  const timingResult = evaluatePrecisionTiming(timingCursor, session.difficultyMode);
  const sigBonus = sigOpt ? sigOpt.powerBonus : 0;
  const effectiveOdds =
    option.successOdds >= 100
      ? 100
      : option.successOdds <= 0
        ? 0
        : Math.min(98, Math.max(5, option.successOdds + sigBonus + timingResult.oddsDelta));

  const rng = createRng(`RES::${seed}::${hl.id}::${action}${sigOpt ? `::${sigOpt.moveId}` : ''}`);
  const roll = rng.int(1, 100);
  const success = roll <= effectiveOdds;

  const nextStamina = sigOpt
    ? Math.max(8, Number((session.playerStamina - sigOpt.staminaCost).toFixed(1)))
    : session.playerStamina;
  const nextCooldowns = sigOpt
    ? {
        ...(session.signatureMoveCooldowns ?? {}),
        [sigOpt.moveId]: hl.minute + sigOpt.cooldownMinutes,
      }
    : session.signatureMoveCooldowns;

  const next: MatchSession = {
    ...session,
    phase: 'playing',
    activeHighlight: null,
    pendingHeroicCutIn: null,
    playerStamina: nextStamina,
    signatureMoveCooldowns: nextCooldowns,
    signatureMovesUsed: (session.signatureMovesUsed ?? 0) + (sigOpt ? 1 : 0),
    lastTimingGrade: timingResult.grade,
    lastTimingScore: timingResult.score,
    playerRating: Number(
      Math.min(10, Math.max(4.5, session.playerRating + timingResult.ratingDelta)).toFixed(1),
    ),
    entities: session.entities.map((e) => ({ ...e })),
    commentary: [...session.commentary],
  };

  let heroicCutIn: HeroicCutInEvent | null = null;

  const attackX = next.isHomeUser ? 95 : 5;
  const defendX = next.isHomeUser ? 5 : 95;
  const userEnt = next.entities.find((e) => e.isUser);
  const startX = userEnt ? userEnt.x : next.ballX;
  const startY = userEnt ? userEnt.y : next.ballY;
  const prevSeq = session.ballPhysics?.seq ?? 0;

  const actionKind: 'power' | 'finesse' | 'chip' | 'pass' | 'tackle' | 'save' | 'foul' =
    action === 'chip_shot' || action === 'panenka_chip'
      ? 'chip'
      : action === 'finesse_shot' ||
          action === 'knuckle_free_kick' ||
          action === 'top_corner_curl' ||
          action === 'placed_corner_pen' ||
          action === 'far_post_whip'
        ? 'finesse'
        : action === 'power_shot' ||
            action === 'long_strike' ||
            action === 'first_time_volley' ||
            action === 'low_under_wall' ||
            action === 'near_post_flick'
          ? 'power'
          : action === 'gk_dive_left' ||
              action === 'gk_dive_right' ||
              action === 'gk_rush_out' ||
              action === 'gk_reflex_parry' ||
              action === 'gk_read_hips' ||
              action === 'gk_sweeper_clear' ||
              action === 'gk_hold_line_angle' ||
              action === 'gk_command_cbs' ||
              action === 'gk_punch_clear' ||
              action === 'gk_claim_catch' ||
              action === 'gk_box_assign'
            ? 'save'
            : action === 'tactical_foul' || action === 'last_ditch_tactical_foul'
              ? 'foul'
              : action === 'standing_tackle' ||
                  action === 'sliding_intercept' ||
                  action === 'aerial_clear' ||
                  action === 'offside_trap' ||
                  action === 'def_sprint_cover' ||
                  action === 'def_hold_offside_line' ||
                  action === 'def_step_press_early' ||
                  action === 'def_jockey_wide' ||
                  action === 'def_clear_long' ||
                  action === 'def_man_mark_tight' ||
                  action === 'def_zonal_clear'
                ? 'tackle'
                : 'pass';

  const setUserAndGkPose = (
    userPose: PitchPlayerEntity['actionState'],
    oppGkPose: PitchPlayerEntity['actionState'],
  ) => {
    for (const ent of next.entities) {
      if (ent.isUser) ent.actionState = userPose;
      if (ent.role === 'GK' && (ent.team === 'home') !== next.isHomeUser) {
        ent.actionState = oppGkPose;
      }
    }
  };

  const isShootingAction =
    action === 'power_shot' ||
    action === 'finesse_shot' ||
    action === 'chip_shot' ||
    action === 'knuckle_free_kick' ||
    action === 'top_corner_curl' ||
    action === 'low_under_wall' ||
    action === 'placed_corner_pen' ||
    action === 'panenka_chip' ||
    action === 'far_post_whip' ||
    action === 'near_post_flick' ||
    action === 'first_time_volley' ||
    action === 'long_strike';

  const isPassAction =
    action === 'layoff_pass' ||
    action === 'through_ball' ||
    action === 'switch_flank' ||
    action === 'short_corner_play' ||
    action === 'skill_dribble' ||
    action === 'draw_foul' ||
    action === 'def_progressive_pass' ||
    action === 'def_carry_forward';

  const isGkDistributionAction =
    action === 'gk_counter_launch' ||
    action === 'gk_short_build_pass' ||
    action === 'gk_slow_tempo_hold';

  const isGkAction =
    action === 'gk_dive_left' ||
    action === 'gk_dive_right' ||
    action === 'gk_rush_out' ||
    action === 'gk_reflex_parry' ||
    action === 'gk_read_hips' ||
    action === 'gk_sweeper_clear' ||
    action === 'gk_hold_line_angle' ||
    action === 'gk_command_cbs' ||
    action === 'gk_punch_clear' ||
    action === 'gk_claim_catch' ||
    action === 'gk_box_assign';

  const isPsychOrTacticalAction =
    action === 'drop_demand_ball' ||
    action === 'drift_opposite_flank' ||
    action === 'rally_teammates' ||
    action === 'stay_patient_shoulder' ||
    action === 'ice_cold_response' ||
    action === 'fire_back_trash' ||
    action === 'sell_contact_ref' ||
    action === 'channel_pressing' ||
    action === 'calm_teammate' ||
    action === 'demand_urgency' ||
    action === 'argue_referee' ||
    action === 'track_back_defend' ||
    action === 'gamble_counter' ||
    action === 'signal_bench' ||
    action === 'organize_wall' ||
    action === 'bluff_penalty_taker';

  let outcome: 'goal' | 'saved' | 'miss' | 'tackle_won' | 'foul_card' | 'pass_success' = 'pass_success';

  if (isShootingAction) {
    next.playerShots += 1;
    if (success) {
      const endY = 46 + rng.float(0, 8);
      next.playerShotsOnTarget += 1;
      next.playerGoals += 1;
      if (next.isHomeUser) next.homeGoals += 1;
      else next.awayGoals += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 1.1).toFixed(1));
      outcome = 'goal';
      next.ballX = attackX;
      next.ballY = endY;
      next.ballTargetX = attackX;
      next.ballTargetY = endY;
      next.refereeSignal = 'goal';
      next.goalCelebrationTicks = 3;
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: attackX,
        targetY: endY,
        kind: actionKind === 'chip' ? 'chip' : actionKind === 'finesse' ? 'shot_finesse' : 'goal_net',
        spin: actionKind === 'finesse' ? (startY > 50 ? -2.2 : 2.2) : 0,
      });
      setUserAndGkPose(
        action === 'far_post_whip' || action === 'near_post_flick' ? 'header' : 'shoot',
        'dive',
      );
      next.lastAnimation = {
        type: 'goal',
        actionKind,
        startX,
        startY,
        endX: attackX,
        endY,
        timer: 4,
        bannerEn: 'GOAL!!',
        bannerTh: enforceThaiBilateralSpacing('ทำประตูสุดสวย!!'),
      };
      heroicCutIn = {
        id: `hero_${hl.id}`,
        kind: 'player_goal',
        minute: hl.minute,
        bannerEn: 'GOAL!!!',
        bannerTh: enforceThaiBilateralSpacing('ยิงประตูสุดสวย!!!'),
        subtitleEn: `Unstoppable ${option.labelEn} fires into the net!`,
        subtitleTh: enforceThaiBilateralSpacing(`ลูก ${option.labelTh} พุ่งเสียบตาข่ายสุดเฉียบขาด`),
        actionLabelEn: option.labelEn,
        actionLabelTh: option.labelTh,
        isUserHero: true,
      };
      next.pendingHeroicCutIn = heroicCutIn;
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'goal',
        textEn: `GOAL! Sensational ${option.labelEn} sends the stadium into delirium!`,
        textTh: enforceThaiBilateralSpacing(
          `GOAL! จังหวะ ${option.labelTh} สุดเฉียบขาดส่งบอลซุกก้นตาข่ายอย่างงดงาม`,
        ),
      });
    } else {
      if (hl.scenario === 'penalty_kick') {
        next.missedPenalty = true;
      }
      if (hl.minute >= 75) {
        next.hadLateMiss = true;
      }
      const onTarget = rng.chance(0.58);
      const hitPost = onTarget && rng.chance(0.38);
      if (onTarget) next.playerShotsOnTarget += 1;
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.1).toFixed(1));
      outcome = onTarget ? 'saved' : 'miss';
      const postY = rng.chance(0.5) ? 39.3 : 60.7;
      const targetX = hitPost
        ? next.isHomeUser
          ? 93.4
          : 6.6
        : onTarget
          ? next.isHomeUser
            ? 90.2
            : 9.8
          : next.isHomeUser
            ? 96.5
            : 3.5;
      const targetY = hitPost
        ? postY
        : onTarget
          ? rng.chance(0.5)
            ? 43.5
            : 56.5
          : rng.chance(0.5)
            ? rng.float(22, 32)
            : rng.float(68, 78);
      // Settle ball after rebound/parry/byline well outside the goal mouth (zero ghost goals)
      const restX = hitPost
        ? next.isHomeUser
          ? 83
          : 17
        : onTarget
          ? next.isHomeUser
            ? 78
            : 22
          : targetX;
      const restY = hitPost
        ? postY < 50
          ? 32
          : 68
        : onTarget
          ? targetY < 50
            ? 27
            : 73
          : targetY;
      next.ballX = restX;
      next.ballY = restY;
      next.ballTargetX = targetX;
      next.ballTargetY = targetY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX,
        targetY,
        kind: hitPost
          ? 'post_rebound'
          : onTarget
            ? 'save_deflect'
            : actionKind === 'chip'
              ? 'chip'
              : actionKind === 'finesse'
                ? 'shot_finesse'
                : 'shot_power',
        spin: actionKind === 'finesse' && onTarget ? (startY > 50 ? -1.4 : 1.4) : 0,
      });
      setUserAndGkPose('shoot', hitPost ? 'dive' : onTarget ? 'dive' : 'crouch');
      next.lastAnimation = {
        type: outcome,
        actionKind,
        startX,
        startY,
        endX: targetX,
        endY: targetY,
        timer: 3,
        bannerEn: hitPost ? 'OFF THE POST!' : onTarget ? 'GREAT SAVE!' : 'OFF TARGET!',
        bannerTh: hitPost ? 'ชนเสาเต็ม ๆ!' : onTarget ? 'ติดเซฟ!' : 'หลุดกรอบ!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'highlight',
        textEn: hitPost
          ? `CLANG! Your ${option.labelEn} rattles off the woodwork and bounces clear!`
          : onTarget
            ? `Agonizingly close! The keeper fingertips your ${option.labelEn} away from the corner!`
            : `Inches wide! Your ambitious ${option.labelEn} whistles past the upright.`,
        textTh: enforceThaiBilateralSpacing(
          hitPost
            ? `เสียงเสาดังสนั่น! ลูก ${option.labelTh} พุ่งชนเสากระดอนออกมาอย่างน่าเสียดาย`
            : onTarget
              ? `เกือบได้เฮ! ผู้รักษาประตูพุ่งปัดลูก ${option.labelTh} ออกไปได้อย่างหวุดหวิด`
              : `เฉียดเสาออกไปนิดเดียว! ลูก ${option.labelTh} พุ่งหลุดกรอบไปอย่างน่าเสียดาย`,
        ),
      });
    }
  } else if (isPassAction) {
    if (success) {
      next.playerKeyPasses += 1;
      const assistRate =
        action === 'layoff_pass'
          ? 0.72
          : action === 'def_progressive_pass' || action === 'def_carry_forward'
            ? 0.24
            : 0.48;
      const converted = rng.chance(assistRate);
      if (converted && action !== 'draw_foul') {
        next.playerAssists += 1;
        if (next.isHomeUser) next.homeGoals += 1;
        else next.awayGoals += 1;
        next.playerRating = Number(Math.min(10, next.playerRating + 0.9).toFixed(1));
        outcome = 'goal';
        next.ballX = attackX;
        next.ballY = 50;
        next.ballTargetX = attackX;
        next.ballTargetY = 50;
        next.refereeSignal = 'goal';
        next.goalCelebrationTicks = 3;
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: startX,
          fromY: startY,
          targetX: attackX,
          targetY: 50,
          kind: 'goal_net',
        });
        setUserAndGkPose('pass', 'dive');
        next.lastAnimation = {
          type: 'goal',
          actionKind: 'pass',
          startX,
          startY,
          endX: attackX,
          endY: 50,
          timer: 4,
          bannerEn: 'ASSIST & GOAL!',
          bannerTh: enforceThaiBilateralSpacing('แอสซิสต์สุดสวย!'),
        };
        heroicCutIn = {
          id: `hero_${hl.id}`,
          kind: 'player_assist',
          minute: hl.minute,
          bannerEn: 'ASSIST!!!',
          bannerTh: enforceThaiBilateralSpacing('แอสซิสต์เฉียบคม!!!'),
          subtitleEn: `Decisive ${option.labelEn} unlocks the defense for a goal!`,
          subtitleTh: enforceThaiBilateralSpacing(`จังหวะ ${option.labelTh} จ่ายทะลุช่องให้เพื่อนซัดไม่เหลือ`),
          actionLabelEn: option.labelEn,
          actionLabelTh: option.labelTh,
          isUserHero: true,
        };
        next.pendingHeroicCutIn = heroicCutIn;
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'goal',
          textEn: `ASSIST! Your vision with ${option.labelEn} sets up a clinical team goal!`,
          textTh: enforceThaiBilateralSpacing(
            `แอสซิสต์! จังหวะ ${option.labelTh} แทงทะลุช่องให้เพื่อนยิงประตูสุดคม`,
          ),
        });
      } else {
        const endX = Math.min(90, Math.max(10, startX + (next.isHomeUser ? 16 : -16)));
        const endY = Math.min(84, Math.max(16, action === 'switch_flank' ? (startY < 50 ? 78 : 22) : startY + rng.float(-10, 10)));
        next.playerRating = Number(Math.min(10, next.playerRating + 0.4).toFixed(1));
        outcome = 'pass_success';
        next.ballX = endX;
        next.ballY = endY;
        next.ballTargetX = endX;
        next.ballTargetY = endY;
        next.refereeSignal = 'none';
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: startX,
          fromY: startY,
          targetX: endX,
          targetY: endY,
          kind: action === 'switch_flank' ? 'cross' : action === 'through_ball' ? 'through_ball' : 'pass',
        });
        setUserAndGkPose('pass', 'idle');
        next.lastAnimation = {
          type: 'pass_success',
          actionKind: 'pass',
          startX,
          startY,
          endX,
          endY,
          timer: 3,
          bannerEn: 'BRILLIANT PLAY!',
          bannerTh: 'จังหวะยอดเยี่ยม!',
        };
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'highlight',
          textEn: `Class on the ball! ${option.labelEn} keeps your side in total control.`,
          textTh: enforceThaiBilateralSpacing(
            `เล่นได้เหนือชั้น! จังหวะ ${option.labelTh} ช่วยทีมครองเกมรุกต่อได้อย่างสวยงาม`,
          ),
        });
      }
    } else {
      const endX = Math.min(90, Math.max(10, startX + (next.isHomeUser ? 8 : -8)));
      const endY = Math.min(85, Math.max(15, startY + rng.float(-12, 12)));
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.2).toFixed(1));
      outcome = 'miss';
      next.ballX = endX;
      next.ballY = endY;
      next.ballTargetX = endX;
      next.ballTargetY = endY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: endX,
        targetY: endY,
        kind: 'pass',
      });
      setUserAndGkPose('kick', 'idle');
      next.lastAnimation = {
        type: 'miss',
        actionKind: 'pass',
        startX,
        startY,
        endX,
        endY,
        timer: 3,
        bannerEn: 'INTERCEPTED!',
        bannerTh: 'โดนตัดบอล!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'highlight',
        textEn: `Cut out! Defenders read your ${option.labelEn} and clear the danger.`,
        textTh: enforceThaiBilateralSpacing(
          `โดนดักทางได้! แนวรับคู่แข่งอ่านจังหวะ ${option.labelTh} ออกและเคลียร์บอลทิ้ง`,
        ),
      });
    }
  } else if (isGkDistributionAction) {
    if (success) {
      const targetX = Math.min(
        88,
        Math.max(
          12,
          action === 'gk_counter_launch'
            ? next.isHomeUser
              ? 70
              : 30
            : startX + (next.isHomeUser ? 16 : -16),
        ),
      );
      const targetY = action === 'gk_counter_launch' ? (rng.chance(0.5) ? 26 : 74) : startY + rng.float(-12, 12);
      const safeTargetY = Math.min(84, Math.max(16, targetY));
      const sparkedGoal = action === 'gk_counter_launch' && rng.chance(0.32);

      if (action !== 'gk_slow_tempo_hold') {
        next.playerKeyPasses += 1;
      }

      if (sparkedGoal) {
        next.playerAssists += 1;
        if (next.isHomeUser) next.homeGoals += 1;
        else next.awayGoals += 1;
        next.playerRating = Number(Math.min(10, next.playerRating + 0.95).toFixed(1));
        outcome = 'goal';
        next.ballX = attackX;
        next.ballY = 50;
        next.ballTargetX = attackX;
        next.ballTargetY = 50;
        next.refereeSignal = 'goal';
        next.goalCelebrationTicks = 3;
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: startX,
          fromY: startY,
          targetX: attackX,
          targetY: 50,
          kind: 'goal_net',
        });
        setUserAndGkPose('kick', 'dive');
        next.lastAnimation = {
          type: 'goal',
          actionKind: 'pass',
          startX,
          startY,
          endX: attackX,
          endY: 50,
          timer: 4,
          bannerEn: 'GK COUNTER ASSIST!',
          bannerTh: enforceThaiBilateralSpacing('โกล์เปิดโต้แอสซิสต์สุดสวย!'),
        };
        heroicCutIn = {
          id: `hero_${hl.id}`,
          kind: 'player_assist',
          minute: hl.minute,
          bannerEn: 'GK ASSIST!!!',
          bannerTh: enforceThaiBilateralSpacing('ผู้รักษาประตูเปิดแอสซิสต์!!!'),
          subtitleEn: `Pinpoint ${option.labelEn} springs a coast-to-coast counter goal!`,
          subtitleTh: enforceThaiBilateralSpacing(`ลูก ${option.labelTh} สุดแม่นยำส่งเพื่อนหลุดเดี่ยวยิงประตู!`),
          actionLabelEn: option.labelEn,
          actionLabelTh: option.labelTh,
          isUserHero: true,
        };
        next.pendingHeroicCutIn = heroicCutIn;
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'goal',
          textEn: `COAST-TO-COAST ASSIST! Your ${option.labelEn} launches an unstoppable goal!`,
          textTh: enforceThaiBilateralSpacing(
            `แอสซิสต์จากหน้าประตู! การ ${option.labelTh} เปิดทางให้แนวรุกควบไปซัดไม่เหลือ`,
          ),
        });
      } else {
        next.playerRating = Number(Math.min(10, next.playerRating + 0.45).toFixed(1));
        next.matchMoraleShift = (next.matchMoraleShift ?? 0) + 3;
        if (action === 'gk_slow_tempo_hold') {
          next.playerStamina = Math.min(100, Number((next.playerStamina + 4).toFixed(1)));
        }
        outcome = 'pass_success';
        next.ballX = targetX;
        next.ballY = safeTargetY;
        next.ballTargetX = targetX;
        next.ballTargetY = safeTargetY;
        next.refereeSignal = 'none';
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: startX,
          fromY: startY,
          targetX,
          targetY: safeTargetY,
          kind: action === 'gk_counter_launch' ? 'cross' : 'pass',
        });
        setUserAndGkPose(action === 'gk_slow_tempo_hold' ? 'catch' : 'kick', 'idle');
        next.lastAnimation = {
          type: 'pass_success',
          actionKind: 'pass',
          startX,
          startY,
          endX: targetX,
          endY: safeTargetY,
          timer: 3,
          bannerEn: action === 'gk_slow_tempo_hold' ? 'TEMPO CONTROLLED!' : 'SHARP DISTRIBUTION!',
          bannerTh: action === 'gk_slow_tempo_hold' ? 'ดึงจังหวะอยู่หมัด!' : 'เปิดบอลแม่นยำ!',
        };
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'highlight',
          textEn: `Composed play! ${option.labelEn} keeps your side calm and organized.`,
          textTh: enforceThaiBilateralSpacing(
            `อ่านเกมเยี่ยม! การ ${option.labelTh} ช่วยทีมตั้งเกมและคุมจังหวะได้ลงตัว`,
          ),
        });
      }
    } else {
      const endX = Math.min(86, Math.max(14, next.isHomeUser ? 34 : 66));
      const endY = Math.min(82, Math.max(18, 50 + rng.float(-16, 16)));
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.18).toFixed(1));
      outcome = 'miss';
      next.ballX = endX;
      next.ballY = endY;
      next.ballTargetX = endX;
      next.ballTargetY = endY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: endX,
        targetY: endY,
        kind: 'interception',
      });
      setUserAndGkPose('kick', 'idle');
      next.lastAnimation = {
        type: 'miss',
        actionKind: 'pass',
        startX,
        startY,
        endX,
        endY,
        timer: 3,
        bannerEn: 'TURNOVER!',
        bannerTh: 'โดนตัดเกม!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'highlight',
        textEn: `Tense moment! Your ${option.labelEn} is intercepted near midfield.`,
        textTh: enforceThaiBilateralSpacing(
          `หวุดหวิด! จังหวะ ${option.labelTh} โดนคู่แข่งดักตัดบอลได้กลางสนาม`,
        ),
      });
    }
  } else if (isGkAction) {
    const oppShotStartX = next.isHomeUser ? 22 : 78;
    const oppShotStartY = 50 + rng.float(-7, 7);
    if (success) {
      const isClearAction = action === 'gk_sweeper_clear' || action === 'gk_punch_clear';
      const keeperSaveX = next.isHomeUser ? 9.8 : 90.2;
      const keeperSaveY = oppShotStartY > 50 ? 55 : 45;
      const parryX = action === 'gk_sweeper_clear' ? (next.isHomeUser ? 36 : 64) : next.isHomeUser ? 22 : 78;
      const parryY = keeperSaveY < 50 ? 28 : 72;
      const physTargetX = isClearAction ? parryX : keeperSaveX;
      const physTargetY = isClearAction ? parryY : keeperSaveY;
      next.playerSaves += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 0.85).toFixed(1));
      outcome = 'saved';
      next.ballX = parryX;
      next.ballY = parryY;
      next.ballTargetX = physTargetX;
      next.ballTargetY = physTargetY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: oppShotStartX,
        fromY: oppShotStartY,
        targetX: physTargetX,
        targetY: physTargetY,
        kind: isClearAction ? 'clearance' : 'save_deflect',
      });
      setUserAndGkPose(
        action === 'gk_reflex_parry' || action === 'gk_claim_catch' || action === 'gk_box_assign'
          ? 'catch'
          : action === 'gk_sweeper_clear'
            ? 'kick'
            : 'dive',
        'idle',
      );
      next.lastAnimation = {
        type: 'saved',
        actionKind: 'save',
        startX: oppShotStartX,
        startY: oppShotStartY,
        endX: parryX,
        endY: parryY,
        timer: 4,
        bannerEn: action === 'gk_sweeper_clear' ? 'SWEEPER CLEAR!' : 'SUPER SAVE!',
        bannerTh: enforceThaiBilateralSpacing(
          action === 'gk_sweeper_clear' ? 'สวีปเปอร์เคลียร์เด็ดขาด!' : 'ซูเปอร์เซฟ!',
        ),
      };
      heroicCutIn = {
        id: `hero_${hl.id}`,
        kind: 'player_save',
        minute: hl.minute,
        bannerEn: action === 'gk_sweeper_clear' ? 'SWEEPER HERO!' : 'SUPER SAVE!!!',
        bannerTh: enforceThaiBilateralSpacing(
          action === 'gk_sweeper_clear' ? 'สวีปเปอร์คีปเปอร์สุดยอด!' : 'ซูเปอร์เซฟช่วยทีม!!!',
        ),
        subtitleEn: `Heroic ${option.labelEn} keeps the ball out of the net!`,
        subtitleTh: enforceThaiBilateralSpacing(`จังหวะ ${option.labelTh} ปฏิเสธประตูคู่แข่งได้อย่างสุดยอด`),
        actionLabelEn: option.labelEn,
        actionLabelTh: option.labelTh,
        isUserHero: true,
      };
      next.pendingHeroicCutIn = heroicCutIn;
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'save',
        textEn: `SUPER SAVE! Command and reflexes with ${option.labelEn} deny a certain goal!`,
        textTh: enforceThaiBilateralSpacing(
          `ซูเปอร์เซฟ! คุณใช้ ${option.labelTh} ปฏิเสธจังหวะอันตรายได้อย่างเหลือเชื่อ`,
        ),
      });
    } else {
      if (next.isHomeUser) next.awayGoals += 1;
      else next.homeGoals += 1;
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.45).toFixed(1));
      outcome = 'miss';
      next.ballX = defendX;
      next.ballY = 50;
      next.ballTargetX = defendX;
      next.ballTargetY = 50;
      next.refereeSignal = 'goal';
      next.goalCelebrationTicks = 3;
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: oppShotStartX,
        fromY: oppShotStartY,
        targetX: defendX,
        targetY: 50,
        kind: 'goal_net',
      });
      setUserAndGkPose('dive', 'idle');
      next.lastAnimation = {
        type: 'goal',
        actionKind: 'power',
        startX: oppShotStartX,
        startY: oppShotStartY,
        endX: defendX,
        endY: 50,
        timer: 4,
        bannerEn: 'CONCEDED!',
        bannerTh: 'เสียประตู!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'goal',
        textEn: `No chance! The strike beats your ${option.labelEn} into the corner.`,
        textTh: enforceThaiBilateralSpacing(
          `สุดมือจะคว้า! ลูกยิงพุ่งผ่านการ ${option.labelTh} เข้าไปเสียบมุม`,
        ),
      });
    }
  } else if (isPsychOrTacticalAction) {
    // Psychological, Isolation, Trash-Talk, Captaincy, Exhaustion & GK Mind-Game Actions
    const isCardRiskAction = action === 'fire_back_trash' || action === 'argue_referee';
    const gotCard = isCardRiskAction && rng.chance(success ? 0.25 : 0.65);

    if (action === 'channel_pressing' || action === 'track_back_defend' || action === 'gamble_counter') {
      next.playerStamina = Math.max(8, Number((next.playerStamina - 5).toFixed(1)));
    } else if (action === 'signal_bench') {
      next.playerStamina = Math.min(100, Number((next.playerStamina + 7).toFixed(1)));
    }

    if (action === 'drop_demand_ball' || action === 'drift_opposite_flank' || action === 'rally_teammates') {
      next.touchesWithoutBallStreak = 0;
      if (success) {
        next.teammatePassBoost = Number(Math.min(0.3, (next.teammatePassBoost ?? 0) + 0.08).toFixed(3));
      }
    }

    if (gotCard) {
      next.yellowCards += 1;
      if (next.yellowCards >= 2) next.redCarded = true;
      outcome = 'foul_card';
      next.ballX = startX;
      next.ballY = startY;
      next.ballTargetX = startX;
      next.ballTargetY = startY;
      next.refereeSignal = next.redCarded ? 'red' : 'yellow';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: startX,
        targetY: startY,
        kind: 'set_piece',
      });
      next.playerRating = Number(Math.max(4.5, next.playerRating - (next.redCarded ? 1.4 : 0.25)).toFixed(1));
      next.matchMoraleShift = (next.matchMoraleShift ?? 0) - 3;
      next.lastAnimation = {
        type: 'foul_card',
        actionKind: 'foul',
        startX,
        startY,
        endX: startX,
        endY: startY,
        timer: 3,
        bannerEn: next.redCarded ? 'RED CARD!' : 'BOOKED!',
        bannerTh: next.redCarded ? 'ใบแดงไล่ออก!' : 'โดนใบเหลือง!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'card',
        textEn: next.redCarded
          ? 'Second yellow for dissent! You are sent off!'
          : `The referee shows a yellow card during the heated ${option.labelEn}!`,
        textTh: enforceThaiBilateralSpacing(
          next.redCarded
            ? 'ใบเหลืองที่ 2 จากการโต้เถียง! โดนไล่ออกจากสนามทันที'
            : `ผู้ตัดสินควักใบเหลืองเตือนหลังจังหวะ ${option.labelTh}`,
        ),
      });
    } else if (success) {
      const scoredBreakthrough =
        (action === 'gamble_counter' || action === 'stay_patient_shoulder' || action === 'sell_contact_ref') &&
        rng.chance(action === 'gamble_counter' ? 0.56 : 0.34);

      if (scoredBreakthrough) {
        next.playerGoals += 1;
        if (next.isHomeUser) next.homeGoals += 1;
        else next.awayGoals += 1;
        next.playerRating = Number(Math.min(10, next.playerRating + 1.0).toFixed(1));
        next.matchMoraleShift = (next.matchMoraleShift ?? 0) + 6;
        outcome = 'goal';
        next.ballX = attackX;
        next.ballY = 50;
        next.ballTargetX = attackX;
        next.ballTargetY = 50;
        next.refereeSignal = 'goal';
        next.goalCelebrationTicks = 3;
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: startX,
          fromY: startY,
          targetX: attackX,
          targetY: 50,
          kind: 'goal_net',
        });
        setUserAndGkPose('shoot', 'dive');
        next.lastAnimation = {
          type: 'goal',
          actionKind: 'power',
          startX,
          startY,
          endX: attackX,
          endY: 50,
          timer: 4,
          bannerEn: 'CLUTCH GOAL!!',
          bannerTh: enforceThaiBilateralSpacing('ยิงปิดบัญชี!!'),
        };
        heroicCutIn = {
          id: `hero_${hl.id}`,
          kind: 'player_goal',
          minute: hl.minute,
          bannerEn: 'CLUTCH GOAL!!!',
          bannerTh: enforceThaiBilateralSpacing('ประตูปลดล็อกสุดเด็ดขาด!!!'),
          subtitleEn: `${option.labelEn} turns the tide and hits the back of the net!`,
          subtitleTh: enforceThaiBilateralSpacing(`การตัดสินใจ ${option.labelTh} พลิกเกมเป็นประตูสำคัญทันที`),
          actionLabelEn: option.labelEn,
          actionLabelTh: option.labelTh,
          isUserHero: true,
        };
        next.pendingHeroicCutIn = heroicCutIn;
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'goal',
          textEn: `ICE IN THE VEINS! ${option.labelEn} unlocks a dramatic breakthrough goal!`,
          textTh: enforceThaiBilateralSpacing(
            `เด็ดขาดสุดขีด! จังหวะ ${option.labelTh} นำมาซึ่งประตูสำคัญของเกมนี้`,
          ),
        });
      } else if (action === 'organize_wall' || action === 'bluff_penalty_taker') {
        const parryX = next.isHomeUser ? 14 : 86;
        const parryY = rng.chance(0.5) ? 38 : 62;
        const shotFromX = next.isHomeUser ? 23 : 77;
        next.playerSaves += 1;
        next.playerRating = Number(Math.min(10, next.playerRating + 0.6).toFixed(1));
        next.matchMoraleShift = (next.matchMoraleShift ?? 0) + 4;
        outcome = 'saved';
        next.ballX = parryX;
        next.ballY = parryY;
        next.ballTargetX = parryX;
        next.ballTargetY = parryY;
        next.refereeSignal = 'none';
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: shotFromX,
          fromY: 50,
          targetX: parryX,
          targetY: parryY,
          kind: 'save_deflect',
        });
        next.lastAnimation = {
          type: 'saved',
          actionKind: 'save',
          startX: shotFromX,
          startY: 50,
          endX: parryX,
          endY: parryY,
          timer: 3,
          bannerEn: 'BOX COMMANDED!',
          bannerTh: 'สั่งการอยู่หมัด!',
        };
        setUserAndGkPose('catch', 'idle');
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'save',
          textEn: `Masterful box command! Your ${option.labelEn} neutralizes the danger.`,
          textTh: enforceThaiBilateralSpacing(
            `อ่านเกมเฉียบขาด! การ ${option.labelTh} ช่วยป้องกันลูกนิ่งได้อย่างยอดเยี่ยม`,
          ),
        });
      } else {
        const endX = Math.min(86, Math.max(14, startX + (next.isHomeUser ? 10 : -10)));
        const endY = Math.min(84, Math.max(16, action === 'drift_opposite_flank' ? (startY < 50 ? 78 : 22) : startY));
        next.playerRating = Number(Math.min(10, next.playerRating + 0.45).toFixed(1));
        next.matchMoraleShift = (next.matchMoraleShift ?? 0) + 4;
        next.psychologicalTagEn = option.labelEn;
        next.psychologicalTagTh = option.labelTh;
        outcome = action === 'track_back_defend' ? 'tackle_won' : 'pass_success';
        if (action === 'track_back_defend') {
          next.playerTacklesWon += 1;
        } else {
          next.playerKeyPasses += 1;
        }
        next.ballX = endX;
        next.ballY = endY;
        next.ballTargetX = endX;
        next.ballTargetY = endY;
        next.ballPhysics = buildBallPhysics({
          prevSeq,
          fromX: startX,
          fromY: startY,
          targetX: endX,
          targetY: endY,
          kind: 'pass',
        });
        setUserAndGkPose(action === 'track_back_defend' ? 'slide' : 'pass', 'idle');
        next.lastAnimation = {
          type: outcome,
          actionKind: action === 'track_back_defend' ? 'tackle' : 'pass',
          startX,
          startY,
          endX,
          endY,
          timer: 3,
          bannerEn: action === 'track_back_defend' ? 'LOCKED DOWN!' : 'MENTAL EDGE!',
          bannerTh: action === 'track_back_defend' ? 'ปิดเกมรับอยู่หมัด!' : 'คุมเกมอยู่หมัด!',
        };
        next.commentary.unshift({
          id: `c_hl_${hl.minute}`,
          minute: hl.minute,
          type: 'highlight',
          textEn: `Smart adjustment! ${option.labelEn} lifts team composure and rhythm.`,
          textTh: enforceThaiBilateralSpacing(
            `ปรับจังหวะได้เยี่ยม! ${option.labelTh} ช่วยยกระดับสมาธิและเกมของทีมทันที`,
          ),
        });
      }
    } else {
      const endX = Math.min(86, Math.max(14, startX + (next.isHomeUser ? 8 : -8)));
      const endY = Math.min(82, Math.max(18, startY + rng.float(-10, 10)));
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.2).toFixed(1));
      next.matchMoraleShift = (next.matchMoraleShift ?? 0) - 2;
      outcome = 'miss';
      next.ballX = endX;
      next.ballY = endY;
      next.ballTargetX = endX;
      next.ballTargetY = endY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: endX,
        targetY: endY,
        kind: 'interception',
      });
      next.lastAnimation = {
        type: 'miss',
        actionKind: 'pass',
        startX,
        startY,
        endX,
        endY,
        timer: 3,
        bannerEn: 'FRUSTRATED!',
        bannerTh: 'เสียจังหวะ!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'highlight',
        textEn: `${option.labelEn} fails to break the deadlock as opponents hold firm.`,
        textTh: enforceThaiBilateralSpacing(
          `จังหวะ ${option.labelTh} ยังเจาะไม่เข้า คู่แข่งคุมโซนรับมือได้อย่างเหนียวแน่น`,
        ),
      });
    }
  } else {
    // Defensive actions (including last_ditch_tactical_foul & position-authentic defender decisions)
    const cardRisk =
      action === 'tactical_foul' || action === 'last_ditch_tactical_foul'
        ? 0.85
        : action === 'sliding_intercept' && !success
          ? 0.42
          : action === 'def_jockey_wide' ||
              action === 'def_hold_offside_line' ||
              action === 'def_zonal_clear' ||
              action === 'def_clear_long'
            ? 0.02
            : 0.08;
    const gotCard = rng.chance(cardRisk);
    if (gotCard) {
      next.yellowCards += 1;
      if (next.yellowCards >= 2) {
        next.redCarded = true;
      }
      outcome = 'foul_card';
      next.ballX = startX;
      next.ballY = startY;
      next.ballTargetX = startX;
      next.ballTargetY = startY;
      next.refereeSignal = next.redCarded ? 'red' : 'yellow';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: startX,
        targetY: startY,
        kind: 'set_piece',
      });
      setUserAndGkPose('slide', 'idle');
      next.playerRating = Number(Math.max(4.5, next.playerRating - (next.redCarded ? 1.5 : 0.3)).toFixed(1));
      next.lastAnimation = {
        type: 'foul_card',
        actionKind: 'foul',
        startX,
        startY,
        endX: startX,
        endY: startY,
        timer: 3,
        bannerEn: next.redCarded ? 'RED CARD!' : 'YELLOW CARD!',
        bannerTh: next.redCarded ? 'ใบแดงไล่ออก!' : 'ใบเหลือง!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'card',
        textEn: next.redCarded
          ? 'SECOND YELLOW — RED CARD! You are sent off!'
          : `Yellow card shown after your ${option.labelEn}, though you halted the attack.`,
        textTh: enforceThaiBilateralSpacing(
          next.redCarded
            ? 'ใบเหลืองที่ 2 เป็นใบแดงไล่ออกจากสนามทันที!'
            : `ผู้ตัดสินควักใบเหลืองจากจังหวะ ${option.labelTh} แต่สามารถหยุดเกมรุกคู่แข่งได้`,
        ),
      });
    } else if (success) {
      const clearDist = action === 'def_clear_long' ? 28 : 16;
      const clearX = Math.min(88, Math.max(12, startX + (next.isHomeUser ? clearDist : -clearDist)));
      const clearY = Math.min(
        85,
        Math.max(15, action === 'def_jockey_wide' ? (startY < 50 ? 18 : 82) : startY + rng.float(-10, 10)),
      );
      next.playerTacklesWon += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 0.65).toFixed(1));
      outcome = 'tackle_won';
      next.ballX = clearX;
      next.ballY = clearY;
      next.ballTargetX = clearX;
      next.ballTargetY = clearY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: startX,
        fromY: startY,
        targetX: clearX,
        targetY: clearY,
        kind: 'clearance',
      });
      setUserAndGkPose(
        action === 'aerial_clear' || action === 'def_zonal_clear'
          ? 'header'
          : action === 'def_clear_long'
            ? 'kick'
            : action === 'def_sprint_cover' || action === 'def_jockey_wide' || action === 'def_hold_offside_line'
              ? 'run'
              : 'slide',
        'idle',
      );
      next.lastAnimation = {
        type: 'tackle_won',
        actionKind: 'tackle',
        startX,
        startY,
        endX: clearX,
        endY: clearY,
        timer: 3,
        bannerEn: action === 'def_hold_offside_line' || action === 'offside_trap' ? 'OFFSIDE TRAP!' : 'CLEAN STOP!',
        bannerTh: action === 'def_hold_offside_line' || action === 'offside_trap' ? 'เช็กไลน์ล้ำหน้าสำเร็จ!' : 'สกัดเด็ดขาด!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'highlight',
        textEn: `Crucial intervention! Your ${option.labelEn} shuts down a dangerous break.`,
        textTh: enforceThaiBilateralSpacing(
          `สกัดได้เด็ดขาด! จังหวะ ${option.labelTh} ช่วยทีมรอดพ้นจากสถานการณ์อันตราย`,
        ),
      });
    } else {
      const oppStrikeX = next.isHomeUser ? 24 : 76;
      const oppStrikeY = 50 + rng.float(-6, 6);
      if (next.isHomeUser) next.awayGoals += 1;
      else next.homeGoals += 1;
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.5).toFixed(1));
      outcome = 'miss';
      next.ballX = defendX;
      next.ballY = 50;
      next.ballTargetX = defendX;
      next.ballTargetY = 50;
      next.refereeSignal = 'goal';
      next.goalCelebrationTicks = 3;
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: oppStrikeX,
        fromY: oppStrikeY,
        targetX: defendX,
        targetY: 50,
        kind: 'goal_net',
      });
      setUserAndGkPose('slide', 'idle');
      next.lastAnimation = {
        type: 'goal',
        actionKind: 'power',
        startX: oppStrikeX,
        startY: oppStrikeY,
        endX: defendX,
        endY: 50,
        timer: 4,
        bannerEn: 'BREACHED!',
        bannerTh: 'แนวรับแตก!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'goal',
        textEn: `Skipped past! Opponent slips around your ${option.labelEn} and scores.`,
        textTh: enforceThaiBilateralSpacing(
          `พลาดจังหวะ! คู่แข่งแตะหลบการ ${option.labelTh} แล้วซัดเข้าไปไม่เหลือ`,
        ),
      });
    }
  }

  // Update live Match Momentum Tug-of-War based on highlight outcome
  const userMomSign = next.isHomeUser ? 1 : -1;
  const userScored =
    outcome === 'goal' &&
    ((next.isHomeUser && next.homeGoals > session.homeGoals) ||
      (!next.isHomeUser && next.awayGoals > session.awayGoals));
  const oppScored =
    outcome === 'goal' ||
    next.homeGoals !== session.homeGoals ||
    next.awayGoals !== session.awayGoals
      ? !userScored &&
        (next.homeGoals > session.homeGoals || next.awayGoals > session.awayGoals)
      : false;
  const momDelta = userScored
    ? 14 * userMomSign
    : oppScored
      ? -14 * userMomSign
      : outcome === 'saved'
        ? (isGkAction ? 10 : 3) * userMomSign
        : outcome === 'tackle_won'
          ? 7 * userMomSign
          : outcome === 'pass_success'
            ? 5 * userMomSign
            : outcome === 'foul_card'
              ? -6 * userMomSign
              : -4 * userMomSign;
  const prevMom = Number.isFinite(next.momentumHome) ? (next.momentumHome ?? 50) : 50;
  next.momentumHome = Math.round(Math.min(90, Math.max(10, prevMom + momDelta)));

  const dtSideHl = getDreamTeamSideInSession(next.homeClub, next.awayClub);
  if (dtSideHl) {
    const banterCtx =
      outcome === 'goal'
        ? 'goal'
        : outcome === 'miss' || outcome === 'saved'
          ? 'miss_or_save'
          : 'attack';
    const bubble = pickDreamTeamBanter(hl.minute * 13 + roll, banterCtx, dtSideHl, hl.minute);
    next.activeBanterBubble = bubble;
    if (outcome === 'goal' || outcome === 'miss' || outcome === 'foul_card') {
      next.commentary.unshift({
        id: `c_dt_hl_${hl.minute}_${roll}`,
        minute: hl.minute,
        type: 'info',
        textEn: `[${bubble.speakerName}] ${bubble.textEn}`,
        textTh: enforceThaiBilateralSpacing(`[${bubble.speakerName}] ${bubble.textTh}`),
      });
    }
  }

  if (sigOpt) {
    if (next.ballPhysics) {
      next.ballPhysics = { ...next.ballPhysics, elementalFx: sigOpt.cutInEffectType };
    }
    if (next.lastAnimation) {
      next.lastAnimation = { ...next.lastAnimation, elementalFx: sigOpt.cutInEffectType };
    }
    const sigSuccessOutcome =
      outcome === 'goal' ||
      outcome === 'tackle_won' ||
      outcome === 'pass_success' ||
      (outcome === 'saved' && isGkAction);
    const sigBannerEn =
      outcome === 'goal'
        ? `${sigOpt.nameEn.toUpperCase()} — GOAL!`
        : outcome === 'tackle_won'
          ? `${sigOpt.nameEn.toUpperCase()} — STOLEN!`
          : outcome === 'pass_success'
            ? `${sigOpt.nameEn.toUpperCase()} — UNLOCKED!`
            : outcome === 'saved' && isGkAction
              ? `${sigOpt.nameEn.toUpperCase()} — DENIED!`
              : `${sigOpt.nameEn.toUpperCase()} — SO CLOSE!`;
    const sigBannerTh = enforceThaiBilateralSpacing(
      outcome === 'goal'
        ? `${sigOpt.nameTh} — เข้าประตู!`
        : outcome === 'tackle_won'
          ? `${sigOpt.nameTh} — แย่งบอลสำเร็จ!`
          : outcome === 'pass_success'
            ? `${sigOpt.nameTh} — ฉีกแนวรับ!`
            : outcome === 'saved' && isGkAction
              ? `${sigOpt.nameTh} — เซฟมหัศจรรย์!`
              : `${sigOpt.nameTh} — หวุดหวิด!`,
    );
    const sigSubEn = sigSuccessOutcome
      ? `Signature Move Unleashed! ${sigOpt.descriptionEn}`
      : `Electric Signature Flash! ${sigOpt.nameEn} pushed the opponent to the edge!`;
    const sigSubTh = enforceThaiBilateralSpacing(
      sigSuccessOutcome
        ? `ปลดปล่อยท่าไม้ตาย! ${sigOpt.descriptionTh}`
        : `จังหวะท่าไม้ตายสุดระทึก! ${sigOpt.nameTh} บีบคู่แข่งจนแทบเอาไม่อยู่`,
    );
    heroicCutIn = {
      id: `hero_sig_${hl.id}_${sigOpt.moveId}`,
      kind: 'signature_move',
      minute: hl.minute,
      bannerEn: sigBannerEn,
      bannerTh: sigBannerTh,
      subtitleEn: sigSubEn,
      subtitleTh: sigSubTh,
      actionLabelEn: sigOpt.nameEn,
      actionLabelTh: sigOpt.nameTh,
      isUserHero: true,
      durationMs: 1100,
      cutInEffectType: sigOpt.cutInEffectType,
      sfxProfile: sigOpt.sfxProfile,
      signatureMoveId: sigOpt.moveId,
      signatureOutcome: outcome,
      rarity: sigOpt.rarity,
    };
    next.pendingHeroicCutIn = heroicCutIn;
    next.commentary.unshift({
      id: `c_sig_${hl.minute}_${sigOpt.moveId}`,
      minute: hl.minute,
      type: 'highlight',
      textEn: `[SIGNATURE MOVE] ${sigOpt.nameEn}! ${sigSubEn}`,
      textTh: enforceThaiBilateralSpacing(`[ท่าไม้ตาย] ${sigOpt.nameTh}! ${sigSubTh}`),
    });
  }

  next.commentary = next.commentary.slice(0, 45);

  return { nextSession: next, outcome, heroicCutIn };
}
