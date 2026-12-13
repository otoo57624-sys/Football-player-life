import type {
  Attributes,
  HalftimeAdjustment,
  Language,
  LifeEvent,
  LifeEventCheckStat,
  OffBallCommand,
  PreMatchInstruction,
  ScoutInterestEntry,
  SquadRivalryState,
  SquadRole,
  TacticalStyle,
} from '../engine/types';

/**
 * Enforces mandatory bilateral spacing in Thai strings wherever Thai characters
 * appear directly adjacent to ASCII digits or Latin/English words.
 */
export function enforceThaiBilateralSpacing(text: string): string {
  let out = text.replace(/([\u0E00-\u0E7F])([A-Za-z0-9$€£])/g, '$1 $2');
  out = out.replace(/([A-Za-z0-9%])([\u0E00-\u0E7F])/g, '$1 $2');
  out = out.replace(/ {2,}/g, ' ');
  return out;
}

export function tr(
  lang: Language,
  en: string,
  th: string,
  vars?: Record<string, string | number>,
): string {
  let template = lang === 'th' ? th : en;
  if (vars) {
    for (const [key, val] of Object.entries(vars)) {
      const strVal = String(val);
      const token = `{${key}}`;
      template = template.split(token).join(strVal);
    }
  }
  return lang === 'th' ? enforceThaiBilateralSpacing(template) : template;
}

export type TranslationPair = {
  en: string;
  th: string;
};

export const ATTRIBUTE_LABELS: Record<keyof Attributes | 'energy', TranslationPair> = {
  acceleration: { en: 'Acceleration', th: 'อัตราเร่ง' },
  sprintSpeed: { en: 'Sprint Speed', th: 'ความเร็วสูงสุด' },
  finishing: { en: 'Finishing', th: 'การจบสกอร์' },
  shotPower: { en: 'Shot Power', th: 'พลังการยิง' },
  longShots: { en: 'Long Shots', th: 'การยิงไกล' },
  shortPassing: { en: 'Short Passing', th: 'จ่ายบอลสั้น' },
  vision: { en: 'Vision', th: 'วิสัยทัศน์' },
  crossing: { en: 'Crossing', th: 'การครอสบอล' },
  dribbling: { en: 'Dribbling', th: 'การเลี้ยงบอล' },
  ballControl: { en: 'Ball Control', th: 'การควบคุมบอล' },
  tackling: { en: 'Tackling', th: 'การเข้าสกัด' },
  marking: { en: 'Marking', th: 'การประกบตัว' },
  heading: { en: 'Heading', th: 'ลูกโหม่ง' },
  stamina: { en: 'Stamina', th: 'ความอึด' },
  strength: { en: 'Strength', th: 'ความแข็งแกร่ง' },
  agility: { en: 'Agility', th: 'ความคล่องตัว' },
  composure: { en: 'Composure', th: 'ความนิ่ง' },
  workRate: { en: 'Work Rate', th: 'ความขยัน' },
  positioning: { en: 'Positioning', th: 'การยืนตำแหน่ง' },
  reflexes: { en: 'Reflexes', th: 'ปฏิกิริยาเซฟ' },
  handling: { en: 'Handling', th: 'การรับบอล' },
  distribution: { en: 'Distribution', th: 'การเปิดบอลโกล์' },
  energy: { en: 'Energy', th: 'พลังงาน' },
};

export function getAttributeLabel(key: string, lang: Language): string {
  const entry = ATTRIBUTE_LABELS[key as keyof typeof ATTRIBUTE_LABELS];
  if (!entry) return key;
  return tr(lang, entry.en, entry.th);
}

export const CHECK_STAT_LABELS: Record<LifeEventCheckStat, TranslationPair> = {
  ...ATTRIBUTE_LABELS,
  discipline: { en: 'Discipline', th: 'วินัยนักกีฬา' },
  integrity: { en: 'Integrity', th: 'ความซื่อสัตย์' },
  morale: { en: 'Morale', th: 'ขวัญกำลังใจ' },
  fame: { en: 'Fame', th: 'ชื่อเสียง' },
  familyBond: { en: 'Family Bond', th: 'ความรักครอบครัว' },
  managerTrust: { en: 'Manager Trust', th: 'ความไว้ใจโค้ช' },
  fanApproval: { en: 'Fan Approval', th: 'ศรัทธาแฟนบอล' },
};

