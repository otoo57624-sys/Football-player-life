import { enforceThaiBilateralSpacing } from './i18n';
import type { Club, MatchBanterBubble, PlayerRole } from '../engine/types';

export const DREAM_TEAM_CLUB_ID = 'club_tha_t1_drm';
export const DREAM_TEAM_CODE = 'DRM';

export const DREAM_TEAM_STAFF = {
  managerName: 'Pathapee',
  managerNameTh: 'ปฐพี',
  managerTitleEn: 'Touchline Storyteller',
  managerTitleTh: 'โค้ชสายเล่าเรื่องข้างสนาม',
  sponsorName: 'Daniel',
  sponsorNameTh: 'แดเนียล',
  sponsorTitleEn: 'Main Patron & Golden Dome Sponsor',
  sponsorTitleTh: 'สปอนเซอร์ใหญ่สายเปย์',
  ballBoyName: 'Film',
  ballBoyNameTh: 'ฟิล์ม',
  ballBoyNicknameEn: 'Wildcard Ball Boy (Ai Ba)',
  ballBoyNicknameTh: 'เด็กเก็บบอลสุดป่วน (ไอ้บ้า)',
} as const;

export type DreamTeamPlayerSpec = {
  id: string;
  name: string;
  nameTh: string;
  role: PlayerRole;
  startingXI: boolean;
  age: number;
  ovr: number;
  potential: number;
  egoLevel: number;
  isYouthProspect: boolean;
  personalityTagEn: string;
  personalityTagTh: string;
};

