import { enforceThaiBilateralSpacing } from '../data/i18n';
import { createRng } from './prng';
import type {
  Club,
  Fixture,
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
  const isHomeUser = fixture.homeClubId === player.contract.clubId;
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
    homeGoals: 0,
    awayGoals: 0,
    ballX: 50,
    ballY: 50,
    ballTargetX: 50,
    ballTargetY: 50,
    possessionHome: 50,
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
        textEn: `${homeClub.name} vs ${awayClub.name} at ${homeClub.stadiumName}. Teams line up for kickoff!`,
        textTh: enforceThaiBilateralSpacing(
          `${homeClub.name} พบกับ ${awayClub.name} ที่สนาม ${homeClub.stadiumName} นักเตะทั้ง 2 ฝั่งพร้อมลงสนามแล้ว`,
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
  const oppName = session.isHomeUser ? session.awayClub.name : session.homeClub.name;

  const opt = (
    action: HighlightActionType,
    labelEn: string,
    labelTh: string,
    descEn: string,
    descTh: string,
    odds: number,
    riskLevel: HighlightOption['riskLevel'],
  ): HighlightOption => ({
    action,
    labelEn,
    labelTh: enforceThaiBilateralSpacing(labelTh),
    descEn,
    descTh: enforceThaiBilateralSpacing(descTh),
    successOdds: odds,
    riskLevel,
  });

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
    entities: session.entities.map((e) => ({ ...e })),
    commentary: [...session.commentary],
    lastAnimation:
      session.lastAnimation && session.lastAnimation.timer > 1
        ? { ...session.lastAnimation, timer: session.lastAnimation.timer - 1 }
        : null,
  };

  // Update stamina & distance
  const traits = new Set(player.equippedTraits);
  const drainMult =
    (session.mentality === 'attacking' ? 1.25 : session.mentality === 'defensive' ? 0.8 : 1.0) *
    (traits.has('box_to_box') ? 0.8 : 1.0);
  const staminaDrain = (player.primaryRole === 'GK' ? 0.16 : 0.48) * drainMult;
  next.playerStamina = Math.max(8, Number((next.playerStamina - staminaDrain).toFixed(1)));
  next.distanceKm = Number(
    (next.distanceKm + (player.primaryRole === 'GK' ? 0.045 : 0.115)).toFixed(2),
  );

  // Move ball & players dynamically on the 2D pitch
  const homeAttackStr =
    (next.homeClub.attackRating + next.homeClub.midfieldRating) / 2 +
    (next.isHomeUser && next.mentality === 'attacking' ? 4 : 0);
  const awayAttackStr =
    (next.awayClub.attackRating + next.awayClub.midfieldRating) / 2 +
    (!next.isHomeUser && next.mentality === 'attacking' ? 4 : 0);

  const homeShare = Math.round(
    Math.min(68, Math.max(32, 50 + (homeAttackStr - awayAttackStr) * 0.7 + rng.int(-4, 4))),
  );
  next.possessionHome = Math.round((next.possessionHome * 3 + homeShare) / 4);

  const ballShift = rng.chance(homeShare / 100) ? rng.float(4, 18) : rng.float(-18, -4);
  next.ballX = Math.min(93, Math.max(7, next.ballX + ballShift));
  next.ballY = Math.min(88, Math.max(12, next.ballY + rng.float(-18, 18)));
  next.ballTargetX = next.ballX;
  next.ballTargetY = next.ballY;

  const ballBias = (next.ballX - 50) * 0.35;
  for (const ent of next.entities) {
    const basePool = ent.team === 'home' ? HOME_SLOTS : AWAY_SLOTS;
    const base = basePool[ent.shirtNumber - 1] ?? basePool[0]!;
    const isGk = ent.role === 'GK';
    const shift = isGk ? ballBias * 0.12 : ballBias * 0.75;
    ent.targetX = Math.min(94, Math.max(6, base.x + shift + rng.float(-4, 4)));
    ent.targetY = Math.min(90, Math.max(10, base.y + (next.ballY - 50) * 0.25 + rng.float(-5, 5)));
    ent.x = ent.x + (ent.targetX - ent.x) * 0.55;
    ent.y = ent.y + (ent.targetY - ent.y) * 0.55;
  }

  // Background AI goal probabilities (low per-minute)
  const homeGoalChance = 0.011 + (next.homeClub.attackRating - next.awayClub.defenseRating) * 0.00045;
  const awayGoalChance = 0.01 + (next.awayClub.attackRating - next.homeClub.defenseRating) * 0.00045;

  if (!next.highlightsRemaining.includes(nextMinute)) {
    if (rng.chance(Math.max(0.004, homeGoalChance))) {
      next.homeGoals += 1;
      next.commentary.unshift({
        id: `c_bg_h_${nextMinute}`,
        minute: nextMinute,
        type: 'goal',
        textEn: `GOAL! ${next.homeClub.name} strike through quick team buildup!`,
        textTh: enforceThaiBilateralSpacing(
          `GOAL! ${next.homeClub.name} ต่อบอลเฉียบคมแล้วยิงประตูขึ้นนำได้สำเร็จ`,
        ),
      });
    } else if (rng.chance(Math.max(0.004, awayGoalChance))) {
      next.awayGoals += 1;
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
    const userRating = Number(Math.min(10.0, Math.max(4.5, next.playerRating)).toFixed(1));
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
): { nextSession: MatchSession; outcome: 'goal' | 'saved' | 'miss' | 'tackle_won' | 'foul_card' | 'pass_success' } {
  const hl = session.activeHighlight;
  if (!hl) {
    return { nextSession: { ...session, phase: 'playing' }, outcome: 'pass_success' };
  }
  const option = hl.options.find((o) => o.action === action) ?? hl.options[0]!;
  const rng = createRng(`RES::${seed}::${hl.id}::${action}`);
  const roll = rng.int(1, 100);
  const success = roll <= option.successOdds;

  const next: MatchSession = {
    ...session,
    phase: 'playing',
    activeHighlight: null,
    commentary: [...session.commentary],
  };

  const attackX = next.isHomeUser ? 94 : 6;
  const defendX = next.isHomeUser ? 6 : 94;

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
      next.playerShotsOnTarget += 1;
      next.playerGoals += 1;
      if (next.isHomeUser) next.homeGoals += 1;
      else next.awayGoals += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 1.1).toFixed(1));
      outcome = 'goal';
      next.ballX = attackX;
      next.ballY = 50;
      next.lastAnimation = {
        type: 'goal',
        startX: next.isHomeUser ? 72 : 28,
        startY: 50,
        endX: attackX,
        endY: 48,
        timer: 4,
        bannerEn: 'GOAL!!',
        bannerTh: 'เข้าประตู!!',
      };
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
      const onTarget = rng.chance(0.55);
      if (onTarget) next.playerShotsOnTarget += 1;
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.1).toFixed(1));
      outcome = onTarget ? 'saved' : 'miss';
      next.lastAnimation = {
        type: outcome,
        startX: next.isHomeUser ? 72 : 28,
        startY: 50,
        endX: attackX,
        endY: onTarget ? 50 : 32,
        timer: 3,
        bannerEn: onTarget ? 'GREAT SAVE!' : 'OFF TARGET!',
        bannerTh: onTarget ? 'ติดเซฟ!' : 'หลุดกรอบ!',
      };
      next.commentary.unshift({
        id: `c_hl_${hl.minute}`,
        minute: hl.minute,
        type: 'highlight',
        textEn: onTarget
          ? `Agonizingly close! The keeper fingertips your ${option.labelEn} onto the post!`
          : `Inches wide! Your ambitious ${option.labelEn} whistles past the upright.`,
        textTh: enforceThaiBilateralSpacing(
          onTarget
            ? `เกือบได้เฮ! ผู้รักษาประตูพุ่งปัดลูก ${option.labelTh} ชนเสาอย่างหวุดหวิด`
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
        next.lastAnimation = {
          type: 'goal',
          startX: 55,
          startY: 45,
          endX: attackX,
          endY: 50,
          timer: 4,
          bannerEn: 'ASSIST & GOAL!',
          bannerTh: 'แอสซิสต์สุดสวย!',
        };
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
        next.playerRating = Number(Math.min(10, next.playerRating + 0.4).toFixed(1));
        outcome = 'pass_success';
        next.lastAnimation = {
          type: 'pass_success',
          startX: 50,
          startY: 50,
          endX: next.isHomeUser ? 78 : 22,
          endY: 44,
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
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.2).toFixed(1));
      outcome = 'miss';
      next.lastAnimation = {
        type: 'miss',
        startX: 52,
        startY: 50,
        endX: 48,
        endY: 60,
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
    if (success) {
      next.playerSaves += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 0.85).toFixed(1));
      outcome = 'saved';
      next.lastAnimation = {
        type: 'saved',
        startX: next.isHomeUser ? 24 : 76,
        startY: 50,
        endX: defendX,
        endY: 42,
        timer: 4,
        bannerEn: 'HEROIC SAVE!',
        bannerTh: 'ซูเปอร์เซฟ!',
      };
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
      next.lastAnimation = {
        type: 'goal',
        startX: next.isHomeUser ? 24 : 76,
        startY: 50,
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
      next.playerRating = Number(Math.max(4.5, next.playerRating - (next.redCarded ? 1.5 : 0.3)).toFixed(1));
      next.lastAnimation = {
        type: 'foul_card',
        startX: 35,
        startY: 50,
        endX: 35,
        endY: 50,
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
      next.playerTacklesWon += 1;
      next.playerRating = Number(Math.min(10, next.playerRating + 0.65).toFixed(1));
      outcome = 'tackle_won';
      next.lastAnimation = {
        type: 'tackle_won',
        startX: 30,
        startY: 50,
        endX: 46,
        endY: 45,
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
      if (next.isHomeUser) next.awayGoals += 1;
      else next.homeGoals += 1;
      next.playerRating = Number(Math.max(4.5, next.playerRating - 0.5).toFixed(1));
      outcome = 'miss';
      next.lastAnimation = {
        type: 'goal',
        startX: 25,
        startY: 50,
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

  return { nextSession: next, outcome };
}
