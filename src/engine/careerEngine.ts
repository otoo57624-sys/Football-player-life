import { ACHIEVEMENTS, LIFE_EVENTS, evaluateCareerEnding } from '../data/eventsAndAchievements';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import { AGENTS, LIFESTYLE_ASSETS, PLAYSTYLE_TRAITS } from '../data/worldCatalog';
import { createRng } from './prng';
import type {
  Attributes,
  Club,
  HallOfFameEntry,
  InjuryState,
  League,
  LifeEvent,
  LifeEventChoice,
  ManagerModeState,
  MatchSession,
  PlayerState,
  SaveSlot,
  SquadRole,
  TrainingFocus,
  TransferOffer,
  WorldState,
} from './types';
import { calculateOvr, generateSeasonFixturesForLeague, generateTeammatesForClub } from './worldGen';

const SAVE_STORAGE_KEY = 'fpl_1in8b_save_slots_v1';
const HOF_STORAGE_KEY = 'fpl_1in8b_hall_of_fame_v1';

const INJURIES: { id: string; nameEn: string; nameTh: string; severity: InjuryState['severity']; weeks: number }[] = [
  { id: 'inj_hamstring', nameEn: 'Hamstring Strain', nameTh: 'กล้ามเนื้อแฮมสตริงตึง', severity: 'minor', weeks: 2 },
  { id: 'inj_ankle', nameEn: 'Ankle Sprain', nameTh: 'ข้อเท้าแพลง', severity: 'moderate', weeks: 4 },
  { id: 'inj_groin', nameEn: 'Groin Pull', nameTh: 'กล้ามเนื้อขาหนีบฉีก', severity: 'moderate', weeks: 3 },
  { id: 'inj_concussion', nameEn: 'Match Concussion', nameTh: 'กระทบกระเทือนศีรษะในสนาม', severity: 'minor', weeks: 2 },
  { id: 'inj_acl', nameEn: 'Cruciate Ligament Tear', nameTh: 'เอ็นไขว้หน้าเข่าฉีกขาด', severity: 'severe', weeks: 10 },
];

export function checkAndUnlockTraits(player: PlayerState): PlayerState {
  const nextUnlocked = [...player.unlockedTraits];
  const nextEquipped = [...player.equippedTraits];

  for (const trait of PLAYSTYLE_TRAITS) {
    if (nextUnlocked.includes(trait.id)) continue;
    const meets = Object.entries(trait.requirements).every(([attr, req]) => {
      return player.attributes[attr as keyof Attributes] >= (req ?? 0);
    });
    if (meets) {
      nextUnlocked.push(trait.id);
      if (nextEquipped.length < 3) {
        nextEquipped.push(trait.id);
      }
    }
  }

  return {
    ...player,
    unlockedTraits: nextUnlocked,
    equippedTraits: nextEquipped,
  };
}

export function checkAndUnlockAchievements(
  player: PlayerState,
  world: WorldState,
  lastMatch?: MatchSession,
): PlayerState {
  const unlocked = { ...player.unlockedAchievementIds };
  const unlock = (id: string, cond: boolean) => {
    if (cond && !unlocked[id]) {
      unlocked[id] = { season: world.season, week: world.week };
    }
  };

  const club = world.clubs[player.contract.clubId];
  unlock(
    'ach_from_nothing',
    (player.birth.familyWealth === 'destitute' || player.birth.regionTier === 4) && player.ovr >= 75,
  );
  unlock('ach_first_match', player.careerAppearances >= 1);
  unlock('ach_first_goal', player.careerGoals >= 1);
  unlock('ach_hat_trick', (lastMatch?.playerGoals ?? 0) >= 3);
  unlock('ach_perfect_ten', (lastMatch?.playerRating ?? 0) >= 10.0);
  unlock('ach_centurion_apps', player.careerAppearances >= 100);
  unlock('ach_500_apps', player.careerAppearances >= 500);
  unlock('ach_100_goals', player.careerGoals >= 100);
  unlock('ach_300_goals', player.careerGoals >= 300);
  unlock('ach_100_assists', player.careerAssists >= 100);
  unlock('ach_50_clean_sheets', player.careerCleanSheets >= 50);
  unlock('ach_pro_contract', (club?.tier ?? 0) >= 1);
  unlock('ach_tier1_debut', (club?.tier ?? 0) === 1);
  unlock(
    'ach_league_title',
    player.trophiesWon.some((t) => t.type === 'league'),
  );
  unlock(
    'ach_continental_king',
    player.trophiesWon.some((t) => t.type === 'continental_cup'),
  );
  unlock(
    'ach_golden_boot',
    player.awardsWon.some((a) => a.awardId === 'golden_boot'),
  );
  unlock(
    'ach_playmaker_award',
    player.awardsWon.some((a) => a.awardId === 'playmaker'),
  );
  unlock(
    'ach_golden_glove',
    player.awardsWon.some((a) => a.awardId === 'golden_glove'),
  );
  unlock(
    'ach_world_best',
    player.awardsWon.some((a) => a.awardId === 'world_best'),
  );
  unlock('ach_national_debut', player.nationalCaps >= 1);
  unlock('ach_national_captain', player.nationalCaptain);
  unlock(
    'ach_world_cup_winner',
    player.trophiesWon.some((t) => t.type === 'world_cup'),
  );
  unlock('ach_family_hero', player.familyBond >= 95);
  unlock('ach_millionaire', player.money >= 1000000);
  unlock(
    'ach_philanthropist',
    player.ownedAssetIds.includes('charity_boots') ||
      player.ownedAssetIds.includes('invest_academy'),
  );
  unlock('ach_one_club', player.oneClubSeasons >= 8);
  unlock('ach_trait_master', player.unlockedTraits.length >= 3);
  unlock(
    'ach_unbreakable',
    player.integrity >= 95 && player.discipline >= 95 && player.careerAppearances >= 150,
  );
  unlock('ach_motm_25', player.careerMotm >= 25);

  return { ...player, unlockedAchievementIds: unlocked };
}