export const DREAM_TEAM_SQUAD_SPECS: DreamTeamPlayerSpec[] = [
  // ================= STARTING XI (11) =================
  {
    id: 'tm_drm_ohm',
    name: 'Ohm',
    nameTh: 'โอม',
    role: 'GK',
    startingXI: true,
    age: 26,
    ovr: 79,
    potential: 83,
    egoLevel: 38,
    isYouthProspect: false,
    personalityTagEn: 'Calm No.1 Keeper',
    personalityTagTh: 'มือหนึ่งสุดนิ่งคอยคุมแนวรับ',
  },
  {
    id: 'tm_drm_smart',
    name: 'Smart',
    nameTh: 'สมาร์ท',
    role: 'LB',
    startingXI: true,
    age: 23,
    ovr: 77,
    potential: 83,
    egoLevel: 44,
    isYouthProspect: false,
    personalityTagEn: 'Overlapping Tactical Fullback',
    personalityTagTh: 'แบ็กซ้ายจอมเติมเกมมีวินัย',
  },
  {
    id: 'tm_drm_ter',
    name: 'Ter',
    nameTh: 'เต๋อ',
    role: 'CB',
    startingXI: true,
    age: 27,
    ovr: 79,
    potential: 82,
    egoLevel: 45,
    isYouthProspect: false,
    personalityTagEn: 'No-Nonsense Aerial Stopper',
    personalityTagTh: 'เซนเตอร์จอมโขกสกัดขาด',
  },
  {
    id: 'tm_drm_korn',
    name: 'Korn',
    nameTh: 'กร',
    role: 'CB',
    startingXI: true,
    age: 25,
    ovr: 78,
    potential: 83,
    egoLevel: 42,
    isYouthProspect: false,
    personalityTagEn: 'Ball-Playing Defensive Anchor',
    personalityTagTh: 'กองหลังออกบอลเนียนสายคุมจังหวะ',
  },
  {
    id: 'tm_drm_mheepooh',
    name: 'Mhee Pooh',
    nameTh: 'หมีพูห์',
    role: 'RB',
    startingXI: true,
    age: 24,
    ovr: 77,
    potential: 82,
    egoLevel: 40,
    isYouthProspect: false,
    personalityTagEn: 'Cheerful Wing Guardian',
    personalityTagTh: 'แบ็กขวาอารมณ์ดีที่เบียดไม่เคยล้ม',
  },
  {
    id: 'tm_drm_wai',
    name: 'Wai',
    nameTh: 'หวาย',
    role: 'CM',
    startingXI: true,
    age: 25,
    ovr: 80,
    potential: 84,
    egoLevel: 89,
    isYouthProspect: false,
    personalityTagEn: 'Relentless Trash-Talker (Zero-Trophy Past)',
    personalityTagTh: 'สายด่าหมดโลก แม้อดีตทีมเก่าได้แชมป์ 0 ใบ',
  },
  {
    id: 'tm_drm_bonus',
    name: 'Bonus',
    nameTh: 'โบนัส',
    role: 'CDM',
    startingXI: true,
    age: 26,
    ovr: 79,
    potential: 83,
    egoLevel: 46,
    isYouthProspect: false,
    personalityTagEn: 'Composed Ball-Winning Pivot',
    personalityTagTh: 'กลางรับตัวตัดเกมสุดเนียนคอยป้อนให้ทีม',
  },
  {
    id: 'tm_drm_natee',
    name: 'Natee',
    nameTh: 'นที',
    role: 'CM',
    startingXI: true,
    age: 22,
    ovr: 77,
    potential: 84,
    egoLevel: 50,
    isYouthProspect: false,
    personalityTagEn: 'Endless 90-Min Engine, Brick First Touch',
    personalityTagTh: 'วิ่งทั้งเกมไม่มีหมด แต่เฟิสต์ touch โคตรกาก',
  },
  {
    id: 'tm_drm_jeng',
    name: 'Jeng',
    nameTh: 'เจ๋ง',
    role: 'ST',
    startingXI: true,
    age: 23,
    ovr: 81,
    potential: 87,
    egoLevel: 84,
    isYouthProspect: false,
    personalityTagEn: 'Cocky Finisher Who Trolls Coach Pathapee',
    personalityTagTh: 'กองหน้าจอมกวนตีนที่ชอบปั่นประสาทโค้ช ปฐพี',
  },
  {
    id: 'tm_drm_man',
    name: 'Man',
    nameTh: 'มั่น',
    role: 'LW',
    startingXI: true,
    age: 24,
    ovr: 79,
    potential: 85,
    egoLevel: 82,
    isYouthProspect: false,
    personalityTagEn: 'Stepover Addict Who Refuses to Shoot',
    personalityTagTh: 'สายล็อกหลบ ล็อกวนอยู่นั่นแหละแต่ไม่ยอมยิง',
  },
  {
    id: 'tm_drm_iphone',
    name: 'iPhone',
    nameTh: 'ไอโฟน',
    role: 'RW',
    startingXI: true,
    age: 21,
    ovr: 78,
    potential: 87,
    egoLevel: 65,
    isYouthProspect: true,
    personalityTagEn: 'Hyper-Speed Tech-Obsessed Winger',
    personalityTagTh: 'ปีกขวาความเร็วแสงสายอัปเดตเทรนด์ตลอดเวลา',
  },

  // ================= SUBSTITUTES / RESERVES (11) =================
  {
    id: 'tm_drm_gino',
    name: 'Gino',
    nameTh: 'จีโน่',
    role: 'GK',
    startingXI: false,
    age: 28,
    ovr: 74,
    potential: 76,
    egoLevel: 25,
    isYouthProspect: false,
    personalityTagEn: 'Perpetually Burnt-Out Backup Keeper',
    personalityTagTh: 'โกลสำรองสายหมดไฟ โดนเพื่อนร่วมทีมแซวยับ',
  },
  {
    id: 'tm_drm_klangto',
    name: 'Klang-To',
    nameTh: 'กลางโต้',
    role: 'CB',
    startingXI: false,
    age: 24,
    ovr: 74,
    potential: 79,
    egoLevel: 44,
    isYouthProspect: false,
    personalityTagEn: 'Counter-Attacking Long-Ball Stopper',
    personalityTagTh: 'เซนเตอร์สายสาดบอลยาวเปิดเกมโต้กลับ',
  },
  {
    id: 'tm_drm_khonkhaobokkumaikaeng',
    name: 'Khon Khao Bok Ku Mai Kaeng',
    nameTh: 'คนเขาบอกกูไม่แกง',
    role: 'LB',
    startingXI: false,
    age: 23,
    ovr: 74,
    potential: 80,
    egoLevel: 72,
    isYouthProspect: false,
    personalityTagEn: 'Swears He Never Throws Matches',
    personalityTagTh: 'สาบานทุกนัดว่าไม่มีทางแกงเพื่อนร่วมทีม',
  },
  {
    id: 'tm_drm_tonkla',
    name: 'Tonkla',
    nameTh: 'ต้นกล้า',
    role: 'RB',
    startingXI: false,
    age: 19,
    ovr: 73,
    potential: 85,
    egoLevel: 36,
    isYouthProspect: true,
    personalityTagEn: 'Hungry Academy Wingback Prospect',
    personalityTagTh: 'ดาวรุ่งอคาเดมีสายขยันวิ่งขึ้นสุดลงสุด',
  },
  {
    id: 'tm_drm_aj',
    name: 'AJ',
    nameTh: 'เอเจ',
    role: 'CAM',
    startingXI: false,
    age: 21,
    ovr: 76,
    potential: 85,
    egoLevel: 58,
    isYouthProspect: true,
    personalityTagEn: 'Creative Super-Sub Playmaker',
    personalityTagTh: 'เพลย์เมกเกอร์จอมจ่ายคิลเลอร์พาสยามลงสำรอง',
  },
  {
    id: 'tm_drm_kankan',
    name: 'Kankan',
    nameTh: 'กันกัน',
    role: 'CM',
    startingXI: false,
    age: 22,
    ovr: 74,
    potential: 81,
    egoLevel: 49,
    isYouthProspect: false,
    personalityTagEn: 'Box-to-Box Pressing Utility Mid',
    personalityTagTh: 'มิดฟิลด์สายเพรสซิ่งวิ่งไล่กวดไม่ปล่อย',
  },
  {
    id: 'tm_drm_porsche',
    name: 'Porsche',
    nameTh: 'พอช',
    role: 'CDM',
    startingXI: false,
    age: 25,
    ovr: 75,
    potential: 79,
    egoLevel: 55,
    isYouthProspect: false,
    personalityTagEn: 'Turbo-Charged Defensive Enforcer',
    personalityTagTh: 'กลางรับเครื่องยนต์เทอร์โบสายกวาดล้างหน้ากรอบ',
  },
  {
    id: 'tm_drm_kawin',
    name: 'Kawin',
    nameTh: 'กวิน',
    role: 'ST',
    startingXI: false,
    age: 20,
    ovr: 75,
    potential: 86,
    egoLevel: 52,
    isYouthProspect: true,
    personalityTagEn: 'Clinical Young Poacher',
    personalityTagTh: 'หัวหอกดาวรุ่งจอมเข้าฮอสในกรอบเขตโทษ',
  },
  {
    id: 'tm_drm_kimchi',
    name: 'Kimchi',
    nameTh: 'กิมจิ',
    role: 'LW',
    startingXI: false,
    age: 22,
    ovr: 74,
    potential: 82,
    egoLevel: 54,
    isYouthProspect: false,
    personalityTagEn: 'Spicy Flare Winger',
    personalityTagTh: 'ปีกซ้ายสายพริ้วสไตล์จี๊ดจ๊าดเผ็ดร้อน',
  },
  {
    id: 'tm_drm_namphet',
    name: 'Namphet',
    nameTh: 'น้ำเพชร',
    role: 'RW',
    startingXI: false,
    age: 21,
    ovr: 74,
    potential: 83,
    egoLevel: 47,
    isYouthProspect: true,
    personalityTagEn: 'Sparkling Curve-Shot Specialist',
    personalityTagTh: 'ปีกขวาเท้าชั่งทองสายปั่นโค้งเสียบเสาไกล',
  },
  {
    id: 'tm_drm_kaew',
    name: 'Kaew',
    nameTh: 'แก้ว',
    role: 'ST',
    startingXI: false,
    age: 26,
    ovr: 75,
    potential: 78,
    egoLevel: 48,
    isYouthProspect: false,
    personalityTagEn: 'Aerial Target-Man Impact Sub',
    personalityTagTh: 'กองหน้าร่างแกร่งสายโหม่งชงท้ายเกม',
  },
];

