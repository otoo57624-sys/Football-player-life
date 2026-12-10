import { enforceThaiBilateralSpacing } from '../data/i18n';
import { createRng } from './prng';
import type {
  Club,
  HalftimeAdjustment,
  HighlightScenarioType,
  MatchScoutingReport,
  MatchTacticalCue,
  OffBallCommand,
  PreMatchInstruction,
} from './types';

export function buildOppositionScoutingReport(oppClub: Club): MatchScoutingReport {
  const oppStrength = Math.round(
    (oppClub.attackRating + oppClub.midfieldRating + oppClub.defenseRating) / 3,
  );
  const style = oppClub.tacticalStyle;

  if (style === 'gegenpress') {
    return {
      oppStyle: style,
      oppStrength,
      keyThreatEn: `${oppClub.name} swarm ball-carriers immediately after turnovers.`,
      keyThreatTh: enforceThaiBilateralSpacing(
        `${oppClub.nameTh ?? oppClub.name} ไล่บีบเพรสซิ่งทันทีเมื่อเสียบอล`,
      ),
      weaknessEn: 'Space opens up behind their high defensive line on diagonal runs.',
      weaknessTh: 'ทิ้งพื้นที่ว่างด้านหลังแนวรับเมื่อโดนบอลแทงทะลุช่อง',
      recommendedInstruction: 'attack_channels',
    };
  }
  if (style === 'tiki_taka') {
    return {
      oppStyle: style,
      oppStrength,
      keyThreatEn: `${oppClub.name} dominate short midfield triangles patiently.`,
      keyThreatTh: enforceThaiBilateralSpacing(
        `${oppClub.nameTh ?? oppClub.name} ครองบอลต่อสั้นเป็นสามเหลี่ยมกลางสนามได้แม่นยำ`,
      ),
      weaknessEn: 'Tight central blocks disrupt their rhythm and spark sharp counters.',
      weaknessTh: 'แพ้ทางเกมรับคุมโซนแน่นกลางสนามและจังหวะโต้กลับเร็ว',
      recommendedInstruction: 'compact_block',
    };
  }
  if (style === 'wing_play') {
    return {
      oppStyle: style,
      oppStrength,
      keyThreatEn: `${oppClub.name} whip dangerous crosses from overlapping flanks.`,
      keyThreatTh: enforceThaiBilateralSpacing(
        `${oppClub.nameTh ?? oppClub.name} เด่นเรื่องแบ็กเติมเกมริมเส้นและครอสบอลเข้ากลาง`,
      ),
      weaknessEn: 'Dominating midfield control starves their wingers of service.',
      weaknessTh: 'หากคุมจังหวะแดนกลางอยู่หมัด ปีกคู่แข่งจะแทบไม่ได้บอล',
      recommendedInstruction: 'control_midfield',
    };
  }
  if (style === 'low_block') {
    return {
      oppStyle: style,
      oppStrength,
      keyThreatEn: `${oppClub.name} pack ten men behind the ball around the box.`,
      keyThreatTh: enforceThaiBilateralSpacing(
        `${oppClub.nameTh ?? oppClub.name} ตั้งรับลึก 10 คนหน้ากรอบเขตโทษอย่างเหนียวแน่น`,
      ),
      weaknessEn: 'Direct link-up play and off-ball half-space runs pull center-backs wide.',
      weaknessTh: 'การประสานงานหน้ากรอบและวิ่งเจาะช่องว่างระหว่างเซ็นเตอร์จะเปิดแนวรับได้',
      recommendedInstruction: 'target_man_link',
    };
  }
  // counter
  return {
    oppStyle: style,
    oppStrength,
    keyThreatEn: `${oppClub.name} spring lethal lightning counters after winning tackles.`,
    keyThreatTh: enforceThaiBilateralSpacing(
      `${oppClub.nameTh ?? oppClub.name} สวนกลับเร็วหลังตัดบอลได้อันตรายสุดขีด`,
    ),
    weaknessEn: 'Patient midfield control prevents erratic transitions.',
    weaknessTh: 'การครองบอลแดนกลางอย่างใจเย็นจะตัดโอกาสสวนกลับของคู่แข่ง',
    recommendedInstruction: 'control_midfield',
  };
}

