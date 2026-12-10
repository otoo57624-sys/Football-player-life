import { OFF_PITCH_ACTIVITIES, SPONSOR_DEALS } from '../data/offPitchCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import { LIFESTYLE_ASSETS } from '../data/worldCatalog';
import { createRng } from './prng';
import type {
  Attributes,
  BusinessVentureCycle,
  Club,
  OffPitchActivity,
  OffPitchProfile,
  PlayerState,
  SponsorDeal,
  WorldState,
} from './types';
import { calculateOvr } from './worldGen';

export function createDefaultOffPitchProfile(birthNationId?: string): OffPitchProfile {
  const languageFluency: Record<string, number> = {};
  if (birthNationId) {
    languageFluency[birthNationId] = 100;
  }
  return {
    languageFluency,
    teammateChemistryBoost: 0,
    mediaSavvy: 15,
    activeSponsor: null,
    completedActivitiesThisWeek: [],
    ventureCycles: {},
  };
}

export function ensureOffPitchProfile(player: PlayerState): OffPitchProfile {
  const base = player.offPitch ?? createDefaultOffPitchProfile(player.birth.nationId);
  const fluency = { ...base.languageFluency };
  if (fluency[player.birth.nationId] === undefined) {
    fluency[player.birth.nationId] = 100;
  }
  return {
    languageFluency: fluency,
    teammateChemistryBoost: Number.isFinite(base.teammateChemistryBoost) ? base.teammateChemistryBoost : 0,
    mediaSavvy: Number.isFinite(base.mediaSavvy) ? base.mediaSavvy : 15,
    activeSponsor: base.activeSponsor ?? null,
    completedActivitiesThisWeek: Array.isArray(base.completedActivitiesThisWeek)
      ? base.completedActivitiesThisWeek
      : [],
    ventureCycles: base.ventureCycles ?? {},
    lastLifeReportEn: base.lastLifeReportEn,
    lastLifeReportTh: base.lastLifeReportTh,
  };
}

export function isPlayerPlayingAbroad(player: PlayerState, world: WorldState): boolean {
  const club = world.clubs[player.contract.clubId];
  if (!club) return false;
  return club.nationId !== player.birth.nationId;
}

export function getForeignLanguageFluency(player: PlayerState, clubNationId: string): number {
  if (clubNationId === player.birth.nationId) return 100;
  const profile = ensureOffPitchProfile(player);
  return Math.min(100, Math.max(0, profile.languageFluency[clubNationId] ?? 18));
}

export function getAvailableOffPitchActivities(
  player: PlayerState,
  world: WorldState,
): OffPitchActivity[] {
  const abroad = isPlayerPlayingAbroad(player, world);
  return OFF_PITCH_ACTIVITIES.filter((act) => {
    if (act.minAge && player.age < act.minAge) return false;
    if (act.minFame && player.fame < act.minFame) return false;
    if (act.requiresAbroad && !abroad) return false;
    return true;
  });
}

export function getAvailableSponsorDeals(player: PlayerState, club: Club): SponsorDeal[] {
  return SPONSOR_DEALS.filter((deal) => {
    if (player.fame < deal.minFame) return false;
    if (deal.minTier !== undefined && club.tier > deal.minTier) return false;
    if (deal.integrityRequired !== undefined && player.integrity < deal.integrityRequired) {
      return false;
    }
    return true;
  });
}