export function getCheckStatLabel(stat: LifeEventCheckStat | undefined, lang: Language): string {
  if (!stat) return tr(lang, 'Composure', 'ความนิ่ง');
  const entry = CHECK_STAT_LABELS[stat];
  if (!entry) return getAttributeLabel(stat, lang);
  return tr(lang, entry.en, entry.th);
}

export const EVENT_CATEGORY_LABELS: Record<LifeEvent['category'], TranslationPair> = {
  media: { en: 'Media', th: 'สื่อมวลชน' },
  locker_room: { en: 'Locker Room', th: 'ห้องแต่งตัว' },
  family: { en: 'Family', th: 'ครอบครัว' },
  temptation: { en: 'Temptation', th: 'บททดสอบใจ' },
  sponsorship: { en: 'Sponsorship', th: 'สปอนเซอร์' },
  tactics: { en: 'Tactics', th: 'แท็กติก' },
  form: { en: 'Match Form', th: 'ฟอร์มการเล่น' },
  romance: { en: 'Personal Life', th: 'ชีวิตส่วนตัว' },
  charity: { en: 'Community', th: 'เพื่อสังคม' },
  rivalry: { en: 'Rivalry & Derby', th: 'คู่ปรับและดาร์บี' },
  rehab: { en: 'Injury & Rehab', th: 'ฟื้นฟูร่างกาย' },
  international: { en: 'National Duty', th: 'ทีมชาติ' },
  boardroom: { en: 'Boardroom', th: 'บอร์ดบริหาร' },
  manager_era: { en: 'Manager Era', th: 'ยุคผู้จัดการทีม' },
};

export const PRE_MATCH_INSTRUCTION_LABELS: Record<
  PreMatchInstruction,
  TranslationPair & { descEn: string; descTh: string }
> = {
  attack_channels: {
    en: 'Attack Half-Space Channels',
    th: 'เจาะช่องว่างริมไลน์',
    descEn: 'Exploit gaps behind aggressive pressing fullbacks.',
    descTh: 'เจาะพื้นที่ว่างหลังแนวรับที่ดันสูง',
  },
  control_midfield: {
    en: 'Control Midfield Tempo',
    th: 'คุมจังหวะแดนกลาง',
    descEn: 'Dominate central triangles to starve flank & counter service.',
    descTh: 'ครองบอลแดนกลางตัดเกมรุกและการสวนกลับคู่แข่ง',
  },
  compact_block: {
    en: 'Compact Central Block',
    th: 'แพ็กโซนกลางรัดกุม',
    descEn: 'Squeeze passing lanes against short-passing teams and spring counters.',
    descTh: 'บีบพื้นที่แดนกลางรับมือทีมต่อบอลแล้วโต้กลับไว',
  },
  target_man_link: {
    en: 'Direct Link-Up & Box Runs',
    th: 'เชื่อมเกมเจาะกรอบเขตโทษ',
    descEn: 'Pull deep defenders out of shape with wall-passes and runs.',
    descTh: 'ดึงเซ็นเตอร์คู่แข่งออกจากตำแหน่งด้วยการชิ่งบอลหน้ากรอบ',
  },
};

export const HALFTIME_ADJUSTMENT_LABELS: Record<
  HalftimeAdjustment,
  TranslationPair & { descEn: string; descTh: string }
