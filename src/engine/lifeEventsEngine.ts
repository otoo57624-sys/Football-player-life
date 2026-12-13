import { computeTalentModifiers } from '../data/birthTalentsCatalog';
import { DREAM_TEAM_CLUB_ID } from '../data/dreamTeamCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import { DOMAIN_INJURY_AND_INTERNATIONAL_EVENTS } from '../data/lifeEvents/domainInjuryAndInternational';
import { DOMAIN_LOCKER_AND_RIVALS_EVENTS } from '../data/lifeEvents/domainLockerAndRivals';
import { DOMAIN_MANAGER_AND_FAMILY_EVENTS } from '../data/lifeEvents/domainManagerAndFamily';
import { DOMAIN_MEDIA_AND_SPONSOR_EVENTS } from '../data/lifeEvents/domainMediaAndSponsor';
import {
  inferEventBackdrop,
  makeEvent,
  resolveChainMemoryCallback,
} from '../data/lifeEvents/helpers';
import { THREE_STAGE_STORY_CHAINS } from '../data/lifeEvents/storyChains';
import { seededRandom } from './prng';
import {
  applyPersonalStoryOutcome,
  buildPersonalStoryTokenContext,
  evaluateEligiblePersonalStories,
  PERSONAL_STORY_EVENTS,
} from './personalStoriesEngine';
import type {
  Attributes,
  LifeEvent,
  LifeEventCheckStat,
  LifeEventChoice,
  LifeEventOutcomeTier,
  PendingStoryFollowUp,
  PlayerState,
  PlaystyleTraitId,
  ResolvedLifeEventResult,
  WorldState,
} from './types';
import { calculateOvr } from './worldGen';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const BASE_CURATED_LIFE_EVENTS: LifeEvent[] = [
  // ================= ORIGINAL 11 CORE EVENTS (UPGRADED WITH STANCE & CHECKS) =================
  {
    id: 'evt_press_breakout',
    category: 'media',
    titleEn: 'Post-Match Mixed Zone Spotlight',
    titleTh: 'วงล้อมนักข่าวหลังเกม',
    bodyEn:
      'Reporters surround {playerName} outside the {clubName} tunnel, asking how a {age} -year-old handles sudden national attention.',
    bodyTh:
      'ผู้สื่อข่าวรุมล้อม {playerName} หน้าห้องแต่งตัว {clubName} เพื่อถามถึงแรงกดดันในวัย {age} ปีท่ามกลางสปอตไลต์ระดับประเทศ',
    icon: 'mic',
    choices: [
      {
        id: 'humble',
        labelEn: 'Credit teammates & stay grounded',
        labelTh: 'ยกเครดิตให้เพื่อนร่วมทีมและถ่อมตัว',
        stanceEn: 'Humble Leader',
        stanceTh: 'ผู้นำถ่อมตน',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'The dressing room applauds your maturity and manager {managerName} nods approvingly.',
        resultTh: 'เพื่อนร่วมทีมชื่นชมความเป็นผู้ใหญ่ของคุณและผู้จัดการทีม {managerName} ยิ่งไว้วางใจมากขึ้น',
        criticalEn: 'Your sincere humility goes viral for the right reasons, uniting fans and veterans alike.',
        criticalTh: 'ความถ่อมตนที่จริงใจของคุณกลายเป็นไวรัลเชิงบวก สร้างแรงศรัทธาทั้งในห้องแต่งตัวและหมู่แฟนบอล',
        effects: { managerTrust: 8, teammateBond: 10, fanApproval: 5, discipline: 4, morale: 4 },
      },
      {
        id: 'bold',
        labelEn: 'Declare you are destined for greatness',
        labelTh: 'ประกาศก้องว่าเป้าหมายของคุณคือบัลลังก์โลก',
        stanceEn: 'Fearless Ambition',
        stanceTh: 'มั่นใจไร้ขีดจำกัด',
        checkStat: 'composure',
        difficulty: 56,
        riskLevel: 'medium',
        resultEn: 'Your bold quote sparks debate! Fame spikes, though rival defenders mark you tighter.',
        resultTh: 'คำพูดของคุณกลายเป็นพาดหัวข่าวใหญ่ ชื่อเสียงพุ่งกระฉูดแต่กองหลังคู่แข่งจับตายคุณหนักขึ้น',
        criticalEn: 'You deliver the line with ice-cold charisma! Pundits hail a fearless superstar in the making.',
        criticalTh: 'คุณพูดด้วยมาดนิ่งสงบเปี่ยมเสน่ห์ กูรูฟุตบอลยกย่องว่านี่คือว่าที่ซูเปอร์สตาร์ตัวจริง',
        backfireEn: 'The soundbite sounds arrogant after a rough touch, triggering hostile rival chants next match.',
        backfireTh: 'คำพูดดูอวดดีเกินงามในสายตาสื่อ ทำให้แฟนบอลคู่แข่งจ้องโห่กดดันตลอดสัปดาห์',
        effects: { fame: 10, fanApproval: 6, managerTrust: -2, morale: 8 },
      },
      {
        id: 'silent',
        labelEn: 'Walk past politely to focus on recovery',
        labelTh: 'ขอตัวไปฟื้นฟูร่างกายและพักผ่อนหลังเกม',
        stanceEn: 'Laser Focus',
        stanceTh: 'โฟกัสเต็มร้อย',
        checkStat: 'stamina',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Media grumbles briefly, but your legs recover sharply for the next drill.',
        resultTh: 'สื่อเสียดายเล็กน้อย แต่ร่างกายของคุณได้พักฟื้นอย่างเต็มที่สำหรับโปรแกรมซ้อมต่อไป',
        effects: { energy: 8, fame: -1, discipline: 5 },
      },
    ],
  },
  {
    id: 'evt_benched_comeback',
    category: 'tactics',
    titleEn: 'Dropped to the Bench Before a Big Clash',
    titleTh: 'หลุดเป็นตัวสำรองก่อนเกมสำคัญ',
    bodyEn:
      'Manager {managerName} drops {playerName} to the bench at {clubName} citing tactical balance. How do you respond?',
    bodyTh:
      'ผู้จัดการทีม {managerName} ปรับแผนที่ {clubName} และส่ง {playerName} เป็นตัวสำรองเพื่อความสมดุล คุณจะรับมืออย่างไร',
    icon: 'tactics',
    choices: [
      {
        id: 'extra_drills',
        labelEn: 'Stay after training to master the tactical role',
        labelTh: 'อยู่ซ้อมแท็กติกเพิ่มเติมหลังเลิกซ้อมเพื่อพิสูจน์ตัวเอง',
        stanceEn: 'Relentless Grind',
        stanceTh: 'สู้ด้วยหยาดเหงื่อ',
        checkStat: 'workRate',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'The coaching staff notes your fierce professionalism and hunger.',
        resultTh: 'ทีมสตาฟฟ์โค้ชประทับใจในความเป็นมืออาชีพและความกระหายลงสนามของคุณ',
        criticalEn: 'Your late tactical drills amaze {managerName}, earning immediate consideration for the XI.',
        criticalTh: 'ความทุ่มเทหลังเลิกซ้อมทำให้ {managerName} ทึ่งและเตรียมคืนตำแหน่งตัวจริงให้ทันที',
        backfireEn: 'Pushing too hard leaves your hamstrings tight, though your effort is respected.',
        backfireTh: 'การโหมซ้อมหนักเกินไปทำให้กล้ามเนื้อตึงเล็กน้อย แต่โค้ชยังเห็นความตั้งใจของคุณ',
        effects: {
          managerTrust: 12,
          discipline: 8,
          energy: -6,
          attributeBoost: { positioning: 1, workRate: 1 },
        },
      },
      {
        id: 'calm_talk',
        labelEn: 'Request a respectful 1-on-1 tactical meeting',
        labelTh: 'ขอเข้าพบโค้ชเพื่อพูดคุยเรื่องบทบาทในแผนการเล่นอย่างสุภาพ',
        stanceEn: 'Tactical Dialogue',
        stanceTh: 'สื่อสารเชิงแท็กติก',
        checkStat: 'vision',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'You gain clarity on what {managerName} expects from your movement.',
        resultTh: 'คุณเข้าใจสิ่งที่ {managerName} ต้องการจากจังหวะการเคลื่อนที่ของคุณมากขึ้น',
        effects: { managerTrust: 7, morale: 5, attributeBoost: { vision: 1 } },
      },
    ],
  },
  {
    id: 'evt_tactical_overhaul',
    category: 'tactics',
    titleEn: 'New Tactical System Installed',
    titleTh: 'สโมสรเปลี่ยนระบบแท็กติกใหม่กลางฤดูกาล',
    bodyEn:
      'At {clubName}, manager {managerName} switches to a demanding high-pressing shape requiring rapid adaptation.',
    bodyTh:
      'ที่สโมสร {clubName} โค้ช {managerName} ปรับระบบมาเล่นเพรสซิ่งแดนบนที่ต้องใช้ความเข้าใจเกมและความฟิตสูงมาก',
    icon: 'chart',
    choices: [
      {
        id: 'study_video',
        labelEn: 'Spend evenings studying match video & pressing triggers',
        labelTh: 'ทุ่มเวลาช่วงค่ำวิเคราะห์วิดีโอและจังหวะเพรสซิ่ง',
        stanceEn: 'Film Student',
        stanceTh: 'วิเคราะห์เจาะลึก',
        checkStat: 'positioning',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'Your tactical IQ jumps and you become a coach favorite.',
        resultTh: 'ความเข้าใจแท็กติกของคุณก้าวกระโดดจนกลายเป็นตัวหลักที่โค้ชไว้ใจ',
        effects: { managerTrust: 10, discipline: 6, attributeBoost: { positioning: 1, composure: 1 } },
      },
      {
        id: 'lead_rondo',
        labelEn: 'Organize extra rondo & pressing drills with teammates',
        labelTh: 'ชวนเพื่อนร่วมทีมซ้อมลิงชิงบอลและเพรสซิ่งเป็นกลุ่มย่อย',
        stanceEn: 'Squad Organizer',
        stanceTh: 'แกนนำเพื่อนร่วมทีม',
        checkStat: 'shortPassing',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'Team chemistry surges and dressing-room unity strengthens.',
        resultTh: 'ความเข้าใจขากับเพื่อนร่วมทีมดีขึ้นทันตาเห็นและบรรยากาศทีมคึกคักมาก',
        effects: { teammateBond: 12, morale: 7, energy: -5, attributeBoost: { shortPassing: 1, workRate: 1 } },
      },
    ],
  },
  {
    id: 'evt_form_drought',
    category: 'form',
    titleEn: 'Overcoming a Frustrating Form Dip',
    titleTh: 'ก้าวข้ามช่วงฟอร์มฝืดและแรงกดดัน',
    bodyEn:
      'Your recent average rating sits around {lastRating}. Shots graze the woodwork and {clubName} fans grow restless.',
    bodyTh:
      'เรตติ้งเฉลี่ยล่าสุดอยู่ที่ {lastRating} จังหวะสำคัญชนเสาชนคานจนแฟนบอล {clubName} เริ่มตั้งคำถาม',
    icon: 'lightning',
    choices: [
      {
        id: 'back_to_basics',
        labelEn: 'Strip back pressure & focus on simple 1-touch basics',
        labelTh: 'ลดความกดดันและกลับไปเน้นเบสิกการจับและจ่ายบอลจังหวะเดียว',
        stanceEn: 'Calm Reset',
        stanceTh: 'รีเซ็ตจิตใจ',
        checkStat: 'composure',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Your touch loosens up and confidence flows back naturally.',
        resultTh: 'สัมผัสบอลของคุณกลับมาลื่นไหลและความมั่นใจเริ่มฟื้นตัวตามธรรมชาติ',
        effects: { morale: 10, discipline: 5, attributeBoost: { ballControl: 1, composure: 1 } },
      },
      {
        id: 'visualize_finishing',
        labelEn: 'Drill 200 extra finishes after dusk',
        labelTh: 'ซ้อมยิงประตูซ้ำอีก 200 ลูกจนมืดค่ำ',
        stanceEn: 'Obsessive Sharpening',
        stanceTh: 'เคี่ยวกรำถึงขีดสุด',
        checkStat: 'finishing',
        difficulty: 56,
        riskLevel: 'medium',
        resultEn: 'Blisters form, yet your strike rhythm locks back in.',
        resultTh: 'แม้ร่างกายจะล้าหนักแต่จังหวะการวางเท้ายิงกลับมาเฉียบคมอีกครั้ง',
        criticalEn: 'Every strike rifles cleanly into the top corner! Your slump breaks overnight.',
        criticalTh: 'ทุกลูกพุ่งเสียบสามเหลี่ยมอย่างแม่นยำ ความมั่นใจพุ่งทะลุเพดานในชั่วข้ามคืน',
        backfireEn: 'Fatigue sets in heavily after 150 strikes, leaving your legs heavy for midweek drills.',
        backfireTh: 'การซ้อมหนักเกินพิกัดทำให้ขาของคุณตึงล้าหนักก่อนเกมกลางสัปดาห์',
        effects: { energy: -10, morale: 6, attributeBoost: { finishing: 1, shotPower: 1 } },
      },
    ],
  },
  {
    id: 'evt_boot_deal',
    category: 'sponsorship',
    titleEn: 'Global Sportswear Boot Sponsorship Offer',
    titleTh: 'แบรนด์กีฬายักษ์ใหญ่ยื่นข้อเสนอสปอนเซอร์สตั๊ด',
    bodyEn:
      'A major sportswear brand scouts {playerName} for a promotional boot deal in exchange for media shoots.',
    bodyTh:
      'แบรนด์อุปกรณ์กีฬาระดับโลกสนใจให้ {playerName} เป็นพรีเซ็นเตอร์สตั๊ดรุ่นใหม่พร้อมค่าตอบแทนก้อนโต',
    icon: 'boot',
    choices: [
      {
        id: 'sign_balanced',
        labelEn: 'Sign deal scheduled strictly on off-days',
        labelTh: 'เซ็นสัญญาโดยกำหนดคิวถ่ายทำเฉพาะวันหยุดซ้อมเท่านั้น',
        stanceEn: 'Smart Business',
        stanceTh: 'บริหารมืออาชีพ',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'You pocket clean sponsorship cash without missing a single training session.',
        resultTh: 'คุณรับค่าตอบแทนสปอนเซอร์เต็มเม็ดเต็มหน่วยโดยไม่กระทบตารางซ้อมแม้แต่วันเดียว',
        effects: { money: 12000, fame: 8, discipline: 4, morale: 6 },
      },
      {
        id: 'custom_charity',
        labelEn: 'Negotiate lower fee in exchange for 100 free youth boots',
        labelTh: 'ขอลดค่าตัวลงเพื่อแลกกับการแจกสตั๊ดฟรี 100 คู่ให้เยาวชนบ้านเกิด',
        stanceEn: 'Hometown Hero',
        stanceTh: 'ฮีโร่บ้านเกิด',
        checkStat: 'integrity',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Supporters adore your humility and your hometown hails you as a hero.',
        resultTh: 'แฟนบอลประทับใจในน้ำใจของคุณอย่างมากและบ้านเกิดต่างยกย่องคุณเป็นแบบอย่าง',
        setsFlag: 'flag_generous_sponsor',
        effects: { money: 4500, fanApproval: 15, familyBond: 8, integrity: 10, fame: 10 },
      },
    ],
  },
  {
    id: 'evt_transfer_rumors',
    category: 'media',
    titleEn: 'Transfer Window Rumor Storm',
    titleTh: 'ข่าวลือตลาดซื้อขายปั่นป่วนก่อนเกมเยือน',
    bodyEn:
      'Sports outlets link {playerName} with a big move abroad away from {clubName} right before a crucial league fixture.',
    bodyTh:
      'สื่อกีฬาพาดหัวข่าวว่าสโมสรต่างแดนกำลังจ้องดึง {playerName} ออกจาก {clubName} ก่อนเกมลีกนัดสำคัญ',
    icon: 'megaphone',
    choices: [
      {
        id: 'pledge_focus',
        labelEn: 'Publicly commit 100% focus to your current badge',
        labelTh: 'ให้สัมภาษณ์ยืนยันว่าโฟกัส 100% อยู่กับสโมสรปัจจุบัน',
        stanceEn: 'Badge Loyalty',
        stanceTh: 'ภักดีต่อตราสโมสร',
        checkStat: 'integrity',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Home supporters chant your name loudly at the next kickoff.',
        resultTh: 'แฟนบอลเจ้าถิ่นส่งเสียงเชียร์ชื่อคุณกระหึ่มสนามตั้งแต่นาทีแรก',
        effects: { fanApproval: 12, managerTrust: 8, integrity: 6, morale: 6 },
      },
      {
        id: 'keep_door_open',
        labelEn: 'Give a diplomatic "every player dreams high" answer',
        labelTh: 'ตอบแบบนักการทูตว่านักเตะทุกคนย่อมฝันถึงเวทีที่ใหญ่ขึ้น',
        stanceEn: 'Calculated Ambition',
        stanceTh: 'เปิดประตูสู่ยุโรป',
        checkStat: 'composure',
        difficulty: 52,
        riskLevel: 'medium',
        setsFlag: 'flag_ambition_whisper',
        triggersFollowUp: { eventId: 'evt_chain_boardroom_ultimatum', delayWeeks: 5 },
        resultEn: 'Scouts stay intrigued and transfer interest warms up quietly.',
        resultTh: 'แมวมองจากลีกใหญ่ยังคงจับตาคุณอย่างต่อเนื่องในตลาดซื้อขาย',
        effects: { fame: 7, fanApproval: -4, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_nightlife_invite',
    category: 'temptation',
    titleEn: 'Late-Night Celebration Invitation',
    titleTh: 'คำชวนร่วมงานเลี้ยงฉลองยามดึก',
    bodyEn:
      'Several {clubName} teammates invite {playerName} out late celebrating a recent win before morning recovery.',
    bodyTh:
      'เพื่อนร่วมทีม {clubName} ชวน {playerName} ไปฉลองชัยชนะจนดึกทั้งที่ช่วงเช้ามีโปรแกรมฟื้นฟูร่างกาย',
    icon: 'lightning',
    choices: [
      {
        id: 'monastic',
        labelEn: 'Decline politely & prioritize sleep and ice bath',
        labelTh: 'ปฏิเสธอย่างสุภาพและเลือกแช่น้ำแข็งเข้านอนตามตาราง',
        stanceEn: 'Iron Discipline',
        stanceTh: 'วินัยเหล็ก',
        checkStat: 'discipline',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Your disciplined routine keeps your body razor-sharp.',
        resultTh: 'วินัยอันเคร่งครัดช่วยให้ร่างกายคุณฟิตสมบูรณ์พร้อมเต็มที่',
        effects: { discipline: 8, energy: 10, managerTrust: 4, teammateBond: -2 },
      },
      {
        id: 'one_hour',
        labelEn: 'Share dinner briefly, then head home early',
        labelTh: 'ร่วมทานมื้อค่ำพอเป็นพิธีแล้วรีบกลับก่อนดึก',
        stanceEn: 'Balanced Social',
        stanceTh: 'สมดุลมิตรภาพ',
        checkStat: 'composure',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'You keep dressing-room warmth without sacrificing tomorrow.',
        resultTh: 'คุณรักษามิตรภาพกับเพื่อนร่วมทีมได้โดยไม่เสียสภาพความฟิต',
        effects: { teammateBond: 7, morale: 6, energy: -3, money: -300 },
      },
      {
        id: 'party_all_night',
        labelEn: 'Stay until 2 AM soaking in VIP attention',
        labelTh: 'อยู่ฉลองเต็มที่จนตี 2 ท่ามกลางแสงสีระดับ VIP',
        stanceEn: 'Reckless Night',
        stanceTh: 'สุดเหวี่ยงยามค่ำคืน',
        checkStat: 'stamina',
        difficulty: 68,
        riskLevel: 'high',
        resultEn: 'The night is unforgettable, though your legs feel heavy at morning roll call.',
        resultTh: 'ค่ำคืนนี้สนุกสุดเหวี่ยง แต่ช่วงเช้าตอนเช็กชื่อซ้อมขาของคุณหนักอึ้งพอสมควร',
        backfireEn: 'Paparazzi snap you leaving late and manager {managerName} fines you for tardiness!',
        backfireTh: 'ปาปารัซซีจับภาพคุณกลับดึกจน {managerName} สั่งปรับวินัยทันที!',
        effects: { fame: 6, teammateBond: 8, energy: -14, discipline: -7, money: -1200 },
      },
    ],
  },
  {
    id: 'evt_family_call',
    category: 'family',
    titleEn: 'Late-Night Phone Call From Home',
    titleTh: 'สายโทรศัพท์จากครอบครัวทางบ้าน',
    bodyEn:
      'Your parents in {nationName} call about unexpected roof repairs and rising household bills.',
    bodyTh:
      'ครอบครัวจาก {nationName} โทรมาเล่าว่าหลังคาบ้านรั่วและมีค่าใช้จ่ายฉุกเฉินในครอบครัวที่ต้องจัดการ',
    icon: 'home',
    choices: [
      {
        id: 'send_generous',
        labelEn: 'Wire 5,000 immediately to cover everything',
        labelTh: 'โอนเงินช่วยเหลือทันที 5,000 เพื่อดูแลทุกอย่าง',
        stanceEn: 'Family First',
        stanceTh: 'กตัญญูเต็มร้อย',
        checkStat: 'familyBond',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Your family is deeply relieved and proud of the person you have become.',
        resultTh: 'ครอบครัวซาบซึ้งใจและภูมิใจในตัวคุณอย่างที่สุด ความสบายใจทำให้ฟอร์มซ้อมดีขึ้น',
        effects: { money: -5000, familyBond: 16, morale: 10, integrity: 6 },
      },
      {
        id: 'send_modest',
        labelEn: 'Send 800 within your budget with warm reassurance',
        labelTh: 'โอนช่วยเหลือตามกำลังที่มี 800 พร้อมคำให้กำลังใจ',
        stanceEn: 'Prudent Care',
        stanceTh: 'ช่วยตามกำลัง',
        checkStat: 'discipline',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Every bit helps, and your family appreciates your sacrifice.',
        resultTh: 'แม้ไม่มากแต่ช่วยแบ่งเบาภาระได้จริงและครอบครัวเข้าใจในความพยายามของคุณ',
        effects: { money: -800, familyBond: 8, morale: 4 },
      },
      {
        id: 'focus_self',
        labelEn: 'Explain you must protect career reserves first',
        labelTh: 'อธิบายว่าจำเป็นต้องเก็บเงินสำรองไว้สร้างตัวก่อน',
        stanceEn: 'Cold Pragmatism',
        stanceTh: 'เก็บทุนสร้างตัว',
        checkStat: 'composure',
        difficulty: 55,
        riskLevel: 'medium',
        resultEn: 'You preserve your bank balance, though guilt lingers quietly.',
        resultTh: 'คุณรักษาเงินเก็บไว้ได้แต่ความสัมพันธ์กับทางบ้านห่างเหินลงเล็กน้อย',
        effects: { familyBond: -8, morale: -5 },
      },
    ],
  },
  {
    id: 'evt_locker_rookie',
    category: 'locker_room',
    titleEn: 'Struggling Academy Rookie',
    titleTh: 'ดาวรุ่งอะคาเดมีกำลังท้อแท้',
    bodyEn:
      'A 17 -year-old youth call-up at {clubName} sits alone after making a costly error in training.',
    bodyTh:
      'นักเตะเยาวชนวัย 17 ปีของ {clubName} นั่งซึมคนเดียวหลังพลาดจังหวะสำคัญในการซ้อม',
    icon: 'user',
    choices: [
      {
        id: 'mentor',
        labelEn: 'Stay late to drill technique & encourage them',
        labelTh: 'อยู่ซ้อมต่อเป็นเพื่อนและให้คำแนะนำอย่างจริงใจ',
        stanceEn: 'Big Sibling Mentor',
        stanceTh: 'พี่เลี้ยงแสนอบอุ่น',
        checkStat: 'shortPassing',
        difficulty: 46,
        riskLevel: 'low',
        setsFlag: 'flag_mentoring_rookie',
        triggersFollowUp: { eventId: 'evt_chain_rookie_breakout', delayWeeks: 4 },
        resultEn: 'You sharpen your own touch while earning fierce loyalty in the dressing room.',
        resultTh: 'คุณได้ทบทวนทักษะส่วนตัวพร้อมสร้างสายสัมพันธ์อันแน่นแฟ้นในห้องแต่งตัว',
        effects: {
          teammateBond: 12,
          managerTrust: 6,
          morale: 6,
          energy: -5,
          attributeBoost: { composure: 1, shortPassing: 1 },
        },
      },
      {
        id: 'tough_love',
        labelEn: 'Remind them pro football demands resilience',
        labelTh: 'เตือนสติตรง ๆ ว่าฟุตบอลอาชีพต้องอาศัยหัวใจที่แข็งแกร่ง',
        stanceEn: 'Old-School Grit',
        stanceTh: 'มาตรฐานเข้มงวด',
        checkStat: 'discipline',
        difficulty: 50,
        riskLevel: 'medium',
        resultEn: 'Your intensity sets high standards across the training pitch.',
        resultTh: 'คำพูดตรงไปตรงมาช่วยยกระดับมาตรฐานความมุ่งมั่นของทีม',
        effects: { discipline: 5, managerTrust: 3 },
      },
    ],
  },
  {
    id: 'evt_romance_date',
    category: 'romance',
    titleEn: 'Quiet Dinner Beyond the Stadium',
    titleTh: 'มื้อค่ำแสนอบอุ่นนอกสนามแข่ง',
    bodyEn: 'Someone special who stood by {playerName} before the fame asks to spend a peaceful evening together.',
    bodyTh: 'คนพิเศษที่อยู่เคียงข้าง {playerName} ตั้งแต่วันแรกที่ยังไม่มีชื่อเสียงชวนไปทานมื้อค่ำเรียบง่าย',
    icon: 'heart',
    choices: [
      {
        id: 'prioritize_love',
        labelEn: 'Disconnect from phones & cherish the evening',
        labelTh: 'วางมือถือลงและใช้เวลาด้วยกันอย่างเต็มที่',
        stanceEn: 'Pure Presence',
        stanceTh: 'ทุ่มเวลาให้หัวใจ',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Your mental balance resets completely and morale soars.',
        resultTh: 'จิตใจของคุณผ่อนคลายจากความกดดันและมีพลังใจกลับมาเต็มเปี่ยม',
        effects: { morale: 14, energy: 6, money: -240, familyBond: 6 },
      },
      {
        id: 'extra_gym',
        labelEn: 'Keep it brief so you can rest before morning drills',
        labelTh: 'นัดพบสั้น ๆ เพื่อให้ได้พักผ่อนเต็มที่ก่อนซ้อมเช้า',
        stanceEn: 'Pro Schedule',
        stanceTh: 'คุมตารางเป๊ะ',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Balanced rhythm keeps both personal life and athletic focus intact.',
        resultTh: 'การแบ่งเวลาอย่างสมดุลช่วยให้ชีวิตส่วนตัวและการซ้อมเดินหน้าควบคู่กันได้',
        effects: { morale: 5, discipline: 5 },
      },
    ],
  },
  {
    id: 'evt_charity_clinic',
    category: 'charity',
    titleEn: 'Community Dust-Pitch Clinic',
    titleTh: 'กิจกรรมสอนบอลเยาวชนสนามดินแดง',
    bodyEn: 'Local kids play barefoot on a dusty lot and dream of meeting a real footballer like {playerName}.',
    bodyTh: 'เด็ก ๆ ในชุมชนกำลังเตะบอลเท้าเปล่าบนสนามดินและฝันอยากเจอนักเตะตัวจริงอย่าง {playerName}',
    icon: 'ball',
    choices: [
      {
        id: 'host_clinic',
        labelEn: 'Donate boots (1,500) & run a 3-hour coaching clinic',
        labelTh: 'บริจาคสตั๊ดมูลค่า 1,500 และลงสอนทักษะให้เด็ก ๆ นาน 3 ชั่วโมง',
        stanceEn: 'Community Pillar',
        stanceTh: 'เสาหลักชุมชน',
        checkStat: 'integrity',
        difficulty: 40,
        riskLevel: 'low',
        setsFlag: 'flag_community_pitch',
        triggersFollowUp: { eventId: 'evt_chain_pitch_opening', delayWeeks: 5 },
        resultEn: 'The children chant your name as dusk falls. Fans fall in love with your heart.',
        resultTh: 'เสียงเชียร์ของเด็ก ๆ ก้องกังวานยามเย็น แฟนบอลทั่วประเทศต่างชื่นชมหัวใจของคุณ',
        effects: { money: -1500, fanApproval: 14, fame: 6, morale: 12, integrity: 8 },
      },
      {
        id: 'quick_photos',
        labelEn: 'Stop by for quick autographs & encouragement',
        labelTh: 'แวะทักทายแจกลายเซ็นและพูดให้กำลังใจเด็ก ๆ',
        stanceEn: 'Warm Drop-In',
        stanceTh: 'แวะให้กำลังใจ',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'A warm gesture that brightens the neighborhood without tiring your legs.',
        resultTh: 'เป็นช่วงเวลาสั้น ๆ ที่สร้างรอยยิ้มให้เด็ก ๆ โดยไม่เสียพลังงานซ้อม',
        effects: { fanApproval: 5, morale: 5 },
      },
    ],
  },

  // ================= CATEGORY A: GRASSROOTS, TRAINING & EVERYDAY LIFE (+22 EVENTS) =================
  {
    id: 'evt_rain_bus_commute',
    category: 'family',
    stageTag: 'grassroots',
    maxTier: 2,
    titleEn: 'Downpour Before Dawn Training',
    titleTh: 'พายุฝนกระหน่ำก่อนซ้อมเช้ามืด',
    bodyEn:
      'Torrential rain floods the bus route to {clubName} training ground. You have 35 minutes to make roll call.',
    bodyTh:
      'ฝนตกหนักจนน้ำท่วมเส้นทางรถเมล์ไปสนามซ้อมของ {clubName} คุณเหลือเวลาเพียง 35 นาทีก่อนเช็กชื่อ',
    icon: 'rain',
    choices: [
      {
        id: 'sprint_rain',
        labelEn: 'Lace trainers and jog 4 km through the rain',
        labelTh: 'ผูกเชือกรองเท้าวิ่งฝ่าสายฝน 4 กิโลเมตรไปให้ทันเวลา',
        stanceEn: 'Unbreakable Will',
        stanceTh: 'ไม่ยอมแพ้โชคชะตา',
        checkStat: 'stamina',
        difficulty: 46,
        riskLevel: 'medium',
        resultEn: 'Soaked to the bone, yet first into the changing room. {managerName} respects the grit.',
        resultTh: 'เปียกปอนทั้งตัวแต่ถึงห้องแต่งตัวเป็นคนแรก {managerName} มองเห็นหัวใจนักสู้ของคุณ',
        effects: { managerTrust: 8, discipline: 7, energy: -8, attributeBoost: { stamina: 1 } },
      },
      {
        id: 'split_taxi',
        labelEn: 'Pay extra for a moto-taxi shortcut through back alleys',
        labelTh: 'ยอมควักเงินเรียกวินมอเตอร์ไซค์ลัดซอยไปสนามซ้อม',
        stanceEn: 'Quick Thinker',
        stanceTh: 'แก้ปัญหาเฉพาะหน้า',
        checkStat: 'agility',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'You arrive dry and punctual with warm legs ready to train.',
        resultTh: 'คุณมาถึงทันเวลาแบบตัวแห้งสบายและพร้อมลงซ้อมทันที',
        effects: { money: -120, managerTrust: 4, energy: 2 },
      },
    ],
  },
  {
    id: 'evt_split_sole_boots',
    category: 'form',
    stageTag: 'grassroots',
    titleEn: 'Torn Boot Sole Before Trial Match',
    titleTh: 'พื้นสตั๊ดฉีกขาดก่อนเกมคัดตัวสำคัญ',
    bodyEn:
      'Right before warm-up, your left boot sole peels open. A regional scout from a higher tier is watching today.',
    bodyTh:
      'ก่อนลงวอร์มเพียงไม่กี่นาที พื้นรองเท้าสตั๊ดข้างซ้ายอ้าออก ทั้งที่มีแมวมองจากลีกสูงกว่ามาซุ่มดูฟอร์มวันนี้',
    icon: 'boot',
    choices: [
      {
        id: 'tape_and_play',
        labelEn: 'Wrap heavy athletic tape tightly & play fearless',
        labelTh: 'พันเทปผ้าล็อกสตั๊ดแน่นหนาแล้วลงลุยแบบไม่สนข้อจำกัด',
        stanceEn: 'Street Grit',
        stanceTh: 'ใจเกินร้อย',
        checkStat: 'composure',
        difficulty: 54,
        riskLevel: 'medium',
        resultEn: 'The taped boot holds together! Your adaptability wins applause from the touchline.',
        resultTh: 'เทปพันเอาอยู่ตลอดเกม ความไม่ย่อท้อของคุณได้ใจผู้ชมริมสนามเต็ม ๆ',
        effects: { fame: 5, fanApproval: 6, attributeBoost: { agility: 1, composure: 1 } },
      },
      {
        id: 'borrow_teammate_pair',
        labelEn: 'Ask a teammate politely to borrow their spare pair',
        labelTh: 'ขอหยิบยืมสตั๊ดสำรองของเพื่อนร่วมทีมอย่างสุภาพ',
        stanceEn: 'Team Trust',
        stanceTh: 'พึ่งพามิตรภาพ',
        checkStat: 'shortPassing',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'A half-size tight, yet reliable grip lets you strike cleanly.',
        resultTh: 'แม้คับไปครึ่งเบอร์แต่ปุ่มสตั๊ดยึดเกาะสนามดีเยี่ยม ช่วยให้เล่นได้ตามมาตรฐาน',
        effects: { teammateBond: 6, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_grumpy_veteran',
    category: 'locker_room',
    titleEn: 'Veteran Captain Tests Your Mettle',
    titleTh: 'กัปตันจอมเก๋าทดสอบความนิ่งในสนามซ้อม',
    bodyEn:
      'A 34 -year-old veteran defender snaps into you twice during 5v5 drills, barking that youngsters lack toughness.',
    bodyTh:
      'กองหลังจอมเก๋าวัย 34 ปีเข้าบอลหนักใส่คุณติด ๆ กันในการซ้อม 5 ต่อ 5 พร้อมตะโกนท้าทายความใจสู้ของดาวรุ่ง',
    icon: 'shield',
    choices: [
      {
        id: 'nutmeg_reply',
        labelEn: 'Keep cool, nutmeg him cleanly & lay off an assist',
        labelTh: 'คุมอารมณ์ให้นิ่ง ลอดขาอย่างเหนือชั้นแล้วจ่ายคิลเลอร์พาสให้เพื่อนยิง',
        stanceEn: 'Skill Speaks',
        stanceTh: 'ใช้ฝีเท้าตอบโต้',
        checkStat: 'dribbling',
        difficulty: 60,
        riskLevel: 'high',
        criticalEn: 'A slick nutmeg followed by a pinpoint pass leaves the squad roaring! Even the veteran shakes your hand.',
        criticalTh: 'จังหวะแตะลอดขาแล้วแทงทะลุช่องทำให้ทั้งสนามฮือฮา แม้แต่รุ่นพี่ยังเดินมาตบไหล่ยอมรับ',
        backfireEn: 'He reads the trick and wins the ball hard, lecturing you loudly in front of everyone.',
        backfireTh: 'รุ่นพี่อ่านทางออกและดักบอลได้เด็ดขาด ก่อนตำหนิคุณเสียงดังต่อหน้าเพื่อนร่วมทีม',
        resultEn: 'Your sharp footwork forces the veteran to treat you as an equal.',
        resultTh: 'ชั้นเชิงฟุตบอลของคุณทำให้รุ่นพี่ยอมรับในความสามารถทันที',
        effects: { morale: 8, teammateBond: 7, fame: 4, attributeBoost: { dribbling: 1, composure: 1 } },
      },
      {
        id: 'absorb_and_learn',
        labelEn: 'Ask him after training how he reads strikers so early',
        labelTh: 'หลังซ้อมเดินเข้าไปขอคำแนะนำวิธีอ่านเกมจากเขาอย่างให้เกียรติ',
        stanceEn: 'Humble Craft',
        stanceTh: 'นอบน้อมใฝ่รู้',
        checkStat: 'positioning',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'The tough veteran softens and shares priceless positioning secrets.',
        resultTh: 'แข้งเก๋าใจอ่อนลงและถ่ายทอดเคล็ดลับการอ่านเกมระดับอาชีพให้คุณอย่างเต็มใจ',
        effects: { teammateBond: 10, managerTrust: 5, attributeBoost: { positioning: 1, marking: 1 } },
      },
    ],
  },
  {
    id: 'evt_nutrition_temptation',
    category: 'temptation',
    titleEn: 'Post-Training Street Food Craving vs Meal Plan',
    titleTh: 'ร้านอาหารริมทางสุดหอมกับตารางโภชนาการ',
    bodyEn:
      'After intense double drills at {clubName}, teammates stop by a famous late-night grilled feast stall.',
    bodyTh:
      'หลังซ้อมหนักสองมื้อติดที่ {clubName} เพื่อนร่วมทีมแวะร้านปิ้งย่างเจ้าดังริมทางที่ส่งกลิ่นหอมเย้ายวน',
    icon: 'heart',
    choices: [
      {
        id: 'strict_macros',
        labelEn: 'Stick strictly to lean protein and hydration shakes',
        labelTh: 'กินตามแผนโภชนาการโปรตีนคลีนและเกลือแร่อย่างเคร่งครัด',
        stanceEn: 'Peak Athlete',
        stanceTh: 'รักษาร่างกายระดับท็อป',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Body fat stays razor low and recovery numbers top the squad chart.',
        resultTh: 'เปอร์เซ็นต์ไขมันคงที่และค่าการฟื้นตัวของคุณขึ้นอันดับหนึ่งของทีม',
        effects: { energy: 8, discipline: 7, attributeBoost: { stamina: 1 } },
      },
      {
        id: 'joy_meal',
        labelEn: 'Treat yourself cleanly to one shared meal for morale',
        labelTh: 'ร่วมวงกินมื้ออร่อยคลายเครียดแบบพอดีเพื่อเติมพลังใจ',
        stanceEn: 'Mental Recharge',
        stanceTh: 'ชาร์จพลังความสุข',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Laughter with the squad washes away a week of tension.',
        resultTh: 'เสียงหัวเราะกับเพื่อนร่วมทีมช่วยคลายความเครียดสะสมตลอดสัปดาห์ลงได้หมด',
        effects: { morale: 10, teammateBond: 8, money: -180, energy: -2 },
      },
    ],
  },
  {
    id: 'evt_beep_test_challenge',
    category: 'form',
    titleEn: 'Pre-Match Conditioning Yo-Yo Test',
    titleTh: 'บททดสอบความฟิต Yo-Yo กลางสัปดาห์',
    bodyEn:
      'Fitness coaches line up the entire {clubName} squad for an unforgiving endurance shuttle test.',
    bodyTh:
      'ทีมฟิตเนสเรียกนักเตะ {clubName} ทั้งทีมมาทดสอบความอึดแบบวิ่งไป-กลับจนถึงขีดสุด',
    icon: 'sprint',
    choices: [
      {
        id: 'push_to_first',
        labelEn: 'Set the pace & push to be the last player standing',
        labelTh: 'เร่งสปีดนำขบวนและสู้จนเป็นคนสุดท้ายที่หยุดวิ่ง',
        stanceEn: 'Engine Room',
        stanceTh: 'เครื่องยนต์ไม่รู้จักเหนื่อย',
        checkStat: 'stamina',
        difficulty: 58,
        riskLevel: 'medium',
        criticalEn: 'You smash the club record! Conditioning staff call your lungs bionic.',
        criticalTh: 'คุณทำลายสถิติความฟิตของสโมสร! สตาฟฟ์ฟิตเนสถึงกับทึ่งในปอดเหล็กของคุณ',
        backfireEn: 'Your legs lock up in stage 17 with calf cramps, needing extra ice work.',
        backfireTh: 'กล้ามเนื้อน่องเกร็งตะคริวในช่วงท้ายจนต้องรีบเข้าห้องปฐมพยาบาล',
        resultEn: 'You finish top two and earn booming respect across the pitch.',
        resultTh: 'คุณจบในกลุ่มผู้นำและได้รับเสียงปรบมือจากทั้งสตาฟฟ์และเพื่อนร่วมทีม',
        effects: { managerTrust: 7, energy: -10, attributeBoost: { stamina: 1, workRate: 1 } },
      },
      {
        id: 'pace_smartly',
        labelEn: 'Hit the target threshold cleanly without redlining',
        labelTh: 'วิ่งคุมจังหวะผ่านเกณฑ์มาตรฐานอย่างชาญฉลาดโดยไม่ฝืนจนกรอบ',
        stanceEn: 'Smart Pacing',
        stanceTh: 'บริหารแรงอย่างฉลาด',
        checkStat: 'workRate',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'You clear every coaching benchmark while keeping match freshness high.',
        resultTh: 'คุณผ่านเกณฑ์ทุกข้อของโค้ชโดยที่ขายังสดพร้อมสำหรับสุดสัปดาห์',
        effects: { discipline: 5, energy: -3, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_free_kick_masterclass',
    category: 'tactics',
    titleEn: 'Dusk Set-Piece Precision Session',
    titleTh: 'ซ้อมปั่นฟรีคิกยามพลบค่ำ',
    bodyEn:
      'The assistant coach sets up a 5-man mannequin wall and challenges attackers and takers after regular hours.',
    bodyTh:
      'ผู้ช่วยโค้ชตั้งกำแพงจำลอง 5 ตัวท้าให้แข้งตัวหลักมาประลองความแม่นลูกนิ่งหลังเลิกซ้อม',
    icon: 'target',
    choices: [
      {
        id: 'whip_top_bin',
        labelEn: 'Practice dipping curlers over the wall',
        labelTh: 'ฝึกปั่นโค้งข้ามกำแพงมุดเสียบมุมบน',
        stanceEn: 'Dead-Ball Artist',
        stanceTh: 'ศิลปินลูกนิ่ง',
        checkStat: 'ballControl',
        difficulty: 55,
        riskLevel: 'medium',
        unlockTraitChance: 0.25,
        resultEn: 'Several whipped strikes kiss the stanchion, earning set-piece priority.',
        resultTh: 'หลายลูกโค้งมุดเสียบคานในอย่างงดงาม จนโค้ชจดชื่อคุณเป็นคนยิงฟรีคิกอันดับต้น ๆ',
        effects: { energy: -6, morale: 6, attributeBoost: { crossing: 1, finishing: 1 } },
      },
      {
        id: 'knuckle_power',
        labelEn: 'Unleash driven knuckleballs with pure power',
        labelTh: 'ซ้อมยิงส่ายพลังทำลายล้างพุ่งเข้ากรอบแบบลูกใบไม้ร่วง',
        stanceEn: 'Thunderstrike',
        stanceTh: 'ปืนใหญ่ส่ายกลางอากาศ',
        checkStat: 'shotPower',
        difficulty: 56,
        riskLevel: 'medium',
        resultEn: 'Even the backup goalkeeper flinches at the dip and swerve.',
        resultTh: 'แม้แต่โกล์สำรองยังต้องผวาเมื่อเห็นความเร็วและวิถีส่ายของลูกยิงคุณ',
        effects: { energy: -7, morale: 5, attributeBoost: { shotPower: 1, longShots: 1 } },
      },
    ],
  },
  {
    id: 'evt_gk_penalty_notebook',
    category: 'tactics',
    titleEn: 'Secret Set-Piece & Keeper Tendency Notes',
    titleTh: 'สมุดบันทึกสถิติผู้รักษาประตูและมือสังหารจุดโทษ',
    bodyEn:
      'A club analyst offers {playerName} a raw video file of upcoming league opponents’ penalty habits.',
    bodyTh:
      'นักวิเคราะห์ข้อมูลของ {clubName} ยื่นไฟล์วิดีโอเจาะจังหวะลูกโทษและจุดอ่อนของคู่แข่งให้ {playerName}',
    icon: 'eye',
    choices: [
      {
        id: 'memorize_patterns',
        labelEn: 'Study every run-up angle and hip tilt tonight',
        labelTh: 'นั่งแกะเทปดูมุมวิ่งและการเอียงสะโพกของคู่แข่งทีละคนคืนนี้',
        stanceEn: 'Tactical Mind',
        stanceTh: 'สายวิเคราะห์',
        checkStat: 'vision',
        difficulty: 46,
        riskLevel: 'low',
        resultEn: 'You spot subtle tells that will pay off in split-second match moments.',
        resultTh: 'คุณจับจุดสังเกตสำคัญที่จะช่วยให้ตัดสินใจในเสี้ยววินาทีกลางสนามได้แม่นยำขึ้น',
        effects: { morale: 5, managerTrust: 6, attributeBoost: { composure: 1, vision: 1 } },
      },
      {
        id: 'share_with_squad',
        labelEn: 'Share the breakdown openly with your defenders & strikers',
        labelTh: 'นำข้อมูลมาสรุปแบ่งปันกับทั้งแนวรับและกองหน้าในทีม',
        stanceEn: 'Team Catalyst',
        stanceTh: 'แบ่งปันเพื่อนร่วมทีม',
        checkStat: 'shortPassing',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Teammates appreciate the collective edge and preparation.',
        resultTh: 'เพื่อนร่วมทีมชื่นชมน้ำใจและการเตรียมพร้อมร่วมกันทั้งทีม',
        effects: { teammateBond: 9, managerTrust: 6, morale: 5 },
      },
    ],
  },
  {
    id: 'evt_fan_letter_hospital',
    category: 'charity',
    titleEn: 'Handwritten Letter From a Young Fan',
    titleTh: 'จดหมายเขียนด้วยลายมือจากแฟนบอลตัวน้อย',
    bodyEn:
      'A 9 -year-old fan recovering at a local hospital sends {playerName} a crayon drawing wearing your {clubName} shirt.',
    bodyTh:
      'แฟนบอลวัย 9 ขวบที่กำลังรักษาตัวในโรงพยาบาลส่งภาพวาดสีเทียนรูป {playerName} ในชุดแข่ง {clubName} มาให้',
    icon: 'heart',
    choices: [
      {
        id: 'visit_hospital',
        labelEn: 'Visit in person after recovery drills with a signed match shirt',
        labelTh: 'เดินทางไปเยี่ยมถึงโรงพยาบาลหลังซ้อมพร้อมเสื้อแข่งพร้อมลายเซ็น',
        stanceEn: 'Pure Compassion',
        stanceTh: 'หัวใจยิ่งใหญ่',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'The child’s smile melts the entire city. Your bond with supporters turns unbreakable.',
        resultTh: 'รอยยิ้มของเด็กน้อยสร้างความประทับใจไปทั้งเมือง แฟนบอลรักและศรัทธาคุณยิ่งกว่าเดิม',
        effects: { fanApproval: 14, morale: 12, integrity: 8, fame: 6, energy: -3 },
      },
      {
        id: 'video_message',
        labelEn: 'Record an uplifting personal video & send club gifts',
        labelTh: 'อัดคลิปให้กำลังใจอย่างอบอุ่นและส่งของที่ระลึกสโมสรไปให้',
        stanceEn: 'Warm Gesture',
        stanceTh: 'ห่วงใยจากใจ',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'The family sends a tearful thank-you note after morning training.',
        resultTh: 'ครอบครัวของน้องส่งข้อความขอบคุณด้วยความซาบซึ้งหลังคุณซ้อมเสร็จ',
        effects: { fanApproval: 7, morale: 7, integrity: 4 },
      },
    ],
  },
  {
    id: 'evt_sibling_tuition',
    category: 'family',
    titleEn: 'Sibling University Tuition Crossroads',
    titleTh: 'ค่าเล่าเรียนมหาวิทยาลัยของน้อง',
    bodyEn:
      'Your younger sibling earned admission to a top university, though tuition requires a sudden lump sum.',
    bodyTh:
      'น้องของคุณสอบติดมหาวิทยาลัยชั้นนำได้สำเร็จ แต่ต้องวางเงินค่าเทอมก้อนแรกภายในสัปดาห์นี้',
    icon: 'home',
    choices: [
      {
        id: 'fund_full_year',
        labelEn: 'Pay the full 3,500 tuition so they study worry-free',
        labelTh: 'จ่ายค่าเทอมเต็มจำนวน 3,500 เพื่อให้น้องเรียนได้อย่างสบายใจ',
        stanceEn: 'Family Anchor',
        stanceTh: 'เสาหลักของบ้าน',
        checkStat: 'familyBond',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Every goal you score now carries your whole family’s dreams.',
        resultTh: 'ทุกประตูและทุกเกมที่คุณลงเล่นจากนี้ไปเต็มเปี่ยมไปด้วยพลังใจจากครอบครัว',
        effects: { money: -3500, familyBond: 15, morale: 10, integrity: 6 },
      },
      {
        id: 'split_installment',
        labelEn: 'Cover a 1,200 deposit & arrange scholarship guidance',
        labelTh: 'ช่วยค่ามัดจำ 1,200 พร้อมช่วยติดต่อขอทุนการศึกษาเพิ่มเติม',
        stanceEn: 'Steady Support',
        stanceTh: 'สนับสนุนอย่างรอบคอบ',
        checkStat: 'discipline',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Practical, caring, and sustainable for your career runway.',
        resultTh: 'เป็นทางออกที่อบอุ่นและยังรักษาวินัยการเงินของตัวคุณเองไว้ได้',
        effects: { money: -1200, familyBond: 9, morale: 5 },
      },
    ],
  },
  {
    id: 'evt_captain_speech',
    category: 'locker_room',
    stageTag: 'prime',
    titleEn: 'Dressing Room Silence Before Crucial Clash',
    titleTh: 'ความเงียบงันในห้องแต่งตัวก่อนเกมชี้ชะตา',
    bodyEn:
      'Tension hangs heavy in the {clubName} dressing room after two frustrating draws. Players look around for a voice.',
    bodyTh:
      'บรรยากาศในห้องแต่งตัว {clubName} ตึงเครียดหลังสะดุดเสมอมา 2 นัดติด เพื่อนร่วมทีมต่างมองหาคนปลุกใจ',
    icon: 'shield',
    choices: [
      {
        id: 'rally_speech',
        labelEn: 'Stand up and deliver a fiery, tactical rallying speech',
        labelTh: 'ลุกขึ้นพูดปลุกใจเพื่อนร่วมทีมด้วยความเชื่อมั่นและแท็กติกที่ชัดเจน',
        stanceEn: 'Born Captain',
        stanceTh: 'ปลุกวิญญาณนักสู้',
        checkStat: 'composure',
        difficulty: 56,
        riskLevel: 'medium',
        setsFlag: 'flag_dressing_room_voice',
        triggersFollowUp: { eventId: 'evt_chain_crisis_huddle', delayWeeks: 6 },
        criticalEn: 'Teammates slam the lockers roaring in unison! You command the room like a true skipper.',
        criticalTh: 'ทั้งห้องแต่งตัวตบโต๊ะส่งเสียงคำรามพร้อมกัน! คุณแสดงภาวะผู้นำระดับกัปตันตัวจริง',
        resultEn: 'Shoulders straighten across the room as belief returns before kickoff.',
        resultTh: 'ทุกคนเงยหน้าขึ้นด้วยแววตามุ่งมั่น บรรยากาศความเชื่อมั่นกลับมาสู่ทีมอีกครั้ง',
        effects: { teammateBond: 11, morale: 10, managerTrust: 6, fame: 4 },
      },
      {
        id: 'lead_by_action',
        labelEn: 'Tap gloves quietly & promise to outrun everyone on the pitch',
        labelTh: 'แตะมือกับเพื่อนทีละคนเงียบ ๆ และสัญญาว่ารอบนี้จะวิ่งสู้ไม่ถอย',
        stanceEn: 'Quiet Example',
        stanceTh: 'ทำให้ดูเป็นตัวอย่าง',
        checkStat: 'workRate',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Calm resolve replaces nervous chatter.',
        resultTh: 'ความมุ่งมั่นอันสงบนิ่งเข้ามาแทนที่ความกังวลใจทั่วทั้งห้องแต่งตัว',
        effects: { discipline: 6, morale: 6, teammateBond: 6 },
      },
    ],
  },
  {
    id: 'evt_intl_jetlag',
    category: 'form',
    titleEn: 'Long-Haul Flight & Jet-Lag Recovery',
    titleTh: 'อาการ Jet-Lag หลังเดินทางไกลข้ามทวีป',
    bodyEn:
      'Returning late from an away fixture leaves {playerName} waking up at 3 AM before an intense tactical session.',
    bodyTh:
      'เที่ยวบินกลับจากเกมเยือนไกลทำให้ {playerName} ตาสว่างตอนตี 3 ก่อนวันซ้อมแท็กติกสุดเข้มข้น',
    icon: 'night',
    choices: [
      {
        id: 'cryo_nap_protocol',
        labelEn: 'Follow strict sunlight, hydration & 20-min power nap protocol',
        labelTh: 'ปรับนาฬิกาชีวิตด้วยการรับแสงเช้า ดื่มเกลือแร่ และงีบสั้น 20 นาที',
        stanceEn: 'Recovery Science',
        stanceTh: 'วิทยาศาสตร์การฟื้นตัว',
        checkStat: 'discipline',
        difficulty: 46,
        riskLevel: 'low',
        resultEn: 'Your circadian rhythm snaps back faster than teammates expected.',
        resultTh: 'ร่างกายปรับสมดุลเวลาได้อย่างรวดเร็วและฟิตพร้อมกว่าที่คิด',
        effects: { energy: 9, discipline: 5 },
      },
      {
        id: 'double_espresso_grind',
        labelEn: 'Push through fatigue with caffeine & pure adrenaline',
        labelTh: 'ซดกาแฟดำลุยซ้อมเต็มสูบด้วยแรงฮึดล้วน ๆ',
        stanceEn: 'Stubborn Drive',
        stanceTh: 'ฝืนสู้ไม่ถอย',
        checkStat: 'stamina',
        difficulty: 58,
        riskLevel: 'high',
        backfireEn: 'The crash hits hard in the afternoon, risking muscular tightness.',
        backfireTh: 'ช่วงบ่ายพลังงานตกวูบจนกล้ามเนื้อตึงเกือบเจ็บ',
        resultEn: 'You survive the drills on pure willpower, impressing {managerName}.',
        resultTh: 'คุณกัดฟันผ่านการซ้อมสุดโหดมาได้จน {managerName} ต้องยกนิ้วให้',
        effects: { managerTrust: 6, energy: -9, attributeBoost: { workRate: 1 } },
      },
    ],
  },
  {
    id: 'evt_rain_derby_prep',
    category: 'tactics',
    titleEn: 'Storm Forecast for Rivalry Derby',
    titleTh: 'พยากรณ์พายุฝนถล่มเกมดาร์บี้แมตช์',
    bodyEn:
      'Heavy rain is forecast to turn the turf slick and heavy ahead of {clubName} vs your bitter city rivals.',
    bodyTh:
      'กรมอุตุฯ เตือนพายุฝนตกหนักในวันดาร์บี้แมตช์ของ {clubName} ที่จะทำให้พื้นสนามลื่นและบอลเร็วผิดปกติ',
    icon: 'rain',
    choices: [
      {
        id: 'wet_turf_drills',
        labelEn: 'Hose down the practice box & drill sliding touches',
        labelTh: 'รดน้ำสนามซ้อมให้ชุ่มเพื่อฝึกคุมบอลและยิงไกลบนพื้นเปียกลื่น',
        stanceEn: 'Weather Mastery',
        stanceTh: 'ซ้อมรับมือสนามเปียก',
        checkStat: 'ballControl',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'You dial in long-stud grip and low driven passes on slick turf.',
        resultTh: 'คุณจับจังหวะปุ่มเหล็กและการจ่ายบอลเรียดบนหญ้าลื่นได้แม่นยำขึ้นมาก',
        effects: { morale: 6, energy: -4, attributeBoost: { ballControl: 1, longShots: 1 } },
      },
      {
        id: 'tactical_set_pieces',
        labelEn: 'Focus purely on second-ball rebounds & corner routines',
        labelTh: 'เน้นซ้อมเก็บจังหวะสองและลูกตั้งเตะที่น่าจะชี้ขาดในเกมฝนตก',
        stanceEn: 'Pragmatic Edge',
        stanceTh: 'แผนเด็ดลูกนิ่ง',
        checkStat: 'positioning',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Set-piece organization tightens cleanly ahead of kickoff.',
        resultTh: 'การจัดระเบียบลูกตั้งเตะดูอันตรายขึ้นผิดหูผิดตา',
        effects: { managerTrust: 7, teammateBond: 5, attributeBoost: { heading: 1 } },
      },
    ],
  },
  {
    id: 'evt_match_day_superstition',
    category: 'form',
    titleEn: 'Pre-Match Tunnel Rituals',
    titleTh: 'พิธีกรรมเรียกสมาธิในอุโมงค์ก่อนลงสนาม',
    bodyEn:
      'Minutes before walking out under bright floodlights, a nervous teammate asks how you silence butterflies.',
    bodyTh:
      'ไม่กี่นาทีก่อนเดินออกจากอุโมงค์สู่แสงไฟสปอตไลต์ เพื่อนร่วมทีมที่กำลังตื่นเต้นถามเคล็ดลับคุมสมาธิของคุณ',
    icon: 'whistle',
    choices: [
      {
        id: 'box_breathing',
        labelEn: 'Lead calm box-breathing & visualize first three touches',
        labelTh: 'นำฝึกหายใจคุมจังหวะและจินตนาการถึง 3 สัมผัสแรกในเกม',
        stanceEn: 'Zen Focus',
        stanceTh: 'สมาธินิ่งดุจน้ำแข็ง',
        checkStat: 'composure',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Both of you step onto the grass calm and clinical.',
        resultTh: 'ทั้งคุณและเพื่อนเดินลงสู่สนามด้วยสายตานิ่งและสมาธิเต็มเปี่ยม',
        effects: { morale: 7, teammateBond: 6, attributeBoost: { composure: 1 } },
      },
      {
        id: 'battle_cry',
        labelEn: 'Beat chests and roar a sharp team chant in the tunnel',
        labelTh: 'ตบอกปลุกใจและตะโกนคำขวัญทีมก้องอุโมงค์ให้นักเตะคู่แข่งได้ยิน',
        stanceEn: 'Pure Adrenaline',
        stanceTh: 'จุดไฟกระหายชัยชนะ',
        checkStat: 'strength',
        difficulty: 48,
        riskLevel: 'medium',
        resultEn: 'The tunnel echoes! Even opponents glance back nervously.',
        resultTh: 'เสียงปลุกใจสะท้อนก้องอุโมงค์จนคู่แข่งหันมามองด้วยความหวั่นเกรง',
        effects: { morale: 9, fanApproval: 4, energy: -2 },
      },
    ],
  },
  {
    id: 'evt_veteran_wisdom',
    category: 'locker_room',
    stageTag: 'veteran',
    minAge: 28,
    titleEn: 'Veteran Muscle Recovery Evolution',
    titleTh: 'ปรับศาสตร์การดูแลร่างกายในวัยเก๋า',
    bodyEn:
      'At age {age}, high-speed recovery takes smarter science than raw teenage energy at {clubName}.',
    bodyTh:
      'ในวัย {age} ปีที่ {clubName} การฟื้นตัวหลังเกมต้องอาศัยศาสตร์การดูแลร่างกายที่ลึกซึ้งกว่าสมัยดาวรุ่ง',
    icon: 'medical',
    choices: [
      {
        id: 'pilates_biomech',
        labelEn: 'Invest 2,000 in personal yoga & tendon mobility coaching',
        labelTh: 'ลงทุน 2,000 จ้างโค้ชโยคะและความยืดหยุ่นเส้นเอ็นเฉพาะทาง',
        stanceEn: 'Longevity Craft',
        stanceTh: 'ยืดอายุการค้าแข้ง',
        checkStat: 'discipline',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Joint stiffness melts away; scouts marvel at your evergreen sharpness.',
        resultTh: 'อาการตึงข้อต่อคลายตัวลงอย่างน่าทึ่ง สปอนเซอร์และโค้ชต่างทึ่งในความฟิต',
        effects: { money: -2000, energy: 12, discipline: 6, attributeBoost: { agility: 1, positioning: 1 } },
      },
      {
        id: 'smart_positioning',
        labelEn: 'Transition style toward effortless anticipation over sprints',
        labelTh: 'ปรับสไตล์การเล่นมาใช้การอ่านเกมล่วงหน้าแทนการวิ่งไล่บอลเปล่า',
        stanceEn: 'Maestro IQ',
        stanceTh: 'เล่นด้วยสมองระดับมาเอสโตร',
        checkStat: 'vision',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'You glide two passes ahead of younger markers.',
        resultTh: 'คุณอ่านเกมนำหน้าผู้เล่นอายุน้อยไป 2 จังหวะเสมอโดยแทบไม่เปลืองแรง',
        effects: { managerTrust: 8, morale: 6, attributeBoost: { vision: 1, composure: 1 } },
      },
    ],
  },
  {
    id: 'evt_youth_academy_scout_day',
    category: 'charity',
    titleEn: 'Hometown Academy Talent Showcase',
    titleTh: 'งานคัดตัวเยาวชนอะคาเดมีบ้านเกิด',
    bodyEn:
      'Youth coaches in {nationName} invite {playerName} to watch 14 -year-olds battle for academy scholarships.',
    bodyTh:
      'โค้ชเยาวชนใน {nationName} เชิญ {playerName} ไปเป็นแรงบันดาลใจในวันคัดตัวชิงทุนอะคาเดมีของเด็กวัย 14 ปี',
    icon: 'star',
    choices: [
      {
        id: 'sponsor_two_kids',
        labelEn: 'Fund two full youth scholarships (4,000) quietly',
        labelTh: 'มอบทุนการศึกษาและอุปกรณ์ให้เด็กยากไร้ 2 คน (4,000) อย่างเงียบ ๆ',
        stanceEn: 'Pay It Forward',
        stanceTh: 'ส่งต่อโอกาสชีวิต',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Two kids weep tears of joy; word spreads anyway about your class.',
        resultTh: 'เด็กทั้งสองกลั้นน้ำตาแห่งความดีใจไม่อยู่ แม้คุณไม่ป่าวประกาศแต่ข่าวดีก็กระจายไปทั่ว',
        effects: { money: -4000, integrity: 12, familyBond: 8, fanApproval: 10, morale: 12 },
      },
      {
        id: 'give_tactical_talk',
        labelEn: 'Give a heartfelt tactical talk on resilience',
        labelTh: 'ขึ้นเวทีถ่ายทอดแนวคิดและการซ้อมให้เด็ก ๆ ฟังอย่างเต็มใจ',
        stanceEn: 'Role Model',
        stanceTh: 'ต้นแบบความฝัน',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Kids hang on every word you share from your own struggle.',
        resultTh: 'เด็ก ๆ ตั้งใจฟังทุกประโยคจากประสบการณ์จริงของคุณด้วยแววตามีความหวัง',
        effects: { fanApproval: 7, fame: 4, morale: 7 },
      },
    ],
  },
  {
    id: 'evt_goalkeeper_mindgames',
    category: 'tactics',
    titleEn: 'Training Ground Finishing Duel',
    titleTh: 'ดวล 1 ต่อ 1 ท้ายชั่วโมงซ้อม',
    bodyEn:
      'Your starting goalkeeper dares outfielders to beat him 3 times out of 5 in crisp close-range 1v1s.',
    bodyTh:
      'ผู้รักษาประตูมือหนึ่งท้าดวลตัวต่อตัวในกรอบเขตโทษ ให้ยิงผ่านมือให้ได้ 3 ใน 5 ลูกหลังเลิกซ้อม',
    icon: 'target',
    choices: [
      {
        id: 'dink_and_finesse',
        labelEn: 'Disguise eyes & curl delicate finesses inside the far post',
        labelTh: 'หลอกสายตาแล้วปั่นโค้งไซด์โป้งเสียบเสาไกลอย่างนุ่มนวล',
        stanceEn: 'Clinical Ice',
        stanceTh: 'จอมสังหารเลือดเย็น',
        checkStat: 'finishing',
        difficulty: 56,
        riskLevel: 'medium',
        resultEn: 'Three clean finishes curl around his fingertips! Confidence surges.',
        resultTh: 'คุณส่งบอลผ่านปลายนิ้วมือโกล์เข้าประตูไป 3 ลูกเต็ม ความมั่นใจพุ่งกระฉูด',
        effects: { morale: 7, teammateBond: 5, energy: -4, attributeBoost: { finishing: 1, composure: 1 } },
      },
      {
        id: 'study_keeper_footwork',
        labelEn: 'Watch his weight shift & share feedback to sharpen him too',
        labelTh: 'สังเกตจังหวะถ่ายน้ำหนักของโกล์และแลกเปลี่ยนมุมมองกันหลังจบเซต',
        stanceEn: 'Mutual Sharpness',
        stanceTh: 'เก่งขึ้นไปด้วยกัน',
        checkStat: 'vision',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Both striker and keeper leave sharper after constructive rivalry.',
        resultTh: 'ทั้งคู่ได้เรียนรู้จังหวะหลอกและจังหวะอ่านทางบอลกลับไปพัฒนาต่อทั้งสองฝ่าย',
        effects: { teammateBond: 8, discipline: 4, attributeBoost: { reflexes: 1, vision: 1 } },
      },
    ],
  },
  {
    id: 'evt_family_stadium_visit',
    category: 'family',
    titleEn: 'Family Watches Live From the Stands',
    titleTh: 'ครอบครัวเดินทางมาชมเกมติดขอบสนาม',
    bodyEn:
      'Your parents traveled hours to sit in the stands at {clubName} stadium for the first time this season.',
    bodyTh:
      'คุณพ่อคุณแม่เดินทางไกลหลายชั่วโมงมานั่งเชียร์ถึงขอบสนามเหย้าของ {clubName} เป็นครั้งแรกในฤดูกาลนี้',
    icon: 'home',
    choices: [
      {
        id: 'buy_vip_tickets',
        labelEn: 'Upgrade them to warm hospitality seats (1,000) & greet them pre-match',
        labelTh: 'อัปเกรดบัตรที่นั่งรับรองพิเศษ (1,000) และเดินไปกอดก่อนลงวอร์ม',
        stanceEn: 'Proud Heart',
        stanceTh: 'ความภูมิใจของบ้าน',
        checkStat: 'familyBond',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Seeing their proud faces in the stands makes your heart invincible.',
        resultTh: 'การได้เห็นรอยยิ้มภูมิใจของคุณพ่อคุณแม่บนอัฒจันทร์ทำให้คุณฮึกเหิมสุดขีด',
        effects: { money: -1000, familyBond: 12, morale: 12 },
      },
      {
        id: 'dedicate_effort',
        labelEn: 'Wave warmly from the pitch & stay focused on the game plan',
        labelTh: 'โบกมือทักทายอย่างอบอุ่นแล้วดึงสมาธิกลับมาที่แท็กติกก่อนเขี่ยบอล',
        stanceEn: 'Focused Pride',
        stanceTh: 'ส่งใจผ่านฟอร์ม',
        checkStat: 'composure',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'You channel family love into sharp concentration.',
        resultTh: 'คุณเปลี่ยนความรักจากครอบครัวเป็นสมาธิอันเฉียบคมตลอดทั้งเกม',
        effects: { familyBond: 7, morale: 7, discipline: 4 },
      },
    ],
  },
  {
    id: 'evt_agent_contract_review',
    category: 'sponsorship',
    titleEn: 'Mid-Season Image Rights Audit',
    titleTh: 'ทบทวนสัญญาสิทธิภาพลักษณ์กลางฤดูกาล',
    bodyEn:
      'Your growing profile in {clubName} attracts local billboards and commercial enquiries.',
    bodyTh:
      'ความนิยมที่เพิ่มขึ้นของ {playerName} ในสีเสื้อ {clubName} ทำให้หลายแบรนด์ติดต่อขอใช้สิทธิ์ภาพลักษณ์',
    icon: 'briefcase',
    choices: [
      {
        id: 'clean_brands_only',
        labelEn: 'Approve only sports, education & local community brands',
        labelTh: 'คัดกรองรับเฉพาะแบรนด์กีฬา การศึกษา และธุรกิจท้องถิ่นที่โปร่งใส',
        stanceEn: 'Clean Brand',
        stanceTh: 'ภาพลักษณ์ใสสะอาด',
        checkStat: 'integrity',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Reputable sponsors pay cleanly and supporters trust your principles.',
        resultTh: 'สปอนเซอร์คุณภาพจ่ายตรงเวลาและแฟนบอลยิ่งนับถือในจุดยืนของคุณ',
        effects: { money: 4500, integrity: 7, fanApproval: 6, fame: 4 },
      },
      {
        id: 'maximize_billboards',
        labelEn: 'Take every legal ad campaign to double commercial income',
        labelTh: 'รับแคมเปญโฆษณาที่ถูกกฎหมายทุกตัวเพื่อปั้นรายได้เชิงพาณิชย์สูงสุด',
        stanceEn: 'Commercial Mogul',
        stanceTh: 'สายธุรกิจเต็มตัว',
        checkStat: 'fame',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'Your face spans bus stops across the city and cash flows in.',
        resultTh: 'ป้ายโฆษณาของคุณติดทั่วเมืองพร้อมเงินค่าตัวไหลเข้าบัญชีอย่างต่อเนื่อง',
        backfireEn: 'Too many studio shoots leave you yawning during Friday video analysis.',
        backfireTh: 'คิวถ่ายโฆษณาแน่นเกินไปจนคุณแอบง่วงระหว่างประชุมแท็กติกวันศุกร์',
        effects: { money: 11000, fame: 9, energy: -6, discipline: -3 },
      },
    ],
  },
  {
    id: 'evt_locker_tactic_board',
    category: 'locker_room',
    titleEn: 'Late Tactical Whiteboard Debate',
    titleTh: 'ถกแผนการเล่นหน้ากระดานแท็กติก',
    bodyEn:
      'After training, wingers and midfielders argue over whether {clubName} should press higher or sit compact.',
    bodyTh:
      'หลังซ้อมเสร็จ กลุ่มปีกและกองกลางถกเถียงกันหน้ากระดานว่า {clubName} ควรไล่เพรสสูงหรือตั้งรับรัดกุม',
    icon: 'tactics',
    choices: [
      {
        id: 'bridge_both_units',
        labelEn: 'Draw a hybrid trigger showing when midfield triggers the press',
        labelTh: 'วาดจังหวะเชื่อมระหว่างแดนกลางกับปีกให้เข้าใจตรงกันบนกระดาน',
        stanceEn: 'Tactical Bridge',
        stanceTh: 'สมองกลทีม',
        checkStat: 'vision',
        difficulty: 52,
        riskLevel: 'low',
        resultEn: 'Teammates nod in unison; {managerName} peeks in and smiles.',
        resultTh: 'ทั้งสองฝั่งพยักหน้าเห็นด้วย และ {managerName} ที่แอบมองอยู่ก็ยิ้มอย่างพอใจ',
        effects: { teammateBond: 9, managerTrust: 8, attributeBoost: { vision: 1, positioning: 1 } },
      },
      {
        id: 'defer_to_gaffer',
        labelEn: 'Remind everyone to trust {managerName}’s match plan completely',
        labelTh: 'เตือนเพื่อน ๆ ให้เชื่อมั่นและทำตามแผนของโค้ช {managerName} อย่างเต็มที่',
        stanceEn: 'Chain of Command',
        stanceTh: 'เคารพแผนโค้ช',
        checkStat: 'discipline',
        difficulty: 38,
        riskLevel: 'low',
        resultEn: 'Arguments cool down cleanly before becoming friction.',
        resultTh: 'เสียงโต้เถียงสงบลงอย่างรวดเร็วโดยไม่กลายเป็นรอยร้าวในทีม',
        effects: { managerTrust: 7, discipline: 5 },
      },
    ],
  },
  {
    id: 'evt_fan_chant_created',
    category: 'media',
    titleEn: 'Terrace Unveils a New Song for You',
    titleTh: 'อัฒจันทร์แฟนบอลแต่งเพลงเชียร์ประจำตัวให้คุณ',
    bodyEn:
      'Ultras behind the goal unveil a catchy terrace chant echoing {playerName}’s journey from {nationName}.',
    bodyTh:
      'กลุ่มกองเชียร์หลังประตูแต่งเพลงเชียร์สุดคึกคักที่เล่าถึงเส้นทางสู้ชีวิตของ {playerName} จาก {nationName}',
    icon: 'megaphone',
    choices: [
      {
        id: 'clap_toward_end',
        labelEn: 'Lead the squad over to applaud the supporters after warm-down',
        labelTh: 'ชวนเพื่อนเดินไปปรบมือขอบคุณแฟนบอลหลังจบการวอร์มดาวน์',
        stanceEn: 'Beloved Cult Hero',
        stanceTh: 'ขวัญใจอัฒจันทร์',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Goosebumps ripple down your spine as 20,000 voices roar back.',
        resultTh: 'ขนลุกซู่เมื่อเสียงเชียร์นับหมื่นก้องตอบกลับมาในสนามเหย้า',
        effects: { fanApproval: 14, morale: 10, teammateBond: 4, fame: 5 },
      },
      {
        id: 'stay_humble_wave',
        labelEn: 'Give a quiet fist-to-crest salute & keep head down',
        labelTh: 'ทุบตราสโมสรที่หน้าอกเบา ๆ เป็นการขอบคุณอย่างสุภาพ',
        stanceEn: 'Badge Servant',
        stanceTh: 'รับใช้สโมสรเงียบ ๆ',
        checkStat: 'discipline',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Pure class. Supporters respect your focus on the pitch.',
        resultTh: 'เรียบง่ายและสง่างาม แฟนบอลยิ่งประทับใจในความเป็นมืออาชีพของคุณ',
        effects: { fanApproval: 8, integrity: 5, morale: 6 },
      },
    ],
  },

  // ================= CATEGORY B: MORAL TURNING POINTS, CRISES & TEMPTATIONS (+20 EVENTS) =================
  {
    id: 'evt_gambling_approach',
    category: 'temptation',
    titleEn: 'Suspicious Stranger at the Hotel Lobby',
    titleTh: 'ชายแปลกหน้าผู้ต้องสงสัยหน้าล็อบบี้โรงแรม',
    bodyEn:
      'A sleek fixer whispers an offer of 25,000 cash if you deliberately earn an early yellow card next match.',
    bodyTh:
      'ชายชุดสูทแอบมากระซิบเสนอเงินสด 25,000 หากคุณยอมตั้งใจทำฟาวล์รับใบเหลืองเร็วในนัดหน้า',
    icon: 'lock',
    choices: [
      {
        id: 'report_immediately',
        labelEn: 'Refuse flatly & report the incident to club integrity officers',
        labelTh: 'ปฏิเสธเสียงแข็งและแจ้งเจ้าหน้าที่ความโปร่งใสของสโมสรทันที',
        stanceEn: 'Unbreakable Integrity',
        stanceTh: 'ปกป้องเกียรติฟุตบอล',
        checkStat: 'integrity',
        difficulty: 40,
        riskLevel: 'low',
        setsFlag: 'flag_integrity_guardian',
        resultEn: 'Authorities dismantle the fixer ring; your courage earns immense respect.',
        resultTh: 'เจ้าหน้าที่เข้าสืบสวนขบวนการได้ทันท่วงที ความซื่อสัตย์ของคุณได้รับการยกย่องทั่ววงการ',
        effects: { integrity: 18, managerTrust: 12, fanApproval: 10, discipline: 8, morale: 6 },
      },
      {
        id: 'walk_away_cold',
        labelEn: 'Tell him to get lost forever and leave immediately',
        labelTh: 'ไล่ตะเพิดออกไปทันทีและเดินหนีโดยไม่เสวนาด้วย',
        stanceEn: 'Clean Hands',
        stanceTh: 'ไม่ยุ่งเกี่ยวกับมิจฉาชีพ',
        checkStat: 'composure',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'You refuse dirty money cleanly and keep your soul untouched.',
        resultTh: 'คุณรักษาความบริสุทธิ์และศักดิ์ศรีนักฟุตบอลไว้ได้อย่างเต็มภาคภูมิ',
        effects: { integrity: 10, discipline: 5, morale: 2 },
      },
    ],
  },
  {
    id: 'evt_sketchy_energy_drink',
    category: 'sponsorship',
    titleEn: 'Viral Energy Drink Mega-Endorsement',
    titleTh: 'ดีลโฆษณาเครื่องดื่มชูกำลังสุดฮิตที่มีข่าวลือ',
    bodyEn:
      'A flashy startup offers {playerName} 18,000 to promote a neon energy drink, yet a journalist warns youth drinkers suffered palpitations.',
    bodyTh:
      'แบรนด์เครื่องดื่มชูกำลังน้องใหม่เสนอค่าตัว 18,000 ให้ {playerName} โปรโมต แต่มีรายงานว่าเยาวชนบางรายใจสั่นหลังดื่ม',
    icon: 'coin',
    choices: [
      {
        id: 'reject_public_health',
        labelEn: 'Turn down the cash & refuse to endorse unverified stimulants',
        labelTh: 'ปฏิเสธเงินก้อนโตเพื่อปกป้องสุขภาพของแฟนบอลเยาวชน',
        stanceEn: 'Ethical Star',
        stanceTh: 'รับผิดชอบต่อสังคม',
        checkStat: 'integrity',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Supporters and parents salute your rare integrity above easy money.',
        resultTh: 'ผู้ปกครองและแฟนบอลทั่วประเทศต่างชื่นชมจุดยืนที่เห็นแก่ส่วนรวมมากกว่าเงินตรา',
        effects: { integrity: 14, fanApproval: 12, morale: 8, fame: 4 },
      },
      {
        id: 'demand_lab_audit',
        labelEn: 'Demand an independent sports-doctor audit before signing',
        labelTh: 'ยื่นเงื่อนไขให้แพทย์กีฬาอิสระตรวจสอบส่วนผสมทั้งหมดก่อนเซ็นสัญญา',
        stanceEn: 'Due Diligence',
        stanceTh: 'ตรวจสอบโปร่งใส',
        checkStat: 'discipline',
        difficulty: 52,
        riskLevel: 'medium',
        criticalEn: 'The company reformulates cleanly under your pressure and pays an ethical bonus!',
        criticalTh: 'บริษัทปรับสูตรให้ปลอดภัยตามมาตรฐานแพทย์กีฬาพร้อมจ่ายโบนัสความร่วมมือให้คุณ!',
        backfireEn: 'The startup cancels the deal angrily when you insist on lab tests.',
        backfireTh: 'บริษัทถอนข้อเสนอไปอย่างไม่พอใจเมื่อเห็นว่าคุณเข้มงวดเรื่องผลแล็บเกินไป',
        resultEn: 'You protect your name while demonstrating sharp business judgment.',
        resultTh: 'คุณปกป้องชื่อเสียงตัวเองได้ด้วยความรอบคอบระดับมืออาชีพ',
        effects: { money: 8500, integrity: 6, discipline: 6, fame: 3 },
      },
    ],
  },
  {
    id: 'evt_leaked_lineup_rumor',
    category: 'locker_room',
    titleEn: 'Dressing Room Lineup Leak',
    titleTh: 'ข่าว 11 ตัวจริงรั่วไหลก่อนวันแข่ง',
    bodyEn:
      'A journalist publishes {clubName}’s exact starting XI 24 hours early. Manager {managerName} glares furiously around the room.',
    bodyTh:
      'นักข่าวหลุดโผ 11 ตัวจริงของ {clubName} ก่อนแข่ง 24 ชั่วโมงเต็ม ทำให้โค้ช {managerName} เดือดดาลทั้งห้องแต่งตัว',
    icon: 'megaphone',
    choices: [
      {
        id: 'calm_team_unity',
        labelEn: 'Speak up to keep focus on the pitch instead of witch-hunts',
        labelTh: 'ช่วยไกล่เกลี่ยให้ทุกคนโฟกัสเกมตรงหน้าแทนการจับผิดกันเอง',
        stanceEn: 'Peacemaker',
        stanceTh: 'คุมสติห้องแต่งตัว',
        checkStat: 'composure',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'Paranoia subsides and the squad pulls together before kickoff.',
        resultTh: 'ความระแวงในทีมสงบลงและทุกคนกลับมาโฟกัสที่ภารกิจร่วมกันได้ทัน',
        effects: { teammateBond: 10, managerTrust: 7, morale: 5 },
      },
      {
        id: 'suggest_lockdown',
        labelEn: 'Propose no-phone tactical meetings until matchday',
        labelTh: 'เสนอให้เก็บสมาร์ตโฟนทุกเครื่องก่อนเข้าห้องประชุมแท็กติก',
        stanceEn: 'Iron Security',
        stanceTh: 'รักษาความลับทีม',
        checkStat: 'discipline',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: '{managerName} adopts the rule immediately, appreciating your loyalty.',
        resultTh: '{managerName} นำกฎนี้มาใช้ทันทีและประทับใจในความรอบคอบของคุณ',
        effects: { managerTrust: 10, discipline: 6, teammateBond: -2 },
      },
    ],
  },
  {
    id: 'evt_paparazzi_restaurant',
    category: 'media',
    titleEn: 'Paparazzi Ambush Outside Dinner',
    titleTh: 'ปาปารัซซีดักถ่ายภาพหน้าร้านอาหาร',
    bodyEn:
      'Cameras flash aggressively in your face as you exit a quiet restaurant, baiting {playerName} with personal insults.',
    bodyTh:
      'ช่างภาพสายปั่นรัวแฟลชใส่หน้าตอนคุณเดินออกจากร้านอาหาร พร้อมยิงคำถามยั่วยุเรื่องส่วนตัว',
    icon: 'mic',
    choices: [
      {
        id: 'icy_smile_walk',
        labelEn: 'Smile politely, stay silent & step cleanly into your car',
        labelTh: 'ยิ้มสุภาพไม่ตอบโต้และเดินขึ้นรถอย่างสุขุม',
        stanceEn: 'Unshakeable Cool',
        stanceTh: 'นิ่งสยบทุกดราม่า',
        checkStat: 'composure',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Zero sensational footage for the tabloids. Public opinion sides with you.',
        resultTh: 'แท็บลอยด์ไม่ได้ภาพหรือคำพูดไปปั่นกระแสเลย ประชาชนชื่นชมวุฒิภาวะของคุณ',
        effects: { composure: 0, discipline: 7, fanApproval: 6, morale: 4 } as never,
      },
      {
        id: 'sharp_witty_reply',
        labelEn: 'Deliver a calm, razor-witty comeback that ends the ambush',
        labelTh: 'ตอบกลับด้วยอารมณ์ขันคมกริบที่ทำเอาช่างภาพไปต่อไม่เป็น',
        stanceEn: 'Media Charisma',
        stanceTh: 'คารมคมกริบ',
        checkStat: 'vision',
        difficulty: 58,
        riskLevel: 'high',
        criticalEn: 'Clip hits 2 million views! Fans hail your effortless wit and charisma.',
        criticalTh: 'คลิปสั้นยอดวิวทะลุ 2 ล้าน! แฟนบอลยกให้เป็นวาทะเด็ดแห่งสัปดาห์',
        backfireEn: 'Your remark gets clipped out of context on morning TV, forcing an awkward PR apology.',
        backfireTh: 'คำพูดถูกตัดต่อออกนอกบริบทในรายการข่าวเช้าจนต้องออกแถลงชี้แจง',
        resultEn: 'Your composure wins the moment and spikes your social following.',
        resultTh: 'ความนิ่งปนอารมณ์ขันทำให้คุณคุมสถานการณ์อยู่หมัดและได้ผู้ติดตามเพิ่ม',
        effects: { fame: 9, fanApproval: 5, morale: 5 },
      },
    ],
  },
  {
    id: 'evt_social_troll_storm',
    category: 'media',
    titleEn: 'Coordinated Social Media Criticism Wave',
    titleTh: 'กระแสวิจารณ์ถล่มโซเชียลมีเดีย',
    bodyEn:
      'After a rare missed chance, viral memes mock {playerName} across sports feeds overnight.',
    bodyTh:
      'หลังพลาดจังหวะสำคัญในเกมล่าสุด มีมีมล้อเลียน {playerName} แพร่สะพัดเต็มฟีดกีฬาข้ามคืน',
    icon: 'megaphone',
    choices: [
      {
        id: 'mute_logoff_train',
        labelEn: 'Mute notifications for 7 days & answer on the pitch',
        labelTh: 'ปิดแจ้งเตือนโซเชียล 7 วันแล้วปล่อยให้ผลงานในสนามพูดแทน',
        stanceEn: 'Monk Mentality',
        stanceTh: 'ตัดเสียงรบกวน',
        checkStat: 'discipline',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Mental clarity returns immediately; training intensity hits new highs.',
        resultTh: 'จิตใจสงบนิ่งขึ้นทันทีและความเข้มข้นในการซ้อมพุ่งแตะระดับสูงสุด',
        effects: { morale: 8, discipline: 8, attributeBoost: { composure: 1 } },
      },
      {
        id: 'own_it_publicly',
        labelEn: 'Post an honest message owning the miss & thanking fans',
        labelTh: 'โพสต์ยอมรับความผิดพลาดอย่างตรงไปตรงมาและขอบคุณทุกกำลังใจ',
        stanceEn: 'Accountable Pro',
        stanceTh: 'กล้ารับผิดชอบ',
        checkStat: 'integrity',
        difficulty: 48,
        riskLevel: 'low',
        setsFlag: 'flag_bold_media_stance',
        triggersFollowUp: { eventId: 'evt_chain_pundit_debate', delayWeeks: 4 },
        resultEn: 'Supporters flood the replies with encouragement; trolls fade out fast.',
        resultTh: 'แฟนบอลตัวจริงแห่เข้ามาให้กำลังใจจนเสียงวิจารณ์ด้านลบเงียบหายไปอย่างรวดเร็ว',
        effects: { fanApproval: 11, integrity: 7, morale: 6 },
      },
    ],
  },
  {
    id: 'evt_freekick_feud',
    category: 'locker_room',
    titleEn: 'Set-Piece Hierarchy Clash',
    titleTh: 'ศึกแย่งหน้าที่สังหารลูกนิ่งในทีม',
    bodyEn:
      'A star teammate insists he owns every penalty and 22-yard free kick at {clubName}, questioning your touch.',
    bodyTh:
      'แข้งดังประจำทีม {clubName} ยืนกรานว่าเขาต้องเป็นคนยิงจุดโทษและฟรีคิกระยะหวังผลทุกลูก',
    icon: 'ball',
    choices: [
      {
        id: 'shootout_challenge',
        labelEn: 'Propose a transparent 10-kick training duel judged by {managerName}',
        labelTh: 'ท้าประลองยิงลูกนิ่ง 10 ลูกต่อหน้าโค้ช {managerName} ให้ฝีเท้าตัดสิน',
        stanceEn: 'Fair Duel',
        stanceTh: 'ตัดสินกันที่ฝีเท้า',
        checkStat: 'finishing',
        difficulty: 58,
        riskLevel: 'medium',
        criticalEn: 'You bury 8 of 10 in the stanchion! The teammate claps and concedes first-taker duties.',
        criticalTh: 'คุณปั่นเข้ามุมบนไป 8 จาก 10 ลูก! เพื่อนร่วมทีมยอมรับและยกมือให้คุณยิงก่อนเลย',
        resultEn: 'The fair contest clears the air cleanly without ego wars.',
        resultTh: 'การประลองอย่างยุติธรรมช่วยยุติข้อสงสัยโดยไม่ทิ้งความบาดหมาง',
        effects: { managerTrust: 7, morale: 7, attributeBoost: { composure: 1 } },
      },
      {
        id: 'share_zones',
        labelEn: 'Split angles logically: left-foot vs right-foot zones',
        labelTh: 'ตกลงแบ่งโซนกันอย่างเป็นระบบตามมุมถนัดของเท้าซ้ายและเท้าขวา',
        stanceEn: 'Tactical Harmony',
        stanceTh: 'แบ่งงานเพื่อทีม',
        checkStat: 'shortPassing',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Set pieces look far less predictable to rival keepers now.',
        resultTh: 'ลูกนิ่งของทีมมีมิติหลากหลายขึ้นจนผู้รักษาประตูคู่แข่งเดาทางยากกว่าเดิม',
        effects: { teammateBond: 10, managerTrust: 6, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_referee_mic_trap',
    category: 'media',
    titleEn: 'Controversial VAR Decision After Final Whistle',
    titleTh: 'ดราม่าจุดโทษ VAR หลังจบเกม',
    bodyEn:
      'A late disputed call cost points. Reporters thrust a live microphone at {playerName}, fishing for an angry rant against officials.',
    bodyTh:
      'จังหวะปัญหาท้ายเกมทำให้ทีมเสียแต้ม นักข่าวรีบยื่นไมค์ไลฟ์สดหวังให้ {playerName} หลุดปากวิจารณ์ผู้ตัดสิน',
    icon: 'whistle',
    choices: [
      {
        id: 'diplomatic_ref',
        labelEn: 'Stay composed: "We control our finishing, not the whistle"',
        labelTh: 'ตอบอย่างสุขุมว่าเราต้องโฟกัสที่การจบสกอร์ของตัวเองไม่ใช่เสียงนกหวีด',
        stanceEn: 'Media Veteran',
        stanceTh: 'วุฒิภาวะสูง',
        checkStat: 'composure',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'You dodge league fines cleanly while winning praise from {managerName}.',
        resultTh: 'คุณรอดพ้นโทษแบนหรือปรับเงินอย่างเฉียบขาดและได้คำชมจาก {managerName}',
        effects: { managerTrust: 9, discipline: 7, integrity: 5 },
      },
      {
        id: 'defend_badge_passion',
        labelEn: 'Speak fiercely for your fans & question the consistency',
        labelTh: 'พูดแทนใจแฟนบอลเพื่อตั้งคำถามถึงมาตรฐานการตัดสินอย่างดุเดือด',
        stanceEn: 'Fierce Advocate',
        stanceTh: 'ปกป้องทีมสุดตัว',
        checkStat: 'fame',
        difficulty: 60,
        riskLevel: 'high',
        backfireEn: 'The league hands down a 2,500 fine for public criticism of referees.',
        backfireTh: 'ฝ่ายจัดการแข่งขันสั่งปรับเงิน 2,500 จากบทสัมภาษณ์วิจารณ์ผู้ตัดสิน',
        resultEn: 'Home fans erupt with loyalty knowing you fight for the badge!',
        resultTh: 'แฟนบอลรักคุณสุดหัวใจที่กล้ายืนหยัดปกป้องศักดิ์ศรีสโมสร',
        effects: { fanApproval: 14, teammateBond: 8, money: -1200, discipline: -4 },
      },
    ],
  },
  {
    id: 'evt_manager_public_critique',
    category: 'tactics',
    titleEn: 'Manager Challenges Your Work Rate in Press',
    titleTh: 'โค้ชกระตุ้นความขยันของคุณผ่านสื่อ',
    bodyEn:
      'In a press conference, {managerName} tells journalists {playerName} has world-class talent if only you track back harder.',
    bodyTh:
      'ในการแถลงข่าว {managerName} พูดต่อหน้าสื่อว่า {playerName} มีพรสวรรค์ล้นเหลือ แต่ต้องวิ่งช่วยเกมรับให้หนักขึ้น',
    icon: 'tactics',
    choices: [
      {
        id: 'answer_with_sweat',
        labelEn: 'Arrive 45 minutes early all week & lead pressing sprints',
        labelTh: 'มาก่อนเวลาซ้อม 45 นาทีตลอดสัปดาห์และวิ่งไล่เพรสซิ่งหนักที่สุดในทีม',
        stanceEn: 'Action Over Words',
        stanceTh: 'พิสูจน์ในสนามซ้อม',
        checkStat: 'workRate',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: '{managerName} praises your response publicly at the next presser!',
        resultTh: '{managerName} ออกมาชื่นชมทัศนคติและการตอบสนองของคุณต่อหน้าสื่อในสัปดาห์ถัดมา',
        effects: { managerTrust: 14, discipline: 7, energy: -7, attributeBoost: { workRate: 1, tackling: 1 } },
      },
      {
        id: 'tactical_clarify',
        labelEn: 'Show GPS sprint data privately to align defensive triggers',
        labelTh: 'นำข้อมูลสถิติ GPS การวิ่งเข้าคุยกับโค้ชเพื่อปรับจังหวะลงช่วยเกมรับให้ตรงจุด',
        stanceEn: 'Data Alignment',
        stanceTh: 'ใช้ข้อมูลสื่อสาร',
        checkStat: 'positioning',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'The two of you clarify counter-pressing duties constructively.',
        resultTh: 'ทั้งคุณและโค้ชเข้าใจบทบาทการไล่บอลสวนกลับตรงกันมากขึ้นอย่างสร้างสรรค์',
        effects: { managerTrust: 9, morale: 5, attributeBoost: { positioning: 1 } },
      },
    ],
  },
  {
    id: 'evt_fan_gate_protest',
    category: 'media',
    titleEn: 'Supporters Gather at Training Gates',
    titleTh: 'แฟนบอลรวมตัวหน้าประตูศูนย์ฝึกซ้อม',
    bodyEn:
      'Frustrated supporters gather peacefully outside {clubName} gates demanding passion after a tough run of results.',
    bodyTh:
      'กลุ่มแฟนบอลรวมตัวหน้าประตูศูนย์ฝึก {clubName} เพื่อเรียกร้องความมุ่งมั่นหลังผลงานทีมสะดุด',
    icon: 'flag',
    choices: [
      {
        id: 'step_out_listen',
        labelEn: 'Walk out personally to hear them & promise total commitment',
        labelTh: 'เดินออกไปรับฟังเสียงแฟนบอลด้วยตัวเองและให้คำมั่นว่าจะสู้เต็มร้อย',
        stanceEn: 'Brave Spokesperson',
        stanceTh: 'เผชิญหน้าอย่างกล้าหาญ',
        checkStat: 'composure',
        difficulty: 54,
        riskLevel: 'medium',
        criticalEn: 'Tension melts into applause as fans salute your courage to face them head-on.',
        criticalTh: 'ความตึงเครียดเปลี่ยนเป็นเสียงปรบมือกึกก้องเมื่อแฟนบอลเห็นความจริงใจของคุณ',
        resultEn: 'Supporters appreciate your honesty and disperse peacefully.',
        resultTh: 'แฟนบอลรับฟังด้วยความเข้าใจและแยกย้ายกลับพร้อมส่งแรงใจให้ทีมต่อไป',
        effects: { fanApproval: 14, teammateBond: 6, managerTrust: 6, morale: 6 },
      },
      {
        id: 'focus_training_gate',
        labelEn: 'Stay inside preparing intensely with the squad',
        labelTh: 'เก็บตัวซ้อมหนักอยู่ภายในสนามกับเพื่อนร่วมทีมตามคำแนะนำฝ่ายรักษาความปลอดภัย',
        stanceEn: 'Pitch Response',
        stanceTh: 'ตอบแทนด้วยผลงาน',
        checkStat: 'discipline',
        difficulty: 38,
        riskLevel: 'low',
        resultEn: 'You channel the tension into sharp finishing drills.',
        resultTh: 'คุณเปลี่ยนบรรยากาศกดดันเป็นความมุ่งมั่นตลอดช่วงการซ้อม',
        effects: { discipline: 6, morale: 3 },
      },
    ],
  },
  {
    id: 'evt_rival_trash_talk',
    category: 'media',
    titleEn: 'Rival Star Mocks Your Club Ahead of Derby',
    titleTh: 'สตาร์ทีมคู่ปรับพูดจาเยาะเย้ยก่อนดาร์บี้แมตช์',
    bodyEn:
      'Before facing {clubName}, a rival defender jokes in print that marking {playerName} feels like a "Sunday stroll".',
    bodyTh:
      'ก่อนเกมพบกัน กองหลังทีมคู่ปรับให้สัมภาษณ์เยาะเย้ยว่าการประกบ {playerName} ง่ายเหมือนเดินเล่นวันอาทิตย์',
    icon: 'lightning',
    choices: [
      {
        id: 'ice_cold_pin',
        labelEn: 'Print the quote onto your locker door & stay deadly silent',
        labelTh: 'แปะคำสัมภาษณ์ไว้หน้าล็อกเกอร์เป็นแรงผลักดันและไม่ตอบโต้ผ่านสื่อ',
        stanceEn: 'Cold Fuel',
        stanceTh: 'เก็บแค้นไว้ในสนาม',
        checkStat: 'composure',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Every time you look at the locker, your focus sharpens like a blade.',
        resultTh: 'ทุกครั้งที่มองเห็นป้ายข้อความ สมาธิและความมุ่งมั่นของคุณคมกริบดุจใบมีด',
        effects: { morale: 9, discipline: 6, attributeBoost: { acceleration: 1, composure: 1 } },
      },
      {
        id: 'witty_counter',
        labelEn: 'Reply smoothly: "See you Sunday, bring running shoes"',
        labelTh: 'ตอบสั้น ๆ แบบเจ็บแสบว่า "เจอกันวันอาทิตย์ อย่าลืมใส่รองเท้าวิ่งมาด้วยล่ะ"',
        stanceEn: 'Showtime Edge',
        stanceTh: 'พร้อมปะทะเต็มพิกัด',
        checkStat: 'fame',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'Ticket demand surges and neutral fans hype the personal duel!',
        resultTh: 'กระแสเกมดาร์บี้เดือดพล่าน แฟนบอลทั่วลีกต่างจับตาการดวลของพวกคุณ',
        effects: { fame: 9, fanApproval: 8, morale: 7 },
      },
    ],
  },
  {
    id: 'evt_undercover_scout_stands',
    category: 'sponsorship',
    titleEn: 'Chief Scout From Continental Giants Spotted',
    titleTh: 'หัวหน้าแมวมองสโมสรยักษ์ใหญ่โผล่นั่งชมเกม',
    bodyEn:
      'Rumors circulate before kickoff that a chief scout from a Tier 1 contender is grading {playerName}’s off-ball work tonight.',
    bodyTh:
      'มีข่าวหลุดก่อนเกมว่าหัวหน้าแมวมองจากสโมสรระดับทวีปมานั่งให้คะแนนการเคลื่อนที่ของ {playerName} คืนนี้',
    icon: 'eye',
    choices: [
      {
        id: 'play_team_system',
        labelEn: 'Ignore the VIP box & play disciplined team football',
        labelTh: 'ไม่สนใจสายตาแมวมองและเล่นตามระบบทีมเพื่อสร้างโอกาสให้เพื่อนร่วมทีม',
        stanceEn: 'True Pro',
        stanceTh: 'ทีมมาก่อนเสมอ',
        checkStat: 'positioning',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Scouts love seeing maturity and tactical intelligence over selfish hero-ball.',
        resultTh: 'แมวมองประทับใจในวุฒิภาวะและการอ่านเกมเพื่อทีมมากกว่าการฝืนเล่นคนเดียว',
        effects: { managerTrust: 8, teammateBond: 6, fame: 6, attributeBoost: { positioning: 1 } },
      },
      {
        id: 'attempt_flair_tricks',
        labelEn: 'Add extra flair dribbles & audacious passes to turn heads',
        labelTh: 'ปล่อยทีเด็ดลีลาเลี้ยงหลบและจ่ายลูกมหัศจรรย์โชว์ให้แมวมองตะลึง',
        stanceEn: 'Showstopper',
        stanceTh: 'โชว์ทีเด็ดสะกดสายตา',
        checkStat: 'dribbling',
        difficulty: 60,
        riskLevel: 'high',
        criticalEn: 'Two dazzling nutmegs and a rabona pass send the scout scribbling furiously!',
        criticalTh: 'ลีลาเลี้ยงหลบสุดพลิ้วและลูกจ่ายเหนือชั้นทำเอาแมวมองรีบจดชื่อคุณตัวโต ๆ!',
        backfireEn: 'Over-dribbling loses possession twice, making scouts question decision-making.',
        backfireTh: 'การฝืนโชว์มากเกินไปทำให้เสียบอลกลางทาง จนแมวมองขมวดคิ้วจดข้อสังเกต',
        resultEn: 'Flashy highlights put your talent squarely on their shortlist.',
        resultTh: 'ช็อตไฮไลต์สุดแพรวพราวพาชื่อคุณติดโผตัวเต็งของแมวมองทันที',
        effects: { fame: 9, morale: 6, attributeBoost: { dribbling: 1 } },
      },
    ],
  },
  {
    id: 'evt_shady_tax_scheme',
    category: 'temptation',
    titleEn: 'Offshore Tax Loophole Proposal',
    titleTh: 'ข้อเสนอเลี่ยงภาษีผ่านบัญชีต่างประเทศ',
    bodyEn:
      'A sleek wealth advisor promises to shield 40% of your image income via murky offshore shell accounts.',
    bodyTh:
      'ที่ปรึกษาทางการเงินรายหนึ่งเสนอช่องทางซุกซ่อนรายได้ค่าภาพลักษณ์ผ่านบัญชีลับเพื่อประหยัดภาษี 40%',
    icon: 'coin',
    choices: [
      {
        id: 'pay_transparent_tax',
        labelEn: 'Refuse flatly & hire a certified transparent accountant',
        labelTh: 'ปฏิเสธทันทีและจ้างนักบัญชีที่ถูกต้องตามกฎหมายอย่างโปร่งใส',
        stanceEn: 'Clean Legacy',
        stanceTh: 'ภาษีโปร่งใสไร้รอยด่าง',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'You sleep peacefully with zero legal clouds hanging over your career.',
        resultTh: 'คุณนอนหลับสบายใจและไม่ต้องเสี่ยงเจอคดีภาษีย้อนหลังในอนาคตเลย',
        effects: { integrity: 12, discipline: 6, money: -1000, morale: 6 },
      },
      {
        id: 'conservative_pension',
        labelEn: 'Invest legally in domestic retirement & property bonds instead',
        labelTh: 'เลือกนำเงินไปลงทุนในกองทุนเกษียณและพันธบัตรในประเทศอย่างถูกต้อง',
        stanceEn: 'Legal Wealth',
        stanceTh: 'ลงทุนถูกกฎหมาย',
        checkStat: 'discipline',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Smart, lawful wealth protection keeps your future secure.',
        resultTh: 'วางรากฐานความมั่งคั่งระยะยาวได้อย่างมั่นคงและถูกกฎหมาย 100%',
        effects: { integrity: 6, discipline: 5, money: 1500 },
      },
    ],
  },
  {
    id: 'evt_romance_long_distance',
    category: 'romance',
    titleEn: 'Long-Distance Relationship Strain',
    titleTh: 'บททดสอบรักทางไกลหลังตารางแข่งแน่น',
    bodyEn:
      'Back-to-back away matches and media obligations leave your partner feeling lonely and distant.',
    bodyTh:
      'โปรแกรมเกมเยือนติด ๆ กันและภาระงานสื่อทำให้คนรักของคุณรู้สึกเหงาและห่างเหิน',
    icon: 'heart',
    choices: [
      {
        id: 'fly_them_in',
        labelEn: 'Arrange a restful weekend flight (1,800) so they can stay close',
        labelTh: 'ออกค่าตั๋วเครื่องบิน (1,800) เชิญคนรักมาพักผ่อนและชมเกมด้วยกันสุดสัปดาห์',
        stanceEn: 'Devoted Partner',
        stanceTh: 'เติมความอบอุ่น',
        checkStat: 'familyBond',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Holding hands after training restores every ounce of calm you needed.',
        resultTh: 'การได้เดินจับมือกันหลังซ้อมช่วยเติมพลังใจและรอยยิ้มกลับมาอย่างเต็มเปี่ยม',
        effects: { money: -1800, familyBond: 13, morale: 12 },
      },
      {
        id: 'scheduled_video_calls',
        labelEn: 'Commit to uninterrupted nightly calls & honest reassurance',
        labelTh: 'จัดเวลาวิดีโอคอลพูดคุยกันทุกคืนอย่างตั้งใจโดยไม่จับมือถือเรื่องงาน',
        stanceEn: 'Steady Commitment',
        stanceTh: 'สม่ำเสมอไม่เคยขาด',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Clear communication strengthens trust despite miles apart.',
        resultTh: 'การสื่อสารที่สม่ำเสมอช่วยให้ความเชื่อใจระหว่างกันมั่นคงแม้อยู่คนละเมือง',
        effects: { familyBond: 8, morale: 6, discipline: 4 },
      },
    ],
  },
  {
    id: 'evt_teammate_contract_envy',
    category: 'locker_room',
    titleEn: 'Wage Gap Tension in the Dressing Room',
    titleTh: 'ความตึงเครียดเรื่องช่องว่างค่าเหนื่อยในทีม',
    bodyEn:
      'Word leaks that you earn substantially more than a key defensive teammate who runs 12 km every week.',
    bodyTh:
      'มีข่าวรั่วเรื่องเพดานค่าเหนื่อยจนกองหลังตัวเก่งที่วิ่งปิดทองหลังพระทุกนัดเริ่มรู้สึกน้อยใจ',
    icon: 'handshake',
    choices: [
      {
        id: 'buy_squad_dinner',
        labelEn: 'Host a warm squad dinner & credit defenders publicly in interviews',
        labelTh: 'เลี้ยงข้าวทั้งทีมและให้สัมภาษณ์ยกย่องแนวรับผู้ปิดทองหลังพระออกสื่อ',
        stanceEn: 'Generous Leader',
        stanceTh: 'ให้เกียรติเพื่อนร่วมทีม',
        checkStat: 'integrity',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'The defender smiles warmly and vows to cover your back every minute.',
        resultTh: 'กองหลังรายนั้นยิ้มกว้างและสัญญาว่าจะวิ่งสู้ถวายหัวช่วยซ้อนหลังให้คุณทุกนาที',
        effects: { money: -1600, teammateBond: 14, fanApproval: 5, morale: 7 },
      },
      {
        id: 'keep_business_private',
        labelEn: 'Keep contract figures strictly private & raise training intensity',
        labelTh: 'เก็บเรื่องสัญญาเป็นส่วนตัวและเร่งฟอร์มซ้อมให้สมกับค่าตอบแทน',
        stanceEn: 'Professional Boundary',
        stanceTh: 'พิสูจน์ด้วยคุณภาพ',
        checkStat: 'discipline',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Your relentless work ethic proves why the club invested in you.',
        resultTh: 'ความทุ่มเทระดับสุดยอดในสนามซ้อมพิสูจน์ให้ทุกคนเห็นว่าคุณคู่ควรกับสัญญาทุกบาท',
        effects: { discipline: 6, managerTrust: 6 },
      },
    ],
  },

  // ================= CATEGORY C: MULTI-WEEK BRANCHING STORY CHAINS (+18 EVENTS) =================
  {
    id: 'evt_chain_mentor_promise',
    category: 'locker_room',
    stageTag: 'chain',
    forbiddenFlag: 'flag_mentoring_rookie',
    titleEn: 'Youth Prodigy Asks to Train Beside You',
    titleTh: 'ดาวรุ่งอะคาเดมีขอติดสอยห้อยตามซ้อมด้วย',
    bodyEn:
      'A raw 17 -year-old winger at {clubName} watches your every touch and asks if he can shadow your post-training drills.',
    bodyTh:
      'ปีกเยาวชนวัย 17 ปีของ {clubName} แอบดูคุณซ้อมทุกวันและรวบรวมความกล้าขออยู่ซ้อมทักษะต่อกับคุณ',
    icon: 'user',
    choices: [
      {
        id: 'adopt_apprentice',
        labelEn: 'Take him under your wing for a 4-week finishing & movement pact',
        labelTh: 'รับเป็นศิษย์เอกและวางโปรแกรมซ้อมพิเศษร่วมกันตลอด 4 สัปดาห์',
        stanceEn: 'Master & Apprentice',
        stanceTh: 'ถ่ายทอดเคล็ดวิชา',
        checkStat: 'shortPassing',
        difficulty: 44,
        riskLevel: 'low',
        setsFlag: 'flag_mentoring_rookie',
        triggersFollowUp: { eventId: 'evt_chain_rookie_breakout', delayWeeks: 4 },
        resultEn: 'He beams with excitement. Every extra drill sharpens your touch too.',
        resultTh: 'เจ้าหนูยิ้มแก้มปริ การสอนทักษะคนอื่นช่วยให้เบสิกของคุณคมกริบยิ่งกว่าเดิม',
        effects: { teammateBond: 10, energy: -4, morale: 8, attributeBoost: { shortPassing: 1 } },
      },
      {
        id: 'point_to_academy_coach',
        labelEn: 'Encourage him kindly but focus on your own tight schedule',
        labelTh: 'ให้กำลังใจอย่างสุภาพแต่ขอโฟกัสโปรแกรมส่วนตัวของตัวเองก่อน',
        stanceEn: 'Solo Tunnel Vision',
        stanceTh: 'โฟกัสตัวเองเป็นหลัก',
        checkStat: 'discipline',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'He nods respectfully and stays hungry on the adjacent pitch.',
        resultTh: 'น้องพยักหน้าเข้าใจและตั้งใจซ้อมในสนามข้าง ๆ ด้วยความมุ่งมั่น',
        effects: { discipline: 4, energy: 3 },
      },
    ],
  },
  {
    id: 'evt_chain_rookie_breakout',
    category: 'locker_room',
    stageTag: 'chain',
    requiredFlag: 'flag_mentoring_rookie',
    titleEn: 'Story Chain: Your Apprentice Makes Senior Debut',
    titleTh: 'เนื้อเรื่องต่อเนื่อง: ศิษย์รักประเดิมสนามชุดใหญ่',
    bodyEn:
      'Four weeks after your guidance, the 17 -year-old rookie earns his first senior appearance for {clubName} and dedicates his sprint work to {playerName}.',
    bodyTh:
      '4 สัปดาห์หลังจากที่คุณติวเข้ม ดาวรุ่งวัย 17 ปีได้รับโอกาสลงประเดิมสนามชุดใหญ่ให้ {clubName} และยกเครดิตให้ {playerName}',
    icon: 'star',
    choices: [
      {
        id: 'celebrate_together',
        labelEn: 'Share tactical cues on the touchline & toast his breakout',
        labelTh: 'ตะโกนบอกจังหวะจากข้างสนามและฉลองความสำเร็จแรกให้เขาอย่างอบอุ่น',
        stanceEn: 'Proud Mentor',
        stanceTh: 'ความสำเร็จร่วมกัน',
        checkStat: 'vision',
        difficulty: 42,
        riskLevel: 'low',
        clearFlag: 'flag_mentoring_rookie',
        resultEn: 'The rookie sets up a thrilling attack! Dressing room morale hits sky-high levels.',
        resultTh: 'ดาวรุ่งโชว์ฟอร์มสุดจี๊ดจนทั้งทีมคึกคัก บรรยากาศในห้องแต่งตัวอบอุ่นถึงขีดสุด',
        effects: { teammateBond: 16, managerTrust: 10, fanApproval: 8, morale: 12, fame: 5 },
      },
      {
        id: 'push_higher_bar',
        labelEn: 'Remind him debut day is step one—stay hungry next week',
        labelTh: 'เตือนสติให้รักษามาตรฐานต่อเนื่องเพราะนี่เป็นเพียงก้าวแรกเท่านั้น',
        stanceEn: 'Elite Standard',
        stanceTh: 'รักษามาตรฐานสูง',
        checkStat: 'discipline',
        difficulty: 44,
        riskLevel: 'low',
        clearFlag: 'flag_mentoring_rookie',
        resultEn: 'He salutes seriously; {managerName} calls you a future manager.',
        resultTh: 'น้องพยักหน้ารับอย่างจริงจัง จน {managerName} แซวว่าคุณมีแววเป็นโค้ชในอนาคต',
        effects: { managerTrust: 12, discipline: 8, morale: 7, attributeBoost: { positioning: 1 } },
      },
    ],
  },
  {
    id: 'evt_chain_pitch_opening',
    category: 'charity',
    stageTag: 'chain',
    requiredFlag: 'flag_community_pitch',
    titleEn: 'Story Chain: Renovated Community Pitch Grand Opening',
    titleTh: 'เนื้อเรื่องต่อเนื่อง: พิธีเปิดสนามฟุตบอลชุมชนแห่งใหม่',
    bodyEn:
      'Thanks to {playerName}’s earlier generosity, local volunteers turned that dusty lot into a crisp green artificial turf pitch!',
    bodyTh:
      'จากน้ำใจของ {playerName} เมื่อหลายสัปดาห์ก่อน ชุมชนร่วมแรงกันเนรมิตสนามดินแดงให้กลายเป็นสนามหญ้าเทียมสีเขียวขจีแล้ว!',
    icon: 'trophy',
    choices: [
      {
        id: 'kickoff_exhibition',
        labelEn: 'Cut the ribbon & play 30 minutes of joyful small-sided football',
        labelTh: 'ร่วมตัดริบบิ้นและลงเล่นบอล 5 คนกับเด็ก ๆ อย่างสนุกสนาน 30 นาที',
        stanceEn: 'People’s Icon',
        stanceTh: 'ไอดอลของประชาชน',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        clearFlag: 'flag_community_pitch',
        resultEn: 'National cameras capture kids beaming beside you. Pure legacy magic.',
        resultTh: 'สื่อระดับชาติถ่ายทอดภาพรอยยิ้มของเด็ก ๆ เคียงข้างคุณ กลายเป็นตำนานนอกสนามอันงดงาม',
        effects: { fanApproval: 16, fame: 10, integrity: 10, morale: 14, familyBond: 8 },
      },
      {
        id: 'donate_goals_fund',
        labelEn: 'Add 2,000 for floodlights so kids can play safely after school',
        labelTh: 'สมทบทุนอีก 2,000 ติดไฟสปอตไลต์ให้เด็ก ๆ เตะบอลหลังเลิกเรียนได้ปลอดภัย',
        stanceEn: 'Lasting Legacy',
        stanceTh: 'แสงสว่างแห่งความฝัน',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        clearFlag: 'flag_community_pitch',
        resultEn: 'The community names the pitch "The {playerName} Field".',
        resultTh: 'ชาวบ้านพร้อมใจกันตั้งชื่อสนามว่า "สนาม {playerName}" เพื่อเป็นเกียรติแก่คุณ',
        effects: { money: -2000, fanApproval: 20, fame: 12, integrity: 14, morale: 14 },
      },
    ],
  },
  {
    id: 'evt_chain_pundit_debate',
    category: 'media',
    stageTag: 'chain',
    requiredFlag: 'flag_bold_media_stance',
    titleEn: 'Story Chain: Prime-Time TV Pundit Challenges You',
    titleTh: 'เนื้อเรื่องต่อเนื่อง: กูรูทีวีชื่อดังท้าดีเบตกลางรายการ',
    bodyEn:
      'Weeks after your viral comments, a sharp-tongued TV pundit invites {playerName} to answer live questions on prime-time football TV.',
    bodyTh:
      'หลังประเด็นข่าวของคุณเมื่อเดือนก่อน พิธีกรกูรูฟุตบอลชื่อดังเชิญ {playerName} โฟนอินสดตอบคำถามกลางรายการค่ำ',
    icon: 'mic',
    choices: [
      {
        id: 'sharp_tactical_breakdown',
        labelEn: 'Accept & explain your movement with calm tactical precision',
        labelTh: 'รับสายโฟนอินและอธิบายแท็กติกในสนามด้วยข้อมูลและน้ำเสียงสุขุม',
        stanceEn: 'Articulate Star',
        stanceTh: 'คุมเวทีสื่ออยู่หมัด',
        checkStat: 'vision',
        difficulty: 56,
        riskLevel: 'medium',
        clearFlag: 'flag_bold_media_stance',
        criticalEn: 'The pundit is left speechless by your tactical IQ! Viewers praise your composure nationwide.',
        criticalTh: 'กูรูถึงกับพูดไม่ออกเมื่อเจอคำอธิบายเชิงแท็กติกของคุณ แฟนบอลชื่นชมทั่วประเทศ',
        backfireEn: 'A leading question catches you off-guard, creating awkward morning headlines.',
        backfireTh: 'คำถามดักทางของพิธีกรทำให้คุณตอบสะดุดเล็กน้อยจนกลายเป็นประเด็นข่าวเช้า',
        resultEn: 'You hold your ground gracefully and emerge stronger in the public eye.',
        resultTh: 'คุณรักษาจุดยืนได้อย่างสง่างามและได้คะแนนนิยมเพิ่มขึ้นชัดเจน',
        effects: { fame: 10, fanApproval: 9, managerTrust: 5, morale: 7 },
      },
      {
        id: 'decline_focus_pitch',
        labelEn: 'Decline politely & score points strictly inside the white lines',
        labelTh: 'ปฏิเสธอย่างสุภาพและขอทุ่มเวลาทั้งหมดให้การซ้อมในสนาม',
        stanceEn: 'Pure Footballer',
        stanceTh: 'ขอพูดด้วยฝีเท้า',
        checkStat: 'discipline',
        difficulty: 38,
        riskLevel: 'low',
        clearFlag: 'flag_bold_media_stance',
        resultEn: '{managerName} applauds your focus away from studio noise.',
        resultTh: '{managerName} ยกย่องที่คุณไม่หลงไปกับดราม่านอกสนาม',
        effects: { managerTrust: 9, discipline: 7, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_chain_boardroom_ultimatum',
    category: 'sponsorship',
    stageTag: 'chain',
    requiredFlag: 'flag_ambition_whisper',
    titleEn: 'Story Chain: Club Director Requests Contract Clarity',
    titleTh: 'เนื้อเรื่องต่อเนื่อง: ผู้บริหารเรียกคุยอนาคตสัญญา',
    bodyEn:
      'Following your earlier ambitious remarks, the {clubName} sporting director calls {playerName} upstairs to discuss loyalty vs future offers.',
    bodyTh:
      'จากคำสัมภาษณ์เปิดกว้างของคุณก่อนหน้า ผู้อำนวยการกีฬา {clubName} เรียก {playerName} ขึ้นห้องประชุมเพื่อถามถึงแผนอนาคต',
    icon: 'contract',
    choices: [
      {
        id: 'demand_club_ambition',
        labelEn: 'Ask the board to match your ambition with stronger squad backing',
        labelTh: 'เรียกร้องให้บอร์ดเสริมทัพและยกระดับเป้าหมายสโมสรให้สมความทะเยอทะยาน',
        stanceEn: 'Ambitious Bargain',
        stanceTh: 'ต่อรองวิสัยทัศน์ทีม',
        checkStat: 'composure',
        difficulty: 56,
        riskLevel: 'medium',
        clearFlag: 'flag_ambition_whisper',
        criticalEn: 'The director admires your hunger and grants a 2,500 loyalty goodwill bonus!',
        criticalTh: 'ผู้บริหารทึ่งในความกระหายชัยชนะของคุณและอนุมัติโบนัสพิเศษ 2,500 ทันที!',
        resultEn: 'Boardroom respect rises; you establish yourself as an ambitious cornerstone.',
        resultTh: 'บอร์ดบริหารยอมรับในตัวตนของคุณมากขึ้นในฐานะแกนหลักที่มีเป้าหมายใหญ่',
        effects: { money: 2500, managerTrust: 6, fame: 5, morale: 6 },
      },
      {
        id: 'reassure_board',
        labelEn: 'Promise full professionalism until the end of your current deal',
        labelTh: 'ยืนยันความซื่อสัตย์ว่าจะทุ่มเทสุดตัวตลอดระยะเวลาสัญญาที่เหลือ',
        stanceEn: 'Trusted Pro',
        stanceTh: 'มืออาชีพเต็มร้อย',
        checkStat: 'integrity',
        difficulty: 40,
        riskLevel: 'low',
        clearFlag: 'flag_ambition_whisper',
        resultEn: 'Tension dissolves immediately inside the boardroom.',
        resultTh: 'ความกังวลใจของบอร์ดบริหารคลี่คลายลงอย่างสมบูรณ์',
        effects: { managerTrust: 10, integrity: 8, fanApproval: 6 },
      },
    ],
  },
  {
    id: 'evt_chain_knee_whisper',
    category: 'form',
    stageTag: 'chain',
    forbiddenFlag: 'flag_load_managed',
    titleEn: 'Early Warning: Tight Hamstring Tendon',
    titleTh: 'สัญญาณเตือน: เส้นเอ็นแฮมสตริงเริ่มตึงสะสม',
    bodyEn:
      'Club medical scans reveal mild micro-fatigue around {playerName}’s hamstring after heavy minutes.',
    bodyTh:
      'ผลสแกนทางการแพทย์พบความล้าสะสมระดับเริ่มต้นที่กล้ามเนื้อแฮมสตริงของ {playerName}',
    icon: 'bandage',
    choices: [
      {
        id: 'smart_load_manage',
        labelEn: 'Follow a 4-week controlled recovery & isometric strength plan',
        labelTh: 'เข้าโปรแกรมคุมโหลดการซ้อมและเสริมความแข็งแรงกล้ามเนื้อตลอด 4 สัปดาห์',
        stanceEn: 'Smart Prevention',
        stanceTh: 'ป้องกันก่อนเจ็บหนัก',
        checkStat: 'discipline',
        difficulty: 42,
        riskLevel: 'low',
        setsFlag: 'flag_load_managed',
        triggersFollowUp: { eventId: 'evt_chain_physio_verdict', delayWeeks: 4 },
        resultEn: 'Smart restraint today prevents months sidelined tomorrow.',
        resultTh: 'การถนอมร่างกายอย่างมีวินัยวันนี้ช่วยป้องกันอาการเจ็บเรื้อรังในอนาคต',
        effects: { energy: 10, discipline: 6, managerTrust: 4 },
      },
      {
        id: 'push_no_brake',
        labelEn: 'Wave it off & insist on full-intensity sprints anyway',
        labelTh: 'บอกปัดว่าไม่เป็นไรและขอลงสปรินต์เต็มสูบตามปกติ',
        stanceEn: 'Daredevil Grit',
        stanceTh: 'ลุยไม่กลัวเจ็บ',
        checkStat: 'stamina',
        difficulty: 64,
        riskLevel: 'high',
        backfireEn: 'A sharp twinge forces early ice packs, costing energy and recovery.',
        backfireTh: 'เกิดอาการจี๊ดที่ต้นขาจนต้องรีบประคบน้ำแข็ง เสียพลังงานฟื้นฟูไปมาก',
        resultEn: 'Your iron hamstrings shrug off the tightness completely.',
        resultTh: 'กล้ามเนื้ออันแข็งแกร่งของคุณรับแรงตึงได้สบายจนแพทย์ยังแปลกใจ',
        effects: { energy: -9, managerTrust: 5, injuryRisk: 0.12 },
      },
    ],
  },
  {
    id: 'evt_chain_physio_verdict',
    category: 'form',
    stageTag: 'chain',
    requiredFlag: 'flag_load_managed',
    titleEn: 'Story Chain: Biomechanics Checkup Complete',
    titleTh: 'เนื้อเรื่องต่อเนื่อง: ผลตรวจความแข็งแรงหลังคุมโหลด',
    bodyEn:
      'Four weeks into your preventative routine, {clubName} sports scientists run a full sprint-balance re-evaluation.',
    bodyTh:
      'หลังเข้าโปรแกรมป้องกันอาการบาดเจ็บครบ 4 สัปดาห์ ทีมวิทยาศาสตร์การกีฬา {clubName} นัดตรวจวัดผลลัพธ์',
    icon: 'medical',
    choices: [
      {
        id: 'unlock_peak_sprint',
        labelEn: 'Run explosive sprint calibration drills cleanly',
        labelTh: 'ลงทดสอบสปรินต์ระเบิดพลังอย่างเต็มรูปแบบตามตารางแพทย์',
        stanceEn: 'Reborn Engine',
        stanceTh: 'กล้ามเนื้อแกร่งกว่าเดิม',
        checkStat: 'acceleration',
        difficulty: 44,
        riskLevel: 'low',
        clearFlag: 'flag_load_managed',
        resultEn: 'Micro-fatigue is 100% gone and your stride length actually increased!',
        resultTh: 'ความล้าสะสมหายเป็นปลิดทิ้ง แถมความยาวก้าววิ่งของคุณพุ่งขึ้นกว่าเดิมอีกด้วย',
        effects: { energy: 10, morale: 10, attributeBoost: { acceleration: 1, stamina: 1 } },
      },
    ],
  },
  {
    id: 'evt_chain_crisis_huddle',
    category: 'locker_room',
    stageTag: 'chain',
    requiredFlag: 'flag_dressing_room_voice',
    titleEn: 'Story Chain: The Squad Turns to Your Voice',
    titleTh: 'เนื้อเรื่องต่อเนื่อง: ทุกคนรอฟังคำพูดปลุกใจของคุณ',
    bodyEn:
      'Weeks after your bold locker speech, key {clubName} veterans invite {playerName} to co-lead a players-only tactical huddle.',
    bodyTh:
      'หลายสัปดาห์หลังคำปลุกใจวันนั้น รุ่นพี่แกนนำของ {clubName} ชวน {playerName} มานำประชุมกลุ่มนักเตะก่อนโค้งสำคัญ',
    icon: 'crown',
    choices: [
      {
        id: 'forge_title_pact',
        labelEn: 'Unite attack and defense behind a single relentless pressing pact',
        labelTh: 'รวมใจแนวรุกและแนวรับให้เป็นหนึ่งเดียวเพื่อสู้ทุกวินาทีจนจบฤดูกาล',
        stanceEn: 'True General',
        stanceTh: 'แม่ทัพในสนาม',
        checkStat: 'composure',
        difficulty: 48,
        riskLevel: 'low',
        clearFlag: 'flag_dressing_room_voice',
        resultEn: 'The dressing room transforms into an unbreakable brotherhood.',
        resultTh: 'ห้องแต่งตัวหลอมรวมเป็นน้ำหนึ่งใจเดียวกันอย่างแท้จริง',
        effects: { teammateBond: 15, morale: 12, managerTrust: 8, attributeBoost: { composure: 1, workRate: 1 } },
      },
    ],
  },

  // ================= ADDITIONAL CURATED DEPTH (+24 MORE SCENARIOS TO PASS 60+ EASILY) =================
  {
    id: 'evt_grassroots_scout_trial',
    category: 'sponsorship',
    stageTag: 'grassroots',
    maxTier: 2,
    titleEn: 'Regional Talent Showcase Under Muddy Skies',
    titleTh: 'แมตช์รวมดาวคัดเลือกนักเตะระดับภูมิภาค',
    bodyEn:
      'Sixteen local prospects battle on heavy grass while regional club directors take notes along the railing.',
    bodyTh:
      'ดาวรุ่ง 16 ชีวิตลงฟาดแข้งบนสนามหญ้าแฉะต่อหน้าผู้อำนวยการสโมสรระดับภูมิภาคที่ยืนจดบันทึกอยู่ริมรั้ว',
    icon: 'radar',
    choices: [
      {
        id: 'nonstop_press',
        labelEn: 'Play simple two-touch passes & sprint back on every transition',
        labelTh: 'เล่นบอลสองจังหวะง่าย ๆ และวิ่งลงมาช่วยซ้อนเกมรับทุกจังหวะ',
        stanceEn: 'Coach’s Dream',
        stanceTh: 'เล่นเป็นระบบ',
        checkStat: 'workRate',
        difficulty: 46,
        riskLevel: 'low',
        resultEn: 'Directors scribble two stars beside your name for tactical maturity.',
        resultTh: 'แมวมองขีดเส้นใต้ชื่อคุณทันทีเพราะประทับใจในวินัยและความเข้าใจเกม',
        effects: { fame: 5, managerTrust: 7, attributeBoost: { workRate: 1, shortPassing: 1 } },
      },
      {
        id: 'go_for_spectacle',
        labelEn: 'Take on defenders 1v1 whenever the flank opens',
        labelTh: 'กล้าเลี้ยงกินตัว 1 ต่อ 1 ทุกครั้งที่มีพื้นที่ริมเส้น',
        stanceEn: 'Fearless Flair',
        stanceTh: 'กล้าลุยไม่เกรงใจใคร',
        checkStat: 'dribbling',
        difficulty: 54,
        riskLevel: 'medium',
        resultEn: 'Your acceleration turns heads along the touchline.',
        resultTh: 'สปีดต้นและการพาบอลของคุณสร้างเสียงฮือฮาไปทั่วขอบสนาม',
        effects: { fame: 7, morale: 6, attributeBoost: { dribbling: 1 } },
      },
    ],
  },
  {
    id: 'evt_coach_midnight_video',
    category: 'tactics',
    titleEn: 'Unexpected Video Room Invite',
    titleTh: 'คำเชิญวิเคราะห์แท็กติกรอบดึกกับโค้ช',
    bodyEn:
      'Manager {managerName} stays late in the video booth analyzing upcoming opponent weaknesses and waves {playerName} in.',
    bodyTh:
      'โค้ช {managerName} นั่งแกะเทปคู่แข่งจนดึกและกวักมือเรียก {playerName} เข้าไปดูจุดอ่อนร่วมกัน',
    icon: 'eye',
    choices: [
      {
        id: 'spot_fullback_gap',
        labelEn: 'Point out the opponent fullback’s late recovery tendency',
        labelTh: 'ชี้ให้เห็นจังหวะที่แบ็กคู่แข่งชอบเติมสูงแล้วถอยกลับไม่ทัน',
        stanceEn: 'Tactical Insight',
        stanceTh: 'สายตาเฉียบคม',
        checkStat: 'vision',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: '{managerName} taps the screen enthusiastically and tailors weekend runs to you!',
        resultTh: '{managerName} ตบโต๊ะถูกใจและวางแผนเจาะพื้นที่นั้นให้คุณโดยเฉพาะในเกมสุดสัปดาห์',
        effects: { managerTrust: 12, morale: 8, attributeBoost: { vision: 1, positioning: 1 } },
      },
      {
        id: 'listen_and_note',
        labelEn: 'Listen closely & jot defensive pressing triggers in your notebook',
        labelTh: 'ตั้งใจฟังและจดจังหวะเพรสซิ่งทุกช็อตลงสมุดโน้ตส่วนตัว',
        stanceEn: 'Diligent Pupil',
        stanceTh: 'ใฝ่เรียนรู้',
        checkStat: 'discipline',
        difficulty: 38,
        riskLevel: 'low',
        resultEn: 'Quiet preparation strengthens trust between player and boss.',
        resultTh: 'ความตั้งใจจดจำรายละเอียดทำให้โค้ชไว้วางใจคุณมากขึ้นเป็นเท่าตัว',
        effects: { managerTrust: 8, discipline: 6 },
      },
    ],
  },
  {
    id: 'evt_charity_autograph_queue',
    category: 'charity',
    titleEn: 'Rainy Autograph Line After Defeat',
    titleTh: 'แถวขอลายเซ็นกลางสายฝนหลังเกมพ่ายแพ้',
    bodyEn:
      'Despite a frustrating loss, 30 young fans wait in cold drizzle outside the {clubName} bus.',
    bodyTh:
      'แม้ทีมเพิ่งพ่ายแพ้อย่างน่าผิดหวัง แต่แฟนบอลตัวน้อยกว่า 30 คนยังยืนรอขอลายเซ็นกลางฝนพรำข้างรถบัส {clubName}',
    icon: 'rain',
    choices: [
      {
        id: 'stay_for_everyone',
        labelEn: 'Sign every single jersey and apologize sincerely for the result',
        labelTh: 'ยืนเซ็นให้ครบทุกคนพร้อมกล่าวขอโทษและขอบคุณที่อยู่เคียงข้าง',
        stanceEn: 'Class In Defeat',
        stanceTh: 'สง่างามแม้ยามแพ้',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Fans applaud your heart even in defeat. True cult status begins here.',
        resultTh: 'แฟนบอลปรบมือให้หัวใจนักสู้ของคุณทั้งที่เพิ่งแพ้ ความผูกพันแน่นแฟ้นขึ้นมหาศาล',
        effects: { fanApproval: 14, integrity: 9, morale: 6, energy: -3 },
      },
      {
        id: 'quick_high_fives',
        labelEn: 'Share warm high-fives & promise to fight back next week',
        labelTh: 'แท็กมือให้กำลังใจและสัญญาว่าจะกลับมาแก้มือในนัดหน้าให้ได้',
        stanceEn: 'Gritty Promise',
        stanceTh: 'คำมั่นนักสู้',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Short, heartfelt, and respectful before catching the bus.',
        resultTh: 'สั้น กระชับ แต่จริงใจ ก่อนขึ้นรถกลับไปเตรียมตัวสู้ต่อ',
        effects: { fanApproval: 7, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_agent_media_spin',
    category: 'media',
    titleEn: 'Agent Suggests Highlight Reel PR Push',
    titleTh: 'เอเยนต์เสนอแผนโปรโมตคลิปไฮไลต์',
    bodyEn:
      'Your agent wants to hire a sharp video editor (1,200) to syndicate your best clips to foreign scouts.',
    bodyTh:
      'เอเยนต์ส่วนตัวเสนอให้จ้างตัดต่อคลิปไฮไลต์ฟอร์มเด่น (1,200) ส่งให้แมวมองต่างแดนดู',
    icon: 'chart',
    choices: [
      {
        id: 'fund_clean_reel',
        labelEn: 'Approve an honest tactical + off-ball highlight reel (1,200)',
        labelTh: 'อนุมัติงบ 1,200 ทำคลิปวิเคราะห์การเล่นทั้งจังหวะมีบอลและไม่มีบอล',
        stanceEn: 'Smart Exposure',
        stanceTh: 'นำเสนอคุณภาพจริง',
        checkStat: 'fame',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Scouts appreciate seeing full defensive & off-ball clips, raising market buzz.',
        resultTh: 'แมวมองชอบมากที่ได้เห็นคลิปเต็มรูปแบบ ส่งผลให้ชื่อเสียงในตลาดซื้อขายขยับขึ้น',
        effects: { money: -1200, fame: 10, morale: 4 },
      },
      {
        id: 'skip_let_stats_talk',
        labelEn: 'Save your cash & let match ratings do the talking',
        labelTh: 'ประหยัดเงินไว้และปล่อยให้เรตติ้งในสนามเป็นเครื่องพิสูจน์',
        stanceEn: 'Old School',
        stanceTh: 'ผลงานคือคำตอบ',
        checkStat: 'discipline',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Zero hype, 100% substance.',
        resultTh: 'ไม่ต้องพึ่งกระแส มีแต่ฝีเท้าล้วน ๆ',
        effects: { discipline: 5, integrity: 4 },
      },
    ],
  },
  {
    id: 'evt_locker_birthday_cake',
    category: 'locker_room',
    titleEn: 'Teammate Milestone & Team Spirit',
    titleTh: 'ฉลองครบรอบ 200 นัดของเพื่อนร่วมทีม',
    bodyEn:
      'Your dressing-room friend reaches 200 club appearances this week, though the club forgot a formal tribute.',
    bodyTh:
      'เพื่อนซี้ในทีมลงเล่นให้สโมสรครบ 200 นัดในสัปดาห์นี้ แต่ฝ่ายจัดการแข่งขันดันลืมจัดพิธีเล็ก ๆ ให้',
    icon: 'trophy',
    choices: [
      {
        id: 'organize_tribute',
        labelEn: 'Pool players together to surprise him with a framed shirt (600)',
        labelTh: 'ชวนเพื่อนร่วมทีมลงขันใส่กรอบเสื้อแข่งที่ระลึกเซอร์ไพรส์ให้เขา (600)',
        stanceEn: 'Brotherhood',
        stanceTh: 'มิตรภาพห้องแต่งตัว',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'He wipes away tears before training; the whole squad feels like family.',
        resultTh: 'เจ้าตัวถึงกับน้ำตาซึมก่อนซ้อม บรรยากาศในทีมอบอุ่นเหมือนครอบครัวเดียวกัน',
        effects: { money: -600, teammateBond: 14, morale: 10, integrity: 5 },
      },
      {
        id: 'public_salute',
        labelEn: 'Post a glowing tribute & lead dressing-room applause',
        labelTh: 'นำเพื่อนร่วมทีมปรบมือยกย่องและโพสต์แสดงความยินดีอย่างอบอุ่น',
        stanceEn: 'Warm Respect',
        stanceTh: 'ยกย่องรุ่นพี่',
        checkStat: 'composure',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'A heartfelt salute that lifts everyone’s spirits.',
        resultTh: 'เสียงปรบมือกึกก้องช่วยเติมพลังบวกให้ทุกคนก่อนลงสนาม',
        effects: { teammateBond: 8, morale: 6 },
      },
    ],
  },
  {
    id: 'evt_cup_final_nerves',
    category: 'tactics',
    stageTag: 'prime',
    titleEn: 'Sleepless Eve Before Knockout Clash',
    titleTh: 'คืนก่อนเกมน็อกเอาต์ที่นอนไม่หลับ',
    bodyEn:
      'Stakes are razor-high ahead of a huge cup tie for {clubName}. Your mind replays every scenario at midnight.',
    bodyTh:
      'ความกดดันก่อนศึกบอลถ้วยรอบน็อกเอาต์ของ {clubName} ทำให้สมองคุณยังคิดถึงเกมตลอดเวลาแม้ล่วงเข้าเที่ยงคืน',
    icon: 'night',
    choices: [
      {
        id: 'journal_and_sleep',
        labelEn: 'Write 3 simple match cues in a journal & switch off lights',
        labelTh: 'เขียนคีย์เวิร์ดแท็กติก 3 ข้อลงสมุดแล้วปิดไฟพักผ่อน',
        stanceEn: 'Composed Mind',
        stanceTh: 'ปล่อยวางอย่างมีระบบ',
        checkStat: 'composure',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Your mind clears cleanly and you wake up refreshed.',
        resultTh: 'สมองปลอดโปร่งขึ้นทันทีและตื่นเช้ามาด้วยความสดชื่น',
        effects: { energy: 8, morale: 7, discipline: 5 },
      },
      {
        id: 'scout_penalty_angles',
        labelEn: 'Review opponent keeper tendencies for 15 minutes quietly',
        labelTh: 'เปิดดูคลิปสไตล์การพุ่งของโกล์คู่แข่งเบา ๆ 15 นาทีเพื่อความมั่นใจ',
        stanceEn: 'Prepared Finisher',
        stanceTh: 'ทำการบ้านมาดี',
        checkStat: 'finishing',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'You spot a clear corner preference if things reach spot-kicks.',
        resultTh: 'คุณเห็นมุมถนัดของประตูคู่แข่งชัดเจน เผื่อเกมยืดเยื้อถึงจุดโทษ',
        effects: { morale: 6, attributeBoost: { composure: 1 } },
      },
    ],
  },
  {
    id: 'evt_boot_customization',
    category: 'sponsorship',
    titleEn: 'Custom Boot Embroidery Choice',
    titleTh: 'ออกแบบลายปักรองเท้าสตั๊ดคู่ใจ',
    bodyEn:
      'Your boot supplier asks what custom crest or motto to stitch onto {playerName}’s match boots for the second half of the season.',
    bodyTh:
      'ผู้ผลิตสตั๊ดถาม {playerName} ว่าอยากปักคำขวัญหรือสัญลักษณ์อะไรลงบนสตั๊ดคู่ใหม่สำหรับช่วงโค้งสำคัญ',
    icon: 'boot',
    choices: [
      {
        id: 'stitch_hometown',
        labelEn: 'Stitch your hometown coordinates & family initials',
        labelTh: 'ปักพิกัดบ้านเกิดและชื่อย่อครอบครัวไว้เตือนใจทุกก้าวที่วิ่ง',
        stanceEn: 'Roots Remembered',
        stanceTh: 'ไม่ลืมรากเหง้า',
        checkStat: 'familyBond',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Every time you lace up, you remember who carried you here.',
        resultTh: 'ทุกครั้งที่ผูกเชือกรองเท้า คุณจะนึกถึงคนที่คอยสนับสนุนมาตลอดเสมอ',
        effects: { familyBond: 8, morale: 9, integrity: 4 },
      },
      {
        id: 'stitch_one_in_8b',
        labelEn: 'Stitch "1 in 8,000,000,000" in bold gold pixel thread',
        labelTh: 'ปักข้อความ "1 in 8,000,000,000" ด้วยด้ายสีทองสุดเท่',
        stanceEn: 'Iconic Identity',
        stanceTh: 'เอกลักษณ์ระดับโลก',
        checkStat: 'fame',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Close-up broadcast shots love the boots and fans beg for replicas.',
        resultTh: 'กล้องถ่ายทอดสดซูมจับภาพสตั๊ดคู่ใจของคุณจนแฟนบอลอยากซื้อตามทั่วเมือง',
        effects: { fame: 8, fanApproval: 6, morale: 7 },
      },
    ],
  },
  {
    id: 'evt_tactical_position_shift',
    category: 'tactics',
    titleEn: 'Emergency Injury Forces Tactical Switch',
    titleTh: 'วิกฤตตัวเจ็บทำให้โค้ชขอปรับบทบาทคุณชั่วคราว',
    bodyEn:
      'A teammate pulls up injured before kickoff. {managerName} asks if {playerName} can adapt into an unfamiliar pocket role.',
    bodyTh:
      'เพื่อนร่วมทีมเจ็บกะทันหันก่อนเกม โค้ช {managerName} ถาม {playerName} ว่าพร้อมขยับไปช่วยเล่นบทบาทใหม่ชั่วคราวหรือไม่',
    icon: 'tactics',
    choices: [
      {
        id: 'embrace_versatility',
        labelEn: 'Nod immediately: "Wherever the badge needs me, boss"',
        labelTh: 'รับปากทันทีว่าพร้อมลงเล่นทุกตำแหน่งที่ทีมต้องการ',
        stanceEn: 'Ultimate Team Player',
        stanceTh: 'เสียสละเพื่อทีม',
        checkStat: 'positioning',
        difficulty: 50,
        riskLevel: 'medium',
        resultEn: 'Your tactical flexibility unlocks brand-new angles in your game.',
        resultTh: 'ความยืดหยุ่นทางแท็กติกช่วยเปิดมุมมองการเล่นแบบใหม่ให้คุณเก่งครบเครื่องขึ้น',
        effects: { managerTrust: 12, teammateBond: 9, attributeBoost: { positioning: 1, shortPassing: 1 } },
      },
      {
        id: 'request_clear_brief',
        labelEn: 'Ask for 10 minutes of focused positional triggers first',
        labelTh: 'ขอเวลาติวเข้มจังหวะยืนตำแหน่งกับโค้ช 10 นาทีก่อนลงสนาม',
        stanceEn: 'Prepared Adaptor',
        stanceTh: 'รอบคอบพร้อมรบ',
        checkStat: 'vision',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'You nail the positional rules cleanly without confusion.',
        resultTh: 'คุณเข้าใจขอบเขตการยืนตำแหน่งอย่างชัดเจนและแทบไม่หลุดตำแหน่งเลย',
        effects: { managerTrust: 8, discipline: 5, attributeBoost: { positioning: 1 } },
      },
    ],
  },
  {
    id: 'evt_local_derby_banner',
    category: 'media',
    titleEn: 'Massive Tifo Unveiled Before Kickoff',
    titleTh: 'แฟนบอลกางแบนเนอร์ Tifo ยักษ์ก่อนเกมเดือด',
    bodyEn:
      'Home supporters at {clubName} unveil a pixel-art tifo featuring the club crest and a roaring crowd.',
    bodyTh:
      'แฟนบอลเจ้าถิ่น {clubName} กางแบนเนอร์ Tifo สุดอลังการเต็มอัฒจันทร์พร้อมเสียงกลองรัวสนั่น',
    icon: 'flag',
    choices: [
      {
        id: 'salute_crowd',
        labelEn: 'Applaud the stands with teammates & channel the roar',
        labelTh: 'ปรบมือตอบรับพลังเชียร์กับเพื่อนร่วมทีมแล้วเปลี่ยนเป็นพลังลุยเต็มที่',
        stanceEn: 'Fortress Mentality',
        stanceTh: 'ป้อมปราการเหย้า',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'The stadium shakes! Every sprint feels weightless.',
        resultTh: 'ทั้งสนามสั่นสะเทือนด้วยเสียงเชียร์ จนทุกก้าววิ่งของคุณเบาหวิวเปี่ยมพลัง',
        effects: { morale: 12, fanApproval: 8, energy: 4 },
      },
      {
        id: 'ice_focus_kickoff',
        labelEn: 'Lock eyes on the center spot to stay emotionally razor sharp',
        labelTh: 'คุมอารมณ์ไม่ให้ตื่นเต้นเกินไปและจ้องโฟกัสที่เกมเปิดฉาก',
        stanceEn: 'Clinical Calm',
        stanceTh: 'เย็นเยียบดุจน้ำแข็ง',
        checkStat: 'composure',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'While others rush early tackles, your first five passes are perfection.',
        resultTh: 'ในขณะที่คนอื่นตื่นสนาม คุณกลับจ่ายบอล 5 จังหวะแรกได้สมบูรณ์แบบที่สุด',
        effects: { discipline: 6, morale: 6, attributeBoost: { composure: 1 } },
      },
    ],
  },
  {
    id: 'evt_agent_poach_warning',
    category: 'sponsorship',
    titleEn: 'Foreign Intermediary Calls Your Agent',
    titleTh: 'นายหน้าต่างแดนติดต่อทาบทามผ่านเอเยนต์',
    bodyEn:
      'Your agent reports quiet phone calls from foreign clubs monitoring {playerName}’s contract release terms.',
    bodyTh:
      'เอเยนต์รายงานว่ามีสโมสรต่างแดนหลายทีมโทรมาสอบถามเงื่อนไขค่าฉีกสัญญาของ {playerName} อย่างต่อเนื่อง',
    icon: 'contract',
    choices: [
      {
        id: 'focus_raise_stock',
        labelEn: 'Tell your agent to wait—let your match ratings drive value up',
        labelTh: 'บอกเอเยนต์ให้ชะลอไว้ก่อน เพราะฟอร์มในสนามจะช่วยดันมูลค่าให้สูงขึ้นอีก',
        stanceEn: 'Patient Leverage',
        stanceTh: 'รอจังหวะทอง',
        checkStat: 'composure',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Confidence grows quietly; scouts note your ambition and calm.',
        resultTh: 'ความมั่นใจเพิ่มขึ้นอย่างนิ่งสงบและแมวมองยิ่งอยากได้ตัวคุณมากขึ้น',
        effects: { morale: 6, fame: 6, discipline: 4 },
      },
      {
        id: 'ask_scouting_dossiers',
        labelEn: 'Ask for tactical dossiers on the interested clubs',
        labelTh: 'ขอให้เอเยนต์ส่งข้อมูลระบบแท็กติกของสโมสรที่สนใจมาศึกษาล่วงหน้า',
        stanceEn: 'Smart Career Planning',
        stanceTh: 'วางแผนล่วงหน้า',
        checkStat: 'vision',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'You understand which tactical setups fit your peak attributes best.',
        resultTh: 'คุณมองภาพออกทันทีว่าสโมสรใดเล่นระบบที่ส่งเสริมจุดแข็งของคุณที่สุด',
        effects: { morale: 5, attributeBoost: { vision: 1 } },
      },
    ],
  },
  {
    id: 'evt_youth_diet_mentor',
    category: 'family',
    titleEn: 'Teaching Healthy Habits Back Home',
    titleTh: 'ส่งต่อความรู้โภชนาการให้น้อง ๆ ที่บ้านเกิด',
    bodyEn:
      'Kids at your old street pitch in {nationName} ask how a pro eats and warms up before matches.',
    bodyTh:
      'รุ่นน้องในซอยบ้านเกิดที่ {nationName} ส่งข้อความมาถามเคล็ดลับการกินและการวอร์มอัพแบบนักบอลอาชีพ',
    icon: 'heart',
    choices: [
      {
        id: 'send_illustrated_guide',
        labelEn: 'Send a simple illustrated warm-up & hydration guide',
        labelTh: 'ส่งคู่มือวอร์มอัพและวิธีดูแลร่างกายแบบเข้าใจง่ายกลับไปให้ทุกคน',
        stanceEn: 'Grassroots Teacher',
        stanceTh: 'ครูของน้อง ๆ',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Your hometown street pitch looks sharper than ever.',
        resultTh: 'เด็ก ๆ ในชุมชนต่างทำตามและซ้อมกันอย่างคึกคักกว่าที่เคย',
        effects: { familyBond: 8, fanApproval: 7, integrity: 7, morale: 7 },
      },
      {
        id: 'send_balls_500',
        labelEn: 'Ship 500 worth of fresh match balls & cones home',
        labelTh: 'ส่งลูกฟุตบอลและกรวยซ้อมมูลค่า 500 กลับไปให้สนามเก่า',
        stanceEn: 'Hometown Gift',
        stanceTh: 'ของขวัญบ้านเกิด',
        checkStat: 'familyBond',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Neighborhood elders beam with pride watching the kids train.',
        resultTh: 'ผู้ใหญ่ในชุมชนยิ้มภาคภูมิใจที่เห็นเด็ก ๆ มีอุปกรณ์ดี ๆ ไว้ไล่ตามความฝัน',
        effects: { money: -500, familyBond: 11, fanApproval: 9, morale: 9 },
      },
    ],
  },
  {
    id: 'evt_penalty_practice_pressure',
    category: 'tactics',
    titleEn: 'Simulate 90th-Minute Penalty Pressure',
    titleTh: 'จำลองซ้อมยิงจุดโทษนาทีที่ 90 ภายใต้แรงกดดัน',
    bodyEn:
      'Coaching staff blare crowd noise over training speakers as every player takes one pressure penalty.',
    bodyTh:
      'สตาฟฟ์เปิดเสียงเชียร์ดังสนั่นลำโพงสนามซ้อมเพื่อจำลองสถานการณ์ยิงจุดโทษตัดสินเกมนาทีที่ 90',
    icon: 'target',
    choices: [
      {
        id: 'top_corner_commitment',
        labelEn: 'Pick one high corner early & strike with unwavering conviction',
        labelTh: 'เลือกมุมบนฝั่งที่มั่นใจตั้งแต่แรกและซัดเต็มข้อแบบไม่ลังเล',
        stanceEn: 'Ice Veins',
        stanceTh: 'ใจนิ่งดุจเหล็ก',
        checkStat: 'composure',
        difficulty: 55,
        riskLevel: 'medium',
        criticalEn: 'Side-netting rocket! Even the stadium stewards applaud.',
        criticalTh: 'บอลพุ่งเสียบตาข่ายข้างอย่างสมบูรณ์แบบ จนเจ้าหน้าที่สนามยังต้องปรบมือให้',
        resultEn: 'Clean execution under deafening noise boosts trust in your nerve.',
        resultTh: 'ความเด็ดขาดท่ามกลางเสียงอึกทึกทำให้โค้ชมั่นใจในความนิ่งของคุณ',
        effects: { managerTrust: 7, morale: 7, attributeBoost: { composure: 1, shotPower: 1 } },
      },
      {
        id: 'stutter_read_keeper',
        labelEn: 'Delay the final step to read the goalkeeper’s shoulder drop',
        labelTh: 'ชะลอจังหวะก้าวสุดท้ายเพื่ออ่านการทิ้งตัวของโกล์ก่อนวางเท้า',
        stanceEn: 'Calculated Finesse',
        stanceTh: 'อ่านขาดเหนือชั้น',
        checkStat: 'finishing',
        difficulty: 54,
        riskLevel: 'medium',
        resultEn: 'Keeper dives left; you roll it calmly down the right.',
        resultTh: 'โกล์พุ่งหลงไปอีกทาง ส่วนคุณแปเน้น ๆ เข้ามุมโล่งอย่างเยือกเย็น',
        effects: { morale: 7, attributeBoost: { finishing: 1, ballControl: 1 } },
      },
    ],
  },
  {
    id: 'evt_documentary_crew',
    category: 'media',
    stageTag: 'prime',
    titleEn: 'Sports Documentary Crew Requests Access',
    titleTh: 'ทีมสารคดีกีฬาขอติดตามถ่ายทำชีวิตนักเตะ',
    bodyEn:
      'An acclaimed sports filmmaker wants to shadow {playerName} for a week showcasing the 1 in 8 billion grind.',
    bodyTh:
      'ผู้กำกับสารคดีชื่อดังขอติดตามถ่ายทำชีวิตการซ้อมและเบื้องหลังของ {playerName} ตลอดสัปดาห์',
    icon: 'mic',
    choices: [
      {
        id: 'show_real_sweat',
        labelEn: 'Grant honest access—ice baths, misses, family calls & drills',
        labelTh: 'เปิดเผยเบื้องหลังจริงทั้งความเหน็ดเหนื่อย การซ้อมหนัก และสายจากครอบครัว',
        stanceEn: 'Authentic Story',
        stanceTh: 'เรื่องจริงไม่อิงสคริปต์',
        checkStat: 'integrity',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Viewers worldwide connect deeply with your authentic grit.',
        resultTh: 'ผู้ชมทั่วโลกซาบซึ้งกับเรื่องราวชีวิตจริงที่เต็มไปด้วยหยาดเหงื่อของคุณ',
        effects: { fame: 12, fanApproval: 12, integrity: 7, morale: 6, energy: -3 },
      },
      {
        id: 'keep_training_private',
        labelEn: 'Decline politely to protect team tactics & inner peace',
        labelTh: 'ปฏิเสธอย่างสุภาพเพื่อรักษาความลับแท็กติกและความสงบของทีม',
        stanceEn: 'Inner Sanctum',
        stanceTh: 'รักษาพื้นที่ส่วนตัว',
        checkStat: 'discipline',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Teammates appreciate that the dressing room stays sacred.',
        resultTh: 'เพื่อนร่วมทีมชื่นชมที่คุณรักษาความเป็นส่วนตัวของห้องแต่งตัวไว้',
        effects: { teammateBond: 9, managerTrust: 8, discipline: 5 },
      },
    ],
  },
  {
    id: 'evt_muddy_clearance_save',
    category: 'locker_room',
    titleEn: 'Unheralded Defensive Sacrifice',
    titleTh: 'จังหวะวิ่งไล่สกัดท้ายเกมในการซ้อม',
    bodyEn:
      'During a full-pitch scrimmage, a teammate misplays a backpass leaving an open counterattack.',
    bodyTh:
      'ระหว่างลงทีมซ้อมเต็มสนาม เพื่อนร่วมทีมจ่ายคืนหลังพลาดจนคู่แข่งหลุดเดี่ยว',
    icon: 'sprint',
    choices: [
      {
        id: 'track_60_yards',
        labelEn: 'Sprint 60 yards back to cover the pass lane & bail him out',
        labelTh: 'สปรินต์เต็มฝีเท้า 60 หลาลงมาปิดช่องจ่ายและสไลด์ช่วยเพื่อนไว้ได้',
        stanceEn: 'Selfless Engine',
        stanceTh: 'ช่วยเพื่อนจนสุดทาง',
        checkStat: 'sprintSpeed',
        difficulty: 50,
        riskLevel: 'medium',
        resultEn: 'The teammate pumps his fist toward you; {managerName} applauds loudly.',
        resultTh: 'เพื่อนร่วมทีมชูกำปั้นขอบคุณทันที ส่วน {managerName} ปรบมือดังลั่นสนามซ้อม',
        effects: { teammateBond: 12, managerTrust: 9, energy: -6, attributeBoost: { sprintSpeed: 1, workRate: 1 } },
      },
      {
        id: 'organize_line',
        labelEn: 'Direct the defensive line vocally to delay the break',
        labelTh: 'ตะโกนสั่งไลน์แนวรับให้ถอยคุมโซนชะลอเกมโต้กลับ',
        stanceEn: 'Vocal Organizer',
        stanceTh: 'สั่งการแนวรับ',
        checkStat: 'positioning',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Your calm calls stall the break until numbers recover.',
        resultTh: 'เสียงสั่งการที่ชัดเจนช่วยให้เพื่อนถอยกลับมาซ้อนกันทันเวลาพอดี',
        effects: { managerTrust: 6, teammateBond: 6, attributeBoost: { positioning: 1 } },
      },
    ],
  },
  {
    id: 'evt_veteran_boots_charity_auction',
    category: 'charity',
    stageTag: 'veteran',
    minAge: 26,
    titleEn: 'Charity Auction for Children’s Clinic',
    titleTh: 'งานประมูลการกุศลเพื่อคลินิกเด็ก',
    bodyEn:
      'A children’s sports clinic asks {playerName} to donate a match-worn shirt or signed pair of boots for fundraising.',
    bodyTh:
      'คลินิกกายภาพบำบัดเด็กขอรับบริจาคเสื้อแข่งหรือสตั๊ดพร้อมลายเซ็นของ {playerName} เพื่อนำไปประมูลช่วยผู้ป่วย',
    icon: 'heart',
    choices: [
      {
        id: 'donate_signed_boots_and_match_fund',
        labelEn: 'Donate your signed boots & match 1,500 of the winning bid',
        labelTh: 'บริจาคสตั๊ดพร้อมลายเซ็นและสมทบทุนเพิ่มอีก 1,500',
        stanceEn: 'Golden Heart',
        stanceTh: 'หัวใจทองคำ',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Bidding explodes and local news celebrates your generosity.',
        resultTh: 'ยอดประมูลพุ่งสูงเป็นประวัติการณ์และสื่อท้องถิ่นพากันชื่นชมความมีน้ำใจของคุณ',
        effects: { money: -1500, fanApproval: 13, fame: 7, integrity: 10, morale: 10 },
      },
      {
        id: 'donate_match_shirt',
        labelEn: 'Donate a signed match shirt with a personal thank-you video',
        labelTh: 'บริจาคเสื้อแข่งพร้อมลายเซ็นและอัดคลิปขอบคุณผู้ร่วมประมูล',
        stanceEn: 'Warm Support',
        stanceTh: 'ร่วมด้วยช่วยกัน',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'The shirt raises generous funds and warms hearts across the city.',
        resultTh: 'เสื้อแข่งตัวนั้นระดมทุนได้ก้อนโตและสร้างรอยยิ้มไปทั้งเมือง',
        effects: { fanApproval: 8, integrity: 5, morale: 6 },
      },
    ],
  },
  {
    id: 'evt_cold_morning_penalties',
    category: 'form',
    titleEn: 'Frosty Morning First-Touch Workshop',
    titleTh: 'ซ้อมจับบอลแรกกลางอากาศหนาวจัด',
    bodyEn:
      'Cold dew makes the ball zip like soap off boots during early morning rondo drills.',
    bodyTh:
      'น้ำค้างยามเช้าทำให้ลูกฟุตบอลลื่นและเร็วผิดปกติระหว่างซ้อมจับบอลจังหวะแรก',
    icon: 'snow',
    choices: [
      {
        id: 'cushion_touch_focus',
        labelEn: 'Focus purely on softening ankle cushions on high driven passes',
        labelTh: 'เน้นซ้อมผ่อนข้อเท้าดูดบอลให้ตายนิ่งสนิทจากลูกจ่ายแรง ๆ',
        stanceEn: 'Velvet First Touch',
        stanceTh: 'จับบอลนุ่มดุจกำมะหยี่',
        checkStat: 'ballControl',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Even frozen long balls stick cleanly at your instep.',
        resultTh: 'แม้บอลวางยาวจะพุ่งแรงแค่ไหนก็ดูดติดเท้าคุณได้อย่างน่าอัศจรรย์',
        effects: { energy: -4, morale: 5, attributeBoost: { ballControl: 1, agility: 1 } },
      },
      {
        id: 'one_touch_tempo',
        labelEn: 'Play lightning one-touch wall passes to beat the chill',
        labelTh: 'เน้นชิ่งจังหวะเดียวความเร็วสูงเพื่อเรียกความอบอุ่นให้กล้ามเนื้อ',
        stanceEn: 'Tempo Spark',
        stanceTh: 'เร่งจังหวะชิ่งบอล',
        checkStat: 'shortPassing',
        difficulty: 46,
        riskLevel: 'low',
        resultEn: 'Warmth floods your legs and rondo tempo crackles.',
        resultTh: 'ร่างกายอบอุ่นขึ้นทันทีและจังหวะต่อบอลของกลุ่มซ้อมไหลลื่นมาก',
        effects: { teammateBond: 6, morale: 5, attributeBoost: { shortPassing: 1 } },
      },
    ],
  },
  {
    id: 'evt_rival_academy_reunion',
    category: 'family',
    titleEn: 'Old Youth Teammate Faces Hard Times',
    titleTh: 'เพื่อนเก่าสมัยเยาวชนเผชิญช่วงเวลาลำบาก',
    bodyEn:
      'A childhood friend who chased the same dream before injuries ended his career texts {playerName} asking to grab coffee.',
    bodyTh:
      'เพื่อนซี้วัยเด็กที่เคยวิ่งไล่ตามความฝันมาด้วยกันก่อนเจ็บหนักจนต้องเลิกเล่น ทักมาชวน {playerName} นั่งดื่มกาแฟคุยกัน',
    icon: 'handshake',
    choices: [
      {
        id: 'meet_and_help_800',
        labelEn: 'Meet warmly & quietly help cover his coaching license course (800)',
        labelTh: 'ไปพบอย่างเป็นกันเองและแอบช่วยค่าเรียนใบอนุญาตโค้ชให้เขา (800)',
        stanceEn: 'Never Forget Friends',
        stanceTh: 'มิตรแท้ไม่ทิ้งกัน',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'You remind yourself how rare this 1 in 8 billion path truly is.',
        resultTh: 'คุณซาบซึ้งยิ่งกว่าเดิมว่าโอกาสในเส้นทางนักฟุตบอลนี้มีค่ามากเพียงใด',
        effects: { money: -800, integrity: 12, morale: 12, familyBond: 5 },
      },
      {
        id: 'listen_warmly',
        labelEn: 'Spend an hour listening & connect him with club youth staff',
        labelTh: 'นั่งคุยให้กำลังใจเต็มที่และช่วยแนะนำเขากับทีมสตาฟฟ์เยาวชนของสโมสร',
        stanceEn: 'Opened Door',
        stanceTh: 'เปิดประตูโอกาส',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'He lands an assistant youth trial and hugs you tightly.',
        resultTh: 'เขาได้โอกาสไปฝึกงานกับทีมเยาวชนและกอดขอบคุณคุณด้วยความดีใจ',
        effects: { integrity: 9, morale: 10, teammateBond: 4 },
      },
    ],
  },
  {
    id: 'evt_media_top_corner_challenge',
    category: 'media',
    titleEn: 'Crossbar Challenge for Charity Broadcast',
    titleTh: 'กิจกรรมชาเลนจ์ยิงคานการกุศลหน้ากล้อง',
    bodyEn:
      'Sports broadcasters run a live crossbar challenge at {clubName} raising money per hit.',
    bodyTh:
      'ช่องทีวีกีฬามาถ่ายทำชาเลนจ์ยิงชนคานสดที่สนาม {clubName} เพื่อสมทบทุนการกุศลลูกละก้อนโต',
    icon: 'ball',
    choices: [
      {
        id: 'step_up_aim_bar',
        labelEn: 'Step up cleanly from 25 yards & trust your pure strike',
        labelTh: 'ก้าวออกไปวางลูกที่ระยะ 25 หลาแล้วบรรจงชิปเล็งคานเต็มสมาธิ',
        stanceEn: 'Pinpoint Precision',
        stanceTh: 'ความแม่นยำระดับจับวาง',
        checkStat: 'longShots',
        difficulty: 56,
        riskLevel: 'medium',
        criticalEn: 'CLANG! Two consecutive hits send the crew wild and double the charity pot!',
        criticalTh: 'ปัง! คุณยิงชนคานติดกัน 2 ลูกซ้อนจนทีมงานเฮลั่นและยอดบริจาคพุ่งคูณสอง!',
        resultEn: 'Clean technique hits the bar cleanly and wins huge applause.',
        resultTh: 'คุณหวดบอลชนคานได้ตามเป้า เรียกเสียงปรบมือดังกึกก้องทั้งสนามซ้อม',
        effects: { fame: 9, fanApproval: 9, morale: 8, attributeBoost: { longShots: 1 } },
      },
      {
        id: 'cheer_teammates',
        labelEn: 'Pass the spotlight to a youth striker & hype the crowd',
        labelTh: 'ส่งไม้ต่อให้กองหน้าดาวรุ่งลงโชว์และช่วยเชียร์สร้างสีสัน',
        stanceEn: 'Generous Spotlight',
        stanceTh: 'แบ่งปันสปอตไลต์',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Teammates smile brightly; dressing room spirit feels effortless.',
        resultTh: 'เพื่อนร่วมทีมยิ้มกว้าง บรรยากาศในทีมผ่อนคลายและเป็นกันเองสุด ๆ',
        effects: { teammateBond: 10, fanApproval: 5, morale: 6 },
      },
    ],
  },
  {
    id: 'evt_rain_slip_recovery',
    category: 'form',
    titleEn: 'Core Balance & Agility Circuit',
    titleTh: 'คอร์สฝึกสมดุลแกนกลางและเปลี่ยนทิศทาง',
    bodyEn:
      'Sports physios set up hurdle ladders and resistance bands to shave milliseconds off first-step turns.',
    bodyTh:
      'ทีมกายภาพจัดฐานบันไดความคล่องตัวและยางยืดต้านแรงเพื่อฝึกการกลับตัวเสี้ยววินาที',
    icon: 'lightning',
    choices: [
      {
        id: 'max_speed_ladders',
        labelEn: 'Attack every agility cone at peak match cadence',
        labelTh: 'ลุยผ่านกรวยความคล่องตัวทุกฐานด้วยจังหวะความเร็วระดับแข่งจริง',
        stanceEn: 'Explosive Feet',
        stanceTh: 'เท้าไวสายฟ้าแลบ',
        checkStat: 'agility',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'Your change of direction feels electric.',
        resultTh: 'จังหวะเปลี่ยนทิศทางและสปีดต้นของคุณคมกริบดุจสายฟ้า',
        effects: { energy: -5, morale: 5, attributeBoost: { agility: 1, acceleration: 1 } },
      },
      {
        id: 'focus_single_leg_stability',
        labelEn: 'Slow down & perfect single-leg landing balance',
        labelTh: 'เน้นความนิ่งของการลงน้ำหนักขาเดียวเพื่อป้องกันข้อเท้าพลิก',
        stanceEn: 'Bulletproof Joints',
        stanceTh: 'ข้อต่อแกร่งทนทาน',
        checkStat: 'strength',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Ankle stability hardens against heavy sliding tackles.',
        resultTh: 'ความมั่นคงของข้อเท้าและเข่าแข็งแรงขึ้นพร้อมรับแรงปะทะหนัก ๆ',
        effects: { discipline: 5, energy: 2, attributeBoost: { strength: 1 } },
      },
    ],
  },
  {
    id: 'evt_derby_ticket_requests',
    category: 'family',
    titleEn: 'Flood of Match Ticket Requests',
    titleTh: 'คนรู้จักทักมาขอตั๋วเข้าชมเกมดาร์บี้ล้นหลาม',
    bodyEn:
      'Distant cousins and old school acquaintances flood your phone asking for free VIP passes right before matchday.',
    bodyTh:
      'ญาติห่าง ๆ และเพื่อนเก่าสมัยเรียนทักมาขอตั๋วเข้าชมโซนพิเศษฟรีจนแชตแทบแตกก่อนวันแข่ง',
    icon: 'calendar',
    choices: [
      {
        id: 'set_polite_boundary',
        labelEn: 'Reserve seats strictly for immediate family & stay focused',
        labelTh: 'กันตั๋วไว้ให้ครอบครัวใกล้ชิดเท่านั้นและขอตัวเตรียมตัวแข่งอย่างสุภาพ',
        stanceEn: 'Clear Boundaries',
        stanceTh: 'จัดลำดับความสำคัญ',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Phone goes on Do Not Disturb; mental quiet stays intact.',
        resultTh: 'คุณตั้งโหมดห้ามรบกวนและรักษาสมาธิก่อนลงสนามได้อย่างยอดเยี่ยม',
        effects: { discipline: 6, familyBond: 5, morale: 4 },
      },
      {
        id: 'buy_extra_tickets',
        labelEn: 'Buy 1,400 in extra stands tickets so hometown friends cheer loudly',
        labelTh: 'ควักเงิน 1,400 เหมาบัตรฝั่งกองเชียร์ให้เพื่อนบ้านเกิดเข้ามาเชียร์กระหึ่ม',
        stanceEn: 'Generous Host',
        stanceTh: 'ใจป้ำดูแลทุกคน',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Your personal cheering block waves flags all 90 minutes.',
        resultTh: 'โซนกองเชียร์พิเศษของคุณโบกธงและส่งเสียงเชียร์ตลอด 90 นาทีไม่หยุด',
        effects: { money: -1400, fanApproval: 8, familyBond: 8, morale: 9 },
      },
    ],
  },
  {
    id: 'evt_tactical_half_space',
    category: 'tactics',
    titleEn: 'Unlocking the Half-Space Channel',
    titleTh: 'ฝึกโจมตีพื้นที่ Half-Space ระหว่างแบ็กกับเซ็นเตอร์',
    bodyEn:
      'Assistant coaches chalk lines between opposing fullbacks and center-backs, calling it the golden corridor.',
    bodyTh:
      'ผู้ช่วยโค้ชตีเส้นพื้นที่ช่องว่างระหว่างแบ็กกับเซ็นเตอร์คู่แข่ง พร้อมเรียกมันว่า "ช่องทางทองคำ"',
    icon: 'tactics',
    choices: [
      {
        id: 'timed_blindside_runs',
        labelEn: 'Rehearse blind-side curved runs behind the center-back',
        labelTh: 'ซ้อมวิ่งอ้อมหลังเซ็นเตอร์แบ็กในจุดอับสายตาเพื่อรับบอลทะลุช่อง',
        stanceEn: 'Ghost Runner',
        stanceTh: 'สอดทะลุช่องลับตา',
        checkStat: 'positioning',
        difficulty: 52,
        riskLevel: 'low',
        resultEn: 'Defenders glance around too late every time you dart inside.',
        resultTh: 'กองหลังหันมองไม่ทันทุกครั้งที่คุณฉีกตัวสอดเข้าไปในพื้นที่อันตราย',
        effects: { managerTrust: 8, energy: -4, attributeBoost: { positioning: 1, acceleration: 1 } },
      },
      {
        id: 'disguised_reverse_pass',
        labelEn: 'Drill no-look reverse passes into teammates making that run',
        labelTh: 'ซ้อมจ่ายลูกแทงหักข้อโดยไม่มองเพื่อเปิดทางให้เพื่อนสอดเข้าทำ',
        stanceEn: 'Visionary Threader',
        stanceTh: 'คิลเลอร์พาสทะลุมิติ',
        checkStat: 'vision',
        difficulty: 52,
        riskLevel: 'low',
        resultEn: 'Your through balls slice the practice defense wide open.',
        resultTh: 'ลูกจ่ายทะลุช่องของคุณฉีกแนวรับทีมซ้อมขาดวิ่นจนโค้ชต้องยิ้ม',
        effects: { teammateBond: 7, energy: -4, attributeBoost: { vision: 1, shortPassing: 1 } },
      },
    ],
  },
  {
    id: 'evt_boot_sponsor_charity_match',
    category: 'sponsorship',
    titleEn: 'Mid-Season All-Star Charity Mini-Game',
    titleTh: 'แมตช์การกุศลรวมดาราลูกหนังครึ่งฤดูกาล',
    bodyEn:
      'Organizers invite {playerName} for a lighthearted 40-minute charity showcase supporting flood-hit towns.',
    bodyTh:
      'ผู้จัดงานเชิญ {playerName} ร่วมลงเตะฟุตบอลการกุศล 40 นาทีเพื่อระดมทุนช่วยเมืองที่ประสบอุทกภัย',
    icon: 'globe',
    choices: [
      {
        id: 'join_and_donate',
        labelEn: 'Play light, smile for kids & donate 1,000 directly',
        labelTh: 'ลงเล่นเบา ๆ สร้างรอยยิ้มให้เด็ก ๆ พร้อมบริจาคสมทบอีก 1,000',
        stanceEn: 'Ambassador',
        stanceTh: 'ทูตลูกหนังใจบุญ',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'National highlights praise your warmth and flair.',
        resultTh: 'สื่อกีฬาต่างชื่นชมทั้งน้ำใจและลีลาที่เต็มไปด้วยรอยยิ้มของคุณ',
        effects: { money: -1000, fame: 10, fanApproval: 12, integrity: 9, morale: 9, energy: -3 },
      },
      {
        id: 'attend_sideline_only',
        labelEn: 'Attend in tracksuit to protect match legs & donate 600',
        labelTh: 'ไปร่วมงานในชุดวอร์มเพื่อถนอมขาไว้แข่งลีกพร้อมบริจาค 600',
        stanceEn: 'Smart Protection',
        stanceTh: 'ถนอมความฟิต',
        checkStat: 'discipline',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Fans respect both your generosity and your commitment to {clubName}.',
        resultTh: 'แฟนบอลเข้าใจและชื่นชมทั้งน้ำใจและวินัยการถนอมสภาพร่างกายของคุณ',
        effects: { money: -600, fanApproval: 6, integrity: 6, managerTrust: 5 },
      },
    ],
  },
  {
    id: 'evt_agent_contract_clause_tip',
    category: 'sponsorship',
    titleEn: 'Agent Reveals Release Clause Strategy',
    titleTh: 'เอเยนต์แนะนำกลยุทธ์ค่าฉีกสัญญาและโบนัส',
    bodyEn:
      'Your agent sits down with {playerName} to explain how top pros structure signing-on bonuses and goal incentives.',
    bodyTh:
      'เอเยนต์นัด {playerName} มานั่งอธิบายกลยุทธ์การเจรจาโบนัสเซ็นสัญญาและค่าฉีกสัญญาในตลาดยุคใหม่',
    icon: 'briefcase',
    choices: [
      {
        id: 'study_negotiation_leverage',
        labelEn: 'Learn how release clauses protect your mobility upward',
        labelTh: 'ศึกษาวิธีตั้งค่าฉีกสัญญาให้เหมาะสมเพื่อเปิดทางย้ายสู่สโมสรใหญ่',
        stanceEn: 'Savvy Pro',
        stanceTh: 'รู้เท่าทันสัญญา',
        checkStat: 'vision',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'You feel sharper and far more confident ahead of contract talks.',
        resultTh: 'คุณเข้าใจกลไกตลาดซื้อขายมากขึ้นและพร้อมรับมือทุกโต๊ะเจรจา',
        effects: { morale: 6, discipline: 4, attributeBoost: { composure: 1 } },
      },
      {
        id: 'prioritize_club_respect',
        labelEn: 'Tell your agent you value honest communication with clubs first',
        labelTh: 'ย้ำกับเอเยนต์ให้ยึดหลักเจรจาอย่างสุภาพและให้เกียรติสโมสรเสมอ',
        stanceEn: 'Respectful Deal',
        stanceTh: 'เจรจาอย่างให้เกียรติ',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Word gets around that {playerName} negotiates cleanly and respectfully.',
        resultTh: 'ชื่อเสียงของคุณในวงการว่าเป็นนักเตะที่เจรจาง่ายและให้เกียรติทุกฝ่ายแผ่ขยายไปทั่ว',
        effects: { integrity: 8, managerTrust: 5, fanApproval: 4 },
      },
    ],
  },
  {
    id: 'evt_locker_rookie_prank',
    category: 'locker_room',
    titleEn: 'Lighthearted Training Ground Prank',
    titleTh: 'มุกแกล้งกันขำ ๆ ในห้องแต่งตัว',
    bodyEn:
      'Teammates hide your training bibs and tie your laces in comical bows before a light Friday session.',
    bodyTh:
      'เพื่อนร่วมทีมแกล้งซ่อนเสื้อเอี๊ยมซ้อมและผูกเชือกรองเท้าเป็นโบว์ยักษ์ก่อนซ้อมเบา ๆ วันศุกร์',
    icon: 'heart',
    choices: [
      {
        id: 'laugh_and_prank_back',
        labelEn: 'Laugh heartily & keep the dressing-room vibe electric',
        labelTh: 'หัวเราะร่าตามน้ำและร่วมสร้างเสียงหัวเราะให้ทั้งห้องแต่งตัวผ่อนคลาย',
        stanceEn: 'Mood Maker',
        stanceTh: 'ตัวสร้างสีสัน',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Heavy midweek tension evaporates in pure dressing-room laughter.',
        resultTh: 'ความเครียดตลอดสัปดาห์มลายหายไปในพริบตาด้วยเสียงหัวเราะของเพื่อนร่วมทีม',
        effects: { teammateBond: 11, morale: 10 },
      },
      {
        id: 'grin_straight_to_ball',
        labelEn: 'Grin briefly, untie fast & hit 3 crisp volleys right away',
        labelTh: 'ยิ้มมุมปากเล็กน้อย รีบแก้เชือกแล้วหวดวอลเลย์โชว์ทักษะทันที',
        stanceEn: 'Playful Focus',
        stanceTh: 'สนุกแต่ไม่เสียสมาธิ',
        checkStat: 'ballControl',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Everyone laughs AND claps at your crisp touch.',
        resultTh: 'เพื่อน ๆ ทั้งขำทั้งปรบมือให้กับสัมผัสแรกสุดคมของคุณ',
        effects: { teammateBond: 7, morale: 6, attributeBoost: { ballControl: 1 } },
      },
    ],
  },
  {
    id: 'evt_heading_aerial_clinic',
    category: 'tactics',
    titleEn: 'Aerial Duel & Neck Strength Clinic',
    titleTh: 'คอร์สฝึกดวลลูกกลางอากาศและจังหวะเทกตัว',
    bodyEn:
      'Crosses rain into the box as coaches demand braver, earlier leaps at both ends of the field.',
    bodyTh:
      'โค้ชเน้นเปิดบอลจากริมเส้นเข้าเขตโทษรัว ๆ เพื่อฝึกจังหวะเทกตัวโหม่งชิงความได้เปรียบทั้งเกมรุกและรับ',
    icon: 'shield',
    choices: [
      {
        id: 'attack_near_post',
        labelEn: 'Time explosive near-post leaps ahead of taller markers',
        labelTh: 'ฝึกจังหวะออกตัวตัดหน้ากองหลังตัวสูงเพื่อชิงโหม่งเสาแรก',
        stanceEn: 'Aerial Hunter',
        stanceTh: 'จอมโหม่งเสาแรก',
        checkStat: 'heading',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'Your vertical timing compensates cleanly for height differences.',
        resultTh: 'จังหวะกระโดดและอ่านวิถีบอลของคุณชดเชยความสูงได้อย่างยอดเยี่ยม',
        effects: { energy: -4, morale: 5, attributeBoost: { heading: 1, positioning: 1 } },
      },
      {
        id: 'box_out_physical',
        labelEn: 'Work upper-body shielding to hold off markers before jumping',
        labelTh: 'ฝึกใช้ลำตัวและแขนบังเหลี่ยมกันคู่แข่งก่อนกระโดดขึ้นโหม่ง',
        stanceEn: 'Iron Frame',
        stanceTh: 'เหลี่ยมบอลแข็งแกร่ง',
        checkStat: 'strength',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'You hold your ground inside crowded six-yard boxes.',
        resultTh: 'คุณยืนปักหลักปะทะในกรอบ 6 หลาได้มั่นคงไม่เสียหลักง่าย ๆ',
        effects: { energy: -5, attributeBoost: { strength: 1, heading: 1 } },
      },
    ],
  },
  {
    id: 'evt_family_proud_headline',
    category: 'family',
    titleEn: 'Hometown Paper Prints Your Story',
    titleTh: 'หนังสือพิมพ์ท้องถิ่นบ้านเกิดตีพิมพ์เรื่องราวของคุณ',
    bodyEn:
      'A local paper in {nationName} runs a full feature celebrating {playerName}’s climb against 1 in 8 billion odds.',
    bodyTh:
      'หนังสือพิมพ์ใน {nationName} ลงบทความพิเศษยกย่องเส้นทางสู้ชีวิตระดับ 1 ใน 8 พันล้านของ {playerName}',
    icon: 'plaque',
    choices: [
      {
        id: 'frame_for_parents',
        labelEn: 'Send signed jerseys & framed copies home for your parents',
        labelTh: 'ส่งเสื้อแข่งพร้อมลายเซ็นและบทความใส่กรอบกลับไปให้คุณพ่อคุณแม่',
        stanceEn: 'Proud Roots',
        stanceTh: 'เกียรติยศของครอบครัว',
        checkStat: 'familyBond',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Your parents hang it proudly in the living room.',
        resultTh: 'คุณพ่อคุณแม่นำไปแขวนไว้กลางห้องรับแขกด้วยความภาคภูมิใจสูงสุด',
        effects: { money: -300, familyBond: 12, morale: 10 },
      },
      {
        id: 'share_quote_inspire',
        labelEn: 'Send a quote encouraging local street kids never to quit',
        labelTh: 'ฝากข้อความส่งพลังใจให้เด็ก ๆ สนามซอยทุกคนอย่ายอมแพ้ต่อความฝัน',
        stanceEn: 'Beacon of Hope',
        stanceTh: 'แสงนำทางเยาวชน',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Hundreds of kids clip the quote into their notebooks.',
        resultTh: 'เด็ก ๆ นับร้อยตัดบทความนั้นเก็บไว้เป็นแรงบันดาลใจในสมุดเรียน',
        effects: { fame: 6, fanApproval: 8, integrity: 7, morale: 8 },
      },
    ],
  },
  {
    id: 'evt_ice_bath_brotherhood',
    category: 'form',
    titleEn: 'Sub-Zero Recovery Plunge Competition',
    titleTh: 'ดวลความอึดแช่บ่อน้ำแข็งหลังซ้อมหนัก',
    bodyEn:
      'Teammates dare each other to endure 4 minutes in the 4-degree cryo recovery tub after double sprints.',
    bodyTh:
      'เพื่อนร่วมทีมท้าทายกันลงแช่บ่อน้ำแข็ง 4 องศานาน 4 นาทีเต็มหลังจบโปรแกรมสปรินต์สุดโหด',
    icon: 'snow',
    choices: [
      {
        id: 'endure_4_mins',
        labelEn: 'Control breathing calmly & outlast the entire squad',
        labelTh: 'คุมลมหายใจให้นิ่งสนิทและนั่งแช่ครบเวลาเป็นคนสุดท้ายของทีม',
        stanceEn: 'Stoic Grit',
        stanceTh: 'จิตใจแข็งแกร่งดุจหินผา',
        checkStat: 'discipline',
        difficulty: 52,
        riskLevel: 'low',
        resultEn: 'Inflammation drains away and teammates marvel at your stoic calm.',
        resultTh: 'อาการอักเสบกล้ามเนื้อลดฮวบและทุกคนต่างซูฮกในความอึดของคุณ',
        effects: { energy: 10, discipline: 7, teammateBond: 6 },
      },
      {
        id: 'standard_2_mins',
        labelEn: 'Follow the physio’s standard 2-minute rotation safely',
        labelTh: 'แช่ตามเวลา 2 นาทีที่นักกายภาพแนะนำอย่างปลอดภัย',
        stanceEn: 'Science First',
        stanceTh: 'ทำตามหลักการแพทย์',
        checkStat: 'stamina',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Fresh legs without over-chilling joints.',
        resultTh: 'กล้ามเนื้อฟื้นตัวพอดีโดยไม่ทำให้ข้อต่อเย็นจัดเกินไป',
        effects: { energy: 7, discipline: 3 },
      },
    ],
  },
  {
    id: 'evt_passing_tempo_masterclass',
    category: 'tactics',
    titleEn: 'One-Touch Tiki-Taka Rondo Record',
    titleTh: 'ทำลายสถิติต่อบอลจังหวะเดียวในการซ้อมลิงชิงบอล',
    bodyEn:
      'The first team splits into tight 8v2 rondo squares; 45 straight touches triggers an early finish.',
    bodyTh:
      'โค้ชตั้งกติกาให้กลุ่ม 8 ต่อ 2 ต้องต่อบอลจังหวะเดียวครบ 45 ครั้งติดกันจึงจะได้เลิกซ้อมเร็ว',
    icon: 'ball',
    choices: [
      {
        id: 'scan_before_ball',
        labelEn: 'Check shoulders twice before every pass to keep tempo blazing',
        labelTh: 'หันเช็กมุมรอบตัว 2 ครั้งก่อนบอลมาถึงเพื่อให้จ่ายจังหวะเดียวไร้ที่ติ',
        stanceEn: 'Radar Vision',
        stanceTh: 'สแกนสนามล่วงหน้า',
        checkStat: 'vision',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: '49 passes without a single miscontrol! Everyone erupts cheering.',
        resultTh: 'ต่อบอลครบ 49 จังหวะติดแบบไม่เสียเลย! เพื่อน ๆ เฮลั่นสนามซ้อม',
        effects: { teammateBond: 8, morale: 7, attributeBoost: { shortPassing: 1, vision: 1 } },
      },
      {
        id: 'disguise_split_pass',
        labelEn: 'Thread a razor-sharp split pass right between the two chasers',
        labelTh: 'จ่ายลอดช่องตรงกลางระหว่างคู่ประกบอย่างเฉียบขาด',
        stanceEn: 'Thread The Needle',
        stanceTh: 'ร้อยด้ายทะลุรูเข็ม',
        checkStat: 'ballControl',
        difficulty: 54,
        riskLevel: 'medium',
        resultEn: 'That surgical pass breaks the press cleanly.',
        resultTh: 'ลูกจ่ายสุดคมครั้งนั้นฉีกตัวไล่บอล 2 คนขาดกระจุยในพริบตา',
        effects: { morale: 6, managerTrust: 5, attributeBoost: { shortPassing: 1, ballControl: 1 } },
      },
    ],
  },
  {
    id: 'evt_club_museum_visit',
    category: 'locker_room',
    titleEn: 'Walking Through the Club Trophy Hall',
    titleTh: 'เดินชมหอเกียรติยศและถ้วยรางวัลของสโมสร',
    bodyEn:
      'Taking a quiet detour past {clubName}’s dusty silverware cabinet reminds {playerName} of legends before you.',
    bodyTh:
      'ระหว่างเดินผ่านตู้โชว์ถ้วยแชมป์ของสโมสร {clubName} คุณหยุดมองชื่อตำนานรุ่นก่อน ๆ ที่สลักไว้',
    icon: 'trophy',
    choices: [
      {
        id: 'vow_silverware',
        labelEn: 'Promise silently to carve {playerName}’s name into club history',
        labelTh: 'ตั้งปณิธานเงียบ ๆ ว่าจะต้องจารึกชื่อ {playerName} ลงบนถ้วยรางวัลให้ได้',
        stanceEn: 'Legacy Hunger',
        stanceTh: 'กระหายตำนาน',
        checkStat: 'composure',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Quiet fire fills your chest ahead of training.',
        resultTh: 'เปลวไฟแห่งความมุ่งมั่นลุกโชนในอกก่อนเดินลงสนามซ้อม',
        effects: { morale: 10, discipline: 6 },
      },
      {
        id: 'learn_club_tradition',
        labelEn: 'Chat with the groundskeeper about the club’s golden eras',
        labelTh: 'พูดคุยกับลุงดูแลสนามเพื่อซึมซับประวัติศาสตร์ยุคทองของสโมสร',
        stanceEn: 'Respect History',
        stanceTh: 'ซึมซับจิตวิญญาณ',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Fan forums love hearing you quote classic club heroes.',
        resultTh: 'แฟนบอลปลื้มใจมากเมื่อได้ยินคุณพูดถึงอดีตตำนานสโมสรอย่างให้เกียรติ',
        effects: { fanApproval: 8, integrity: 6, morale: 7 },
      },
    ],
  },
  {
    id: 'evt_agent_endorsement_boot_test',
    category: 'sponsorship',
    titleEn: 'Prototype Boot Lab Field Testing',
    titleTh: 'ทดสอบรองเท้าสตั๊ดรุ่นต้นแบบจากแล็บ',
    bodyEn:
      'Engineers deliver an unmarked blackout prototype boot asking {playerName} for 45 minutes of high-speed feedback.',
    bodyTh:
      'ทีมวิศวกรนำสตั๊ดต้นแบบสีดำล้วนไร้โลโก้มาให้ {playerName} ทดลองวิ่งสปรินต์และยิงประตู 45 นาที',
    icon: 'boot',
    choices: [
      {
        id: 'give_detailed_notes',
        labelEn: 'Test hard cuts & provide detailed stud traction notes (2,200 fee)',
        labelTh: 'ทดสอบเปลี่ยนทิศทางเต็มสปีดและเขียนรายงานปุ่มสตั๊ดอย่างละเอียด (รับ 2,200)',
        stanceEn: 'Lab Specialist',
        stanceTh: 'นักทดสอบมือฉมัง',
        checkStat: 'agility',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Engineers pay promptly and promise custom molds sized to your exact foot.',
        resultTh: 'ทีมวิศวกรจ่ายค่าตอบแทนทันทีพร้อมรับปากจะหล่อสตั๊ดเข้ารูปเท้าคุณให้เป็นพิเศษ',
        effects: { money: 2200, fame: 4, energy: -4, attributeBoost: { agility: 1 } },
      },
      {
        id: 'test_striking_sweetspot',
        labelEn: 'Focus on striking sweet-spot feel from 25 yards (2,200 fee)',
        labelTh: 'เน้นทดสอบสัมผัสหลังเท้าตอนซัดเต็มข้อระยะ 25 หลา (รับ 2,200)',
        stanceEn: 'Power Tester',
        stanceTh: 'ทดสอบพลังยิง',
        checkStat: 'shotPower',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Crisp strikes echo cleanly; you pocket the testing fee easily.',
        resultTh: 'เสียงบอลกระทบหลังเท้าดังแน่นกังวานและรับค่าตอบแทนกลับบ้านสบาย ๆ',
        effects: { money: 2200, energy: -4, attributeBoost: { shotPower: 1 } },
      },
    ],
  },
  {
    id: 'evt_media_language_interview',
    category: 'media',
    titleEn: 'Attempt Interview in Local League Language',
    titleTh: 'ลองให้สัมภาษณ์เป็นภาษาท้องถิ่นครั้งแรก',
    bodyEn:
      'Reporters gently invite {playerName} to answer two post-match questions in the local language.',
    bodyTh:
      'นักข่าวเปิดโอกาสให้ {playerName} ลองตอบคำถามหลังเกมด้วยภาษาท้องถิ่นเป็นครั้งแรก',
    icon: 'globe',
    choices: [
      {
        id: 'speak_local_bravely',
        labelEn: 'Give it an honest try despite imperfect grammar',
        labelTh: 'กล้าลองพูดสื่อสารด้วยใจแม้สำเนียงยังไม่สมบูรณ์แบบ',
        stanceEn: 'Cultural Bridge',
        stanceTh: 'กล้าเปิดใจเรียนรู้',
        checkStat: 'composure',
        difficulty: 48,
        riskLevel: 'medium',
        resultEn: 'Home fans fall over themselves praising your respect for their culture!',
        resultTh: 'แฟนบอลเจ้าถิ่นหลงรักความพยายามและความเคารพวัฒนธรรมท้องถิ่นของคุณเต็มเปี่ยม',
        effects: { fanApproval: 14, fame: 7, teammateBond: 6, morale: 8 },
      },
      {
        id: 'use_translator_precisely',
        labelEn: 'Use a translator for precision & finish with a warm local "Thank you"',
        labelTh: 'ใช้ล่ามเพื่อให้สื่อสารแม่นยำแล้วปิดท้ายด้วยคำขอบคุณภาษาท้องถิ่น',
        stanceEn: 'Polished Diplomacy',
        stanceTh: 'สุภาพชัดเจน',
        checkStat: 'discipline',
        difficulty: 32,
        riskLevel: 'low',
        resultEn: 'Zero misquotes and a charming sign-off.',
        resultTh: 'ไม่เกิดความเข้าใจคลาดเคลื่อนและปิดท้ายได้อย่างน่ารักน่าประทับใจ',
        effects: { fanApproval: 6, managerTrust: 4, morale: 4 },
      },
    ],
  },
  {
    id: 'evt_street_roots_challenge',
    category: 'charity',
    titleEn: 'Old Neighborhood Cage 3v3 Tournament',
    titleTh: 'แวะชมทัวร์นาเมนต์บอลกรง 3 ต่อ 3 ย่านเก่า',
    bodyEn:
      'Walking past a street-football cage, teenagers challenge {playerName} to referee or join a 5-minute exhibition.',
    bodyTh:
      'ระหว่างเดินผ่านสนามกรง 3 ต่อ 3 วัยรุ่นแถวนั้นชวน {playerName} ช่วยตัดสินหรือลงแจม 5 นาที',
    icon: 'ball',
    choices: [
      {
        id: 'referee_and_award',
        labelEn: 'Referee cleanly & award winning teens signed shirts',
        labelTh: 'รับบทผู้ตัดสินอย่างสนุกสนานและมอบเสื้อพร้อมลายเซ็นให้ทีมแชมป์',
        stanceEn: 'Street Legend',
        stanceTh: 'ตำนานสนามข้างถนน',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Phone clips circulate warmly all week; zero injury risk.',
        resultTh: 'คลิปบรรยากาศสุดอบอุ่นแชร์ต่อกันทั้งสัปดาห์โดยคุณไม่ต้องเสี่ยงบาดเจ็บเลย',
        effects: { fanApproval: 9, fame: 5, morale: 8, integrity: 6 },
      },
      {
        id: 'show_one_skill_pass',
        labelEn: 'Do a 2-minute rondo & pass on three golden first-touch tips',
        labelTh: 'ลงเล่นลิงชิงบอลสั้น ๆ 2 นาทีและสอนทริคจับบอล 3 ข้อให้น้อง ๆ',
        stanceEn: 'Craft Teacher',
        stanceTh: 'สอนทริคจับบอล',
        checkStat: 'ballControl',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Teens gasp at your effortless touch and remember the lesson for years.',
        resultTh: 'วัยรุ่นทึ่งในความเนียนของสัมผัสบอลและจำเคล็ดลับของคุณไปฝึกตามตลอดปี',
        effects: { fanApproval: 7, morale: 7, attributeBoost: { ballControl: 1 } },
      },
    ],
  },
  {
    id: 'evt_veteran_captain_advice',
    category: 'locker_room',
    titleEn: 'End-of-Window Squad Reshuffle Blues',
    titleTh: 'อำลาเพื่อนซี้ที่ย้ายทีมวันปิดตลาด',
    bodyEn:
      'A close teammate at {clubName} transfers out on deadline day, leaving an empty locker beside yours.',
    bodyTh:
      'เพื่อนร่วมทีมคนสนิทที่ {clubName} เพิ่งย้ายทีมในวันสุดท้ายของตลาด ทำให้ล็อกเกอร์ข้าง ๆ ว่างลง',
    icon: 'handshake',
    choices: [
      {
        id: 'host_farewell_toast',
        labelEn: 'Organize a heartfelt locker-room farewell & gift (400)',
        labelTh: 'ชวนเพื่อน ๆ จัดงานอำลาสั้น ๆ พร้อมของขวัญที่ระลึก (400)',
        stanceEn: 'Loyal Friend',
        stanceTh: 'มิตรภาพยั่งยืน',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Football moves fast, yet real friendships endure across clubs.',
        resultTh: 'โลกฟุตบอลหมุนไว แต่มิตรภาพแท้จริงยังคงอยู่ไม่ว่าจะอยู่คนละสโมสร',
        effects: { money: -400, teammateBond: 10, integrity: 6, morale: 5 },
      },
      {
        id: 'step_up_vacuum',
        labelEn: 'Promise him you will carry the club’s dressing-room standards forward',
        labelTh: 'สัญญากับเขาว่าจะช่วยสานต่อมาตรฐานและสปิริตของทีมให้ดีที่สุด',
        stanceEn: 'Passing The Torch',
        stanceTh: 'รับช่วงต่อสปิริตทีม',
        checkStat: 'composure',
        difficulty: 38,
        riskLevel: 'low',
        resultEn: 'You grow overnight into one of the dressing room’s emotional anchors.',
        resultTh: 'คุณก้าวขึ้นมาเป็นเสาหลักทางใจคนใหม่ของห้องแต่งตัวอย่างสง่างาม',
        effects: { managerTrust: 8, teammateBond: 7, discipline: 5 },
      },
    ],
  },
  {
    id: 'evt_high_press_lung_buster',
    category: 'tactics',
    titleEn: '90th-Minute Transition Sprint Simulation',
    titleTh: 'ซ้อมสปรินต์สวนกลับจำลองนาทีที่ 90',
    bodyEn:
      'At the end of an exhausting 2-hour session, {managerName} blows for one last counterattack sprint drill.',
    bodyTh:
      'ท้ายชั่วโมงซ้อมที่ทุกคนเหนื่อยล้าเต็มที โค้ช {managerName} เป่านกหวีดให้ซ้อมสปรินต์โต้กลับอีกชุดสุดท้าย',
    icon: 'sprint',
    choices: [
      {
        id: 'lead_final_sprint',
        labelEn: 'Dig deep & burst past exhausted markers to bury the finish',
        labelTh: 'ฮึดเฮือกสุดท้ายสปรินต์ฉีกตัวประกบขึ้นไปจบสกอร์อย่างเฉียบขาด',
        stanceEn: 'Clutch Engine',
        stanceTh: 'ทีเด็ดท้ายเกม',
        checkStat: 'stamina',
        difficulty: 54,
        riskLevel: 'medium',
        resultEn: 'That late-game stamina wins matches when opponents fold.',
        resultTh: 'ความอึดช่วงท้ายเกมนี้เองที่จะช่วยให้คุณยิงประตูชัยตอนคู่แข่งหมดแรง',
        effects: { energy: -7, managerTrust: 8, morale: 7, attributeBoost: { stamina: 1, finishing: 1 } },
      },
      {
        id: 'smart_support_angle',
        labelEn: 'Hold spacing centrally to deliver the killer counter pass cleanly',
        labelTh: 'ประคองตำแหน่งตรงกลางเพื่อรอจ่ายบอลสวนกลับให้แม่นยำที่สุด',
        stanceEn: 'Calm Distributor',
        stanceTh: 'จอมทัพยามล้า',
        checkStat: 'shortPassing',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Even tired, your passing radar stays crisp.',
        resultTh: 'แม้ร่างกายจะล้าแต่สายตาและการจ่ายบอลของคุณยังคมกริบไม่เปลี่ยน',
        effects: { energy: -4, managerTrust: 5, attributeBoost: { shortPassing: 1, composure: 1 } },
      },
    ],
  },
  {
    id: 'evt_romance_proposal_milestone',
    category: 'romance',
    stageTag: 'prime',
    minAge: 23,
    titleEn: 'Life Milestone: Quiet Ringside Promise',
    titleTh: 'ก้าวสำคัญของชีวิต: คำสัญญาเคียงข้างตลอดไป',
    bodyEn:
      'Looking ahead at life beyond the stadium lights, you realize how deeply your partner steadies your soul.',
    bodyTh:
      'เมื่อมองไปถึงอนาคตนอกเหนือจากแสงไฟในสนาม คุณรู้ซึ้งว่าคนข้างกายคือหลักยึดจิตใจที่สำคัญที่สุด',
    icon: 'heart',
    choices: [
      {
        id: 'plan_intimate_celebration',
        labelEn: 'Host an intimate, heartfelt family celebration (3,500)',
        labelTh: 'จัดงานฉลองครอบครัวเล็ก ๆ สุดอบอุ่นและจริงใจ (3,500)',
        stanceEn: 'Anchored Heart',
        stanceTh: 'รักมั่นคงอบอุ่น',
        checkStat: 'familyBond',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Your inner peace turns rock-solid; morale and focus skyrocket.',
        resultTh: 'ความสุขสงบทางใจมั่นคงดุจขุนเขา ส่งผลดีต่อสมาธิในสนามอย่างมหาศาล',
        effects: { money: -3500, familyBond: 20, morale: 16, integrity: 8 },
      },
      {
        id: 'quiet_private_vow',
        labelEn: 'Share a quiet sunset promise away from every camera',
        labelTh: 'ให้คำมั่นสัญญากันอย่างเรียบง่ายยามอาทิตย์อัสดงห่างไกลจากกล้องสื่อ',
        stanceEn: 'Pure Simplicity',
        stanceTh: 'เรียบง่ายแต่ลึกซึ้ง',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Simple, pure, and deeply restorative.',
        resultTh: 'เรียบง่าย งดงาม และเติมเต็มหัวใจอย่างแท้จริง',
        effects: { familyBond: 14, morale: 12, discipline: 4 },
      },
    ],
  },
  {
    id: 'evt_tactical_counter_press_trap',
    category: 'tactics',
    titleEn: 'Mastering the Touchline Pressing Trap',
    titleTh: 'ฝึกปิดมุมเพรสซิ่งบีบคู่แข่งติดเส้นข้าง',
    bodyEn:
      'The coaching staff sets cones along the touchline to teach curved pressing runs that cut off inside passes.',
    bodyTh:
      'สตาฟฟ์โค้ชตั้งกรวยริมเส้นข้างเพื่อฝึกการวิ่งบีบแบบโค้งปิดทางจ่ายเข้ากลางสนาม',
    icon: 'tactics',
    choices: [
      {
        id: 'perfect_curved_arc',
        labelEn: 'Master the curved shadow-cover angle to trap fullbacks',
        labelTh: 'ซ้อมคุมเหลี่ยมเงาบังทางจ่ายเพื่อต้อนแบ็กคู่แข่งให้จนมุม',
        stanceEn: 'Pressing Brain',
        stanceTh: 'เพรสซิ่งอัจฉริยะ',
        checkStat: 'marking',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'You force three training turnovers in five minutes!',
        resultTh: 'คุณบีบจนคู่แข่งเสียบอลริมเส้นถึง 3 ครั้งใน 5 นาที!',
        effects: { managerTrust: 8, energy: -4, attributeBoost: { marking: 1, tackling: 1 } },
      },
      {
        id: 'instant_counter_switch',
        labelEn: 'Practice exploding forward the split-second a teammate wins the trap',
        labelTh: 'ซ้อมออกตัวพุ่งเข้าพื้นที่ว่างทันทีที่เพื่อนร่วมทีมตัดบอลได้',
        stanceEn: 'Counter Spearhead',
        stanceTh: 'หอกโต้กลับสายฟ้า',
        checkStat: 'acceleration',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Every turnover now sparks instant danger toward goal.',
        resultTh: 'ทุกครั้งที่ทีมแย่งบอลได้ เกมโต้กลับก็พร้อมสังหารทันที',
        effects: { managerTrust: 7, energy: -4, attributeBoost: { acceleration: 1, positioning: 1 } },
      },
    ],
  },
  {
    id: 'evt_sponsor_esports_charity',
    category: 'sponsorship',
    titleEn: 'Retro 16-Bit Football Charity Stream',
    titleTh: 'ไลฟ์สตรีมเกมฟุตบอลเรโทร 16-bit การกุศล',
    bodyEn:
      'Young fans invite {playerName} to join an evening 16-bit football charity tournament raising money for rural pitches.',
    bodyTh:
      'แฟนคลับรุ่นใหม่ชวน {playerName} ร่วมสตรีมแข่งเกมฟุตบอลสไตล์ 16-bit การกุศลเพื่อหาทุนซ่อมสนามต่างจังหวัด',
    icon: 'star',
    choices: [
      {
        id: 'join_one_hour_early',
        labelEn: 'Play 1 hour before bedtime & match 1,000 in donations',
        labelTh: 'ร่วมสนุก 1 ชั่วโมงก่อนเวลาเข้านอนพร้อมสมทบทุน 1,000',
        stanceEn: 'Beloved Star',
        stanceTh: 'ใกล้ชิดแฟนคลับ',
        checkStat: 'morale',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Chat explodes with joy as you score a pixel bicycle kick live!',
        resultTh: 'แชตไลฟ์สดแตกตื่นเมื่อคุณกดท่ายิงจักรยานอากาศเข้าประตูแบบสุดมันส์',
        effects: { money: -1000, fanApproval: 12, fame: 9, morale: 9, integrity: 5 },
      },
      {
        id: 'donate_prize_kit',
        labelEn: 'Send signed jerseys as viewer prizes & rest early for training',
        labelTh: 'ส่งเสื้อแข่งพร้อมลายเซ็นไปเป็นของรางวัลแทนและเข้านอนตามเวลา',
        stanceEn: 'Disciplined Support',
        stanceTh: 'ร่วมสนับสนุนอย่างมีวินัย',
        checkStat: 'discipline',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Fans get awesome prizes while your legs stay 100% rested.',
        resultTh: 'แฟนบอลได้ของรางวัลสุดพิเศษในขณะที่ขาของคุณได้พักเต็มอิ่ม 100%',
        effects: { fanApproval: 6, discipline: 4, energy: 4 },
      },
    ],
  },
  {
    id: 'evt_manager_captain_test',
    category: 'locker_room',
    stageTag: 'prime',
    titleEn: 'Friendly Match Armband Responsibility',
    titleTh: 'ได้รับมอบปลอกแขนกัปตันในเกมอุ่นเครื่อง',
    bodyEn:
      'With senior skippers rested, {managerName} hands {playerName} the armband for 45 minutes to test your voice.',
    bodyTh:
      'เมื่อรุ่นพี่พักร่างกาย โค้ช {managerName} ส่งปลอกแขนกัปตันให้ {playerName} สวมลงสนามเพื่อดูภาวะผู้นำ',
    icon: 'crown',
    choices: [
      {
        id: 'command_calmly',
        labelEn: 'Communicate relentlessly, encourage errors & organize set pieces',
        labelTh: 'สั่งการตลอดเกม ให้กำลังใจเพื่อนเมื่อพลาด และจัดระเบียบลูกนิ่ง',
        stanceEn: 'Captain Material',
        stanceTh: 'กัปตันสมบูรณ์แบบ',
        checkStat: 'composure',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: '{managerName} scribbles "Future Skipper" across his clipboard.',
        resultTh: '{managerName} จดคำว่า "ว่าที่กัปตันทีม" ลงในสมุดโน้ตข้างสนามทันที',
        effects: { managerTrust: 12, teammateBond: 10, morale: 9, fame: 5 },
      },
      {
        id: 'lead_with_tackles',
        labelEn: 'Set the physical tone with relentless pressing & box-to-box effort',
        labelTh: 'นำทัพด้วยความดุดัน วิ่งไล่เพรสซิ่งและสู้ทุกจังหวะไม่มียั้ง',
        stanceEn: 'Warrior Leader',
        stanceTh: 'ผู้นำสายบู๊',
        checkStat: 'workRate',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Teammates match your fierce tempo from first whistle to last.',
        resultTh: 'เพื่อนร่วมทีมยกระดับความดุดันตามจังหวะของคุณตั้งแต่นาทีแรกยันนาทีสุดท้าย',
        effects: { teammateBond: 8, managerTrust: 8, energy: -5, attributeBoost: { workRate: 1 } },
      },
    ],
  },
  {
    id: 'evt_nutrition_hydration_heatwave',
    category: 'form',
    titleEn: 'Brutal Heatwave Training Week',
    titleTh: 'สัปดาห์คลื่นความร้อนซ้อมกลางแดดจัด',
    bodyEn:
      'Pitch temperatures soar past 36 C ahead of weekend football, testing hydration discipline.',
    bodyTh:
      'อุณหภูมิบนสนามพุ่งทะลุ 36 องศาเซลเซียสตลอดสัปดาห์ ทดสอบวินัยการฟื้นฟูร่างกายอย่างหนัก',
    icon: 'sun',
    choices: [
      {
        id: 'electrolyte_discipline',
        labelEn: 'Follow strict pre-cooling & electrolyte timing every 15 minutes',
        labelTh: 'ดื่มเกลือแร่และประคบเย็นตามตารางทุก 15 นาทีอย่างเคร่งครัด',
        stanceEn: 'Heatproof Science',
        stanceTh: 'วิทยาศาสตร์สู้แดด',
        checkStat: 'discipline',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Zero cramping while others fade under the blazing sun.',
        resultTh: 'ไร้ปัญหาตะคริวในขณะที่เพื่อนหลายคนเริ่มอ่อนแรงลงกลางแดด',
        effects: { energy: 7, discipline: 6 },
      },
      {
        id: 'extra_heat_acclimation',
        labelEn: 'Log an extra 15 minutes of shuttle runs to harden heat tolerance',
        labelTh: 'วิ่งชัตเติลรันเพิ่มอีก 15 นาทีเพื่อฝึกร่างกายให้ชินกับอากาศร้อนจัด',
        stanceEn: 'Desert Grit',
        stanceTh: 'แกร่งท้าแดด',
        checkStat: 'stamina',
        difficulty: 58,
        riskLevel: 'high',
        backfireEn: 'Mild dehydration drains your energy sharply before Friday.',
        backfireTh: 'ร่างกายสูญเสียน้ำมากเกินไปจนอ่อนเพลียในช่วงท้ายสัปดาห์',
        resultEn: 'Your cardiovascular endurance surges ahead of summer fixtures.',
        resultTh: 'ระบบหายใจและความทนทานต่อความร้อนของร่างกายพุ่งขึ้นอย่างชัดเจน',
        effects: { energy: -8, morale: 5, attributeBoost: { stamina: 1 } },
      },
    ],
  },
  {
    id: 'evt_set_piece_decoy_routine',
    category: 'tactics',
    titleEn: 'Inventive Corner Decoy Routine',
    titleTh: 'ซ้อมแผนหลอกลูกเตะมุมสูตรใหม่',
    bodyEn:
      'Coaching staff draw up a sneaky double-dummy corner routine and want {playerName} as the key trigger.',
    bodyTh:
      'ทีมโค้ชออกแบบสูตรเตะมุมวิ่งหลอกสองชั้นและเลือก {playerName} เป็นตัวจบสกอร์หลักของแผนนี้',
    icon: 'tactics',
    choices: [
      {
        id: 'rehearse_dummy_timing',
        labelEn: 'Drill the exact decoy timing 15 times with the corner taker',
        labelTh: 'ซ้อมจังหวะวิ่งหลอกประสานกับคนเปิดมุมซ้ำ 15 รอบจนรู้ใจกันเป๊ะ',
        stanceEn: 'Clockwork Routine',
        stanceTh: 'เข้าขาไร้ที่ติ',
        checkStat: 'positioning',
        difficulty: 46,
        riskLevel: 'low',
        resultEn: 'The practice keeper stands rooted as the routine clicks seamlessly.',
        resultTh: 'ผู้รักษาประตูทีมซ้อมยืนขาตายเมื่อลูกสูตรทำงานสมบูรณ์แบบ',
        effects: { teammateBond: 7, managerTrust: 8, attributeBoost: { positioning: 1, finishing: 1 } },
      },
      {
        id: 'add_backheel_option',
        labelEn: 'Suggest a slick back-post layoff variation if defenders read it',
        labelTh: 'เสนอทางเลือกจ่ายไขว้เสาสองเพิ่มเผื่อคู่แข่งจับทางลูกสูตรได้',
        stanceEn: 'Plan B Genius',
        stanceTh: 'แผนสำรองเฉียบคม',
        checkStat: 'vision',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'Coaches love your creative Plan B!',
        resultTh: 'ทีมโค้ชประทับใจในความคิดสร้างสรรค์และเตรียมใส่ไว้ในตำราทีเด็ดทันที',
        effects: { managerTrust: 9, morale: 6, attributeBoost: { vision: 1 } },
      },
    ],
  },
  {
    id: 'evt_fame_fanmail_overwhelm',
    category: 'media',
    titleEn: 'Sacks of Fan Letters Arrive at Training Ground',
    titleTh: 'จดหมายแฟนบอลกองพะเนินส่งถึงศูนย์ฝึก',
    bodyEn:
      'Club reception hands {playerName} two boxes of heartfelt letters, scarves, and drawings from supporters.',
    bodyTh:
      'ฝ่ายต้อนรับของสโมสรส่งกล่องจดหมาย ผ้าพันคอ และภาพวาดจากแฟนบอล 2 กล่องใหญ่มาให้ {playerName}',
    icon: 'heart',
    choices: [
      {
        id: 'reply_twenty_cards',
        labelEn: 'Spend an evening signing & replying to 20 letters personally',
        labelTh: 'ใช้เวลาช่วงค่ำเขียนตอบกลับและเซ็นรูปให้แฟนบอล 20 ฉบับด้วยลายมือตัวเอง',
        stanceEn: 'Never Distant',
        stanceTh: 'ใส่ใจทุกรายละเอียด',
        checkStat: 'integrity',
        difficulty: 32,
        riskLevel: 'low',
        resultEn: 'Fans frame your handwritten notes and chant louder than ever.',
        resultTh: 'แฟนบอลผู้โชคดีนำการ์ดลายมือคุณไปใส่กรอบและส่งเสียงเชียร์ดังสนั่นสนาม',
        effects: { fanApproval: 12, integrity: 7, morale: 9, energy: -3 },
      },
      {
        id: 'thank_fans_reel',
        labelEn: 'Record a genuine thank-you clip holding up the drawings',
        labelTh: 'อัดคลิปขอบคุณจากใจพร้อมโชว์ภาพวาดน่ารัก ๆ ให้แฟนบอลทั่วโลกดู',
        stanceEn: 'Warm Broadcast',
        stanceTh: 'ขอบคุณจากใจจริง',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Supporters love seeing their artwork showcased on your feed.',
        resultTh: 'แฟนบอลดีใจมากที่เห็นผลงานภาพวาดของตัวเองปรากฏในคลิปของคุณ',
        effects: { fanApproval: 8, fame: 6, morale: 6 },
      },
    ],
  },
  {
    id: 'evt_veteran_mentor_youth_cup',
    category: 'locker_room',
    stageTag: 'veteran',
    minAge: 27,
    titleEn: 'U-18 Squad Reaches Youth Cup Semi-Final',
    titleTh: 'ทีมเยาวชน U-18 ทะลุเข้าตัดเชือกบอลถ้วย',
    bodyEn:
      'The {clubName} academy U-18 side plays a massive cup semi-final on Saturday afternoon.',
    bodyTh:
      'ทีมเยาวชน U-18 ของ {clubName} ลงเตะบอลถ้วยรอบรองชนะเลิศในช่วงบ่ายวันเสาร์',
    icon: 'trophy',
    choices: [
      {
        id: 'attend_stands_support',
        labelEn: 'Sit quietly in the stands & congratulate the kids afterward',
        labelTh: 'ไปนั่งชมเกมให้กำลังใจบนอัฒจันทร์และเดินลงไปให้คำแนะนำหลังเกม',
        stanceEn: 'Club Pillar',
        stanceTh: 'เสาหลักสโมสร',
        checkStat: 'integrity',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Youth coaches and club elders praise your deep club loyalty.',
        resultTh: 'โค้ชอะคาเดมีและผู้บริหารต่างประทับใจในความผูกพันที่คุณมีต่อสโมสร',
        effects: { managerTrust: 8, fanApproval: 8, teammateBond: 7, integrity: 7 },
      },
      {
        id: 'send_halftime_voice',
        labelEn: 'Send an inspiring dressing-room voice note before kickoff',
        labelTh: 'ส่งข้อความเสียงปลุกใจเข้าไปในห้องแต่งตัวรุ่นน้องก่อนลงสนาม',
        stanceEn: 'Big Sibling Spark',
        stanceTh: 'ส่งพลังใจถึงรุ่นน้อง',
        checkStat: 'morale',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'The U-18s sprint out flying after hearing your message.',
        resultTh: 'แข้งเยาวชนฮึกเหิมสุดขีดหลังได้ฟังข้อความจากไอดอลประจำทีม',
        effects: { teammateBond: 6, morale: 6, integrity: 4 },
      },
    ],
  },
  {
    id: 'evt_rival_club_cup_clash',
    category: 'media',
    titleEn: 'Heated Pre-Match Press Conference',
    titleTh: 'ห้องแถลงข่าวสุดเข้มข้นก่อนเกมเยือนถิ่นคู่ปรับ',
    bodyEn:
      'Journalists press {playerName} on whether {clubName} can handle the hostile 50,000-seat away cauldron.',
    bodyTh:
      'สื่อมวลชนจี้ถาม {playerName} ว่า {clubName} จะรับมือกับเสียงโห่จากแฟนเจ้าถิ่นกว่า 50,000 คนไหวหรือไม่',
    icon: 'mic',
    choices: [
      {
        id: 'embrace_noise',
        labelEn: 'Smile calmly: "Loud stadiums bring out the best football"',
        labelTh: 'ยิ้มอย่างมั่นใจแล้วตอบว่า "สนามที่เสียงดังกึกก้องมักปลุกฟอร์มที่ดีที่สุดเสมอ"',
        stanceEn: 'Big-Game Nerve',
        stanceTh: 'ยิ่งกดดันยิ่งแกร่ง',
        checkStat: 'composure',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'Your cool answer fires up traveling supporters back home.',
        resultTh: 'คำตอบสุดนิ่งของคุณทำให้แฟนบอลทีมเยือนฮึกเหิมเตรียมตามไปเชียร์กันเต็มอัฒจันทร์',
        effects: { fanApproval: 9, fame: 6, morale: 8, managerTrust: 5 },
      },
      {
        id: 'focus_tactical_humility',
        labelEn: 'Stress respect for the host & focus on your game plan',
        labelTh: 'แสดงความเคารพเจ้าบ้านและเน้นย้ำว่าทีมจะโฟกัสแผนการเล่นของตัวเอง',
        stanceEn: 'Respectful Focus',
        stanceTh: 'ให้เกียรติคู่แข่ง',
        checkStat: 'discipline',
        difficulty: 36,
        riskLevel: 'low',
        resultEn: 'You refuse to give rivals bulletin-board material.',
        resultTh: 'คุณไม่เปิดช่องให้คู่แข่งนำคำพูดไปใช้ปลุกใจได้เลยแม้แต่น้อย',
        effects: { discipline: 6, managerTrust: 7, integrity: 4 },
      },
    ],
  },
  {
    id: 'evt_agent_charity_ambassador',
    category: 'charity',
    titleEn: 'National Grassroots Ambassador Invitation',
    titleTh: 'เชิญเป็นทูตโครงการฟุตบอลเยาวชนแห่งชาติ',
    bodyEn:
      'Football federation officials invite {playerName} to lend your voice to a nationwide anti-bullying sports campaign.',
    bodyTh:
      'สมาคมกีฬาเชิญ {playerName} ร่วมเป็นทูตโครงการรณรงค์ต่อต้านการบูลลี่ในสนามกีฬาเยาวชนทั่วประเทศ',
    icon: 'plaque',
    choices: [
      {
        id: 'accept_ambassador',
        labelEn: 'Accept proudly & tape a heartfelt school campaign message',
        labelTh: 'ตอบรับด้วยความยินดีและอัดคลิปส่งต่อความเคารพซึ่งกันและกันให้โรงเรียนทั่วประเทศ',
        stanceEn: 'Role Model',
        stanceTh: 'แบบอย่างของชาติ',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Parents, teachers, and fans everywhere hail you as a true sportsman.',
        resultTh: 'ผู้ปกครอง ครู และแฟนบอลทั่วประเทศต่างชื่นชมคุณในฐานะนักกีฬาต้นแบบตัวจริง',
        effects: { integrity: 14, fame: 9, fanApproval: 12, morale: 10 },
      },
      {
        id: 'donate_kits_2000',
        labelEn: 'Donate 2,000 in school bibs & join the campaign cleanly',
        labelTh: 'ร่วมโครงการพร้อมบริจาคชุดซ้อมให้โรงเรียนขาดแคลนมูลค่า 2,000',
        stanceEn: 'Action & Heart',
        stanceTh: 'ลงมือทำจริง',
        checkStat: 'familyBond',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Dozens of rural schools receive crisp new training kits.',
        resultTh: 'โรงเรียนในชนบทหลายสิบแห่งได้รับชุดซ้อมใหม่เอี่ยมพร้อมรอยยิ้มแห่งความหวัง',
        effects: { money: -2000, integrity: 18, fanApproval: 15, fame: 10, morale: 12 },
      },
    ],
  },
  {
    id: 'evt_recovery_yoga_team',
    category: 'locker_room',
    titleEn: 'Group Stretching & Breathwork Morning',
    titleTh: 'คลาสยืดเหยียดและคุมลมหายใจยกทีม',
    bodyEn:
      'Half the locker room groans skeptically when the fitness coach rolls out breathing mats instead of footballs.',
    bodyTh:
      'เพื่อนร่วมทีมหลายคนแอบบ่นเบา ๆ เมื่อโค้ชฟิตเนสปูเสื่อยืดเหยียดและฝึกหายใจแทนการซ้อมลูกฟุตบอล',
    icon: 'heart',
    choices: [
      {
        id: 'take_lead_front_row',
        labelEn: 'Step into the front row & set an earnest, respectful example',
        labelTh: 'เดินไปปูเสื่อแถวหน้าสุดและตั้งใจฝึกตามอย่างจริงจังเป็นตัวอย่าง',
        stanceEn: 'Modern Pro',
        stanceTh: 'มืออาชีพยุคใหม่',
        checkStat: 'discipline',
        difficulty: 38,
        riskLevel: 'low',
        resultEn: 'Teammates stop snickering and lock in. Flexibility and recovery jump.',
        resultTh: 'เพื่อน ๆ หยุดแซวและหันมาตั้งใจฝึกตาม ส่งผลให้ร่างกายยืดหยุ่นและฟื้นตัวไวขึ้น',
        effects: { managerTrust: 8, energy: 8, discipline: 6, attributeBoost: { agility: 1 } },
      },
      {
        id: 'turn_into_team_bond',
        labelEn: 'Crack one lighthearted joke to loosen up stiff teammates',
        labelTh: 'ปล่อยมุกขำ ๆ ช่วยผ่อนคลายบรรยากาศให้ทุกคนยืดเหยียดกันอย่างสนุก',
        stanceEn: 'Locker Catalyst',
        stanceTh: 'สร้างสีสันห้องซ้อม',
        checkStat: 'morale',
        difficulty: 32,
        riskLevel: 'low',
        resultEn: 'Smiles carry the squad through an unexpectedly great session.',
        resultTh: 'รอยยิ้มทำให้คลาสยืดเหยียดผ่านไปอย่างราบรื่นและอบอุ่นมาก',
        effects: { teammateBond: 9, morale: 7, energy: 6 },
      },
    ],
  },
  {
    id: 'evt_late_winner_visualization',
    category: 'form',
    titleEn: 'Finishing Under Fatigue Workshop',
    titleTh: 'ซ้อมยิงประตูในสภาวะหัวใจเต้นสูงสุด',
    bodyEn:
      'Coaches run players through 60-meter shuttles right before delivering quick rebound finishes.',
    bodyTh:
      'โค้ชสั่งวิ่งไป-กลับ 60 เมตรให้ชีพจรพุ่งสูงสุดแล้วส่งบอลให้ยิงซ้ำทันทีในเสี้ยววินาที',
    icon: 'target',
    choices: [
      {
        id: 'focus_calm_breath',
        labelEn: 'Exhale smoothly at impact to keep shots low inside the post',
        labelTh: 'ผ่อนลมหายใจจังหวะง้างเท้าเพื่อกดลูกยิงเรียดเสียบมุมอย่างเยือกเย็น',
        stanceEn: 'Surgical Calm',
        stanceTh: 'คมกริบแม้ยามเหนื่อย',
        checkStat: 'composure',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'Four crisp low corners in a row! Late-match finishing looks lethal.',
        resultTh: 'คุณยิงเรียดเสียบมุมเสาติดกัน 4 ลูกรวด จังหวะจบสกอร์ท้ายเกมดูอันตรายสุด ๆ',
        effects: { energy: -6, morale: 7, attributeBoost: { finishing: 1, composure: 1 } },
      },
      {
        id: 'strike_with_power',
        labelEn: 'Drive clean laces through the ball across the keeper',
        labelTh: 'ซัดเต็มหลังเท้าพุ่งแรงผ่านมือผู้รักษาประตูไปเสาไกล',
        stanceEn: 'Rocket Strike',
        stanceTh: 'ซัดเต็มหลังเท้า',
        checkStat: 'shotPower',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'The net billows violently despite burning lungs.',
        resultTh: 'ตาข่ายกระตุกแรงด้วยพลังยิงของคุณแม้ปอดจะล้าเต็มทีแล้วก็ตาม',
        effects: { energy: -7, morale: 6, attributeBoost: { shotPower: 1, stamina: 1 } },
      },
    ],
  },
  {
    id: 'evt_golden_evening_reflection',
    category: 'family',
    titleEn: 'Sunset Alone on an Empty Pitch',
    titleTh: 'ยามเย็นอันเงียบสงบบนสนามหญ้าที่ว่างเปล่า',
    bodyEn:
      'After everyone leaves, {playerName} stands alone at the center circle watching dusk paint the stands gold.',
    bodyTh:
      'หลังทุกคนทยอยกลับบ้านหมดแล้ว {playerName} ยืนมองแสงอาทิตย์ยามเย็นสาดส่องทั่วอัฒจันทร์อันเงียบสงบเพียงลำพัง',
    icon: 'sun',
    choices: [
      {
        id: 'call_home_gratitude',
        labelEn: 'Call your family just to say thank you for every sacrifice',
        labelTh: 'โทรหาครอบครัวเพียงเพื่อบอกขอบคุณในทุกความเสียสละที่ผ่านมา',
        stanceEn: 'Grateful Soul',
        stanceTh: 'รู้คุณไม่เสื่อมคลาย',
        checkStat: 'familyBond',
        difficulty: 25,
        riskLevel: 'low',
        resultEn: 'Hearing their proud laughter fills your entire week with warmth.',
        resultTh: 'เสียงหัวเราะอันอบอุ่นจากปลายสายเติมพลังใจให้คุณเต็มเปี่ยมไปทั้งสัปดาห์',
        effects: { familyBond: 12, morale: 12, energy: 4 },
      },
      {
        id: 'solo_juggling_peace',
        labelEn: 'Juggle a ball quietly for 10 minutes just for pure joy',
        labelTh: 'เดาะบอลเล่นคนเดียวเงียบ ๆ 10 นาทีเพื่อทบทวนความสุขแรกเริ่มที่รักฟุตบอล',
        stanceEn: 'Pure Joy',
        stanceTh: 'ความสุขบริสุทธิ์',
        checkStat: 'ballControl',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Pressure melts away; you remember why you fell in love with the game.',
        resultTh: 'ความกดดันมลายหายไป เหลือไว้เพียงความหลงใหลในลูกฟุตบอลตั้งแต่วันแรก',
        effects: { morale: 14, discipline: 4, attributeBoost: { ballControl: 1 } },
      },
    ],
  },
  {
    id: 'evt_tactical_corner_defense',
    category: 'tactics',
    titleEn: 'Zonal vs Man-Marking Set-Piece Review',
    titleTh: 'ปรับระบบป้องกันลูกเตะมุมโซนผสมตัวต่อตัว',
    bodyEn:
      'Opponents have scored twice from corners recently; defensive coaches drill tighter blocking lanes.',
    bodyTh:
      'ช่วงหลังทีมเสียประตูจากลูกเตะมุมบ่อย โค้ชเกมรับจึงเรียกซ้อมการยืนคุมโซนผสมประกบตัวต่อตัว',
    icon: 'shield',
    choices: [
      {
        id: 'guard_six_yard_zone',
        labelEn: 'Command the six-yard attack lane with brave vocal clearances',
        labelTh: 'คุมพื้นที่หน้าปากประตู 6 หลาและโหม่งเคลียร์ตัดบอลแรกให้เด็ดขาด',
        stanceEn: 'Box Guardian',
        stanceTh: 'ผู้พิทักษ์เขตโทษ',
        checkStat: 'heading',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Every high delivery gets cleared safely beyond danger.',
        resultTh: 'ลูกเปิดโด่งทุกลูกถูกโหม่งสกัดออกไปพ้นเขตอันตรายได้อย่างเด็ดขาด',
        effects: { managerTrust: 8, energy: -4, attributeBoost: { heading: 1, marking: 1 } },
      },
      {
        id: 'sprint_counter_outlet',
        labelEn: 'Position as the sprint outlet to punish overcommitted attacks',
        labelTh: 'ยืนรอจังหวะเป็นตัวออกบอลโต้กลับเร็วเมื่อเพื่อนเคลียร์บอลออกมาได้',
        stanceEn: 'Counter Trap',
        stanceTh: 'รอสวนกลับฉับพลัน',
        checkStat: 'sprintSpeed',
        difficulty: 46,
        riskLevel: 'low',
        resultEn: 'Opponents suddenly leave two extra defenders back!',
        resultTh: 'คู่แข่งต้องรีบถอยกองหลังมาระวังคุณเพิ่ม 2 คนทันทีจนเกมรุกเขาลดความดุดันลง',
        effects: { managerTrust: 7, morale: 5, attributeBoost: { sprintSpeed: 1, positioning: 1 } },
      },
    ],
  },
  {
    id: 'evt_charity_boot_bag_drive',
    category: 'charity',
    titleEn: 'Academy Locker Swap for Grassroots Kids',
    titleTh: 'ระดมอุปกรณ์กีฬาใช้แล้วในห้องแต่งตัวให้น้อง',
    bodyEn:
      'Spare training tops, shin guards, and boots sit unused inside squad lockers.',
    bodyTh:
      'เสื้อซ้อม สนับแข้ง และสตั๊ดสำรองสภาพดีจำนวนมากถูกเก็บไว้เฉย ๆ ในล็อกเกอร์นักเตะ',
    icon: 'kit',
    choices: [
      {
        id: 'lead_locker_collection',
        labelEn: 'Rally every teammate to fill three crates for rural schools',
        labelTh: 'ชวนเพื่อนร่วมทีมรวบรวมอุปกรณ์สภาพดีส่งมอบให้โรงเรียนต่างจังหวัด 3 ลังใหญ่',
        stanceEn: 'Team Generosity',
        stanceTh: 'รวมพลังน้ำใจทีม',
        checkStat: 'morale',
        difficulty: 32,
        riskLevel: 'low',
        resultEn: 'Every player chips in happily; club social channels glow with pride.',
        resultTh: 'เพื่อนร่วมทีมทุกคนร่วมแรงกันอย่างเต็มใจจนสโมสรนำไปโพสต์ชื่นชมทั่วโซเชียล',
        effects: { teammateBond: 11, fanApproval: 10, integrity: 9, morale: 9 },
      },
      {
        id: 'donate_own_kit',
        labelEn: 'Donate your own spare gear quietly to local youth coaches',
        labelTh: 'มอบอุปกรณ์สำรองของตัวเองให้โค้ชเยาวชนท้องถิ่นไปแจกต่ออย่างเงียบ ๆ',
        stanceEn: 'Quiet Kindness',
        stanceTh: 'ทำดีไม่หวังผล',
        checkStat: 'integrity',
        difficulty: 28,
        riskLevel: 'low',
        resultEn: 'Warm thanks come back without fanfare.',
        resultTh: 'ได้รับคำขอบคุณแสนอบอุ่นกลับมาอย่างเรียบง่าย',
        effects: { integrity: 7, morale: 6 },
      },
    ],
  },
  {
    id: 'evt_media_rookie_praise',
    category: 'media',
    titleEn: 'Veteran Columnist Compares You to Legends',
    titleTh: 'คอลัมนิสต์รุ่นลายครามเขียนบทความเทียบคุณกับตำนาน',
    bodyEn:
      'A respected 70 -year-old writer pens a column comparing {playerName}’s intelligence to classic club icons.',
    bodyTh:
      'นักเขียนอาวุโสวัย 70 ปีตีพิมพ์คอลัมน์ชื่นชมไหวพริบของ {playerName} เทียบเคียงตำนานสโมสรในอดีต',
    icon: 'plaque',
    choices: [
      {
        id: 'stay_grounded_respect',
        labelEn: 'Reply warmly: "Honored, yet I have miles left to earn"',
        labelTh: 'ตอบกลับอย่างนอบน้อมว่า "เป็นเกียรติอย่างยิ่ง แต่ผมยังต้องพิสูจน์อีกไกล"',
        stanceEn: 'Timeless Humility',
        stanceTh: 'นอบน้อมสง่างาม',
        checkStat: 'integrity',
        difficulty: 35,
        riskLevel: 'low',
        resultEn: 'Even rival fans nod at your rare maturity.',
        resultTh: 'แม้แต่แฟนบอลทีมคู่แข่งยังอดชื่นชมวุฒิภาวะของคุณไม่ได้',
        effects: { fame: 7, fanApproval: 9, integrity: 7, managerTrust: 6 },
      },
      {
        id: 'embrace_inspiration',
        labelEn: 'Use the praise as fuel to chase every trophy possible',
        labelTh: 'ใช้คำยกย่องนี้เป็นแรงผลักดันไล่ล่าถ้วยแชมป์มาประดับสโมสร',
        stanceEn: 'Relentless Hunger',
        stanceTh: 'ไล่ล่าความยิ่งใหญ่',
        checkStat: 'composure',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Confidence courses through your boots ahead of the next fixture.',
        resultTh: 'ความมั่นใจและแรงฮึดหลั่งไหลเข้าสู่ทุกจังหวะการซ้อมก่อนเกมถัดไป',
        effects: { morale: 10, fame: 8 },
      },
    ],
  },

  // ================= DREAM TEAM EXCLUSIVE DRESSING ROOM EVENTS =================
  {
    id: 'dt_evt_pathapee_lecture',
    category: 'locker_room',
    clubId: DREAM_TEAM_CLUB_ID,
    titleEn: 'Coach Pathapee’s 45-Minute 1998 Story Session',
    titleTh: 'โค้ช ปฐพี เปิดคลาสเล่าตำนานลูกหนังปี 1998 ยาว 45 นาที',
    bodyEn:
      'Coach Pathapee draws two triangles on the tactics board at Daniel Golden Dome, then launches into a dramatic story about sliding tackles in 1998 while Jeng tries not to laugh behind Bonus.',
    bodyTh:
      'โค้ช ปฐพี วาดแผนผังแท็กติก 2 เส้นที่สนาม แดเนียล โกลเดน โดม ก่อนจะร่ายยาวเรื่องสไลด์บอลกลางฝนปี 1998 จน เจ๋ง แอบกลั้นขำอยู่หลัง โบนัส',
    icon: 'tactics',
    choices: [
      {
        id: 'nod_and_decode_tactics',
        labelEn: 'Listen respectfully and extract the genuine pressing cue',
        labelTh: 'ตั้งใจฟังอย่างเคารพแล้วจับใจความจังหวะเพรสซิ่งที่ซ่อนอยู่ในเรื่องเล่า',
        stanceEn: 'Tactical Listener',
        stanceTh: 'จับประเด็นเก่ง',
        checkStat: 'composure',
        difficulty: 36,
        riskLevel: 'low',
        resultEn: 'Coach Pathapee beams with pride and reveals his secret midfield trap!',
        resultTh: 'โค้ช ปฐพี ยิ้มแก้มปริและยอมเผยสูตรดักบอลกลางสนามให้คุณเป็นการส่วนตัว',
        effects: { managerTrust: 10, morale: 6, attributeBoost: { vision: 1, positioning: 1 } },
      },
      {
        id: 'back_jeng_banter',
        labelEn: 'Join Jeng’s cheeky joke and lighten the whole dressing room',
        labelTh: 'ร่วมวงแซวพร้อม เจ๋ง เรียกเสียงฮาลั่นห้องแต่งตัว ดรีมทีม',
        stanceEn: 'Locker Humor',
        stanceTh: 'สายฮาประจำทีม',
        checkStat: 'fame',
        difficulty: 40,
        riskLevel: 'medium',
        resultEn: 'Even Wai cracks a grin as Pathapee laughs along.',
        resultTh: 'แม้แต่ หวาย ยังหลุดหัวเราะออกมา ส่วนโค้ช ปฐพี ก็ส่ายหัวขำ ๆ ตามน้ำไปด้วย',
        effects: { teammateBond: 11, morale: 9, managerTrust: -2 },
      },
    ],
  },
  {
    id: 'dt_evt_gino_burnout',
    category: 'locker_room',
    clubId: DREAM_TEAM_CLUB_ID,
    titleEn: 'Wai Roasts Burnt-Out Backup Keeper Gino',
    titleTh: 'หวาย เปิดศึกแซว จีโน่ โกลสำรองสายหมดไฟกลางห้องแต่งตัว',
    bodyEn:
      'Gino sits staring blankly at his goalkeeper gloves saying he is 100% burnt out, while Wai loudly roasts every midfield passer in the squad—even though Wai’s former team won zero trophies.',
    bodyTh:
      'จีโน่ นั่งถอนหายใจจ้องถุงมือพร้อมบอกว่าวันนี้หมดไฟสุดขีด ขณะที่ หวาย ตะโกนด่าเพื่อนร่วมทีมทั้งสนาม ทั้งที่ทีมเก่าของเจ้าตัวไม่เคยได้แชมป์สักถ้วย',
    icon: 'shield',
    choices: [
      {
        id: 'cheer_up_gino',
        labelEn: 'Bring Gino iced coffee and talk goalkeeper confidence',
        labelTh: 'ซื้อกาแฟเย็นไปปลอบใจ จีโน่ และซ้อมรับลูกยิงเบา ๆ เรียกไฟให้เพื่อน',
        stanceEn: 'Teammate Care',
        stanceTh: 'ใส่ใจเพื่อนร่วมทีม',
        checkStat: 'integrity',
        difficulty: 34,
        riskLevel: 'low',
        resultEn: 'Gino smiles for the first time all week and Ohm thanks you.',
        resultTh: 'จีโน่ ยิ้มออกเป็นครั้งแรกในสัปดาห์นี้ ส่วน โอม ก็ยกนิ้วขอบคุณที่ช่วยดูแลทีม',
        effects: { teammateBond: 12, integrity: 8, morale: 7 },
      },
      {
        id: 'banter_back_at_wai',
        labelEn: 'Remind Wai about his 0-trophy cabinet to fire up training',
        labelTh: 'สวนกลับเรื่องตู้แชมป์ 0 ใบของ หวาย จนทั้งทีมคึกซ้อมประชันฝีเท้ากันยับ',
        stanceEn: 'Fearless Banter',
        stanceTh: 'ปะทะฝีปากปลุกไฟ',
        checkStat: 'morale',
        difficulty: 42,
        riskLevel: 'medium',
        resultEn: 'Wai goes full competitive mode and raises training intensity by 20%!',
        resultTh: 'หวาย เดือดจัดจนลงไปวิ่งเพรสซิ่งในสนามซ้อมเข้มข้นขึ้นกว่าเดิม 20% ทั้งทีม',
        effects: { morale: 8, discipline: 4, attributeBoost: { composure: 1, stamina: 1 } },
      },
    ],
  },
  {
    id: 'dt_evt_film_ballboy',
    category: 'locker_room',
    clubId: DREAM_TEAM_CLUB_ID,
    titleEn: 'Ball Boy Film (“Ai Ba”) Hijacks Training Balls',
    titleTh: 'เด็กเก็บบอล ฟิล์ม (“ไอ้บ้า”) ป่วนสนามซ้อม ดรีมทีม',
    bodyEn:
      'Wildcard ball boy Film sprints across the pitch kicking spare balls toward iPhone and Khon Khao Bok Ku Mai Kaeng, screaming that he wants to practice free kicks too.',
    bodyTh:
      'ฟิล์ม เด็กเก็บบอลสุดป่วนวิ่งไล่เตะลูกบอลสำรองใส่ ไอโฟน กับ คนเขาบอกกูไม่แกง พลางตะโกนขอซ้อมปั่นฟรีคิกร่วมกับทีมชุดใหญ่',
    icon: 'ball',
    choices: [
      {
        id: 'run_relay_drill_with_film',
        labelEn: 'Turn Film’s chaos into a rapid-transition ball-fetch drill',
        labelTh: 'จับ ฟิล์ม มาช่วยโยนบอลเร็วฝึกจังหวะสวนกลับร่วมกับ ไอโฟน และ โบนัส',
        stanceEn: 'Creative Chaos',
        stanceTh: 'เปลี่ยนความป่วนเป็นพลัง',
        checkStat: 'agility',
        difficulty: 38,
        riskLevel: 'low',
        resultEn: 'Your reaction speed sharpens and Film becomes the squad’s loudest mascot!',
        resultTh: 'ความเร็วในการตอบสนองของคุณคมขึ้นชัดเจน และ ฟิล์ม กลายเป็นสายเชียร์ประจำสนามซ้อม',
        effects: { morale: 8, teammateBond: 8, attributeBoost: { acceleration: 1, agility: 1 } },
      },
      {
        id: 'calm_film_down_with_ter_korn',
        labelEn: 'Help Ter and Korn corral the balls back into the rack',
        labelTh: 'ช่วย เต๋อ และ กร ไล่เก็บบอลกลับตะกร้าอย่างเป็นระเบียบ',
        stanceEn: 'Disciplined Order',
        stanceTh: 'รักษาวินัยทีม',
        checkStat: 'discipline',
        difficulty: 30,
        riskLevel: 'low',
        resultEn: 'Mhee Pooh and Smart appreciate the calm setup before scrimmage.',
        resultTh: 'หมีพูห์ และ สมาร์ท ขอบคุณที่ช่วยให้การซ้อมแท็กติกกลับมาเป็นระบบ',
        effects: { discipline: 8, managerTrust: 6, teammateBond: 5 },
      },
    ],
  },
  {
    id: 'dt_evt_man_natee_extra',
    category: 'tactics',
    clubId: DREAM_TEAM_CLUB_ID,
    titleEn: 'Extra Session with Man & Natee at Golden Dome',
    titleTh: 'ซ้อมพิเศษหลังเลิกกับ มั่น และ นที ที่ แดเนียล โกลเดน โดม',
    bodyEn:
      'Man keeps doing five stepovers inside the box without shooting once, while Natee runs non-stop for 40 minutes yet bounces every first touch two meters away.',
    bodyTh:
      'มั่น ล็อกหลบกองหลังจำลอง 5 ตลบหน้าประตูแต่ไม่ยอมง้างเท้ายิงสักที ส่วน นที วิ่งไม่มีหมด 40 นาทีเต็มแต่จับบอลแรกกระเด้งออกไป 2 เมตรทุกลูก',
    icon: 'boot',
    choices: [
      {
        id: 'drill_two_touch_finishing',
        labelEn: 'Organize a strict 2-touch control & immediate shot challenge',
        labelTh: 'ตั้งกติกาซ้อมจับ 2 จังหวะแล้วยิงทันทีเพื่อแก้จุดอ่อนให้ทั้งคู่และตัวเอง',
        stanceEn: 'Sharp Fundamentals',
        stanceTh: 'ขัดเกลาพื้นฐาน',
        checkStat: 'ballControl',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Man fires a clean finish, Natee cushions a beauty, and your touch sharpens!',
        resultTh: 'มั่น ยิงจบสกอร์เฉียบขึ้น นที จับบอลนิ่มลง และเฟิสต์ touch ของคุณก็พัฒนาขึ้นด้วย',
        effects: { teammateBond: 9, attributeBoost: { ballControl: 1, finishing: 1, shortPassing: 1 } },
      },
      {
        id: 'join_stamina_marathon',
        labelEn: 'Match Natee stride for stride in extra interval sprints',
        labelTh: 'ลงวิ่งสปรินต์ไล่ตามจังหวะของ นที แบบไม่มีพักรอบสนาม',
        stanceEn: 'Iron Engine',
        stanceTh: 'ปอดเหล็ก 90 นาที',
        checkStat: 'stamina',
        difficulty: 42,
        riskLevel: 'low',
        resultEn: 'Your lungs feel unstoppable while Natee hails your engine.',
        resultTh: 'ความฟิตพุ่งทะยานจน นที ยอมยกนิ้วให้ในความอึดของคุณ',
        effects: { morale: 7, attributeBoost: { stamina: 2 } },
      },
    ],
  },
  {
    id: 'dt_evt_daniel_sponsor_bonus',
    category: 'sponsorship',
    clubId: DREAM_TEAM_CLUB_ID,
    titleEn: 'Main Sponsor Daniel’s Golden Dome Bonus',
    titleTh: 'แดเนียล สปอนเซอร์หลักมอบโบนัสพิเศษแห่ง แดเนียล โกลเดน โดม',
    bodyEn:
      'Main Patron Daniel visits Daniel Golden Dome with fresh kits, sports science gadgets, and a promise to reward whoever shines in the next match.',
    bodyTh:
      'แดเนียล สปอนเซอร์รายใหญ่แวะมาตรวจเยี่ยมสนาม แดเนียล โกลเดน โดม พร้อมชุดแข่งใหม่และประกาศอัดฉีดพิเศษหากนักเตะโชว์ฟอร์มเด่นในเกมหน้า',
    icon: 'coin',
    choices: [
      {
        id: 'ask_for_squad_recovery_gear',
        labelEn: 'Ask Daniel to upgrade squad recovery & physio gear for everyone',
        labelTh: 'เสนอให้ แดเนียล อัปเกรดอุปกรณ์ฟื้นฟูร่างกายให้ทุกคนในทีม ดรีมทีม',
        stanceEn: 'Squad First',
        stanceTh: 'นึกถึงส่วนรวม',
        checkStat: 'integrity',
        difficulty: 34,
        riskLevel: 'low',
        resultEn: 'Daniel loves your leadership and hands you a modest stipend plus better recovery!',
        resultTh: 'แดเนียล ประทับใจความเป็นผู้นำของคุณและอนุมัติงบฟื้นฟูยกชุดพร้อมโบนัสติดกระเป๋า',
        effects: { money: 900, energy: 8, teammateBond: 10, managerTrust: 7 },
      },
      {
        id: 'accept_star_spotlight_incentive',
        labelEn: 'Sign Daniel’s personal promo challenge for a cash bonus',
        labelTh: 'รับคำท้าโปรโมตประจำสนาม แดเนียล โกลเดน โดม แลกเงินอัดฉีดส่วนตัว',
        stanceEn: 'Showtime Bonus',
        stanceTh: 'รับโบนัสท้าดวล',
        checkStat: 'fame',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Daniel signs a crisp bonus check for your next display.',
        resultTh: 'แดเนียล เซ็นเช็คโบนัสก้อนโตเตรียมไว้ให้คุณทันที',
        effects: { money: 1850, fame: 8, fanApproval: 6 },
      },
    ],
  },
  // ================= UNIFIED EDITION HIGH-STAKES CAREER DILEMMAS =================
  {
    id: 'evt_dilemma_european_giant_vs_loyalty',
    category: 'temptation',
    titleEn: 'Giant Club Temptation vs Hometown Loyalty',
    titleTh: 'สโมสรยักษ์ใหญ่ทาบซื้อตัว ปะทะ ศรัทธาแฟนบอลท้องถิ่น',
    bodyEn:
      'Tabloids leak that a continental powerhouse wants {playerName} immediately, while {clubName} supporters chant for you to stay and build a legacy.',
    bodyTh:
      'สื่อดังตีข่าวว่าสโมสรยักษ์ใหญ่ระดับทวีปกำลังจ้องคว้าตัว {playerName} ทันที ขณะที่แฟนบอล {clubName} พร้อมใจกันร้องเพลงขอให้คุณอยู่สร้างตำนานต่อ',
    icon: 'globe',
    choices: [
      {
        id: 'pledge_heart_to_club',
        labelEn: 'Publicly pledge loyalty to {clubName} for now',
        labelTh: 'ประกาศจุดยืนเคารพสัญญาและขอสู้เพื่อ {clubName} เต็มร้อย',
        stanceEn: 'Loyal Pillar',
        stanceTh: 'เสาหลักผู้ซื่อสัตย์',
        checkStat: 'integrity',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'The stadium erupts with love and {managerName} calls you untouchable.',
        resultTh: 'ทั้งสนามแซ่ซ้องศรัทธาและโค้ช {managerName} ยกคุณเป็นแกนหลักที่ขาดไม่ได้',
        effects: { fanApproval: 12, managerTrust: 10, integrity: 6, morale: 6 },
      },
      {
        id: 'flirt_with_giant_move',
        labelEn: 'Hint that every top pro dreams of the biggest stage',
        labelTh: 'ให้สัมภาษณ์เปิดทางว่านักเตะทุกคนย่อมใฝ่ฝันถึงเวทีระดับโลก',
        stanceEn: 'Global Ambition',
        stanceTh: 'ทะเยอทะยานสู่เวทีใหญ่',
        checkStat: 'fame',
        difficulty: 54,
        riskLevel: 'medium',
        resultEn: 'Your transfer stock and fame surge, though home fans feel uneasy.',
        resultTh: 'มูลค่าตลาดและชื่อเสียงของคุณพุ่งแรง แม้แฟนบอลเจ้าถิ่นจะเริ่มใจเสียเล็กน้อย',
        effects: { fame: 10, fanApproval: -7, managerTrust: -5, money: 15000 },
      },
    ],
  },
  {
    id: 'evt_dilemma_bench_money_vs_minutes',
    category: 'sponsorship',
    titleEn: 'Lucrative Super-Club Bench vs Guaranteed Pitch Time',
    titleTh: 'ข้อเสนอเงินก้อนโตแต่เป็นสำรอง ปะทะ โอกาสลงตัวจริงต่อเนื่อง',
    bodyEn:
      'An advisor dangles a glamorous image-rights contract at a stacked rival squad where minutes are scarce, contrasting sharply with steady growth at {clubName}.',
    bodyTh:
      'เอเจนต์ข้างกายนำดีลสิทธิภาพลักษณ์มูลค่าสูงมาเสนอ แต่แลกกับการนั่งสำรองในทีมรวมดารา สวนทางกับการลงตัวจริงพัฒนาฝีเท้าที่ {clubName}',
    icon: 'coin',
    choices: [
      {
        id: 'prioritize_match_minutes',
        labelEn: 'Turn down the golden bench and demand real pitch minutes',
        labelTh: 'ปฏิเสธเงินก้อนโตที่ต้องนั่งสำรอง แล้วเลือกพัฒนาฝีเท้าในสนามจริง',
        stanceEn: 'Craft First',
        stanceTh: 'ฝีเท้ามาก่อน',
        checkStat: 'discipline',
        difficulty: 45,
        riskLevel: 'low',
        resultEn: 'Your hunger impresses scouts and sharpens your instincts in training.',
        resultTh: 'ความกระหายลงเล่นของคุณเข้าตาแมวมองและทำให้จังหวะเกมคมขึ้นชัดเจน',
        effects: { discipline: 8, morale: 8, attributeBoost: { composure: 1, vision: 1 } },
      },
      {
        id: 'cash_in_brand_deal',
        labelEn: 'Sign the lucrative image-rights side clause immediately',
        labelTh: 'รับข้อเสนอส่วนแบ่งภาพลักษณ์มูลค่าสูงทันทีเพื่อความมั่นคงทางการเงิน',
        stanceEn: 'Financial Security',
        stanceTh: 'มั่นคงทางการเงิน',
        checkStat: 'fame',
        difficulty: 50,
        riskLevel: 'medium',
        resultEn: 'Your bank balance leaps, though coaches worry about distraction.',
        resultTh: 'ยอดเงินในบัญชีพุ่งสูงขึ้นทันตา แม้โค้ชจะเตือนให้รักษาสมาธิในสนาม',
        effects: { money: 32000, fame: 5, managerTrust: -5, discipline: -3 },
      },
    ],
  },
  {
    id: 'evt_dilemma_record_vs_team_sacrifice',
    category: 'tactics',
    titleEn: 'Personal Scoring Milestone vs Team Sacrifice',
    titleTh: 'สถิติยิงประตูส่วนตัว ปะทะ ชัยชนะของทีม',
    bodyEn:
      'With a tight title race looming, coaches ask {playerName} to drop deeper and occupy two markers so teammates get open tap-ins.',
    bodyTh:
      'ช่วงโค้งสำคัญของการลุ้นแชมป์ สตาฟฟ์โค้ชขอให้ {playerName} ถอยมาช่วยดึงตัวประกบ 2 คนเพื่อเปิดพื้นที่ให้เพื่อนร่วมทีมจบสกอร์',
    icon: 'tactics',
    choices: [
      {
        id: 'embrace_selfless_decoy',
        labelEn: 'Embrace the selfless tactical role for team glory',
        labelTh: 'ยอมเสียสละรับบทตัวดึงตัวประกบเพื่อชัยชนะสูงสุดของทีม',
        stanceEn: 'Team Captaincy',
        stanceTh: 'หัวใจเพื่อทีม',
        checkStat: 'workRate',
        difficulty: 48,
        riskLevel: 'low',
        resultEn: 'Your selfless runs earn locker-room reverence and massive manager trust.',
        resultTh: 'ความเสียสละของคุณชนะใจทุกคนในห้องแต่งตัวและสร้างศรัทธาแก่โค้ช',
        effects: { managerTrust: 12, teammateBond: 12, integrity: 6, attributeBoost: { positioning: 1 } },
      },
      {
        id: 'insist_on_spearhead_role',
        labelEn: 'Lobby {managerName} to feed you as the main finisher',
        labelTh: 'ขอโอกาส {managerName} ให้ทีมปั้นบอลมาที่คุณในฐานะตัวจบสกอร์หลัก',
        stanceEn: 'Alpha Finisher',
        stanceTh: 'เพชฌฆาตหมายเลข 1',
        checkStat: 'finishing',
        difficulty: 58,
        riskLevel: 'medium',
        resultEn: 'You back up your demand in shooting drills, sharpening your killer edge.',
        resultTh: 'คุณพิสูจน์ด้วยความคมในสนามซ้อมจนเพื่อนร่วมทีมยอมส่งบอลจังหวะสุดท้ายให้',
        backfireEn: 'Asking for special treatment grates on teammates until you deliver on matchday.',
        backfireTh: 'การขอสิทธิพิเศษทำให้เพื่อนร่วมทีมบางคนแอบหมั่นไส้เล็กน้อย',
        effects: { fame: 5, teammateBond: -5, attributeBoost: { finishing: 1, shotPower: 1 } },
      },
    ],
  },
  {
    id: 'evt_dilemma_world_cup_injury_risk',
    category: 'form',
    titleEn: 'Playing Through a Knock Ahead of National Duty',
    titleTh: 'ฝืนอาการล้าลงสนาม ปะทะ ถนอมร่างกายเพื่อศึกใหญ่',
    bodyEn:
      'An international call-up window is near, yet {playerName} feels a tight calf after {clubName} double sessions.',
    bodyTh:
      'ทัวร์นาเมนต์ทีมชาติใกล้เข้ามาทุกที แต่ {playerName} รู้สึกกล้ามเนื้อน่องตึงหลังซ้อมหนัก 2 มื้อที่ {clubName}',
    icon: 'heart',
    choices: [
      {
        id: 'smart_medical_management',
        labelEn: 'Follow physio load-management protocol strictly',
        labelTh: 'ปฏิบัติตามโปรแกรมถนอมกล้ามเนื้อของทีมแพทย์อย่างเคร่งครัด',
        stanceEn: 'Long-Term Peak',
        stanceTh: 'รักษาระยะยาว',
        checkStat: 'stamina',
        difficulty: 40,
        riskLevel: 'low',
        resultEn: 'Your calf loosens right on schedule so you hit peak sharpness later.',
        resultTh: 'อาการตึงคลายตัวทันเวลาและทำให้ร่างกายพร้อมเต็มถังในระยะยาว',
        effects: { energy: 14, morale: 4, discipline: 6 },
      },
      {
        id: 'push_through_for_badge',
        labelEn: 'Tape it up and push through every training sprint',
        labelTh: 'พันเทปลงซ้อมเต็มสปีดเพื่อแสดงสปิริตไม่ยอมถอย',
        stanceEn: 'Warrior Spirit',
        stanceTh: 'หัวใจนักสู้',
        checkStat: 'workRate',
        difficulty: 58,
        riskLevel: 'high',
        resultEn: 'Fans admire your grit as you power through the session.',
        resultTh: 'แฟนบอลยกย่องหัวใจนักรบที่คุณกัดฟันซ้อมจนจบครบทุกด่าน',
        backfireEn: 'Your legs feel drained after pushing into the red zone.',
        backfireTh: 'การฝืนเกินลิมิตทำให้พลังความฟิตลดฮวบลงอย่างเห็นได้ชัด',
        effects: { fanApproval: 8, managerTrust: 7, energy: -14 },
      },
    ],
  },
  {
    id: 'evt_dilemma_sponsor_vs_dressing_room',
    category: 'sponsorship',
    titleEn: 'Luxury Sponsor Gala vs Squad Bonding Night',
    titleTh: 'งานกาล่าสปอนเซอร์หรู ปะทะ คืนรวมใจเพื่อนร่วมทีม',
    bodyEn:
      'A high-paying luxury watch sponsor schedules an exclusive photoshoot on the exact evening {clubName} veterans host a team dinner.',
    bodyTh:
      'สปอนเซอร์นาฬิกาหรูจองคิวถ่ายแฟชั่นกิตติมศักดิ์ตรงกับคืนที่แข้งเก๋า {clubName} นัดกินข้าวกระชับความสัมพันธ์ทั้งทีมพอดิบพอดี',
    icon: 'mic',
    choices: [
      {
        id: 'join_squad_dinner',
        labelEn: 'Reschedule the gala and dine with the squad',
        labelTh: 'ขอเลื่อนคิวสปอนเซอร์เพื่อร่วมโต๊ะอาหารกับเพื่อนร่วมทีม',
        stanceEn: 'Brotherhood',
        stanceTh: 'สายสัมพันธ์ทีม',
        checkStat: 'integrity',
        difficulty: 44,
        riskLevel: 'low',
        resultEn: 'Teammates salute your priorities and chemistry inside the box improves.',
        resultTh: 'เพื่อนร่วมทีมซาบซึ้งใจและความเข้าขาในสนามแน่นแฟ้นขึ้นทันตา',
        effects: { teammateBond: 14, managerTrust: 6, morale: 8 },
      },
      {
        id: 'attend_sponsor_gala',
        labelEn: 'Attend the red-carpet gala for a massive appearance check',
        labelTh: 'เดินพรมแดงร่วมงานกาล่าเพื่อรับค่าตัวและขยายฐานแฟนคลับโลก',
        stanceEn: 'Superstar Brand',
        stanceTh: 'แบรนด์ระดับโลก',
        checkStat: 'fame',
        difficulty: 50,
        riskLevel: 'medium',
        resultEn: 'Photographers flash non-stop and your wallet grows noticeably heavier.',
        resultTh: 'แสงแฟลชรัวไม่หยุดพร้อมเช็คค่าตัวก้อนโตเข้าบัญชีทันที',
        effects: { money: 24000, fame: 9, teammateBond: -6 },
      },
    ],
  },
  {
    id: 'evt_dilemma_captaincy_stand',
    category: 'locker_room',
    titleEn: 'Dressing-Room Rift: Defend Rookie or Back Veterans',
    titleTh: 'รอยร้าวในห้องแต่งตัว: ปกป้องดาวรุ่ง หรือ เคียงข้างแข้งเก๋า',
    bodyEn:
      'After a costly turnover at {clubName}, senior leaders scold an academy teenager harshly while everyone watches how {playerName} reacts.',
    bodyTh:
      'หลังเกมที่พลาดเสียประตูจากลูกจ่ายพลาด แข้งซีเนียร์ใน {clubName} ตำหนิดาวรุ่งอย่างรุนแรงท่ามกลางสายตาทุกคนที่จับจ้องปฏิกิริยาของ {playerName}',
    icon: 'shield',
    choices: [
      {
        id: 'shield_the_youngster',
        labelEn: 'Step in calmly to shield the teenager and refocus everyone',
        labelTh: 'ก้าวเข้ามาไกล่เกลี่ยอย่างสงบเพื่อปกป้องรุ่นน้องและดึงโฟกัสทั้งทีมกลับมา',
        stanceEn: 'True Captain',
        stanceTh: 'กัปตันตัวจริง',
        checkStat: 'composure',
        difficulty: 50,
        riskLevel: 'low',
        resultEn: 'Respect ripples across both veterans and rookies; leadership traits shine.',
        resultTh: 'ทั้งแข้งเก๋าและดาวรุ่งต่างยอมรับในภาวะผู้นำที่เยือกเย็นของคุณ',
        effects: { teammateBond: 10, integrity: 8, managerTrust: 8, morale: 7 },
      },
      {
        id: 'enforce_ruthless_standards',
        labelEn: 'Agree that elite football leaves zero room for soft mistakes',
        labelTh: 'ย้ำมาตรฐานระดับสูงว่าฟุตบอลอาชีพไม่มีที่ว่างให้ความผิดพลาดซ้ำซาก',
        stanceEn: 'Iron Standard',
        stanceTh: 'มาตรฐานเหล็กกล้า',
        checkStat: 'discipline',
        difficulty: 52,
        riskLevel: 'medium',
        resultEn: 'Veterans nod hard and training intensity spikes the very next morning.',
        resultTh: 'แข้งเก๋าพยักหน้ารับและบรรยากาศซ้อมวันรุ่งขึ้นเข้มข้นขึ้นทันตา',
        effects: { discipline: 9, managerTrust: 6, teammateBond: -3, attributeBoost: { workRate: 1 } },
      },
    ],
  },
];

export const CURATED_LIFE_EVENTS: LifeEvent[] = [
  ...BASE_CURATED_LIFE_EVENTS.map(makeEvent),
  ...DOMAIN_LOCKER_AND_RIVALS_EVENTS,
  ...DOMAIN_MEDIA_AND_SPONSOR_EVENTS,
  ...DOMAIN_MANAGER_AND_FAMILY_EVENTS,
  ...DOMAIN_INJURY_AND_INTERNATIONAL_EVENTS,
  ...THREE_STAGE_STORY_CHAINS,
];

function getCheckStatValue(player: PlayerState, stat?: LifeEventCheckStat): number {
  if (!stat) return 55;
  if (stat === 'discipline') return player.discipline;
  if (stat === 'integrity') return player.integrity;
  if (stat === 'morale') return player.morale;
  if (stat === 'fame') return player.fame;
  if (stat === 'familyBond') return player.familyBond;
  if (stat === 'managerTrust') return player.managerTrust;
  if (stat === 'fanApproval') return player.fanApproval;
  return player.attributes[stat] ?? 55;
}

function buildDynamicEventTokenReplacer(
  event: LifeEvent,
  player: PlayerState,
  world: WorldState,
): (text: string, isTh: boolean) => string {
  const club = world.clubs[player.contract.clubId];
  const nation = world.nations.find((n) => n.id === player.birth.nationId);
  const ratings = player.recentMatchRatings ?? [];
  const lastRating =
    ratings.length > 0 ? ratings[ratings.length - 1]!.toFixed(1) : '6.8';
  const avgRecentRating =
    ratings.length > 0
      ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
      : 6.8;

  const formSummaryEn =
    avgRecentRating >= 7.6
      ? 'blistering hot streak'
      : avgRecentRating >= 6.8
        ? 'steady match rhythm'
        : 'tough confidence patch';
  const formSummaryTh =
    avgRecentRating >= 7.6
      ? 'ฟอร์มร้อนแรงสุดขีด'
      : avgRecentRating >= 6.8
        ? 'ฟอร์มสม่ำเสมอมั่นใจ'
        : 'ช่วงที่ต้องเรียกความมั่นใจกลับมา';

  const tierNum = club?.tier ?? 1;
  const leagueTierEn = tierNum === 0 ? 'Grassroots Academy' : `Division ${tierNum}`;
  const leagueTierTh = tierNum === 0 ? 'อะคาเดมีเยาวชน' : `ดิวิชัน ${tierNum}`;

  const storyTokens = buildPersonalStoryTokenContext(player, world);
  const primaryTeammate =
    world.teammates.find((t) => !t.isRival && t.roleTag === 'best_friend') ??
    world.teammates.find((t) => !t.isRival) ??
    world.teammates[0];
  const rivalTeammate =
    player.squadRivalry?.rivalName ??
    world.teammates.find((t) => t.isRival)?.name ??
    storyTokens.rivalTeammateName;
  const eternalRivalName =
    world.prodigyRivals?.[0]?.name ??
    rivalTeammate ??
    storyTokens.rivalTeammateName;
  const sponsorNameEn = player.offPitch?.activeSponsor?.brandEn ?? 'Apex Athletics';
  const sponsorNameTh = player.offPitch?.activeSponsor?.brandTh ?? 'Apex Athletics';
  const chainMemory = resolveChainMemoryCallback(event.chainId, player.storyFlags);

  return (str: string, isTh: boolean): string => {
    const withMemory = str.replace(
      /\{chainMemory\}/g,
      isTh ? chainMemory.th : chainMemory.en,
    );
    const replaced = withMemory
      .replace(/\{playerName\}/g, player.name)
      .replace(/\{age\}/g, String(player.age))
      .replace(
        /\{clubName\}/g,
        isTh ? club?.nameTh ?? club?.name ?? 'สโมสร' : club?.name ?? 'Club',
      )
      .replace(/\{managerName\}/g, club?.managerName ?? (isTh ? 'ผู้จัดการทีม' : 'Coach'))
      .replace(
        /\{nationName\}/g,
        isTh ? nation?.nameTh ?? 'บ้านเกิด' : nation?.nameEn ?? 'Home',
      )
      .replace(/\{leagueTier\}/g, isTh ? leagueTierTh : leagueTierEn)
      .replace(
        /\{teammateName\}/g,
        primaryTeammate?.name ?? storyTokens.bestFriendName ?? (isTh ? 'เพื่อนร่วมทีม' : 'Teammate'),
      )
      .replace(/\{bestFriendName\}/g, storyTokens.bestFriendName)
      .replace(
        /\{rivalName\}/g,
        rivalTeammate ?? (isTh ? 'คู่แข่งตัวฉกาจ' : 'Rival'),
      )
      .replace(/\{eternalRivalName\}/g, eternalRivalName)
      .replace(/\{sponsorName\}/g, isTh ? sponsorNameTh : sponsorNameEn)
      .replace(/\{formSummary\}/g, isTh ? formSummaryTh : formSummaryEn)
      .replace(/\{lastRating\}/g, lastRating)
      .replace(
        /\{formerClubName\}/g,
        isTh ? storyTokens.formerClubTh : storyTokens.formerClubEn,
      )
      .replace(/\{formerCoachName\}/g, storyTokens.formerCoachName)
      .replace(/\{rivalTeammateName\}/g, storyTokens.rivalTeammateName)
      .replace(
        /\{finalOpponentName\}/g,
        isTh ? storyTokens.finalOpponentTh : storyTokens.finalOpponentEn,
      )
      .replace(/\{droughtMatches\}/g, storyTokens.droughtMatches);

    return isTh ? enforceThaiBilateralSpacing(replaced) : replaced;
  };
}

export function resolveEventNarrative(
  event: LifeEvent,
  player: PlayerState,
  world: WorldState,
): { titleEn: string; titleTh: string; bodyEn: string; bodyTh: string } {
  const replaceTokens = buildDynamicEventTokenReplacer(event, player, world);
  return {
    titleEn: replaceTokens(event.titleEn, false),
    titleTh: replaceTokens(event.titleTh, true),
    bodyEn: replaceTokens(event.bodyEn, false),
    bodyTh: replaceTokens(event.bodyTh, true),
  };
}

function isEventCompatibleWithMode(evt: LifeEvent, isManagerMode: boolean): boolean {
  if (isManagerMode) {
    return Boolean(
      evt.managerEraOnly ||
        evt.includeInManagerMode ||
        evt.domain === 'manager_boardroom',
    );
  }
  return !evt.managerEraOnly;
}

function weightedRandomEventPick(
  pool: LifeEvent[],
  seenMap: NonNullable<PlayerState['seenEventHistory']>,
  rng: () => number,
): LifeEvent {
  if (pool.length <= 1) return pool[0]!;
  let totalWeight = 0;
  const weights = pool.map((evt) => {
    const seen = seenMap[evt.id];
    const w = !seen || seen.count === 0 ? 10 : 1;
    totalWeight += w;
    return w;
  });
  let roll = rng() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

export function pickWeeklyLifeEvent(
  player: PlayerState,
  world: WorldState,
  seed: string,
  options?: { isManagerMode?: boolean },
): { event: LifeEvent; consumedFollowUpIndex: number | null } {
  const rng = seededRandom(seed);
  const flags = player.storyFlags ?? {};
  const club = world.clubs[player.contract.clubId];
  const clubTier = club?.tier ?? 1;
  const isManagerMode = Boolean(options?.isManagerMode);
  const seenMap = player.seenEventHistory ?? {};
  const currentAbsWeek = (world.season - 1) * 40 + world.week;

  // 1. Check scheduled multi-week follow-up chains first (Stage 2 -> Stage 3)
  const followUps = player.pendingFollowUps ?? [];
  for (let i = 0; i < followUps.length; i++) {
    const fu = followUps[i]!;
    const due =
      world.season > fu.triggerSeason ||
      (world.season === fu.triggerSeason && world.week >= fu.triggerWeek);
    if (due) {
      const target =
        CURATED_LIFE_EVENTS.find((e) => e.id === fu.eventId) ??
        PERSONAL_STORY_EVENTS.find((e) => e.id === fu.eventId);
      if (target && isEventCompatibleWithMode(target, isManagerMode)) {
        return { event: target, consumedFollowUpIndex: i };
      }
    }
  }

  // 2. Prioritize save-history-triggered Personal Story Moments in Player Career Mode
  if (!isManagerMode) {
    const personalEligible = evaluateEligiblePersonalStories(player, world);
    if (personalEligible.length > 0 && rng() < 0.45) {
      const chosenSpec = personalEligible[Math.floor(rng() * personalEligible.length)]!;
      return { event: chosenSpec.event, consumedFollowUpIndex: null };
    }
  }

  // 3. Filter eligible Stage-1 / standalone curated events with strict anti-repetition & 120-week cooldown
  const passesBaseFilters = (evt: LifeEvent): boolean => {
    if ((evt.chainStage ?? 1) > 1) return false;
    if (!isEventCompatibleWithMode(evt, isManagerMode)) return false;
    if (evt.minAge !== undefined && player.age < evt.minAge) return false;
    if (evt.maxAge !== undefined && player.age > evt.maxAge) return false;
    if (evt.minTier !== undefined && clubTier < evt.minTier) return false;
    if (evt.maxTier !== undefined && clubTier > evt.maxTier) return false;
    if (evt.minFame !== undefined && player.fame < evt.minFame) return false;
    if (evt.clubId && club?.id !== evt.clubId) return false;
    if (evt.requiredFlag && !flags[evt.requiredFlag]) return false;
    if (evt.forbiddenFlag && flags[evt.forbiddenFlag]) return false;
    return true;
  };

  const eligibleStrict = CURATED_LIFE_EVENTS.filter((evt) => {
    if (!passesBaseFilters(evt)) return false;
    const seen = seenMap[evt.id];
    if (evt.oneTimeOnly && seen && seen.count > 0) return false;
    if (seen && seen.count > 0) {
      const seenAbsWeek = (seen.lastSeason - 1) * 40 + seen.lastWeek;
      if (currentAbsWeek - seenAbsWeek < 120) return false;
    }
    return true;
  });

  if (club?.id === DREAM_TEAM_CLUB_ID && !isManagerMode) {
    const dreamTeamEvents = eligibleStrict.filter((evt) => evt.clubId === DREAM_TEAM_CLUB_ID);
    if (dreamTeamEvents.length > 0 && rng() < 0.38) {
      return {
        event: weightedRandomEventPick(dreamTeamEvents, seenMap, rng),
        consumedFollowUpIndex: null,
      };
    }
  }

  if (eligibleStrict.length > 0) {
    return {
      event: weightedRandomEventPick(eligibleStrict, seenMap, rng),
      consumedFollowUpIndex: null,
    };
  }

  // Graceful fallback if all eligible events are on 120-week cooldown (never replays oneTimeOnly)
  const fallbackPool = CURATED_LIFE_EVENTS.filter((evt) => {
    if (!passesBaseFilters(evt)) return false;
    const seen = seenMap[evt.id];
    if (evt.oneTimeOnly && seen && seen.count > 0) return false;
    return true;
  });

  if (fallbackPool.length > 0) {
    return {
      event: weightedRandomEventPick(fallbackPool, seenMap, rng),
      consumedFollowUpIndex: null,
    };
  }

  const emergencyPool = CURATED_LIFE_EVENTS.filter(
    (evt) =>
      (evt.chainStage ?? 1) === 1 &&
      isEventCompatibleWithMode(evt, isManagerMode) &&
      !evt.requiredFlag &&
      (!evt.clubId || club?.id === evt.clubId),
  );
  const finalPool = emergencyPool.length > 0 ? emergencyPool : CURATED_LIFE_EVENTS;
  return {
    event: weightedRandomEventPick(finalPool, seenMap, rng),
    consumedFollowUpIndex: null,
  };
}

export function resolveInteractiveLifeEvent(
  player: PlayerState,
  world: WorldState,
  event: LifeEvent,
  choice: LifeEventChoice,
  seed = `${player.name}_${world.season}_${world.week}_${event.id}_${choice.id}`,
): ResolvedLifeEventResult {
  const rng = seededRandom(seed);
  const next: PlayerState = {
    ...player,
    attributes: { ...player.attributes },
    storyFlags: { ...(player.storyFlags ?? {}) },
    pendingFollowUps: [...(player.pendingFollowUps ?? [])],
    unlockedTraits: [...player.unlockedTraits],
    seenEventHistory: { ...(player.seenEventHistory ?? {}) },
  };

  const statValue = getCheckStatValue(player, choice.checkStat);
  const difficulty = choice.difficulty ?? 42;
  const luckRoll = Math.round((rng() - 0.38) * 32); // -12..+20 range leaning fair
  const gritBonus = Math.round((player.birth.gritBonus ?? 0) * 0.6);
  const talentLuck = computeTalentModifiers(player.birth?.talents).lifeEventLuckBonus;
  const rollScore = statValue + gritBonus + talentLuck + luckRoll;

  let tier: LifeEventOutcomeTier = 'success';
  if (choice.riskLevel === 'high' && rollScore < difficulty) {
    tier = 'backfire';
  } else if (choice.riskLevel === 'medium' && rollScore < difficulty - 8) {
    tier = 'backfire';
  } else if (rollScore >= difficulty + 18) {
    tier = 'critical';
  }

  const mult = tier === 'critical' ? 1.35 : tier === 'backfire' ? 0.4 : 1.0;

  const beforeMoney = next.money;
  const beforeMorale = next.morale;
  const beforeEnergy = next.energy;
  const beforeDisc = next.discipline;
  const beforeFame = next.fame;
  const beforeTrust = next.managerTrust;
  const beforeFan = next.fanApproval;
  const beforeInt = next.integrity;
  const beforeFam = next.familyBond;

  const e = choice.effects;
  if (e.money) {
    const scaledMoney =
      e.money > 0 ? Math.round(e.money * mult) : e.money;
    next.money = Math.max(0, next.money + scaledMoney);
  }
  if (e.morale) {
    const delta =
      tier === 'backfire' && e.morale > 0
        ? -Math.max(3, Math.round(e.morale * 0.5))
        : Math.round(e.morale * mult);
    next.morale = clamp(next.morale + delta, 5, 100);
  }
  if (e.energy) {
    const delta =
      tier === 'backfire' && e.energy < 0
        ? Math.round(e.energy * 1.35)
        : Math.round(e.energy * (e.energy > 0 ? mult : 1));
    next.energy = clamp(next.energy + delta, 5, 100);
  }
  if (e.discipline) {
    const delta = tier === 'backfire' && e.discipline > 0 ? 0 : Math.round(e.discipline * mult);
    next.discipline = clamp(next.discipline + delta, 5, 100);
  }
  if (e.fame) {
    const delta =
      tier === 'backfire' && e.fame > 0 ? Math.round(e.fame * 0.4) : Math.round(e.fame * mult);
    next.fame = clamp(next.fame + delta, 0, 100);
  }
  if (e.managerTrust) {
    const delta =
      tier === 'backfire' && e.managerTrust > 0 ? -4 : Math.round(e.managerTrust * mult);
    next.managerTrust = clamp(next.managerTrust + delta, 5, 100);
  }
  if (e.fanApproval) {
    const delta =
      tier === 'backfire' && e.fanApproval > 0 ? -5 : Math.round(e.fanApproval * mult);
    next.fanApproval = clamp(next.fanApproval + delta, 5, 100);
  }
  if (e.familyBond) {
    next.familyBond = clamp(next.familyBond + Math.round(e.familyBond * mult), 5, 100);
  }
  if (e.integrity) {
    next.integrity = clamp(next.integrity + Math.round(e.integrity * mult), 0, 100);
  }
  if (e.triggerScandal) {
    next.scandalsCount += 1;
  }

  const attributeDeltas: Partial<Record<keyof Attributes, number>> = {};
  if (e.attributeBoost && tier !== 'backfire') {
    for (const [k, delta] of Object.entries(e.attributeBoost)) {
      if (!delta) continue;
      const key = k as keyof Attributes;
      if (key in next.attributes) {
        const beforeAttr = next.attributes[key] ?? 50;
        const boost = tier === 'critical' ? delta + 1 : delta;
        const afterAttr = clamp(beforeAttr + boost, 10, 99);
        if (afterAttr !== beforeAttr) {
          attributeDeltas[key] = afterAttr - beforeAttr;
        }
        next.attributes[key] = afterAttr;
      }
    }
    next.ovr = calculateOvr(next.attributes, next.primaryRole);
  }

  if (choice.setsFlag) {
    next.storyFlags![choice.setsFlag] = true;
  }
  if (choice.clearFlag) {
    delete next.storyFlags![choice.clearFlag];
  }
  if (choice.triggersFollowUp) {
    const rawTargetWeek = world.week + choice.triggersFollowUp.delayWeeks;
    const seasonShift = Math.floor((rawTargetWeek - 1) / 40);
    const triggerSeason = world.season + seasonShift;
    const triggerWeek = ((rawTargetWeek - 1) % 40) + 1;
    const followUp: PendingStoryFollowUp = {
      eventId: choice.triggersFollowUp.eventId,
      triggerWeek,
      triggerSeason,
      contextTag: event.id,
    };
    const alreadyQueued = next.pendingFollowUps!.some((f) => f.eventId === followUp.eventId);
    if (!alreadyQueued) {
      next.pendingFollowUps!.push(followUp);
    }
  }

  let unlockedTrait: PlaystyleTraitId | undefined;
  if (choice.unlockTraitChance && tier === 'critical') {
    const pool: PlaystyleTraitId[] = ['dead_ball', 'flair_wizard', 'orchestrator', 'poacher'];
    const candidate = pool.find((t) => !next.unlockedTraits.includes(t));
    if (candidate) {
      next.unlockedTraits.push(candidate);
      unlockedTrait = candidate;
    }
  }

  const unlockedSignatureMoveId: string | undefined = undefined;

  // Record anti-repetition history on the player save
  const prevSeen = next.seenEventHistory![event.id];
  next.seenEventHistory![event.id] = {
    count: (prevSeen?.count ?? 0) + 1,
    lastSeason: world.season,
    lastWeek: world.week,
    lastOutcome: tier,
  };

  let workingWorld: WorldState = world;
  let teammateName: string | undefined;
  let teammateBondDelta: number | undefined;

  if (e.teammateBond) {
    const curOff = next.offPitch ?? {
      languageFluency: {},
      teammateChemistryBoost: 0,
      mediaSavvy: 0,
      activeSponsor: null,
      completedActivitiesThisWeek: [],
      ventureCycles: {},
    };
    const chemDelta =
      tier === 'backfire' && e.teammateBond > 0 ? -2 : Math.round(e.teammateBond * 0.45 * mult);
    next.offPitch = {
      ...curOff,
      teammateChemistryBoost: clamp(curOff.teammateChemistryBoost + chemDelta, -15, 25),
    };

    const rawBondDelta =
      tier === 'backfire' && e.teammateBond > 0 ? -3 : Math.round(e.teammateBond * mult);
    const targetMate =
      workingWorld.teammates.find((t) => !t.isRival && t.roleTag === 'best_friend') ??
      workingWorld.teammates.find((t) => !t.isRival) ??
      workingWorld.teammates[0];
    if (targetMate && rawBondDelta !== 0) {
      teammateName = targetMate.name;
      teammateBondDelta = rawBondDelta;
      workingWorld = {
        ...workingWorld,
        teammates: workingWorld.teammates.map((t) =>
          t.id === targetMate.id
            ? { ...t, relationship: clamp(t.relationship + rawBondDelta, -100, 100) }
            : t,
        ),
      };
      if (next.lockerRoom) {
        next.lockerRoom = {
          ...next.lockerRoom,
          contacts: next.lockerRoom.contacts.map((c) =>
            c.id === targetMate.id || c.name === targetMate.name
              ? { ...c, relationship: clamp(c.relationship + rawBondDelta, -100, 100) }
              : c,
          ),
        };
      }
    }
  }

  const storyOutcome = applyPersonalStoryOutcome(next, workingWorld, event.id, choice.id);
  const finalizedPlayer = storyOutcome.player;
  const finalizedWorld = storyOutcome.world ?? workingWorld;

  const replaceTokens = buildDynamicEventTokenReplacer(event, finalizedPlayer, finalizedWorld);

  const rawEn =
    tier === 'critical' && choice.criticalEn
      ? choice.criticalEn
      : tier === 'backfire' && choice.backfireEn
        ? choice.backfireEn
        : choice.resultEn;
  const rawTh =
    tier === 'critical' && choice.criticalTh
      ? choice.criticalTh
      : tier === 'backfire' && choice.backfireTh
        ? choice.backfireTh
        : choice.resultTh;

  return {
    tier,
    rollScore,
    difficulty,
    statValue,
    narrativeEn: replaceTokens(rawEn, false),
    narrativeTh: replaceTokens(rawTh, true),
    unlockedTrait,
    unlockedSignatureMoveId,
    teammateName,
    teammateBondDelta,
    attributeDeltas: Object.keys(attributeDeltas).length > 0 ? attributeDeltas : undefined,
    resolvedSceneBackdrop: inferEventBackdrop(event),
    deltaSummary: {
      money: finalizedPlayer.money - beforeMoney,
      morale: finalizedPlayer.morale - beforeMorale,
      energy: finalizedPlayer.energy - beforeEnergy,
      discipline: finalizedPlayer.discipline - beforeDisc,
      fame: finalizedPlayer.fame - beforeFame,
      managerTrust: finalizedPlayer.managerTrust - beforeTrust,
      fanApproval: finalizedPlayer.fanApproval - beforeFan,
      integrity: finalizedPlayer.integrity - beforeInt,
      familyBond: finalizedPlayer.familyBond - beforeFam,
      teammateBond: teammateBondDelta,
    },
    player: finalizedPlayer,
    world: finalizedWorld,
  };
}
