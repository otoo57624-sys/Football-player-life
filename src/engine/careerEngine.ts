import { EXPANDED_APPEARANCE_LIMITS } from '../data/appearanceCatalog';
import { computeTalentModifiers, rollBirthTalents } from '../data/birthTalentsCatalog';
import { DREAM_TEAM_CLUB_ID, DREAM_TEAM_STAFF } from '../data/dreamTeamCatalog';
import { ACHIEVEMENTS, evaluateCareerEnding } from '../data/eventsAndAchievements';
import { GLOBAL_LEAGUE_CATALOG } from '../data/globalClubsCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import {
  computeRetirementStatueTier,
  evaluateLegacyBucketList,
} from '../data/legacyBucketList';
import { resolveCompetitionTrophyId } from '../data/trophyCompendium';
import {
  SIGNATURE_MOVES_BY_ID,
  rollStartingSignatureMove,
  rollUnlockableSignatureMove,
} from '../data/signatureMovesCatalog';
import { AGENTS, LIFESTYLE_ASSETS, NATIONS, PLAYSTYLE_TRAITS } from '../data/worldCatalog';
import { evaluateLegendBadges, getDifficultyProfile } from './difficultyConfig';
import {
  buildInternationalCycleState,
  resolveSeasonWorldCupAndContinentalCycle,
} from './internationalCycleEngine';
import { pickWeeklyLifeEvent } from './lifeEventsEngine';
import {
  generateLockerRoomThread,
  recordCareerMemory,
  syncLockerRoomContacts,
} from './lockerRoomEngine';
import {
  enrichManagerModeState,
  finalizeManagerMatch,
  getNextManagerFixture,
} from './managerCareerEngine';
import { captureScrapbookMilestone } from './scrapbookEngine';
import { ensureOffPitchProfile, processWeeklyOffPitchEconomy } from './offPitchEngine';
import { createRng, seededRandom } from './prng';
import { createStructuredInjury } from './rehabEngine';
import {
  buildAllTimeLeaderboards,
  evolveLivingWorldSeason,
  generateInitialCohortStars,
  generateInitialProdigyRivals,
  stepRivalsWeekly,
} from './rivalsAndHistoryEngine';
import { syncSquadRivalry } from './squadRivalrySystem';
import {
  buildEnrichedTransferOffer,
  computeScoutWatchlist,
  evaluateProactivePoachingBids,
} from './transferPoachingEngine';
import { runWeeklyGlobalClubAi } from './worldAiEngine';
import type {
  Attributes,
  BirthDestiny,
  Club,
  ContinentId,
  DifficultyMode,
  FinancialPeriodBreakdown,
  HallOfFameEntry,
  InjuryState,
  Language,
  League,
  LifeEvent,
  LifeEventChoice,
  LifestyleAsset,
  ManagerModeState,
  MatchSession,
  PlayerState,
  SaveSlot,
  SignatureMoveCategory,
  SquadRole,
  StartingClubOffer,
  TrainingFocus,
  TransferOffer,
  WorldState,
} from './types';
import {
  buildDeterministicClubCrest,
  buildDeterministicKitPattern,
  buildUniqueGrassrootsVisuals,
  calculateOvr,
  ensureUniqueClubCrest,
  formatCleanClubShortCode,
  generateSeasonFixturesForLeague,
  generateTeammatesForClub,
  isLegacyGenericGrassrootsVisual,
} from './worldGen';

const SAVE_STORAGE_KEY = 'fpl_1in8b_save_slots_v1';
const HOF_STORAGE_KEY = 'fpl_1in8b_hall_of_fame_v1';

export function getClubDisplayName(club: Club, language: Language): string {
  return language === 'th' ? club.nameTh || club.name : club.name;
}

export function getStadiumDisplayName(club: Club, language: Language): string {
  return language === 'th' ? club.stadiumNameTh || club.stadiumName : club.stadiumName;
}

export function resolveFixtureClub(clubId: string, world: WorldState): Club {
  const existing = world.clubs[clubId];
  if (existing) return existing;

  if (clubId.startsWith('nat_')) {
    const nationId = clubId.slice(4);
    const nation = world.nations.find((n) => n.id === nationId) ?? NATIONS[0]!;
    const base =
      nation.regionTier === 1 ? 86 : nation.regionTier === 2 ? 77 : nation.regionTier === 3 ? 68 : 57;
    return {
      id: clubId,
      name: `${nation.nameEn} National XI`,
      nameTh: enforceThaiBilateralSpacing(`ทีมชาติ${nation.nameTh}`),
      shortCode: formatCleanClubShortCode(nation.code, nation.nameEn),
      nationId: nation.id,
      continent: nation.continent ?? 'europe',
      leagueId: `nat_circuit_${nation.continent ?? 'global'}`,
      tier: 1,
      reputation: base + 6,
      ambition: 95,
      budget: 0,
      stadiumName: `${nation.nameEn} National Stadium`,
      stadiumNameTh: enforceThaiBilateralSpacing(`สนามกีฬาแห่งชาติ ${nation.nameTh}`),
      stadiumCapacity: nation.regionTier === 1 ? 78000 : nation.regionTier === 2 ? 60000 : 45000,
      tacticalStyle: nation.regionTier === 1 ? 'gegenpress' : 'counter',
      managerName: `${nation.code} Head Coach`,
      managerPatience: 75,
      primaryColor: nation.primaryColor,
      secondaryColor: nation.secondaryColor,
      accentColor: nation.accentColor,
      kitPattern: 'sash',
      crest: { shape: 'shield', pattern: 'sash', symbol: 'crown' },
      attackRating: base,
      midfieldRating: base,
      defenseRating: base,
    };
  }

  const firstClub = Object.values(world.clubs)[0];
  if (firstClub) return firstClub;

  const fallbackNation = world.nations[0] ?? NATIONS[0]!;
  return {
    id: clubId || 'fallback_fc',
    name: 'Independent FC',
    nameTh: enforceThaiBilateralSpacing('สโมสรอิสระเอฟซี'),
    shortCode: 'IND',
    nationId: fallbackNation.id,
    continent: fallbackNation.continent ?? 'europe',
    leagueId: world.leagues[0]?.id ?? 'fallback_league',
    tier: 1,
    reputation: 60,
    ambition: 60,
    budget: 500000,
    stadiumName: 'Municipal Ground',
    stadiumNameTh: enforceThaiBilateralSpacing('สนามกีฬาเทศบาล'),
    stadiumCapacity: 12000,
    tacticalStyle: 'counter',
    managerName: 'Coach',
    managerPatience: 70,
    primaryColor: fallbackNation.primaryColor,
    secondaryColor: fallbackNation.secondaryColor,
    accentColor: fallbackNation.accentColor,
    kitPattern: 'solid',
    crest: { shape: 'shield', pattern: 'solid', symbol: 'ball' },
    attackRating: 60,
    midfieldRating: 60,
    defenseRating: 60,
  };
}

function sortLeagueStandings(rows: League['standings']): League['standings'] {
  return [...rows].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor,
  );
}

