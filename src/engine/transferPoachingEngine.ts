import { AGENTS } from '../data/worldCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import { seededRandom } from './prng';
import type {
  Club,
  LoyaltyCounterOffer,
  PlayerState,
  ScoutInterestEntry,
  SquadRole,
  TransferOffer,
  WorldState,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeTacticalCompatibility(player: PlayerState, club: Club): number {
  const a = player.attributes;
  let score = 64;

  switch (club.tacticalStyle) {
    case 'gegenpress':
      score += (a.stamina - 62) * 0.45 + (a.workRate - 62) * 0.45 + (a.acceleration - 62) * 0.25;
      break;
    case 'tiki_taka':
      score += (a.shortPassing - 62) * 0.45 + (a.vision - 62) * 0.4 + (a.ballControl - 62) * 0.35;
      break;
    case 'counter':
      score += (a.sprintSpeed - 62) * 0.45 + (a.acceleration - 62) * 0.4 + (a.finishing - 60) * 0.3;
      break;
    case 'wing_play':
      score += (a.crossing - 60) * 0.4 + (a.dribbling - 62) * 0.35 + (a.heading - 58) * 0.25;
      break;
    case 'low_block':
      score += (a.positioning - 62) * 0.4 + (a.tackling - 58) * 0.35 + (a.composure - 60) * 0.3;
      break;
  }

  if (player.preferredPosition === 'GK') {
    score = 68 + (a.reflexes - 60) * 0.45 + (a.distribution - 58) * 0.3;
  }

  return Math.round(clamp(score, 42, 99));
}

function resolveContinentalCompetition(club: Club): { en: string; th: string } {
  if (club.tier === 1 && club.reputation >= 82) {
    return { en: 'Continental Champions Tier', th: 'ถ้วยใหญ่ระดับทวีป (Tier 1)' };
  }
  if (club.tier === 1 && club.reputation >= 70) {
    return { en: 'Continental Europa Cup', th: 'ฟุตบอลถ้วยทวีป' };
  }
  if (club.tier === 1) {
    return { en: 'Top-Flight Division Challenge', th: 'ลีกสูงสุดระดับชาติ' };
  }
  return { en: 'Domestic Promotion Battle', th: 'ลีกอาชีพชิงตั๋วเลื่อนชั้น' };
}

export function getRecentFormAverage(player: PlayerState): number {
  if (player.recentMatchRatings && player.recentMatchRatings.length > 0) {
    const sum = player.recentMatchRatings.reduce((acc, r) => acc + r, 0);
    return Number((sum / player.recentMatchRatings.length).toFixed(2));
  }
  if (player.seasonAppearances > 0) {
    return Number((player.seasonRatingSum / player.seasonAppearances).toFixed(2));
  }
  return 6.8;
}

export function computeScoutWatchlist(
  player: PlayerState,
  world: WorldState,
): ScoutInterestEntry[] {
  const currentClub = world.clubs[player.contract.clubId];
  const recentForm = getRecentFormAverage(player);
  const ageBonus = player.age <= 22 ? 12 : player.age <= 26 ? 6 : player.age >= 32 ? -8 : 0;
  const formBoost = Math.max(0, (recentForm - 6.7) * 14);
  const targetMinRep = Math.max(20, player.ovr - 14);
  const targetMaxRep = Math.min(99, player.ovr + 18 + (player.age <= 23 ? 8 : 0));

  const candidates = Object.values(world.clubs)
    .filter((c) => c.id !== player.contract.clubId && c.tier >= 1)
    .filter((c) => c.reputation >= targetMinRep && c.reputation <= targetMaxRep)
    .map((club) => {
      const tacticalFit = computeTacticalCompatibility(player, club);
      const ovrVsRep = 100 - Math.abs(club.reputation - (player.ovr + 5));
      const tierStepUp =
        currentClub && club.tier < currentClub.tier ? 10 : currentClub && club.reputation > currentClub.reputation + 6 ? 8 : 2;
      const interestScore = Math.round(
        clamp(
          ovrVsRep * 0.48 +
            tacticalFit * 0.3 +
            formBoost +
            ageBonus +
            tierStepUp +
            player.fame * 0.08,
          25,
          99,
        ),
      );
      const scoutStatus: ScoutInterestEntry['scoutStatus'] =
        interestScore >= 82
          ? 'preparing_bid'
          : interestScore >= 68
            ? 'shortlisted'
            : 'monitoring';

      const reasonEn =
        recentForm >= 7.5
          ? `Chief scout dazzled by ${recentForm.toFixed(1)} recent form & ${tacticalFit}% system fit.`
          : tacticalFit >= 80
            ? `Strong ${tacticalFit}% tactical fit for their ${club.tacticalStyle.replace('_', ' ')} setup.`
            : `Tracking ${player.primaryRole} depth ahead of upcoming transfer window.`;

      const reasonTh = enforceThaiBilateralSpacing(
        recentForm >= 7.5
          ? `แมวมองประทับใจฟอร์มเฉลี่ย ${recentForm.toFixed(1)} และเข้ากับแผนทีมถึง ${tacticalFit}%`
          : tacticalFit >= 80
            ? `ค่าพลังเข้ากับระบบแท็กติกของสโมสรสูงถึง ${tacticalFit}%`
            : `กำลังติดตามฟอร์มตำแหน่ง ${player.primaryRole} อย่างใกล้ชิดก่อนตลาดเปิด`,
      );

      return {
        clubId: club.id,
        interestScore,
        tacticalFit,
        scoutStatus,
        reasonEn,
        reasonTh,
      };
    })
    .sort((a, b) => b.interestScore - a.interestScore)
    .slice(0, 5);

  return candidates;
}

export function buildEnrichedTransferOffer(
  player: PlayerState,
  club: Club,
  world: WorldState,
  triggerReason: 'window' | 'hot_streak' | 'release_clause',
  rng: () => number,
): TransferOffer {
  const currentClub = world.clubs[player.contract.clubId];
  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const agentCloutMult = 1 + (agent.clout - 25) * 0.0055;
  const tacticalFit = computeTacticalCompatibility(player, club);
  const contComp = resolveContinentalCompetition(club);

  const wageBase =
    club.tier === 3
      ? 950
      : club.tier === 2
        ? 3800
        : club.reputation >= 85
          ? 62000
          : club.reputation >= 74
            ? 24000
            : 9500;
  const ovrMult = 0.72 + Math.max(0, player.ovr - 55) * 0.048;
  const weeklyWage = Math.round(wageBase * ovrMult * agentCloutMult * (0.94 + rng() * 0.22));
  const years = player.age >= 32 ? 2 : 2 + Math.floor(rng() * 3);
  const signingBonus = Math.round(weeklyWage * (4 + rng() * 6));
  const squadRole: SquadRole =
    player.ovr >= club.reputation + 2
      ? 'key_star'
      : player.ovr >= club.reputation - 5
        ? 'starter'
        : player.ovr >= club.reputation - 10
          ? 'rotation'
          : 'prospect';

  const isLoan = club.tier > (currentClub?.tier ?? 1) && player.age <= 22 && rng() < 0.28;
  const isRivalClub = Boolean(currentClub?.rivalClubId && currentClub.rivalClubId === club.id);
  const releaseClause = Math.round(
    weeklyWage * 52 * years * (1.8 + club.reputation * 0.015),
  );

  return {
    id: `offer_${club.id}_${world.season}_${world.week}_${Math.floor(rng() * 9999)}`,
    clubId: club.id,
    weeklyWage,
    initialWage: weeklyWage,
    years,
    appearanceBonus: Math.round(weeklyWage * 0.14),
    goalBonus: Math.round(weeklyWage * (player.preferredPosition === 'GK' ? 0.05 : 0.22)),
    assistBonus: Math.round(weeklyWage * 0.12),
    cleanSheetBonus:
      player.preferredPosition === 'GK' || player.preferredPosition === 'DEF'
        ? Math.round(weeklyWage * 0.2)
        : Math.round(weeklyWage * 0.05),
    signingBonus,
    releaseClause,
    squadRole,
    isLoan,
    isRivalClub,
    expiresWeek: Math.min(40, world.week + 4),
    clubPrestige: club.reputation,
    tacticalFit,
    continentalCompEn: contComp.en,
    continentalCompTh: contComp.th,
    negotiationRoundsLeft: 3,
    negotiationStatus: 'open',
    greedMeter: 0,
    triggerReason,
  };
}

export function evaluateProactivePoachingBids(
  player: PlayerState,
  world: WorldState,
  triggerReason: 'window' | 'hot_streak' = 'hot_streak',
  seed = `${world.seed}_poach_${world.season}_${world.week}`,
): {
  newOffers: TransferOffer[];
  watchlist: ScoutInterestEntry[];
  loyaltyCounterOffer: LoyaltyCounterOffer | null;
  newsItems: { id: string; week: number; season: number; textEn: string; textTh: string }[];
} {
  const rng = seededRandom(seed);
  const watchlist = computeScoutWatchlist(player, world);
  const existingClubIds = new Set(
    world.transferOffers
      .filter((o) => o.negotiationStatus !== 'walked_away')
      .map((o) => o.clubId),
  );

  const recentForm = getRecentFormAverage(player);
  const isHotStreak =
    recentForm >= 7.5 ||
    (player.seasonGoals + player.seasonAssists >= 10 && player.seasonAppearances >= 8) ||
    (player.preferredPosition === 'GK' && player.seasonCleanSheets >= 6);

  const shouldPoach =
    triggerReason === 'window' ||
    isHotStreak ||
    player.ovr >= (world.clubs[player.contract.clubId]?.reputation ?? 60) + 6;

  const newOffers: TransferOffer[] = [];
  const newsItems: { id: string; week: number; season: number; textEn: string; textTh: string }[] = [];

  if (shouldPoach && world.transferOffers.length < 5) {
    const hungryTargets = watchlist.filter(
      (w) => !existingClubIds.has(w.clubId) && (triggerReason === 'window' || w.scoutStatus === 'preparing_bid' || w.interestScore >= 76),
    );
    const maxNew = triggerReason === 'window' ? 2 : 1;
    for (const target of hungryTargets.slice(0, maxNew)) {
      const club = world.clubs[target.clubId];
      if (!club) continue;
      const offer = buildEnrichedTransferOffer(
        player,
        club,
        world,
        triggerReason === 'window' ? 'window' : 'hot_streak',
        rng,
      );
      newOffers.push(offer);

      const clubNameEn = club.name;
      const clubNameTh = club.nameTh ?? club.name;
      newsItems.push({
        id: `news_poach_${club.id}_${world.season}_${world.week}`,
        season: world.season,
        week: world.week,
        textEn: `${clubNameEn} submit a formal contract bid for ${player.name} (${offer.weeklyWage.toLocaleString()}/wk + ${offer.signingBonus?.toLocaleString() ?? 0} bonus).`,
        textTh: enforceThaiBilateralSpacing(
          `สโมสร ${clubNameTh} ยื่นข้อเสนอคว้าตัว ${player.name} อย่างเป็นทางการ ค่าเหนื่อย ${offer.weeklyWage.toLocaleString()} / สัปดาห์ พร้อมโบนัสเซ็นสัญญา`,
        ),
      });
    }
  }

  // Trigger a Current Club Loyalty Counter-Offer if a big bid exists and club values player
  let loyaltyCounterOffer: LoyaltyCounterOffer | null = world.loyaltyCounterOffer ?? null;
  const currentClub = world.clubs[player.contract.clubId];
  const combinedOffers = [...world.transferOffers, ...newOffers].filter(
    (o) => o.negotiationStatus !== 'walked_away',
  );
  const topExternalBid = [...combinedOffers].sort((a, b) => b.weeklyWage - a.weeklyWage)[0];

  if (
    currentClub &&
    currentClub.tier >= 1 &&
    topExternalBid &&
    topExternalBid.weeklyWage > player.contract.weeklyWage * 1.15 &&
    (!loyaltyCounterOffer || loyaltyCounterOffer.expiresWeek < world.week) &&
    (player.managerTrust >= 52 || player.fanApproval >= 55)
  ) {
    const rivalClub = world.clubs[topExternalBid.clubId];
    const offeredWage = Math.round(
      Math.max(player.contract.weeklyWage * 1.25, Math.min(topExternalBid.weeklyWage * 0.92, currentClub.budget * 0.0025 + player.contract.weeklyWage * 1.45)),
    );
    const offeredBonus = Math.round(offeredWage * 3.5);
    const promotedRole: SquadRole =
      player.contract.squadRole === 'prospect'
        ? 'rotation'
        : player.contract.squadRole === 'rotation'
          ? 'starter'
          : player.contract.squadRole === 'starter'
            ? 'key_star'
            : 'captain';

    loyaltyCounterOffer = {
      clubId: currentClub.id,
      expiresWeek: Math.min(40, world.week + 3),
      weeklyWage: offeredWage,
      signingBonus: offeredBonus,
      years: 3,
      squadRole: promotedRole,
      rivalClubId: topExternalBid.clubId,
      reasonEn: `${currentClub.name} table an improved loyalty contract to fend off interest from ${rivalClub?.name ?? 'suitors'}.`,
      reasonTh: enforceThaiBilateralSpacing(
        `สโมสร ${currentClub.nameTh ?? currentClub.name} ยื่นสัญญาฉบับใหม่รั้งตัวคุณ หลัง ${rivalClub?.nameTh ?? rivalClub?.name ?? 'สโมสรใหญ่'} เปิดฉากทาบตัว`,
      ),
    };
  }

  return {
    newOffers,
    watchlist,
    loyaltyCounterOffer,
    newsItems,
  };
}

export function negotiateTransferOffer(
  offer: TransferOffer,
  player: PlayerState,
  world: WorldState,
  demand: {
    weeklyWage: number;
    signingBonus: number;
    releaseClause: number;
    squadRole: SquadRole;
    years: number;
  },
  seed = `${offer.id}_round_${offer.negotiationRoundsLeft ?? 3}`,
): {
  updatedOffer: TransferOffer;
  outcome: 'accepted' | 'countered' | 'walked_away';
  messageEn: string;
  messageTh: string;
} {
  if (offer.negotiationStatus === 'walked_away' || (offer.negotiationRoundsLeft ?? 3) <= 0) {
    return {
      updatedOffer: { ...offer, negotiationStatus: 'walked_away', negotiationRoundsLeft: 0 },
      outcome: 'walked_away',
      messageEn: 'Club directors have already left the negotiating table.',
      messageTh: 'บอร์ดบริหารสโมสรปิดโต๊ะเจรจาไปแล้ว',
    };
  }

  const rng = seededRandom(seed);
  const club = world.clubs[offer.clubId];
  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const roundsLeft = (offer.negotiationRoundsLeft ?? 3) - 1;

  const baseWage = offer.initialWage ?? offer.weeklyWage;
  const baseBonus = offer.signingBonus ?? baseWage * 4;
  const wageRatio = demand.weeklyWage / Math.max(1, offer.weeklyWage);
  const bonusRatio = demand.signingBonus / Math.max(1, offer.signingBonus ?? baseWage * 4);
  const roleBumpPenalty =
    demand.squadRole === 'key_star' && offer.squadRole !== 'key_star' && offer.squadRole !== 'captain'
      ? 14
      : demand.squadRole === 'captain' && offer.squadRole !== 'captain'
        ? 22
        : 0;

  const cloutAllowance = (agent.clout - 40) * 0.25 + (player.fame - 40) * 0.12 + (player.ovr - (club?.reputation ?? 65)) * 0.9;
  const greedIncrease =
    Math.max(0, (wageRatio - 1.05) * 85) +
    Math.max(0, (bonusRatio - 1.1) * 45) +
    roleBumpPenalty -
    cloutAllowance * 0.3;

  const nextGreed = Math.round(clamp((offer.greedMeter ?? 0) + Math.max(5, greedIncrease), 0, 120));

  // Walk away if greed breaches tolerance or absurd wage demand
  if (nextGreed >= 92 || wageRatio > 1.55 || (roundsLeft === 0 && wageRatio > 1.24)) {
    const walkedOffer: TransferOffer = {
      ...offer,
      negotiationRoundsLeft: 0,
      negotiationStatus: 'walked_away',
      greedMeter: 100,
    };
    return {
      updatedOffer: walkedOffer,
      outcome: 'walked_away',
      messageEn: `${club?.name ?? 'The club'} lost patience with aggressive demands and withdrew the contract offer!`,
      messageTh: enforceThaiBilateralSpacing(
        `สโมสร ${club?.nameTh ?? club?.name ?? 'ผู้ยื่นข้อเสนอ'} หมดความอดทนกับการต่อรองที่สูงเกินไปและถอนข้อเสนอทันที!`,
      ),
    };
  }

  // Direct accept if demand is within club threshold
  if (wageRatio <= 1.12 + cloutAllowance * 0.002 && bonusRatio <= 1.2 && roleBumpPenalty <= 14) {
    const acceptedOffer: TransferOffer = {
      ...offer,
      weeklyWage: demand.weeklyWage,
      signingBonus: demand.signingBonus,
      releaseClause: demand.releaseClause,
      squadRole: demand.squadRole,
      years: demand.years,
      negotiationRoundsLeft: roundsLeft,
      negotiationStatus: 'accepted',
      greedMeter: nextGreed,
    };
    return {
      updatedOffer: acceptedOffer,
      outcome: 'accepted',
      messageEn: `${club?.name ?? 'The club'} agreed to your terms! You can now sign immediately.`,
      messageTh: enforceThaiBilateralSpacing(
        `สโมสร ${club?.nameTh ?? club?.name ?? 'ผู้ยื่นข้อเสนอ'} ตอบรับเงื่อนไขของคุณแล้ว สามารถกดเซ็นสัญญาได้ทันที!`,
      ),
    };
  }

  // Counter-offer halfway
  const counterWage = Math.round(
    offer.weeklyWage + (demand.weeklyWage - offer.weeklyWage) * (0.45 + rng() * 0.2),
  );
  const counterBonus = Math.round(
    (offer.signingBonus ?? baseBonus) +
      (demand.signingBonus - (offer.signingBonus ?? baseBonus)) * 0.5,
  );
  const counteredOffer: TransferOffer = {
    ...offer,
    weeklyWage: counterWage,
    signingBonus: counterBonus,
    releaseClause: Math.round((offer.releaseClause + demand.releaseClause) / 2),
    squadRole: roleBumpPenalty > 0 && cloutAllowance > 4 ? demand.squadRole : offer.squadRole,
    years: demand.years,
    negotiationRoundsLeft: roundsLeft,
    negotiationStatus: 'countered',
    greedMeter: nextGreed,
  };

  return {
    updatedOffer: counteredOffer,
    outcome: 'countered',
    messageEn: `${club?.name ?? 'The club'} countered at ${counterWage.toLocaleString()}/wk + ${counterBonus.toLocaleString()} signing bonus (${roundsLeft} rounds left).`,
    messageTh: enforceThaiBilateralSpacing(
      `สโมสร ${club?.nameTh ?? club?.name ?? 'ผู้ยื่นข้อเสนอ'} ยื่นข้อเสนอสวนกลับมาที่ ${counterWage.toLocaleString()} / สัปดาห์ และโบนัส ${counterBonus.toLocaleString()} (เหลือโอกาสต่อรอง ${roundsLeft} รอบ)`,
    ),
  };
}

export function acceptLoyaltyCounterOffer(
  player: PlayerState,
  world: WorldState,
): { player: PlayerState; world: WorldState } {
  const offer = world.loyaltyCounterOffer;
  if (!offer || offer.clubId !== player.contract.clubId) {
    return { player, world };
  }
  const club = world.clubs[player.contract.clubId];
  const nextPlayer: PlayerState = {
    ...player,
    money: player.money + offer.signingBonus,
    careerEarnings: player.careerEarnings + offer.signingBonus,
    fanApproval: clamp(player.fanApproval + 14, 0, 100),
    managerTrust: clamp(player.managerTrust + 14, 0, 100),
    morale: clamp(player.morale + 10, 0, 100),
    integrity: clamp(player.integrity + 6, 0, 100),
    contract: {
      ...player.contract,
      weeklyWage: offer.weeklyWage,
      yearsRemaining: offer.years,
      squadRole: offer.squadRole,
      releaseClause: Math.round(offer.weeklyWage * 52 * offer.years * 2.2),
    },
  };

  const clubNameEn = club?.name ?? 'Club';
  const clubNameTh = club?.nameTh ?? club?.name ?? 'สโมสร';
  const nextWorld: WorldState = {
    ...world,
    loyaltyCounterOffer: null,
    transferOffers: world.transferOffers.filter((o) => o.clubId !== offer.rivalClubId),
    newsFeed: [
      {
        id: `news_renew_${world.season}_${world.week}`,
        season: world.season,
        week: world.week,
        textEn: `LOYALTY STATEMENT! ${player.name} signs a fresh ${offer.years}-year deal with ${clubNameEn} at ${offer.weeklyWage.toLocaleString()}/wk!`,
        textTh: enforceThaiBilateralSpacing(
          `ประกาศความภักดี! ${player.name} ต่อสัญญาใหม่ ${offer.years} ปีกับ ${clubNameTh} รับค่าเหนื่อย ${offer.weeklyWage.toLocaleString()} / สัปดาห์`,
        ),
      },
      ...world.newsFeed,
    ].slice(0, 30),
  };

  return { player: nextPlayer, world: nextWorld };
}
