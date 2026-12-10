import { enforceThaiBilateralSpacing } from './i18n';
import { createRng } from '../engine/prng';
import type {
  Attributes,
  BirthTalent,
  BirthTalentRarity,
} from '../engine/types';

export const BIRTH_TALENT_RARITY_LABELS: Record<
  BirthTalentRarity,
  { en: string; th: string }
> = {
  common: { en: 'Common Gift', th: 'พรสวรรค์ทั่วไป' },
  rare: { en: 'Rare Spark', th: 'พรสวรรค์หายาก' },
  epic: { en: 'Epic Phenomenon', th: 'พรสวรรค์ระดับมหากาพย์' },
  mythic: { en: '1 in 8 Billion Mythic', th: 'พรสวรรค์ระดับตำนาน 1 ใน 8 พันล้าน' },
};

// 36 Innate Birth Talents ("1 in 8,000,000,000" edition)
export const BIRTH_TALENTS_CATALOG: BirthTalent[] = [
  // --- COMMON (14) ---
  {
    id: 'tal_early_riser',
    rarity: 'common',
    icon: 'sun',
    nameEn: 'Dawn Discipline',
    nameTh: 'วินัยตื่นเช้า',
    descEn: 'Wakes before sunrise to sharpen core athletic habits every single week.',
    descTh: 'ตื่นฝึกซ้อมก่อนใครทุกสัปดาห์ สร้างนิสัยนักกีฬาที่สม่ำเสมอ',
    effectSummaryEn: '+3 Work Rate, +8% Training XP',
    effectSummaryTh: 'ความขยัน + 3, ค่าฝึกซ้อม + 8%',
    effects: { attributeBonuses: { workRate: 3, stamina: 1 }, trainingXpMult: 1.08 },
  },
  {
    id: 'tal_workhorse_lungs',
    rarity: 'common',
    icon: 'sprint',
    nameEn: 'Distance Lungs',
    nameTh: 'ปอดทนทาน',
    descEn: 'Endurance-built diaphragm lets you keep running deep into the second half.',
    descTh: 'ระบบหายใจอึดกว่าคนทั่วไป วิ่งไล่บอลช่วงท้ายเกมได้ไม่หมดแรงง่าย',
    effectSummaryEn: '+3 Stamina, -8% Match Fatigue',
    effectSummaryTh: 'ความอึด + 3, ลดความเหนื่อยในสนาม 8%',
    effects: { attributeBonuses: { stamina: 3 }, staminaDrainMult: 0.92 },
  },
  {
    id: 'tal_iron_shins',
    rarity: 'common',
    icon: 'shield',
    nameEn: 'Hardened Shins',
    nameTh: 'หน้าแข้งเหล็ก',
    descEn: 'Brushing off clumsy challenges came naturally on gravel pitches.',
    descTh: 'เติบโตมากับสนามดินจนชินแรงปะทะ ลดโอกาสบาดเจ็บจากจังหวะเข้าบอล',
    effectSummaryEn: '+2 Strength, -15% Injury Risk',
    effectSummaryTh: 'ความแข็งแกร่ง + 2, ลดความเสี่ยงบาดเจ็บ 15%',
    effects: { attributeBonuses: { strength: 2 }, injuryRiskMult: 0.85 },
  },
  {
    id: 'tal_velvet_sole',
    rarity: 'common',
    icon: 'ball',
    nameEn: 'Clean First Touch',
    nameTh: 'สัมผัสบอลนุ่มนวล',
    descEn: 'Cushions awkward passes effortlessly under tight marking.',
    descTh: 'ดูดบอลลงเท้าได้นิ่มนวลแม้เจอตัวประกบกดดันประชิดตัว',
    effectSummaryEn: '+3 Ball Control, +2 Short Passing',
    effectSummaryTh: 'การจับบอล + 3, จ่ายสั้น + 2',
    effects: { attributeBonuses: { ballControl: 3, shortPassing: 2 } },
  },
  {
    id: 'tal_cool_pulse',
    rarity: 'common',
    icon: 'target',
    nameEn: 'Steady Heartbeat',
    nameTh: 'ชีพจรเยือกเย็น',
    descEn: 'Stays remarkably composed when crowds roar during key highlights.',
    descTh: 'คุมสติได้ดีเยี่ยมในจังหวะสำคัญท่ามกลางเสียงโห่หรือแรงกดดันในสนาม',
    effectSummaryEn: '+3 Composure, +3% Highlight Odds',
    effectSummaryTh: 'ความเยือกเย็น + 3, โอกาสสำเร็จไฮไลต์ + 3%',
    effects: { attributeBonuses: { composure: 3 }, highlightOddsBonus: 3 },
  },
  {
    id: 'tal_alley_sprinter',
    rarity: 'common',
    icon: 'lightning',
    nameEn: 'Alleyway Burst',
    nameTh: 'สปรินต์ซอยแคบ',
    descEn: 'Quick initial burst forged racing friends down narrow neighborhood lanes.',
    descTh: 'ออกตัวสปรินต์สั้นได้จัดจ้านจากสมัยวิ่งไล่บอลในซอยบ้านเกิด',
    effectSummaryEn: '+3 Acceleration, +2 Agility',
    effectSummaryTh: 'ความเร่ง + 3, ความคล่องตัว + 2',
    effects: { attributeBonuses: { acceleration: 3, agility: 2 } },
  },
  {
    id: 'tal_setpiece_reader',
    rarity: 'common',
    icon: 'flag',
    nameEn: 'Set-Piece Studier',
    nameTh: 'นักอ่านลูกนิ่ง',
    descEn: 'Reads wall gaps and ball spin sharply on free kicks and corners.',
    descTh: 'อ่านช่องว่างกำแพงและจังหวะลูกนิ่งได้เฉียบขาด',
    effectSummaryEn: '+2 Long Shots, +4% Dead-Ball Odds',
    effectSummaryTh: 'ยิงไกล + 2, โอกาสลูกนิ่ง + 4%',
    effects: { attributeBonuses: { longShots: 2, crossing: 2 }, deadBallOddsBonus: 4 },
  },
  {
    id: 'tal_locker_glue',
    rarity: 'common',
    icon: 'handshake',
    nameEn: 'Dressing Room Glue',
    nameTh: 'ศูนย์รวมใจห้องแต่งตัว',
    descEn: 'Teammates trust your word and rally quickly around your presence.',
    descTh: 'เพื่อนร่วมทีมรักใคร่ไว้วางใจ ช่วยให้สถานการณ์นอกสนามราบรื่นขึ้น',
    effectSummaryEn: '+4 Life Event Luck, +10% Fame Gain',
    effectSummaryTh: 'โชคอีเวนต์ชีวิต + 4, ชื่อเสียง + 10%',
    effects: { lifeEventLuckBonus: 4, fameMult: 1.1 },
  },
  {
    id: 'tal_quick_napper',
    rarity: 'common',
    icon: 'heart',
    nameEn: 'Deep Sleeper',
    nameTh: 'ฟื้นพลังไว',
    descEn: 'Restores muscle energy slightly faster between brutal matchweeks.',
    descTh: 'นอนหลับฟื้นฟูร่างกายได้ล้ำลึก ช่วยให้พลังงานเด้งกลับเร็วขึ้นทุกสัปดาห์',
    effectSummaryEn: '+4 Weekly Energy Recovery',
    effectSummaryTh: 'ฟื้นพลังงานรายสัปดาห์ + 4',
    effects: { energyRecoveryBonus: 4 },
  },
  {
    id: 'tal_aerial_hop',
    rarity: 'common',
    icon: 'arrow_up',
    nameEn: 'Spring Heels',
    nameTh: 'สปริงข้อเท้าดีดตัวสูง',
    descEn: 'Surprising vertical leap helps contest headers above taller markers.',
    descTh: 'กระโดดเทคตัวได้สูงเกินรูปร่าง ชิงจังหวะโหม่งกลางอากาศได้บ่อยครั้ง',
    effectSummaryEn: '+4 Heading, +1 Agility',
    effectSummaryTh: 'โหม่งบอล + 4, ความคล่องตัว + 1',
    effects: { attributeBonuses: { heading: 4, agility: 1 } },
  },
  {
    id: 'tal_penny_wise',
    rarity: 'common',
    icon: 'coin',
    nameEn: 'Sharp Bargainer',
    nameTh: 'เจรจาค่าตอบแทนเก่ง',
    descEn: 'Understands contract clauses and squeezes extra bonus cash cleanly.',
    descTh: 'รู้เท่าทันเงื่อนไขสัญญา ช่วยต่อรองเพิ่มรายได้จากโบนัสและค่าเหนื่อย',
    effectSummaryEn: '+8% Wage & Bonus Earnings',
    effectSummaryTh: 'โบนัสค่าเหนื่อยและแมตช์ + 8%',
    effects: { wageBonusMult: 1.08 },
  },
  {
    id: 'tal_notebook_iq',
    rarity: 'common',
    icon: 'tactics',
    nameEn: 'Tactical Notebook',
    nameTh: 'สมุดจดแท็กติก',
    descEn: 'Logs opponent habits and positions cleanly between weekly fixtures.',
    descTh: 'ชอบจดจำจุดอ่อนคู่แข่ง ทำให้ยืนตำแหน่งและการมองเกมเฉียบขึ้น',
    effectSummaryEn: '+3 Positioning, +2 Vision',
    effectSummaryTh: 'ยืนตำแหน่ง + 3, วิสัยทัศน์ + 2',
    effects: { attributeBonuses: { positioning: 3, vision: 2 } },
  },
  {
    id: 'tal_clean_sliding',
    rarity: 'common',
    icon: 'boot',
    nameEn: 'Clean Tackling Angle',
    nameTh: 'จังหวะเข้าสกัดสะอาด',
    descEn: 'Times pokes and blocks cleanly without recklessly lunging.',
    descTh: 'กะจังหวะจิ้มบอลและบังทางคู่แข่งได้หมดจด ลดเสี่ยงฟาวล์',
    effectSummaryEn: '+3 Tackling, +2 Marking',
    effectSummaryTh: 'เข้าสกัด + 3, ประกบตัว + 2',
    effects: { attributeBonuses: { tackling: 3, marking: 2 } },
  },
  {
    id: 'tal_cat_palms',
    rarity: 'common',
    icon: 'eye',
    nameEn: 'Quick Hands',
    nameTh: 'มือไวปฏิกิริยาดี',
    descEn: 'Snappy hand-eye reflexes sharpen shot-stopping and close control.',
    descTh: 'ประสาทสัมผัสมือและสายตาว่องไว เหมาะทั้งเซฟลูกยิงและควบคุมจังหวะ',
    effectSummaryEn: '+3 Reflexes, +3 Handling',
    effectSummaryTh: 'ปฏิกิริยา + 3, รับบอล + 3',
    effects: { attributeBonuses: { reflexes: 3, handling: 3 } },
  },

  // --- RARE (11) ---
  {
    id: 'tal_rockets_in_boots',
    rarity: 'rare',
    icon: 'boot',
    nameEn: 'Rockets in Boots',
    nameTh: 'ตีนระเบิดประจำตระกูล',
    descEn: 'Generates frightening whip and thunderous velocity from minimal backswing.',
    descTh: 'ง้างเท้านิดเดียวลูกบอลก็พุ่งแรงราวกับจรวด สร้างความหวาดหวั่นให้ผู้รักษาประตู',
    effectSummaryEn: '+5 Shot Power, +4 Long Shots, +3 Finishing',
    effectSummaryTh: 'พลังยิง + 5, ยิงไกล + 4, จบสกอร์ + 3',
    effects: { attributeBonuses: { shotPower: 5, longShots: 4, finishing: 3 } },
  },
  {
    id: 'tal_sponge_learner',
    rarity: 'rare',
    icon: 'dumbbell',
    nameEn: 'Prodigy Sponge',
    nameTh: 'ซึมซับวิชาเร็วพิเศษ',
    descEn: 'Absorbs coaching corrections in one drill instead of ten.',
    descTh: 'เรียนรู้เทคนิคและคำสอนของโค้ชได้ไวผิดมนุษย์ พัฒนาค่าพลังรวดเร็ว',
    effectSummaryEn: '+18% Training XP, +12% Match XP',
    effectSummaryTh: 'ค่าฝึกซ้อม + 18%, ประสบการณ์แข่ง + 12%',
    effects: { trainingXpMult: 1.18, matchXpMult: 1.12 },
  },
  {
    id: 'tal_dead_ball_sniper',
    rarity: 'rare',
    icon: 'star',
    nameEn: 'Curved Free-Kick Eye',
    nameTh: 'ดวงตาปั่นลูกนิ่งสั่งได้',
    descEn: 'Natural wrist-snap curve bends dead balls around any defensive wall.',
    descTh: 'องศาการวางเท้าปั่นโค้งเข้ามุมได้แม่นยำเป็นพิเศษในลูกตั้งเตะสำคัญ',
    effectSummaryEn: '+4 Long Shots, +10% Set-Piece & Free-Kick Odds',
    effectSummaryTh: 'ยิงไกล + 4, โอกาสลูกนิ่งและฟรีคิก + 10%',
    effects: { attributeBonuses: { longShots: 4, crossing: 3 }, deadBallOddsBonus: 10 },
  },
  {
    id: 'tal_two_footed_enigma',
    rarity: 'rare',
    icon: 'reroll',
    nameEn: 'Ambidextrous Touch',
    nameTh: 'เท้าชั่งทองทั้งสองข้าง',
    descEn: 'Equally deadly cutting inside or swinging crosses with either foot.',
    descTh: 'ใช้ได้ทั้งเท้าซ้ายและเท้าขวาอย่างคล่องแคล่ว ทำให้กองหลังจับทางลำบาก',
    effectSummaryEn: '+4 Dribbling, +3 Ball Control, +4% Highlight Odds',
    effectSummaryTh: 'เลี้ยงบอล + 4, จับบอล + 3, โอกาสไฮไลต์ + 4%',
    effects: { attributeBonuses: { dribbling: 4, ballControl: 3, crossing: 2 }, highlightOddsBonus: 4 },
  },
  {
    id: 'tal_pressing_hound',
    rarity: 'rare',
    icon: 'radar',
    nameEn: 'Relentless Pressing Hound',
    nameTh: 'หมาล่าเนื้อจอมเพรสซิ่ง',
    descEn: 'Chases down defenders relentlessly with minimal drop in match stamina.',
    descTh: 'วิ่งไล่กดดันไม่รู้จักเหน็ดเหนื่อย และเสียแรงน้อยกว่านักเตะทั่วไปมาก',
    effectSummaryEn: '+5 Work Rate, +4 Stamina, -16% Match Fatigue',
    effectSummaryTh: 'ความขยัน + 5, ความอึด + 4, ลดความเหนื่อยในสนาม 16%',
    effects: { attributeBonuses: { workRate: 5, stamina: 4 }, staminaDrainMult: 0.84 },
  },
  {
    id: 'tal_iron_ankles',
    rarity: 'rare',
    icon: 'medical',
    nameEn: 'Elastic Tendons',
    nameTh: 'เอ็นข้อเท้ายืดหยุ่นสูง',
    descEn: 'Flexible joints absorb heavy impacts and dramatically cut recovery downtime.',
    descTh: 'ข้อต่อและเส้นเอ็นแข็งแรงยืดหยุ่นเป็นพิเศษ ลดโอกาสบาดเจ็บหนักอย่างชัดเจน',
    effectSummaryEn: '-30% Injury Risk, +6 Weekly Energy Recovery',
    effectSummaryTh: 'ลดความเสี่ยงบาดเจ็บ 30%, ฟื้นพลังงาน + 6',
    effects: { injuryRiskMult: 0.7, energyRecoveryBonus: 6 },
  },
  {
    id: 'tal_media_charmer',
    rarity: 'rare',
    icon: 'mic',
    nameEn: 'Natural Charisma',
    nameTh: 'เสน่ห์ดึงดูดสปอตไลต์',
    descEn: 'Captivates fans, sponsors, and journalists from your very first interview.',
    descTh: 'บุคลิกโดดเด่นเป็นที่รักของแฟนบอล สื่อมวลชน และสปอนเซอร์ระดับโลก',
    effectSummaryEn: '+30% Fame Gain, +8 Life Event Luck, +12% Wage Bonus',
    effectSummaryTh: 'ชื่อเสียงพุ่ง + 30%, โชคอีเวนต์ + 8, รายได้ + 12%',
    effects: { fameMult: 1.3, lifeEventLuckBonus: 8, wageBonusMult: 1.12 },
  },
  {
    id: 'tal_aerial_fortress',
    rarity: 'rare',
    icon: 'trophy',
    nameEn: 'Aerial Dominion',
    nameTh: 'จ้าวเวหากลางอากาศ',
    descEn: 'Commands both penalty boxes on corners and long goal-kicks.',
    descTh: 'ครองความได้เปรียบลูกกลางอากาศทุกจุดในสนาม ทั้งเกมรุกและเกมรับ',
    effectSummaryEn: '+6 Heading, +4 Strength, +3 Positioning',
    effectSummaryTh: 'โหม่งบอล + 6, ความแข็งแกร่ง + 4, ยืนตำแหน่ง + 3',
    effects: { attributeBonuses: { heading: 6, strength: 4, positioning: 3 } },
  },
  {
    id: 'tal_cat_acrobat',
    rarity: 'rare',
    icon: 'shield',
    nameEn: 'Acrobatic Shot-Stopper',
    nameTh: 'มือปราบลูกยิงผาดโผน',
    descEn: 'Reaches top-corner thunderbolts with breathtaking spring and fingertip reach.',
    descTh: 'ปฏิกิริยาพุ่งเซฟลูกยิงมุมสูงระดับเหนือมนุษย์ ประจำตำแหน่งหน้าปากประตู',
    effectSummaryEn: '+6 Reflexes, +5 Handling, +4 Distribution',
    effectSummaryTh: 'ปฏิกิริยา + 6, รับบอล + 5, เปิดเกม + 4',
    effects: { attributeBonuses: { reflexes: 6, handling: 5, distribution: 4 } },
  },
  {
    id: 'tal_wind_sprint',
    rarity: 'rare',
    icon: 'sprint',
    nameEn: 'Tailwind Stride',
    nameTh: 'ฝีเท้าสายลมเหนือ',
    descEn: 'Effortless long stride leaves fullbacks trailing three yards behind.',
    descTh: 'จังหวะก้าววิ่งยาวและเบา ฉีกหนีกองหลังในพื้นที่เปิดได้สบาย',
    effectSummaryEn: '+5 Sprint Speed, +4 Acceleration, +3 Agility',
    effectSummaryTh: 'สปีดต้น + 4, ความเร็วปลาย + 5, ความคล่องตัว + 3',
    effects: { attributeBonuses: { sprintSpeed: 5, acceleration: 4, agility: 3 } },
  },
  {
    id: 'tal_hidden_gem_ceiling',
    rarity: 'rare',
    icon: 'chart',
    nameEn: 'Late-Blooming Ceiling',
    nameTh: 'เพดานพลังซ่อนเร้นสูง',
    descEn: 'Raw athletic ceiling keeps climbing well past standard player limits.',
    descTh: 'ขีดจำกัดการพัฒนาสูงสุดเปิดกว้างกว่าคนทั่วไป เติบโตได้ยาวไกล',
    effectSummaryEn: '+4 Potential Ceiling, +12% Training XP',
    effectSummaryTh: 'เพดานพลังสูงสุด + 4, ค่าฝึกซ้อม + 12%',
    effects: { potentialBonus: 4, trainingXpMult: 1.12 },
  },

  // --- EPIC (7) ---
  {
    id: 'tal_golden_prodigy',
    rarity: 'epic',
    icon: 'crown',
    nameEn: 'Golden Generation Prodigy',
    nameTh: 'อัจฉริยะยุคทอง',
    descEn: 'Once-in-a-decade prodigy with explosive all-round growth and elite ceiling.',
    descTh: 'ดาวรุ่งอัจฉริยะที่สิบปีมีหน พัฒนาทุกทักษะได้ก้าวกระโดดเหนือรุ่นเดียวกัน',
    effectSummaryEn: '+6 Potential Ceiling, +25% Training XP, +4 Composure',
    effectSummaryTh: 'เพดานพลัง + 6, ค่าฝึกซ้อม + 25%, ความเยือกเย็น + 4',
    effects: {
      potentialBonus: 6,
      trainingXpMult: 1.25,
      matchXpMult: 1.18,
      attributeBonuses: { composure: 4, ballControl: 3 },
    },
  },
  {
    id: 'tal_big_game_assassin',
    rarity: 'epic',
    icon: 'trophy',
    nameEn: 'Big-Game Assassin',
    nameTh: 'เพชฌฆาตเกมใหญ่',
    descEn: 'Thrives under cup final pressure, derby hostility, and international floodlights.',
    descTh: 'ยิ่งเกมใหญ่และกดดันมากเท่าไร ยิ่งเล่นได้เฉียบขาดและอันตรายมากขึ้นเท่านั้น',
    effectSummaryEn: '+12% Derby/Cup/World Cup Odds, +5 Finishing, +4 Composure',
    effectSummaryTh: 'โอกาสเกมใหญ่/ดาร์บี/บอลโลก + 12%, จบสกอร์ + 5',
    effects: {
      bigGameOddsBonus: 12,
      highlightOddsBonus: 4,
      attributeBonuses: { finishing: 5, composure: 4, positioning: 3 },
    },
  },
  {
    id: 'tal_telepathic_maestro',
    rarity: 'epic',
    icon: 'tactics',
    nameEn: 'Telepathic Playmaker',
    nameTh: 'จอมทัพอ่านเกมล่วงหน้า',
    descEn: 'Sees passing lanes two seconds before defenders notice the gap opening.',
    descTh: 'มองเห็นช่องจ่ายบอลล่วงหน้าก่อนใคร สร้างโอกาสทองให้ทีมได้อย่างมหัศจรรย์',
    effectSummaryEn: '+6 Vision, +6 Short Passing, +5 Ball Control, +6% Highlight Odds',
    effectSummaryTh: 'วิสัยทัศน์ + 6, จ่ายสั้น + 6, จับบอล + 5, ไฮไลต์ + 6%',
    effects: {
      highlightOddsBonus: 6,
      attributeBonuses: { vision: 6, shortPassing: 6, ballControl: 5 },
    },
  },
  {
    id: 'tal_titanium_frame',
    rarity: 'epic',
    icon: 'medical',
    nameEn: 'Titanium Physiology',
    nameTh: 'สรีระไทเทเนียม',
    descEn: 'Remarkable cellular recovery makes long injuries rare and energy boundless.',
    descTh: 'ร่างกายฟื้นตัวระดับซูเปอร์แอธลีต แทบไม่พ่ายแพ้ต่ออาการล้าหรือบาดเจ็บ',
    effectSummaryEn: '-45% Injury Risk, -22% Match Fatigue, +8 Energy Recovery',
    effectSummaryTh: 'ลดความเสี่ยงบาดเจ็บ 45%, ลดล้า 22%, ฟื้นพลังงาน + 8',
    effects: {
      injuryRiskMult: 0.55,
      staminaDrainMult: 0.78,
      energyRecoveryBonus: 8,
      attributeBonuses: { stamina: 5, strength: 4 },
    },
  },
  {
    id: 'tal_street_wizard',
    rarity: 'epic',
    icon: 'star',
    nameEn: 'Street Legend Aura',
    nameTh: 'ออร่าตำนานข้างถนน',
    descEn: 'Electrifies packed stadiums with fearless nutmegs, chips, and dazzling flair.',
    descTh: 'ลีลาพริ้วไหวเหนือจินตนาการที่สะกดคนดูทั้งสนามและเรียกเสียงเฮทุกสัมผัส',
    effectSummaryEn: '+6 Dribbling, +5 Agility, +5% Highlight Odds, +35% Fame',
    effectSummaryTh: 'เลี้ยงบอล + 6, คล่องตัว + 5, ไฮไลต์ + 5%, ชื่อเสียง + 35%',
    effects: {
      highlightOddsBonus: 5,
      fameMult: 1.35,
      attributeBonuses: { dribbling: 6, agility: 5, acceleration: 3 },
    },
  },
  {
    id: 'tal_captain_born',
    rarity: 'epic',
    icon: 'plaque',
    nameEn: 'Born Commanding Leader',
    nameTh: 'สายเลือดกัปตันผู้บัญชาการ',
    descEn: 'Commands locker rooms effortlessly and persuades boards in high-stakes talks.',
    descTh: 'บารมีผู้นำโดยกำเนิด ทำให้โค้ช เพื่อนร่วมทีม และบอร์ดบริหารเกรงใจเสมอ',
    effectSummaryEn: '+12 Life Event Luck, +18% Wage Bonus, +5 Positioning & Work Rate',
    effectSummaryTh: 'โชคอีเวนต์ + 12, รายได้ + 18%, ยืนตำแหน่ง + 5',
    effects: {
      lifeEventLuckBonus: 12,
      wageBonusMult: 1.18,
      attributeBonuses: { positioning: 5, workRate: 5, composure: 4 },
    },
  },
  {
    id: 'tal_defensive_sentinel',
    rarity: 'epic',
    icon: 'shield',
    nameEn: 'Unbreachable Sentinel',
    nameTh: 'ปราการเหล็กไร้รอยร้าว',
    descEn: 'Anticipates counter-attacks and shuts down superstar forwards 1v1.',
    descTh: 'อ่านทางบอลเกมรุกคู่แข่งขาดกระจุย ปิดตายกองหน้าระดับโลกได้อย่างเยือกเย็น',
    effectSummaryEn: '+6 Tackling, +6 Marking, +5 Positioning, +6% Highlight Odds',
    effectSummaryTh: 'เข้าสกัด + 6, ประกบตัว + 6, ยืนตำแหน่ง + 5',
    effects: {
      highlightOddsBonus: 6,
      attributeBonuses: { tackling: 6, marking: 6, positioning: 5 },
    },
  },

  // --- MYTHIC: "1 IN 8 BILLION" (4) ---
  {
    id: 'tal_mythic_1in8b',
    rarity: 'mythic',
    icon: 'crown',
    nameEn: '1 in 8 Billion Chosen Star',
    nameTh: 'หนึ่งเดียวใน 8,000,000,000',
    descEn: 'A statistical miracle born once across eight billion souls: boundless ceiling and aura.',
    descTh: 'ปาฏิหาริย์ทางพันธุกรรมและโชคชะตาที่ถือกำเนิดเพียงหนึ่งเดียวในแปดพันล้านคน',
    effectSummaryEn: '+9 Potential Ceiling, +32% Training XP, +8% All Match Odds, +4 All Key Stats',
    effectSummaryTh: 'เพดานพลัง + 9, ค่าฝึก + 32%, โอกาสในสนาม + 8%, ค่าพลังหลัก + 4',
    effects: {
      potentialBonus: 9,
      trainingXpMult: 1.32,
      matchXpMult: 1.25,
      highlightOddsBonus: 8,
      bigGameOddsBonus: 8,
      fameMult: 1.4,
      attributeBonuses: {
        finishing: 4,
        shortPassing: 4,
        dribbling: 4,
        composure: 5,
        vision: 4,
        stamina: 4,
      },
    },
  },
  {
    id: 'tal_mythic_phantom_striker',
    rarity: 'mythic',
    icon: 'lightning',
    nameEn: 'Phantom Shadow Striker',
    nameTh: 'ดาวยิงมายาเหนือความเร็วแสง',
    descEn: 'Blinding acceleration and clinical lethal strikes rewrite match scripts solo.',
    descTh: 'ความเร็วและสัญชาตญาณการจบสกอร์ระดับปีศาจที่ฉีกแนวรับทั้งโลกเป็นชิ้น ๆ',
    effectSummaryEn: '+7 Acceleration & Sprint, +7 Finishing, +10% Highlight & Clutch Odds',
    effectSummaryTh: 'สปีดต้น/ปลาย + 7, จบสกอร์ + 7, โอกาสยิงสำคัญ + 10%',
    effects: {
      highlightOddsBonus: 7,
      bigGameOddsBonus: 10,
      attributeBonuses: {
        acceleration: 7,
        sprintSpeed: 7,
        finishing: 7,
        shotPower: 5,
        agility: 5,
      },
    },
  },
  {
    id: 'tal_mythic_tempo_god',
    rarity: 'mythic',
    icon: 'globe',
    nameEn: 'Divine Tempo Architect',
    nameTh: 'สถาปนิกคุมเวลาลูกหนัง',
    descEn: 'Bends match rhythm to your will—every pass, dead ball, and reflex reads perfection.',
    descTh: 'บงการจังหวะเกมราวกับเวลาเดินช้าลง แม่นยำทั้งลูกจ่าย ลูกนิ่ง และการอ่านเกม',
    effectSummaryEn: '+7 Vision & Passing, +12% Dead-Ball Odds, +10 Event Luck, +25% XP',
    effectSummaryTh: 'วิสัยทัศน์/จ่ายบอล + 7, ลูกนิ่ง + 12%, โชคอีเวนต์ + 10, ค่าฝึก + 25%',
    effects: {
      deadBallOddsBonus: 12,
      highlightOddsBonus: 6,
      lifeEventLuckBonus: 10,
      trainingXpMult: 1.25,
      attributeBonuses: {
        vision: 7,
        shortPassing: 7,
        ballControl: 6,
        composure: 6,
        longShots: 5,
      },
    },
  },
  {
    id: 'tal_mythic_immortal_engine',
    rarity: 'mythic',
    icon: 'trophy',
    nameEn: 'Immortal Perpetual Engine',
    nameTh: 'เครื่องจักรอมตะไร้ขีดจำกัด',
    descEn: 'Near-unbreakable biology with endless lungs and rapid weekly energy restoration.',
    descTh: 'ร่างกายอมตะเหนือขีดจำกัดมนุษย์ แทบไร้การบาดเจ็บและพลังงานเต็มเปี่ยมตลอดอาชีพ',
    effectSummaryEn: '-60% Injury Risk, -30% Fatigue, +12 Weekly Energy, +7 Stamina & Work Rate',
    effectSummaryTh: 'ลดเจ็บ 60%, ลดล้า 30%, ฟื้นพลัง + 12, อึดและขยัน + 7',
    effects: {
      injuryRiskMult: 0.4,
      staminaDrainMult: 0.7,
      energyRecoveryBonus: 12,
      potentialBonus: 5,
      attributeBonuses: {
        stamina: 7,
        workRate: 7,
        strength: 5,
        reflexes: 5,
        handling: 4,
      },
    },
  },
];