function simulateGlobalStandingsToWeek(
  leagues: League[],
  clubs: Record<string, Club>,
  week: number,
  seed: string,
  season: number,
  excludeLeagueIds: Set<string> = new Set(),
): League[] {
  const clampedWeek = Math.min(40, Math.max(1, week));
  return leagues.map((lg) => {
    if (excludeLeagueIds.has(lg.id)) return lg;
    const n = lg.clubIds.length;
    if (n < 2) return lg;

    const padded = n % 2 === 1 ? [...lg.clubIds, '__BYE__'] : [...lg.clubIds];
    const m = padded.length;
    const roundsPerHalf = m - 1;
    const totalRounds = (n <= 6 ? 3 : 2) * roundsPerHalf;
    const targetPlayed = Math.min(totalRounds, Math.max(1, Math.round((clampedWeek / 40) * totalRounds)));
    const currentMaxPlayed = lg.standings.reduce((mx, r) => Math.max(mx, r.played), 0);
    const currentMinPlayed = lg.standings.reduce(
      (min, r) => Math.min(min, r.played),
      lg.standings[0]?.played ?? 0,
    );
    const startRound = n % 2 === 1 ? currentMaxPlayed : currentMinPlayed;
    if (startRound >= targetPlayed) return lg;

    const rows = lg.standings.map((r) => ({ ...r }));
    const rowById = new Map(rows.map((r) => [r.clubId, r]));

    for (let roundIdx = startRound; roundIdx < targetPlayed; roundIdx++) {
      const rng = createRng(`GLB::${seed}::${season}::${lg.id}::${roundIdx}`);
      const half = Math.floor(roundIdx / roundsPerHalf);
      const rInHalf = roundIdx % roundsPerHalf;
      const rot = padded.slice(1);
      const rotated = [...rot.slice(rot.length - rInHalf), ...rot.slice(0, rot.length - rInHalf)];
      const roundOrder = [padded[0]!, ...rotated];
      for (let i = 0; i < m / 2; i++) {
        const homeId = half % 2 === 0 ? roundOrder[i]! : roundOrder[m - 1 - i]!;
        const awayId = half % 2 === 0 ? roundOrder[m - 1 - i]! : roundOrder[i]!;
        if (homeId === '__BYE__' || awayId === '__BYE__') continue;
        const h = clubs[homeId];
        const a = clubs[awayId];
        const hRow = rowById.get(homeId);
        const aRow = rowById.get(awayId);
        if (!hRow || !aRow) continue;

        const hStr = h ? (h.attackRating + h.midfieldRating + h.defenseRating) / 3 : 60;
        const aStr = a ? (a.attackRating + a.midfieldRating + a.defenseRating) / 3 : 60;
        const diff = (hStr + 2 - aStr) * 0.045;
        const hg = Math.max(0, Math.min(5, Math.round(rng.float(0.25, 2.25) + Math.max(0, diff))));
        const ag = Math.max(0, Math.min(5, Math.round(rng.float(0.15, 2.05) + Math.max(0, -diff))));

        hRow.played += 1;
        aRow.played += 1;
        hRow.goalsFor += hg;
        hRow.goalsAgainst += ag;
        aRow.goalsFor += ag;
        aRow.goalsAgainst += hg;
        if (hg > ag) {
          hRow.won += 1;
          hRow.points += 3;
          aRow.lost += 1;
        } else if (ag > hg) {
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
    }

    return { ...lg, standings: sortLeagueStandings(rows) };
  });
}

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

export const MAX_SIGNATURE_MOVES_PER_CHARACTER = 1;

export function toggleEquipSignatureMove(
  player: PlayerState,
  moveId: string,
): PlayerState {
  const unlocked = (player.unlockedSignatureMoves ?? []).slice(0, MAX_SIGNATURE_MOVES_PER_CHARACTER);
  if (!unlocked.includes(moveId) || !SIGNATURE_MOVES_BY_ID[moveId]) {
    return player;
  }
  const equipped = [...(player.equippedSignatureMoves ?? [])]
    .filter((id) => unlocked.includes(id) && Boolean(SIGNATURE_MOVES_BY_ID[id]))
    .slice(0, MAX_SIGNATURE_MOVES_PER_CHARACTER);
  if (equipped.includes(moveId)) {
    return {
      ...player,
      equippedSignatureMoves: equipped.filter((id) => id !== moveId),
    };
  }
  if (equipped.length >= MAX_SIGNATURE_MOVES_PER_CHARACTER) {
    return player;
  }
  return {
    ...player,
    equippedSignatureMoves: [...equipped, moveId].slice(0, MAX_SIGNATURE_MOVES_PER_CHARACTER),
  };
}

export function grantSignatureMoveUnlock(
  player: PlayerState,
  seed: string,
  preferredCategory?: SignatureMoveCategory,
): { player: PlayerState; unlockedMoveId?: string } {
  // Strictly locked: each rolled character has only 1 signature move for their career.
  if (
    player.birth?.innateSignatureMoveId ||
    (player.unlockedSignatureMoves?.length ?? 0) >= MAX_SIGNATURE_MOVES_PER_CHARACTER
  ) {
    return { player };
  }
  const move = rollUnlockableSignatureMove(seed, player, preferredCategory);
  if (!move) return { player };
  return {
    player: {
      ...player,
      unlockedSignatureMoves: [move.id],
      equippedSignatureMoves: [move.id],
    },
    unlockedMoveId: move.id,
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
    player.trophiesWon.some(
      (t) => t.type === 'continental_cup' || t.type === 'global_club_cup',
    ),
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

export const MAX_BLOCK_WEEKS = 3;
export const MAX_BLOCK_ACTIONS = 9;
export const MAX_WEEKLY_ACTIONS = MAX_BLOCK_ACTIONS;
export const MAX_BLOCK_FREE_RESTS = 3;
export const MAX_BLOCK_PAID_PHYSIOS = 3;

export function previewNextFixtureAdvance(
  player: PlayerState,
  world: WorldState,
): {
  weeksToAdvance: 1 | 2 | 3;
  reason: 'matchday' | 'season_end' | 'off_window';
  allocatedAp: number;
  allocatedRests: number;
  nextFixtureWeek: number | null;
} {
  const clubId = player.contract.clubId;
  let weeksToAdvance = 0;
  let reason: 'matchday' | 'season_end' | 'off_window' = 'off_window';
  let nextFixtureWeek: number | null = null;

  for (let step = 1; step <= MAX_BLOCK_WEEKS; step++) {
    weeksToAdvance = step;
    const candidateWeek = world.week + step;
    if (candidateWeek > 40) {
      reason = 'season_end';
      break;
    }
    const willBeClearedByStep =
      !player.injury ||
      player.injury.weeksRemaining <=
        step * (player.ownedAssetIds.includes('staff_physio') ? 2 : 1);
    const hasMatchAtWeek =
      willBeClearedByStep &&
      world.fixtures.some(
        (f) =>
          !f.played &&
          f.week === candidateWeek &&
          (f.isNationalTeam
            ? player.nationalTeamCapped &&
              (f.homeClubId === `nat_${player.birth.nationId}` ||
                f.awayClubId === `nat_${player.birth.nationId}`)
            : f.homeClubId === clubId || f.awayClubId === clubId),
      );
    if (hasMatchAtWeek) {
      reason = 'matchday';
      nextFixtureWeek = candidateWeek;
      break;
    }
  }

  const clamped = Math.max(1, Math.min(3, weeksToAdvance)) as 1 | 2 | 3;
  return {
    weeksToAdvance: clamped,
    reason,
    allocatedAp: clamped * 3,
    allocatedRests: clamped,
    nextFixtureWeek,
  };
}

export function getAssetEffectiveCost(asset: LifestyleAsset, difficulty?: DifficultyMode): number {
  const profile = getDifficultyProfile(difficulty);
  if (asset.category === 'investment' || asset.category === 'rental') {
    return Math.round(asset.cost * profile.businessCostMult);
  }
  return asset.cost;
}

export function getPhysioClinicCost(player: PlayerState): number {
  return Math.max(80, Math.min(2500, Math.round((player.contract?.weeklyWage ?? 200) * 0.35)));
}

export function getBootRepairCost(player: PlayerState): number {
  if (player.ownedAssetIds.includes('boots_signature_deal')) return 350;
  if (player.ownedAssetIds.includes('boots_pro_carbon')) return 180;
  return 90;
}

export function repairMatchBoots(player: PlayerState): PlayerState {
  const cur = player.bootDurability ?? 100;
  if (cur >= 100) return player;
  const cost = getBootRepairCost(player);
  if (player.money < cost) return player;
  return {
    ...player,
    money: Math.max(0, player.money - cost),
    bootDurability: 100,
  };
}

export function getAttributeXpThreshold(rating: number): number {
  if (rating < 65) return 100;
  if (rating < 75) return 240;
  if (rating < 85) return 520;
  return 950;
}

export function getEffectivePotentialCeiling(player: PlayerState): number {
  return Math.min(
    99,
    player.birth.hiddenPotentialCeiling +
      (player.potentialCeilingBonus ?? 0) +
      Math.min(4, Math.floor(player.discipline / 30)),
  );
}

export function getWeeklyTaxRate(weeklyWage: number, difficulty?: DifficultyMode): number {
  const extra = getDifficultyProfile(difficulty).progressiveTaxAdder;
  if (weeklyWage >= 25000) return Math.min(0.45, 0.24 + extra);
  if (weeklyWage >= 8000) return Math.min(0.4, 0.18 + extra);
  if (weeklyWage >= 2000) return Math.min(0.35, 0.12 + extra * 0.75);
  return Math.min(0.25, 0.06 + extra * 0.5);
}

function applyAttributeXpGains(
  player: PlayerState,
  xpGains: Partial<Record<keyof Attributes, number>>,
): {
  nextAttrs: Attributes;
  nextXp: Partial<Record<keyof Attributes, number>>;
  nextNeglected: Partial<Record<keyof Attributes, number>>;
  leveledUp: (keyof Attributes)[];
  xpTrained: (keyof Attributes)[];
} {
  const nextAttrs: Attributes = { ...player.attributes };
  const nextXp: Partial<Record<keyof Attributes, number>> = { ...(player.attributeXp ?? {}) };
  const nextNeglected: Partial<Record<keyof Attributes, number>> = {
    ...(player.attributeWeeksNeglected ?? {}),
  };
  const leveledUp: (keyof Attributes)[] = [];
  const xpTrained: (keyof Attributes)[] = [];

  for (const [k, rawGain] of Object.entries(xpGains)) {
    const stat = k as keyof Attributes;
    const gain = Math.max(0, Math.round(rawGain ?? 0));
    if (gain <= 0) continue;

    nextNeglected[stat] = 0;
    const current = nextAttrs[stat];
    if (current >= 99) {
      nextXp[stat] = 0;
      continue;
    }

    xpTrained.push(stat);
    let totalXp = Math.max(0, (nextXp[stat] ?? 0) + gain);
    const threshold = getAttributeXpThreshold(current);

    if (totalXp >= threshold) {
      nextAttrs[stat] = Math.min(99, current + 1);
      totalXp = Math.min(totalXp - threshold, Math.round(getAttributeXpThreshold(nextAttrs[stat]) * 0.65));
      leveledUp.push(stat);
    }
    nextXp[stat] = totalXp;
  }

  return { nextAttrs, nextXp, nextNeglected, leveledUp, xpTrained };
}

export type TrainingBlockedReason =
  | 'no_actions'
  | 'rest_limit'
  | 'physio_limit'
  | 'no_funds'
  | 'injured'
  | 'low_energy';

export function applyTraining(
  player: PlayerState,
  focus: TrainingFocus,
  club?: Club,
): {
  player: PlayerState;
  gainedStats: string[];
  xpGainedStats: string[];
  blockedReason?: TrainingBlockedReason;
  overtrainingInjury?: InjuryState | null;
  unlockedSignatureMoveId?: string;
} {
  const actionsLeft = player.weeklyActionsRemaining ?? player.allocatedBlockActions ?? MAX_WEEKLY_ACTIONS;

  // Free Rest (Recovery) corresponds to elapsed weeks and DOES NOT consume Training AP
  if (focus === 'recovery') {
    const maxFreeRests = player.allocatedFreeRests ?? MAX_BLOCK_FREE_RESTS;
    const restsUsed =
      player.weeklyFreeRestsUsed ?? (player.weeklyFreeRestUsed ? maxFreeRests : 0);
    if (restsUsed >= maxFreeRests) {
      return { player, gainedStats: [], xpGainedStats: [], blockedReason: 'rest_limit' };
    }
    const nextRests = restsUsed + 1;
    const healBoost = player.ownedAssetIds.includes('staff_physio') ? 1 : 0;
    const prevInjury = player.injury;
    const nextInjury = prevInjury
      ? prevInjury.weeksRemaining - (1 + healBoost) <= 0
        ? null
        : {
            ...prevInjury,
            weeksRemaining: prevInjury.weeksRemaining - (1 + healBoost),
            relapseRisk: Math.max(4, (prevInjury.relapseRisk ?? 20) - 8),
          }
      : null;
    const justCleared = Boolean(prevInjury && !nextInjury);

    return {
      player: {
        ...player,
        energy: Math.min(100, player.energy + 20),
        morale: Math.min(100, player.morale + 4),
        injury: nextInjury,
        comebackPending: justCleared ? true : player.comebackPending,
        lastCompletedInjuryNameEn: justCleared ? prevInjury?.nameEn : player.lastCompletedInjuryNameEn,
        lastCompletedInjuryNameTh: justCleared ? prevInjury?.nameTh : player.lastCompletedInjuryNameTh,
        weeklyActionsRemaining: actionsLeft,
        weeklyFreeRestsUsed: nextRests,
        weeklyFreeRestUsed: nextRests >= maxFreeRests,
      },
      gainedStats: ['energy'],
      xpGainedStats: ['energy'],
    };
  }

  if (actionsLeft <= 0) {
    return { player, gainedStats: [], xpGainedStats: [], blockedReason: 'no_actions' };
  }

  if (focus === 'physio_clinic') {
    const physiosUsed =
      player.weeklyPaidPhysiosUsed ?? (player.weeklyPaidPhysioUsed ? MAX_BLOCK_PAID_PHYSIOS : 0);
    if (physiosUsed >= MAX_BLOCK_PAID_PHYSIOS) {
      return { player, gainedStats: [], xpGainedStats: [], blockedReason: 'physio_limit' };
    }
    const cost = getPhysioClinicCost(player);
    if (player.money < cost) {
      return { player, gainedStats: [], xpGainedStats: [], blockedReason: 'no_funds' };
    }
    const nextPhysios = physiosUsed + 1;
    const healBoost = player.ownedAssetIds.includes('staff_physio') ? 1 : 0;
    const prevInjury = player.injury;
    const nextInjury = prevInjury
      ? prevInjury.weeksRemaining - (2 + healBoost) <= 0
        ? null
        : {
            ...prevInjury,
            weeksRemaining: prevInjury.weeksRemaining - (2 + healBoost),
            relapseRisk: Math.max(4, (prevInjury.relapseRisk ?? 20) - 5),
          }
      : null;
    const justCleared = Boolean(prevInjury && !nextInjury);

    return {
      player: {
        ...player,
        money: Math.max(0, player.money - cost),
        energy: Math.min(100, player.energy + 10),
        morale: Math.min(100, player.morale + 3),
        injury: nextInjury,
        comebackPending: justCleared ? true : player.comebackPending,
        lastCompletedInjuryNameEn: justCleared ? prevInjury?.nameEn : player.lastCompletedInjuryNameEn,
        lastCompletedInjuryNameTh: justCleared ? prevInjury?.nameTh : player.lastCompletedInjuryNameTh,
        weeklyActionsRemaining: actionsLeft - 1,
        weeklyPaidPhysiosUsed: nextPhysios,
        weeklyPaidPhysioUsed: nextPhysios >= MAX_BLOCK_PAID_PHYSIOS,
      },
      gainedStats: ['energy'],
      xpGainedStats: ['energy'],
    };
  }

  if (player.injury) {
    return { player, gainedStats: [], xpGainedStats: [], blockedReason: 'injured' };
  }

  if (player.energy < 14) {
    return { player, gainedStats: [], xpGainedStats: [], blockedReason: 'low_energy' };
  }

  const rng = createRng(
    `TRN::${player.birth.seed}::${player.age}::${player.energy}::${actionsLeft}::${focus}`,
  );
  const focusMap: Record<Exclude<TrainingFocus, 'recovery' | 'physio_clinic'>, (keyof Attributes)[]> = {
    shooting: ['finishing', 'shotPower', 'longShots', 'composure'],
    passing: ['shortPassing', 'vision', 'crossing', 'ballControl'],
    dribbling: ['dribbling', 'ballControl', 'agility', 'acceleration'],
    defending: ['tackling', 'marking', 'heading', 'positioning'],
    physical: ['stamina', 'sprintSpeed', 'strength', 'workRate'],
    goalkeeping: ['reflexes', 'handling', 'distribution', 'positioning'],
    tactics: ['positioning', 'vision', 'composure', 'workRate'],
    video_analysis: ['vision', 'positioning', 'composure', 'shortPassing'],
  };

  const tMods = computeTalentModifiers(player.birth?.talents);

  // Overtraining injury risk when starting drill below 30% energy
  let overtrainingInjury: InjuryState | null = null;
  if (player.energy < 30) {
    const risk =
      (0.16 + (30 - player.energy) * 0.012 + player.birth.injuryProneness * 0.001) *
      tMods.injuryRiskMult;
    if (rng.chance(risk)) {
      overtrainingInjury = createStructuredInjury(
        'overtraining',
        `${player.birth.seed}::${player.age}::${player.energy}::${focus}`,
        true,
      );
    }
  }

  const pool = focusMap[focus];
  const ageFactor =
    player.age <= 21 ? 1.18 : player.age <= 28 ? 1.0 : player.age <= 31 ? 0.78 : 0.56;
  const facilityFactor = club ? 0.9 + (4 - Math.min(3, club.tier)) * 0.1 : 1.0;
  const hasGoodBoots =
    (player.bootDurability ?? 100) > 25 &&
    (player.ownedAssetIds.includes('boots_pro_carbon') ||
      player.ownedAssetIds.includes('boots_signature_deal') ||
      player.ownedAssetIds.includes('boots_market'));
  const bootFactor = hasGoodBoots ? 1.12 : 1.0;
  const effectiveCeiling = getEffectivePotentialCeiling(player);

  const staffSkillsFactor = player.ownedAssetIds.includes('staff_skills_coach') ? 1.15 : 1.0;
  const diffProfile = getDifficultyProfile(player.difficultyMode);

  const xpMap: Partial<Record<keyof Attributes, number>> = {};
  for (const stat of pool) {
    const current = player.attributes[stat];
    const baseXp = rng.int(54, 78);
    const ceilingFactor =
      current >= effectiveCeiling ? 0.18 : current >= effectiveCeiling - 3 ? 0.55 : 1.0;
    const fatigueFactor = player.energy < 30 ? 0.7 : 1.0;
    xpMap[stat] = Math.max(
      6,
      Math.round(
        baseXp *
          ageFactor *
          facilityFactor *
          bootFactor *
          ceilingFactor *
          fatigueFactor *
          staffSkillsFactor *
          tMods.trainingXpMult *
          diffProfile.trainingXpMult,
      ),
    );
  }

  const xpResult = applyAttributeXpGains(player, xpMap);
  const nextOvr = calculateOvr(xpResult.nextAttrs, player.primaryRole);
  let updated: PlayerState = {
    ...player,
    attributes: xpResult.nextAttrs,
    attributeXp: xpResult.nextXp,
    attributeWeeksNeglected: xpResult.nextNeglected,
    ovr: nextOvr,
    energy: Math.max(0, player.energy - 14),
    sharpness: overtrainingInjury
      ? Math.max(25, player.sharpness - 8)
      : Math.min(100, player.sharpness + 7),
    managerTrust: Math.min(100, player.managerTrust + 1),
    weeklyActionsRemaining: actionsLeft - 1,
    injury: overtrainingInjury ?? player.injury,
    longTermWear: overtrainingInjury ? Math.min(100, player.longTermWear + 4) : player.longTermWear,
  };

  updated = checkAndUnlockTraits(updated);

  return {
    player: updated,
    gainedStats: xpResult.leveledUp,
    xpGainedStats: xpResult.xpTrained,
    overtrainingInjury,
    unlockedSignatureMoveId: undefined,
  };
}

export function applyMatchResult(
  player: PlayerState,
  world: WorldState,
  session: MatchSession,
): {
  player: PlayerState;
  world: WorldState;
  newlyInjured: InjuryState | null;
  unlockedSignatureMoveId?: string;
} {
  const rng = createRng(`POST::${world.seed}::${session.fixture.id}`);
  const club = world.clubs[player.contract.clubId] ?? resolveFixtureClub(player.contract.clubId, world);
  const isWin = session.isHomeUser
    ? session.homeGoals > session.awayGoals
    : session.awayGoals > session.homeGoals;
  const isDraw = session.homeGoals === session.awayGoals;
  const cleanSheet = session.isHomeUser ? session.awayGoals === 0 : session.homeGoals === 0;

  const safeGoals = Number.isFinite(session.playerGoals) ? Math.max(0, Math.round(session.playerGoals)) : 0;
  const safeAssists = Number.isFinite(session.playerAssists) ? Math.max(0, Math.round(session.playerAssists)) : 0;
  const safeSaves = Number.isFinite(session.playerSaves) ? Math.max(0, Math.round(session.playerSaves)) : 0;
  const safeYellows = Number.isFinite(session.yellowCards) ? Math.max(0, Math.round(session.yellowCards)) : 0;
  const safeRating = Number.isFinite(session.playerRating)
    ? Math.min(10, Math.max(4.5, Number(session.playerRating.toFixed(1))))
    : 6.4;
  const safeStamina = Number.isFinite(session.playerStamina)
    ? Math.min(100, Math.max(15, Math.round(session.playerStamina)))
    : 55;

  const tMods = computeTalentModifiers(player.birth?.talents);
  const bonusPay = Math.round(
    (player.contract.appearanceBonus + safeGoals * player.contract.goalBonus) * tMods.wageBonusMult,
  );
  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const netBonus = Math.round(bonusPay * (1 - agent.commissionPct / 100));

  // Injury roll based on stamina, proneness, long-term wear, and rushed-return relapse risk
  let newlyInjured: InjuryState | null = null;
  const rushedRiskBonus =
    typeof player.storyFlags?.rushed_rehab_risk === 'number'
      ? (player.storyFlags.rushed_rehab_risk as number) * 0.0025
      : 0;
  const injuryProb =
    ((safeStamina < 30 ? 0.14 : 0.025) +
      player.birth.injuryProneness * 0.0005 +
      player.longTermWear * 0.0007 +
      rushedRiskBonus) *
    tMods.injuryRiskMult;

  if (rng.chance(injuryProb)) {
    newlyInjured = createStructuredInjury(
      rushedRiskBonus > 0 ? 'painkiller_relapse' : 'fatigue_match',
      `${world.seed}::${session.fixture.id}::${safeStamina}`,
    );
  }

  // Update fixtures & league standings
  const nextFixtures = world.fixtures.map((f) => {
    if (f.id === session.fixture.id) {
      return {
        ...f,
        played: true,
        homeGoals: Number.isFinite(session.homeGoals) ? Math.max(0, Math.round(session.homeGoals)) : 0,
        awayGoals: Number.isFinite(session.awayGoals) ? Math.max(0, Math.round(session.awayGoals)) : 0,
      };
    }
    if (f.week === session.fixture.week && !f.played) {
      const h = world.clubs[f.homeClubId] ?? resolveFixtureClub(f.homeClubId, world);
      const a = world.clubs[f.awayClubId] ?? resolveFixtureClub(f.awayClubId, world);
      const hStr = (h.attackRating + h.midfieldRating + h.defenseRating) / 3;
      const aStr = (a.attackRating + a.midfieldRating + a.defenseRating) / 3;
      const diff = (hStr - aStr) * 0.04;
      const hg = Math.max(0, Math.min(5, Math.round(rng.float(0.2, 2.3) + Math.max(0, diff))));
      const ag = Math.max(0, Math.min(5, Math.round(rng.float(0.1, 2.1) + Math.max(0, -diff))));
      return { ...f, played: true, homeGoals: hg, awayGoals: ag };
    }
    return f;
  });

  const userLeagueUpdated = world.leagues.map((lg) => {
    const weekLeagueFixtures = nextFixtures.filter(
      (f) =>
        f.week === session.fixture.week &&
        (f.competitionType === 'league' || f.competitionType === 'grassroots') &&
        lg.clubIds.includes(f.homeClubId),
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
    return { ...lg, standings: sortLeagueStandings(rows) };
  });

  const nextLeagues = simulateGlobalStandingsToWeek(
    userLeagueUpdated,
    world.clubs,
    session.fixture.week,
    world.seed,
    world.season,
    new Set([club.leagueId]),
  );

  const isMotm = session.motmName === player.name;
  const diffProfile = getDifficultyProfile(player.difficultyMode);
  const trustDelta =
    safeRating >= 7.5
      ? 5
      : safeRating >= 6.5
        ? 2
        : -diffProfile.managerTrustDecayPerPoorMatch;
  const baseFameDelta =
    safeGoals * 2 +
    (isMotm ? 3 : 0) +
    (club.tier === 1 ? 1 : 0) +
    (session.fixture.isDerby ? 1 : 0) +
    (session.fixture.isNationalTeam ? 2 : 0);
  const fameDelta = Math.round(baseFameDelta * tMods.fameMult);

  // Match XP contribution & boot durability wear
  const ratingMult =
    (safeRating >= 8.0 ? 1.4 : safeRating >= 7.0 ? 1.1 : 0.75) * diffProfile.matchXpMult;
  const matchXpMap: Partial<Record<keyof Attributes, number>> = {
    stamina: Math.round(16 * ratingMult),
    positioning: Math.round(18 * ratingMult),
    composure: Math.round(14 * ratingMult),
  };
  if (player.primaryRole === 'GK') {
    matchXpMap.reflexes = Math.round((20 + safeSaves * 8) * ratingMult);
    matchXpMap.handling = Math.round((16 + (cleanSheet ? 14 : 0)) * ratingMult);
    matchXpMap.distribution = Math.round(14 * ratingMult);
  } else {
    matchXpMap.shortPassing = Math.round((16 + safeAssists * 16) * ratingMult);
    matchXpMap.vision = Math.round((12 + safeAssists * 18) * ratingMult);
    if (safeGoals > 0 || player.primaryRole === 'ST' || player.primaryRole === 'LW' || player.primaryRole === 'RW') {
      matchXpMap.finishing = Math.round((16 + safeGoals * 22) * ratingMult);
      matchXpMap.ballControl = Math.round(14 * ratingMult);
    }
    if (player.primaryRole === 'CB' || player.primaryRole === 'LB' || player.primaryRole === 'RB' || player.primaryRole === 'CDM') {
      matchXpMap.tackling = Math.round((18 + (cleanSheet ? 12 : 0)) * ratingMult);
      matchXpMap.marking = Math.round(16 * ratingMult);
    }
  }
  for (const k of Object.keys(matchXpMap) as (keyof Attributes)[]) {
    matchXpMap[k] = Math.round((matchXpMap[k] ?? 0) * tMods.matchXpMult);
  }
  const matchXpRes = applyAttributeXpGains(player, matchXpMap);
  const bootWear = rng.int(3, 5);
  const nextBootDurability = Math.max(0, (player.bootDurability ?? 100) - bootWear);

  // Squad Hierarchy earned promotion evaluation
  const clubMid =
    ((club.attackRating + club.midfieldRating + club.defenseRating) / 3) *
    diffProfile.managerTargetStrictness;
  const nextAppsSeason = player.seasonAppearances + 1;
  const nextTrust = Math.min(100, Math.max(5, player.managerTrust + trustDelta));
  const nextOvrAfterMatch = calculateOvr(matchXpRes.nextAttrs, player.primaryRole);
  let nextSquadRole: SquadRole = player.contract.squadRole;
  let promotedRoleNews: WorldState['newsFeed'][number] | null = null;

  if (nextSquadRole === 'prospect' && nextTrust >= 64 && nextAppsSeason >= 3) {
    nextSquadRole = 'rotation';
  } else if (nextSquadRole === 'rotation' && nextTrust >= 74 && nextOvrAfterMatch >= clubMid - 6 && nextAppsSeason >= 6) {
    nextSquadRole = 'starter';
  } else if (nextSquadRole === 'starter' && nextTrust >= 84 && nextOvrAfterMatch >= clubMid && nextAppsSeason >= 10) {
    nextSquadRole = 'key_star';
  } else if (
    nextSquadRole === 'key_star' &&
    nextTrust >= 92 &&
    player.contract.loyaltySeasons >= 2 &&
    player.integrity >= 75
  ) {
    nextSquadRole = 'captain';
  }

  if (nextSquadRole !== player.contract.squadRole) {
    const roleEnMap: Record<SquadRole, string> = {
      prospect: 'Prospect',
      rotation: 'Rotation Option',
      starter: 'First-Team Starter',
      key_star: 'Key Star',
      captain: 'Club Captain',
    };
    const roleThMap: Record<SquadRole, string> = {
      prospect: 'ดาวรุ่งฝึกหัด',
      rotation: 'ตัวหมุนเวียน',
      starter: 'ตัวจริงสโมสร',
      key_star: 'ซูเปอร์สตาร์หลัก',
      captain: 'กัปตันทีม',
    };
    promotedRoleNews = {
      id: `news_role_${world.season}_${world.week}`,
      week: world.week,
      season: world.season,
      textEn: `${player.name} earned promotion to ${roleEnMap[nextSquadRole]} at ${club.name}!`,
      textTh: enforceThaiBilateralSpacing(
        `${player.name} พิสูจน์ผลงานจนได้เลื่อนสถานะเป็น ${roleThMap[nextSquadRole]} ของ ${getClubDisplayName(club, 'th')}`,
      ),
    };
  }

  const matchPsychMorale = session.matchMoraleShift ?? 0;
  const clearedComeback = Boolean(player.comebackPending && !newlyInjured);
  const nextStoryFlags = { ...(player.storyFlags ?? {}) };
  if (clearedComeback || newlyInjured) {
    delete nextStoryFlags.rushed_rehab_risk;
  }

  const nextSeasonGoals = player.seasonGoals + safeGoals;
  const nextStreak = safeGoals > 0 ? (player.currentScoringStreak ?? 0) + 1 : 0;
  const nextBestStreak = Math.max(player.bestScoringStreak ?? 0, nextStreak);
  const nextBestSeasonGoals = Math.max(player.bestSeasonGoals ?? 0, nextSeasonGoals);

  const matchPeriodKey = `MATCH_S${world.season}_W${session.fixture.week}_${session.fixture.id}`;
  const matchAlreadyBilled = (player.processedPeriodKeys ?? []).includes(matchPeriodKey);
  const effectiveNetBonus = matchAlreadyBilled ? 0 : netBonus;
  const effectiveBonusPay = matchAlreadyBilled ? 0 : bonusPay;
  const effectiveBonusAgentFee = matchAlreadyBilled ? 0 : Math.max(0, bonusPay - netBonus);
  const nextMoneyAfterMatch = Math.max(0, player.money + effectiveNetBonus);
  const matchLedger: FinancialPeriodBreakdown | null =
    effectiveBonusPay > 0
      ? {
          periodKey: matchPeriodKey,
          season: world.season,
          startWeek: session.fixture.week,
          endWeek: session.fixture.week,
          weeksElapsed: 0,
          openingBalance: player.money,
          wageIncome: 0,
          bonusIncome: effectiveBonusPay,
          sponsorIncome: 0,
          businessIncome: 0,
          rentalIncome: 0,
          totalIncome: effectiveBonusPay,
          livingExpenses: 0,
          staffExpenses: 0,
          petAndUpkeepExpenses: 0,
          taxPaid: 0,
          agentCommissionPaid: effectiveBonusAgentFee,
          totalExpenses: effectiveBonusAgentFee,
          netCashFlow: nextMoneyAfterMatch - player.money,
          closingBalance: nextMoneyAfterMatch,
        }
      : null;

  let nextPlayer: PlayerState = {
    ...player,
    attributes: matchXpRes.nextAttrs,
    attributeXp: matchXpRes.nextXp,
    attributeWeeksNeglected: matchXpRes.nextNeglected,
    ovr: nextOvrAfterMatch,
    bootDurability: nextBootDurability,
    contract: {
      ...player.contract,
      squadRole: nextSquadRole,
    },
    energy: safeStamina,
    morale: Math.min(
      100,
      Math.max(
        10,
        player.morale +
          (isWin ? 6 : isDraw ? 1 : -5) +
          matchPsychMorale +
          (clearedComeback ? 6 : 0),
      ),
    ),
    sharpness: Math.min(100, player.sharpness + 5),
    fame: Math.min(100, player.fame + fameDelta),
    fanApproval: Math.min(
      100,
      Math.max(
        5,
        player.fanApproval +
          (safeGoals > 0 ? 4 : isWin ? 2 : -2) +
          (session.fixture.isDerby && isWin ? 3 : 0) +
          (clearedComeback ? 4 : 0),
      ),
    ),
    managerTrust: nextTrust,
    money: nextMoneyAfterMatch,
    careerEarnings: Math.max(0, player.careerEarnings + Math.max(0, effectiveNetBonus)),
    pendingPeriodBonus: 0,
    processedPeriodKeys: matchAlreadyBilled
      ? player.processedPeriodKeys
      : [...(player.processedPeriodKeys ?? []), matchPeriodKey].slice(-80),
    lastFinancialStatement: matchLedger ?? player.lastFinancialStatement ?? null,
    financialHistory: matchLedger
      ? [matchLedger, ...(player.financialHistory ?? [])].slice(0, 20)
      : player.financialHistory,
    injury: newlyInjured ?? player.injury,
    comebackPending: newlyInjured ? false : clearedComeback ? false : player.comebackPending,
    storyFlags: nextStoryFlags,
    longTermWear: Math.min(100, player.longTermWear + (newlyInjured?.severity === 'severe' ? 14 : newlyInjured ? 4 : 0)),
    careerAppearances: player.careerAppearances + 1,
    careerGoals: player.careerGoals + safeGoals,
    careerAssists: player.careerAssists + safeAssists,
    careerCleanSheets: player.careerCleanSheets + (cleanSheet ? 1 : 0),
    careerSaves: player.careerSaves + safeSaves,
    careerMotm: player.careerMotm + (isMotm ? 1 : 0),
    careerYellows: player.careerYellows + safeYellows,
    careerReds: player.careerReds + (session.redCarded ? 1 : 0),
    seasonAppearances: nextAppsSeason,
    seasonGoals: nextSeasonGoals,
    seasonAssists: player.seasonAssists + safeAssists,
    seasonCleanSheets: player.seasonCleanSheets + (cleanSheet ? 1 : 0),
    seasonSaves: player.seasonSaves + safeSaves,
    seasonRatingSum: Number((player.seasonRatingSum + safeRating).toFixed(2)),
    seasonMotm: player.seasonMotm + (isMotm ? 1 : 0),
    currentScoringStreak: nextStreak,
    bestScoringStreak: nextBestStreak,
    bestSeasonGoals: nextBestSeasonGoals,
    recentMatchRatings: [...(player.recentMatchRatings ?? []), safeRating].slice(-5),
  };
  nextPlayer = checkAndUnlockTraits(nextPlayer);
  nextPlayer = {
    ...nextPlayer,
    squadRivalry: syncSquadRivalry(
      nextPlayer,
      world.teammates,
      club,
      `${world.seed}_riv_${world.season}_${world.week}`,
    ),
  };

  // National team call-up & playable cap updates
  const homeNation = world.nations.find((n) => n.id === player.birth.nationId) ?? NATIONS[0]!;
  const callupThreshold = homeNation.regionTier === 1 ? 76 : homeNation.regionTier === 2 ? 70 : homeNation.regionTier === 3 ? 64 : 55;
  if (session.fixture.isNationalTeam) {
    nextPlayer.nationalTeamCapped = true;
    nextPlayer.nationalCaps += 1;
    nextPlayer.nationalGoals += session.playerGoals;
    if (!nextPlayer.nationalCaptain && nextPlayer.nationalCaps >= 20 && nextPlayer.ovr >= 78) {
      nextPlayer.nationalCaptain = true;
    }
  } else if (!nextPlayer.nationalTeamCapped && nextPlayer.ovr >= callupThreshold) {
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

  // Cup & Tournament Trophy Check on Final Weeks & Season-Opening Super Cup
  const isCupFinalFixture =
    session.fixture.competitionType === 'super_cup' ||
    (session.fixture.competitionType === 'domestic_cup' && session.fixture.week >= 24) ||
    (session.fixture.competitionType === 'league_cup' && session.fixture.week >= 28) ||
    (session.fixture.competitionType === 'continental_cup' && session.fixture.week >= 36) ||
    (session.fixture.competitionType === 'global_club_cup' && session.fixture.week >= 36) ||
    (session.fixture.competitionType === 'continental_nations_cup' && session.fixture.week >= 38) ||
    (session.fixture.competitionType === 'world_cup' && session.fixture.week >= 38);
  const isCupFinalWin = isWin && isCupFinalFixture;
  const isCupFinalLoss = !isWin && !isDraw && isCupFinalFixture;

  if (isCupFinalWin) {
    const compNationId = session.fixture.isNationalTeam ? player.birth.nationId : club.nationId;
    const resolvedTrophyId =
      session.fixture.trophyId ??
      resolveCompetitionTrophyId({
        competitionType: session.fixture.competitionType,
        nationId: compNationId,
        continent: club.continent ?? homeNation.continent ?? 'europe',
        leagueId: club.leagueId,
      });
    nextPlayer.trophiesWon = [
      ...nextPlayer.trophiesWon,
      {
        season: world.season,
        nameEn: session.fixture.competitionNameEn,
        nameTh: session.fixture.competitionNameTh,
        type: session.fixture.competitionType,
        trophyId: resolvedTrophyId,
      },
    ];
  }

  // Track streaks & drought counters for Part 1 Living Locker Room & Personal Stories
  const isDebutMatch = player.careerAppearances === 0;
  const oppClub = session.isHomeUser ? session.awayClub : session.homeClub;
  const scoreLabel = `${session.homeClub.shortCode} ${session.homeGoals}-${session.awayGoals} ${session.awayClub.shortCode}`;
  const bestAlly =
    world.teammates.find((t) => t.roleTag === 'best_friend') ??
    world.teammates.find((t) => !t.isRival) ??
    world.teammates[0];

  nextPlayer.matchesWithoutGoalOrAssist =
    safeGoals + safeAssists > 0 ? 0 : (player.matchesWithoutGoalOrAssist ?? 0) + 1;
  nextPlayer.losingStreak = isWin || isDraw ? 0 : (player.losingStreak ?? 0) + 1;
  nextPlayer.unbeatenStreak = isWin || isDraw ? (player.unbeatenStreak ?? 0) + 1 : 0;

  if (isCupFinalLoss) {
    nextPlayer.lostCupFinals = [
      ...(player.lostCupFinals ?? []),
      {
        season: world.season,
        competitionType: session.fixture.competitionType,
        competitionNameEn: session.fixture.competitionNameEn,
        competitionNameTh: session.fixture.competitionNameTh,
        opponentClubId: oppClub.id,
        opponentName: oppClub.name,
        opponentNameTh: getClubDisplayName(oppClub, 'th'),
        scoreLabel,
      },
    ];
  }

  const homeNameTh = getClubDisplayName(session.homeClub, 'th');
  const awayNameTh = getClubDisplayName(session.awayClub, 'th');
  const newsEntries = [
    ...(promotedRoleNews ? [promotedRoleNews] : []),
    {
      id: `news_m_${world.season}_${world.week}`,
      week: world.week,
      season: world.season,
      textEn: `${nextPlayer.name} rated ${session.playerRating.toFixed(1)} in ${session.homeClub.name} ${session.homeGoals}-${session.awayGoals} ${session.awayClub.name}.`,
      textTh: enforceThaiBilateralSpacing(
        `${nextPlayer.name} ได้เรตติ้ง ${session.playerRating.toFixed(1)} ในเกม ${homeNameTh} ${session.homeGoals}-${session.awayGoals} ${awayNameTh}`,
      ),
    },
  ];
  const nextNews = [...newsEntries, ...world.newsFeed].slice(0, 20);

  let nextWorld: WorldState = {
    ...world,
    fixtures: nextFixtures,
    leagues: nextLeagues,
    records,
    newsFeed: nextNews,
  };

  const poach = evaluateProactivePoachingBids(
    nextPlayer,
    nextWorld,
    'hot_streak',
    `${world.seed}_poach_${world.season}_${world.week}`,
  );
  if (poach.newOffers.length > 0 || poach.newsItems.length > 0 || poach.loyaltyCounterOffer) {
    const existingOfferClubIds = new Set(nextWorld.transferOffers.map((o) => o.clubId));
    const mergedOffers = [
      ...nextWorld.transferOffers,
      ...poach.newOffers.filter((o) => !existingOfferClubIds.has(o.clubId)),
    ].slice(0, 5);
    nextWorld = {
      ...nextWorld,
      transferOffers: mergedOffers,
      scoutWatchlist: poach.watchlist,
      loyaltyCounterOffer: poach.loyaltyCounterOffer ?? nextWorld.loyaltyCounterOffer ?? null,
      newsFeed: [...poach.newsItems, ...nextWorld.newsFeed].slice(0, 20),
    };
  } else {
    nextWorld = {
      ...nextWorld,
      scoutWatchlist: poach.watchlist,
    };
  }

  nextWorld.allTimeLeaderboards = buildAllTimeLeaderboards(nextPlayer, nextWorld);
  nextWorld.internationalCycle = buildInternationalCycleState(
    nextWorld.season,
    nextWorld,
    nextPlayer,
    nextWorld.internationalCycle?.worldCupWinnersHistory,
  );

  // Record CareerMemory entries
  if (isDebutMatch && (safeGoals > 0 || safeAssists > 0)) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'debut_goal_assist',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      npcId: bestAlly?.id,
      npcName: bestAlly?.name,
      summaryEn: `Unforgettable debut for ${club.name} vs ${oppClub.name} (${safeGoals}G/${safeAssists}A)!`,
      summaryTh: `ประเดิมสนามให้ ${getClubDisplayName(club, 'th')} พบ ${getClubDisplayName(oppClub, 'th')} พร้อมผลงาน ${safeGoals} ประตู ${safeAssists} แอสซิสต์`,
      tone: 'triumph',
      importance: 9,
    });
  } else if (isDebutMatch) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'debut',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Made professional debut for ${club.name} against ${oppClub.name}.`,
      summaryTh: `ประเดิมสนามนัดแรกให้ ${getClubDisplayName(club, 'th')} พบ ${getClubDisplayName(oppClub, 'th')}`,
      tone: 'bond',
      importance: 8,
    });
  }
  if (session.missedPenalty) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'penalty_miss',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Missed a high-pressure penalty against ${oppClub.name}.`,
      summaryTh: `ยิงจุดโทษพลาดในเกมกดดันพบ ${getClubDisplayName(oppClub, 'th')}`,
      tone: 'heartbreak',
      importance: 8,
    });
  }
  if (session.redCarded) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'red_card',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Sent off with a red card in a heated battle against ${oppClub.name}.`,
      summaryTh: `โดนใบแดงไล่ออกจากสนามในเกมเดือดพบ ${getClubDisplayName(oppClub, 'th')}`,
      tone: 'drama',
      importance: 8,
    });
  }
  if (session.comebackWin) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'comeback_win',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      npcId: bestAlly?.id,
      npcName: bestAlly?.name,
      summaryEn: `Rallied from behind to conquer ${oppClub.name} (${scoreLabel})!`,
      summaryTh: `คัมแบ็กพลิกแซงเอาชนะ ${getClubDisplayName(oppClub, 'th')} สุดมัน (${scoreLabel})`,
      tone: 'triumph',
      importance: 9,
    });
  }
  if (safeGoals >= 3) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'hat_trick',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Smashed a sensational hat-trick past ${oppClub.name}!`,
      summaryTh: `ซัดแฮตทริกสุดโหดถล่มตาข่าย ${getClubDisplayName(oppClub, 'th')}`,
      tone: 'triumph',
      importance: 9,
    });
  }
  if (player.primaryRole === 'GK' && cleanSheet && (safeRating >= 7.6 || safeSaves >= 4)) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'clean_sheet_hero',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Brick-wall clean sheet display vs ${oppClub.name} (${safeSaves} saves)!`,
      summaryTh: `โชว์ฟอร์มเหนียวหนึบเก็บคลีนชีตพบ ${getClubDisplayName(oppClub, 'th')} (${safeSaves} เซฟ)`,
      tone: 'triumph',
      importance: 8,
    });
  }
  if (isCupFinalWin) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'trophy_lift',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Lifted the ${session.fixture.competitionNameEn} trophy with ${club.name}!`,
      summaryTh: `ชูถ้วยแชมป์ ${session.fixture.competitionNameTh} ร่วมกับ ${getClubDisplayName(club, 'th')}`,
      tone: 'triumph',
      importance: 10,
    });
  }
  if (isCupFinalLoss) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'cup_final_loss',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Heartbreaking final defeat to ${oppClub.name} (${scoreLabel}).`,
      summaryTh: `อกหักแพ้ในนัดชิงต่อ ${getClubDisplayName(oppClub, 'th')} (${scoreLabel})`,
      tone: 'heartbreak',
      importance: 9,
    });
  }
  if (clearedComeback) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'injury_comeback',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      opponentClubId: oppClub.id,
      opponentName: oppClub.name,
      scoreLabel,
      summaryEn: `Returned from injury layoff to battle ${oppClub.name}!`,
      summaryTh: `คัมแบ็กกลับลงสนามหลังหายเจ็บในเกมพบ ${getClubDisplayName(oppClub, 'th')}`,
      tone: 'triumph',
      importance: 8,
    });
  }
  if (newlyInjured) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'injury_setback',
      season: world.season,
      week: world.week,
      clubId: club.id,
      clubName: club.name,
      summaryEn: `Suffered ${newlyInjured.nameEn} on matchday.`,
      summaryTh: `โชคร้ายได้รับบาดเจ็บ ${newlyInjured.nameTh} จากเกมการแข่งขัน`,
      tone: 'heartbreak',
      importance: 7,
    });
  }

  // Auto-Capture 16-bit Polaroid Scrapbook Milestones
  if (isDebutMatch) {
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'pro_debut',
      milestoneKey: 'pro_debut',
      club,
      opponentClub: oppClub,
      matchScore: scoreLabel,
      featuredTeammateName: bestAlly?.name,
      captionEn: `Day 1 on the big pitch! Stepped out for ${club.name} vs ${oppClub.name} beside ${bestAlly?.name ?? 'the squad'}.`,
      captionTh: `ก้าวแรกในฐานะนักเตะอาชีพ! ลงสนามนัดแรกให้ ${getClubDisplayName(club, 'th')} พบ ${getClubDisplayName(oppClub, 'th')} เคียงข้าง ${bestAlly?.name ?? 'เพื่อนร่วมทีม'}`,
    });
  }
  const achievedFirstBreakthrough =
    player.primaryRole === 'GK'
      ? cleanSheet && player.careerCleanSheets === 0
      : safeGoals > 0 && player.careerGoals === 0;
  if (achievedFirstBreakthrough) {
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'first_goal_or_clean_sheet',
      milestoneKey: 'first_goal_or_clean_sheet',
      club,
      opponentClub: oppClub,
      matchScore: scoreLabel,
      featuredTeammateName: bestAlly?.name,
      captionEn:
        player.primaryRole === 'GK'
          ? `Unbreakable gloves! Recorded your very first clean sheet for ${club.name}!`
          : `First pro goal hits the net! Celebrated with ${bestAlly?.name ?? 'teammates'} against ${oppClub.name}.`,
      captionTh:
        player.primaryRole === 'GK'
          ? `กำแพงเหล็ก! เก็บคลีนชีตแรกในชีวิตค้าแข้งให้ ${getClubDisplayName(club, 'th')} ได้สำเร็จ`
          : `ประตูแรกในชีวิตค้าแข้ง! วิ่งฉลองกับ ${bestAlly?.name ?? 'เพื่อนร่วมทีม'} ในเกมพบ ${getClubDisplayName(oppClub, 'th')}`,
    });
  }
  if (isCupFinalWin) {
    const firstTrophyObj = nextPlayer.trophiesWon[nextPlayer.trophiesWon.length - 1];
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'first_major_trophy',
      milestoneKey: 'first_major_trophy',
      club,
      opponentClub: oppClub,
      matchScore: scoreLabel,
      featuredTeammateName: bestAlly?.name,
      trophyId: firstTrophyObj?.trophyId,
      captionEn: `Gold confetti everywhere! Lifted ${session.fixture.competitionNameEn} with ${club.name}.`,
      captionTh: `กระดาษสีทองโปรยปราย! ชูถ้วย ${session.fixture.competitionNameTh} ร่วมกับ ${getClubDisplayName(club, 'th')}`,
    });
  }
  if (clearedComeback) {
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'injury_comeback',
      milestoneKey: 'injury_comeback',
      club,
      opponentClub: oppClub,
      matchScore: scoreLabel,
      featuredTeammateName: bestAlly?.name,
      captionEn: `Back from rehab stronger than ever! Returned to action against ${oppClub.name}.`,
      captionTh: `คัมแบ็กแกร่งกว่าเดิมหลังหายเจ็บ! กลับมาลงสนามพบ ${getClubDisplayName(oppClub, 'th')} ท่ามกลางเสียงเชียร์`,
    });
  }
  if (isWin && (session.fixture.isDerby || session.comebackWin || safeGoals >= 2 || safeAssists >= 2)) {
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'squad_celebration',
      milestoneKey: 'squad_celebration',
      club,
      opponentClub: oppClub,
      matchScore: scoreLabel,
      featuredTeammateName: bestAlly?.name,
      captionEn: `Pure dressing-room euphoria after beating ${oppClub.name} with ${bestAlly?.name ?? 'the boys'}!`,
      captionTh: `ฉลองสุดเหวี่ยงหลังเกมชนะ ${getClubDisplayName(oppClub, 'th')} ร่วมกับ ${bestAlly?.name ?? 'เพื่อนร่วมทีม'}`,
    });
  }

  // Generate post-match Locker-Room thread if not already generated in fulltime view
  nextPlayer = generateLockerRoomThread({
    player: nextPlayer,
    world: nextWorld,
    context: 'post_match',
    session,
  });

  nextPlayer = checkAndUnlockAchievements(nextPlayer, nextWorld, session);

  const bktRes = evaluateLegacyBucketList(nextPlayer, nextWorld);
  nextPlayer = {
    ...bktRes.player,
    legendBadges: evaluateLegendBadges(bktRes.player),
  };
  return { player: nextPlayer, world: nextWorld, newlyInjured, unlockedSignatureMoveId: undefined };
}

export function generateTransferOffers(player: PlayerState, world: WorldState): TransferOffer[] {
  const rng = createRng(`XFER::${world.seed}::${world.season}::${world.week}::${player.ovr}`);
  const enrichedRng = seededRandom(`XFER_E::${world.seed}::${world.season}::${world.week}::${player.ovr}`);
  const currentClub = world.clubs[player.contract.clubId] ?? resolveFixtureClub(player.contract.clubId, world);
  const allClubs = Object.values(world.clubs).filter((c) => c.id !== currentClub.id);

  // Scout across local pyramid, neighboring/foreign clubs, rivals, and elite sides matching player OVR
  const domesticStepUp = allClubs.filter((c) => {
    const avg = (c.attackRating + c.midfieldRating + c.defenseRating) / 3;
    return c.nationId === currentClub.nationId && player.ovr >= avg - 11 && c.tier <= Math.max(1, currentClub.tier);
  });
  const globalStepUp = allClubs.filter((c) => {
    const avg = (c.attackRating + c.midfieldRating + c.defenseRating) / 3;
    return c.nationId !== currentClub.nationId && player.ovr >= avg - 9 && player.ovr <= avg + 18;
  });

  const combinedPool = [...domesticStepUp.slice(0, 6), ...rng.shuffle(globalStepUp).slice(0, 10)];
  const pool = combinedPool.length >= 2 ? combinedPool : allClubs.slice(0, 12);
  const picked = rng.shuffle(pool).slice(0, rng.int(3, 5));

  return picked.map((club, idx) => {
    const offer = buildEnrichedTransferOffer(player, club, world, 'window', enrichedRng);
    return {
      ...offer,
      id: `offer_${world.season}_${world.week}_${idx}`,
      expiresWeek: Math.min(40, world.week + 4),
    };
  });
}

export function acceptTransferOffer(
  player: PlayerState,
  world: WorldState,
  offer: TransferOffer,
): { player: PlayerState; world: WorldState } {
  const newClub = world.clubs[offer.clubId] ?? resolveFixtureClub(offer.clubId, world);
  const newLeague =
    world.leagues.find((l) => l.clubIds.includes(newClub.id)) ??
    world.leagues.find((l) => l.id === newClub.leagueId) ??
    world.leagues[0];
  const homeNation = world.nations.find((n) => n.id === player.birth.nationId) ?? NATIONS[0]!;
  const newFixtures = newLeague
    ? generateSeasonFixturesForLeague(newLeague, world.clubs, world.season, homeNation, newClub.id)
    : world.fixtures;
  const newTeammates = generateTeammatesForClub(
    newClub,
    player.gender,
    `TEAM::${world.seed}::${newClub.id}::${world.season}`,
  );

  const fanHit = offer.isRivalClub ? -25 : 0;
  const startingRoleAtNewClub: SquadRole =
    offer.negotiationStatus === 'accepted' || offer.negotiationStatus === 'countered'
      ? offer.squadRole
      : player.ovr >= newClub.midfieldRating + 5
        ? 'rotation'
        : 'prospect';
  const signingBonus = Math.max(0, offer.signingBonus ?? 0);

  let nextPlayer: PlayerState = {
    ...player,
    money: Math.max(0, player.money + signingBonus),
    careerEarnings: Math.max(0, player.careerEarnings + signingBonus),
    fanApproval: Math.max(5, player.fanApproval + fanHit),
    managerTrust: 58,
    clubsPlayedCount: player.clubsPlayedCount + 1,
    clubCountriesPlayed: Array.from(
      new Set([...(player.clubCountriesPlayed ?? []), newClub.nationId]),
    ),
    oneClubSeasons: 1,
    contract: {
      clubId: newClub.id,
      weeklyWage: offer.weeklyWage,
      yearsRemaining: offer.years,
      appearanceBonus: offer.appearanceBonus,
      goalBonus: offer.goalBonus,
      releaseClause: offer.releaseClause,
      squadRole: startingRoleAtNewClub,
      signedSeason: world.season,
      loyaltySeasons: 1,
    },
  };

  const currentClub = world.clubs[player.contract.clubId];
  const departingClubName = currentClub?.name ?? player.contract.clubId;
  const departingClubNameTh = currentClub ? getClubDisplayName(currentClub, 'th') : departingClubName;
  const prevFormerClubs = player.formerClubs ?? [];
  const exitTone = offer.isRivalClub
    ? 'rivalry'
    : player.contract.loyaltySeasons >= 3 ||
        player.trophiesWon.length >= 1
      ? 'legend'
      : 'amicable';
  if (currentClub && currentClub.id !== newClub.id) {
    nextPlayer.formerClubs = [
      ...prevFormerClubs,
      {
        clubId: currentClub.id,
        clubName: currentClub.name,
        clubNameTh: departingClubNameTh,
        nationId: currentClub.nationId,
        joinedSeason: player.contract.signedSeason,
        leftSeason: world.season,
        appearances: player.careerAppearances,
        goals: player.careerGoals,
        trophies: player.trophiesWon.length,
        isFirstClub: prevFormerClubs.length === 0,
        firstCoachName: currentClub.managerName || 'Coach',
        exitTone,
      },
    ];
  }

  const isFirstPro = (currentClub?.tier ?? 0) === 0 && newClub.tier >= 1;
  const newClubNameTh = getClubDisplayName(newClub, 'th');
  let nextWorld: WorldState = {
    ...world,
    teammates: newTeammates,
    fixtures: newFixtures,
    transferOffers: [],
    loyaltyCounterOffer: null,
    newsFeed: [
      {
        id: `news_xfer_${world.season}_${world.week}`,
        week: world.week,
        season: world.season,
        textEn: offer.isRivalClub
          ? `SHOCK BETRAYAL! ${player.name} signs for bitter rivals ${newClub.name} at age ${player.age}!`
          : isFirstPro
            ? `PRO CONTRACT! ${player.name} signs for ${newClub.name} at age ${player.age} (${offer.weeklyWage.toLocaleString()}/wk).`
            : `OFFICIAL: ${player.name} joins ${newClub.name} at age ${player.age} on ${offer.weeklyWage.toLocaleString()}/wk.`,
        textTh: enforceThaiBilateralSpacing(
          offer.isRivalClub
            ? `ช็อกวงการ! ${player.name} ย้ายข้ามฟากซบทีมคู่อริตลอดกาลอย่าง ${newClubNameTh} ด้วยวัย ${player.age} ปี`
            : isFirstPro
              ? `สัญญาอาชีพ! ${player.name} เซ็นสัญญาร่วมทัพ ${newClubNameTh} ด้วยวัย ${player.age} ปี รับค่าเหนื่อย ${offer.weeklyWage.toLocaleString()} ต่อสัปดาห์`
              : `ทางการ: ${player.name} เซ็นสัญญาร่วมทัพ ${newClubNameTh} ด้วยวัย ${player.age} ปี รับค่าเหนื่อย ${offer.weeklyWage.toLocaleString()} ต่อสัปดาห์`,
        ),
      },
      ...world.newsFeed,
    ].slice(0, 20),
  };

  nextWorld.scoutWatchlist = computeScoutWatchlist(nextPlayer, nextWorld);
  nextPlayer = {
    ...nextPlayer,
    squadRivalry: syncSquadRivalry(
      nextPlayer,
      newTeammates,
      newClub,
      `${world.seed}_riv_xfer_${world.season}_${world.week}`,
    ),
  };
  nextPlayer = recordCareerMemory(nextPlayer, {
    kind: 'club_transfer',
    season: world.season,
    week: world.week,
    clubId: newClub.id,
    clubName: newClub.name,
    summaryEn: offer.isRivalClub
      ? `Crossed enemy lines from ${departingClubName} to rival ${newClub.name}.`
      : `Transferred from ${departingClubName} to begin a new chapter at ${newClub.name}.`,
    summaryTh: offer.isRivalClub
      ? `ย้ายข้ามฟากจาก ${departingClubNameTh} สู่คู่ปรับตลอดกาลอย่าง ${newClubNameTh}`
      : `ย้ายจาก ${departingClubNameTh} มาเริ่มต้นบทใหม่กับ ${newClubNameTh}`,
    tone: offer.isRivalClub ? 'rivalry' : 'drama',
    importance: 8,
  });
  nextPlayer = {
    ...nextPlayer,
    lockerRoom: syncLockerRoomContacts(nextPlayer, nextWorld),
  };
  nextPlayer = generateLockerRoomThread({
    player: nextPlayer,
    world: nextWorld,
    context: 'hub',
    forceRefresh: true,
    seed: `LOCKER_XFER::${world.seed}::${newClub.id}::${world.season}_${world.week}`,
  });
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
  periodBreakdown?: FinancialPeriodBreakdown;
} {
  const rng = createRng(`WK::${world.seed}::${world.season}::${world.week}`);
  const diffProfile = getDifficultyProfile(player.difficultyMode);
  const periodKey = `S${world.season}_W${world.week}`;
  const alreadyProcessed = (player.processedPeriodKeys ?? []).includes(periodKey);

  let staffExpenses = 0;
  let petAndUpkeepExpenses = 0;
  let baseBusinessIncome = 0;
  let rentalIncome = 0;
  let assetRecovery = 0;

  for (const id of player.ownedAssetIds) {
    const a = LIFESTYLE_ASSETS.find((x) => x.id === id);
    if (!a) continue;
    assetRecovery += a.recoveryBonus;
    if (a.category === 'staff') {
      staffExpenses += a.weeklyUpkeep;
    } else {
      petAndUpkeepExpenses += a.weeklyUpkeep;
    }
    if (a.category === 'rental') {
      rentalIncome += a.weeklyIncome;
    } else {
      baseBusinessIncome += a.weeklyIncome;
    }
  }

  const tMods = computeTalentModifiers(player.birth?.talents);
  const agent = AGENTS.find((a) => a.id === player.agentId) ?? AGENTS[0]!;
  const effectiveWeeklyWage = Math.round(player.contract.weeklyWage * tMods.wageBonusMult);
  const agentCommissionOnWage = effectiveWeeklyWage - Math.round(effectiveWeeklyWage * (1 - agent.commissionPct / 100));
  const afterAgentWage = effectiveWeeklyWage - agentCommissionOnWage;
  const taxPaid = Math.round(afterAgentWage * getWeeklyTaxRate(effectiveWeeklyWage, player.difficultyMode));
  const livingExpenses = Math.round(player.weeklyLivingCost * diffProfile.livingCostMult);

  const healSpeed = player.ownedAssetIds.includes('staff_physio') ? 2 : 1;
  const prevInjury = player.injury;
  const nextInjury = prevInjury
    ? prevInjury.weeksRemaining - healSpeed <= 0
      ? null
      : {
          ...prevInjury,
          weeksRemaining: prevInjury.weeksRemaining - healSpeed,
          rehabChosenThisWeek: false,
          sidelinedStudyUsedThisWeek: false,
          rehabSessionsUsed: 0,
          sidelinedStudySessionsUsed: 0,
        }
    : null;
  const clearedInjuryThisWeek = Boolean(prevInjury && !nextInjury);

  // Skill rust for skills left neglected for 10+ weeks
  const rustAttrs: Attributes = { ...player.attributes };
  const rustXp: Partial<Record<keyof Attributes, number>> = { ...(player.attributeXp ?? {}) };
  const rustNeglected: Partial<Record<keyof Attributes, number>> = {
    ...(player.attributeWeeksNeglected ?? {}),
  };
  for (const stat of Object.keys(rustAttrs) as (keyof Attributes)[]) {
    const weeksMissed = (rustNeglected[stat] ?? 0) + 1;
    rustNeglected[stat] = weeksMissed;
    if (weeksMissed >= 10 && rustAttrs[stat] > 55) {
      const curXp = rustXp[stat] ?? 0;
      if (curXp >= 22) {
        rustXp[stat] = curXp - 22;
      } else if (weeksMissed >= 16 && rng.chance(0.3)) {
        rustAttrs[stat] = Math.max(45, rustAttrs[stat] - 1);
        rustXp[stat] = Math.round(getAttributeXpThreshold(rustAttrs[stat]) * 0.45);
        rustNeglected[stat] = 8;
      } else {
        rustXp[stat] = 0;
      }
    }
  }

  const analystSharpnessBonus = player.ownedAssetIds.includes('staff_video_analyst') ? 2 : 0;
  const openingBalance = player.money;

  const bonusIncome = alreadyProcessed ? 0 : (player.pendingPeriodBonus ?? 0);
  const bonusAgentFee = bonusIncome > 0 ? Math.round(bonusIncome * (agent.commissionPct / 100)) : 0;
  const totalAgentFee = agentCommissionOnWage + bonusAgentFee;
  const baseWeeklyIncome = effectiveWeeklyWage + bonusIncome + baseBusinessIncome + rentalIncome;
  const baseWeeklyExpenses = livingExpenses + staffExpenses + petAndUpkeepExpenses + taxPaid + totalAgentFee;
  const preOffPitchMoney = alreadyProcessed
    ? openingBalance
    : Math.max(0, openingBalance + baseWeeklyIncome - baseWeeklyExpenses);

  let nextPlayer: PlayerState = {
    ...player,
    attributes: rustAttrs,
    attributeXp: rustXp,
    attributeWeeksNeglected: rustNeglected,
    ovr: calculateOvr(rustAttrs, player.primaryRole),
    money: preOffPitchMoney,
    careerEarnings:
      player.careerEarnings +
      (alreadyProcessed
        ? 0
        : Math.max(0, afterAgentWage + (bonusIncome - bonusAgentFee) - taxPaid + baseBusinessIncome + rentalIncome)),
    energy: Math.min(100, player.energy + 12 + assetRecovery + tMods.energyRecoveryBonus),
    sharpness: Math.min(100, Math.max(25, player.sharpness - 2 + analystSharpnessBonus)),
    morale: clearedInjuryThisWeek ? Math.min(100, player.morale + 8) : player.morale,
    injury: nextInjury,
    comebackPending: clearedInjuryThisWeek ? true : player.comebackPending,
    lastCompletedInjuryNameEn: clearedInjuryThisWeek ? prevInjury?.nameEn : player.lastCompletedInjuryNameEn,
    lastCompletedInjuryNameTh: clearedInjuryThisWeek ? prevInjury?.nameTh : player.lastCompletedInjuryNameTh,
    weeklyActionsRemaining: 3,
    allocatedBlockActions: 3,
    allocatedFreeRests: 1,
    weeklyFreeRestUsed: false,
    weeklyPaidPhysioUsed: false,
    weeklyFreeRestsUsed: 0,
    weeklyPaidPhysiosUsed: 0,
    processedPeriodKeys: alreadyProcessed
      ? player.processedPeriodKeys
      : [...(player.processedPeriodKeys ?? []), periodKey].slice(-80),
  };

  let sponsorIncome = 0;
  let businessDelta = 0;
  if (!alreadyProcessed) {
    const offPitchEcon = processWeeklyOffPitchEconomy(nextPlayer, world, world.seed);
    nextPlayer = offPitchEcon.player;
    sponsorIncome = offPitchEcon.sponsorPayout;
    businessDelta = offPitchEcon.businessDelta;
  }

  const businessIncome = Math.max(0, baseBusinessIncome + businessDelta);
  const totalIncome = alreadyProcessed
    ? 0
    : effectiveWeeklyWage + bonusIncome + sponsorIncome + businessIncome + rentalIncome;
  const totalExpenses = alreadyProcessed
    ? 0
    : livingExpenses + staffExpenses + petAndUpkeepExpenses + taxPaid + totalAgentFee;
  const closingBalance = nextPlayer.money;

  const periodBreakdown: FinancialPeriodBreakdown = {
    periodKey,
    season: world.season,
    startWeek: world.week,
    endWeek: world.week,
    weeksElapsed: 1,
    openingBalance,
    wageIncome: alreadyProcessed ? 0 : effectiveWeeklyWage,
    bonusIncome: alreadyProcessed ? 0 : bonusIncome,
    sponsorIncome: alreadyProcessed ? 0 : sponsorIncome,
    businessIncome: alreadyProcessed ? 0 : businessIncome,
    rentalIncome: alreadyProcessed ? 0 : rentalIncome,
    totalIncome,
    livingExpenses: alreadyProcessed ? 0 : livingExpenses,
    staffExpenses: alreadyProcessed ? 0 : staffExpenses,
    petAndUpkeepExpenses: alreadyProcessed ? 0 : petAndUpkeepExpenses,
    taxPaid: alreadyProcessed ? 0 : taxPaid,
    agentCommissionPaid: alreadyProcessed ? 0 : totalAgentFee,
    totalExpenses,
    netCashFlow: closingBalance - openingBalance,
    closingBalance,
  };

  nextPlayer = {
    ...nextPlayer,
    pendingPeriodBonus: 0,
    lastFinancialStatement: periodBreakdown,
    financialHistory: [periodBreakdown, ...(player.financialHistory ?? [])].slice(0, 20),
  };

  // Auto-resolve any unplayed league matches in the current week & sync global standings
  const club = world.clubs[player.contract.clubId] ?? resolveFixtureClub(player.contract.clubId, world);
  const nextFixtures = world.fixtures.map((f) => {
    if (f.week === world.week && !f.played) {
      const h = world.clubs[f.homeClubId] ?? resolveFixtureClub(f.homeClubId, world);
      const a = world.clubs[f.awayClubId] ?? resolveFixtureClub(f.awayClubId, world);
      const hStr = (h.attackRating + h.midfieldRating + h.defenseRating) / 3;
      const aStr = (a.attackRating + a.midfieldRating + a.defenseRating) / 3;
      const diff = (hStr - aStr) * 0.04;
      const hg = Math.max(0, Math.min(5, Math.round(rng.float(0.2, 2.2) + Math.max(0, diff))));
      const ag = Math.max(0, Math.min(5, Math.round(rng.float(0.1, 2.0) + Math.max(0, -diff))));
      return { ...f, played: true, homeGoals: hg, awayGoals: ag };
    }
    return f;
  });

  const userWeekFixtures = nextFixtures.filter(
    (f) =>
      f.week === world.week &&
      (f.competitionType === 'league' || f.competitionType === 'grassroots') &&
      !world.fixtures.find((orig) => orig.id === f.id)?.played,
  );

  let syncedLeagues = world.leagues;
  if (userWeekFixtures.length > 0) {
    syncedLeagues = syncedLeagues.map((lg) => {
      if (lg.id !== club.leagueId) return lg;
      const rows = lg.standings.map((r) => ({ ...r }));
      for (const fix of userWeekFixtures) {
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
      return { ...lg, standings: sortLeagueStandings(rows) };
    });
  }

  syncedLeagues = simulateGlobalStandingsToWeek(
    syncedLeagues,
    world.clubs,
    world.week,
    world.seed,
    world.season,
    new Set([club.leagueId]),
  );

  const nextWeek = world.week + 1;
  let nextWorld: WorldState = {
    ...world,
    week: nextWeek,
    fixtures: nextFixtures,
    leagues: syncedLeagues,
    transferOffers: world.transferOffers.filter(
      (o) => o.expiresWeek >= nextWeek && o.negotiationStatus !== 'walked_away',
    ),
    loyaltyCounterOffer:
      world.loyaltyCounterOffer && world.loyaltyCounterOffer.expiresWeek >= nextWeek
        ? world.loyaltyCounterOffer
        : null,
  };

  // Evolve AI prodigy rivals weekly
  const rivalStep = stepRivalsWeekly(nextWorld, nextPlayer, 1);
  if (rivalStep.rivals.length > 0) {
    nextWorld = {
      ...nextWorld,
      prodigyRivals: rivalStep.rivals,
      newsFeed: [...rivalStep.newsItems, ...nextWorld.newsFeed].slice(0, 24),
    };
  }

  nextPlayer = {
    ...nextPlayer,
    squadRivalry: syncSquadRivalry(
      nextPlayer,
      world.teammates,
      club,
      `${world.seed}_riv_${world.season}_${nextWeek}`,
    ),
  };

  // Refresh transfer offers & scout watchlist during transfer windows or weekly tracking
  if (nextWeek === 1 || nextWeek === 12 || nextWeek === 13 || nextWeek === 26 || nextWeek === 27 || nextWeek === 36) {
    const windowPoach = evaluateProactivePoachingBids(
      nextPlayer,
      nextWorld,
      'window',
      `${world.seed}_win_${world.season}_${nextWeek}`,
    );
    const mergedWindowOffers =
      nextWeek === 12 || nextWeek === 26 || nextWeek === 36
        ? generateTransferOffers(nextPlayer, nextWorld)
        : [
            ...nextWorld.transferOffers,
            ...windowPoach.newOffers.filter(
              (o) => !nextWorld.transferOffers.some((e) => e.clubId === o.clubId),
            ),
          ].slice(0, 5);
    nextWorld = {
      ...nextWorld,
      transferOffers: mergedWindowOffers,
      scoutWatchlist: windowPoach.watchlist,
      loyaltyCounterOffer: windowPoach.loyaltyCounterOffer ?? nextWorld.loyaltyCounterOffer ?? null,
      newsFeed: [...windowPoach.newsItems, ...nextWorld.newsFeed].slice(0, 20),
    };
  } else {
    nextWorld.scoutWatchlist = computeScoutWatchlist(nextPlayer, nextWorld);
  }

  if (clearedInjuryThisWeek && prevInjury) {
    nextWorld = {
      ...nextWorld,
      newsFeed: [
        {
          id: `news_rec_${world.season}_${nextWeek}`,
          season: world.season,
          week: nextWeek,
          textEn: `COMEBACK WATCH: ${nextPlayer.name} has received medical clearance after recovering from ${prevInjury.nameEn}!`,
          textTh: enforceThaiBilateralSpacing(
            `พร้อมคืนสนาม! ${nextPlayer.name} ผ่านการตรวจความฟิตกลับมาหลังหายจากอาการ ${prevInjury.nameTh}`,
          ),
        },
        ...nextWorld.newsFeed,
      ].slice(0, 24),
    };
  }

  nextWorld = runWeeklyGlobalClubAi(nextWorld, world.seed, nextPlayer.contract.clubId);

  const hasDueFollowUp = (nextPlayer.pendingFollowUps ?? []).some(
    (fu) =>
      nextWorld.season > fu.triggerSeason ||
      (nextWorld.season === fu.triggerSeason && nextWorld.week >= fu.triggerWeek),
  );
  let triggeredEvent: LifeEvent | null = null;
  if (hasDueFollowUp || rng.chance(0.3)) {
    const picked = pickWeeklyLifeEvent(
      nextPlayer,
      nextWorld,
      `EVT::${world.seed}::${nextWorld.season}::${nextWorld.week}`,
    );
    triggeredEvent = picked.event;
    if (picked.consumedFollowUpIndex !== null && nextPlayer.pendingFollowUps) {
      nextPlayer = {
        ...nextPlayer,
        pendingFollowUps: nextPlayer.pendingFollowUps.filter(
          (_, idx) => idx !== picked.consumedFollowUpIndex,
        ),
      };
    }
  }

  // End of Season rollover at week 41
  let seasonEnded = false;
  if (nextWeek > 40) {
    seasonEnded = true;
    const rollover = processEndOfSeason(nextPlayer, nextWorld);
    nextPlayer = rollover.player;
    nextWorld = rollover.world;
  }

  // Trigger pre-match or periodic hub Locker-Room Group Chat thread
  if (hasPlayableMatchInWeek(nextPlayer, nextWorld)) {
    nextPlayer = generateLockerRoomThread({
      player: nextPlayer,
      world: nextWorld,
      context: 'pre_match',
    });
  } else if (nextWorld.week % 3 === 0) {
    nextPlayer = generateLockerRoomThread({
      player: nextPlayer,
      world: nextWorld,
      context: 'hub',
    });
  } else {
    nextPlayer = {
      ...nextPlayer,
      lockerRoom: syncLockerRoomContacts(nextPlayer, nextWorld),
    };
  }

  nextPlayer = checkAndUnlockAchievements(nextPlayer, nextWorld);
  const bktRes = evaluateLegacyBucketList(nextPlayer, nextWorld);
  nextPlayer = bktRes.player;
  return { player: nextPlayer, world: nextWorld, triggeredEvent, seasonEnded, periodBreakdown };
}

export function hasPlayableMatchInWeek(player: PlayerState, world: WorldState): boolean {
  if (player.injury) return false;
  const clubId = player.contract.clubId;
  return world.fixtures.some(
    (f) =>
      !f.played &&
      f.week === world.week &&
      (f.isNationalTeam
        ? player.nationalTeamCapped &&
          (f.homeClubId === `nat_${player.birth.nationId}` ||
            f.awayClubId === `nat_${player.birth.nationId}`)
        : f.homeClubId === clubId || f.awayClubId === clubId),
  );
}

export function advanceThreeWeekBlock(
  player: PlayerState,
  world: WorldState,
): {
  player: PlayerState;
  world: WorldState;
  weeksAdvanced: number;
  stoppedForMatch: boolean;
  seasonEnded: boolean;
  triggeredEvents: LifeEvent[];
  periodBreakdown: FinancialPeriodBreakdown;
} {
  let curPlayer = player;
  let curWorld = world;
  let weeksAdvanced = 0;
  let stoppedForMatch = false;
  let seasonEnded = false;
  const triggeredEvents: LifeEvent[] = [];
  const stepLedgers: FinancialPeriodBreakdown[] = [];
  const startSeason = world.season;
  const startWeek = world.week;
  const initialOpening = player.money;

  for (let step = 0; step < MAX_BLOCK_WEEKS; step++) {
    const res = advanceWeek(curPlayer, curWorld);
    curPlayer = res.player;
    curWorld = res.world;
    weeksAdvanced += 1;
    if (res.periodBreakdown) {
      stepLedgers.push(res.periodBreakdown);
    }
    if (res.triggeredEvent) {
      triggeredEvents.push(res.triggeredEvent);
    }
    if (res.seasonEnded) {
      seasonEnded = true;
      break;
    }
    if (hasPlayableMatchInWeek(curPlayer, curWorld)) {
      stoppedForMatch = true;
      break;
    }
  }

  // Exact quota formula: Weeks Elapsed x 3 AP (3/6/9), plus Weeks Elapsed free rests (1/2/3)
  const allocatedAp = Math.max(3, Math.min(9, weeksAdvanced * 3));
  const allocatedRests = Math.max(1, Math.min(3, weeksAdvanced));

  const aggregatedLedger: FinancialPeriodBreakdown = {
    periodKey: `BLK_S${startSeason}_W${startWeek}_W${startWeek + weeksAdvanced - 1}`,
    season: startSeason,
    startWeek,
    endWeek: Math.min(40, startWeek + weeksAdvanced - 1),
    weeksElapsed: weeksAdvanced,
    openingBalance: initialOpening,
    wageIncome: stepLedgers.reduce((s, x) => s + x.wageIncome, 0),
    bonusIncome: stepLedgers.reduce((s, x) => s + x.bonusIncome, 0),
    sponsorIncome: stepLedgers.reduce((s, x) => s + x.sponsorIncome, 0),
    businessIncome: stepLedgers.reduce((s, x) => s + x.businessIncome, 0),
    rentalIncome: stepLedgers.reduce((s, x) => s + x.rentalIncome, 0),
    totalIncome: stepLedgers.reduce((s, x) => s + x.totalIncome, 0),
    livingExpenses: stepLedgers.reduce((s, x) => s + x.livingExpenses, 0),
    staffExpenses: stepLedgers.reduce((s, x) => s + x.staffExpenses, 0),
    petAndUpkeepExpenses: stepLedgers.reduce((s, x) => s + x.petAndUpkeepExpenses, 0),
    taxPaid: stepLedgers.reduce((s, x) => s + x.taxPaid, 0),
    agentCommissionPaid: stepLedgers.reduce((s, x) => s + x.agentCommissionPaid, 0),
    totalExpenses: stepLedgers.reduce((s, x) => s + x.totalExpenses, 0),
    netCashFlow: curPlayer.money - initialOpening,
    closingBalance: curPlayer.money,
  };

  curPlayer = {
    ...curPlayer,
    weeklyActionsRemaining: allocatedAp,
    allocatedBlockActions: allocatedAp,
    allocatedFreeRests: allocatedRests,
    weeklyFreeRestsUsed: 0,
    weeklyFreeRestUsed: false,
    weeklyPaidPhysiosUsed: 0,
    weeklyPaidPhysioUsed: false,
    lastFinancialStatement: aggregatedLedger,
    financialHistory: [
      aggregatedLedger,
      ...(player.financialHistory ?? []),
    ].slice(0, 20),
  };

  return {
    player: curPlayer,
    world: curWorld,
    weeksAdvanced,
    stoppedForMatch,
    seasonEnded,
    triggeredEvents,
    periodBreakdown: aggregatedLedger,
  };
}

export function generateStartingClubOffers(
  player: PlayerState,
  birth: BirthDestiny,
  world: WorldState,
): StartingClubOffer[] {
  const rng = createRng(`START_OFFERS::${world.seed}::${birth.seed}::${player.ovr}`);
  const allClubs = Object.values(world.clubs);
  const homeClubs = allClubs.filter((c) => c.nationId === birth.nationId);
  const thaiDiv1 = allClubs.filter((c) => c.nationId === 'tha' && c.tier === 1);
  const thaiDiv2 = allClubs.filter((c) => c.nationId === 'tha' && c.tier === 2);
  const dreamTeam = world.clubs[DREAM_TEAM_CLUB_ID];

  const chosenClubs: Club[] = [];
  const usedIds = new Set<string>();
  const addClub = (club?: Club) => {
    if (!club || usedIds.has(club.id)) return false;
    usedIds.add(club.id);
    chosenClubs.push(club);
    return true;
  };

  // 1. Always offer the homeland grassroots/lower-tier starter club
  const homeLower = rng.shuffle(homeClubs.filter((c) => c.tier === 0 || c.tier === 3));
  addClub(homeLower[0] ?? homeClubs[0]);

  // 2. Prestige-gated Dream Team elite trial (~5%–8% appearance rate)
  const dreamChance = birth.nationId === 'tha' ? 0.075 : 0.055;
  if (dreamTeam && rng.chance(dreamChance)) {
    addClub(dreamTeam);
  }

  // 3. Thai Div 1 / Div 2 realistic offers (priority for Thai births, scouted wildcard for global births)
  if (birth.nationId === 'tha') {
    const thaT1Others = rng.shuffle(thaiDiv1.filter((c) => c.id !== DREAM_TEAM_CLUB_ID));
    const thaT2Shuffled = rng.shuffle(thaiDiv2);
    addClub(thaT2Shuffled[0]);
    if (birth.hiddenPotentialCeiling >= 76 || birth.familyWealth === 'wealthy' || rng.chance(0.6)) {
      addClub(thaT1Others[0]);
    }
    addClub(thaT2Shuffled[1] ?? rng.shuffle(homeClubs)[0]);
  } else {
    // Domestic tier 2/3 academy bridge in birth nation
    const homePro = rng.shuffle(homeClubs.filter((c) => c.tier >= 1 && c.tier <= 3));
    addClub(homePro[0]);
    if (birth.hiddenPotentialCeiling >= 80 || rng.chance(0.45)) {
      addClub(homePro[1]);
    }
    // Realistic Thai Div 1 & 2 international youth scouting offer (excluding Dream Team so it stays ~5–8% rare)
    const thaiScoutingPool = rng.shuffle(
      [...thaiDiv2, ...thaiDiv1].filter((c) => c.id !== DREAM_TEAM_CLUB_ID),
    );
    addClub(thaiScoutingPool[0]);
  }

  // 4. International development wildcard matching player potential (never sneak Dream Team in as a fallback)
  const foreignPool = rng.shuffle(
    allClubs.filter(
      (c) =>
        !usedIds.has(c.id) &&
        c.id !== DREAM_TEAM_CLUB_ID &&
        c.nationId !== birth.nationId &&
        c.tier >= 1 &&
        c.tier <= 3 &&
        c.reputation <= Math.min(84, birth.hiddenPotentialCeiling + 6),
    ),
  );
  const desiredCount = rng.int(4, 5);
  for (const cand of [
    ...foreignPool,
    ...rng.shuffle(homeClubs).filter((c) => c.id !== DREAM_TEAM_CLUB_ID),
    ...rng.shuffle(allClubs).filter((c) => c.id !== DREAM_TEAM_CLUB_ID),
  ]) {
    if (chosenClubs.length >= desiredCount) break;
    addClub(cand);
  }

  return chosenClubs.slice(0, 5).map((club, idx) => {
    const isDream = club.id === DREAM_TEAM_CLUB_ID;
    const isHome = club.nationId === birth.nationId;
    const wageBase =
      club.tier === 0
        ? rng.int(110, 170)
        : club.tier === 3
          ? rng.int(380, 620)
          : club.tier === 2
            ? rng.int(750, 1350)
            : isDream
              ? rng.int(1800, 2600)
              : rng.int(1450, 2400);
    const signingBonus = isDream
      ? 3500
      : club.tier === 1
        ? 2200
        : club.tier === 2
          ? 1200
          : club.tier === 3
            ? 500
            : 150;
    const squadRole: SquadRole =
      club.tier === 0
        ? 'rotation'
        : player.ovr >= club.midfieldRating - 6 || club.tier >= 2
          ? 'rotation'
          : 'prospect';
    const tagEn = isDream
      ? 'Rare Elite Trial — Fierce XI battle vs Jeng, Man, iPhone, Wai & Smart under demanding Coach Pathapee!'
      : isHome
        ? club.tier === 0
          ? 'Hometown Academy'
          : 'Domestic Club Offer'
        : 'Overseas Youth Scout';
    const tagTh = enforceThaiBilateralSpacing(
      isDream
        ? 'ข้อเสนอทีมเต็งสุดหายาก — ต้องแย่งตัวจริงสุดเดือดกับ เจ๋ง, มั่น, ไอโฟน, หวาย และ สมาร์ท ภายใต้ความคาดหวังสูงของโค้ช ปฐพี'
        : isHome
          ? club.tier === 0
            ? 'อคาเดมีบ้านเกิด'
            : 'ข้อเสนอสโมสรในประเทศ'
          : 'แมวมองต่างแดนชวนร่วมทัพ',
    );

    return {
      id: `start_offer_${idx}_${club.id}`,
      clubId: club.id,
      nationId: club.nationId,
      tier: club.tier,
      reputation: club.reputation,
      managerName: isDream ? DREAM_TEAM_STAFF.managerName : club.managerName,
      tacticalStyle: club.tacticalStyle,
      weeklyWage: wageBase,
      signingBonus,
      years: club.tier <= 1 ? 3 : 2,
      releaseClause:
        club.tier === 0 ? 18000 : club.tier === 3 ? 65000 : club.tier === 2 ? 140000 : 320000,
      squadRole,
      tagEn,
      tagTh,
    };
  });
}

export function selectStartingClubOffer(
  player: PlayerState,
  world: WorldState,
  offer: StartingClubOffer,
): { player: PlayerState; world: WorldState } {
  const newClub = world.clubs[offer.clubId] ?? resolveFixtureClub(offer.clubId, world);
  const newLeague =
    world.leagues.find((l) => l.clubIds.includes(newClub.id)) ??
    world.leagues.find((l) => l.id === newClub.leagueId) ??
    world.leagues[0];
  const homeNation = world.nations.find((n) => n.id === player.birth.nationId) ?? NATIONS[0]!;
  const newFixtures = newLeague
    ? generateSeasonFixturesForLeague(newLeague, world.clubs, world.season, homeNation, newClub.id)
    : world.fixtures;
  const newTeammates = generateTeammatesForClub(
    newClub,
    player.gender,
    `TEAM::${world.seed}::${newClub.id}`,
  );

  let nextPlayer: PlayerState = {
    ...player,
    money: Math.max(0, player.money + offer.signingBonus),
    careerEarnings: Math.max(0, player.careerEarnings + offer.signingBonus),
    contract: {
      clubId: newClub.id,
      weeklyWage: offer.weeklyWage,
      yearsRemaining: offer.years,
      appearanceBonus: newClub.tier === 0 ? 30 : newClub.tier >= 2 ? 95 : 180,
      goalBonus: newClub.tier === 0 ? 50 : newClub.tier >= 2 ? 160 : 320,
      releaseClause: offer.releaseClause,
      squadRole: offer.squadRole,
      signedSeason: world.season,
      loyaltySeasons: 1,
    },
  };

  const clubNameTh = getClubDisplayName(newClub, 'th');
  const isDream = newClub.id === DREAM_TEAM_CLUB_ID;
  const nextNews = [
    {
      id: `news_start_sign_${newClub.id}`,
      week: world.week,
      season: world.season,
      textEn: isDream
        ? `${player.name} joins Dream Team under Coach Pathapee at Daniel Golden Dome ($${offer.weeklyWage.toLocaleString()}/wk)!`
        : `${player.name} signs starting career contract with ${newClub.name} ($${offer.weeklyWage.toLocaleString()}/wk).`,
      textTh: enforceThaiBilateralSpacing(
        isDream
          ? `${player.name} เปิดตัวร่วมทัพ ดรีมทีม ภายใต้การคุมทีมของโค้ช ปฐพี ที่ สนามแดเนียล โกลเดน โดม ($${offer.weeklyWage.toLocaleString()} ต่อสัปดาห์)`
          : `${player.name} เซ็นสัญญาเริ่มต้นอาชีพกับ ${clubNameTh} ($${offer.weeklyWage.toLocaleString()} ต่อสัปดาห์)`,
      ),
    },
    ...world.newsFeed.filter((n) => n.id !== 'news_init'),
  ].slice(0, 20);

  const nextWorld: WorldState = {
    ...world,
    teammates: newTeammates,
    fixtures: newFixtures,
    newsFeed: nextNews,
  };
  nextWorld.scoutWatchlist = computeScoutWatchlist(nextPlayer, nextWorld);
  nextPlayer = {
    ...nextPlayer,
    squadRivalry: syncSquadRivalry(
      nextPlayer,
      newTeammates,
      newClub,
      `${world.seed}_riv_start_${newClub.id}`,
    ),
  };
  nextPlayer = {
    ...nextPlayer,
    lockerRoom: syncLockerRoomContacts(nextPlayer, nextWorld),
  };
  nextPlayer = generateLockerRoomThread({
    player: nextPlayer,
    world: nextWorld,
    context: 'pre_match',
    forceRefresh: true,
    seed: `LOCKER_START::${world.seed}::${newClub.id}`,
  });
  nextPlayer = checkAndUnlockAchievements(nextPlayer, nextWorld);
  return { player: nextPlayer, world: nextWorld };
}

function processEndOfSeason(
  player: PlayerState,
  world: WorldState,
): { player: PlayerState; world: WorldState } {
  const rng = createRng(`EOS::${world.seed}::${world.season}`);
  const club = world.clubs[player.contract.clubId] ?? resolveFixtureClub(player.contract.clubId, world);
  const league = world.leagues.find((l) => l.id === club.leagueId) ?? world.leagues[0]!;
  const sortedUserStandings = sortLeagueStandings(league.standings);
  const rankIdx = sortedUserStandings.findIndex((r) => r.clubId === club.id);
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
    const leagueTrophyId = resolveCompetitionTrophyId({
      competitionType: league.tier === 0 ? 'grassroots' : 'league',
      nationId: league.nationId,
      continent: league.continent,
      leagueId: league.id,
    });
    trophiesWonEn.push(`${league.nameEn} Champion`);
    trophiesWonTh.push(enforceThaiBilateralSpacing(`แชมป์ ${league.nameTh}`));
    nextTrophies.push({
      season: world.season,
      nameEn: `${league.nameEn} Champion`,
      nameTh: enforceThaiBilateralSpacing(`แชมป์ ${league.nameTh}`),
      type: league.tier === 0 ? 'grassroots' : 'league',
      trophyId: leagueTrophyId,
    });
  }

  // Quadrennial World Championship bonus trophy check if capped and missed playable final
  if (
    world.season % 4 === 0 &&
    player.nationalTeamCapped &&
    !nextTrophies.some((t) => t.season === world.season && t.type === 'world_cup')
  ) {
    const homeNation = world.nations.find((n) => n.id === player.birth.nationId) ?? NATIONS[0]!;
    const wcScore = player.ovr + (4 - homeNation.regionTier) * 5 + rng.int(-15, 18);
    if (wcScore >= 96) {
      trophiesWonEn.push('World Football Championship');
      trophiesWonTh.push(enforceThaiBilateralSpacing('แชมป์ฟุตบอลโลกชิงแชมป์โลก'));
      nextTrophies.push({
        season: world.season,
        nameEn: 'World Football Championship',
        nameTh: enforceThaiBilateralSpacing('แชมป์ฟุตบอลโลกชิงแชมป์โลก'),
        type: 'world_cup',
        trophyId: 'tr_world_nations_cup',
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
  if (club.tier === 1 && avgRating >= 8.1 && player.seasonGoals + player.seasonAssists >= 24) {
    nextAwards.push({
      season: world.season,
      age: player.age,
      awardId: 'world_best',
      nameEn: 'World Best Player Trophy',
      nameTh: enforceThaiBilateralSpacing('รางวัลนักเตะยอดเยี่ยมแห่งโลก'),
      clubName: club.name,
    });
  }

  // Ensure all global leagues finished 40 weeks of standings before promotion/relegation
  const finishedLeagues = simulateGlobalStandingsToWeek(
    world.leagues,
    world.clubs,
    40,
    world.seed,
    world.season,
  ).map((lg) => ({ ...lg, standings: sortLeagueStandings(lg.standings) }));

  const updatedClubs: Record<string, Club> = { ...world.clubs };
  const leagueMap = new Map(finishedLeagues.map((l) => [l.id, { ...l, clubIds: [...l.clubIds] }]));
  const promoNews: WorldState['newsFeed'] = [];

  // Process multi-division Promotion & Relegation per nation for pro tiers (tier >= 1)
  const nationsWithProLeagues = new Set(
    finishedLeagues.filter((l) => l.tier >= 1).map((l) => l.nationId),
  );
  for (const natId of nationsWithProLeagues) {
    const proLeagues = finishedLeagues
      .filter((l) => l.nationId === natId && l.tier >= 1)
      .sort((a, b) => a.tier - b.tier);

    for (let i = 0; i + 1 < proLeagues.length; i++) {
      const upper = leagueMap.get(proLeagues[i]!.id)!;
      const lower = leagueMap.get(proLeagues[i + 1]!.id)!;
      if (lower.tier !== upper.tier + 1) continue;

      const swapCount = Math.min(upper.relegateCount ?? 0, lower.promoteCount ?? 0);
      if (swapCount <= 0) continue;

      const upperOrder = upper.standings.map((r) => r.clubId);
      const lowerOrder = lower.standings.map((r) => r.clubId);
      if (upperOrder.length <= swapCount || lowerOrder.length <= swapCount) continue;

      const relegatedIds = upperOrder.slice(-swapCount);
      const promotedIds = lowerOrder.slice(0, swapCount);

      upper.clubIds = [
        ...upper.clubIds.filter((id) => !relegatedIds.includes(id)),
        ...promotedIds,
      ];
      lower.clubIds = [
        ...lower.clubIds.filter((id) => !promotedIds.includes(id)),
        ...relegatedIds,
      ];

      for (const id of promotedIds) {
        const c = updatedClubs[id];
        if (!c) continue;
        updatedClubs[id] = {
          ...c,
          leagueId: upper.id,
          tier: upper.tier,
          reputation: Math.min(98, c.reputation + 2),
        };
        if (id === club.id) {
          promoNews.push({
            id: `news_promo_${world.season}`,
            week: 1,
            season: world.season + 1,
            textEn: `PROMOTED! ${c.name} rises to ${upper.nameEn}!`,
            textTh: enforceThaiBilateralSpacing(
              `เลื่อนชั้นสำเร็จ! ${getClubDisplayName(c, 'th')} ก้าวขึ้นสู่ ${upper.nameTh}`,
            ),
          });
        }
      }

      for (const id of relegatedIds) {
        const c = updatedClubs[id];
        if (!c) continue;
        updatedClubs[id] = {
          ...c,
          leagueId: lower.id,
          tier: lower.tier,
          reputation: Math.max(15, c.reputation - 2),
        };
        if (id === club.id) {
          promoNews.push({
            id: `news_releg_${world.season}`,
            week: 1,
            season: world.season + 1,
            textEn: `RELEGATED: ${c.name} drops down to ${lower.nameEn}.`,
            textTh: enforceThaiBilateralSpacing(
              `ตกชั้น: ${getClubDisplayName(c, 'th')} ต้องลงไปเล่นใน ${lower.nameTh}`,
            ),
          });
        }
      }
    }
  }

  // Breakthrough Season raises dynamic potential ceiling
  let nextCeilingBonus = player.potentialCeilingBonus ?? 0;
  const hadBreakthrough =
    player.seasonAppearances >= 12 &&
    (avgRating >= 7.8 ||
      nextAwards.some(
        (a) =>
          a.season === world.season &&
          (a.awardId === 'young_player' || a.awardId === 'player_of_year' || a.awardId === 'world_best'),
      ));
  if (hadBreakthrough && nextCeilingBonus < 15) {
    const ceilingBump = rng.int(2, 4);
    nextCeilingBonus = Math.min(15, nextCeilingBonus + ceilingBump);
    promoNews.push({
      id: `news_breakthrough_${world.season}`,
      week: 1,
      season: world.season + 1,
      textEn: `BREAKTHROUGH SEASON! ${player.name} unlocked +${ceilingBump} hidden potential ceiling!`,
      textTh: enforceThaiBilateralSpacing(
        `ฤดูกาลแจ้งเกิด! ${player.name} ทะลุขีดจำกัดเพิ่มเพดานพรสวรรค์ +${ceilingBump} แต้ม`,
      ),
    });
  }

  // Aging curve: age >= 30 gradual physical decline scaled by DifficultyMode vs veteran mental resilience
  const diffProfile = getDifficultyProfile(player.difficultyMode);
  const nextAttrs: Attributes = { ...player.attributes };
  if (player.age >= 30) {
    const declineChance = Math.min(
      0.95,
      (player.discipline >= 85 ? 0.35 : 0.65) * diffProfile.ageDeclineMult,
    );
    if (rng.chance(declineChance)) {
      const baseDrop = player.age >= 34 ? 2 : 1;
      const drop =
        player.age >= 31 && diffProfile.ageDeclineMult >= 1.3 ? baseDrop + 1 : baseDrop;
      nextAttrs.acceleration = Math.max(30, nextAttrs.acceleration - drop);
      nextAttrs.sprintSpeed = Math.max(30, nextAttrs.sprintSpeed - drop);
      nextAttrs.stamina = Math.max(35, nextAttrs.stamina - (drop > 1 ? 2 : 1));
      nextAttrs.agility = Math.max(35, nextAttrs.agility - 1);
    }
    if (player.seasonAppearances >= 10 && rng.chance(0.55)) {
      nextAttrs.vision = Math.min(99, nextAttrs.vision + 1);
      nextAttrs.composure = Math.min(99, nextAttrs.composure + 1);
    }
  }

  const nextSeason = world.season + 1;
  const resetLeagues: League[] = finishedLeagues.map((orig) => {
    const updated = leagueMap.get(orig.id) ?? orig;
    return {
      ...updated,
      standings: updated.clubIds.map((clubId) => ({
        clubId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      })),
    };
  });

  const nextPlayerClub = updatedClubs[player.contract.clubId] ?? club;
  const nextUserLeague =
    resetLeagues.find((l) => l.id === nextPlayerClub.leagueId) ?? resetLeagues[0]!;
  const homeNation = world.nations.find((n) => n.id === player.birth.nationId) ?? NATIONS[0]!;
  const freshFixtures = generateSeasonFixturesForLeague(
    nextUserLeague,
    updatedClubs,
    nextSeason,
    homeNation,
    nextPlayerClub.id,
  );

  let nextPlayer: PlayerState = {
    ...player,
    age: player.age + 1,
    attributes: nextAttrs,
    ovr: calculateOvr(nextAttrs, player.primaryRole),
    potentialCeilingBonus: nextCeilingBonus,
    weeklyActionsRemaining: 3,
    allocatedBlockActions: 3,
    allocatedFreeRests: 1,
    weeklyFreeRestUsed: false,
    weeklyPaidPhysioUsed: false,
    weeklyFreeRestsUsed: 0,
    weeklyPaidPhysiosUsed: 0,
    oneClubSeasons: player.oneClubSeasons + 1,
    captainSeasons:
      (player.captainSeasons ?? 0) +
      (player.contract.squadRole === 'captain' || player.nationalCaptain ? 1 : 0),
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

  // Resolve 4-year World Football Championship / Continental Cycle
  const intlRes = resolveSeasonWorldCupAndContinentalCycle(nextPlayer, {
    ...world,
    clubs: updatedClubs,
    leagues: resetLeagues,
  });
  nextPlayer = intlRes.player;

  // Evolve living football world, AI prodigy rivals, bounded era cohort & all-time leaderboards
  const livingWorld = evolveLivingWorldSeason(nextPlayer, {
    ...world,
    clubs: updatedClubs,
    leagues: resetLeagues,
    internationalCycle: intlRes.internationalCycle,
  });

  const baseEndWorld: WorldState = {
    ...world,
    season: nextSeason,
    week: 1,
    clubs: livingWorld.clubs,
    leagues: resetLeagues,
    fixtures: freshFixtures,
    loyaltyCounterOffer: null,
    prodigyRivals: livingWorld.prodigyRivals,
    worldCohortStars: livingWorld.worldCohortStars,
    clubEvolution: livingWorld.clubEvolution,
    teamOfTheEraHistory: livingWorld.teamOfTheEraHistory,
    allTimeLeaderboards: livingWorld.allTimeLeaderboards,
    internationalCycle: intlRes.internationalCycle,
    transferOffers: generateTransferOffers(nextPlayer, {
      ...world,
      clubs: livingWorld.clubs,
      leagues: resetLeagues,
    }),
    newsFeed: [
      ...promoNews,
      ...(intlRes.headlineEn && intlRes.headlineTh
        ? [
            {
              id: `news_wc_cycle_${world.season}`,
              week: 1,
              season: nextSeason,
              textEn: intlRes.headlineEn,
              textTh: intlRes.headlineTh,
            },
          ]
        : []),
      ...livingWorld.newsItems,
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
    ].slice(0, 24),
  };

  const nextWorld: WorldState = {
    ...baseEndWorld,
    scoutWatchlist: computeScoutWatchlist(nextPlayer, baseEndWorld),
  };

  const bktEnd = evaluateLegacyBucketList(nextPlayer, nextWorld);
  nextPlayer = {
    ...bktEnd.player,
    legendBadges: evaluateLegendBadges(bktEnd.player),
  };

  if (leaguePos === 1) {
    nextPlayer = recordCareerMemory(nextPlayer, {
      kind: 'trophy_lift',
      season: world.season,
      week: 40,
      clubId: club.id,
      clubName: club.name,
      summaryEn: `Crowned ${league.nameEn} champions with ${club.name}!`,
      summaryTh: `คว้าแชมป์ลีก ${league.nameTh} ร่วมกับ ${getClubDisplayName(club, 'th')}`,
      tone: 'triumph',
      importance: 10,
    });
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'first_major_trophy',
      milestoneKey: 'first_major_trophy',
      club,
      captionEn: `League champions! Paraded the ${league.nameEn} trophy across the city with ${club.name}.`,
      captionTh: `แชมป์ลีกอย่างเป็นทางการ! แห่ถ้วย ${league.nameTh} ฉลองกับทัพ ${getClubDisplayName(club, 'th')}`,
    });
  }

  if (nextAwards.length > player.awardsWon.length) {
    const newestAward = nextAwards[nextAwards.length - 1];
    nextPlayer = captureScrapbookMilestone({
      player: nextPlayer,
      world: nextWorld,
      kind: 'golden_award',
      milestoneKey: 'golden_award',
      club,
      awardId: newestAward?.awardId,
      captionEn: `Gala night glory! Claimed ${newestAward?.nameEn ?? 'Individual Award'} in ${club.name} colors.`,
      captionTh: `ค่ำคืนอันทรงเกียรติ! คว้ารางวัล ${newestAward?.nameTh ?? 'เกียรติยศส่วนตัว'} ในสีเสื้อ ${getClubDisplayName(club, 'th')}`,
    });
  }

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
  if (!asset || player.ownedAssetIds.includes(assetId)) {
    return player;
  }
  const effectiveCost = getAssetEffectiveCost(asset, player.difficultyMode);
  if (player.money < effectiveCost) {
    return player;
  }
  return {
    ...player,
    money: player.money - effectiveCost,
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
    comebackPending: true,
    lastCompletedInjuryNameEn: player.injury.nameEn,
    lastCompletedInjuryNameTh: player.injury.nameTh,
    storyFlags: {
      ...(player.storyFlags ?? {}),
      rushed_rehab_risk: 45,
    },
  };
}

export function retirePlayerAndCreateEnding(
  player: PlayerState,
  world: WorldState,
): { player: PlayerState; hofEntry: HallOfFameEntry } {
  const bktRes = evaluateLegacyBucketList(player, world);
  const evaluatedPlayer = {
    ...bktRes.player,
    legendBadges: evaluateLegendBadges(bktEndOrPlayer(bktRes.player)),
  };
  const ending = evaluateCareerEnding(evaluatedPlayer, world);
  const club = world.clubs[evaluatedPlayer.contract.clubId] ?? resolveFixtureClub(evaluatedPlayer.contract.clubId, world);
  const statueTier = computeRetirementStatueTier(evaluatedPlayer.legacyBucketList);
  let retiredPlayer: PlayerState = {
    ...evaluatedPlayer,
    retired: true,
    ending,
    retirementStatueTier: statueTier,
  };
  retiredPlayer = captureScrapbookMilestone({
    player: retiredPlayer,
    world,
    kind: 'farewell_retirement',
    milestoneKey: 'farewell_retirement',
    club,
    captionEn: `One last walk under the sunset floodlights after ${retiredPlayer.careerAppearances} pro appearances. Thank you, football.`,
    captionTh: `เดินอำลาสนามครั้งสุดท้ายใต้แสงอาทิตย์อัสดง หลังลงเล่นอาชีพมาทั้งหมด ${retiredPlayer.careerAppearances} นัด ขอบคุณฟุตบอลตลอดไป`,
  });
  const hofEntry: HallOfFameEntry = {
    id: `hof_${Date.now()}_${evaluatedPlayer.birth.seed}`,
    name: evaluatedPlayer.name,
    gender: evaluatedPlayer.gender,
    nationId: evaluatedPlayer.birth.nationId,
    primaryRole: evaluatedPlayer.primaryRole,
    difficultyMode: evaluatedPlayer.difficultyMode ?? 'normal',
    peakOvr: evaluatedPlayer.ovr,
    careerAppearances: evaluatedPlayer.careerAppearances,
    careerGoals: evaluatedPlayer.careerGoals,
    careerAssists: evaluatedPlayer.careerAssists,
    trophiesCount: evaluatedPlayer.trophiesWon.length,
    awardsCount: evaluatedPlayer.awardsWon.length,
    legacyBucketCount: Object.keys(evaluatedPlayer.legacyBucketList ?? {}).length,
    retirementStatueTier: statueTier,
    legendBadges: evaluatedPlayer.legendBadges ?? [],
    endingId: ending.id,
    endingTitleEn: ending.titleEn,
    endingTitleTh: ending.titleTh,
    legacyScore: ending.legacyScore,
    appearance: evaluatedPlayer.appearance,
    kitPrimary: club.primaryColor,
    kitSecondary: club.secondaryColor,
    inductedDate: new Date().toISOString().slice(0, 10),
  };
  return { player: retiredPlayer, hofEntry };
}

function bktEndOrPlayer(p: PlayerState): PlayerState {
  return p;
}

export function createManagerModeFromCareer(
  player: PlayerState,
  world: WorldState,
): ManagerModeState {
  const club = world.clubs[player.contract.clubId] ?? resolveFixtureClub(player.contract.clubId, world);
  const base: ManagerModeState = {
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
  return enrichManagerModeState(base, player, world);
}

export function simulateManagerMatchWeek(
  manager: ManagerModeState,
  world: WorldState,
  player?: PlayerState,
): { manager: ManagerModeState; world: WorldState; summaryEn: string; summaryTh: string } {
  const rng = createRng(`MGR::${world.seed}::${world.season}::${world.week}`);
  const fixture = getNextManagerFixture(manager, world);
  const club = resolveFixtureClub(manager.clubId, world);
  const isHome = fixture.homeClubId === club.id;
  const opp = resolveFixtureClub(isHome ? fixture.awayClubId : fixture.homeClubId, world);

  const tacBonus = manager.tacticalStyle === 'gegenpress' ? 3 : manager.tacticalStyle === 'tiki_taka' ? 2 : 1;
  const statEdge = ((manager.managerStats?.tacticalKnowledge ?? 60) - 55) * 0.08;
  const talkEdge = manager.lastTeamTalk ? 1.2 : 0;
  const ourGoals = Math.max(
    0,
    Math.min(
      5,
      Math.round(rng.float(0.4, 2.4) + (club.attackRating + tacBonus + statEdge + talkEdge - opp.defenseRating) * 0.05),
    ),
  );
  const oppGoals = Math.max(
    0,
    Math.min(4, Math.round(rng.float(0.3, 2.1) + (opp.attackRating - club.defenseRating - statEdge * 0.6) * 0.04)),
  );

  const fallbackPlayer =
    player ??
    ({
      name: club.managerName || 'Coach',
      fame: 55,
      discipline: 75,
      morale: 75,
      familyBond: 75,
      integrity: 80,
      attributes: {
        vision: 65,
        positioning: 65,
        composure: 65,
        finishing: 62,
        shortPassing: 65,
        tackling: 60,
        marking: 60,
      },
    } as unknown as PlayerState);

  const res = finalizeManagerMatch({
    manager,
    player: fallbackPlayer,
    world,
    fixture,
    homeGoals: isHome ? ourGoals : oppGoals,
    awayGoals: isHome ? oppGoals : ourGoals,
  });

  return {
    manager: res.manager,
    world: res.world,
    summaryEn: res.summaryEn,
    summaryTh: res.summaryTh,
  };
}

export function normalizeAppearance(
  appearance: Partial<PlayerState['appearance']> | undefined,
): PlayerState['appearance'] {
  const clampIdx = (val: unknown, fallback: number, max: number) => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(0, Math.round(val)));
  };
  return {
    skinTone: clampIdx(appearance?.skinTone, 2, EXPANDED_APPEARANCE_LIMITS.skinTone - 1),
    hairStyle: clampIdx(appearance?.hairStyle, 1, EXPANDED_APPEARANCE_LIMITS.hairStyle - 1),
    hairColor: clampIdx(appearance?.hairColor, 0, EXPANDED_APPEARANCE_LIMITS.hairColor - 1),
    hairHighlight: clampIdx(appearance?.hairHighlight, 0, EXPANDED_APPEARANCE_LIMITS.hairHighlight - 1),
    highlightColor: clampIdx(appearance?.highlightColor, 7, EXPANDED_APPEARANCE_LIMITS.highlightColor - 1),
    facialHair: clampIdx(appearance?.facialHair, 0, EXPANDED_APPEARANCE_LIMITS.facialHair - 1),
    eyebrowStyle: clampIdx(appearance?.eyebrowStyle, 0, EXPANDED_APPEARANCE_LIMITS.eyebrowStyle - 1),
    eyeShape: clampIdx(appearance?.eyeShape, 0, EXPANDED_APPEARANCE_LIMITS.eyeShape - 1),
    eyeColor: clampIdx(appearance?.eyeColor, 0, EXPANDED_APPEARANCE_LIMITS.eyeColor - 1),
    faceShape: clampIdx(appearance?.faceShape, 0, EXPANDED_APPEARANCE_LIMITS.faceShape - 1),
    expression: clampIdx(appearance?.expression, 0, EXPANDED_APPEARANCE_LIMITS.expression - 1),
    marking: clampIdx(appearance?.marking, 0, EXPANDED_APPEARANCE_LIMITS.marking - 1),
    accessory: clampIdx(appearance?.accessory, 0, EXPANDED_APPEARANCE_LIMITS.accessory - 1),
    wristGear: clampIdx(appearance?.wristGear, 0, EXPANDED_APPEARANCE_LIMITS.wristGear - 1),
    kitStyle: clampIdx(appearance?.kitStyle, 0, EXPANDED_APPEARANCE_LIMITS.kitStyle - 1),
    offPitchOutfit: clampIdx(appearance?.offPitchOutfit, 0, EXPANDED_APPEARANCE_LIMITS.offPitchOutfit - 1),
  };
}

function clampFinite(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function normalizeLoadedSlot(slot: SaveSlot): SaveSlot {
  const nationContinentById = new Map(NATIONS.map((n) => [n.id, n.continent ?? 'europe']));
  const catalogLeagueById = new Map(GLOBAL_LEAGUE_CATALOG.map((l) => [l.id, l]));
  const catalogClubByName = new Map(
    GLOBAL_LEAGUE_CATALOG.flatMap((l) => l.clubs.map((c) => [c.nameEn, c] as const)),
  );

  const normalizedClubs: Record<string, Club> = {};
  const usedCrestSignatures = new Set<string>();
  Object.entries(slot.world?.clubs ?? {}).forEach(([id, club], idx) => {
    const template = catalogClubByName.get(club.name);
    const continent: ContinentId =
      club.continent ??
      nationContinentById.get(club.nationId) ??
      'europe';

    if (!template && isLegacyGenericGrassrootsVisual(club)) {
      const upgraded = buildUniqueGrassrootsVisuals(
        id,
        club.name,
        club.nationId,
        idx,
        usedCrestSignatures,
      );
      normalizedClubs[id] = {
        ...club,
        continent,
        shortCode: formatCleanClubShortCode(club.shortCode ?? '', club.name),
        nameTh: club.nameTh,
        stadiumNameTh: club.stadiumNameTh,
        ambition: club.ambition ?? club.reputation,
        primaryColor: upgraded.primaryColor,
        secondaryColor: upgraded.secondaryColor,
        accentColor: upgraded.accentColor,
        kitPattern: upgraded.kitPattern,
        crest: upgraded.crest,
      };
    } else {
      const hint = `${id}::${club.name}::${club.nationId}`;
      const baseCrest = club.crest ?? template?.crest ?? buildDeterministicClubCrest(idx, hint);
      const uniqueCrest = ensureUniqueClubCrest(
        baseCrest,
        club.primaryColor,
        club.secondaryColor,
        hint,
        usedCrestSignatures,
      );
      normalizedClubs[id] = {
        ...club,
        continent,
        shortCode: formatCleanClubShortCode(club.shortCode ?? template?.code ?? '', club.name),
        nameTh: club.nameTh ?? template?.nameTh,
        stadiumNameTh: club.stadiumNameTh ?? template?.stadiumTh,
        ambition: club.ambition ?? club.reputation,
        kitPattern: club.kitPattern ?? template?.kitPattern ?? buildDeterministicKitPattern(idx, hint),
        crest: uniqueCrest,
      };
    }
  });

  const normalizedLeagues: League[] = (slot.world?.leagues ?? []).map((lg) => {
    const spec = catalogLeagueById.get(lg.id);
    return {
      ...lg,
      continent:
        lg.continent ??
        spec?.continent ??
        nationContinentById.get(lg.nationId) ??
        'europe',
      promoteCount: lg.promoteCount ?? spec?.promoteCount ?? 0,
      relegateCount: lg.relegateCount ?? spec?.relegateCount ?? 0,
      clubIds: Array.isArray(lg.clubIds) ? lg.clubIds : [],
      standings: Array.isArray(lg.standings) ? lg.standings : [],
    };
  });

  const p = slot.player;
  const fallbackClubId = Object.keys(normalizedClubs)[0] ?? 'fallback_fc';
  const resolvedClubId =
    p?.contract?.clubId && normalizedClubs[p.contract.clubId] ? p.contract.clubId : fallbackClubId;
  const rawAttrs = (p?.attributes ?? {}) as Partial<Attributes>;
  const safeAttrs: Attributes = {
    acceleration: clampFinite(rawAttrs.acceleration, 60, 15, 99),
    sprintSpeed: clampFinite(rawAttrs.sprintSpeed, 60, 15, 99),
    finishing: clampFinite(rawAttrs.finishing, 55, 15, 99),
    shotPower: clampFinite(rawAttrs.shotPower, 55, 15, 99),
    longShots: clampFinite(rawAttrs.longShots, 52, 15, 99),
    shortPassing: clampFinite(rawAttrs.shortPassing, 58, 15, 99),
    vision: clampFinite(rawAttrs.vision, 55, 15, 99),
    crossing: clampFinite(rawAttrs.crossing, 54, 15, 99),
    dribbling: clampFinite(rawAttrs.dribbling, 58, 15, 99),
    ballControl: clampFinite(rawAttrs.ballControl, 58, 15, 99),
    tackling: clampFinite(rawAttrs.tackling, 50, 15, 99),
    marking: clampFinite(rawAttrs.marking, 50, 15, 99),
    heading: clampFinite(rawAttrs.heading, 52, 15, 99),
    stamina: clampFinite(rawAttrs.stamina, 60, 15, 99),
    strength: clampFinite(rawAttrs.strength, 55, 15, 99),
    agility: clampFinite(rawAttrs.agility, 58, 15, 99),
    composure: clampFinite(rawAttrs.composure, 56, 15, 99),
    workRate: clampFinite(rawAttrs.workRate, 58, 15, 99),
    positioning: clampFinite(rawAttrs.positioning, 55, 15, 99),
    reflexes: clampFinite(rawAttrs.reflexes, 40, 15, 99),
    handling: clampFinite(rawAttrs.handling, 40, 15, 99),
    distribution: clampFinite(rawAttrs.distribution, 45, 15, 99),
  };

  const hasTalents = Array.isArray(p?.birth?.talents) && p.birth.talents.length > 0;
  const resolvedBirthSeed = p?.birth?.seed || slot.world?.seed || 'LEGACY-1';
  const resolvedTalents = hasTalents
    ? p.birth.talents!.slice(0, 3)
    : rollBirthTalents(resolvedBirthSeed);
  const legacyTalentMods = hasTalents ? null : computeTalentModifiers(resolvedTalents);
  const safeBaseCeiling = clampFinite(p?.birth?.hiddenPotentialCeiling, 78, 55, 99);
  const adjustedCeiling = legacyTalentMods
    ? Math.min(99, safeBaseCeiling + legacyTalentMods.potentialBonus)
    : safeBaseCeiling;

  const resolvedInnateMove =
    (p?.birth?.innateSignatureMoveId && SIGNATURE_MOVES_BY_ID[p.birth.innateSignatureMoveId]) ||
    rollStartingSignatureMove(resolvedBirthSeed, p?.preferredPosition ?? 'FWD');
  // Strictly lock each character to only their 1 innate rolled signature move (fixes existing saves too).
  const normalizedUnlockedSigs = [resolvedInnateMove.id];
  const hadExplicitlyUnequipped =
    Array.isArray(p?.equippedSignatureMoves) && p.equippedSignatureMoves.length === 0;
  const normalizedEquippedSigs = hadExplicitlyUnequipped ? [] : [resolvedInnateMove.id];

  const normalizedPlayer: PlayerState = {
    ...p,
    difficultyMode:
      p?.difficultyMode === 'hardcore' || p?.difficultyMode === 'legend'
        ? p.difficultyMode
        : 'normal',
    birth: {
      ...p.birth,
      seed: resolvedBirthSeed,
      hiddenPotentialCeiling: adjustedCeiling,
      talents: resolvedTalents,
      innateSignatureMoveId: resolvedInnateMove.id,
    },
    name: typeof p?.name === 'string' && p.name.trim() ? p.name : 'Alex Starter',
    age: clampFinite(p?.age, 17, 15, 55),
    appearance: normalizeAppearance(p?.appearance),
    attributes: safeAttrs,
    ovr: clampFinite(p?.ovr, 60, 20, 99),
    energy: clampFinite(p?.energy, 85, 0, 100),
    morale: clampFinite(p?.morale, 75, 0, 100),
    sharpness: clampFinite(p?.sharpness, 65, 0, 100),
    discipline: clampFinite(p?.discipline, 65, 0, 100),
    integrity: clampFinite(p?.integrity, 80, 0, 100),
    fame: clampFinite(p?.fame, 5, 0, 100),
    fanApproval: clampFinite(p?.fanApproval, 50, 0, 100),
    managerTrust: clampFinite(p?.managerTrust, 55, 0, 100),
    familyBond: clampFinite(p?.familyBond, 75, 0, 100),
    longTermWear: clampFinite(p?.longTermWear, 0, 0, 100),
    weeklyActionsRemaining: Math.round(
      clampFinite(p?.weeklyActionsRemaining, MAX_BLOCK_ACTIONS, 0, MAX_BLOCK_ACTIONS),
    ),
    allocatedBlockActions: Math.round(
      clampFinite(p?.allocatedBlockActions, MAX_BLOCK_ACTIONS, 3, MAX_BLOCK_ACTIONS),
    ),
    allocatedFreeRests: Math.round(
      clampFinite(p?.allocatedFreeRests, MAX_BLOCK_FREE_RESTS, 1, MAX_BLOCK_FREE_RESTS),
    ),
    weeklyFreeRestsUsed: Math.round(
      clampFinite(
        p?.weeklyFreeRestsUsed,
        p?.weeklyFreeRestUsed ? MAX_BLOCK_FREE_RESTS : 0,
        0,
        MAX_BLOCK_FREE_RESTS,
      ),
    ),
    weeklyPaidPhysiosUsed: Math.round(
      clampFinite(
        p?.weeklyPaidPhysiosUsed,
        p?.weeklyPaidPhysioUsed ? MAX_BLOCK_PAID_PHYSIOS : 0,
        0,
        MAX_BLOCK_PAID_PHYSIOS,
      ),
    ),
    weeklyFreeRestUsed:
      typeof p?.weeklyFreeRestsUsed === 'number'
        ? p.weeklyFreeRestsUsed >= (p?.allocatedFreeRests ?? MAX_BLOCK_FREE_RESTS)
        : Boolean(p?.weeklyFreeRestUsed),
    weeklyPaidPhysioUsed:
      typeof p?.weeklyPaidPhysiosUsed === 'number'
        ? p.weeklyPaidPhysiosUsed >= MAX_BLOCK_PAID_PHYSIOS
        : Boolean(p?.weeklyPaidPhysioUsed),
    injury: p?.injury
      ? {
          ...p.injury,
          rehabSessionsUsed: Math.round(
            clampFinite(
              p.injury.rehabSessionsUsed,
              p.injury.rehabChosenThisWeek ? 3 : 0,
              0,
              3,
            ),
          ),
          sidelinedStudySessionsUsed: Math.round(
            clampFinite(
              p.injury.sidelinedStudySessionsUsed,
              p.injury.sidelinedStudyUsedThisWeek ? 3 : 0,
              0,
              3,
            ),
          ),
        }
      : null,
    attributeXp: p?.attributeXp && typeof p.attributeXp === 'object' ? p.attributeXp : {},
    attributeWeeksNeglected:
      p?.attributeWeeksNeglected && typeof p.attributeWeeksNeglected === 'object'
        ? p.attributeWeeksNeglected
        : {},
    potentialCeilingBonus: Math.round(clampFinite(p?.potentialCeilingBonus, 0, 0, 15)),
    bootDurability: Math.round(clampFinite(p?.bootDurability, 100, 0, 100)),
    money: Math.max(0, clampFinite(p?.money, 500, 0, 999999999)),
    careerEarnings: Math.max(0, clampFinite(p?.careerEarnings, 500, 0, 999999999)),
    weeklyLivingCost: Math.max(0, clampFinite(p?.weeklyLivingCost, 50, 0, 500000)),
    nationalCaps: Math.max(0, Math.round(clampFinite(p?.nationalCaps, 0, 0, 500))),
    nationalGoals: Math.max(0, Math.round(clampFinite(p?.nationalGoals, 0, 0, 500))),
    nationalAssists: Math.max(0, Math.round(clampFinite(p?.nationalAssists, 0, 0, 500))),
    worldCupsPlayed: Math.max(0, Math.round(clampFinite(p?.worldCupsPlayed, 0, 0, 20))),
    worldCupsWon: Math.max(0, Math.round(clampFinite(p?.worldCupsWon, 0, 0, 10))),
    continentalCupsWon: Math.max(0, Math.round(clampFinite(p?.continentalCupsWon, 0, 0, 10))),
    careerAppearances: Math.max(0, Math.round(clampFinite(p?.careerAppearances, 0, 0, 2000))),
    careerGoals: Math.max(0, Math.round(clampFinite(p?.careerGoals, 0, 0, 2000))),
    careerAssists: Math.max(0, Math.round(clampFinite(p?.careerAssists, 0, 0, 2000))),
    careerCleanSheets: Math.max(0, Math.round(clampFinite(p?.careerCleanSheets, 0, 0, 1500))),
    careerSaves: Math.max(0, Math.round(clampFinite(p?.careerSaves, 0, 0, 10000))),
    careerMotm: Math.max(0, Math.round(clampFinite(p?.careerMotm, 0, 0, 1000))),
    careerYellows: Math.max(0, Math.round(clampFinite(p?.careerYellows, 0, 0, 500))),
    careerReds: Math.max(0, Math.round(clampFinite(p?.careerReds, 0, 0, 100))),
    seasonAppearances: Math.max(0, Math.round(clampFinite(p?.seasonAppearances, 0, 0, 100))),
    seasonGoals: Math.max(0, Math.round(clampFinite(p?.seasonGoals, 0, 0, 200))),
    seasonAssists: Math.max(0, Math.round(clampFinite(p?.seasonAssists, 0, 0, 200))),
    seasonCleanSheets: Math.max(0, Math.round(clampFinite(p?.seasonCleanSheets, 0, 0, 100))),
    seasonSaves: Math.max(0, Math.round(clampFinite(p?.seasonSaves, 0, 0, 1000))),
    seasonRatingSum: Math.max(0, clampFinite(p?.seasonRatingSum, 0, 0, 1000)),
    seasonMotm: Math.max(0, Math.round(clampFinite(p?.seasonMotm, 0, 0, 100))),
    currentScoringStreak: Math.max(0, Math.round(clampFinite(p?.currentScoringStreak, 0, 0, 100))),
    bestScoringStreak: Math.max(0, Math.round(clampFinite(p?.bestScoringStreak, 0, 0, 100))),
    bestSeasonGoals: Math.max(0, Math.round(clampFinite(p?.bestSeasonGoals, p?.seasonGoals ?? 0, 0, 200))),
    pendingPeriodBonus: Math.max(0, clampFinite(p?.pendingPeriodBonus, 0, 0, 99999999)),
    processedPeriodKeys: Array.isArray(p?.processedPeriodKeys) ? p.processedPeriodKeys : [],
    lastFinancialStatement: p?.lastFinancialStatement ?? null,
    financialHistory: Array.isArray(p?.financialHistory) ? p.financialHistory : [],
    legacyBucketList:
      p?.legacyBucketList && typeof p.legacyBucketList === 'object' ? p.legacyBucketList : {},
    retirementStatueTier:
      p?.retirementStatueTier ?? computeRetirementStatueTier(p?.legacyBucketList),
    legendBadges: Array.isArray(p?.legendBadges) ? p.legendBadges : [],
    oneClubSeasons: Math.max(0, Math.round(clampFinite(p?.oneClubSeasons, 0, 0, 50))),
    clubsPlayedCount: Math.max(1, Math.round(clampFinite(p?.clubsPlayedCount, 1, 1, 50))),
    clubCountriesPlayed: Array.isArray(p?.clubCountriesPlayed)
      ? p.clubCountriesPlayed
      : normalizedClubs[resolvedClubId]
        ? [normalizedClubs[resolvedClubId]!.nationId]
        : [],
    captainSeasons: Math.max(0, Math.round(clampFinite(p?.captainSeasons, 0, 0, 40))),
    scandalsCount: Math.max(0, Math.round(clampFinite(p?.scandalsCount, 0, 0, 100))),
    unlockedTraits: Array.isArray(p?.unlockedTraits) ? p.unlockedTraits : [],
    equippedTraits: Array.isArray(p?.equippedTraits) ? p.equippedTraits : [],
    unlockedSignatureMoves: normalizedUnlockedSigs,
    equippedSignatureMoves: normalizedEquippedSigs,
    ownedAssetIds: Array.isArray(p?.ownedAssetIds) ? p.ownedAssetIds : [],
    trophiesWon: Array.isArray(p?.trophiesWon) ? p.trophiesWon : [],
    awardsWon: Array.isArray(p?.awardsWon) ? p.awardsWon : [],
    seasonHistory: Array.isArray(p?.seasonHistory) ? p.seasonHistory : [],
    unlockedAchievementIds:
      p?.unlockedAchievementIds && typeof p.unlockedAchievementIds === 'object'
        ? p.unlockedAchievementIds
        : { ach_first_step: { season: 1, week: 1 } },
    storyFlags:
      p?.storyFlags && typeof p.storyFlags === 'object' && !Array.isArray(p.storyFlags)
        ? p.storyFlags
        : {},
    pendingFollowUps: Array.isArray(p?.pendingFollowUps) ? p.pendingFollowUps : [],
    recentMatchRatings: Array.isArray(p?.recentMatchRatings)
      ? p.recentMatchRatings.filter((r): r is number => typeof r === 'number' && Number.isFinite(r)).slice(-5)
      : [],
    squadRivalry: p?.squadRivalry ?? null,
    offPitch: ensureOffPitchProfile({
      ...(p as PlayerState),
      birth: { ...(p?.birth ?? { nationId: 'thailand' }) },
    } as PlayerState),
    comebackPending: Boolean(p?.comebackPending),
    formerClubs: Array.isArray(p?.formerClubs) ? p.formerClubs : [],
    lostCupFinals: Array.isArray(p?.lostCupFinals) ? p.lostCupFinals : [],
    matchesWithoutGoalOrAssist: Math.max(0, Math.round(clampFinite(p?.matchesWithoutGoalOrAssist, 0, 0, 100))),
    losingStreak: Math.max(0, Math.round(clampFinite(p?.losingStreak, 0, 0, 100))),
    unbeatenStreak: Math.max(0, Math.round(clampFinite(p?.unbeatenStreak, 0, 0, 100))),
    careerMemories: Array.isArray(p?.careerMemories) ? p.careerMemories : [],
    scrapbook: Array.isArray(p?.scrapbook) ? p.scrapbook : [],
    seenPersonalStoryIds: Array.isArray(p?.seenPersonalStoryIds) ? p.seenPersonalStoryIds : [],
    seenEventHistory:
      p?.seenEventHistory && typeof p.seenEventHistory === 'object' && !Array.isArray(p.seenEventHistory)
        ? p.seenEventHistory
        : {},
    lockerRoom: p?.lockerRoom,
    contract: {
      ...p.contract,
      clubId: resolvedClubId,
      weeklyWage: Math.max(0, clampFinite(p?.contract?.weeklyWage, 200, 0, 2000000)),
      yearsRemaining: Math.max(1, Math.round(clampFinite(p?.contract?.yearsRemaining, 2, 1, 10))),
    },
  };

  const normalizedTeammates = (slot.world?.teammates ?? []).map((tm) => ({
    ...tm,
    appearance: normalizeAppearance(tm.appearance),
  }));

  const normNations = slot.world?.nations?.length ? slot.world.nations : NATIONS;
  const normSeason = Math.max(1, Math.round(clampFinite(slot.world?.season, 1, 1, 99)));
  const normSeed = slot.world?.seed || resolvedBirthSeed;

  const normalizedWorld: WorldState = {
    ...slot.world,
    seed: normSeed,
    season: normSeason,
    week: Math.min(40, Math.max(1, Math.round(clampFinite(slot.world?.week, 1, 1, 40)))),
    nations: normNations,
    clubs: normalizedClubs,
    leagues: normalizedLeagues,
    fixtures: Array.isArray(slot.world?.fixtures) ? slot.world.fixtures : [],
    transferOffers: Array.isArray(slot.world?.transferOffers) ? slot.world.transferOffers : [],
    scoutWatchlist: Array.isArray(slot.world?.scoutWatchlist) ? slot.world.scoutWatchlist : [],
    loyaltyCounterOffer: slot.world?.loyaltyCounterOffer ?? null,
    aiReport: slot.world?.aiReport ?? { recentMoves: [], lastProcessedWeek: 0 },
    prodigyRivals:
      Array.isArray(slot.world?.prodigyRivals) && slot.world.prodigyRivals.length > 0
        ? slot.world.prodigyRivals
        : generateInitialProdigyRivals({
            seed: normSeed,
            player: normalizedPlayer,
            nations: normNations,
            clubs: normalizedClubs,
          }),
    worldCohortStars:
      Array.isArray(slot.world?.worldCohortStars) && slot.world.worldCohortStars.length > 0
        ? slot.world.worldCohortStars
        : generateInitialCohortStars({
            seed: normSeed,
            nations: normNations,
            clubs: normalizedClubs,
          }),
    teamOfTheEraHistory: Array.isArray(slot.world?.teamOfTheEraHistory)
      ? slot.world.teamOfTheEraHistory
      : [],
    clubEvolution:
      slot.world?.clubEvolution && typeof slot.world.clubEvolution === 'object'
        ? slot.world.clubEvolution
        : {},
    newsFeed: Array.isArray(slot.world?.newsFeed)
      ? slot.world.newsFeed.map((item) => ({
          ...item,
          textTh:
            typeof item.textTh === 'string'
              ? enforceThaiBilateralSpacing(
                  item.textTh.replace(/ด้วยวัย\s*(\d+)\s*สัปดาห์/g, 'ด้วยวัย $1 ปี'),
                )
              : '',
          textEn:
            typeof item.textEn === 'string'
              ? item.textEn.replace(/\bat age (\d+) weeks?\b/gi, 'at age $1')
              : '',
        }))
      : [],
    teammates: normalizedTeammates,
  };

  normalizedWorld.internationalCycle =
    slot.world?.internationalCycle ??
    buildInternationalCycleState(normSeason, normalizedWorld, normalizedPlayer);
  normalizedWorld.allTimeLeaderboards = buildAllTimeLeaderboards(normalizedPlayer, normalizedWorld);

  if (!normalizedPlayer.squadRivalry) {
    normalizedPlayer.squadRivalry = syncSquadRivalry(
      normalizedPlayer,
      normalizedTeammates,
      normalizedClubs[resolvedClubId],
      `${normalizedWorld.seed}_norm`,
    );
  }
  if (!normalizedWorld.scoutWatchlist || normalizedWorld.scoutWatchlist.length === 0) {
    normalizedWorld.scoutWatchlist = computeScoutWatchlist(normalizedPlayer, normalizedWorld);
  }
  normalizedPlayer.lockerRoom = syncLockerRoomContacts(normalizedPlayer, normalizedWorld);

  const validStyles = new Set(['gegenpress', 'counter', 'tiki_taka', 'low_block', 'wing_play']);
  const normalizedManager: ManagerModeState | null = slot.managerMode
    ? enrichManagerModeState(
        {
          ...slot.managerMode,
          clubId:
            slot.managerMode.clubId && (normalizedClubs[slot.managerMode.clubId] || slot.managerMode.clubId.startsWith('nat_'))
              ? slot.managerMode.clubId
              : resolvedClubId,
          tacticalStyle: validStyles.has(slot.managerMode.tacticalStyle)
            ? slot.managerMode.tacticalStyle
            : 'gegenpress',
          seasonsManaged: Math.max(1, Math.round(clampFinite(slot.managerMode.seasonsManaged, 1, 1, 99))),
          wins: Math.max(0, Math.round(clampFinite(slot.managerMode.wins, 0, 0, 5000))),
          draws: Math.max(0, Math.round(clampFinite(slot.managerMode.draws, 0, 0, 5000))),
          losses: Math.max(0, Math.round(clampFinite(slot.managerMode.losses, 0, 0, 5000))),
          trophiesWon: Math.max(0, Math.round(clampFinite(slot.managerMode.trophiesWon, 0, 0, 500))),
          boardConfidence: clampFinite(slot.managerMode.boardConfidence, 70, 0, 100),
        },
        normalizedPlayer,
        normalizedWorld,
      )
    : null;

  return {
    ...slot,
    player: normalizedPlayer,
    managerMode: normalizedManager,
    world: normalizedWorld,
  };
}

export function loadSaveSlots(): SaveSlot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is SaveSlot => Boolean(s && typeof s === 'object' && s.player && s.world))
      .map(normalizeLoadedSlot);
  } catch {
    return [];
  }
}

export function saveGameSlot(slot: SaveSlot): SaveSlot[] {
  const existing = loadSaveSlots().filter((s) => s.slotId !== slot.slotId);
  const updated = [slot, ...existing].slice(0, 5);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      try {
        window.localStorage.setItem(
          SAVE_STORAGE_KEY,
          JSON.stringify(updated.slice(0, Math.min(2, updated.length))),
        );
      } catch {
        /* ignore storage quota failure */
      }
    }
  }
  return updated;
}

export function deleteSaveSlot(slotId: string): SaveSlot[] {
  const updated = loadSaveSlots().filter((s) => s.slotId !== slotId);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore storage failure */
    }
  }
  return updated;
}

export function loadHallOfFame(): HallOfFameEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HOF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HallOfFameEntry[]) : [];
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
    try {
      window.localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore storage failure */
    }
  }
  return updated;
}

export function updateHallOfFameManagerRecord(
  player: PlayerState,
  manager: ManagerModeState,
  world: WorldState,
): HallOfFameEntry[] {
  const existing = loadHallOfFame();
  if (existing.length === 0) return existing;
  const club = resolveFixtureClub(manager.clubId, world);
  let matched = false;
  const updated = existing.map((e) => {
    if (!matched && e.name === player.name && e.nationId === player.birth.nationId) {
      matched = true;
      return {
        ...e,
        legacyBucketCount: Math.max(
          e.legacyBucketCount ?? 0,
          Object.keys(player.legacyBucketList ?? {}).length,
        ),
        retirementStatueTier:
          player.retirementStatueTier ??
          e.retirementStatueTier ??
          computeRetirementStatueTier(player.legacyBucketList),
        managerRecord: {
          seasonsManaged: manager.seasonsManaged,
          wins: manager.wins,
          draws: manager.draws,
          losses: manager.losses,
          managerTrophiesCount: manager.managedTrophies?.length ?? manager.trophiesWon,
          licenseTier: manager.licenseTier ?? 'continental_c',
          reputation: manager.reputation ?? 48,
          managedClubName: club.name,
        },
      };
    }
    return e;
  });
  if (matched && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      /* ignore storage failure */
    }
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
