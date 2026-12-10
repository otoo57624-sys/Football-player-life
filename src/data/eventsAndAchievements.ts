import { CURATED_LIFE_EVENTS } from '../engine/lifeEventsEngine';
import type { Achievement, CareerEnding, LifeEvent, PlayerState, WorldState } from '../engine/types';

export const LIFE_EVENTS: LifeEvent[] = CURATED_LIFE_EVENTS;

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach_first_step',
    category: 'destiny',
    nameEn: '1 in 8,000,000,000',
    nameTh: '1 ใน 8,000,000,000',
    descEn: 'Begin your football journey against the odds of birth.',
    descTh: 'เริ่มต้นเส้นทางนักฟุตบอลจากชะตาชีวิตที่ไม่สามารถเลือกเกิดเองได้',
    icon: 'globe',
  },
  {
    id: 'ach_from_nothing',
    category: 'destiny',
    nameEn: 'Built From Zero',
    nameTh: 'สร้างตัวจากศูนย์',
    descEn: 'Start in poverty or a Tier 4 nation and reach 75 OVR.',
    descTh: 'เริ่มต้นจากครอบครัวยากไร้หรือประเทศระดับ Tier 4 แล้วพัฒนาพลังรวม OVR ถึง 75',
    icon: 'plaque',
  },
  {
    id: 'ach_first_match',
    category: 'career',
    nameEn: 'First Whistle',
    nameTh: 'เสียงนกหวีดแรก',
    descEn: 'Complete your debut official match.',
    descTh: 'ลงสนามแข่งขันอย่างเป็นทางการนัดแรกในชีวิต',
    icon: 'whistle',
  },
  {
    id: 'ach_first_goal',
    category: 'match',
    nameEn: 'Net Rippler',
    nameTh: 'ประเดิมตาข่าย',
    descEn: 'Score your very first career goal.',
    descTh: 'ยิงประตูแรกในเส้นทางอาชีพได้สำเร็จ',
    icon: 'ball',
  },
  {
    id: 'ach_hat_trick',
    category: 'match',
    nameEn: 'Match Ball Collector',
    nameTh: 'แฮตทริกสะท้านสนาม',
    descEn: 'Score 3 or more goals in a single match.',
    descTh: 'ทำแฮตทริกยิง 3 ประตูขึ้นไปในเกมเดียว',
    icon: 'star',
  },
  {
    id: 'ach_perfect_ten',
    category: 'match',
    nameEn: 'Flawless 10.0',
    nameTh: 'สมบูรณ์แบบ 10.0 เต็ม',
    descEn: 'Finish a match with a 10.0 rating.',
    descTh: 'จบเกมด้วยคะแนนเรตติ้งในสนาม 10.0 เต็ม',
    icon: 'crown',
  },
  {
    id: 'ach_centurion_apps',
    category: 'career',
    nameEn: '100 Appearances',
    nameTh: 'ลงสนามครบ 100 นัด',
    descEn: 'Make 100 official career appearances.',
    descTh: 'ลงเล่นนัดทางการครบ 100 นัดตลอดอาชีพ',
    icon: 'kit',
  },
  {
    id: 'ach_500_apps',
    category: 'career',
    nameEn: 'Iron Veteran 500',
    nameTh: 'ตำนานเหล็ก 500 นัด',
    descEn: 'Make 500 official career appearances.',
    descTh: 'ลงเล่นนัดทางการครบ 500 นัดตลอดอาชีพ',
    icon: 'shield',
  },
  {
    id: 'ach_100_goals',
    category: 'match',
    nameEn: 'Century Striker',
    nameTh: 'ดาวยิง 100 ประตู',
    descEn: 'Reach 100 official career goals.',
    descTh: 'ยิงประตูรวมในอาชีพครบ 100 ประตู',
    icon: 'boot',
  },
  {
    id: 'ach_300_goals',
    category: 'match',
    nameEn: 'Immortal Marksman',
    nameTh: 'เพชฌฆาต 300 ประตู',
    descEn: 'Reach 300 official career goals.',
    descTh: 'ยิงประตูรวมในอาชีพครบ 300 ประตู',
    icon: 'trophy',
  },
  {
    id: 'ach_100_assists',
    category: 'match',
    nameEn: 'Master Architect',
    nameTh: 'จอมป้อน 100 แอสซิสต์',
    descEn: 'Provide 100 career assists.',
    descTh: 'ทำแอสซิสต์รวมตลอดอาชีพครบ 100 ครั้ง',
    icon: 'tactics',
  },
  {
    id: 'ach_50_clean_sheets',
    category: 'match',
    nameEn: '50 Clean Sheets',
    nameTh: 'คลีนชีต 50 นัด',
    descEn: 'Keep 50 career clean sheets.',
    descTh: 'เก็บคลีนชีตไม่เสียประตูรวมครบ 50 นัด',
    icon: 'shield',
  },
  {
    id: 'ach_pro_contract',
    category: 'career',
    nameEn: 'Signed in Ink',
    nameTh: 'เซ็นสัญญาอาชีพฉบับแรก',
    descEn: 'Earn promotion or transfer to a Tier 1–3 professional league.',
    descTh: 'เซ็นสัญญาเข้าสู่สโมสรลีกอาชีพระดับ Tier 1 ถึง Tier 3',
    icon: 'contract',
  },
  {
    id: 'ach_tier1_debut',
    category: 'career',
    nameEn: 'Top-Flight Stage',
    nameTh: 'สู่เวทีลีกสูงสุด Tier 1',
    descEn: 'Play for a Tier 1 division club.',
    descTh: 'ก้าวขึ้นสู่สโมสรระดับลีกสูงสุด Tier 1',
    icon: 'star',
  },
  {
    id: 'ach_league_title',
    category: 'trophies',
    nameEn: 'League Champion',
    nameTh: 'แชมป์ลีกสูงสุด',
    descEn: 'Win a league championship.',
    descTh: 'คว้าแชมป์ลีกกับสโมสรได้สำเร็จ',
    icon: 'trophy',
  },
  {
    id: 'ach_continental_king',
    category: 'trophies',
    nameEn: 'Continental Royalty',
    nameTh: 'เจ้ายุทธจักรทวีป',
    descEn: 'Lift a Continental Club Cup.',
    descTh: 'คว้าแชมป์สโมสรระดับทวีป',
    icon: 'crown',
  },
  {
    id: 'ach_golden_boot',
    category: 'trophies',
    nameEn: 'Golden Boot Winner',
    nameTh: 'ดาวซัลโว Golden Boot',
    descEn: 'Win a seasonal Golden Boot award.',
    descTh: 'คว้ารางวัลรองเท้าทองคำ Golden Boot ประจำฤดูกาล',
    icon: 'boot',
  },
  {
    id: 'ach_playmaker_award',
    category: 'trophies',
    nameEn: 'Playmaker of the Season',
    nameTh: 'จอมแอสซิสต์ประจำฤดูกาล',
    descEn: 'Win the seasonal Playmaker Award.',
    descTh: 'คว้ารางวัล Playmaker Award ประจำฤดูกาล',
    icon: 'tactics',
  },
  {
    id: 'ach_golden_glove',
    category: 'trophies',
    nameEn: 'Golden Glove Guardian',
    nameTh: 'ถุงมือทองคำ Golden Glove',
    descEn: 'Win the seasonal Golden Glove award.',
    descTh: 'คว้ารางวัลผู้รักษาประตูยอดเยี่ยม Golden Glove',
    icon: 'shield',
  },
  {
    id: 'ach_world_best',
    category: 'trophies',
    nameEn: 'World Best Player',
    nameTh: 'นักเตะยอดเยี่ยมแห่งโลก',
    descEn: 'Win the World Best Player Trophy.',
    descTh: 'คว้ารางวัลนักเตะยอดเยี่ยมอันดับ 1 ของโลก',
    icon: 'crown',
  },
  {
    id: 'ach_national_debut',
    category: 'international',
    nameEn: 'National Crest',
    nameTh: 'ติดธงทีมชาติชุดใหญ่',
    descEn: 'Earn your first senior international cap.',
    descTh: 'ลงสนามรับใช้ทีมชาติชุดใหญ่นัดแรก',
    icon: 'flag',
  },
  {
    id: 'ach_national_captain',
    category: 'international',
    nameEn: 'Armband of a Nation',
    nameTh: 'กัปตันทีมชาติ',
    descEn: 'Be appointed captain of your national team.',
    descTh: 'ได้รับเกียรติสวมปลอกแขนกัปตันทีมชาติ',
    icon: 'medal',
  },
  {
    id: 'ach_world_cup_winner',
    category: 'international',
    nameEn: 'World Cup Immortal',
    nameTh: 'แชมป์ฟุตบอลโลก',
    descEn: 'Win the quadrennial World Cup with your country.',
    descTh: 'พาทีมชาติคว้าแชมป์ World Cup ได้สำเร็จ',
    icon: 'trophy',
  },
  {
    id: 'ach_family_hero',
    category: 'life',
    nameEn: 'Pillar of the Family',
    nameTh: 'เสาหลักของครอบครัว',
    descEn: 'Reach 95 Family Bond through constant support.',
    descTh: 'สร้างความผูกพันครอบครัวถึงระดับ 95 ด้วยการดูแลไม่ทอดทิ้ง',
    icon: 'home',
  },
  {
    id: 'ach_millionaire',
    category: 'life',
    nameEn: 'Self-Made Millionaire',
    nameTh: 'เศรษฐีเงินล้านด้วยลำแข้ง',
    descEn: 'Accumulate 1,000,000 in personal funds.',
    descTh: 'สะสมเงินทุนส่วนตัวครบ 1,000,000',
    icon: 'coin',
  },
  {
    id: 'ach_philanthropist',
    category: 'life',
    nameEn: 'Heart of Gold',
    nameTh: 'หัวใจเพื่อสังคม',
    descEn: 'Own the Free Boots Foundation or Youth Street Fund.',
    descTh: 'สนับสนุนมูลนิธิมอบสตั๊ดหรือกองทุนฟุตบอลเยาวชน',
    icon: 'heart',
  },
  {
    id: 'ach_one_club',
    category: 'career',
    nameEn: 'One-Club Faithful',
    nameTh: 'ภักดีหนึ่งเดียวตลอดกาล',
    descEn: 'Spend 8 consecutive seasons at the same club.',
    descTh: 'ค้าแข้งกับสโมสรเดียวต่อเนื่องยาวนานครบ 8 ฤดูกาล',
    icon: 'shield',
  },
  {
    id: 'ach_trait_master',
    category: 'career',
    nameEn: 'Signature Mastery',
    nameTh: 'ปลดล็อกจุดเด่น 3 สาย',
    descEn: 'Unlock 3 or more Signature Playstyle Traits.',
    descTh: 'ปลดล็อกทักษะประจำตัว Signature Trait ครบ 3 รูปแบบขึ้นไป',
    icon: 'lightning',
  },
  {
    id: 'ach_unbreakable',
    category: 'life',
    nameEn: 'Model Professional',
    nameTh: 'แบบอย่างมืออาชีพ',
    descEn: 'Maintain 95+ Discipline & Integrity across 150+ matches.',
    descTh: 'รักษาวินัยและความซื่อสัตย์ 95 ขึ้นไปหลังลงสนามครบ 150 นัด',
    icon: 'check',
  },
  {
    id: 'ach_motm_25',
    category: 'match',
    nameEn: 'Showstopper 25',
    nameTh: 'จอมคว้า MOTM 25 นัด',
    descEn: 'Earn 25 Man of the Match awards.',
    descTh: 'คว้ารางวัลนักเตะยอดเยี่ยมประจำนัดครบ 25 ครั้ง',
    icon: 'medal',
  },
];