export function applyTraining(player: PlayerState, focus: TrainingFocus): {
  player: PlayerState;
  gainedStats: string[];
} {
  if (player.injury && focus !== 'recovery') {
    return { player, gainedStats: [] };
  }

  const nextAttrs: Attributes = { ...player.attributes };
  const gainedStats: string[] = [];

  if (focus === 'recovery') {
    const healBoost = player.ownedAssetIds.includes('staff_physio') ? 1 : 0;
    const nextInjury = player.injury
      ? player.injury.weeksRemaining - (1 + healBoost) <= 0
        ? null
        : { ...player.injury, weeksRemaining: player.injury.weeksRemaining - (1 + healBoost) }
      : null;

    return {
      player: {
        ...player,
        energy: Math.min(100, player.energy + 22),
        morale: Math.min(100, player.morale + 5),
        injury: nextInjury,
      },
      gainedStats: ['energy'],
    };
  }

  if (player.energy < 14) {
    return { player, gainedStats: [] };
  }

  const rng = createRng(`TRN::${player.birth.seed}::${player.age}::${player.energy}::${focus}`);
  const focusMap: Record<Exclude<TrainingFocus, 'recovery'>, (keyof Attributes)[]> = {
    shooting: ['finishing', 'shotPower', 'longShots', 'composure'],
    passing: ['shortPassing', 'vision', 'crossing', 'ballControl'],
    dribbling: ['dribbling', 'ballControl', 'agility', 'acceleration'],
    defending: ['tackling', 'marking', 'heading', 'positioning'],
    physical: ['stamina', 'sprintSpeed', 'strength', 'workRate'],
    goalkeeping: ['reflexes', 'handling', 'distribution', 'positioning'],
    tactics: ['positioning', 'vision', 'composure', 'workRate'],
    video_analysis: ['vision', 'positioning', 'composure', 'shortPassing'],
  };

  const pool = focusMap[focus];
  const ageFactor = player.age <= 22 ? 1.25 : player.age <= 29 ? 1.0 : 0.65;
  const ceilingSoftCap = player.birth.hiddenPotentialCeiling + Math.min(6, Math.floor(player.discipline / 25));

  for (const stat of pool) {
    const current = nextAttrs[stat];
    if (current < ceilingSoftCap && rng.chance(0.55 * ageFactor)) {
      const bump = current < 60 && rng.chance(0.45) ? 2 : 1;
      nextAttrs[stat] = Math.min(99, current + bump);
      gainedStats.push(stat);
    }
  }

  const nextOvr = calculateOvr(nextAttrs, player.primaryRole);
  let updated: PlayerState = {
    ...player,
    attributes: nextAttrs,
    ovr: nextOvr,
    energy: Math.max(0, player.energy - 14),
    sharpness: Math.min(100, player.sharpness + 7),
    managerTrust: Math.min(100, player.managerTrust + 1),
  };

  updated = checkAndUnlockTraits(updated);
  return { player: updated, gainedStats };
}

