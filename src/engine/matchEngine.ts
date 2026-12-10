import { computeTalentModifiers } from '../data/birthTalentsCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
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
  MatchSession,
  MatchWeather,
  PitchPlayerEntity,
  PlayerRole,
  PlayerState,
} from './types';
import { ROLE_TO_GROUP } from './worldGen';
import {
  buildOppositionScoutingReport,
  evaluatePrecisionTiming,
  generateHighlightTacticalCue,
  getOffBallCommandImpact,
  getPreMatchAndHalftimeOddsDelta,
} from './matchTacticsEngine';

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

export function createMatchSession(params: {
  fixture: Fixture;
  homeClub: Club;
  awayClub: Club;
  player: PlayerState;
  seed: string;
}): MatchSession {
  const { fixture, homeClub, awayClub, player, seed } = params;
  const rng = createRng(`MATCH::${seed}::${fixture.id}`);
  const isHomeUser = fixture.isNationalTeam
    ? fixture.homeClubId === `nat_${player.birth.nationId}`
    : fixture.homeClubId === player.contract.clubId;
  const weathers: MatchWeather[] = ['clear', 'rain', 'wind', 'night', 'snow'];
  const weather = rng.weightedPick([
    { item: weathers[0]!, weight: 46 },
    { item: weathers[1]!, weight: 22 },
    { item: weathers[2]!, weight: 14 },
    { item: weathers[3]!, weight: 14 },
    { item: weathers[4]!, weight: 4 },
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
  const scoutingReport = buildOppositionScoutingReport(oppClubObj);
  const defaultOffBall =
    player.primaryRole === 'GK'
      ? 'hold_conserve'
      : player.primaryRole === 'CDM' || player.primaryRole === 'CM'
        ? 'drop_deep'
        : 'make_run';

  return {
    fixture,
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
    lastAnimation: null,
    commentary: [
      {
        id: 'c_pre',
        minute: 0,
        type: 'info',
        textEn: `${derbyPrefixEn}${homeClub.name} vs ${awayClub.name} at ${homeClub.stadiumName} (${homeClub.stadiumCapacity.toLocaleString()} seats). Teams line up for kickoff!`,
        textTh: enforceThaiBilateralSpacing(
          `${derbyPrefixTh}${homeNameTh} พบกับ ${awayNameTh} ที่สนาม ${stadiumNameTh} ความจุ ${homeClub.stadiumCapacity.toLocaleString()} ที่นั่ง ทั้ง 2 ฝั่งพร้อมลงสนามแล้ว`,
        ),
      },
    ],
    highlightsRemaining: highlightMinutes,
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
  const rng = createRng(`HL::${session.fixture.id}::${minute}::${player.ovr}`);
  const group = ROLE_TO_GROUP[player.primaryRole];
  const attrs = player.attributes;
  const traits = new Set(player.equippedTraits);
  const pressure = rng.int(12, 48);

  const scenariosByGroup: Record<typeof group, HighlightScenarioType[]> = {
    FWD: ['one_on_one', 'edge_of_box', 'wing_cross', 'free_kick', 'penalty_kick'],
    AM: ['edge_of_box', 'midfield_break', 'one_on_one', 'free_kick', 'wing_cross'],
    CM: ['midfield_break', 'edge_of_box', 'free_kick', 'last_man_defense'],
    DM: ['midfield_break', 'last_man_defense', 'aerial_corner', 'edge_of_box'],
    DEF: ['last_man_defense', 'aerial_corner', 'midfield_break'],
    GK: ['gk_one_on_one', 'gk_penalty_faceoff', 'aerial_corner'],
  };

  const scenario = rng.pick(scenariosByGroup[group]);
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
      scenario === 'free_kick' ||
      scenario === 'penalty_kick' ||
      scenario === 'aerial_corner' ||
      scenario === 'gk_penalty_faceoff';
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

  if (scenario === 'edge_of_box' || scenario === 'free_kick' || scenario === 'penalty_kick') {
    const isSetPiece = scenario === 'free_kick' || scenario === 'penalty_kick';
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn:
        scenario === 'penalty_kick'
          ? 'Penalty Spot Showdown!'
          : scenario === 'free_kick'
            ? 'Dangerous Free Kick (22m)'
            : 'Window at the Edge of the Box',
      titleTh: enforceThaiBilateralSpacing(
        scenario === 'penalty_kick'
          ? 'ดวลจุดโทษชี้เป็นชี้ตาย!'
          : scenario === 'free_kick'
            ? 'ฟรีคิกอันตรายระยะ 22 เมตร'
            : 'โอกาสทองหน้ากรอบเขตโทษ',
      ),
      promptEn: isSetPiece
        ? `The stadium holds its breath as you step over the ball against ${oppName}.`
        : `Space opens up 20 yards from ${oppName}'s goal with defenders closing fast.`,
      promptTh: enforceThaiBilateralSpacing(
        isSetPiece
          ? `ทั้งสนามเงียบกริบขณะคุณวางบอลเตรียมสังหารลูกนิ่งใส่ ${oppName}`
          : `ช่องยิงเปิดกว้างระยะ 20 หลาหน้าประตู ${oppName} ขณะกองหลังกำลังบีบเข้ามา`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          isSetPiece ? 'knuckle_free_kick' : 'long_strike',
          isSetPiece ? 'Knuckleball Dip Over the Wall' : 'Curled Long-Range Strike',
          isSetPiece ? 'ปั่นฟรีคิกลูกส่ายข้ามกำแพง' : 'ส่องไกลนอกกรอบสุดแรง',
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

  if (scenario === 'gk_one_on_one' || scenario === 'gk_penalty_faceoff') {
    const isPen = scenario === 'gk_penalty_faceoff';
    return {
      id: `hl_${minute}`,
      minute,
      scenario,
      titleEn: isPen ? 'Save the Penalty Kick!' : 'Last Line of Defense: GK 1v1!',
      titleTh: enforceThaiBilateralSpacing(
        isPen ? 'เซฟจุดโทษช่วยทีม!' : 'ด่านสุดท้าย: ผู้รักษาประตูดวลเดี่ยว!',
      ),
      promptEn: `${oppName}'s striker winds up from close range. Read their hips and react!`,
      promptTh: enforceThaiBilateralSpacing(
        `กองหน้าของ ${oppName} ง้างเท้าระยะเผาขน จับจังหวะให้ดีแล้วตัดสินใจทันที`,
      ),
      defenderPressure: pressure,
      tacticalCue,
      options: [
        opt(
          'gk_dive_left',
          'Explosive Dive Left',
          'พุ่งปัดสุดตัวไปทางซ้าย',
          'Commit hard toward the bottom-left corner.',
          'เทตัวพุ่งสุดแขนไปทางมุมซ้ายล่าง',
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
          'Explosive Dive Right',
          'พุ่งปัดสุดตัวไปทางขวา',
          'Read the open hip angle and dive right.',
          'อ่านเหลี่ยมเท้าแล้วพุ่งสุดตัวไปทางมุมขวา',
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
        opt(
          'gk_rush_out',
          'Spread Body & Rush Off the Line',
          'พุ่งออกมาปิดมุมลดพื้นที่ยิง',
          'Narrow the shooting angle aggressively.',
          'กล้าออกมาบล็อกจังหวะยิงเพื่อลดมุมเปิดของกองหน้า',
          calcOptionOdds(
            56,
            (attrs.positioning + attrs.reflexes) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.7,
            session.weather,
            traits.has('box_wall'),
          ),
          'medium',
        ),
        opt(
          'gk_reflex_parry',
          'Hold Ground & Reflex Parry',
          'ยืนปักหลักรอปฏิกิริยาเซฟ',
          'Wait until the final millisecond before reacting.',
          'นิ่งรอจังหวะง้างเท้าแล้วใช้ปฏิกิริยาปัดบอลทิ้ง',
          calcOptionOdds(
            60,
            (attrs.handling + attrs.composure) / 2,
            session.playerStamina,
            player.morale,
            pressure * 0.65,
            session.weather,
            traits.has('box_wall'),
          ),
          'low',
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

  // Move ball & players dynamically on the 2D pitch
  const homeAttackStr =
    (next.homeClub.attackRating + next.homeClub.midfieldRating) / 2 +
    (next.isHomeUser && next.mentality === 'attacking' ? 4 : 0) +
    (next.isHomeUser ? offBallImpact.attackBonus : 0);
  const awayAttackStr =
    (next.awayClub.attackRating + next.awayClub.midfieldRating) / 2 +
    (!next.isHomeUser && next.mentality === 'attacking' ? 4 : 0) +
    (!next.isHomeUser ? offBallImpact.attackBonus : 0);

  const homeShare = Math.round(
    Math.min(68, Math.max(32, 50 + (homeAttackStr - awayAttackStr) * 0.7 + rng.int(-4, 4))),
  );
  const basePoss = Number.isFinite(next.possessionHome) ? next.possessionHome : 50;
  next.possessionHome = Math.min(85, Math.max(15, Math.round((basePoss * 3 + homeShare) / 4)));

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
        const basePool = ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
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
      const basePool = ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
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
    const isHighlightMinute = !next.redCarded && next.highlightsRemaining.includes(nextMinute);
    const userEnt = next.entities.find((e) => e.isUser);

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
      const basePool = ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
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

      if (ent.isUser) {
        const mentalityShift =
          next.mentality === 'attacking' ? dir * 10 : next.mentality === 'defensive' ? -dir * 8 : 0;
        const cmdShift = ent.role === 'GK' ? 0 : offBallImpact.shiftX;
        tx += mentalityShift + cmdShift;
        if (next.offBallCommand === 'high_press' && ent.role !== 'GK' && !isTeamInPossession) {
          tx = tx * 0.55 + next.ballX * 0.45;
          ty = ty * 0.55 + next.ballY * 0.45;
        }
      }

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

    // Background AI goal probabilities gated to attacking zone for continuous ball travel
    const homeGoalChance =
      next.ballX >= 64
        ? 0.026 + (next.homeClub.attackRating - next.awayClub.defenseRating) * 0.001
        : 0;
    const awayGoalChance =
      next.ballX <= 36
        ? 0.025 + (next.awayClub.attackRating - next.homeClub.defenseRating) * 0.001
        : 0;

    if (!isHighlightMinute) {
      if (homeGoalChance > 0 && rng.chance(Math.max(0.006, homeGoalChance))) {
        const shooter = next.entities.find((e) => e.id === next.carrierId);
        const sx = shooter ? shooter.x : next.ballX;
        const sy = shooter ? shooter.y : next.ballY;
        const goalY = 47 + rng.float(0, 6);
        next.homeGoals += 1;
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

  // Check highlight trigger
  if (!next.redCarded && next.highlightsRemaining.includes(nextMinute)) {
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

    next.commentary.unshift({
      id: 'c_ft',
      minute: nextMinute,
      type: 'info',
      textEn: `FULL TIME! Final score: ${next.homeClub.name} ${next.homeGoals} - ${next.awayGoals} ${next.awayClub.name}.`,
      textTh: enforceThaiBilateralSpacing(
        `สิ้นเสียงนกหวีดยาว! จบเกม ${next.homeClub.name} ${next.homeGoals} - ${next.awayGoals} ${next.awayClub.name}`,
      ),
    });
  }

  return next;
}

export function resolveHighlightChoice(
  session: MatchSession,
  action: HighlightActionType,
  seed: string,
  timingCursor?: number,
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
  const option = hl.options.find((o) => o.action === action) ?? hl.options[0];
  if (!option) {
    return {
      nextSession: { ...session, phase: 'playing', activeHighlight: null, pendingHeroicCutIn: null },
      outcome: 'pass_success',
      heroicCutIn: null,
    };
  }
  const timingResult = evaluatePrecisionTiming(timingCursor);
  const effectiveOdds =
    option.successOdds >= 100
      ? 100
      : option.successOdds <= 0
        ? 0
        : Math.min(98, Math.max(5, option.successOdds + timingResult.oddsDelta));

  const rng = createRng(`RES::${seed}::${hl.id}::${action}`);
  const roll = rng.int(1, 100);
  const success = roll <= effectiveOdds;

  const next: MatchSession = {
    ...session,
    phase: 'playing',
    activeHighlight: null,
    pendingHeroicCutIn: null,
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
    action === 'chip_shot'
      ? 'chip'
      : action === 'finesse_shot' || action === 'knuckle_free_kick'
        ? 'finesse'
        : action === 'power_shot' || action === 'long_strike' || action === 'first_time_volley'
          ? 'power'
          : action === 'gk_dive_left' ||
              action === 'gk_dive_right' ||
              action === 'gk_rush_out' ||
              action === 'gk_reflex_parry'
            ? 'save'
            : action === 'tactical_foul'
              ? 'foul'
              : action === 'standing_tackle' ||
                  action === 'sliding_intercept' ||
                  action === 'aerial_clear'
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
    action === 'first_time_volley' ||
    action === 'long_strike';

  const isPassAction =
    action === 'layoff_pass' ||
    action === 'through_ball' ||
    action === 'switch_flank' ||
    action === 'skill_dribble' ||
    action === 'draw_foul';

  const isGkAction =
    action === 'gk_dive_left' ||
    action === 'gk_dive_right' ||
    action === 'gk_rush_out' ||
    action === 'gk_reflex_parry';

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
      setUserAndGkPose('shoot', 'dive');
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
      const onTarget = rng.chance(0.58);
      const hitPost = onTarget && rng.chance(0.38);
      if (onTarget) next.playerShotsOnTarget += 1;
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.1).toFixed(1));
      outcome = onTarget ? 'saved' : 'miss';
      const postY = rng.chance(0.5) ? 39.5 : 60.5;
      const endX = hitPost
        ? next.isHomeUser
          ? 86
          : 14
        : onTarget
          ? next.isHomeUser
            ? 88
            : 12
          : next.isHomeUser
            ? 97
            : 3;
      const endY = hitPost
        ? postY < 50
          ? 44
          : 56
        : onTarget
          ? rng.chance(0.5)
            ? 38
            : 62
          : rng.chance(0.5)
            ? 28
            : 72;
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
        kind: hitPost
          ? 'post_rebound'
          : onTarget
            ? 'save_deflect'
            : actionKind === 'chip'
              ? 'chip'
              : actionKind === 'finesse'
                ? 'shot_finesse'
                : 'shot_power',
        spin: actionKind === 'finesse' ? (startY > 50 ? -1.8 : 1.8) : 0,
      });
      setUserAndGkPose('shoot', hitPost ? 'dive' : onTarget ? 'dive' : 'crouch');
      next.lastAnimation = {
        type: outcome,
        actionKind,
        startX,
        startY,
        endX,
        endY,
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
      const converted = rng.chance(action === 'layoff_pass' ? 0.72 : 0.48);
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
  } else if (isGkAction) {
    const oppShotStartX = next.isHomeUser ? 22 : 78;
    const oppShotStartY = 50 + rng.float(-7, 7);
    if (success) {
      const parryX = next.isHomeUser ? 14 : 86;
      const parryY = rng.chance(0.5) ? 35 : 65;
      next.playerSaves += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 0.85).toFixed(1));
      outcome = 'saved';
      next.ballX = parryX;
      next.ballY = parryY;
      next.ballTargetX = parryX;
      next.ballTargetY = parryY;
      next.refereeSignal = 'none';
      next.ballPhysics = buildBallPhysics({
        prevSeq,
        fromX: oppShotStartX,
        fromY: oppShotStartY,
        targetX: parryX,
        targetY: parryY,
        kind: 'save_deflect',
      });
      setUserAndGkPose(action === 'gk_reflex_parry' ? 'catch' : 'dive', 'idle');
      next.lastAnimation = {
        type: 'saved',
        actionKind: 'save',
        startX: oppShotStartX,
        startY: oppShotStartY,
        endX: parryX,
        endY: parryY,
        timer: 4,
        bannerEn: 'SUPER SAVE!',
        bannerTh: enforceThaiBilateralSpacing('ซูเปอร์เซฟ!'),
      };
      heroicCutIn = {
        id: `hero_${hl.id}`,
        kind: 'player_save',
        minute: hl.minute,
        bannerEn: 'SUPER SAVE!!!',
        bannerTh: enforceThaiBilateralSpacing('ซูเปอร์เซฟช่วยทีม!!!'),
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
        textEn: `SUPER SAVE! Lightning reflexes with ${option.labelEn} deny a certain goal!`,
        textTh: enforceThaiBilateralSpacing(
          `ซูเปอร์เซฟ! คุณใช้ ${option.labelTh} ปฏิเสธลูกยิงจ่อ ๆ ได้อย่างเหลือเชื่อ`,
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
  } else {
    // Defensive actions
    const cardRisk =
      action === 'tactical_foul' ? 0.82 : action === 'sliding_intercept' && !success ? 0.45 : 0.08;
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
      const clearX = Math.min(88, Math.max(12, startX + (next.isHomeUser ? 16 : -16)));
      const clearY = Math.min(85, Math.max(15, startY + rng.float(-10, 10)));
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
      setUserAndGkPose(action === 'aerial_clear' ? 'header' : 'slide', 'idle');
      next.lastAnimation = {
        type: 'tackle_won',
        actionKind: 'tackle',
        startX,
        startY,
        endX: clearX,
        endY: clearY,
        timer: 3,
        bannerEn: 'CLEAN TACKLE!',
        bannerTh: 'สกัดเด็ดขาด!',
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

  return { nextSession: next, outcome, heroicCutIn };
}