export function evaluateCareerEnding(player: PlayerState, world: WorldState): CareerEnding {
  const trophies = player.trophiesWon.length;
  const worldCupWins = player.trophiesWon.filter((t) => t.type === 'world_cup').length;
  const legacyScore = Math.round(
    player.careerAppearances * 1.2 +
      player.careerGoals * 3 +
      player.careerAssists * 2 +
      player.nationalCaps * 4 +
      trophies * 120 +
      player.awardsWon.length * 150 +
      player.fame * 5 +
      player.integrity * 2 -
      player.scandalsCount * 60,
  );

  if (worldCupWins > 0) {
    return {
      id: 'world_cup_hero',
      titleEn: 'World Cup Eternal Hero',
      titleTh: 'วีรบุรุษแชมป์ฟุตบอลโลกตลอดกาล',
      epilogueEn: `${player.name} carried ${world.nations.find((n) => n.id === player.birth.nationId)?.nameEn ?? 'their nation'} to World Cup immortality. Statues now stand outside the national stadium.`,
      epilogueTh: `${player.name} พาทีมชาติก้าวสู่บัลลังก์แชมป์ World Cup อย่างยิ่งใหญ่และมีรูปปั้นประดิษฐานหน้าสนามกีฬาแห่งชาติ`,
      legacyScore,
      icon: 'trophy',
    };
  }

  if (player.age <= 29 && player.longTermWear >= 75) {
    return {
      id: 'injury_tragedy',
      titleEn: 'Brilliant Flame Cut Short by Injury',
      titleTh: 'ดาวรุ่งอัจฉริยะที่ถูกอาการบาดเจ็บพรากความฝัน',
      epilogueEn: `Relentless physical battles forced ${player.name} to hang up the boots early, leaving fans wondering how high that genius could have soared.`,
      epilogueTh: `อาการบาดเจ็บสะสมบังคับให้ ${player.name} ต้องอำลาสนามก่อนวัยอันควร ทิ้งไว้เพียงตำนานที่แฟนบอลยังคงจดจำไม่รู้ลืม`,
      legacyScore,
      icon: 'bandage',
    };
  }

  if (player.scandalsCount >= 3 || player.integrity <= 35) {
    return {
      id: 'controversial_rebel',
      titleEn: 'Maverick Crowd-Pleaser Legend',
      titleTh: 'ตำนานขบถจอมสีสันแห่งยุค',
      epilogueEn: `Fiery on the pitch and outspoken off it, ${player.name} defied conventions and became an unforgettable cult icon.`,
      epilogueTh: `ดุดันในสนามและตรงไปตรงมานอกสนาม ${player.name} ท้าทายทุกกรอบจนกลายเป็นตำนานสายขบถที่โลกไม่ลืม`,
      legacyScore,
      icon: 'lightning',
    };
  }

  if (player.clubsPlayedCount === 1 && player.oneClubSeasons >= 6) {
    return {
      id: 'one_club_immortal',
      titleEn: 'One-Club Immortal',
      titleTh: 'ตำนานผู้ภักดีสโมสรเดียวชั่วนิรันดร์',
      epilogueEn: `Through promotion battles, glory nights, and loyal seasons, ${player.name} never wore another club's shirt. Their number is retired forever.`,
      epilogueTh: `ตลอดเส้นทางอาชีพ ${player.name} ไม่เคยเปลี่ยนใจไปสวมเสื้อสโมสรอื่น เบอร์เสื้อของตำนานผู้นี้จะถูกแขวนไว้ตลอดกาล`,
      legacyScore,
      icon: 'shield',
    };
  }

  if (player.clubsPlayedCount >= 4 && trophies >= 3) {
    return {
      id: 'global_mercenary_icon',
      titleEn: 'Global Trophy Mercenary Icon',
      titleTh: 'นักล่าแชมป์พเนจรระดับโลก',
      epilogueEn: `Conquering leagues across borders, ${player.name} collected silverware everywhere they landed and left footprints on every continent.`,
      epilogueTh: `พิชิตลีกมาแล้วหลายสโมสร ${player.name} กวาดถ้วยแชมป์ไปทั่วทุกแห่งและสร้างชื่อก้องโลก`,
      legacyScore,
      icon: 'globe',
    };
  }

  return {
    id: 'grassroots_inspiration',
    titleEn: 'Grassroots Inspirational Icon',
    titleTh: 'แรงบันดาลใจจากรากหญ้าสู่ความภาคภูมิใจ',
    epilogueEn: `Starting with nothing guaranteed, ${player.name} fought through ${player.careerAppearances} matches and proved that heart defines a footballer.`,
    epilogueTh: `เริ่มต้นจากศูนย์โดยไม่มีแต้มต่อ ${player.name} สู้ฝ่าฟันครบ ${player.careerAppearances} นัดและพิสูจน์ว่าหัวใจนักสู้สำคัญเหนือสิ่งอื่นใด`,
    legacyScore,
    icon: 'plaque',
  };
}
