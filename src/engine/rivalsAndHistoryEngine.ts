import { enforceThaiBilateralSpacing } from '../data/i18n';
import { createRng } from './prng';
import type {
  AiProdigyRival,
  Club,
  ClubEvolutionSnapshot,
  EraLeaderboardEntry,
  Nation,
  PlayerRole,
  PlayerState,
  TacticalStyle,
  TeamOfTheEraEntry,
  WorldState,
} from './types';

const FIRST_NAMES_POOL = [
  'Lucas', 'Mateo', 'Kenji', 'Thiago', 'Noah', 'Soren', 'Rafael', 'Kieran',
  'Tariq', 'Marco', 'Min-Jun', 'Arthit', 'Enzo', 'Viktor', 'Yusuf', 'Callum',
  'Iker', 'Julian', 'Diogo', 'Bram', 'Kaito', 'Samuel', 'Diego', 'Leon',
];

const LAST_NAMES_POOL = [
  'Silva', 'Moreau', 'Nakamura', 'Vargas', 'Lindholm', 'Sterling', 'Conti',
  'Kowalski', 'Alvarez', 'Belling', 'Park', 'Charoen', 'Mendes', 'Vidal',
  'Volkov', 'Hendriks', 'Okafor', 'Benali', 'Sato', 'Keller', 'Santos', 'Costa',
];

const RIVAL_PERSONALITIES: { en: string; th: string }[] = [
  { en: 'Ice-Cold Finisher', th: 'เพชฌฆาตเลือดเย็น' },
  { en: 'Fierce Press Darling', th: 'ขวัญใจสื่อสายปะทะ' },
  { en: 'Tactical Perfectionist', th: 'จอมเนียบด้านแท็กติก' },
  { en: 'Relentless Trophy Hunter', th: 'นักล่าแชมป์ผู้ไม่รู้จักพอ' },
  { en: 'Flamboyant Wonderkid', th: 'อัจฉริยะลีลาพริ้วไหว' },
];

const TACTICAL_STYLES: TacticalStyle[] = [
  'gegenpress',
  'counter',
  'tiki_taka',
  'low_block',
  'wing_play',
];

const ALL_ROLES: PlayerRole[] = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'LB', 'RB', 'CB', 'GK'];

const MAX_ACTIVE_COHORT = 44;

function pickName(rng: ReturnType<typeof createRng>): string {
  return `${rng.pick(FIRST_NAMES_POOL)} ${rng.pick(LAST_NAMES_POOL)}`;
}