export function applyMatchResult(
  player: PlayerState,
  world: WorldState,
  session: MatchSession,
): { player: PlayerState; world: WorldState; newlyInjured: InjuryState | null } {
  const rng = createRng(`POST::${world.seed}::${session.fixture.id}`);
  const club = world.clubs[player.contract.clubId]!;
  const isWin = session.isHomeUser
    ? session.homeGoals > session.awayGoals
    : session.awayGoals > session.homeGoals;
  const isDraw = session.homeGoals === session.awayGoals;
  const cleanSheet = session.isHomeUser ? session.awayGoals === 0 : session.homeGoals === 0;

  const bonusPay =
    player.contract.appearanceBonus + session.playerGoals * player.contract.goalBonus;
  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const netBonus = Math.round(bonusPay * (1 - agent.commissionPct / 100));

  // Injury roll based on stamina, proneness, and long-term wear
  let newlyInjured: InjuryState | null = null;
  const injuryProb =
    (session.playerStamina < 30 ? 0.14 : 0.025) +
    player.birth.injuryProneness * 0.0005 +
    player.longTermWear * 0.0007;

  if (rng.chance(injuryProb)) {
    const picked = rng.pick(INJURIES);
    newlyInjured = {
      id: picked.id,
      nameEn: picked.nameEn,
      nameTh: picked.nameTh,
      severity: picked.severity,
      weeksRemaining: picked.weeks,
      usedPainkillers: false,
    };
  }

  // Update fixtures & league standings
  const nextFixtures = world.fixtures.map((f) => {
    if (f.id === session.fixture.id) {
      return {
        ...f,
        played: true,
        homeGoals: session.homeGoals,
        awayGoals: session.awayGoals,
      };
    }
    if (f.week === session.fixture.week && !f.played) {
      const h = world.clubs[f.homeClubId];
      const a = world.clubs[f.awayClubId];
      const hStr = h ? (h.attackRating + h.midfieldRating + h.defenseRating) / 3 : 60;
      const aStr = a ? (a.attackRating + a.midfieldRating + a.defenseRating) / 3 : 60;
      const diff = (hStr - aStr) * 0.04;
      const hg = Math.max(0, Math.min(5, Math.round(rng.float(0.2, 2.3) + Math.max(0, diff))));
      const ag = Math.max(0, Math.min(5, Math.round(rng.float(0.1, 2.1) + Math.max(0, -diff))));
      return { ...f, played: true, homeGoals: hg, awayGoals: ag };
    }
    return f;
  });

  const nextLeagues: League[] = world.leagues.map((lg) => {
    const weekLeagueFixtures = nextFixtures.filter(
      (f) => f.week === session.fixture.week && f.competitionType !== 'domestic_cup' && f.competitionType !== 'continental_cup' && lg.clubIds.includes(f.homeClubId),
    );
    if (weekLeagueFixtures.length === 0) return lg;

    const rows = lg.standings.map((r) => ({ ...r }));
    for (const fix of weekLeagueFixtures) {
      const hRow = rows.find((r) => r.clubId === fix.homeClubId);
      const aRow = rows.find((r) => r.clubId === fix.awayClubId);
      if (!hRow || !aRow) continue;
      hRow.played += 1;
      aRow.played += 1;
      hRow.goalsFor += fix.homeGoals;
      hRow.goalsAgainst += fix.awayGoals;
      aRow.goalsFor += fix.awayGoals;
      aRow.goalsAgainst += fix.homeGoals;
      if (fix.homeGoals > fix.awayGoals) {
        hRow.won += 1;
        hRow.points += 3;
        aRow.lost += 1;
      } else if (fix.awayGoals > fix.homeGoals) {
        aRow.won += 1;
        aRow.points += 3;
        hRow.lost += 1;
      } else {
        hRow.drawn += 1;
        aRow.drawn += 1;
        hRow.points += 1;
        aRow.points += 1;
      }
    }
    rows.sort(
      (a, b) =>
        b.points - a.points ||
        b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
        b.goalsFor - a.goalsFor,
    );
    return { ...lg, standings: rows };
  });

  const isMotm = session.motmName === player.name;
  const trustDelta = session.playerRating >= 7.5 ? 5 : session.playerRating >= 6.5 ? 2 : -4;
  const fameDelta = session.playerGoals * 2 + (isMotm ? 3 : 0) + (club.tier === 1 ? 1 : 0);

  let nextPlayer: PlayerState = {
    ...player,
    energy: Math.max(15, Math.round(session.playerStamina)),
    morale: Math.min(100, Math.max(10, player.morale + (isWin ? 6 : isDraw ? 1 : -5))),
    sharpness: Math.min(100, player.sharpness + 5),
    fame: Math.min(100, player.fame + fameDelta),
    fanApproval: Math.min(100, Math.max(5, player.fanApproval + (session.playerGoals > 0 ? 4 : isWin ? 2 : -2))),
    managerTrust: Math.min(100, Math.max(5, player.managerTrust + trustDelta)),
    money: player.money + netBonus,
    careerEarnings: player.careerEarnings + netBonus,
    injury: newlyInjured ?? player.injury,
    longTermWear: Math.min(100, player.longTermWear + (newlyInjured?.severity === 'severe' ? 14 : newlyInjured ? 4 : 0)),
    careerAppearances: player.careerAppearances + 1,
    careerGoals: player.careerGoals + session.playerGoals,
    careerAssists: player.careerAssists + session.playerAssists,
    careerCleanSheets: player.careerCleanSheets + (cleanSheet ? 1 : 0),
    careerSaves: player.careerSaves + session.playerSaves,
    careerMotm: player.careerMotm + (isMotm ? 1 : 0),
    careerYellows: player.careerYellows + session.yellowCards,
    careerReds: player.careerReds + (session.redCarded ? 1 : 0),
    seasonAppearances: player.seasonAppearances + 1,
    seasonGoals: player.seasonGoals + session.playerGoals,
    seasonAssists: player.seasonAssists + session.playerAssists,
    seasonCleanSheets: player.seasonCleanSheets + (cleanSheet ? 1 : 0),
    seasonSaves: player.seasonSaves + session.playerSaves,
    seasonRatingSum: Number((player.seasonRatingSum + session.playerRating).toFixed(2)),
    seasonMotm: player.seasonMotm + (isMotm ? 1 : 0),
  };

  // National team call-up milestone check
  const homeNation = world.nations.find((n) => n.id === player.birth.nationId)!;
  const callupThreshold = homeNation.regionTier === 1 ? 76 : homeNation.regionTier === 2 ? 70 : homeNation.regionTier === 3 ? 64 : 55;
  if (!nextPlayer.nationalTeamCapped && nextPlayer.ovr >= callupThreshold) {
    nextPlayer.nationalTeamCapped = true;
    nextPlayer.nationalCaps = 1;
    nextPlayer.fame = Math.min(100, nextPlayer.fame + 8);
  } else if (nextPlayer.nationalTeamCapped && world.week % 10 === 0) {
    nextPlayer.nationalCaps += 1;
    if (rng.chance(nextPlayer.primaryRole === 'ST' ? 0.45 : 0.18)) {
      nextPlayer.nationalGoals += 1;
    }
    if (!nextPlayer.nationalCaptain && nextPlayer.nationalCaps >= 30 && nextPlayer.ovr >= 78) {
      nextPlayer.nationalCaptain = true;
    }
  }

  // Update records
  const records = { ...world.records };
  if (nextPlayer.careerGoals > records.mostCareerGoals.value) {
    records.mostCareerGoals = { holder: nextPlayer.name, value: nextPlayer.careerGoals, isPlayer: true };
  }
  if (nextPlayer.careerAssists > records.mostCareerAssists.value) {
    records.mostCareerAssists = { holder: nextPlayer.name, value: nextPlayer.careerAssists, isPlayer: true };
  }
  if (nextPlayer.seasonGoals > records.mostSeasonGoals.value) {
    records.mostSeasonGoals = { holder: nextPlayer.name, value: nextPlayer.seasonGoals, isPlayer: true };
  }
  if (nextPlayer.nationalCaps > records.mostNationalCaps.value) {
    records.mostNationalCaps = { holder: nextPlayer.name, value: nextPlayer.nationalCaps, isPlayer: true };
  }

  // Cup trophy check if cup fixture won at week 23
  if (
    (session.fixture.competitionType === 'domestic_cup' ||
      session.fixture.competitionType === 'continental_cup') &&
    session.fixture.week >= 22 &&
    isWin
  ) {
    nextPlayer.trophiesWon = [
      ...nextPlayer.trophiesWon,
      {
        season: world.season,
        nameEn: session.fixture.competitionNameEn,
        nameTh: session.fixture.competitionNameTh,
        type: session.fixture.competitionType,
      },
    ];
  }

  const nextNews = [
    {
      id: `news_m_${world.season}_${world.week}`,
      week: world.week,
      season: world.season,
      textEn: `${nextPlayer.name} rated ${session.playerRating.toFixed(1)} in ${session.homeClub.name} ${session.homeGoals}-${session.awayGoals} ${session.awayClub.name}.`,
      textTh: enforceThaiBilateralSpacing(
        `${nextPlayer.name} ได้เรตติ้ง ${session.playerRating.toFixed(1)} ในเกม ${session.homeClub.name} ${session.homeGoals}-${session.awayGoals} ${session.awayClub.name}`,
      ),
    },
    ...world.newsFeed,
  ].slice(0, 20);

  let nextWorld: WorldState = {
    ...world,
    fixtures: nextFixtures,
    leagues: nextLeagues,
    records,
    newsFeed: nextNews,
  };

  nextPlayer = checkAndUnlockAchievements(nextPlayer, nextWorld, session);
  return { player: nextPlayer, world: nextWorld, newlyInjured };
}