export function getOffBallCommandImpact(cmd: OffBallCommand, dir: 1 | -1): {
  shiftX: number;
  staminaMult: number;
  attackBonus: number;
  highlightBias: number;
} {
  switch (cmd) {
    case 'make_run':
      return { shiftX: dir * 11, staminaMult: 1.18, attackBonus: 3, highlightBias: 0.14 };
    case 'drop_deep':
      return { shiftX: -dir * 9, staminaMult: 0.94, attackBonus: 1, highlightBias: 0.08 };
    case 'high_press':
      return { shiftX: dir * 5, staminaMult: 1.24, attackBonus: 2, highlightBias: 0.1 };
    case 'hold_conserve':
    default:
      return { shiftX: 0, staminaMult: 0.72, attackBonus: 0, highlightBias: 0 };
  }
}

export function getPreMatchAndHalftimeOddsDelta(
  preMatch: PreMatchInstruction | undefined,
  halftime: HalftimeAdjustment | undefined,
  scouting: MatchScoutingReport | undefined,
  scenario: HighlightScenarioType,
): number {
  let delta = 0;
  if (preMatch && scouting && preMatch === scouting.recommendedInstruction) {
    delta += 4;
  }
  if (halftime === 'exploit_flanks' && (scenario === 'wing_cross' || scenario === 'one_on_one')) {
    delta += 5;
  } else if (halftime === 'high_tempo_press' && (scenario === 'midfield_break' || scenario === 'last_man_defense')) {
    delta += 5;
  } else if (halftime === 'counter_compact' && (scenario === 'one_on_one' || scenario === 'last_man_defense' || scenario === 'aerial_corner')) {
    delta += 4;
  } else if (halftime === 'roam_free' && (scenario === 'edge_of_box' || scenario === 'free_kick' || scenario === 'midfield_break')) {
    delta += 5;
  }
  return delta;
}