export function generateInitialProdigyRivals(params: {
  seed: string;
  player: Pick<PlayerState, 'name' | 'age' | 'primaryRole' | 'birth'>;
  nations: Nation[];
  clubs: Record<string, Club>;
}): AiProdigyRival[] {
  const { seed, player, nations, clubs } = params;
  const rng = createRng(`PRODIGY_RIVALS::${seed}`);
  const clubValues = Object.values(clubs).filter((c) => c.tier >= 1 && c.tier <= 3);
  const rivals: AiProdigyRival[] = [];

  for (let i = 0; i < 2; i++) {
    const pickNation =
      i === 0
        ? nations.find((n) => n.id === player.birth.nationId) ?? rng.pick(nations)
        : rng.pick(nations.filter((n) => n.regionTier <= 2));
    const nationClubs = clubValues.filter((c) => c.nationId === pickNation.id);
    const homeClub =
      (nationClubs.length > 0 ? rng.pick(nationClubs) : rng.pick(clubValues)) ??
      Object.values(clubs)[0]!;
    const role: PlayerRole =
      i === 0
        ? player.primaryRole
        : rng.pick(['ST', 'LW', 'CAM', 'CM', 'CB'] as PlayerRole[]);
    const personality = RIVAL_PERSONALITIES[(i + rng.int(0, 4)) % RIVAL_PERSONALITIES.length]!;
    const age = Math.max(17, Math.min(20, player.age + rng.int(-1, 1)));
    const startOvr = Math.min(73, Math.max(60, 63 + rng.int(0, 6)));
    const potential = Math.min(96, Math.max(85, 86 + rng.int(0, 9)));
    const rivalName = pickName(rng);

    rivals.push({
      id: `rival_${i + 1}`,
      name: rivalName === player.name ? `${rivalName} Jr.` : rivalName,
      nationId: pickNation.id,
      primaryRole: role,
      age,
      ovr: startOvr,
      potential,
      personalityEn: personality.en,
      personalityTh: enforceThaiBilateralSpacing(personality.th),
      preferredFoot: rng.pick(['right', 'left', 'both']),
      currentClubId: homeClub.id,
      transferHistory: [],
      seasonGoals: 0,
      seasonAssists: 0,
      seasonApps: 0,
      seasonAvgRating: 6.7,
      careerGoals: 0,
      careerAssists: 0,
      careerApps: 0,
      goldenBallWins: 0,
      trophiesCount: 0,
      form: 6.8,
      injuryWeeksRemaining: 0,
      appearance: {
        skinTone: rng.int(0, 11),
        hairStyle: rng.int(0, 28),
        hairColor: rng.int(0, 32),
        facialHair: rng.int(0, 6),
        eyebrowStyle: rng.int(0, 7),
        eyeShape: rng.int(0, 7),
        eyeColor: rng.int(0, 10),
        faceShape: rng.int(0, 7),
        marking: 0,
        accessory: 0,
        kitStyle: 0,
      },
    });
  }

  return rivals;
}

export function generateInitialCohortStars(params: {
  seed: string;
  nations: Nation[];
  clubs: Record<string, Club>;
}): EraLeaderboardEntry[] {
  const { seed, nations, clubs } = params;
  const rng = createRng(`COHORT_INIT::${seed}`);
  const tier1Clubs = Object.values(clubs).filter((c) => c.tier === 1);
  const poolClubs = tier1Clubs.length > 0 ? tier1Clubs : Object.values(clubs);
  const cohort: EraLeaderboardEntry[] = [];

  for (let i = 0; i < 32; i++) {
    const club = rng.pick(poolClubs);
    const nation =
      rng.chance(60)
        ? nations.find((n) => n.id === club.nationId) ?? rng.pick(nations)
        : rng.pick(nations.filter((n) => n.regionTier <= 2));
    const role = ALL_ROLES[i % ALL_ROLES.length]!;
    const age = rng.int(18, 32);
    const potential = rng.int(80, 95);
    const peakAgeFactor = age >= 25 && age <= 29 ? 1 : age < 25 ? 0.85 : 0.92;
    const ovr = Math.min(potential, Math.max(70, Math.round(potential * peakAgeFactor - rng.int(0, 6))));
    const yearsActive = Math.max(1, age - 17);
    const isForward = role === 'ST' || role === 'LW' || role === 'RW' || role === 'CAM';
    const careerGoals = isForward ? yearsActive * rng.int(10, 24) : yearsActive * rng.int(1, 6);
    const careerAssists = role === 'GK' ? 0 : yearsActive * rng.int(4, 12);

    cohort.push({
      id: `star_gen1_${i}`,
      name: pickName(rng),
      nationId: nation.id,
      clubId: club.id,
      clubName: club.name,
      primaryRole: role,
      age,
      ovr,
      potential,
      careerGoals,
      careerAssists,
      careerApps: yearsActive * rng.int(24, 38),
      trophiesCount: yearsActive >= 4 ? rng.int(0, Math.floor(yearsActive / 2)) : 0,
      nationalCaps: age >= 21 ? rng.int(4, yearsActive * 7) : rng.int(0, 6),
      goldenBallWins: ovr >= 90 && age >= 26 ? rng.int(0, 1) : 0,
      bestSeasonGoals: isForward ? rng.int(18, 34) : rng.int(3, 12),
      longestScoringStreak: isForward ? rng.int(3, 7) : rng.int(1, 3),
    });
  }

  return cohort;
}