export function generateTransferOffers(player: PlayerState, world: WorldState): TransferOffer[] {
  const rng = createRng(`XFER::${world.seed}::${world.season}::${world.week}::${player.ovr}`);
  const currentClub = world.clubs[player.contract.clubId]!;
  const allClubs = Object.values(world.clubs).filter((c) => c.id !== currentClub.id);

  const suitable = allClubs.filter((c) => {
    const avg = (c.attackRating + c.midfieldRating + c.defenseRating) / 3;
    return player.ovr >= avg - 9 && c.tier <= Math.max(1, currentClub.tier);
  });

  const pool = suitable.length >= 2 ? suitable : allClubs.slice(0, 6);
  const picked = rng.shuffle(pool).slice(0, rng.int(2, 4));

  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const cloutMult = 1 + agent.clout * 0.004;

  return picked.map((club, idx) => {
    const baseWage = Math.round(
      (club.tier === 1 ? 14000 : club.tier === 2 ? 4200 : club.tier === 3 ? 1400 : 250) *
        (0.75 + (player.ovr - 50) * 0.04) *
        cloutMult,
    );
    const squadRole: SquadRole =
      player.ovr >= club.midfieldRating + 5
        ? 'key_star'
        : player.ovr >= club.midfieldRating
          ? 'starter'
          : 'rotation';

    return {
      id: `offer_${world.season}_${world.week}_${idx}`,
      clubId: club.id,
      weeklyWage: Math.max(180, baseWage),
      years: rng.int(2, 4),
      appearanceBonus: Math.round(baseWage * 0.12),
      goalBonus: Math.round(baseWage * 0.18),
      releaseClause: Math.round(baseWage * 140),
      squadRole,
      isLoan: player.age <= 21 && club.tier < currentClub.tier && rng.chance(0.35),
      isRivalClub: club.id === currentClub.rivalClubId,
      expiresWeek: world.week + 4,
    };
  });
}