export function signSponsorDeal(
  player: PlayerState,
  dealId: string,
  club: Club,
  world: WorldState,
): {
  ok: boolean;
  player: PlayerState;
  newsItem?: { id: string; week: number; season: number; textEn: string; textTh: string };
  messageEn: string;
  messageTh: string;
} {
  const deal = SPONSOR_DEALS.find((d) => d.id === dealId);
  if (!deal) {
    return {
      ok: false,
      player,
      messageEn: 'Sponsor offer is no longer available.',
      messageTh: 'ข้อเสนอสปอนเซอร์นี้ไม่พร้อมใช้งานแล้ว',
    };
  }
  const eligible = getAvailableSponsorDeals(player, club).some((d) => d.id === dealId);
  if (!eligible) {
    return {
      ok: false,
      player,
      messageEn: 'Fame, league tier, or integrity requirements are not yet met.',
      messageTh: 'ชื่อเสียง ระดับลีก หรือความน่าเชื่อถือยังไม่ผ่านเงื่อนไขของแบรนด์',
    };
  }

  const profile = ensureOffPitchProfile(player);
  const nextProfile: OffPitchProfile = {
    ...profile,
    activeSponsor: {
      dealId: deal.id,
      brandEn: deal.brandEn,
      brandTh: deal.brandTh,
      weeklyPayout: deal.weeklyPayout,
      weeksRemaining: deal.durationWeeks,
    },
  };

  const nextPlayer: PlayerState = {
    ...player,
    money: player.money + deal.signingBonus,
    careerEarnings: player.careerEarnings + deal.signingBonus,
    fame: Math.min(100, player.fame + deal.fameBonus),
    morale: Math.min(100, player.morale + 5),
    offPitch: nextProfile,
  };

  const newsItem = {
    id: `news_sp_${world.season}_${world.week}_${deal.id}`,
    season: world.season,
    week: world.week,
    textEn: `${player.name} signed a ${deal.durationWeeks}-week commercial partnership with ${deal.brandEn}.`,
    textTh: enforceThaiBilateralSpacing(
      `${player.name} เซ็นสัญญาพรีเซนเตอร์ระยะเวลา ${deal.durationWeeks} สัปดาห์กับ ${deal.brandTh}`,
    ),
  };

  return {
    ok: true,
    player: nextPlayer,
    newsItem,
    messageEn: `Signed ${deal.brandEn} (+$${deal.signingBonus.toLocaleString()} signing bonus, $${deal.weeklyPayout.toLocaleString()}/wk).`,
    messageTh: enforceThaiBilateralSpacing(
      `เซ็นสัญญากับ ${deal.brandTh} แล้ว (+$${deal.signingBonus.toLocaleString()} ค่าเซ็น และ $${deal.weeklyPayout.toLocaleString()} ต่อสัปดาห์)`,
    ),
  };
}

