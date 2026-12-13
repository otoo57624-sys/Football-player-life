import { enforceThaiBilateralSpacing } from './i18n';
import { createRng } from '../engine/prng';
import type {
  HighlightActionType,
  HighlightScenarioType,
  HighlightSignatureOption,
  PixelIconId,
  PlayerState,
  PositionGroup,
  SignatureMove,
  SignatureMoveCategory,
  SignatureMoveCutInEffect,
  SignatureMovePositionScope,
  SignatureMoveRarity,
  SignatureMoveSfxProfile,
  TrainingFocus,
} from '../engine/types';

type RawSignatureMoveSpec = {
  id: string;
  nameEn: string;
  nameTh: string;
  category: SignatureMoveCategory;
  rarity: SignatureMoveRarity;
  compatiblePositions: SignatureMovePositionScope[];
  staminaCost: number;
  cooldownMinutes: number;
  descriptionEn: string;
  descriptionTh: string;
  cutInEffectType: SignatureMoveCutInEffect;
  sfxProfile: SignatureMoveSfxProfile;
  baseAction: HighlightActionType;
  compatibleScenarios: HighlightScenarioType[];
  powerBonus: number;
};

const RAW_SIGNATURE_MOVES: RawSignatureMoveSpec[] = [
  // ================= CATEGORY 1: SHOOTING & FINISHING (10) =================
  {
    id: 'sig_shoot_01',
    nameEn: 'Crimson Knuckle Drive',
    nameTh: 'ลูกยิงส่ายเพลิงกัลป์',
    category: 'SHOOTING',
    rarity: 'MYTHIC',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 16,
    cooldownMinutes: 35,
    descriptionEn: 'Strike cleanly through the center of the ball so it dips violently mid-flight like red fire.',
    descriptionTh: 'ซัดเข้ากลางลูกแบบไร้สปิน ให้บอลส่ายหลอกผู้รักษาประตูแล้วมุดลงพื้นอย่างรุนแรง',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'power_shot',
    compatibleScenarios: ['one_on_one', 'edge_of_box', 'free_kick'],
    powerBonus: 22,
  },
  {
    id: 'sig_shoot_02',
    nameEn: 'Bangkok Bicycle Eclipse',
    nameTh: 'จักรยานอากาศจันทร์ดับ',
    category: 'SHOOTING',
    rarity: 'EPIC',
    compatiblePositions: ['FWD'],
    staminaCost: 15,
    cooldownMinutes: 30,
    descriptionEn: 'Launch airborne upside-down to whip an unstoppable bicycle volley inside the box.',
    descriptionTh: 'ลอยตัวกลับหลังฟาดบอลกลางอากาศเข้ากรอบอย่างงดงามเหนือจินตนาการ',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'first_time_volley',
    compatibleScenarios: ['wing_cross', 'corner_kick', 'edge_of_box'],
    powerBonus: 19,
  },
  {
    id: 'sig_shoot_03',
    nameEn: 'Trivela Ghost Curve',
    nameTh: 'ไซด์ก้อยวิญญาณหลอน',
    category: 'SHOOTING',
    rarity: 'RARE',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 12,
    cooldownMinutes: 25,
    descriptionEn: 'Snap the outside of the boot so the shot bends outward before curling back inside the post.',
    descriptionTh: 'ดีดไซด์ก้อยด้วยข้างเท้าด้านนอก ให้บอลโค้งหลอกทิศทางพุ่งหนีมือโกล์',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'finesse_shot',
    compatibleScenarios: ['one_on_one', 'edge_of_box', 'free_kick'],
    powerBonus: 16,
  },
  {
    id: 'sig_shoot_04',
    nameEn: 'Thunderbolt First-Time Volley',
    nameTh: 'วอลเลย์สายฟ้าฟาด',
    category: 'SHOOTING',
    rarity: 'EPIC',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 14,
    cooldownMinutes: 28,
    descriptionEn: 'Smash an arriving cross or rebound without touching it down, unleashing thunder velocity.',
    descriptionTh: 'หวดบอลที่ลอยมาในจังหวะเดียวโดยไม่ต้องจับ บอลพุ่งปานสายฟ้าสู่ตาข่าย',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'first_time_volley',
    compatibleScenarios: ['wing_cross', 'edge_of_box', 'corner_kick'],
    powerBonus: 19,
  },
  {
    id: 'sig_shoot_05',
    nameEn: 'Panenka Ice Chip',
    nameTh: 'ชิปปาเนนก้าเยือกแข็ง',
    category: 'SHOOTING',
    rarity: 'RARE',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 10,
    cooldownMinutes: 24,
    descriptionEn: 'Freeze the goalkeeper with sheer nerve and float a feather-soft chip down the center.',
    descriptionTh: 'ตักบอลเบา ๆ กลางประตูอย่างเลือดเย็นในจังหวะดวลจุดโทษหรือหลุดเดี่ยว',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'panenka_chip',
    compatibleScenarios: ['penalty_kick', 'one_on_one'],
    powerBonus: 17,
  },
  {
    id: 'sig_shoot_06',
    nameEn: 'Zero-Angle Scorpion Sting',
    nameTh: 'หางแมงป่องมุมอับ',
    category: 'SHOOTING',
    rarity: 'MYTHIC',
    compatiblePositions: ['FWD'],
    staminaCost: 16,
    cooldownMinutes: 35,
    descriptionEn: 'Flick the heel behind your back from an impossible byline angle into the far top corner.',
    descriptionTh: 'ตวัดส้นเท้ากลับหลังเหนือศีรษะจากมุมแคบติดเส้นหลังจนโกล์ได้แต่ยืนมอง',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'near_post_flick',
    compatibleScenarios: ['wing_cross', 'corner_kick', 'one_on_one'],
    powerBonus: 22,
  },
  {
    id: 'sig_shoot_07',
    nameEn: 'Twin-Step Power Cannon',
    nameTh: 'ปืนใหญ่สองจังหวะ',
    category: 'SHOOTING',
    rarity: 'COMMON',
    compatiblePositions: ['ALL'],
    staminaCost: 11,
    cooldownMinutes: 20,
    descriptionEn: 'Shorten your run-up to fire a shockingly heavy long-range cannon before blockers react.',
    descriptionTh: 'ง้างยิงระยะสั้นแต่ถ่ายน้ำหนักเต็มแรง ส่งลูกพุ่งทะลุบล็อกจากนอกกรอบ',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'long_strike',
    compatibleScenarios: ['edge_of_box', 'midfield_break'],
    powerBonus: 13,
  },
  {
    id: 'sig_shoot_08',
    nameEn: 'Low-Driven Serpent Strike',
    nameTh: 'ลูกยิงเลียดอสรพิษ',
    category: 'SHOOTING',
    rarity: 'COMMON',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 10,
    cooldownMinutes: 18,
    descriptionEn: 'Thread a razor-low daisy-cutter hugging the turf past outstretched keeper gloves.',
    descriptionTh: 'ซัดบอลเลียดเรียบไปกับพื้นหญ้า พุ่งลอดช่องแคบเสียบโคนเสาอย่างแม่นยำ',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'finesse_shot',
    compatibleScenarios: ['one_on_one', 'edge_of_box', 'penalty_kick'],
    powerBonus: 14,
  },
  {
    id: 'sig_shoot_09',
    nameEn: 'Header of the Sky King',
    nameTh: 'โขกพญายมเวหา',
    category: 'SHOOTING',
    rarity: 'RARE',
    compatiblePositions: ['FWD', 'DEF'],
    staminaCost: 12,
    cooldownMinutes: 22,
    descriptionEn: 'Outjump every marker in the penalty area to slam an unstoppable downward bullet header.',
    descriptionTh: 'กระโดดลอยตัวสูงกว่าแนวรับคู่แข่งเพื่อโขกกดบอลลงพื้นพุ่งเสียบมุม',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'far_post_whip',
    compatibleScenarios: ['corner_kick', 'wing_cross'],
    powerBonus: 16,
  },
  {
    id: 'sig_shoot_10',
    nameEn: 'Last-Breath Diving Finisher',
    nameTh: 'พุ่งชาร์จลมหายใจสุดท้าย',
    category: 'SHOOTING',
    rarity: 'COMMON',
    compatiblePositions: ['FWD'],
    staminaCost: 11,
    cooldownMinutes: 20,
    descriptionEn: 'Throw your entire body forward to slide-tap a dying cross inside the six-yard box.',
    descriptionTh: 'ทิ้งตัวสไลด์พุ่งสุดแข้งเข้าชาร์จบอลในกรอบ 6 หลาไม่ยอมปล่อยโอกาสหลุดมือ',
    cutInEffectType: 'FLAME_VOLLEY',
    sfxProfile: 'sig_flame',
    baseAction: 'power_shot',
    compatibleScenarios: ['wing_cross', 'one_on_one', 'tactical_exhaustion'],
    powerBonus: 14,
  },

  // ================= CATEGORY 2: DRIBBLING & FLAIR (10) =================
  {
    id: 'sig_dribble_01',
    nameEn: 'Phantom Elastico Flip',
    nameTh: 'อีลาสติโก้พริบตา',
    category: 'DRIBBLING',
    rarity: 'MYTHIC',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 14,
    cooldownMinutes: 30,
    descriptionEn: 'Snap outside-then-inside in a single blink to break the marker’s balance wide open.',
    descriptionTh: 'สะบัดข้อเท้าหลอกซ้ายแล้วตวัดขวาในเสี้ยววินาที ฉีกแนวรับหลุดกระจุย',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['one_on_one', 'wing_cross', 'midfield_break', 'edge_of_box'],
    powerBonus: 21,
  },
  {
    id: 'sig_dribble_02',
    nameEn: 'Siam Elephant Charge',
    nameTh: 'ช้างสารทะลวงฟัน',
    category: 'DRIBBLING',
    rarity: 'EPIC',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 14,
    cooldownMinutes: 26,
    descriptionEn: 'Lower your shoulder and power straight through double-teams with sheer balance.',
    descriptionTh: 'ไถบอลฝ่าการเบียดปะทะของกองหลัง 2 คนด้วยพละกำลังและความสมดุลสุดแกร่ง',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['midfield_break', 'edge_of_box', 'trash_talk_duel'],
    powerBonus: 19,
  },
  {
    id: 'sig_dribble_03',
    nameEn: '360 Roulette Mirage',
    nameTh: 'หมุนตัว 360 องศาภาพลวงตา',
    category: 'DRIBBLING',
    rarity: 'RARE',
    compatiblePositions: ['MID', 'FWD'],
    staminaCost: 11,
    cooldownMinutes: 22,
    descriptionEn: 'Drag the ball smoothly beneath your studs in a full 360 spin out of tight traps.',
    descriptionTh: 'คลึงบอลหมุนตัวรอบแกนหลบผู้เล่นที่พุ่งเข้ามาบีบเพรสซิ่งอย่างพริ้วไหว',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['midfield_break', 'def_build_up_press', 'edge_of_box'],
    powerBonus: 16,
  },
  {
    id: 'sig_dribble_04',
    nameEn: 'Nutmeg Shadow Slip',
    nameTh: 'ลอดดากเงาพราย',
    category: 'DRIBBLING',
    rarity: 'RARE',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 10,
    cooldownMinutes: 20,
    descriptionEn: 'Wait for the defender to plant and roll the ball razor-clean straight through his legs.',
    descriptionTh: 'แตะบอลลอดหว่างขากองหลังที่ก้าวขาออกมาดัก แล้วสปรินต์ฉีกตามไปรับอีกฝั่ง',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['one_on_one', 'wing_cross', 'trash_talk_duel'],
    powerBonus: 16,
  },
  {
    id: 'sig_dribble_05',
    nameEn: 'Rainbow Arc Flick',
    nameTh: 'กระดกข้ามหัวรุ้งกินน้ำ',
    category: 'DRIBBLING',
    rarity: 'EPIC',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 13,
    cooldownMinutes: 28,
    descriptionEn: 'Clamp the ball between your heels and arc it cleanly over a lunging challenger.',
    descriptionTh: 'หนีบลูกด้วยส้นเท้าแล้วงัดข้ามศีรษะคู่แข่งเป็นเส้นโค้งเพื่อพลิกตัวหลุดเดี่ยว',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['wing_cross', 'one_on_one', 'midfield_break'],
    powerBonus: 18,
  },
  {
    id: 'sig_dribble_06',
    nameEn: 'Zero-Gravity First Touch',
    nameTh: 'จับบอลแรกไร้แรงโน้มถ่วง',
    category: 'DRIBBLING',
    rarity: 'COMMON',
    compatiblePositions: ['ALL'],
    staminaCost: 8,
    cooldownMinutes: 16,
    descriptionEn: 'Cushion a 50-meter aerial pass dead at your instep as if magnetic velvet caught it.',
    descriptionTh: 'ดูดบอลกลางอากาศที่เปิดมาแรงลงติดเท้าเหมือนมีแม่เหล็ก เปิดทางเล่นต่อทันที',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'def_carry_forward',
    compatibleScenarios: ['ball_starvation', 'midfield_break', 'wing_cross'],
    powerBonus: 14,
  },
  {
    id: 'sig_dribble_07',
    nameEn: 'Sideline Turbo Afterburner',
    nameTh: 'สปีดนรกริมเส้น',
    category: 'DRIBBLING',
    rarity: 'COMMON',
    compatiblePositions: ['FWD', 'MID', 'DEF'],
    staminaCost: 12,
    cooldownMinutes: 18,
    descriptionEn: 'Push the ball into touchline turf and ignite afterburners past any fullback.',
    descriptionTh: 'แตะบอลยาวกระชากริมเส้นแล้วเร่งสปีดเต็มพิกัดแซงหน้าคู่แข่งแบบไม่เห็นฝุ่น',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['wing_cross', 'tactical_exhaustion', 'def_recovery_channel'],
    powerBonus: 14,
  },
  {
    id: 'sig_dribble_08',
    nameEn: 'Stop-and-Go Pendulum Feint',
    nameTh: 'โยกหลอกลูกตุ้มมรณะ',
    category: 'DRIBBLING',
    rarity: 'COMMON',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 9,
    cooldownMinutes: 18,
    descriptionEn: 'Freeze tempo on a dime before exploding vertically into open daylight.',
    descriptionTh: 'ชะลอจังหวะเหมือนจะหยุดแล้วกระชากเปลี่ยนความเร็วฉับพลันจนตัวประกบเสียหลัก',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['wing_cross', 'edge_of_box', 'midfield_break'],
    powerBonus: 13,
  },
  {
    id: 'sig_dribble_09',
    nameEn: 'Backheel Wall-Pass Spark',
    nameTh: 'ตอกส้นชิ่งประกายไฟ',
    category: 'DRIBBLING',
    rarity: 'RARE',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 10,
    cooldownMinutes: 22,
    descriptionEn: 'Flick a disguised backheel off a teammate and sprint behind the frozen back line.',
    descriptionTh: 'ตอกส้นให้เพื่อนแล้วฉีกสปรินต์ทะลุช่องรับบอลคืนเข้าสู่พื้นที่สุดท้าย',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'layoff_pass',
    compatibleScenarios: ['edge_of_box', 'midfield_break', 'ball_starvation'],
    powerBonus: 16,
  },
  {
    id: 'sig_dribble_10',
    nameEn: 'Solo Slalom Maestro',
    nameTh: 'โซโล่เดี่ยวผ่าดงแข้ง',
    category: 'DRIBBLING',
    rarity: 'MYTHIC',
    compatiblePositions: ['FWD', 'MID'],
    staminaCost: 18,
    cooldownMinutes: 40,
    descriptionEn: 'Weave through three sliding challenges from midfield straight into shooting range.',
    descriptionTh: 'ลากเลื้อยหลบผู้เล่นคู่แข่งรวดเดียว 3-4 คนตั้งแต่กลางสนามทะลุเข้าหน้าประตู',
    cutInEffectType: 'LIGHTNING_DASH',
    sfxProfile: 'sig_lightning',
    baseAction: 'skill_dribble',
    compatibleScenarios: ['midfield_break', 'one_on_one', 'edge_of_box'],
    powerBonus: 23,
  },

  // ================= CATEGORY 3: PASSING & PLAYMAKING (10) =================
  {
    id: 'sig_pass_01',
    nameEn: 'Golden Thread Through-Ball',
    nameTh: 'คิลเลอร์พาสเส้นด้ายทองคำ',
    category: 'PASSING',
    rarity: 'MYTHIC',
    compatiblePositions: ['MID', 'FWD'],
    staminaCost: 13,
    cooldownMinutes: 30,
    descriptionEn: 'Thread a razor-weighted pass through an inch-wide seam straight onto the striker’s stride.',
    descriptionTh: 'แทงบอลเรียดน้ำหนักพอดีเป๊ะผ่านช่องว่างระดับมิลลิเมตรให้กองหน้าหลุดเดี่ยว',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'through_ball',
    compatibleScenarios: ['midfield_break', 'edge_of_box', 'one_on_one'],
    powerBonus: 22,
  },
  {
    id: 'sig_pass_02',
    nameEn: 'No-Look Phantom Assist',
    nameTh: 'จ่ายไม่มองทะลุมิติ',
    category: 'PASSING',
    rarity: 'EPIC',
    compatiblePositions: ['MID', 'FWD'],
    staminaCost: 12,
    cooldownMinutes: 28,
    descriptionEn: 'Turn your gaze toward the wing while slipping a laser pass down the blind inside channel.',
    descriptionTh: 'หันหน้าหลอกสายตาแนวรับไปอีกฝั่ง ก่อนสะกิดบอลเข้าช่องว่างให้อีกคนยิงโล่ง ๆ',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'layoff_pass',
    compatibleScenarios: ['edge_of_box', 'midfield_break', 'one_on_one'],
    powerBonus: 19,
  },
  {
    id: 'sig_pass_03',
    nameEn: '60-Meter Satellite Ping',
    nameTh: 'วางบอลยาวดาวเทียม 60 เมตร',
    category: 'PASSING',
    rarity: 'RARE',
    compatiblePositions: ['MID', 'DEF'],
    staminaCost: 11,
    cooldownMinutes: 22,
    descriptionEn: 'Drop a GPS-guided 60-meter diagonal onto the opposite winger’s boot without breaking stride.',
    descriptionTh: 'เปิดบอลยาวข้ามฟากแม่นยำราวกับใช้เรดาร์ ตกใส่เท้าปีกที่กำลังควบทะยาน',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'switch_flank',
    compatibleScenarios: ['midfield_break', 'def_build_up_press', 'ball_starvation'],
    powerBonus: 16,
  },
  {
    id: 'sig_pass_04',
    nameEn: 'Whipped Whip-Cross Hurricane',
    nameTh: 'เปิดโค้งพายุหมุน',
    category: 'PASSING',
    rarity: 'RARE',
    compatiblePositions: ['MID', 'FWD', 'DEF'],
    staminaCost: 11,
    cooldownMinutes: 20,
    descriptionEn: 'Bend an early swirling whip between goalkeeper and center-backs begging to be buried.',
    descriptionTh: 'ครอสบอลโค้งหนีมือผู้รักษาประตูเข้าจุดนัดพบระหว่างแนวรับกับผู้รักษาประตู',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'switch_flank',
    compatibleScenarios: ['wing_cross', 'corner_kick'],
    powerBonus: 16,
  },
  {
    id: 'sig_pass_05',
    nameEn: 'Outside-Boot Trivela Laser',
    nameTh: 'ดีดไซด์ก้อยผ่าแนวรับ',
    category: 'PASSING',
    rarity: 'EPIC',
    compatiblePositions: ['MID', 'FWD'],
    staminaCost: 12,
    cooldownMinutes: 25,
    descriptionEn: 'Slice a curving outside-boot pass around the entire back four into empty grass.',
    descriptionTh: 'ปั่นข้างเท้าด้านนอกเปิดบอลอ้อมตัวคุมโซนพุ่งตรงสู่หน้าประตูอย่างเหนือชั้น',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'through_ball',
    compatibleScenarios: ['midfield_break', 'edge_of_box', 'wing_cross'],
    powerBonus: 18,
  },
  {
    id: 'sig_pass_06',
    nameEn: 'Tiki-Taka Metronome One-Touch',
    nameTh: 'ชิ่งจังหวะเดียวดั่งนาฬิกา',
    category: 'PASSING',
    rarity: 'COMMON',
    compatiblePositions: ['MID', 'DEF'],
    staminaCost: 8,
    cooldownMinutes: 16,
    descriptionEn: 'Snap crisp one-touch triangles to dismantle high-pressing traps cleanly.',
    descriptionTh: 'แตะบอลจังหวะเดียวต่อบอลสั้นสามเหลี่ยมทำลายการเพรสซิ่งของคู่แข่งจนหมดรูป',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'def_progressive_pass',
    compatibleScenarios: ['def_build_up_press', 'midfield_break', 'ball_starvation'],
    powerBonus: 14,
  },
  {
    id: 'sig_pass_07',
    nameEn: 'Lobbed Chip Over the Wall',
    nameTh: 'ตักบอลข้ามกำแพงมนุษย์',
    category: 'PASSING',
    rarity: 'COMMON',
    compatiblePositions: ['MID', 'FWD'],
    staminaCost: 9,
    cooldownMinutes: 18,
    descriptionEn: 'Scoop a backspin dink over packed center-backs right onto a late midfield runner.',
    descriptionTh: 'ช้อนใต้ลูกตักบอลสั้นข้ามแผงแบ็กโฟร์ที่ตั้งรับลึก ให้เพื่อนสอดเข้าไปยิงได้',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'through_ball',
    compatibleScenarios: ['edge_of_box', 'free_kick', 'midfield_break'],
    powerBonus: 14,
  },
  {
    id: 'sig_pass_08',
    nameEn: "Cutback Architect's Blueprint",
    nameTh: 'ตบเข้ากลางพิมพ์เขียวเซียน',
    category: 'PASSING',
    rarity: 'COMMON',
    compatiblePositions: ['FWD', 'MID', 'DEF'],
    staminaCost: 9,
    cooldownMinutes: 16,
    descriptionEn: 'Hold near the byline and pull the ball calmly back to the unmarked penalty arc.',
    descriptionTh: 'ลากบอลสุดเส้นหลังแล้วดึงกลับเข้าจุดอันตรายบริเวณหัวกะโหลกให้เพื่อนซัดจังหวะเดียว',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'layoff_pass',
    compatibleScenarios: ['wing_cross', 'one_on_one', 'edge_of_box'],
    powerBonus: 14,
  },
  {
    id: 'sig_pass_09',
    nameEn: 'Dead-Ball Knuckle Free-Kick',
    nameTh: 'ฟรีคิกใบไม้ร่วงปลิดวิญญาณ',
    category: 'PASSING',
    rarity: 'MYTHIC',
    compatiblePositions: ['ALL'],
    staminaCost: 15,
    cooldownMinutes: 32,
    descriptionEn: 'Step over the dead ball with master precision to bend an unsaveable rocket over the wall.',
    descriptionTh: 'รับหน้าที่สังหารลูกนิ่งระยะไกล ปั่นหรือส่ายข้ามกำแพงเสียบมุมตาข่ายอย่างเด็ดขาด',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'top_corner_curl',
    compatibleScenarios: ['free_kick', 'corner_kick'],
    powerBonus: 22,
  },
  {
    id: 'sig_pass_10',
    nameEn: "Captain's Tempo Rally",
    nameTh: 'บัญชาเกมปลุกใจทั้งสนาม',
    category: 'PASSING',
    rarity: 'RARE',
    compatiblePositions: ['ALL'],
    staminaCost: 10,
    cooldownMinutes: 25,
    descriptionEn: 'Command teammates into crisp passing lanes and supercharge the squad’s composure.',
    descriptionTh: 'สั่งการและเชื่อมเกมให้เพื่อนร่วมทีมขยับหาช่อง เพิ่มความเฉียบคมทั้งทีมชั่วคราว',
    cutInEffectType: 'GOLDEN_THREAD',
    sfxProfile: 'sig_thread',
    baseAction: 'rally_teammates',
    compatibleScenarios: ['ball_starvation', 'tactical_exhaustion', 'referee_controversy', 'midfield_break'],
    powerBonus: 17,
  },

  // ================= CATEGORY 4: DEFENDING & INTERCEPTION (10) =================
  {
    id: 'sig_def_01',
    nameEn: 'Clean Scissor Slide Tackle',
    nameTh: 'สไลด์กรรไกรตัดบอลใสสะอาด',
    category: 'DEFENDING',
    rarity: 'EPIC',
    compatiblePositions: ['DEF', 'MID'],
    staminaCost: 13,
    cooldownMinutes: 24,
    descriptionEn: 'Time a razor-clean scissor hook to strip the ball off an attacker’s toes with zero foul.',
    descriptionTh: 'พุ่งเสียบสกัดแบบหนีบลูกเอาบอลกลับมาครองโดยไม่ฟาวล์แม้แต่น้อย',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'sliding_intercept',
    compatibleScenarios: ['last_man_defense', 'def_tactical_duel', 'def_recovery_channel'],
    powerBonus: 19,
  },
  {
    id: 'sig_def_02',
    nameEn: 'Iron Wall Body Block',
    nameTh: 'กำแพงเหล็กสละชีพ',
    category: 'DEFENDING',
    rarity: 'RARE',
    compatiblePositions: ['DEF', 'MID'],
    staminaCost: 12,
    cooldownMinutes: 22,
    descriptionEn: 'Throw your chest in front of a point-blank thunderbolt to shield the goal at all costs.',
    descriptionTh: 'ทิ้งตัวขวางวิถีลูกยิงจ่อ ๆ ด้วยร่างกายเพื่อปกป้องประตูสุดชีวิต',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'standing_tackle',
    compatibleScenarios: ['last_man_defense', 'def_tactical_duel', 'def_set_piece_marking'],
    powerBonus: 17,
  },
  {
    id: 'sig_def_03',
    nameEn: 'Predator Interception Read',
    nameTh: 'อ่านทางดักตัดบอลพยัคฆ์',
    category: 'DEFENDING',
    rarity: 'RARE',
    compatiblePositions: ['DEF', 'MID'],
    staminaCost: 10,
    cooldownMinutes: 20,
    descriptionEn: 'Read the playmaker’s hip angle before the pass leaves his boot and ignite a counter.',
    descriptionTh: 'อ่านสายตาและทิศทางการจ่ายของคู่แข่งล่วงหน้า 1 ก้าว ดักตัดบอลโต้กลับทันที',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_step_press_early',
    compatibleScenarios: ['def_tactical_duel', 'midfield_break', 'def_recovery_channel'],
    powerBonus: 16,
  },
  {
    id: 'sig_def_04',
    nameEn: 'Goal-Line Acrobat Clearance',
    nameTh: 'สกัดจากเส้นประตูสุดมหัศจรรย์',
    category: 'DEFENDING',
    rarity: 'MYTHIC',
    compatiblePositions: ['DEF', 'ALL'],
    staminaCost: 16,
    cooldownMinutes: 35,
    descriptionEn: 'Stretch mid-air on the chalk line to hook a goal-bound shot off the line by millimeters.',
    descriptionTh: 'เหินตัวเตะสกัดบอลที่กำลังจะข้ามเส้นประตูออกไปได้อย่างปาฏิหาริย์',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'aerial_clear',
    compatibleScenarios: ['last_man_defense', 'def_set_piece_marking', 'aerial_corner'],
    powerBonus: 23,
  },
  {
    id: 'sig_def_05',
    nameEn: 'Titan Shoulder Duel',
    nameTh: 'เบียดปะทะไหล่ยักษ์ไททัน',
    category: 'DEFENDING',
    rarity: 'COMMON',
    compatiblePositions: ['DEF', 'MID'],
    staminaCost: 10,
    cooldownMinutes: 18,
    descriptionEn: 'Use hip leverage and iron core strength to shrug a speedster clean off the ball.',
    descriptionTh: 'ใช้เหลี่ยมมุมและความแข็งแกร่งกระแทกไหล่เบียดแย่งการครองบอลอย่างถูกต้องตามกติกา',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_jockey_wide',
    compatibleScenarios: ['def_tactical_duel', 'def_recovery_channel', 'trash_talk_duel'],
    powerBonus: 14,
  },
  {
    id: 'sig_def_06',
    nameEn: 'Offside Trap Command',
    nameTh: 'เช็กล้ำหน้าสั่งตาย',
    category: 'DEFENDING',
    rarity: 'EPIC',
    compatiblePositions: ['DEF'],
    staminaCost: 11,
    cooldownMinutes: 26,
    descriptionEn: 'Snap the entire backline forward in unison the instant the passer drops his head.',
    descriptionTh: 'สั่งการแผงหลังทั้งแนวขยับขึ้นพร้อมเพรียงกัน จับกองหน้าคู่แข่งล้ำหน้าอย่างเฉียบขาด',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_hold_offside_line',
    compatibleScenarios: ['def_tactical_duel', 'def_set_piece_marking', 'last_man_defense'],
    powerBonus: 18,
  },
  {
    id: 'sig_def_07',
    nameEn: 'Aerial Fortress Header',
    nameTh: 'โหม่งเคลียร์ป้อมปราการเวหา',
    category: 'DEFENDING',
    rarity: 'COMMON',
    compatiblePositions: ['DEF'],
    staminaCost: 10,
    cooldownMinutes: 18,
    descriptionEn: 'Rise tallest in a crowded box to power every dangerous cross into safe territory.',
    descriptionTh: 'ชิงจังหวะโหม่งเคลียร์ลูกเปิดอันตรายออกจากกรอบเขตโทษได้อย่างเด็ดขาดทุกครั้ง',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_zonal_clear',
    compatibleScenarios: ['aerial_corner', 'def_set_piece_marking'],
    powerBonus: 15,
  },
  {
    id: 'sig_def_08',
    nameEn: 'Last-Man Recovery Sprint',
    nameTh: 'สปีดนรกไล่กวดตัวสุดท้าย',
    category: 'DEFENDING',
    rarity: 'RARE',
    compatiblePositions: ['DEF', 'MID'],
    staminaCost: 14,
    cooldownMinutes: 24,
    descriptionEn: 'Burst back from behind at top gear to catch and disarm a breakaway striker.',
    descriptionTh: 'เร่งฝีเท้าเต็มกำลังวิ่งตามกวดกองหน้าหลุดเดี่ยวมาตัดบอลทันท่วงที',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_sprint_cover',
    compatibleScenarios: ['def_recovery_channel', 'last_man_defense', 'tactical_exhaustion'],
    powerBonus: 17,
  },
  {
    id: 'sig_def_09',
    nameEn: 'Tactical Press Trap',
    nameTh: 'บีบเพรสซิ่งกับดักมรณะ',
    category: 'DEFENDING',
    rarity: 'COMMON',
    compatiblePositions: ['DEF', 'MID', 'FWD'],
    staminaCost: 11,
    cooldownMinutes: 18,
    descriptionEn: 'Angle your sprint to cut off every passing lane and force a panicked turnover.',
    descriptionTh: 'บีบพื้นที่ริมเส้นร่วมกับเพื่อนร่วมทีม จนคู่แข่งต้องจ่ายบอลพลาดเสียการครองบอล',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_step_press_early',
    compatibleScenarios: ['def_tactical_duel', 'def_build_up_press', 'defensive_tactical_foul'],
    powerBonus: 14,
  },
  {
    id: 'sig_def_10',
    nameEn: 'Shield & Calm Turnout',
    nameTh: 'บังบอลพลิกหนีเยือกเย็น',
    category: 'DEFENDING',
    rarity: 'COMMON',
    compatiblePositions: ['DEF', 'MID'],
    staminaCost: 8,
    cooldownMinutes: 16,
    descriptionEn: 'Seal off two hunters with calm back-to-goal poise and pivot straight out of danger.',
    descriptionTh: 'ใช้ลำตัวบังบอลในเขตอันตรายแล้วหมุนตัวจ่ายออกด้านข้างหนีตัวเพรสซิ่งอย่างนิ่งสงบ',
    cutInEffectType: 'IRON_WALL',
    sfxProfile: 'sig_wall',
    baseAction: 'def_progressive_pass',
    compatibleScenarios: ['def_build_up_press', 'def_tactical_duel'],
    powerBonus: 14,
  },

  // ================= CATEGORY 5: GOALKEEPING & SWEEPING (10) =================
  {
    id: 'sig_gk_01',
    nameEn: 'Spider-Web Top-Corner Flight',
    nameTh: 'เหินเวหาปัดสามเหลี่ยมแมงมุม',
    category: 'GOALTENDING',
    rarity: 'MYTHIC',
    compatiblePositions: ['GK'],
    staminaCost: 14,
    cooldownMinutes: 30,
    descriptionEn: 'Soar fingertip-to-crossbar to tip an unstoppable top-corner rocket away from danger.',
    descriptionTh: 'พุ่งลอยตัวสุดปลายนิ้วปัดลูกยิงเสียบสามเหลี่ยมบนออกหลังได้อย่างเหนือมนุษย์',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_dive_right',
    compatibleScenarios: ['gk_one_on_one', 'gk_wall_command', 'gk_penalty_faceoff'],
    powerBonus: 23,
  },
  {
    id: 'sig_gk_02',
    nameEn: 'Point-Blank Reflex Wall',
    nameTh: 'ปฏิกิริยาเทพเซฟเผาขน',
    category: 'GOALTENDING',
    rarity: 'EPIC',
    compatiblePositions: ['GK'],
    staminaCost: 12,
    cooldownMinutes: 25,
    descriptionEn: 'Flash a lightning hand out in 0.1 seconds to parry a point-blank six-yard strike.',
    descriptionTh: 'โชว์ปฏิกิริยาตอบสนองไวดั่งสายฟ้า ยกมือปัดลูกซัดจ่อ ๆ ระยะเผาขนไว้ได้เหลือเชื่อ',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_reflex_parry',
    compatibleScenarios: ['gk_one_on_one', 'gk_corner_command'],
    powerBonus: 19,
  },
  {
    id: 'sig_gk_03',
    nameEn: '1v1 Starfish Spread',
    nameTh: 'กางแขนปลาดาวปิดมุมดวลเดี่ยว',
    category: 'GOALTENDING',
    rarity: 'RARE',
    compatiblePositions: ['GK'],
    staminaCost: 10,
    cooldownMinutes: 20,
    descriptionEn: 'Close the angle rapidly and spread arms and boots wide to block every lane.',
    descriptionTh: 'พุ่งออกมาปิดมุมและกางแขนขาขวางทางยิงในจังหวะดวลเดี่ยว 1 ต่อ 1 จนกองหน้ายิงติดเซฟ',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_rush_out',
    compatibleScenarios: ['gk_one_on_one', 'gk_sweeper_rush'],
    powerBonus: 17,
  },
  {
    id: 'sig_gk_04',
    nameEn: 'Double-Save Phoenix Rise',
    nameTh: 'ซูเปอร์เซฟสองจังหวะนกฟีนิกซ์',
    category: 'GOALTENDING',
    rarity: 'MYTHIC',
    compatiblePositions: ['GK'],
    staminaCost: 15,
    cooldownMinutes: 35,
    descriptionEn: 'Parry the first missile and spring up off the turf instantaneously to claw away the rebound.',
    descriptionTh: 'ปัดลูกยิงแรกแล้วยังลุกดีดตัวขึ้นมาเซฟลูกซ้ำดาบสองได้ติดตาคนทั้งสนาม',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_reflex_parry',
    compatibleScenarios: ['gk_one_on_one', 'gk_wall_command', 'gk_corner_command'],
    powerBonus: 22,
  },
  {
    id: 'sig_gk_05',
    nameEn: 'Penalty Mind-Game Glare',
    nameTh: 'จ้องตาสะกดจิตจุดโทษ',
    category: 'GOALTENDING',
    rarity: 'RARE',
    compatiblePositions: ['GK'],
    staminaCost: 9,
    cooldownMinutes: 24,
    descriptionEn: 'Lock eyes on the taker, bluff one hip, and explode toward his true strike corner.',
    descriptionTh: 'อ่านภาษากายและข่มขวัญคนยิงจุดโทษก่อนพุ่งถูกทางคว้าบอลเข้าซอง',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_read_hips',
    compatibleScenarios: ['gk_penalty_faceoff'],
    powerBonus: 19,
  },
  {
    id: 'sig_gk_06',
    nameEn: 'Sweeper-Keeper Outrush',
    nameTh: 'ผู้รักษาประตูตัวกวาดพุ่งตัดบอล',
    category: 'GOALTENDING',
    rarity: 'COMMON',
    compatiblePositions: ['GK'],
    staminaCost: 10,
    cooldownMinutes: 18,
    descriptionEn: 'Sprint boldly out to the edge of your area to volley away a through-ball first.',
    descriptionTh: 'อ่านเกมเฉียบขาดวิ่งออกมานอกกรอบเขตโทษเตะสกัดบอลทะลุช่องทิ้งก่อนกองหน้าถึง',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_sweeper_clear',
    compatibleScenarios: ['gk_sweeper_rush', 'gk_one_on_one'],
    powerBonus: 15,
  },
  {
    id: 'sig_gk_07',
    nameEn: 'Cross-Claiming Sky Catch',
    nameTh: 'กระโดดคว้าบอลกลางอากาศไร้ที่ติ',
    category: 'GOALTENDING',
    rarity: 'COMMON',
    compatiblePositions: ['GK'],
    staminaCost: 9,
    cooldownMinutes: 16,
    descriptionEn: 'Soar cleanly above a tangle of jumpers to clamp a whipped corner cleanly at the summit.',
    descriptionTh: 'เทคตัวขึ้นรับลูกเตะมุมหรือลูกครอสท่ามกลางฝูงกองหน้าได้อย่างเหนียวหนึบไม่กระฉอก',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_claim_catch',
    compatibleScenarios: ['gk_corner_command', 'gk_wall_command'],
    powerBonus: 15,
  },
  {
    id: 'sig_gk_08',
    nameEn: 'Side-Volley Counter Launch',
    nameTh: 'เตะสวนกลับเร็วเปิดเกมรุก',
    category: 'GOALTENDING',
    rarity: 'RARE',
    compatiblePositions: ['GK'],
    staminaCost: 10,
    cooldownMinutes: 20,
    descriptionEn: 'Drop-kick a flat low trajectory straight onto your winger’s chest to ignite a counter.',
    descriptionTh: 'หวดบอลแบบดรอปคิกมุมต่ำพุ่งแม่นยำตรงสู่ปีกที่กำลังออกตัวโต้กลับเร็ว',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_counter_launch',
    compatibleScenarios: ['gk_distribution_launch', 'gk_corner_command'],
    powerBonus: 18,
  },
  {
    id: 'sig_gk_09',
    nameEn: '60-Yard Javelin Throw',
    nameTh: 'ขว้างบอลไกลพุ่งหลาว 60 หลา',
    category: 'GOALTENDING',
    rarity: 'COMMON',
    compatiblePositions: ['GK'],
    staminaCost: 9,
    cooldownMinutes: 18,
    descriptionEn: 'Sling an overhead cannon throw over halfway into open stride to spark a 3v2 break.',
    descriptionTh: 'ขว้างบอลด้วยมือข้ามครึ่งสนามไปให้แนวรุกควบทำประตูแบบฉับพลัน',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_counter_launch',
    compatibleScenarios: ['gk_distribution_launch'],
    powerBonus: 16,
  },
  {
    id: 'sig_gk_10',
    nameEn: 'Iron Glove Penalty Box Aura',
    nameTh: 'ออร่าถุงมือเหล็กข่มขวัญกองหน้า',
    category: 'GOALTENDING',
    rarity: 'EPIC',
    compatiblePositions: ['GK'],
    staminaCost: 12,
    cooldownMinutes: 26,
    descriptionEn: 'Organize the wall and radiate unshakeable command across your entire penalty box.',
    descriptionTh: 'ปลุกความฮึกเหิมและสั่งจัดระเบียบแนวรับในกรอบเขตโทษ ลดทอนความเฉียบคมคู่แข่ง',
    cutInEffectType: 'METEOR_SAVE',
    sfxProfile: 'sig_meteor',
    baseAction: 'gk_box_assign',
    compatibleScenarios: ['gk_wall_command', 'gk_corner_command', 'gk_penalty_faceoff'],
    powerBonus: 20,
  },
];