export function buildAllTimeLeaderboards(
  player: PlayerState,
  world: Pick<WorldState, 'clubs' | 'prodigyRivals' | 'worldCohortStars' | 'allTimeLeaderboards'>,
): NonNullable<WorldState['allTimeLeaderboards']> {
  const playerClub = world.clubs[player.contract.clubId];
  const playerEntry: EraLeaderboardEntry = {
    id: 'user_player',
    name: player.name,
    nationId: player.birth.nationId,
    clubId: player.contract.clubId,
    clubName: playerClub?.name ?? 'Club',
    primaryRole: player.primaryRole,
    age: player.age,
    ovr: player.ovr,
    potential: player.birth.hiddenPotentialCeiling,
    careerGoals: player.careerGoals,
    careerAssists: player.careerAssists,
    careerApps: player.careerAppearances,
    trophiesCount: player.trophiesWon.length,
    nationalCaps: player.nationalCaps,
    goldenBallWins: player.awardsWon.filter((a) => a.awardId === 'world_best').length,
    bestSeasonGoals: player.bestSeasonGoals ?? player.seasonGoals,
    longestScoringStreak: player.bestScoringStreak ?? 0,
    isPlayer: true,
    retired: player.retired,
  };

  const rivalEntries: EraLeaderboardEntry[] = (world.prodigyRivals ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    nationId: r.nationId,
    clubId: r.currentClubId,
    clubName: world.clubs[r.currentClubId]?.name ?? 'Club',
    primaryRole: r.primaryRole,
    age: r.age,
    ovr: r.ovr,
    potential: r.potential,
    careerGoals: r.careerGoals,
    careerAssists: r.careerAssists,
    careerApps: r.careerApps,
    trophiesCount: r.trophiesCount,
    nationalCaps: Math.min(140, Math.round(r.careerApps * 0.18)),
    goldenBallWins: r.goldenBallWins,
    bestSeasonGoals: Math.max(r.seasonGoals, Math.round(r.careerGoals * 0.18)),
    longestScoringStreak: r.primaryRole === 'ST' || r.primaryRole === 'LW' ? 5 : 2,
    isRival: true,
    retired: r.retired,
  }));

  const existingHistorical: EraLeaderboardEntry[] = [
    ...(world.allTimeLeaderboards?.goals ?? []),
    ...(world.allTimeLeaderboards?.assists ?? []),
    ...(world.allTimeLeaderboards?.trophies ?? []),
  ];

  const mergedById = new Map<string, EraLeaderboardEntry>();
  for (const e of [...existingHistorical, ...(world.worldCohortStars ?? []), ...rivalEntries, playerEntry]) {
    const prev = mergedById.get(e.id);
    if (!prev || e.careerApps >= prev.careerApps || e.isPlayer || e.isRival) {
      mergedById.set(e.id, e);
    }
  }
  const all = Array.from(mergedById.values());

  const topSort = (fn: (x: EraLeaderboardEntry) => number) =>
    [...all].sort((a, b) => fn(b) - fn(a)).slice(0, 10);

  return {
    goals: topSort((x) => x.careerGoals),
    assists: topSort((x) => x.careerAssists),
    appearances: topSort((x) => x.careerApps),
    trophies: topSort((x) => x.trophiesCount),
    nationalCaps: topSort((x) => x.nationalCaps),
    goldenBalls: topSort((x) => x.goldenBallWins),
    bestSingleSeasons: topSort((x) => x.bestSeasonGoals),
  };
}

