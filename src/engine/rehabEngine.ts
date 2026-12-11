import { enforceThaiBilateralSpacing } from '../data/i18n';
import { ensureOffPitchProfile } from './offPitchEngine';
import { createRng } from './prng';
import type {
  Attributes,
  Club,
  InjuryBodyPart,
  InjuryCause,
  InjuryState,
  PlayerState,
  RehabMode,
  WorldState,
} from './types';
import { calculateOvr } from './worldGen';

export type InjuryCatalogEntry = {
  id: string;
  bodyPart: InjuryBodyPart;
  nameEn: string;
  nameTh: string;
  severity: InjuryState['severity'];
  minWeeks: number;
  maxWeeks: number;
  baseRelapseRisk: number;
};

export const INJURY_CATALOG: InjuryCatalogEntry[] = [
  {
    id: 'inj_dead_leg',
    bodyPart: 'calf',
    nameEn: 'Heavy Knock & Calf Bruise',
    nameTh: 'แผลฟกช้ำและกล้ามเนื้อน่องตึง',
    severity: 'minor',
    minWeeks: 1,
    maxWeeks: 2,
    baseRelapseRisk: 10,
  },
  {
    id: 'inj_hamstring',
    bodyPart: 'hamstring',
    nameEn: 'Hamstring Strain',
    nameTh: 'กล้ามเนื้อแฮมสตริงตึง',
    severity: 'minor',
    minWeeks: 2,
    maxWeeks: 3,
    baseRelapseRisk: 24,
  },
  {
    id: 'inj_groin',
    bodyPart: 'groin',
    nameEn: 'Adductor Groin Pull',
    nameTh: 'กล้ามเนื้อขาหนีบฉีก',
    severity: 'moderate',
    minWeeks: 3,
    maxWeeks: 5,
    baseRelapseRisk: 28,
  },
  {
    id: 'inj_ankle',
    bodyPart: 'ankle',
    nameEn: 'Ankle Ligament Sprain',
    nameTh: 'เอ็นข้อเท้าแพลง',
    severity: 'moderate',
    minWeeks: 4,
    maxWeeks: 6,
    baseRelapseRisk: 22,
  },
  {
    id: 'inj_concussion',
    bodyPart: 'head',
    nameEn: 'Match Concussion Protocol',
    nameTh: 'กระทบกระเทือนศีรษะต้องพักฟื้น',
    severity: 'minor',
    minWeeks: 2,
    maxWeeks: 2,
    baseRelapseRisk: 12,
  },
  {
    id: 'inj_meniscus',
    bodyPart: 'knee',
    nameEn: 'Knee Meniscus Tear',
    nameTh: 'หมอนรองกระดูกเข่าฉีกขาด',
    severity: 'severe',
    minWeeks: 8,
    maxWeeks: 12,
    baseRelapseRisk: 34,
  },
  {
    id: 'inj_acl',
    bodyPart: 'knee',
    nameEn: 'Cruciate Ligament (ACL) Tear',
    nameTh: 'เอ็นไขว้หน้าเข่าฉีกขาดรุนแรง',
    severity: 'severe',
    minWeeks: 14,
    maxWeeks: 20,
    baseRelapseRisk: 42,
  },
];

export function createStructuredInjury(
  cause: InjuryCause,
  seed: string,
  preferMinor?: boolean,
): InjuryState {
  const rng = createRng(`INJ::${seed}::${cause}`);
  const pool = preferMinor
    ? INJURY_CATALOG.filter((i) => i.severity !== 'severe')
    : INJURY_CATALOG;
  const entry = rng.pick(pool);
  const weeks = rng.int(entry.minWeeks, entry.maxWeeks);
  return {
    id: entry.id,
    nameEn: entry.nameEn,
    nameTh: enforceThaiBilateralSpacing(entry.nameTh),
    severity: entry.severity,
    weeksRemaining: weeks,
    usedPainkillers: false,
    bodyPart: entry.bodyPart,
    cause,
    initialWeeks: weeks,
    rehabMode: 'conservative',
    relapseRisk: entry.baseRelapseRisk,
    sidelinedStudyUsedThisWeek: false,
    rehabChosenThisWeek: false,
    rehabSessionsUsed: 0,
    sidelinedStudySessionsUsed: 0,
  };
}

