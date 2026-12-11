import { enforceThaiBilateralSpacing } from '../data/i18n';
import { getDifficultyProfile } from './difficultyConfig';
import { createRng } from './prng';
import type {
  Club,
  DifficultyMode,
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
  if (
    preMatch === 'compact_block' &&
    (scenario === 'def_recovery_channel' ||
      scenario === 'def_tactical_duel' ||
      scenario === 'def_set_piece_marking' ||
      scenario === 'gk_corner_command' ||
      scenario === 'gk_sweeper_rush')
  ) {
    delta += 3;
  } else if (
    preMatch === 'control_midfield' &&
    (scenario === 'def_build_up_press' || scenario === 'gk_distribution_launch')
  ) {
    delta += 3;
  }

  if (halftime === 'exploit_flanks' && (scenario === 'wing_cross' || scenario === 'one_on_one')) {
    delta += 5;
  } else if (
    halftime === 'high_tempo_press' &&
    (scenario === 'midfield_break' ||
      scenario === 'last_man_defense' ||
      scenario === 'def_tactical_duel' ||
      scenario === 'def_build_up_press')
  ) {
    delta += 5;
  } else if (
    halftime === 'counter_compact' &&
    (scenario === 'one_on_one' ||
      scenario === 'last_man_defense' ||
      scenario === 'aerial_corner' ||
      scenario === 'def_recovery_channel' ||
      scenario === 'def_set_piece_marking' ||
      scenario === 'gk_distribution_launch' ||
      scenario === 'gk_sweeper_rush' ||
      scenario === 'gk_corner_command')
  ) {
    delta += 4;
  } else if (
    halftime === 'roam_free' &&
    (scenario === 'edge_of_box' ||
      scenario === 'free_kick' ||
      scenario === 'corner_kick' ||
      scenario === 'midfield_break' ||
      scenario === 'def_build_up_press')
  ) {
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

  if (scenario === 'free_kick') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_fk_wall_jump',
        labelEn: `${oppShort} Wall Preparing High Leap`,
        labelTh: enforceThaiBilateralSpacing(`กำแพง ${oppShort} เตรียมกระโดดบล็อกมุมบน`),
        hintEn: 'Drive it low under jumping boots or dip a fierce knuckleball sharply.',
        hintTh: 'กำแพงจ่อกระโดด: ยิงเลียดลอดใต้เท้าหรือซัดลูกส่ายมุดคานจะได้เปรียบสูง',
        bonusActions: ['low_under_wall', 'knuckle_free_kick'],
        oddsBonus: 13,
      },
      {
        id: 'cue_fk_keeper_shaded',
        labelEn: 'Keeper Leaving Top Corner Unprotected',
        labelTh: enforceThaiBilateralSpacing(`โกล์ ${oppShort} ขยับปิดเสาไกลจนมุมบนกำแพงเปิด`),
        hintEn: 'Whipped top-corner curl or quick disguised layoff tears open the target zone.',
        hintTh: 'สามเหลี่ยมมุมบนเปิดช่อง: ปั่นโค้งข้ามกำแพงหรือเขี่ยเปลี่ยนมุมยิงได้โบนัส',
        bonusActions: ['top_corner_curl', 'layoff_pass'],
        oddsBonus: 13,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'penalty_kick') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_pen_early_dive',
        labelEn: `${oppShort} Keeper Shifting Weight Early`,
        labelTh: enforceThaiBilateralSpacing(`โกล์ ${oppShort} ขยับเทน้ำหนักเตรียมพุ่งก่อน`),
        hintEn: 'Audacious Panenka chip or calm stutter-step slot punishes early commitment.',
        hintTh: 'โกล์ขยับหลอกก่อน: ชิพปาเนนก้ากลางประตูหรือชะงักแปหนีมือได้เปรียบชัดเจน',
        bonusActions: ['panenka_chip', 'finesse_shot'],
        oddsBonus: 13,
      },
      {
        id: 'cue_pen_side_net',
        labelEn: 'Crisp Side-Netting Window Open',
        labelTh: 'ช่องเสาข้างและสามเหลี่ยมบนเปิดคมชัด',
        hintEn: 'Placed low corner strike or unstoppable top-corner rocket beats full reach.',
        hintTh: 'ระยะถึงมือไม่พอ: แปเน้นมุมล่างข้างตาข่ายหรือซัดเต็มข้อสามเหลี่ยมบนได้โบนัส',
        bonusActions: ['placed_corner_pen', 'power_shot'],
        oddsBonus: 13,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'corner_kick') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_corner_back_post',
        labelEn: `${oppShort} Overloading Six-Yard Box`,
        labelTh: enforceThaiBilateralSpacing(`${oppShort} แพ็กแน่นหน้าปากประตูจนเสาไกลโล่ง`),
        hintEn: 'Attack the curled far-post space or play a sneaky short-corner triangle.',
        hintTh: 'เสาไกลและริมกรอบว่าง: โฉบเสาไกลหรือเล่นลูกเตะมุมสั้นเจาะแนวรับได้เปรียบ',
        bonusActions: ['far_post_whip', 'short_corner_play'],
        oddsBonus: 13,
      },
      {
        id: 'cue_corner_near_gap',
        labelEn: 'Near-Post Guard Stepping Too Deep',
        labelTh: 'ตัวคุมเสาแรกถอยลึกเปิดช่องโฉบเช็ด',
        hintEn: 'Dart across for a near-post flick or smash a second-ball volley cleanly.',
        hintTh: 'หน้าเสาแรกเปิดช่อง: วิ่งโฉบเช็ดเปลี่ยนทางหรือดักซัดวอลเลย์แถวสองได้โบนัส',
        bonusActions: ['near_post_flick', 'first_time_volley'],
        oddsBonus: 13,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'edge_of_box') {
    const cues: MatchTacticalCue[] = [
      {
        id: 'cue_wall_gap',
        labelEn: 'Gap Opening Over Central Block',
        labelTh: 'แนวบล็อกคู่แข่งขยับเปิดช่องส่องไกล',
        hintEn: 'Curled long-range strike or disguised through-ball exploits the seam.',
        hintTh: 'มุมยิงบนเปิดช่อง: ส่องไกลนอกกรอบหรือแทงทะลุช่องจะได้เปรียบมาก',
        bonusActions: ['long_strike', 'through_ball'],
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
        hintEn: 'Read the hips patiently, dive right, or hold reflex parry to cover that angle.',
        hintTh: 'ท่าทางเปิดมุมชัดเจน: อ่านสะโพกคนยิง พุ่งขวา หรือรอปฏิกิริยาเซฟจะได้เปรียบ',
        bonusActions: ['gk_read_hips', 'gk_dive_right', 'gk_reflex_parry'],
        oddsBonus: 12,
      },
      {
        id: 'cue_heavy_first_touch',
        labelEn: 'Striker Heavy Touch / Eyes Down',
        labelTh: 'กองหน้าจับบอลลั่นและก้มหน้ามองลูก',
        hintEn: 'Rush out aggressively, feint a step, or dive left before balance returns.',
        hintTh: 'คู่แข่งเสียจังหวะ: พุ่งออกมาปิดมุมเร็ว ขยับหลอก หรือพุ่งซ้ายดักทางบอลได้โบนัส',
        bonusActions: ['gk_rush_out', 'gk_dive_left', 'bluff_penalty_taker'],
        oddsBonus: 12,
      },
    ];
    return rng.pick(cues);
  }

  if (scenario === 'gk_sweeper_rush') {
    return {
      id: 'cue_sweeper_bounce',
      labelEn: `${oppShort} Overhit Long Ball Bouncing High`,
      labelTh: enforceThaiBilateralSpacing(`บอลวางยาวของ ${oppShort} กระดอนสูงก่อนถึงกรอบเขตโทษ`),
      hintEn: 'Sprint out as sweeper-keeper before the striker reaches it, or organize center-backs.',
      hintTh: 'บอลกระดอนเปิดจังหวะ: ออกนอกกรอบตัดบอลแบบสวีปเปอร์หรือสั่งเซ็นเตอร์บีบเข้าหา',
      bonusActions: ['gk_sweeper_clear', 'gk_command_cbs'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'gk_distribution_launch') {
    return {
      id: 'cue_winger_sprint_lane',
      labelEn: `${oppShort} Fullbacks Pushed Too High`,
      labelTh: enforceThaiBilateralSpacing(`ฟูลแบ็กของ ${oppShort} ดันสูงเกินจนทิ้งที่ว่างริมเส้น`),
      hintEn: 'Launch a rapid counter-kick to the sprinting winger or play calmly out from the back.',
      hintTh: 'พื้นที่สวนกลับเปิดโล่ง: เปิดบอลยาวโต้กลับทันทีหรือจ่ายสั้นให้กองหลังตั้งเกม',
      bonusActions: ['gk_counter_launch', 'gk_short_build_pass'],
      oddsBonus: 13,
    };
  }

  if (scenario === 'gk_corner_command') {
    return {
      id: 'cue_crowded_six_yard',
      labelEn: 'Heavy Traffic Inside the 6-Yard Box',
      labelTh: enforceThaiBilateralSpacing('หน้าปากประตูระยะ 6 หลาแน่นไปด้วยผู้เล่นทั้งสองฝั่ง'),
      hintEn: 'Punch decisively through traffic or assign tight markers at the near post.',
      hintTh: 'กรอบหกหลาแออัด: ชกบอลทิ้งให้ขาดหรือสั่งประกบเสาแรกอย่างรัดกุม',
      bonusActions: ['gk_punch_clear', 'gk_box_assign'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'def_recovery_channel') {
    return {
      id: 'cue_channel_gap',
      labelEn: `${oppShort} Winger Racing Into Outside Channel`,
      labelTh: enforceThaiBilateralSpacing(`ปีกของ ${oppShort} กำลังควบเข้าช่องว่างริมกรอบ`),
      hintEn: 'Sprint across to shut the inside lane or jockey him wide toward the touchline.',
      hintTh: 'ตัวรุกจ่อตัดเข้าใน: สปรินต์ปิดช่องด่วนหรือบีบมุมออกเส้นข้างจะได้เปรียบสูง',
      bonusActions: ['def_sprint_cover', 'def_jockey_wide'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'def_tactical_duel') {
    return {
      id: 'cue_dribbler_telegraph',
      labelEn: 'Attacker Dropping Shoulder to Cut Inside',
      labelTh: 'ตัวรุกคู่แข่งโยกไหล่เตรียมล็อกตัดเข้าใน',
      hintEn: 'Time a crisp standing tackle or jockey wide to deny the shooting foot.',
      hintTh: 'คู่แข่งจงใจตัดเข้าเท้าถนัด: จิ้มสกัดยืนตำแหน่งหรือประคองบีบออกด้านนอก',
      bonusActions: ['standing_tackle', 'def_jockey_wide'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'def_build_up_press') {
    return {
      id: 'cue_press_shadow',
      labelEn: `${oppShort} Press Leaving Central Pivot Open`,
      labelTh: enforceThaiBilateralSpacing(`แนวเพรสซิ่งของ ${oppShort} เปิดช่องจ่ายทะลุตรงกลาง`),
      hintEn: 'Thread a crisp progressive pass through the press or switch to the free opposite flank.',
      hintTh: 'แนวเพรสบีบสูงจนหลังรั่ว: จ่ายบอลขึ้นหน้าทะลุไลน์หรือวางบอลเปลี่ยนแกนได้โบนัส',
      bonusActions: ['def_progressive_pass', 'switch_flank'],
      oddsBonus: 12,
    };
  }

  if (scenario === 'def_set_piece_marking') {
    return {
      id: 'cue_target_header_run',
      labelEn: `${oppShort} Target Forward Peeling Off Back-Post`,
      labelTh: enforceThaiBilateralSpacing(`ตัวโหม่งเป้าหมายของ ${oppShort} ขยับฉีกไปเสาไกล`),
      hintEn: 'Lock onto his shirt tightly or dominate the zonal landing spot.',
      hintTh: 'ตัวอันตรายขยับหาช่อง: ประกบติดตัวต่อตัวหรือคุมโซนชิงโหม่งเคลียร์จะได้เปรียบ',
      bonusActions: ['def_man_mark_tight', 'def_zonal_clear'],
      oddsBonus: 12,
    };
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

export function evaluatePrecisionTiming(
  timingCursor?: number,
  difficultyMode?: DifficultyMode,
): {
  grade: 'sweet_spot' | 'good' | 'mistimed';
  oddsDelta: number;
  ratingDelta: number;
  score: number;
} {
  if (timingCursor === undefined || !Number.isFinite(timingCursor)) {
    return { grade: 'good', oddsDelta: 0, ratingDelta: 0, score: 50 };
  }
  const prof = getDifficultyProfile(difficultyMode);
  const clamped = Math.max(0, Math.min(1, timingCursor));
  const dist = Math.abs(clamped - 0.5);
  const score = Math.round((1 - dist * 2) * 100);
  if (dist <= prof.sweetSpotHalfWidth) {
    return { grade: 'sweet_spot', oddsDelta: 11, ratingDelta: 0.15, score };
  }
  if (dist <= prof.goodWindowHalfWidth) {
    return { grade: 'good', oddsDelta: 3, ratingDelta: 0, score };
  }
  return { grade: 'mistimed', oddsDelta: -10, ratingDelta: -0.1, score };
}