export const SIGNATURE_MOVES_CATALOG: SignatureMove[] = RAW_SIGNATURE_MOVES.map((m) => ({
  ...m,
  nameTh: enforceThaiBilateralSpacing(m.nameTh),
  descriptionTh: enforceThaiBilateralSpacing(m.descriptionTh),
}));

export const SIGNATURE_MOVES_BY_ID: Record<string, SignatureMove> = Object.fromEntries(
  SIGNATURE_MOVES_CATALOG.map((m) => [m.id, m]),
);

export const SIGNATURE_CATEGORY_LABELS: Record<
  SignatureMoveCategory,
  { en: string; th: string; icon: PixelIconId; badgeClass: string }
> = {
  SHOOTING: {
    en: 'Shooting & Finishing',
    th: 'ยิงประตู & จบสกอร์',
    icon: 'flame',
    badgeClass: 'bg-rose-950/90 text-rose-200 border-rose-400/70',
  },
  DRIBBLING: {
    en: 'Dribbling & Flair',
    th: 'เลี้ยงบอล & เทคนิค',
    icon: 'lightning',
    badgeClass: 'bg-sky-950/90 text-sky-200 border-sky-400/70',
  },
  PASSING: {
    en: 'Passing & Playmaking',
    th: 'จ่ายบอล & คุมจังหวะ',
    icon: 'target',
    badgeClass: 'bg-amber-950/90 text-amber-200 border-amber-400/70',
  },
  DEFENDING: {
    en: 'Defending & Interception',
    th: 'เข้าสกัด & เกมรับ',
    icon: 'shield',
    badgeClass: 'bg-emerald-950/90 text-emerald-200 border-emerald-400/70',
  },
  GOALTENDING: {
    en: 'Goalkeeping & Sweeping',
    th: 'เซฟประตู & กวาดบอล',
    icon: 'gloves',
    badgeClass: 'bg-cyan-950/90 text-cyan-200 border-cyan-400/70',
  },
};