export function stepRivalsWeekly(
  world: WorldState,
  player: PlayerState,
  weeksElapsed: number,
): {
  rivals: AiProdigyRival[];
  newsItems: { id: string; week: number; season: number; textEn: string; textTh: string }[];
} {
  const rivals = (world.prodigyRivals ?? []).map((r) => ({ ...r, transferHistory: [...r.transferHistory] }));
  const newsItems: { id: string; week: number; season: number; textEn: string; textTh: string }[] = [];
  if (rivals.length === 0) return { rivals, newsItems };

  const rng = createRng(`RIVAL_WK::${world.seed}::${world.season}::${world.week}`);
  for (const r of rivals) {
    if (r.retired) continue;
    for (let w = 0; w < weeksElapsed; w++) {
      if (r.injuryWeeksRemaining > 0) {
        r.injuryWeeksRemaining -= 1;
        continue;
      }
      if (rng.chance(3)) {
        r.injuryWeeksRemaining = rng.int(1, 3);
        continue;
      }
      const apps = 1;
      const club = world.clubs[r.currentClubId];
      const clubBoost = club ? (4 - Math.min(3, club.tier)) * 0.08 : 0.1;
      const isAtt = r.primaryRole === 'ST' || r.primaryRole === 'LW' || r.primaryRole === 'RW' || r.primaryRole === 'CAM';
      const goalChance = isAtt ? 38 + (r.ovr - 65) + clubBoost * 20 : 12 + (r.ovr - 70);
      const assistChance = r.primaryRole === 'GK' ? 1 : 22 + (r.ovr - 65);
      const goalsScored = rng.chance(Math.min(78, Math.max(8, goalChance))) ? (rng.chance(18) ? 2 : 1) : 0;
      const assistsMade = rng.chance(Math.min(55, Math.max(2, assistChance))) ? 1 : 0;

      r.seasonApps += apps;
      r.careerApps += apps;
      r.seasonGoals += goalsScored;
      r.careerGoals += goalsScored;
      r.seasonAssists += assistsMade;
      r.careerAssists += assistsMade;
      const swing = (rng.int(-3, 4) * 0.1) + (goalsScored > 0 ? 0.3 : 0);
      r.form = Number(Math.max(5.8, Math.min(9.4, r.form + swing)).toFixed(1));
      r.seasonAvgRating = Number(((r.seasonAvgRating * 0.85) + r.form * 0.15).toFixed(2));
    }

    if (r.seasonGoals >= 15 && rng.chance(12) && newsItems.length === 0) {
      const clubName = world.clubs[r.currentClubId]?.name ?? 'Club';
      newsItems.push({
        id: `news_rival_${world.season}_${world.week}_${r.id}`,
        season: world.season,
        week: world.week,
        textEn: `RIVAL WATCH: ${r.name} (${clubName}) moves to ${r.seasonGoals} goals — challenging ${player.name} in the Golden Boot race!`,
        textTh: enforceThaiBilateralSpacing(
          `จับตาคู่แข่งตลอดกาล: ${r.name} (${clubName}) ยิงเพิ่มเป็น ${r.seasonGoals} ประตู กดดัน ${player.name} ในตารางดาวซัลโว`,
        ),
      });
    }
  }

  return { rivals, newsItems };
}