export function getIntensiveRehabCost(player: PlayerState): number {
  return Math.max(120, Math.min(4200, Math.round((player.contract?.weeklyWage ?? 250) * 0.55)));
}

export function applyRehabRegimen(
  player: PlayerState,
  mode: RehabMode,
  _club?: Club,
): {
  ok: boolean;
  player: PlayerState;
  cleared: boolean;
  messageEn: string;
  messageTh: string;
} {
  if (!player.injury) {
    return {
      ok: false,
      player,
      cleared: false,
      messageEn: 'No active injury to treat.',
      messageTh: 'ไม่มีอาการบาดเจ็บที่ต้องรักษาในขณะนี้',
    };
  }

  const injury = player.injury;
  const actionsLeft = player.weeklyActionsRemaining ?? 9;
  const rehabUsed = injury.rehabSessionsUsed ?? (injury.rehabChosenThisWeek ? 3 : 0);
  const physioBonus = player.ownedAssetIds.includes('staff_physio') ? 1 : 0;
  const mentalCoachBonus = player.ownedAssetIds.includes('staff_mental_coach') ? 4 : 0;

  if (mode === 'rush_return') {
    const newWear = Math.min(100, player.longTermWear + 10);
    const relapseBoost = Math.min(95, (injury.relapseRisk ?? 22) + 28);
    const rushedClear = injury.weeksRemaining <= 3;

    if (rushedClear) {
      return {
        ok: true,
        cleared: true,
        player: {
          ...player,
          injury: null,
          longTermWear: newWear,
          morale: Math.max(10, player.morale - 2),
          comebackPending: true,
          lastCompletedInjuryNameEn: injury.nameEn,
          lastCompletedInjuryNameTh: injury.nameTh,
          storyFlags: {
            ...(player.storyFlags ?? {}),
            rushed_rehab_risk: relapseBoost,
          },
        },
        messageEn: `Forced early medical clearance for ${injury.nameEn}! High chronic relapse risk remains.`,
        messageTh: enforceThaiBilateralSpacing(
          `ฉีดยาฝืนลงสนามเร่งด่วนจากอาการ ${injury.nameTh} ความเสี่ยงบาดเจ็บซ้ำระยะยาวยังสูง`,
        ),
      };
    }

    const nextWeeks = Math.max(1, injury.weeksRemaining - 3);
    return {
      ok: true,
      cleared: false,
      player: {
        ...player,
        longTermWear: newWear,
        injury: {
          ...injury,
          weeksRemaining: nextWeeks,
          usedPainkillers: true,
          rehabMode: 'rush_return',
          relapseRisk: relapseBoost,
          rehabSessionsUsed: Math.min(3, rehabUsed + 1),
          rehabChosenThisWeek: rehabUsed + 1 >= 3,
        },
      },
      messageEn: `Accelerated rush protocol cut recovery to ${nextWeeks} week(s), raising relapse risk.`,
      messageTh: enforceThaiBilateralSpacing(
        `โปรแกรมเร่งรัดลดเวลาพักเหลือ ${nextWeeks} สัปดาห์ แต่เพิ่มความเสี่ยงเจ็บซ้ำสูง`,
      ),
    };
  }

  if (rehabUsed >= 3) {
    return {
      ok: false,
      player,
      cleared: false,
      messageEn: 'Block medical rehab quota (3/3) already completed for this 3-week period.',
      messageTh: enforceThaiBilateralSpacing('คุณเข้าโปรแกรมฟื้นฟูทางการแพทย์ครบ 3/3 ครั้งในรอบ 3 สัปดาห์นี้แล้ว'),
    };
  }
  if (actionsLeft < 1) {
    return {
      ok: false,
      player,
      cleared: false,
      messageEn: 'No block AP remaining (0/9).',
      messageTh: enforceThaiBilateralSpacing('แต้มกิจกรรมในรอบ 3 สัปดาห์หมดแล้ว (0/9)'),
    };
  }

  if (mode === 'intensive') {
    const cost = getIntensiveRehabCost(player);
    if (player.money < cost) {
      return {
        ok: false,
        player,
        cleared: false,
        messageEn: `Need $${cost.toLocaleString()} for specialist intensive rehab.`,
        messageTh: enforceThaiBilateralSpacing(
          `ต้องใช้เงิน $${cost.toLocaleString()} สำหรับคอร์สฟื้นฟูเฉพาะทางเข้มข้น`,
        ),
      };
    }
    const weeksCut = 2 + physioBonus;
    const rem = injury.weeksRemaining - weeksCut;
    const cleared = rem <= 0;
    const nextRelapse = Math.max(5, (injury.relapseRisk ?? 24) - 6);

    return {
      ok: true,
      cleared,
      player: {
        ...player,
        money: Math.max(0, player.money - cost),
        energy: Math.min(100, player.energy + 10),
        morale: Math.min(100, player.morale + 4 + mentalCoachBonus),
        weeklyActionsRemaining: actionsLeft - 1,
        longTermWear: Math.min(100, player.longTermWear + 1),
        injury: cleared
          ? null
          : {
              ...injury,
              weeksRemaining: rem,
              rehabMode: 'intensive',
              relapseRisk: nextRelapse,
              rehabSessionsUsed: rehabUsed + 1,
              rehabChosenThisWeek: rehabUsed + 1 >= 3,
            },
        comebackPending: cleared ? true : player.comebackPending,
        lastCompletedInjuryNameEn: cleared ? injury.nameEn : player.lastCompletedInjuryNameEn,
        lastCompletedInjuryNameTh: cleared ? injury.nameTh : player.lastCompletedInjuryNameTh,
      },
      messageEn: cleared
        ? `Specialist rehab succeeded! Fully cleared from ${injury.nameEn}.`
        : `Intensive specialist rehab trimmed recovery to ${rem} week(s).`,
      messageTh: enforceThaiBilateralSpacing(
        cleared
          ? `ฟื้นฟูเฉพาะทางสำเร็จ! หายขาดจากอาการ ${injury.nameTh} พร้อมกลับมาซ้อมเต็มรูปแบบ`
          : `เข้าคอร์สฟื้นฟูเฉพาะทางเข้มข้น ลดเวลาพักเหลือ ${rem} สัปดาห์`,
      ),
    };
  }

  // Conservative physiotherapy (safe, drops relapse risk sharply, builds durability)
  const weeksCut = 1 + physioBonus;
  const rem = injury.weeksRemaining - weeksCut;
  const cleared = rem <= 0;
  const nextRelapse = Math.max(2, (injury.relapseRisk ?? 24) - 14);

  return {
    ok: true,
    cleared,
    player: {
      ...player,
      energy: Math.min(100, player.energy + 18),
      morale: Math.min(100, player.morale + 5 + mentalCoachBonus),
      longTermWear: Math.max(0, player.longTermWear - 2),
      weeklyActionsRemaining: actionsLeft - 1,
      injury: cleared
        ? null
        : {
            ...injury,
            weeksRemaining: rem,
            rehabMode: 'conservative',
            relapseRisk: nextRelapse,
            rehabSessionsUsed: rehabUsed + 1,
            rehabChosenThisWeek: rehabUsed + 1 >= 3,
          },
      comebackPending: cleared ? true : player.comebackPending,
      lastCompletedInjuryNameEn: cleared ? injury.nameEn : player.lastCompletedInjuryNameEn,
      lastCompletedInjuryNameTh: cleared ? injury.nameTh : player.lastCompletedInjuryNameTh,
    },
    messageEn: cleared
      ? `Safe conservative physiotherapy completed! Fully recovered from ${injury.nameEn}.`
      : `Conservative physio lowered relapse risk to ${nextRelapse}% (${rem} wk left).`,
    messageTh: enforceThaiBilateralSpacing(
      cleared
        ? `กายภาพบำบัดแบบปลอดภัยเสร็จสมบูรณ์! หายดีจากอาการ ${injury.nameTh}`
        : `กายภาพบำบัดแบบปลอดภัยลดความเสี่ยงเจ็บซ้ำเหลือ ${nextRelapse}% (เหลืออีก ${rem} สัปดาห์)`,
    ),
  };
}