> = {
  exploit_flanks: {
    en: 'Exploit Wide Flanks',
    th: 'เร่งเจาะทางริมเส้น',
    descEn: '+5% odds on wing breaks & 1v1 duels in 2nd half.',
    descTh: 'เพิ่มโอกาสสำเร็จ +5% ในจังหวะริมเส้นและดวลเดี่ยวครึ่งหลัง',
  },
  high_tempo_press: {
    en: 'High-Tempo Press',
    th: 'เพรสซิ่งความเร็วสูง',
    descEn: '+5% odds on midfield turnovers & high pressing plays.',
    descTh: 'เพิ่มโอกาสสำเร็จ +5% เมื่อแย่งบอลแดนกลางและเกมรับฉุกเฉิน',
  },
  counter_compact: {
    en: 'Counter & Compact Shield',
    th: 'รับแน่นแล้วรอโต้กลับ',
    descEn: '+4% odds on clearances, last-man tackles & 1v1 counters.',
    descTh: 'เพิ่มโอกาสสำเร็จ +4% ในการสกัดกั้นและการโต้กลับเร็ว',
  },
  roam_free: {
    en: 'Roam Free Between Lines',
    th: 'ขยับอิสระเชื่อมเกมรุก',
    descEn: '+5% odds on edge-of-box shots, free kicks & transitions.',
    descTh: 'เพิ่มโอกาสสำเร็จ +5% จังหวะหน้ากรอบ ฟรีคิก และเปลี่ยนรับเป็นรุก',
  },
};

export const OFF_BALL_COMMAND_LABELS: Record<
  OffBallCommand,
  TranslationPair & { descEn: string; descTh: string }
> = {
  make_run: {
    en: 'Make Run',
    th: 'วิ่งทำทาง',
    descEn: 'Push behind defense (+Attack, Higher Stamina)',
    descTh: 'สอดทะลุแนวรับ (+เกมรุก ใช้ความฟิตมากขึ้น)',
  },
  drop_deep: {
    en: 'Drop Deep',
    th: 'ถอยเชื่อมบอล',
    descEn: 'Link midfield build-up (+Control, Balanced Stamina)',
    descTh: 'ถอยมารับบอลเชื่อมเกม (+คุมเกม ใช้ความฟิตปานกลาง)',
  },
  high_press: {
    en: 'High Press',
    th: 'ไล่เพรสซิ่ง',
    descEn: 'Hound ball carriers (+Pressing, Peak Stamina Cost)',
    descTh: 'ไล่บีบตัวครองบอล (+กดดันคู่แข่ง กินแรงสูงสุด)',
  },
  hold_conserve: {
    en: 'Conserve',
    th: 'คุมโซนประหยัดแรง',
    descEn: 'Hold shape & recover legs (-28% Stamina Drain)',
    descTh: 'รักษาโซนประหยัดพลัง (- 28% อัตราเสียความฟิต)',
  },
};

export const SCOUT_STATUS_LABELS: Record<ScoutInterestEntry['scoutStatus'], TranslationPair> = {
  monitoring: { en: 'Monitoring', th: 'กำลังจับตาดูฟอร์ม' },
  shortlisted: { en: 'Shortlisted', th: 'อยู่ในรายชื่อเป้าหมาย' },
  preparing_bid: { en: 'Preparing Bid', th: 'เตรียมยื่นข้อเสนอ' },
};

export const RIVALRY_STATUS_LABELS: Record<SquadRivalryState['playerStartingStatus'], TranslationPair> = {
  captain: { en: 'Club Captain', th: 'กัปตันตัวจริง' },
  starting_xi: { en: 'Starting XI', th: 'ตัวจริงอันดับ 1' },
  impact_sub: { en: 'Impact Sub', th: 'ตัวสำรองทีเด็ด' },
  reserves: { en: 'Reserves / Rehab', th: 'ชุดสำรอง / ฟื้นฟู' },
};

export const TACTICAL_STYLE_LABELS: Record<TacticalStyle, TranslationPair> = {
  gegenpress: { en: 'Gegenpress', th: 'เพรสซิ่งหนักแดนบน' },
  counter: { en: 'Counter-Attack', th: 'รับแล้วโต้กลับเร็ว' },
  tiki_taka: { en: 'Tiki-Taka', th: 'ต่อบอลสั้นครองเกม' },
  low_block: { en: 'Low Block', th: 'ตั้งรับลึกเหนียวแน่น' },
  wing_play: { en: 'Wing Play', th: 'โจมตีทางริมเส้น' },
};

export function getTacticalStyleLabel(style: TacticalStyle, lang: Language): string {
  const entry = TACTICAL_STYLE_LABELS[style];
  if (!entry) return style;
  return tr(lang, entry.en, entry.th);
}