export type DreamTeamBanterEntry = {
  id: string;
  context: 'pre_match' | 'attack' | 'miss_or_save' | 'goal' | 'locker';
  speakerName: string;
  roleLabelEn: string;
  roleLabelTh: string;
  tone: MatchBanterBubble['tone'];
  textEn: string;
  textTh: string;
};

export const DREAM_TEAM_BANTER_LINES: DreamTeamBanterEntry[] = [
  {
    id: 'banter_pathapee_98',
    context: 'pre_match',
    speakerName: 'Coach Pathapee',
    roleLabelEn: 'Touchline Storyteller',
    roleLabelTh: 'โค้ชสายเล่าเรื่อง',
    tone: 'story',
    textEn:
      'Listen lads, back in 1998 I nutmegged three defenders in the pouring rain before scoring from halfway... Wait, kickoff already started?',
    textTh:
      'ฟังนะเด็ก ๆ สมัยปี 1998 โค้ชแตะลอดขากองหลังสามคนกลางสายฝนแล้วซัดครึ่งสนาม... อ้าว กรรมการเป่าเขี่ยบอลแล้วเหรอ',
  },
  {
    id: 'banter_wai_zero_trophy',
    context: 'pre_match',
    speakerName: 'Wai',
    roleLabelEn: 'Trash-Talk CM',
    roleLabelTh: 'หวาย สายด่าหมดโลก',
    tone: 'roast',
    textEn:
      'Your whole midfield touches the ball like bricks! Even my old club—okay we won zero trophies—still played sharper than you clowns!',
    textTh:
      'กองกลางพวกเอ็งจับบอลอย่างกับท่อนไม้ ทีมเก่าข้าถึงจะไม่เคยได้แชมป์สักถ้วยยังเล่นเนียนกว่าพวกเอ็งทั้งทีมเลย',
  },
  {
    id: 'banter_gino_burnout',
    context: 'locker',
    speakerName: 'Gino',
    roleLabelEn: 'Burnt-Out GK',
    roleLabelTh: 'จีโน่ โกลสายหมดไฟ',
    tone: 'burnout',
    textEn:
      'I literally have zero battery left today... Someone wake me up only if Ohm pulls a hamstring, please.',
    textTh:
      'วันนี้แบตในตัวข้าเหลือ 0% จริง ๆ อย่าเพิ่งชวนคุยนะ ถ้า โอม ไม่เจ็บก็ปล่อยข้านั่งถอนหายใจเงียบ ๆ เถอะ',
  },
  {
    id: 'banter_wai_roast_gino',
    context: 'locker',
    speakerName: 'Wai',
    roleLabelEn: 'Locker-Room Menace',
    roleLabelTh: 'หวาย สายปั่น',
    tone: 'roast',
    textEn:
      'Look at Gino yawning before warm-up! Bro looks burnt out just lacing up his gloves while Daniel is paying for turf upkeep!',
    textTh:
      'ดู จีโน่ หาวตั้งแต่ยังไม่ทันวอร์มสิ หมดไฟตั้งแต่ใส่ถุงมือแล้วมั้ง เกรงใจสปอนเซอร์ แดเนียล ที่จ่ายค่าสนามบ้าง',
  },
  {
    id: 'banter_jeng_troll_coach',
    context: 'goal',
    speakerName: 'Jeng',
    roleLabelEn: 'Troublemaker ST',
    roleLabelTh: 'เจ๋ง สายกวนตีนโค้ช',
    tone: 'chaos',
    textEn:
      'Hey Coach Pathapee! Was that finish better than your 1998 story or do we need a halftime PowerPoint?',
    textTh:
      'โค้ช ปฐพี ดูไว้นะครับ ลูกเมื่อกี้คมกว่าเรื่องเล่าปี 1998 ของโค้ชหรือยัง หรือต้องรอฟังต่อช่วงพักครึ่ง',
  },
  {
    id: 'banter_man_dribble_no_shoot',
    context: 'attack',
    speakerName: 'Man',
    roleLabelEn: 'Dribble Addict LW',
    roleLabelTh: 'มั่น สายล็อกหลบไม่ยิง',
    tone: 'chaos',
    textEn:
      'Just one more stepover! Watch me cook this fullback—no, wait, let me cut back and dribble past him a fourth time instead of shooting!',
    textTh:
      'ขออีกจังหวะเดียว เดี๋ยวล็อกหลบแบ็กขวาให้ดู... เดี๋ยวนะ ขอหักกลับมาล็อกซ้ำรอบที่ 4 ก่อน ยังไม่ยิงหรอก',
  },
  {
    id: 'banter_natee_touch',
    context: 'miss_or_save',
    speakerName: 'Natee',
    roleLabelEn: '90-Min Engine CM',
    roleLabelTh: 'นที เครื่องจักรเฟิสต์ touch พัง',
    tone: 'roast',
    textEn:
      'Sorry boys, ran 13 km already—lungs feel fresh, shame my first touch just launched the ball into row Z!',
    textTh:
      'โทษทีเพื่อน ข้าวิ่งมา 13 กิโลเมตรแล้วยังไม่เหนื่อยเลย เสียอย่างเดียว เฟิสต์ touch เมื่อกี้บอลกระเด็นขึ้นอัฒจันทร์ไปแล้ว',
  },
  {
    id: 'banter_film_ballboy',
    context: 'attack',
    speakerName: 'Ball Boy Film',
    roleLabelEn: 'Wildcard (Ai Ba)',
    roleLabelTh: 'ฟิล์ม ไอ้บ้าข้างสนาม',
    tone: 'chaos',
    textEn:
      'HEEEEY! Catch this throw-in quick before I punt both match balls onto the roof! Let us go Dream Team!',
    textTh:
      'เฮ้ย รีบรับบอลทุ่มเร็ว เดี๋ยวข้าเตะบอลขึ้นหลังคาสนาม แดเนียล ทั้งสองลูกนะโว้ย ลุยเลย ดรีมทีม',
  },
  {
    id: 'banter_daniel_sponsor',
    context: 'goal',
    speakerName: 'Sponsor Daniel',
    roleLabelEn: 'Main Sponsor',
    roleLabelTh: 'แดเนียล สปอนเซอร์หลัก',
    tone: 'story',
    textEn:
      'Brilliant strike! Keep attacking like that and Daniel Golden Dome is doubling the pizza & recovery budget tonight!',
    textTh:
      'ยิงได้โคตรสวย เล่นบุกแบบนี้เดี๋ยว แดเนียล จัดงบพิซซ่าและโบนัสฟื้นฟูหลังเกมให้ชุดใหญ่คืนนี้เลย',
  },
  {
    id: 'banter_kaeng_defense',
    context: 'miss_or_save',
    speakerName: 'Khon Khao Bok Ku Mai Kaeng',
    roleLabelEn: 'Honest Defender',
    roleLabelTh: 'คนเขาบอกกูไม่แกง',
    tone: 'chaos',
    textEn:
      'Hey! Everyone claims I throw games—I literally cleared that off the line! Tell Wai to apologize right now!',
    textTh:
      'เห็นไหมเมื่อกี้สกัดจากเส้นประตูเลยนะ คนเขาบอกกูไม่แกง ก็คือไม่แกงจริงโว้ย บอกไอ้ หวาย ให้ขอโทษเดี๋ยวนี้',
  },
  {
    id: 'banter_iphone_speed',
    context: 'attack',
    speakerName: 'iPhone',
    roleLabelEn: 'Turbo Winger',
    roleLabelTh: 'ไอโฟน ปีกความเร็วแสง',
    tone: 'story',
    textEn:
      'Running on 100% battery down the touchline! Pass it into space before Coach Pathapee finishes Chapter 4 of his memoir!',
    textTh:
      'แบต 100% พร้อมสปรินต์ริมเส้นแล้ว จ่ายทะลุช่องมาได้เลย ก่อนโค้ช ปฐพี จะเล่าประวัติชีวิตบทที่ 4 จบ',
  },
  {
    id: 'banter_pathapee_midmatch',
    context: 'miss_or_save',
    speakerName: 'Coach Pathapee',
    roleLabelEn: 'Touchline Storyteller',
    roleLabelTh: 'โค้ชสายเล่าเรื่อง',
    tone: 'story',
    textEn:
      'That reminds me of a rainy night in Nakhon Sawan! Bonus, tell Jeng to stop smirking and press the center-back!',
    textTh:
      'จังหวะเมื่อกี้ทำให้นึกถึงเกมกลางฝนที่นครสวรรค์เลย โบนัส บอกไอ้ เจ๋ง เลิกทำหน้ากวนตีนแล้วไปเพรสเซนเตอร์ด้วย',
  },
];