export const BIRTH_TALENTS_BY_ID: Record<string, BirthTalent> = Object.fromEntries(
  BIRTH_TALENTS_CATALOG.map((t) => [t.id, t]),
);

/**
 * Deterministically roll 1..3 distinct innate birth talents from a Destiny seed.
 * Weights preserve special scarcity for Epic (~12%) and Mythic ("1 in 8 Billion", ~2%).
 */
export function rollBirthTalents(seed: string): string[] {
  const rng = createRng(`TALENT::${seed}`);
  const countRoll = rng.next();
  const count = countRoll < 0.25 ? 1 : countRoll < 0.78 ? 2 : 3;

  const pickedIds: string[] = [];
  const pools: Record<BirthTalentRarity, BirthTalent[]> = {
    common: BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'common'),
    rare: BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'rare'),
    epic: BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'epic'),
    mythic: BIRTH_TALENTS_CATALOG.filter((t) => t.rarity === 'mythic'),
  };

  let attempts = 0;
  while (pickedIds.length < count && attempts < 24) {
    attempts += 1;
    const tierRoll = rng.next();
    const rarity: BirthTalentRarity =
      tierRoll < 0.028
        ? 'mythic'
        : tierRoll < 0.16
          ? 'epic'
          : tierRoll < 0.5
            ? 'rare'
            : 'common';
    const candidates = pools[rarity].filter((t) => !pickedIds.includes(t.id));
    if (candidates.length > 0) {
      pickedIds.push(rng.pick(candidates).id);
    }
  }

  if (pickedIds.length === 0) {
    pickedIds.push(BIRTH_TALENTS_CATALOG[0]!.id);
  }
  return pickedIds;
}