export const SQUAD_ROLE_LABELS: Record<SquadRole, TranslationPair> = {
  prospect: { en: 'Prospect', th: 'ดาวรุ่งฝึกหัด' },
  rotation: { en: 'Rotation', th: 'ตัวหมุนเวียน' },
  starter: { en: 'First-Team Starter', th: 'ตัวจริงสโมสร' },
  key_star: { en: 'Key Star', th: 'ซูเปอร์สตาร์หลัก' },
  captain: { en: 'Club Captain', th: 'กัปตันทีม' },
};

export function getSquadRoleLabel(role: SquadRole, lang: Language): string {
  const entry = SQUAD_ROLE_LABELS[role];
  if (!entry) return role;
  return tr(lang, entry.en, entry.th);
}

export const I18N = {
  appTitle: {
    en: 'Football Player Life',
    th: 'ชีวิตนักฟุตบอล',
  },
  appEdition: {
    en: '1 in 8,000,000,000 Edition',
    th: 'เวอร์ชัน 1 ใน 8,000,000,000',
  },
  creatorCredit: {
    en: 'Created by auto',
    th: 'จัดทำโดยออโต้',
  },
  birthrightPlaque: {
    en: "You don't need to be born with everything—building your legacy from nothing is far more thrilling!",
    th: 'ไม่ต้องเกิดมามีทุกอย่างเริ่มสร้างจากศูนย์สิท้าทายกว่าตั้งเยอะ!',
  },
  newCareer: {
    en: 'New Career',
    th: 'เริ่มเส้นทางใหม่',
  },
  continueCareer: {
    en: 'Continue Career',
    th: 'เล่นต่อจากเซฟ',
  },
  hallOfFame: {
    en: 'Hall of Fame',
    th: 'หอเกียรติยศ',
  },
  saveSlots: {
    en: 'Save Slots',
    th: 'ช่องบันทึกเกม',
  },
  settings: {
    en: 'Settings',
    th: 'ตั้งค่าระบบ',
  },
  close: {
    en: 'Close',
    th: 'ปิดหน้าต่าง',
  },
  language: {
    en: 'Language',
    th: 'ภาษาแสดงผล',
  },
  thaiFont: {
    en: 'Thai Display Font',
    th: 'ฟอนต์ภาษาไทย',
  },
  uiScale: {
    en: 'UI Scale',
    th: 'ขนาดหน้าจอ UI',
  },
  autoFitViewport: {
    en: 'Auto-Fit to Screen',
    th: 'ปรับขนาดพอดีหน้าจออัตโนมัติ',
  },
  bgmVolume: {
    en: 'BGM Volume',
    th: 'ระดับเสียงเพลง BGM',
  },
  sfxVolume: {
    en: 'SFX Volume',
    th: 'ระดับเสียงเอฟเฟกต์ SFX',
  },
  mute: {
    en: 'Mute',
    th: 'ปิดเสียง',
  },
  unmute: {
    en: 'On',
    th: 'เปิดเสียง',
  },
  matchSpeed: {
    en: 'Match Sim Speed',
    th: 'ความเร็วจำลองการแข่ง',
  },
  reducedMotion: {
    en: 'Reduced Motion',
    th: 'ลดแอนิเมชันเพื่อถนอมสายตา',
  },
  backToTitle: {
    en: 'Return to Title',
    th: 'กลับหน้าแรก',
  },
  exportSave: {
    en: 'Export JSON Save',
    th: 'ส่งออกไฟล์เซฟ JSON',
  },
  importSave: {
    en: 'Import JSON Save',
    th: 'นำเข้าไฟล์เซฟ JSON',
  },
  createTitle: {
    en: 'Forge Your Destiny',
    th: 'กำหนดตัวตนและชะตาชีวิต',
  },
  playerIdentity: {
    en: 'Player Identity & Etheria Pixel Studio',
    th: 'ข้อมูลนักเตะและสตูดิโอตัวละคร 16-bit',
  },
  randomizeAppearance: {
    en: 'Randomize Look',
    th: 'สุ่มรูปลักษณ์',
  },
  fateDeterminedTitle: {
    en: 'Fate-Determined Origin (Non-Selectable)',
    th: 'ชาติกำเนิดตามโชคชะตา (ไม่สามารถเลือกเองได้)',
  },
  fateNotice: {
    en: 'Your birth nation, football tier, family wealth, physique, and hidden ceiling are strictly rolled by World Seed.',
    th: 'ประเทศเกิด ระดับวงการฟุตบอล ฐานะครอบครัว รูปร่าง และเพดานพรสวรรค์ถูกสุ่มจาก World Seed ทั้งหมด',
  },
  rerollDestiny: {
    en: 'Reroll Destiny (Free)',
    th: 'สุ่มชะตาชีวิตใหม่ (ฟรี)',
  },
  beginCareer: {
    en: 'Kick Off Career',
    th: 'เริ่มต้นเส้นทางอาชีพ',
  },
  playerName: {
    en: 'Player Name',
    th: 'ชื่อนักเตะ',
  },
  gender: {
    en: 'Division / Gender',
    th: 'ประเภทการแข่งขัน',
  },
  male: {
    en: "Men's Football",
    th: 'ฟุตบอลชาย',
  },
  female: {
    en: "Women's Football",
    th: 'ฟุตบอลหญิง',
  },
  worldSeed: {
    en: 'World Seed',
    th: 'รหัสโลก World Seed',
  },
  starterPosition: {
    en: 'Starter Position Focus',
    th: 'ตำแหน่งเริ่มต้นที่ฝึกฝน',
  },
  faceShape: {
    en: 'Face & Jaw',
    th: 'โครงหน้าและกราม',
  },
  skinTone: {
    en: 'Skin Tone',
    th: 'สีผิว',
  },
  hairStyle: {
    en: 'Hairstyle',
    th: 'ทรงผม',
  },
  hairColor: {
    en: 'Hair Color',
    th: 'สีผม',
  },
  facialHair: {
    en: 'Facial Hair',
    th: 'หนวดเครา',
  },
  eyebrowStyle: {
    en: 'Eyebrows',
    th: 'ทรงคิ้ว',
  },
  eyeShape: {
    en: 'Eye Style',
    th: 'ทรงตา',
  },
  eyeColor: {
    en: 'Iris Color',
    th: 'สีดวงตา',
  },
  marking: {
    en: 'Face Marking',
    th: 'รอยแผลและพลาสเตอร์',
  },
  accessory: {
    en: 'Accessory',
    th: 'เครื่องประดับ',
  },
  kitStyle: {
    en: 'Kit / Attire',
    th: 'ลวดลายชุดแข่ง',
  },
  birthNation: {
    en: 'Birth Nation',
    th: 'ประเทศเกิด',
  },
  footballTier: {
    en: 'Football Region Tier',
    th: 'ระดับวงการฟุตบอล',
  },
  familyStanding: {
    en: 'Family Background',
    th: 'ฐานะครอบครัว',
  },
  heightBuild: {
    en: 'Frame & Height',
    th: 'รูปร่างและส่วนสูง',
  },
  dominantFoot: {
    en: 'Dominant Foot',
    th: 'เท้าที่ถนัด',
  },
  hiddenPotentialHint: {
    en: 'Hidden Ceiling',
    th: 'เพดานพรสวรรค์ซ่อนเร้น',
  },
  wealth_destitute: {
    en: 'Street-Level Poverty',
    th: 'ยากจนระดับข้างถนน',
  },
  wealth_working: {
    en: 'Working-Class Household',
    th: 'ครอบครัวผู้ใช้แรงงาน',
  },
  wealth_middle: {
    en: 'Middle-Class Family',
    th: 'ครอบครัวชนชั้นกลาง',
  },
  wealth_wealthy: {
    en: 'Wealthy Sports Household',
    th: 'ครอบครัวฐานะดีสายกีฬา',
  },
  foot_right: {
    en: 'Right Foot',
    th: 'เท้าขวา',
  },
  foot_left: {
    en: 'Left Foot',
    th: 'เท้าซ้าย',
  },
  foot_both: {
    en: 'Two-Footed (Rare)',
    th: 'ถนัดสองเท้า (หายาก)',
  },
  build_lean: {
    en: 'Lean & Agile',
    th: 'ผอมเพรียวคล่องตัว',
  },
  build_athletic: {
    en: 'Balanced Athletic',
    th: 'สมส่วนนักกีฬา',
  },
  build_stocky: {
    en: 'Stocky Powerhouse',
    th: 'ล่ำสันแข็งแกร่ง',
  },
  build_towering: {
    en: 'Towering Aerial Frame',
    th: 'สูงใหญ่เด่นลูกกลางอากาศ',
  },
  tab_overview: {
    en: 'Club Hub',
    th: 'ศูนย์กลางอาชีพ',
  },
  tab_training: {
    en: 'Training & Health',
    th: 'ฝึกซ้อมและสุขภาพ',
  },
  tab_world: {
    en: 'World & Tables',
    th: 'ลีกและโลกฟุตบอล',
  },
  tab_transfers: {
    en: 'Contracts & Market',
    th: 'สัญญาและตลาดซื้อขาย',
  },
  tab_life: {
    en: 'Life & Finances',
    th: 'ชีวิตและการเงิน',
  },
  tab_legacy: {
    en: 'Trophies & Records',
    th: 'ถ้วยรางวัลและสถิติ',
  },
  advanceWeek: {
    en: 'Advance Week',
    th: 'ดำเนินสัปดาห์ถัดไป',
  },
  advanceThreeWeeks: {
    en: 'Advance 3 Weeks',
    th: 'ข้ามทีละ 3 สัปดาห์',
  },
  startingOffersTitle: {
    en: 'Starting Club Offers',
    th: 'ข้อเสนอสโมสรเริ่มต้นอาชีพ',
  },
  playMatch: {
    en: 'Play Matchday',
    th: 'ลงสนามนัดนี้',
  },
  retirePlayer: {
    en: 'Retire & Seal Legacy',
    th: 'แขวนสตั๊ดและสรุปตำนาน',
  },
  nextMatch: {
    en: 'Next Fixture',
    th: 'นัดการแข่งขันถัดไป',
  },
  seasonLabel: {
    en: 'Season',
    th: 'ฤดูกาล',
  },
  weekLabel: {
    en: 'Week',
    th: 'สัปดาห์',
  },
  ageLabel: {
    en: 'Age',
    th: 'อายุ',
  },
  ovrLabel: {
    en: 'OVR',
    th: 'พลังรวม OVR',
  },
  energyLabel: {
    en: 'Energy',
    th: 'พลังงาน',
  },
  moraleLabel: {
    en: 'Morale',
    th: 'ขวัญกำลังใจ',
  },
  sharpnessLabel: {
    en: 'Sharpness',
    th: 'ความเฉียบคม',
  },
  fundsLabel: {
    en: 'Funds',
    th: 'เงินทุนส่วนตัว',
  },
  kickoff: {
    en: 'Kick Off',
    th: 'เขี่ยบอลเริ่มแข่ง',
  },
  secondHalf: {
    en: 'Start 2nd Half',
    th: 'เริ่มครึ่งหลัง',
  },
  finishMatch: {
    en: 'Continue Career',
    th: 'กลับสู่ศูนย์กลางอาชีพ',
  },
  keyMomentTitle: {
    en: 'Key Highlight Moment',
    th: 'จังหวะสำคัญชี้ชะตา',
  },
  successOdds: {
    en: 'Success Odds',
    th: 'โอกาสสำเร็จ',
  },
  staminaHud: {
    en: 'Stamina',
    th: 'ความฟิต',
  },
  ratingHud: {
    en: 'Match Rating',
    th: 'เรตติ้งในสนาม',
  },
  mentality_defensive: {
    en: 'Defensive',
    th: 'เน้นเกมรับ',
  },
  mentality_balanced: {
    en: 'Balanced',
    th: 'สมดุล',
  },
  mentality_attacking: {
    en: 'Attacking',
    th: 'บุกเต็มกำลัง',
  },
  pauseMatch: {
    en: 'Pause',
    th: 'หยุดชั่วคราว',
  },
  resumeMatch: {
    en: 'Resume',
    th: 'เล่นต่อ',
  },
  skipToEnd: {
    en: 'Skip to End',
    th: 'จำลองจนจบเกม',
  },
  tacticalSlowMo: {
    en: 'Tactical Slow-Motion',
    th: 'สโลว์โมชันตัดสินใจ',
  },
  pausedStatus: {
    en: 'Paused',
    th: 'พักเกมชั่วคราว',
  },
  firstHalf: {
    en: 'First Half',
    th: 'ครึ่งแรก',
  },
  secondHalfLabel: {
    en: 'Second Half',
    th: 'ครึ่งหลัง',
  },
  halftimeLabel: {
    en: 'Half-Time',
    th: 'พักครึ่ง',
  },
  preMatchLabel: {
    en: 'Pre-Match',
    th: 'ก่อนเริ่มแข่ง',
  },
  fulltimeLabel: {
    en: 'Full Time',
    th: 'จบเกม',
  },
  broadcastCam: {
    en: 'Broadcast Cam',
    th: 'กล้องติดตามบอล',
  },
  fullPitchCam: {
    en: 'Full Pitch',
    th: 'มุมกว้างทั้งสนาม',
  },
  tapToContinue: {
    en: 'Tap anywhere to continue',
    th: 'แตะที่ใดก็ได้เพื่อเล่นต่อ',
  },
  noEmptySaveSlots: {
    en: 'No saved careers found yet.',
    th: 'ยังไม่มีข้อมูลเซฟอาชีพที่บันทึกไว้',
  },
  emptyHallOfFame: {
    en: 'No legends inducted into the Hall of Fame yet.',
    th: 'ยังไม่มีนักเตะระดับตำนานในหอเกียรติยศ',
  },
  derbyMatch: {
    en: 'DERBY CLASH',
    th: 'ดาร์บีแมตช์',
  },
  nationalTeamFixture: {
    en: 'NATIONAL XI',
    th: 'ทีมชาติ',
  },
  stadiumCapacity: {
    en: 'Capacity',
    th: 'ความจุ',
  },
  promoteZone: {
    en: 'Promotion Zone',
    th: 'พื้นที่เลื่อนชั้น',
  },
  relegateZone: {
    en: 'Relegation Zone',
    th: 'พื้นที่ตกชั้น',
  },
  championZone: {
    en: 'Champion',
    th: 'แชมป์ลีก',
  },
  allContinents: {
    en: 'All Continents',
    th: 'ทุกทวีป',
  },
  continent_europe: {
    en: 'Europe',
    th: 'ยุโรป',
  },
  continent_south_america: {
    en: 'South America',
    th: 'อเมริกาใต้',
  },
  continent_asia: {
    en: 'Asia',
    th: 'เอเชีย',
  },
  continent_north_america: {
    en: 'North America',
    th: 'อเมริกาเหนือ',
  },
  continent_africa: {
    en: 'Africa',
    th: 'แอฟริกา',
  },
  continent_oceania: {
    en: 'Oceania',
    th: 'โอเชียเนีย',
  },
  weeklyActionsLabel: {
    en: 'Block Actions (3 Wks)',
    th: 'แต้มกิจกรรมรอบ 3 สัปดาห์',
  },
  weeklyActionsExhausted: {
    en: 'Block action limit reached (0/9). Play match or advance 3 weeks.',
    th: 'ใช้แต้มกิจกรรมครบ 9/9 แล้ว กรุณาลงแข่งหรือข้ามทีละ 3 สัปดาห์',
  },
  freeRestUsedLabel: {
    en: 'Free rest used (3/3) — use Physio Clinic if needed.',
    th: 'ใช้สิทธิ์พักผ่อนฟรีครบ 3/3 แล้ว สามารถเข้าคลินิกกายภาพบำบัดได้',
  },
  physioUsedLabel: {
    en: 'Recovery limit reached for this 3-week block (3/3).',
    th: 'ใช้สิทธิ์ฟื้นฟูร่างกายครบโควตา 3/3 ในรอบ 3 สัปดาห์นี้แล้ว',
  },
  overtrainingWarning: {
    en: 'OVERTRAINING RISK: Energy below 30% risks muscular injury!',
    th: 'คำเตือนฝึกหนักเกินพิกัด: พลังงานต่ำกว่า 30% เสี่ยงกล้ามเนื้อฉีก!',
  },
  bootDurabilityLabel: {
    en: 'Match Boots Condition',
    th: 'สภาพรองเท้าสตั๊ดแข่ง',
  },
  repairBootsLabel: {
    en: 'Re-stud & Maintain Boots',
    th: 'ซ่อมบำรุงปุ่มสตั๊ด',
  },
  squadHierarchyLabel: {
    en: 'Squad Role',
    th: 'สถานะในทีม',
  },
  squadRivalryTitle: {
    en: 'Position Rivalry & Starting XI Battle',
    th: 'ศึกชิงตำแหน่งตัวจริงภายในทีม',
  },
  scoutWatchlistTitle: {
    en: 'Live Club Scout Radar',
    th: 'เรดาร์แมวมองสโมสรที่กำลังจับตาดู',
  },
  loyaltyOfferTitle: {
    en: 'Club Loyalty Counter-Offer',
    th: 'ข้อเสนอต่อสัญญารั้งตัวจากสโมสรปัจจุบัน',
  },
  signLoyaltyDeal: {
    en: 'Sign Loyalty Extension',
    th: 'เซ็นต่อสัญญาภักดี',
  },
  negotiateOfferBtn: {
    en: 'Counter-Negotiate',
    th: 'เจรจาต่อรองเงื่อนไข',
  },
  declineOfferBtn: {
    en: 'Decline',
    th: 'ปฏิเสธ',
  },
  scoutingReportTitle: {
    en: 'Pre-Match Opposition Scouting Report',
    th: 'รายงานสเกาท์คู่แข่งก่อนลงสนาม',
  },
  halftimeBriefingTitle: {
    en: 'Halftime Dressing Room Tactical Adjustment',
    th: 'ปรับแผนแท็กติกช่วงพักครึ่ง 45 นาที',
  },
  offBallControlTitle: {
    en: 'Off-Ball Live Command',
    th: 'คำสั่งเคลื่อนที่ขณะไม่มีบอล',
  },
  precisionTimingLabel: {
    en: 'Precision Execution Gauge',
    th: 'เกจจังหวะความแม่นยำ',
  },
  tacticalEdgeBadge: {
    en: '+12% Tactical Edge',
    th: '+12% ได้เปรียบแท็กติก',
  },
  outcomeCritical: {
    en: 'CRITICAL SUCCESS',
    th: 'สำเร็จระดับมาสเตอร์คลาส',
  },
  outcomeSuccess: {
    en: 'OUTCOME RESOLVED',
    th: 'ผลลัพธ์สำเร็จลุล่วง',
  },
  outcomeBackfire: {
    en: 'BACKFIRED',
    th: 'เกิดผลกระทบพลิกผัน',
  },
  signatureMoveBadge: {
    en: 'SIGNATURE',
    th: 'ท่าไม้ตาย',
  },
  signatureMovesTitle: {
    en: 'Signature Moves Arsenal',
    th: 'คลังท่าไม้ตายประจำตัว',
  },
  innateSignatureTitle: {
    en: 'Innate Signature Move',
    th: 'ท่าไม้ตายประจำตัวแรกเกิด',
  },
  rerollSignatureMove: {
    en: 'Gacha Signature Roll',
    th: 'สุ่มท่าไม้ตายใหม่',
  },
  staminaCostLabel: {
    en: 'Stamina Cost',
    th: 'ใช้พลังกาย',
  },
  cooldownLabel: {
    en: 'Cooldown',
    th: 'คูลดาวน์',
  },
  equippedMovesLabel: {
    en: 'Equipped Signature Moves',
    th: 'ท่าไม้ตายที่ติดตั้ง',
  },
  signatureUnlockedToast: {
    en: 'NEW SIGNATURE MOVE UNLOCKED!',
    th: 'ปลดล็อกท่าไม้ตายใหม่สำเร็จ!',
  },
} as const;