export const SIGNATURE_RARITY_STYLES: Record<
  SignatureMoveRarity,
  {
    labelEn: string;
    labelTh: string;
    borderClass: string;
    badgeClass: string;
    panelClass: string;
    glowClass: string;
  }
> = {
  COMMON: {
    labelEn: 'Bronze Signature',
    labelTh: 'ระดับ Bronze',
    borderClass: 'border-amber-700/80',
    badgeClass: 'bg-amber-950/90 text-amber-200 border-amber-700',
    panelClass: 'pixel-panel-dark border-amber-700/80',
    glowClass: '',
  },
  RARE: {
    labelEn: 'Silver Signature',
    labelTh: 'ระดับ Silver',
    borderClass: 'border-slate-300/80',
    badgeClass: 'bg-slate-800 text-slate-100 border-slate-300',
    panelClass: 'pixel-panel border-slate-300/80',
    glowClass: 'shadow-[0_0_16px_rgba(203,213,225,0.22)]',
  },
  EPIC: {
    labelEn: 'Gold Signature',
    labelTh: 'ระดับ Gold',
    borderClass: 'border-amber-400',
    badgeClass: 'bg-amber-500 text-slate-950 border-amber-200',
    panelClass: 'pixel-panel-gold border-amber-400',
    glowClass: 'shadow-[0_0_20px_rgba(251,191,36,0.34)]',
  },
  MYTHIC: {
    labelEn: 'Prismatic Mythic',
    labelTh: 'ระดับ Prismatic',
    borderClass: 'border-fuchsia-400',
    badgeClass: 'bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-slate-950 border-white',
    panelClass: 'pixel-prismatic-frame',
    glowClass: 'shadow-[0_0_24px_rgba(232,121,249,0.42)]',
  },
};