export function acceptTransferOffer(
  player: PlayerState,
  world: WorldState,
  offer: TransferOffer,
): { player: PlayerState; world: WorldState } {
  const newClub = world.clubs[offer.clubId]!;
  const newLeague = world.leagues.find((l) => l.clubIds.includes(newClub.id))!;
  const newFixtures = generateSeasonFixturesForLeague(newLeague, world.clubs, world.season);
  const newTeammates = generateTeammatesForClub(
    newClub,
    player.gender,
    `TEAM::${world.seed}::${newClub.id}::${world.season}`,
  );

  const fanHit = offer.isRivalClub ? -25 : 0;

  let nextPlayer: PlayerState = {
    ...player,
    fanApproval: Math.max(5, player.fanApproval + fanHit),
    managerTrust: 62,
    clubsPlayedCount: player.clubsPlayedCount + 1,
    oneClubSeasons: 1,
    contract: {
      clubId: newClub.id,
      weeklyWage: offer.weeklyWage,
      yearsRemaining: offer.years,
      appearanceBonus: offer.appearanceBonus,
      goalBonus: offer.goalBonus,
      releaseClause: offer.releaseClause,
      squadRole: offer.squadRole,
      signedSeason: world.season,
      loyaltySeasons: 1,
    },
  };

  let nextWorld: WorldState = {
    ...world,
    teammates: newTeammates,
    fixtures: newFixtures,
    transferOffers: [],
    newsFeed: [
      {
        id: `news_xfer_${world.season}_${world.week}`,
        week: world.week,
        season: world.season,
        textEn: offer.isRivalClub
          ? `SHOCK BETRAYAL! ${player.name} signs for bitter rivals ${newClub.name}!`
          : `OFFICIAL: ${player.name} joins ${newClub.name} on ${offer.weeklyWage}/wk.`,
        textTh: enforceThaiBilateralSpacing(
          offer.isRivalClub
            ? `ช็อกวงการ! ${player.name} ย้ายข้ามฟากซบทีมคู่อริตลอดกาลอย่าง ${newClub.name}`
            : `ทางการ: ${player.name} เซ็นสัญญาร่วมทัพ ${newClub.name} ด้วยค่าเหนื่อย ${offer.weeklyWage} ต่อสัปดาห์`,
        ),
      },
      ...world.newsFeed,
    ].slice(0, 20),
  };

  nextPlayer = checkAndUnlockAchievements(nextPlayer, nextWorld);
  return { player: nextPlayer, world: nextWorld };
}

export function advanceWeek(
  player: PlayerState,
  world: WorldState,
): {
  player: PlayerState;
  world: WorldState;
  triggeredEvent: LifeEvent | null;
  seasonEnded: boolean;
} {
  const rng = createRng(`WK::${world.seed}::${world.season}::${world.week}`);
  const assetUpkeep = player.ownedAssetIds.reduce((sum, id) => {
    const a = LIFESTYLE_ASSETS.find((x) => x.id === id);
    return sum + (a ? a.weeklyUpkeep : 0);
  }, 0);
  const assetIncome = player.ownedAssetIds.reduce((sum, id) => {
    const a = LIFESTYLE_ASSETS.find((x) => x.id === id);
    return sum + (a ? a.weeklyIncome : 0);
  }, 0);
  const assetRecovery = player.ownedAssetIds.reduce((sum, id) => {
    const a = LIFESTYLE_ASSETS.find((x) => x.id === id);
    return sum + (a ? a.recoveryBonus : 0);
  }, 0);

  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const netWage = Math.round(player.contract.weeklyWage * (1 - agent.commissionPct / 100));
  const netCashFlow = netWage + assetIncome - player.weeklyLivingCost - assetUpkeep;

  const healSpeed = player.ownedAssetIds.includes('staff_physio') ? 2 : 1;
  const nextInjury = player.injury
    ? player.injury.weeksRemaining - healSpeed <= 0
      ? null
      : { ...player.injury, weeksRemaining: player.injury.weeksRemaining - healSpeed }
    : null;

  let nextPlayer: PlayerState = {
    ...player,
    money: player.money + netCashFlow,
    careerEarnings: player.careerEarnings + Math.max(0, netWage + assetIncome),
    energy: Math.min(100, player.energy + 12 + assetRecovery),
    injury: nextInjury,
  };

  const nextWeek = world.week + 1;
  let nextWorld: WorldState = {
    ...world,
    week: nextWeek,
    transferOffers: world.transferOffers.filter((o) => o.expiresWeek >= nextWeek),
  };

  // Refresh transfer offers during mid-season and end-of-season windows
  if (nextWeek === 12 || nextWeek === 26 || nextWeek === 36) {
    nextWorld.transferOffers = generateTransferOffers(nextPlayer, nextWorld);
  }

  let triggeredEvent: LifeEvent | null = null;
  if (rng.chance(0.28)) {
    triggeredEvent = rng.pick(LIFE_EVENTS);
  }

  // End of Season rollover at week 41
  let seasonEnded = false;
  if (nextWeek > 40) {
    seasonEnded = true;
    const rollover = processEndOfSeason(nextPlayer, nextWorld);
    nextPlayer = rollover.player;
    nextWorld = rollover.world;
  }

  nextPlayer = checkAndUnlockAchievements(nextPlayer, nextWorld);
  return { player: nextPlayer, world: nextWorld, triggeredEvent, seasonEnded };
}