function clamp100(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function applyOffPitchActivity(
  player: PlayerState,
  activityId: string,
  world: WorldState,
  seed: string,
): {
  ok: boolean;
  player: PlayerState;
  messageEn: string;
  messageTh: string;
  newsItem?: { id: string; week: number; season: number; textEn: string; textTh: string };
} {
  const activity = OFF_PITCH_ACTIVITIES.find((a) => a.id === activityId);
  if (!activity) {
    return {
      ok: false,
      player,
      messageEn: 'Activity not found.',
      messageTh: 'ไม่พบกิจกรรมนี้',
    };
  }

  const profile = ensureOffPitchProfile(player);
  if (profile.completedActivitiesThisWeek.includes(activity.id)) {
    return {
      ok: false,
      player,
      messageEn: 'Already completed this activity this week.',
      messageTh: 'คุณทำกิจกรรมนี้ไปแล้วในสัปดาห์นี้',
    };
  }
  if (player.weeklyActionsRemaining < activity.apCost) {
    return {
      ok: false,
      player,
      messageEn: 'Not enough weekly action points (AP).',
      messageTh: 'แต้มกิจกรรมประจำสัปดาห์ไม่เพียงพอ',
    };
  }
  if (player.money < activity.cost) {
    return {
      ok: false,
      player,
      messageEn: 'Insufficient funds for this activity.',
      messageTh: 'เงินทุนไม่เพียงพอสำหรับกิจกรรมนี้',
    };
  }

  const club = world.clubs[player.contract.clubId];
  const clubNationId = club?.nationId ?? player.birth.nationId;
  const rng = createRng(`OFFPITCH::${seed}::${world.season}::${world.week}::${activity.id}`);

  // Update attributes via XP/direct boost respecting hidden potential
  const nextAttrs: Attributes = { ...player.attributes };
  const nextXp = { ...player.attributeXp };
  const cap = Math.min(99, player.birth.hiddenPotentialCeiling + player.potentialCeilingBonus);
  if (activity.attributeBoost) {
    for (const [k, delta] of Object.entries(activity.attributeBoost)) {
      const key = k as keyof Attributes;
      const amt = delta ?? 0;
      if (amt <= 0) continue;
      const curXp = nextXp[key] ?? 0;
      const totalXp = curXp + amt * 45;
      if (totalXp >= 100 && nextAttrs[key] < cap) {
        nextAttrs[key] = Math.min(cap, nextAttrs[key] + 1);
        nextXp[key] = totalXp - 100;
      } else {
        nextXp[key] = totalXp;
      }
    }
  }

  // Payout bonus for commercial shoots or local business popups
  let payoutGain = 0;
  if (activity.id === 'act_brand_endorsement_shoot') {
    payoutGain = Math.round(1400 + player.fame * 85 + rng.int(200, 1200));
  } else if (activity.id === 'act_local_cafe_popup' && player.ownedAssetIds.some((id) => id.startsWith('invest_'))) {
    payoutGain = Math.round(750 + player.fame * 35);
  }

  // Language fluency growth when abroad
  const nextFluency = { ...profile.languageFluency };
  if (activity.languageDelta && clubNationId !== player.birth.nationId) {
    const curLang = nextFluency[clubNationId] ?? 18;
    nextFluency[clubNationId] = Math.min(100, curLang + activity.languageDelta);
  }

  // Venture portfolio boost if auditing investments
  const nextCycles = { ...profile.ventureCycles };
  if (activity.id === 'act_venture_board_review') {
    for (const assetId of player.ownedAssetIds) {
      if (assetId.startsWith('invest_')) {
        nextCycles[assetId] = {
          assetId,
          lastReturnPct: 125,
          lastNetProfit: nextCycles[assetId]?.lastNetProfit ?? 0,
          cycleStatus: 'boom',
        };
      }
    }
  }

  const nextChemBoost = Math.max(
    -15,
    Math.min(35, profile.teammateChemistryBoost + (activity.teammateChemDelta ?? 0)),
  );
  const nextMediaSavvy = clamp100(
    profile.mediaSavvy + (activity.id === 'act_media_training' || activity.id === 'act_podcast_appearance' ? 8 : 0),
  );

  // Boost actual teammate relationships if social/team activity
  const nextTeammates =
    activity.teammateChemDelta && activity.teammateChemDelta > 0
      ? world.teammates.map((tm) => ({
          ...tm,
          relationship: Math.max(-100, Math.min(100, tm.relationship + (tm.isRival ? 2 : 5))),
        }))
      : world.teammates;
  // Mutate world.teammates cleanly in caller or keep safe copy via news/return
  world.teammates = nextTeammates;

  const ovr = calculateOvr(nextAttrs, player.primaryRole);
  const nextMoney = player.money - activity.cost + payoutGain;

  const summaryEn = payoutGain > 0
    ? `${activity.headlineEn} (+$${payoutGain.toLocaleString()} commercial income)`
    : activity.headlineEn;
  const summaryTh = enforceThaiBilateralSpacing(
    payoutGain > 0
      ? `${activity.headlineTh} (รับรายได้ +$${payoutGain.toLocaleString()})`
      : activity.headlineTh,
  );

  const nextPlayer: PlayerState = {
    ...player,
    attributes: nextAttrs,
    attributeXp: nextXp,
    ovr,
    money: nextMoney,
    careerEarnings: player.careerEarnings + payoutGain,
    weeklyActionsRemaining: Math.max(0, player.weeklyActionsRemaining - activity.apCost),
    energy: clamp100(player.energy + (activity.energyDelta ?? 0)),
    morale: clamp100(player.morale + (activity.moraleDelta ?? 0)),
    discipline: clamp100(player.discipline + (activity.disciplineDelta ?? 0)),
    fame: clamp100(player.fame + (activity.fameDelta ?? 0)),
    familyBond: clamp100(player.familyBond + (activity.familyBondDelta ?? 0)),
    fanApproval: clamp100(player.fanApproval + (activity.fanApprovalDelta ?? 0)),
    managerTrust: clamp100(player.managerTrust + (activity.managerTrustDelta ?? 0)),
    integrity: clamp100(player.integrity + (activity.integrityDelta ?? 0)),
    offPitch: {
      ...profile,
      languageFluency: nextFluency,
      teammateChemistryBoost: nextChemBoost,
      mediaSavvy: nextMediaSavvy,
      completedActivitiesThisWeek: [...profile.completedActivitiesThisWeek, activity.id],
      ventureCycles: nextCycles,
      lastLifeReportEn: summaryEn,
      lastLifeReportTh: summaryTh,
    },
  };

  const shouldGenerateNews =
    activity.category === 'community' ||
    activity.id === 'act_team_dinner_gaming' ||
    activity.id === 'act_brand_endorsement_shoot' ||
    activity.id === 'act_podcast_appearance';

  const newsItem = shouldGenerateNews
    ? {
        id: `news_op_${world.season}_${world.week}_${activity.id}`,
        season: world.season,
        week: world.week,
        textEn: `${player.name}: ${summaryEn}`,
        textTh: enforceThaiBilateralSpacing(`${player.name}: ${summaryTh}`),
      }
    : undefined;

  return {
    ok: true,
    player: nextPlayer,
    messageEn: summaryEn,
    messageTh: summaryTh,
    newsItem,
  };
}

export function processWeeklyOffPitchEconomy(
  player: PlayerState,
  world: WorldState,
  seed: string,
): {
  player: PlayerState;
  businessDelta: number;
  sponsorPayout: number;
  summaryEn: string;
  summaryTh: string;
} {
  const profile = ensureOffPitchProfile(player);
  const rng = createRng(`OFFECON::${seed}::${world.season}::${world.week}`);
  const club = world.clubs[player.contract.clubId];
  const clubNationId = club?.nationId ?? player.birth.nationId;

  // 1. Simulate business investment yield variance (boom / steady / dip)
  let businessDelta = 0;
  const nextCycles: Record<string, BusinessVentureCycle> = { ...profile.ventureCycles };

  for (const assetId of player.ownedAssetIds) {
    if (!assetId.startsWith('invest_')) continue;
    const asset = LIFESTYLE_ASSETS.find((a) => a.id === assetId);
    if (!asset) continue;

    const prevBoost = nextCycles[assetId]?.cycleStatus === 'boom' ? 0.14 : 0;
    const roll = rng.next() + prevBoost * 0.4;
    let status: BusinessVentureCycle['cycleStatus'] = 'steady';
    let mult = 1.0;

    if (assetId === 'invest_sports_tech') {
      // Higher risk/reward startup
      if (roll > 0.72) {
        status = 'boom';
        mult = 1.65;
      } else if (roll < 0.22) {
        status = 'dip';
        mult = 0.35;
      } else {
        mult = 1.05;
      }
    } else {
      if (roll > 0.78) {
        status = 'boom';
        mult = 1.35;
      } else if (roll < 0.14) {
        status = 'dip';
        mult = 0.65;
      }
    }

    const actualIncome = Math.round(asset.weeklyIncome * mult);
    const diffFromBase = actualIncome - asset.weeklyIncome;
    businessDelta += diffFromBase;
    nextCycles[assetId] = {
      assetId,
      lastReturnPct: Math.round(mult * 100),
      lastNetProfit: actualIncome,
      cycleStatus: status,
    };
  }

  // 2. Process active commercial sponsor contract
  let sponsorPayout = 0;
  let nextSponsor = profile.activeSponsor;
  let expiredSponsorNoteEn = '';
  let expiredSponsorNoteTh = '';

  if (nextSponsor) {
    sponsorPayout = nextSponsor.weeklyPayout;
    const weeksLeft = nextSponsor.weeksRemaining - 1;
    if (weeksLeft <= 0) {
      expiredSponsorNoteEn = `Sponsor contract with ${nextSponsor.brandEn} concluded.`;
      expiredSponsorNoteTh = enforceThaiBilateralSpacing(
        `สัญญาพรีเซนเตอร์กับ ${nextSponsor.brandTh} ครบกำหนดแล้ว`,
      );
      nextSponsor = null;
    } else {
      nextSponsor = {
        ...nextSponsor,
        weeksRemaining: weeksLeft,
      };
    }
  }

  // 3. Gradual organic language adaptation when living & training abroad
  const nextFluency = { ...profile.languageFluency };
  if (clubNationId !== player.birth.nationId) {
    const curLang = nextFluency[clubNationId] ?? 18;
    nextFluency[clubNationId] = Math.min(100, curLang + 1);
  }

  // Gentle chemistry decay toward baseline if never interacting
  const nextChemBoost =
    profile.teammateChemistryBoost > 0
      ? Math.max(0, profile.teammateChemistryBoost - 1)
      : Math.min(0, profile.teammateChemistryBoost + 1);

  const summaryEn = expiredSponsorNoteEn || profile.lastLifeReportEn || '';
  const summaryTh = expiredSponsorNoteTh || profile.lastLifeReportTh || '';

  return {
    player: {
      ...player,
      money: player.money + businessDelta + sponsorPayout,
      careerEarnings: player.careerEarnings + Math.max(0, businessDelta) + sponsorPayout,
      offPitch: {
        ...profile,
        languageFluency: nextFluency,
        teammateChemistryBoost: nextChemBoost,
        activeSponsor: nextSponsor,
        completedActivitiesThisWeek: [],
        ventureCycles: nextCycles,
        lastLifeReportEn: summaryEn || undefined,
        lastLifeReportTh: summaryTh || undefined,
      },
    },
    businessDelta,
    sponsorPayout,
    summaryEn,
    summaryTh,
  };
}