export function isDreamTeamClub(
  clubOrId?: Pick<Club, 'id' | 'name' | 'shortCode'> | string | null,
): boolean {
  if (!clubOrId) return false;
  if (typeof clubOrId === 'string') {
    return clubOrId === DREAM_TEAM_CLUB_ID || clubOrId.toLowerCase() === 'dream team';
  }
  return (
    clubOrId.id === DREAM_TEAM_CLUB_ID ||
    clubOrId.shortCode === DREAM_TEAM_CODE ||
    clubOrId.name.toLowerCase() === 'dream team'
  );
}

export function pickDreamTeamBanter(
  seed: number,
  context: DreamTeamBanterEntry['context'] | 'any',
  teamSide: 'home' | 'away',
  minute: number,
): MatchBanterBubble {
  const pool =
    context === 'any'
      ? DREAM_TEAM_BANTER_LINES
      : DREAM_TEAM_BANTER_LINES.filter((b) => b.context === context);
  const effectivePool = pool.length > 0 ? pool : DREAM_TEAM_BANTER_LINES;
  const idx = Math.abs(Math.floor(seed)) % effectivePool.length;
  const picked = effectivePool[idx]!;
  return {
    id: `${picked.id}_${minute}_${idx}`,
    speakerName: picked.speakerName,
    roleLabelEn: picked.roleLabelEn,
    roleLabelTh: enforceThaiBilateralSpacing(picked.roleLabelTh),
    textEn: picked.textEn,
    textTh: enforceThaiBilateralSpacing(picked.textTh),
    team: teamSide,
    minute,
    tone: picked.tone,
  };
}