export function resolveBirthTalents(ids: string[] | undefined): BirthTalent[] {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  return ids
    .map((id) => BIRTH_TALENTS_BY_ID[id])
    .filter((t): t is BirthTalent => Boolean(t));
}

export type ComputedTalentModifiers = {
  attributeBonuses: Partial<Record<keyof Attributes, number>>;
  trainingXpMult: number;
  matchXpMult: number;
  staminaDrainMult: number;
  injuryRiskMult: number;
  bigGameOddsBonus: number;
  deadBallOddsBonus: number;
  highlightOddsBonus: number;
  lifeEventLuckBonus: number;
  wageBonusMult: number;
  fameMult: number;
  energyRecoveryBonus: number;
  potentialBonus: number;
};

export function computeTalentModifiers(ids: string[] | undefined): ComputedTalentModifiers {
  const mods: ComputedTalentModifiers = {
    attributeBonuses: {},
    trainingXpMult: 1,
    matchXpMult: 1,
    staminaDrainMult: 1,
    injuryRiskMult: 1,
    bigGameOddsBonus: 0,
    deadBallOddsBonus: 0,
    highlightOddsBonus: 0,
    lifeEventLuckBonus: 0,
    wageBonusMult: 1,
    fameMult: 1,
    energyRecoveryBonus: 0,
    potentialBonus: 0,
  };

  for (const talent of resolveBirthTalents(ids)) {
    const e = talent.effects;
    if (e.attributeBonuses) {
      for (const [stat, val] of Object.entries(e.attributeBonuses)) {
        const k = stat as keyof Attributes;
        mods.attributeBonuses[k] = (mods.attributeBonuses[k] ?? 0) + (val ?? 0);
      }
    }
    if (e.trainingXpMult) mods.trainingXpMult *= e.trainingXpMult;
    if (e.matchXpMult) mods.matchXpMult *= e.matchXpMult;
    if (e.staminaDrainMult) mods.staminaDrainMult *= e.staminaDrainMult;
    if (e.injuryRiskMult) mods.injuryRiskMult *= e.injuryRiskMult;
    if (e.bigGameOddsBonus) mods.bigGameOddsBonus += e.bigGameOddsBonus;
    if (e.deadBallOddsBonus) mods.deadBallOddsBonus += e.deadBallOddsBonus;
    if (e.highlightOddsBonus) mods.highlightOddsBonus += e.highlightOddsBonus;
    if (e.lifeEventLuckBonus) mods.lifeEventLuckBonus += e.lifeEventLuckBonus;
    if (e.wageBonusMult) mods.wageBonusMult *= e.wageBonusMult;
    if (e.fameMult) mods.fameMult *= e.fameMult;
    if (e.energyRecoveryBonus) mods.energyRecoveryBonus += e.energyRecoveryBonus;
    if (e.potentialBonus) mods.potentialBonus += e.potentialBonus;
  }

  return mods;
}

export function getTalentText(
  talent: BirthTalent,
  lang: 'th' | 'en',
): { name: string; desc: string; summary: string; rarityLabel: string } {
  const rPair = BIRTH_TALENT_RARITY_LABELS[talent.rarity];
  return {
    name: lang === 'th' ? enforceThaiBilateralSpacing(talent.nameTh) : talent.nameEn,
    desc: lang === 'th' ? enforceThaiBilateralSpacing(talent.descTh) : talent.descEn,
    summary: lang === 'th' ? enforceThaiBilateralSpacing(talent.effectSummaryTh) : talent.effectSummaryEn,
    rarityLabel: lang === 'th' ? enforceThaiBilateralSpacing(rPair.th) : rPair.en,
  };
}