export function evolveLivingWorldSeason(
  player: PlayerState,
  world: WorldState,
): {
  clubs: Record<string, Club>;
  prodigyRivals: AiProdigyRival[];
  worldCohortStars: EraLeaderboardEntry[];
  clubEvolution: Record<string, ClubEvolutionSnapshot>;
  teamOfTheEraHistory: TeamOfTheEraEntry[];
  allTimeLeaderboards: NonNullable<WorldState['allTimeLeaderboards']>;
  newsItems: { id: string; week: number; season: number; textEn: string; textTh: string }[];
} {
  const rng = createRng(`LIVING_WORLD_S::${world.seed}::${world.season}`);
  const clubs: Record<string, Club> = { ...world.clubs };
  const clubEvolution: Record<string, ClubEvolutionSnapshot> = { ...(world.clubEvolution ?? {}) };
  const newsItems: { id: string; week: number; season: number; textEn: string; textTh: string }[] = [];

  // 1. Club sporting/financial evolution & AI manager hiring/sacking
  for (const league of world.leagues) {
    const sorted = [...league.standings].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst));
    sorted.forEach((row, idx) => {
      const c = clubs[row.clubId];
      if (!c) return;
      const updated = { ...c };
      const snap: ClubEvolutionSnapshot = clubEvolution[c.id] ?? {
        clubId: c.id,
        wealthMomentum: 0,
        titlesWon: 0,
        promotions: 0,
        relegations: 0,
        managerName: c.managerName,
        tacticalStyle: c.tacticalStyle,
        managerPatience: c.managerPatience,
        lastManagerChangeSeason: 1,
      };

      const topFinish = idx < 3;
      const bottomFinish = sorted.length >= 6 && idx >= sorted.length - 3;

      if (idx === 0) {
        snap.titlesWon += 1;
        snap.wealthMomentum = Math.min(20, snap.wealthMomentum + 3);
        updated.reputation = Math.min(98, updated.reputation + 1);
        updated.budget = Math.round(updated.budget * 1.06);
      } else if (topFinish) {
        snap.wealthMomentum = Math.min(20, snap.wealthMomentum + 1);
        updated.attackRating = Math.min(94, updated.attackRating + (rng.chance(40) ? 1 : 0));
      } else if (bottomFinish) {
        snap.wealthMomentum = Math.max(-20, snap.wealthMomentum - 2);
        updated.budget = Math.max(80000, Math.round(updated.budget * 0.96));
        if (rng.chance(45) && world.season - snap.lastManagerChangeSeason >= 1) {
          const newMgr = `Mgr. ${rng.pick(LAST_NAMES_POOL)}`;
          const newStyle = rng.pick(TACTICAL_STYLES);
          updated.managerName = newMgr;
          updated.tacticalStyle = newStyle;
          updated.managerPatience = rng.int(35, 80);
          snap.managerName = newMgr;
          snap.tacticalStyle = newStyle;
          snap.managerPatience = updated.managerPatience;
          snap.lastManagerChangeSeason = world.season;

          if (c.id === player.contract.clubId) {
            newsItems.push({
              id: `mgr_change_${world.season}_${c.id}`,
              season: world.season,
              week: 40,
              textEn: `CLUB SHAKE-UP: ${c.name} appointed ${newMgr} (${newStyle.replace('_', ' ')}), reshaping tactical selection!`,
              textTh: enforceThaiBilateralSpacing(
                `เปลี่ยนกุนซือสโมสร: ${c.nameTh ?? c.name} แต่งตั้ง ${newMgr} เข้ามาคุมทัพพร้อมแผนแท็กติกใหม่`,
              ),
            });
          }
        }
      }

      clubs[c.id] = updated;
      clubEvolution[c.id] = snap;
    });
  }

  // 2. Evolve Lifelong Prodigy Rivals (growth, transfers to bigger clubs, golden ball race, aging/retirement)
  const tier1And2Clubs = Object.values(clubs).filter((c) => c.tier >= 1 && c.tier <= 2);
  const prodigyRivals = (world.prodigyRivals ?? []).map((r) => {
    const next = { ...r, transferHistory: [...r.transferHistory] };
    next.age += 1;
    if (next.age >= 36 && rng.chance(45)) {
      next.retired = true;
    } else if (!next.retired) {
      if (next.age <= 24) {
        next.ovr = Math.min(next.potential, next.ovr + rng.int(2, 4));
      } else if (next.age <= 29) {
        next.ovr = Math.min(next.potential, next.ovr + rng.int(0, 1));
      } else if (next.age >= 31) {
        next.ovr = Math.max(66, next.ovr - rng.int(1, 2));
      }

      const curClub = clubs[next.currentClubId];
      if (curClub && next.ovr >= curClub.reputation + 6 && rng.chance(55)) {
        const betterClubs = tier1And2Clubs.filter((c) => c.reputation >= Math.min(92, next.ovr - 2));
        const dest = rng.pick(betterClubs.length > 0 ? betterClubs : tier1And2Clubs);
        if (dest && dest.id !== curClub.id) {
          const fee = Math.round(next.ovr * 850000);
          next.transferHistory.push({
            season: world.season,
            fromClubId: curClub.id,
            toClubId: dest.id,
            fee,
          });
          next.currentClubId = dest.id;
          newsItems.push({
            id: `rival_tx_${world.season}_${next.id}`,
            season: world.season,
            week: 40,
            textEn: `RIVAL TRANSFER: Prodigy ${next.name} (${next.ovr} OVR) completed a marquee switch to ${dest.name}!`,
            textTh: enforceThaiBilateralSpacing(
              `ดีลใหญ่คู่แข่งร่วมรุ่น: ${next.name} (OVR ${next.ovr}) ย้ายซบ ${dest.nameTh ?? dest.name} เพื่อล่าถ้วยแชมป์`,
            ),
          });
        }
      }

      if (curClub && curClub.reputation >= 80 && rng.chance(32)) {
        next.trophiesCount += 1;
      }
      if (next.ovr >= 88 && next.seasonGoals >= 20 && rng.chance(35)) {
        next.goldenBallWins += 1;
      }
    }

    next.seasonGoals = 0;
    next.seasonAssists = 0;
    next.seasonApps = 0;
    return next;
  });

  // 3. Bounded Multi-Generation Cohort Lifecycle (handles 30+ seasons cleanly without memory bloat!)
  const survivingCohort: EraLeaderboardEntry[] = [];
  for (const star of world.worldCohortStars ?? []) {
    const nextAge = star.age + 1;
    const retires = nextAge >= 38 || (nextAge >= 34 && rng.chance(40));
    if (retires) continue;

    let nextOvr = star.ovr;
    if (nextAge <= 24) {
      nextOvr = Math.min(star.potential, star.ovr + rng.int(1, 3));
    } else if (nextAge >= 31) {
      nextOvr = Math.max(66, star.ovr - rng.int(1, 3));
    }

    const isForward = star.primaryRole === 'ST' || star.primaryRole === 'LW' || star.primaryRole === 'RW' || star.primaryRole === 'CAM';
    const seasonGoals = isForward ? rng.int(10, 28) : rng.int(0, 6);
    const seasonAssists = star.primaryRole === 'GK' ? 0 : rng.int(3, 14);
    const starClub = clubs[star.clubId];
    const trophyGain = (starClub?.reputation ?? 70) >= 82 && rng.chance(30) ? 1 : 0;

    survivingCohort.push({
      ...star,
      age: nextAge,
      ovr: nextOvr,
      careerGoals: star.careerGoals + seasonGoals,
      careerAssists: star.careerAssists + seasonAssists,
      careerApps: star.careerApps + rng.int(26, 38),
      trophiesCount: star.trophiesCount + trophyGain,
      nationalCaps: Math.min(180, star.nationalCaps + rng.int(2, 8)),
      bestSeasonGoals: Math.max(star.bestSeasonGoals, seasonGoals),
    });
  }

  // Spawn fresh wonderkids to replace retired veterans, bounded strictly at MAX_ACTIVE_COHORT
  const neededWonderkids = Math.max(0, MAX_ACTIVE_COHORT - survivingCohort.length);
  const poolClubs = tier1And2Clubs.length > 0 ? tier1And2Clubs : Object.values(clubs);
  for (let i = 0; i < neededWonderkids; i++) {
    const club = rng.pick(poolClubs);
    const nation = rng.pick(world.nations);
    const role = rng.pick(ALL_ROLES);
    const potential = rng.int(82, 96);
    survivingCohort.push({
      id: `star_s${world.season}_${i}_${rng.int(100, 999)}`,
      name: pickName(rng),
      nationId: nation.id,
      clubId: club.id,
      clubName: club.name,
      primaryRole: role,
      age: rng.int(17, 20),
      ovr: rng.int(65, 75),
      potential,
      careerGoals: rng.int(2, 10),
      careerAssists: rng.int(1, 6),
      careerApps: rng.int(10, 25),
      trophiesCount: 0,
      nationalCaps: rng.int(0, 4),
      goldenBallWins: 0,
      bestSeasonGoals: rng.int(4, 12),
      longestScoringStreak: rng.int(1, 4),
    });
  }

  const trimmedCohort = survivingCohort
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, MAX_ACTIVE_COHORT);

  const allTimeLeaderboards = buildAllTimeLeaderboards(player, {
    clubs,
    prodigyRivals,
    worldCohortStars: trimmedCohort,
    allTimeLeaderboards: world.allTimeLeaderboards,
  });

  // 4. Every 4 seasons (World Championship Era end), crown a Team of the Era!
  const teamOfTheEraHistory = [...(world.teamOfTheEraHistory ?? [])];
  if (world.season % 4 === 0) {
    const eraIndex = Math.floor(world.season / 4);
    const candidates = [
      ...trimmedCohort,
      ...prodigyRivals.map((r) => ({
        id: r.id,
        name: r.name,
        nationId: r.nationId,
        clubId: r.currentClubId,
        clubName: clubs[r.currentClubId]?.name ?? 'Club',
        primaryRole: r.primaryRole,
        age: r.age,
        ovr: r.ovr,
        potential: r.potential,
        careerGoals: r.careerGoals,
        careerAssists: r.careerAssists,
        careerApps: r.careerApps,
        trophiesCount: r.trophiesCount,
        nationalCaps: 40,
        goldenBallWins: r.goldenBallWins,
        bestSeasonGoals: r.seasonGoals,
        longestScoringStreak: 4,
        isPlayer: false,
      })),
      {
        id: 'user_player',
        name: player.name,
        nationId: player.birth.nationId,
        clubId: player.contract.clubId,
        clubName: clubs[player.contract.clubId]?.name ?? 'Club',
        primaryRole: player.primaryRole,
        age: player.age,
        ovr: player.ovr,
        potential: player.birth.hiddenPotentialCeiling,
        careerGoals: player.careerGoals,
        careerAssists: player.careerAssists,
        careerApps: player.careerAppearances,
        trophiesCount: player.trophiesWon.length,
        nationalCaps: player.nationalCaps,
        goldenBallWins: 0,
        bestSeasonGoals: player.bestSeasonGoals ?? 0,
        longestScoringStreak: 0,
        isPlayer: true,
      },
    ];
    const xiRoles: PlayerRole[] = ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'ST', 'RW'];
    const usedIds = new Set<string>();
    const xi = xiRoles.map((role) => {
      const match =
        candidates
          .filter((c) => !usedIds.has(c.id) && c.primaryRole === role)
          .sort((a, b) => b.ovr - a.ovr)[0] ??
        candidates.filter((c) => !usedIds.has(c.id)).sort((a, b) => b.ovr - a.ovr)[0]!;
      usedIds.add(match.id);
      return {
        role,
        name: match.name,
        nationId: match.nationId,
        clubName: match.clubName,
        ovr: match.ovr,
        isPlayer: match.isPlayer,
      };
    });
    const wcEntry = world.internationalCycle?.worldCupWinnersHistory.slice(-1)[0];
    const bestStar = [...xi].sort((a, b) => b.ovr - a.ovr)[0];
    teamOfTheEraHistory.push({
      eraIndex,
      seasonRangeLabel: `S${Math.max(1, world.season - 3)}-S${world.season}`,
      worldChampionNationId: wcEntry?.winnerNationId ?? 'bra',
      bestPlayerName: bestStar?.name ?? player.name,
      xi,
    });
  }

  return {
    clubs,
    prodigyRivals,
    worldCohortStars: trimmedCohort,
    clubEvolution,
    teamOfTheEraHistory: teamOfTheEraHistory.slice(-15),
    allTimeLeaderboards,
    newsItems,
  };
}