export function toSignaturePositionGroup(
  pos: PositionGroup,
): Exclude<SignatureMovePositionScope, 'ALL'> {
  if (pos === 'FWD') return 'FWD';
  if (pos === 'DEF') return 'DEF';
  if (pos === 'GK') return 'GK';
  return 'MID';
}

export function getSignatureMoveById(moveId?: string | null): SignatureMove | undefined {
  if (!moveId) return undefined;
  return SIGNATURE_MOVES_BY_ID[moveId];
}

export function isMoveCompatibleWithPosition(
  move: SignatureMove,
  pos: PositionGroup,
): boolean {
  const scope = toSignaturePositionGroup(pos);
  return move.compatiblePositions.includes('ALL') || move.compatiblePositions.includes(scope);
}

/**
 * Roll a single Gacha Starting Signature Move weighted strongly toward chosen position
 * and following rarity rates: Mythic 1%, Epic 4%, Rare 12%, Common 83%.
 */
export function rollStartingSignatureMove(
  seed: string,
  preferredPosition: PositionGroup,
): SignatureMove {
  const rng = createRng(`SIG_START::${seed}::${preferredPosition}`);
  const roll = rng.float(0, 100);
  const targetRarity: SignatureMoveRarity =
    roll < 1.0 ? 'MYTHIC' : roll < 5.0 ? 'EPIC' : roll < 17.0 ? 'RARE' : 'COMMON';

  const scope = toSignaturePositionGroup(preferredPosition);
  const preferredCategoriesByScope: Record<
    Exclude<SignatureMovePositionScope, 'ALL'>,
    SignatureMoveCategory[]
  > = {
    FWD: ['SHOOTING', 'DRIBBLING'],
    MID: ['PASSING', 'DRIBBLING', 'SHOOTING'],
    DEF: ['DEFENDING', 'PASSING'],
    GK: ['GOALTENDING'],
  };
  const preferredCats = preferredCategoriesByScope[scope];

  // Primary position pool at target rarity
  let pool = SIGNATURE_MOVES_CATALOG.filter(
    (m) =>
      m.rarity === targetRarity &&
      isMoveCompatibleWithPosition(m, preferredPosition) &&
      (scope === 'GK' || preferredCats.includes(m.category)),
  );
  if (pool.length === 0) {
    pool = SIGNATURE_MOVES_CATALOG.filter(
      (m) => m.rarity === targetRarity && isMoveCompatibleWithPosition(m, preferredPosition),
    );
  }
  if (pool.length === 0) {
    pool = SIGNATURE_MOVES_CATALOG.filter((m) => isMoveCompatibleWithPosition(m, preferredPosition));
  }
  if (pool.length === 0) {
    pool = SIGNATURE_MOVES_CATALOG;
  }

  // Weight toward preferred position categories (78% primary category, 22% compatible flex)
  const corePool = pool.filter((m) => preferredCats.includes(m.category));
  if (corePool.length > 0 && (scope === 'GK' || rng.chance(0.78))) {
    return rng.pick(corePool);
  }
  return rng.pick(pool);
}