function processEndOfSeason(
  player: PlayerState,
  world: WorldState,
): { player: PlayerState; world: WorldState } {
  const rng = createRng(`EOS::${world.seed}::${world.season}`);
  const club = world.clubs[player.contract.clubId]!;
  const league = world.leagues.find((l) => l.id === club.leagueId)!;
  const rankIdx = league.standings.findIndex((r) => r.clubId === club.id);
  const leaguePos = rankIdx >= 0 ? rankIdx + 1 : 5;
  const avgRating =
    player.seasonAppearances > 0
      ? Number((player.seasonRatingSum / player.seasonAppearances).toFixed(2))
      : 6.0;

  const trophiesWonEn: string[] = [];
  const trophiesWonTh: string[] = [];
  const nextTrophies = [...player.trophiesWon];
  const nextAwards = [...player.awardsWon];

  if (leaguePos === 1) {
    trophiesWonEn.push(`${league.nameEn} Champion`);
    trophiesWonTh.push(enforceThaiBilateralSpacing(`แชมป์ ${league.nameTh}`));
    nextTrophies.push({
      season: world.season,
      nameEn: `${league.nameEn} Champion`,
      nameTh: enforceThaiBilateralSpacing(`แชมป์ ${league.nameTh}`),
      type: league.tier === 0 ? 'grassroots' : 'league',
    });
  }

  // Quadrennial World Cup every 4 seasons if capped!
  if (world.season % 4 === 0 && player.nationalTeamCapped) {
    const homeNation = world.nations.find((n) => n.id === player.birth.nationId)!;
    const wcScore = player.ovr + (4 - homeNation.regionTier) * 5 + rng.int(-15, 18);
    if (wcScore >= 96) {
      trophiesWonEn.push('World Cup Champion');
      trophiesWonTh.push(enforceThaiBilateralSpacing('แชมป์ฟุตบอลโลก World Cup'));
      nextTrophies.push({
        season: world.season,
        nameEn: 'World Cup Champion',
        nameTh: enforceThaiBilateralSpacing('แชมป์ฟุตบอลโลก World Cup'),
        type: 'world_cup',
      });
    }
  }

  // Seasonal Awards
  if (player.seasonGoals >= 18 && player.seasonAppearances >= 12) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'golden_boot',
      nameEn: 'League Golden Boot',
      nameTh: enforceThaiBilateralSpacing('รางวัลดาวซัลโว Golden Boot'),
      clubName: club.name,
    });
  }
  if (player.seasonAssists >= 12 && player.seasonAppearances >= 12) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'playmaker',
      nameEn: 'League Playmaker Award',
      nameTh: enforceThaiBilateralSpacing('รางวัลจอมแอสซิสต์ Playmaker Award'),
      clubName: club.name,
    });
  }
  if (player.primaryRole === 'GK' && player.seasonCleanSheets >= 8 && player.seasonAppearances >= 12) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'golden_glove',
      nameEn: 'League Golden Glove',
      nameTh: enforceThaiBilateralSpacing('รางวัลผู้รักษาประตูยอดเยี่ยม Golden Glove'),
      clubName: club.name,
    });
  }
  if (player.age <= 21 && avgRating >= 7.2 && player.seasonAppearances >= 12) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'young_player',
      nameEn: 'Young Player of the Season',
      nameTh: enforceThaiBilateralSpacing('รางวัลดาวรุ่งยอดเยี่ยมประจำฤดูกาล'),
      clubName: club.name,
    });
  }
  if (avgRating >= 7.6 && player.seasonAppearances >= 12) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'player_of_year',
      nameEn: 'League Player of the Year',
      nameTh: enforceThaiBilateralSpacing('นักเตะยอดเยี่ยมประจำลีก'),
      clubName: club.name,
    });
  }
  if (club.tier === 1 && avgRating >= 8.1 && (player.seasonGoals + player.seasonAssists) >= 24) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'world_best',
      nameEn: 'World Best Player Trophy',
      nameTh: enforceThaiBilateralSpacing('รางวัลนักเตะยอดเยี่ยมแห่งโลก'),
      clubName: club.name,
    });
  }

  // Aging curve: age > 32 starts gentle physical decline unless high discipline
  const nextAttrs: Attributes = { ...player.attributes };
  if (player.age >= 32) {
    const declineChance = player.discipline >= 85 ? 0.25 : 0.6;
    if (rng.chance(declineChance)) {
      nextAttrs.acceleration = Math.max(30, nextAttrs.acceleration - 2);
      nextAttrs.sprintSpeed = Math.max(30, nextAttrs.sprintSpeed - 2);
      nextAttrs.stamina = Math.max(35, nextAttrs.stamina - 1);
    }
  }

  const nextSeason = world.season + 1;
  const freshFixtures = generateSeasonFixturesForLeague(league, world.clubs, nextSeason);
  const resetLeagues = world.leagues.map((l) => ({
    ...l,
    standings: l.clubIds.map((clubId) => ({
      clubId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    })),
  }));

  const nextPlayer: PlayerState = {
    ...player,
    age: player.age + 1,
    attributes: nextAttrs,
    ovr: calculateOvr(nextAttrs, player.primaryRole),
    oneClubSeasons: player.oneClubSeasons + 1,
    contract: {
      ...player.contract,
      yearsRemaining: Math.max(1, player.contract.yearsRemaining - 1),
      loyaltySeasons: player.contract.loyaltySeasons + 1,
    },
    trophiesWon: nextTrophies,
    awardsWon: nextAwards,
    seasonHistory: [
      ...player.seasonHistory,
      {
        season: world.season,
        age: player.age,
        clubName: club.name,
        leagueNameEn: league.nameEn,
        leagueNameTh: league.nameTh,
        appearances: player.seasonAppearances,
        goals: player.seasonGoals,
        assists: player.seasonAssists,
        cleanSheets: player.seasonCleanSheets,
        saves: player.seasonSaves,
        avgRating,
        leaguePosition: leaguePos,
        trophiesWonEn,
        trophiesWonTh,
      },
    ],
    seasonAppearances: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonCleanSheets: 0,
    seasonSaves: 0,
    seasonRatingSum: 0,
    seasonMotm: 0,
  };

  const nextWorld: WorldState = {
    ...world,
    season: nextSeason,
    week: 1,
    leagues: resetLeagues,
    fixtures: freshFixtures,
    transferOffers: generateTransferOffers(nextPlayer, world),
    newsFeed: [
      {
        id: `news_eos_${nextSeason}`,
        week: 1,
        season: nextSeason,
        textEn: `Season ${nextSeason} kicks off! ${nextPlayer.name} enters age ${nextPlayer.age}.`,
        textTh: enforceThaiBilateralSpacing(
          `ฤดูกาลที่ ${nextSeason} เปิดฉากขึ้นแล้ว! ${nextPlayer.name} ก้าวสู่วัย ${nextPlayer.age} ปี`,
        ),
      },
      ...world.newsFeed,
    ].slice(0, 20),
  };

  return { player: nextPlayer, world: nextWorld };
}

