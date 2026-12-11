import { enforceThaiBilateralSpacing } from '../data/i18n';
import type { DifficultyMode, PlayerState } from './types';

export type DifficultyProfile = {
  id: DifficultyMode;
  nameEn: string;
  nameTh: string;
  taglineEn: string;
  taglineTh: string;
  descEn: string;
  descTh: string;
  trainingXpMult: number;
  matchXpMult: number;
  aiOpponentRatingBoost: number;
  managerTrustDecayPerPoorMatch: number;
  managerTargetStrictness: number; // multiplier on starter OVR / rating expectation
  progressiveTaxAdder: number; // extra tax bracket percentage
  livingCostMult: number;
  businessCostMult: number;
  ownershipThresholdMult: number;
  ageDeclineMult: number; // physical decline rate after age 31
  sweetSpotHalfWidth: number; // precision timing bar half-width around 0.5
  goodWindowHalfWidth: number;
  badgeColor: string;
};

export const DIFFICULTY_PROFILES: Record<DifficultyMode, DifficultyProfile> = {
  normal: {
    id: 'normal',
    nameEn: 'Normal',
    nameTh: enforceThaiBilateralSpacing('โหมดปกติ'),
    taglineEn: 'Balanced Career Progression',
    taglineTh: enforceThaiBilateralSpacing('สมดุลและเข้าถึงง่าย'),
    descEn:
      'Balanced attribute XP, fair AI opponents, steady finances, and standard timing window.',
    descTh: enforceThaiBilateralSpacing(
      'พัฒนาค่าพลังสมดุล คู่แข่ง AI เป็นธรรม รายรับรายจ่ายยืดหยุ่น และแถบจังหวะมาตรฐาน',
    ),
    trainingXpMult: 1.0,
    matchXpMult: 1.0,
    aiOpponentRatingBoost: 0,
    managerTrustDecayPerPoorMatch: 4,
    managerTargetStrictness: 1.0,
    progressiveTaxAdder: 0,
    livingCostMult: 1.0,
    businessCostMult: 1.0,
    ownershipThresholdMult: 1.0,
    ageDeclineMult: 1.0,
    sweetSpotHalfWidth: 0.13,
    goodWindowHalfWidth: 0.29,
    badgeColor: '#22c55e',
  },
  hardcore: {
    id: 'hardcore',
    nameEn: 'Hardcore',
    nameTh: enforceThaiBilateralSpacing('โหมดยาก'),
    taglineEn: 'Sharper AI & Financial Pressure',
    taglineTh: enforceThaiBilateralSpacing('คู่แข่งแกร่งและกดดันสูง'),
    descEn:
      'Slower XP growth, smarter AI opponents, stricter manager trust, higher living & tax pressure, and tighter timing.',
    descTh: enforceThaiBilateralSpacing(
      'ฝึกขึ้นช้าลง 12% คู่แข่ง AI คมขึ้น + 3 ระดับ โค้ชเข้มงวดขึ้น ภาษีและค่าครองชีพสูงขึ้น แถบจังหวะแคบลง',
    ),
    trainingXpMult: 0.88,
    matchXpMult: 0.9,
    aiOpponentRatingBoost: 3,
    managerTrustDecayPerPoorMatch: 6,
    managerTargetStrictness: 1.08,
    progressiveTaxAdder: 0.05,
    livingCostMult: 1.18,
    businessCostMult: 1.15,
    ownershipThresholdMult: 1.2,
    ageDeclineMult: 1.18,
    sweetSpotHalfWidth: 0.105,
    goodWindowHalfWidth: 0.25,
    badgeColor: '#f59e0b',
  },
  legend: {
    id: 'legend',
    nameEn: 'Legend',
    nameTh: enforceThaiBilateralSpacing('โหมดตำนาน'),
    taglineEn: 'Razor-Thin Precision & HoF Badges',
    taglineTh: enforceThaiBilateralSpacing('ท้าทายขีดสุดพร้อมตราตำนาน'),
    descEn:
      'Tightest precision sweet spot, elite AI opposition, harsher post-31 decline, prestige-gated club ownership, and exclusive Legend Hall of Fame Badges.',
    descTh: enforceThaiBilateralSpacing(
      'แถบจังหวะคมกริบ คู่แข่ง AI ระดับหัวกะทิ ร่วงโรยหลังอายุ 31 ปีเร็วขึ้น การซื้อสโมสรต้องมีบารมีสูง และปลดล็อกตราระดับตำนาน',
    ),
    trainingXpMult: 0.78,
    matchXpMult: 0.82,
    aiOpponentRatingBoost: 6,
    managerTrustDecayPerPoorMatch: 8,
    managerTargetStrictness: 1.16,
    progressiveTaxAdder: 0.09,
    livingCostMult: 1.32,
    businessCostMult: 1.28,
    ownershipThresholdMult: 1.38,
    ageDeclineMult: 1.35,
    sweetSpotHalfWidth: 0.085,
    goodWindowHalfWidth: 0.21,
    badgeColor: '#ef4444',
  },
};

export function getDifficultyProfile(mode?: DifficultyMode): DifficultyProfile {
  return DIFFICULTY_PROFILES[mode ?? 'normal'] ?? DIFFICULTY_PROFILES.normal;
}

export type LegendBadgeDef = {
  id: string;
  nameEn: string;
  nameTh: string;
};

export const LEGEND_BADGE_CATALOG: Record<string, LegendBadgeDef> = {
  legend_survivor: {
    id: 'legend_survivor',
    nameEn: 'Legend Mode Finisher',
    nameTh: enforceThaiBilateralSpacing('ผู้พิชิตเส้นทางโหมดตำนาน'),
  },
  legend_tier1_champion: {
    id: 'legend_tier1_champion',
    nameEn: 'Legend Tier 1 Conqueror',
    nameTh: enforceThaiBilateralSpacing('แชมป์ลีกสูงสุดในโหมดตำนาน'),
  },
  legend_golden_ball: {
    id: 'legend_golden_ball',
    nameEn: 'Legend Golden Ball Icon',
    nameTh: enforceThaiBilateralSpacing('บัลลงดอร์แห่งโหมดตำนาน'),
  },
  legend_world_champion: {
    id: 'legend_world_champion',
    nameEn: 'Legend World Immortal',
    nameTh: enforceThaiBilateralSpacing('แชมป์โลกแห่งโหมดตำนาน'),
  },
  legend_300_goals: {
    id: 'legend_300_goals',
    nameEn: 'Legend 300-Goal Marksman',
    nameTh: enforceThaiBilateralSpacing('เพชฌฆาต 300 ประตูโหมดตำนาน'),
  },
};

export function evaluateLegendBadges(player: PlayerState): string[] {
  if (player.difficultyMode !== 'legend') return player.legendBadges ?? [];
  const badges = new Set<string>(player.legendBadges ?? []);
  if (player.careerAppearances >= 150) {
    badges.add('legend_survivor');
  }
  if (player.trophiesWon.some((t) => t.type === 'league')) {
    badges.add('legend_tier1_champion');
  }
  if (player.awardsWon.some((a) => a.awardId === 'world_best')) {
    badges.add('legend_golden_ball');
  }
  if (player.trophiesWon.some((t) => t.type === 'world_cup')) {
    badges.add('legend_world_champion');
  }
  if (player.careerGoals >= 300) {
    badges.add('legend_300_goals');
  }
  return Array.from(badges);
}