/**
 * Roll an unlockable Signature Move not yet owned by the player, optionally prioritizing a category
 * (for training breakthroughs or mentor events).
 */
export function rollUnlockableSignatureMove(
  seed: string,
  player: PlayerState,
  preferredCategory?: SignatureMoveCategory,
): SignatureMove | null {
  // Each rolled character is strictly locked to 1 signature move.
  if (player.birth?.innateSignatureMoveId || (player.unlockedSignatureMoves?.length ?? 0) >= 1) {
    return null;
  }
  const owned = new Set(player.unlockedSignatureMoves ?? []);
  const unowned = SIGNATURE_MOVES_CATALOG.filter((m) => !owned.has(m.id));
  if (unowned.length === 0) return null;

  const rng = createRng(`SIG_UNLOCK::${seed}::${owned.size}`);
  const roll = rng.float(0, 100);
  const rarityPref: SignatureMoveRarity =
    roll < 6 ? 'MYTHIC' : roll < 22 ? 'EPIC' : roll < 52 ? 'RARE' : 'COMMON';

  const catMatches = preferredCategory
    ? unowned.filter((m) => m.category === preferredCategory)
    : unowned.filter((m) => isMoveCompatibleWithPosition(m, player.preferredPosition));

  const candidateBase =
    catMatches.length > 0
      ? catMatches
      : unowned.filter((m) => isMoveCompatibleWithPosition(m, player.preferredPosition));
  const pool = candidateBase.length > 0 ? candidateBase : unowned;

  const exactRarity = pool.filter((m) => m.rarity === rarityPref);
  if (exactRarity.length > 0) return rng.pick(exactRarity);

  return rng.pick(pool);
}