export function generateHighlightTacticalCue(
  scenario: HighlightScenarioType,
  oppClub: Club,
  minute: number,
  seed: string,
): MatchTacticalCue {
  const rng = createRng(`CUE::${seed}::${minute}::${scenario}`);
  const oppShort = oppClub.shortCode;

  if (scenario === 'one_on_one') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_keeper_near_post',
        labelEn: 'Keeper Leaning Near Post',
        labelTh: enforceThaiBilateralSpacing(`โกล์ ${oppShort} เทน้ำหนักปิดเสาแรก`),
        hintEn: 'Far-post finesse curl or selfless square layoff exploits the open side.',
        hintTh: 'ช่องเสาไกลเปิดกว้าง: ปั่นโค้งเสาไกลหรือจ่ายถวายพานได้เปรียบสูง',
        bonusActions: ['finesse_shot', 'layoff_pass'],
        oddsBonus: 12,
      },
      {
        id: 'cue_keeper_rushing',
        labelEn: 'Keeper Sprinting Off Line Low',
        labelTh: enforceThaiBilateralSpacing(`โกล์ ${oppShort} พุ่งต่ำออกมาปิดมุมเร็ว`),
        hintEn: 'Audacious chip shot or early thunder drive punishes the rush.',
        hintTh: 'โกล์พุ่งตัวต่ำออกมาเร็ว: ชิพข้ามหัวหรือซัดเต็มข้อก่อนถึงตัวได้โบนัส',
        bonusActions: ['chip_shot', 'power_shot'],
        oddsBonus: 12,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'edge_of_box' || scenario === 'free_kick' || scenario === 'penalty_kick') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_wall_gap',
        labelEn: 'Gap Opening Over Left Wall',
        labelTh: 'กำแพงหรือแนวบล็อกขยับเปิดมุมบน',
        hintEn: 'Curled knuckleball or long strike clears the gap cleanly.',
        hintTh: 'มุมยิงบนเปิดช่อง: ส่องไกลหรือปั่นฟรีคิกลูกส่ายจะได้เปรียบมาก',
        bonusActions: ['knuckle_free_kick', 'long_strike'],
        oddsBonus: 12,
      },
      {
        id: 'cue_booked_defender',
        labelEn: 'Nearest Marker Already Booked',
        labelTh: 'กองหลังที่เข้าประกบติดใบเหลืองอยู่',
        hintEn: 'Quick skill dribble or shielding for a foul puts him in huge trouble.',
        hintTh: 'ตัวประกบไม่กล้าเข้าหนัก: เลี้ยงจี้หรือบังบอลเรียกฟาวล์ได้เปรียบชัดเจน',
        bonusActions: ['skill_dribble', 'draw_foul', 'through_ball'],
        oddsBonus: 12,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'midfield_break' || scenario === 'wing_cross') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_exhausted_fullback',
        labelEn: 'Fullback Stranded Upfield',
        labelTh: 'แบ็กคู่แข่งเติมสูงแล้วลงไม่ทัน',
        hintEn: 'Killer through-ball or explosive burst forward tears that channel open.',
        hintTh: 'แนวรับฝั่งตรงข้ามว่างโล่ง: แทงทะลุช่องหรือสปรินต์เติมเข้ากรอบได้เปรียบสูง',
        bonusActions: ['through_ball', 'first_time_volley'],
        oddsBonus: 12,
      },
      {
        id: 'cue_high_line_switch',
        labelEn: 'Weak Flank Completely Unmarked',
        labelTh: 'ริมเส้นอีกฝั่งไม่มีตัวประกบเลย',
        hintEn: 'Switch play diagonally or trigger high-press trap right away.',
        hintTh: 'ฝั่งตรงข้ามเปิดโล่ง: วางบอลเปลี่ยนแกนหรือเพรสซิ่งบีบแย่งบอลได้โบนัสทันที',
        bonusActions: ['switch_flank', 'high_press'],
        oddsBonus: 12,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'gk_one_on_one' || scenario === 'gk_penalty_faceoff') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_striker_open_hips',
        labelEn: 'Striker Opening Hips Toward Right',
        labelTh: 'กองหน้าคู่แข่งเปิดหน้าเท้าเตรียมซัดขวา',
        hintEn: 'Dive right or hold reflex parry to cover that angle.',
        hintTh: 'ท่าทางเปิดมุมชัดเจน: พุ่งขวาหรือปักหลักรอปฏิกิริยาเซฟจะได้เปรียบ',
        bonusActions: ['gk_dive_right', 'gk_reflex_parry'],
        oddsBonus: 12,
      },
      {
        id: 'cue_heavy_first_touch',
        labelEn: 'Striker Heavy Touch / Eyes Down',
        labelTh: 'กองหน้าจับบอลลั่นและก้มหน้ามองลูก',
        hintEn: 'Rush out aggressively or dive left before he recovers balance.',
        hintTh: 'คู่แข่งเสียจังหวะ: พุ่งออกมาปิดมุมเร็วหรือพุ่งซ้ายดักทางบอลได้โบนัส',
        bonusActions: ['gk_rush_out', 'gk_dive_left'],
        oddsBonus: 12,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'ball_starvation') {
    return {
      id: 'cue_tight_midfield_block',
      labelEn: `${oppShort} Double-Screening Central Lanes`,
      labelTh: enforceThaiBilateralSpacing(`${oppShort} ปิดช่องจ่ายบอลเข้ากลางสนามแน่นหนา`),
      hintEn: 'Drop deep to demand possession or drift to the weak flank to break isolation.',
      hintTh: 'ถอยมารับบอลเชื่อมเกมหรือฉีกออกริมเส้นอีกฝั่งเพื่อปลดล็อกการถูกตัดขาด',
      bonusActions: ['drop_demand_ball', 'drift_opposite_flank'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'trash_talk_duel') {
    return {
      id: 'cue_rattled_marker',
      labelEn: 'Marker Already Irritated & Exposed',
      labelTh: 'กองหลังที่ยั่วยุเริ่มเสียสมาธิและคุมอารมณ์ไม่อยู่',
      hintEn: 'Ice-cold composure or drawing contact on the turn punishes their rashness.',
      hintTh: 'รักษาความนิ่งระดับน้ำแข็งหรือชิงเหลี่ยมเรียกฟาวล์จะเล่นงานจุดอ่อนได้ทันที',
      bonusActions: ['ice_cold_response', 'sell_contact_ref'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'referee_controversy') {
    return {
      id: 'cue_strict_referee',
      labelEn: 'Referee Hand Hovering Near Card Pocket',
      labelTh: 'ผู้ตัดสินจับกระเป๋าเสื้อเตรียมควักใบเหลืองเต็มที่',
      hintEn: 'Calm your teammate quickly or rally urgent focus before the whistle blows.',
      hintTh: 'รีบดึงสติเพื่อนร่วมทีมหรือปลุกเร้าให้กลับสู่เกมจะได้เปรียบชัดเจน',
      bonusActions: ['calm_teammate', 'demand_urgency'],
      oddsBonus: 14,
    };
  }

  if (scenario === 'tactical_exhaustion') {
    return {
      id: 'cue_stretched_touchline',
      labelEn: `${oppShort} Overload Building on Touchline`,
      labelTh: enforceThaiBilateralSpacing(`${oppShort} กำลังเติมเกมรุมเจาะทางริมเส้น`),
      hintEn: 'Track back to seal the corridor or signal the bench for smart energy management.',
      hintTh: 'ถอยช่วยปิดพื้นที่ริมเส้นหรือส่งสัญญาณปรับจังหวะกับโค้ชช่วยทีมได้มาก',
      bonusActions: ['track_back_defend', 'signal_bench'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'gk_wall_command') {
    return {
      id: 'cue_takers_glancing_post',
      labelEn: 'Set-Piece Taker Glancing Over the Wall',
      labelTh: 'คนยิงฟรีคิกชำเลืองมองช่องข้างกำแพงฝั่งผู้รักษาประตู',
      hintEn: 'Re-align the wall cleanly or bluff your starting step before the strike.',
      hintTh: 'จัดกำแพงเพิ่มหนึ่งก้าวหรือขยับหลอกสายตาคนยิงก่อนจังหวะปั่นโค้ง',
      bonusActions: ['organize_wall', 'bluff_penalty_taker'],
      oddsBonus: 13,
    };
  }

  if (scenario === 'defensive_tactical_foul') {
    return {
      id: 'cue_heavy_counter_touch',
      labelEn: 'Counter-Attacker Knocked Ball Slightly Wide',
      labelTh: 'ตัวสวนกลับคู่แข่งแตะบอลยาวออกด้านข้างเล็กน้อย',
      hintEn: 'Clean standing tackle or decisive tactical foul halts the breakaway.',
      hintTh: 'เข้าสกัดยืนตำแหน่งอย่างแม่นยำหรือตัดฟาวล์ยุทธวิธีเพื่อหยุดเกมสวนกลับ',
      bonusActions: ['standing_tackle', 'last_ditch_tactical_foul'],
      oddsBonus: 12,
    };
  }

  // last_man_defense / aerial_corner
  return {
    id: 'cue_telegraphed_pass',
    labelEn: 'Attacker Dropping Head Before Heavy Stride',
    labelTh: 'ตัวรุกก้มหน้าเตรียมแตะบอลยาวกระชากหนี',
    hintEn: 'Timed standing tackle, sliding intercept, or aerial clear wins it cleanly.',
    hintTh: 'คู่แข่งเตรียมแตะยาว: เข้าสกัดคุมจังหวะ สไลด์ดักทาง หรือโหม่งเคลียร์ได้โบนัส',
    bonusActions: ['standing_tackle', 'sliding_intercept', 'aerial_clear'],
    oddsBonus: 12,
  };
}

export function evaluatePrecisionTiming(timingCursor?: number): {
  grade: 'sweet_spot' | 'good' | 'mistimed';
  oddsDelta: number;
  ratingDelta: number;
  score: number;
} {
  if (timingCursor === undefined || !Number.isFinite(timingCursor)) {
    return { grade: 'good', oddsDelta: 0, ratingDelta: 0, score: 50 };
  }
  const clamped = Math.max(0, Math.min(1, timingCursor));
  const dist = Math.abs(clamped - 0.5);
  const score = Math.round((1 - dist * 2) * 100);
  if (dist <= 0.13) {
    return { grade: 'sweet_spot', oddsDelta: 11, ratingDelta: 0.15, score };
  }
  if (dist <= 0.29) {
    return { grade: 'good', oddsDelta: 3, ratingDelta: 0, score };
  }
  return { grade: 'mistimed', oddsDelta: -10, ratingDelta: -0.1, score };
}