export function resolveLifeEventChoice(
  player: PlayerState,
  choice: LifeEventChoice,
): PlayerState {
  const e = choice.effects;
  const nextAttrs: Attributes = { ...player.attributes };
  if (e.attributeBoost) {
    for (const [k, v] of Object.entries(e.attributeBoost)) {
      const key = k as keyof Attributes;
      nextAttrs[key] = Math.min(99, Math.max(20, nextAttrs[key] + (v ?? 0)));
    }
  }

  return {
    ...player,
    attributes: nextAttrs,
    ovr: calculateOvr(nextAttrs, player.primaryRole),
    money: Math.max(0, player.money + (e.money ?? 0)),
    morale: Math.min(100, Math.max(0, player.morale + (e.morale ?? 0))),
    energy: Math.min(100, Math.max(0, player.energy + (e.energy ?? 0))),
    discipline: Math.min(100, Math.max(0, player.discipline + (e.discipline ?? 0))),
    fame: Math.min(100, Math.max(0, player.fame + (e.fame ?? 0))),
    managerTrust: Math.min(100, Math.max(0, player.managerTrust + (e.managerTrust ?? 0))),
    fanApproval: Math.min(100, Math.max(0, player.fanApproval + (e.fanApproval ?? 0))),
    familyBond: Math.min(100, Math.max(0, player.familyBond + (e.familyBond ?? 0))),
    integrity: Math.min(100, Math.max(0, player.integrity + (e.integrity ?? 0))),
    scandalsCount: player.scandalsCount + (e.triggerScandal ? 1 : 0),
  };
}

export function purchaseLifestyleAsset(player: PlayerState, assetId: string): PlayerState {
  const asset = LIFESTYLE_ASSETS.find((a) => a.id === assetId);
  if (!asset || player.ownedAssetIds.includes(assetId) || player.money < asset.cost) {
    return player;
  }
  return {
    ...player,
    money: player.money - asset.cost,
    ownedAssetIds: [...player.ownedAssetIds, assetId],
    morale: Math.min(100, player.morale + asset.moraleBonus),
    fame: Math.min(100, player.fame + asset.reputationBonus),
  };
}

export function usePainkillersForInjury(player: PlayerState): PlayerState {
  if (!player.injury) return player;
  return {
    ...player,
    injury: null,
    longTermWear: Math.min(100, player.longTermWear + 12),
    morale: Math.max(10, player.morale - 4),
  };
}

export function retirePlayerAndCreateEnding(
  player: PlayerState,
  world: WorldState,
): { player: PlayerState; hofEntry: HallOfFameEntry } {
  const ending = evaluateCareerEnding(player, world);
  const club = world.clubs[player.contract.clubId]!;
  const retiredPlayer: PlayerState = {
    ...player,
    retired: true,
    ending,
  };
  const hofEntry: HallOfFameEntry = {
    id: `hof_${Date.now()}_${player.birth.seed}`,
    name: player.name,
    gender: player.gender,
    nationId: player.birth.nationId,
    primaryRole: player.primaryRole,
    peakOvr: player.ovr,
    careerAppearances: player.careerAppearances,
    careerGoals: player.careerGoals,
    careerAssists: player.careerAssists,
    trophiesCount: player.trophiesWon.length,
    awardsCount: player.awardsWon.length,
    endingId: ending.id,
    endingTitleEn: ending.titleEn,
    endingTitleTh: ending.titleTh,
    legacyScore: ending.legacyScore,
    appearance: player.appearance,
    kitPrimary: club.primaryColor,
    kitSecondary: club.secondaryColor,
    inductedDate: new Date().toISOString().slice(0, 10),
  };
  return { player: retiredPlayer, hofEntry };
}