export function mapTrainingFocusToSignatureCategory(
  focus: TrainingFocus,
  preferredPosition: PositionGroup,
): SignatureMoveCategory {
  if (focus === 'shooting') return 'SHOOTING';
  if (focus === 'dribbling') return 'DRIBBLING';
  if (focus === 'passing' || focus === 'tactics' || focus === 'video_analysis') return 'PASSING';
  if (focus === 'defending') return 'DEFENDING';
  if (focus === 'goalkeeping') return 'GOALTENDING';
  if (preferredPosition === 'GK') return 'GOALTENDING';
  if (preferredPosition === 'DEF') return 'DEFENDING';
  if (preferredPosition === 'FWD') return 'SHOOTING';
  return 'PASSING';
}

export function isSignatureMoveCompatibleWithScenario(
  move: SignatureMove,
  scenario: HighlightScenarioType,
): boolean {
  if (move.compatibleScenarios.includes(scenario)) return true;
  if (scenario === 'tactical_exhaustion' && move.category !== 'GOALTENDING') return true;
  if (
    scenario === 'trash_talk_duel' &&
    (move.category === 'DRIBBLING' || move.category === 'DEFENDING' || move.category === 'SHOOTING')
  ) {
    return true;
  }
  return false;
}

export function buildHighlightSignatureOptions(params: {
  player: PlayerState;
  scenario: HighlightScenarioType;
  minute: number;
  playerStamina: number;
  cooldowns?: Record<string, number>;
}): HighlightSignatureOption[] {
  const { player, scenario, minute, playerStamina, cooldowns = {} } = params;
  const rawEquippedIds = player.equippedSignatureMoves ?? [];
  const innateId = player.birth?.innateSignatureMoveId;
  // Hard lock: each character may only ever hold & trigger 1 signature move in a match.
  const lockedIds =
    innateId && rawEquippedIds.includes(innateId)
      ? [innateId]
      : rawEquippedIds.slice(0, 1);
  const results: HighlightSignatureOption[] = [];

  for (const id of lockedIds) {
    const move = getSignatureMoveById(id);
    if (!move) continue;
    if (!isSignatureMoveCompatibleWithScenario(move, scenario)) continue;
    const readyAt = cooldowns[move.id] ?? 0;
    if (minute < readyAt) continue;
    if (playerStamina < move.staminaCost) continue;
    results.push({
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
    });
    break;
  }

  return results;
}

export function resolvePlayerSignatureMoves(player: PlayerState): {
  unlocked: SignatureMove[];
  equipped: SignatureMove[];
} {
  const unlockedIds = player.unlockedSignatureMoves ?? [];
  const equippedIds = player.equippedSignatureMoves ?? [];
  const unlocked = unlockedIds
    .map((id) => getSignatureMoveById(id))
    .filter((m): m is SignatureMove => Boolean(m));
  const equipped = equippedIds
    .map((id) => getSignatureMoveById(id))
    .filter((m): m is SignatureMove => Boolean(m));
  return { unlocked, equipped };
}