export function applySidelinedStudy(
  player: PlayerState,
  focus: 'film_room' | 'dressing_room',
  world: WorldState,
): {
  ok: boolean;
  player: PlayerState;
  messageEn: string;
  messageTh: string;
} {
  if (!player.injury) {
    return {
      ok: false,
      player,
      messageEn: 'Available only while sidelined with injury.',
      messageTh: 'ใช้งานได้เฉพาะช่วงที่บาดเจ็บพักรักษาตัว',
    };
  }
  const studyUsed =
    player.injury.sidelinedStudySessionsUsed ?? (player.injury.sidelinedStudyUsedThisWeek ? 3 : 0);
  if (studyUsed >= 3) {
    return {
      ok: false,
      player,
      messageEn: 'Already completed all 3 sidelined study sessions for this block.',
      messageTh: enforceThaiBilateralSpacing('คุณทำกิจกรรมช่วงพักฟื้นครบ 3/3 ครั้งในรอบนี้ไปแล้ว'),
    };
  }
  const actionsLeft = player.weeklyActionsRemaining ?? 9;
  if (actionsLeft < 1) {
    return {
      ok: false,
      player,
      messageEn: 'No block AP remaining (0/9).',
      messageTh: enforceThaiBilateralSpacing('แต้มกิจกรรมในรอบ 3 สัปดาห์หมดแล้ว (0/9)'),
    };
  }

  if (focus === 'film_room') {
    const nextAttrs: Attributes = { ...player.attributes };
    const nextXp = { ...player.attributeXp };
    const studyKeys: (keyof Attributes)[] = ['vision', 'positioning', 'composure'];
    const cap = Math.min(99, player.birth.hiddenPotentialCeiling + (player.potentialCeilingBonus ?? 0));
    for (const k of studyKeys) {
      const gained = (nextXp[k] ?? 0) + 65;
      if (gained >= 100 && nextAttrs[k] < cap) {
        nextAttrs[k] = Math.min(cap, nextAttrs[k] + 1);
        nextXp[k] = gained - 100;
      } else {
        nextXp[k] = gained;
      }
    }
    const nextOvr = calculateOvr(nextAttrs, player.primaryRole);
    return {
      ok: true,
      player: {
        ...player,
        attributes: nextAttrs,
        attributeXp: nextXp,
        ovr: nextOvr,
        managerTrust: Math.min(100, player.managerTrust + 3),
        morale: Math.min(100, player.morale + 4),
        weeklyActionsRemaining: actionsLeft - 1,
        injury: {
          ...player.injury,
          sidelinedStudySessionsUsed: studyUsed + 1,
          sidelinedStudyUsedThisWeek: studyUsed + 1 >= 3,
        },
      },
      messageEn: 'Studied tactical match film while sidelined (+Vision, Positioning & Composure XP).',
      messageTh: 'วิเคราะห์เทปแท็กติกระหว่างพักรักษาตัว เพิ่ม XP วิสัยทัศน์ การยืนตำแหน่ง และความนิ่ง',
    };
  }

  // dressing_room support
  const profile = ensureOffPitchProfile(player);
  world.teammates = world.teammates.map((tm) => ({
    ...tm,
    relationship: Math.min(100, tm.relationship + 4),
  }));
  return {
    ok: true,
    player: {
      ...player,
      managerTrust: Math.min(100, player.managerTrust + 4),
      fanApproval: Math.min(100, player.fanApproval + 3),
      morale: Math.min(100, player.morale + 7),
      weeklyActionsRemaining: actionsLeft - 1,
      injury: {
        ...player.injury,
        sidelinedStudySessionsUsed: studyUsed + 1,
        sidelinedStudyUsedThisWeek: studyUsed + 1 >= 3,
      },
      offPitch: {
        ...profile,
        teammateChemistryBoost: Math.min(35, profile.teammateChemistryBoost + 6),
      },
    },
    messageEn: 'Supported squadmates from the sidelines (+Manager Trust & Teammate Chemistry).',
    messageTh: 'ช่วยปลุกใจเพื่อนร่วมทีมในห้องแต่งตัวระหว่างเจ็บ (+ความไว้ใจโค้ชและเคมีทีม)',
  };
}