export function createManagerModeFromCareer(
  player: PlayerState,
  world: WorldState,
): ManagerModeState {
  const club = world.clubs[player.contract.clubId]!;
  return {
    active: true,
    clubId: club.id,
    tacticalStyle: club.tacticalStyle,
    seasonsManaged: 1,
    wins: 0,
    draws: 0,
    losses: 0,
    trophiesWon: 0,
    boardConfidence: 72,
  };
}

export function simulateManagerMatchWeek(
  manager: ManagerModeState,
  world: WorldState,
): { manager: ManagerModeState; world: WorldState; summaryEn: string; summaryTh: string } {
  const rng = createRng(`MGR::${world.seed}::${world.season}::${world.week}`);
  const club = world.clubs[manager.clubId]!;
  const league = world.leagues.find((l) => l.id === club.leagueId)!;
  const oppId = rng.pick(league.clubIds.filter((id) => id !== club.id));
  const opp = world.clubs[oppId]!;

  const bonus = manager.tacticalStyle === 'gegenpress' ? 3 : manager.tacticalStyle === 'tiki_taka' ? 2 : 1;
  const ourGoals = Math.max(0, Math.min(5, Math.round(rng.float(0.4, 2.4) + (club.attackRating + bonus - opp.defenseRating) * 0.05)));
  const oppGoals = Math.max(0, Math.min(4, Math.round(rng.float(0.3, 2.1) + (opp.attackRating - club.defenseRating) * 0.04)));

  const won = ourGoals > oppGoals;
  const drew = ourGoals === oppGoals;

  const nextManager: ManagerModeState = {
    ...manager,
    wins: manager.wins + (won ? 1 : 0),
    draws: manager.draws + (drew ? 1 : 0),
    losses: manager.losses + (!won && !drew ? 1 : 0),
    boardConfidence: Math.min(100, Math.max(15, manager.boardConfidence + (won ? 5 : drew ? 1 : -5))),
  };

  const nextWorld: WorldState = {
    ...world,
    week: world.week + 1 > 40 ? 1 : world.week + 1,
    season: world.week + 1 > 40 ? world.season + 1 : world.season,
  };

  return {
    manager: nextManager,
    world: nextWorld,
    summaryEn: `Managed ${club.name} ${ourGoals} - ${oppGoals} ${opp.name} (${manager.tacticalStyle}).`,
    summaryTh: enforceThaiBilateralSpacing(
      `คุมทีม ${club.name} ${ourGoals} - ${oppGoals} ${opp.name} ด้วยแท็กติก ${manager.tacticalStyle}`,
    ),
  };
}

export function normalizeAppearance(
  appearance: Partial<PlayerState['appearance']> | undefined,
): PlayerState['appearance'] {
  return {
    skinTone: appearance?.skinTone ?? 2,
    hairStyle: appearance?.hairStyle ?? 1,
    hairColor: appearance?.hairColor ?? 0,
    facialHair: appearance?.facialHair ?? 0,
    eyebrowStyle: appearance?.eyebrowStyle ?? 0,
    eyeShape: appearance?.eyeShape ?? 0,
    eyeColor: appearance?.eyeColor ?? 0,
    faceShape: appearance?.faceShape ?? 0,
    marking: appearance?.marking ?? 0,
    accessory: appearance?.accessory ?? 0,
    kitStyle: appearance?.kitStyle ?? 0,
  };
}

export function normalizeLoadedSlot(slot: SaveSlot): SaveSlot {
  return {
    ...slot,
    player: {
      ...slot.player,
      appearance: normalizeAppearance(slot.player?.appearance),
    },
    world: {
      ...slot.world,
      teammates: (slot.world?.teammates ?? []).map((tm) => ({
        ...tm,
        appearance: normalizeAppearance(tm.appearance),
      })),
    },
  };
}

export function loadSaveSlots(): SaveSlot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SaveSlot[];
    return parsed.map(normalizeLoadedSlot);
  } catch {
    return [];
  }
}

export function saveGameSlot(slot: SaveSlot): SaveSlot[] {
  const existing = loadSaveSlots().filter((s) => s.slotId !== slot.slotId);
  const updated = [slot, ...existing].slice(0, 5);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function deleteSaveSlot(slotId: string): SaveSlot[] {
  const updated = loadSaveSlots().filter((s) => s.slotId !== slotId);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function loadHallOfFame(): HallOfFameEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HOF_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as HallOfFameEntry[];
  } catch {
    return [];
  }
}

export function addHallOfFameEntry(entry: HallOfFameEntry): HallOfFameEntry[] {
  const existing = loadHallOfFame();
  const updated = [entry, ...existing]
    .sort((a, b) => b.legacyScore - a.legacyScore)
    .slice(0, 20);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function getAchievementCatalog() {
  return ACHIEVEMENTS;
}

export function getClubBadgeLabel(club: Club, world: WorldState): string {
  const nation = world.nations.find((n) => n.id === club.nationId);
  return `${club.name} (${nation?.code ?? 'INT'})`;
}
