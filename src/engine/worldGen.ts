import { AGENTS, NATIONS } from '../data/worldCatalog';
import { createRng } from './prng';
import type {
  AppearanceConfig,
  Attributes,
  BirthDestiny,
  BodyBuild,
  Club,
  FamilyWealth,
  Fixture,
  Gender,
  League,
  Nation,
  PlayerRole,
  PlayerState,
  PositionGroup,
  PreferredFoot,
  TacticalStyle,
  WorldState,
} from './types';

export const ROLE_TO_GROUP: Record<PlayerRole, PositionGroup> = {
  ST: 'FWD',
  LW: 'FWD',
  RW: 'FWD',
  CAM: 'AM',
  CM: 'CM',
  CDM: 'DM',
  LB: 'DEF',
  RB: 'DEF',
  CB: 'DEF',
  GK: 'GK',
};

export const GROUP_DEFAULT_ROLE: Record<PositionGroup, PlayerRole> = {
  FWD: 'ST',
  AM: 'CAM',
  CM: 'CM',
  DM: 'CDM',
  DEF: 'CB',
  GK: 'GK',
};

const CLUB_PREFIXES: Record<Nation['namingStyle'], string[]> = {
  latin: ['Atletico', 'Real', 'Sporting', 'SC', 'Flamengo', 'Estrela', 'Cruzeiro', 'Uniao'],
  british: ['AFC', 'FC', 'United', 'Athletic', 'Rovers', 'Wanderers', 'Albion', 'Town'],
  iberian: ['Real', 'CD', 'Atletico', 'Racing', 'Deportivo', 'Club', 'Union', 'Estudiantes'],
  east_asian: ['FC', 'United', 'SC', 'Dragons', 'Phoenix', 'Tigers', 'Suns', 'Spirits'],
  thai: ['Bangkok', 'Buriram', 'Chiangmai', 'Chonburi', 'Ratchaburi', 'Siam', 'Korat', 'Phuket'],
  african: ['Raja', 'Enyimba', 'Kano', 'Atlas', 'Lions', 'Eagles', 'Stars', 'Harambee'],
  nordic: ['BK', 'IF', 'FK', 'Viking', 'Aurora', 'Fjord', 'Nord', 'Valur'],
};

const CLUB_SUFFIXES = [
  'United',
  'City',
  'Athletic',
  'Rovers',
  'SC',
  'FC',
  'Wanderers',
  'Dynamo',
  'Olympique',
  'Titans',
  'Mariners',
  'Rangers',
];

const FIRST_NAMES_M = [
  'Mateo',
  'Lucas',
  'Kaito',
  'Arthit',
  'Liam',
  'Noah',
  'Tariq',
  'Soren',
  'Gabriel',
  'Min-Jun',
  'Chidi',
  'Diego',
  'Kittipong',
  'Hugo',
];

const FIRST_NAMES_F = [
  'Sofia',
  'Maya',
  'Hana',
  'Kanya',
  'Chloe',
  'Freja',
  'Amina',
  'Elena',
  'Nadia',
  'Yuna',
  'Isabella',
  'Pimchanok',
  'Clara',
  'Zara',
];

const LAST_NAMES = [
  'Silva',
  'Tanaka',
  'Srisai',
  'Walker',
  'Fernandez',
  'Diallo',
  'Lindqvist',
  'Kim',
  'Moreau',
  'Bello',
  'Rossi',
  'Muller',
  'Chaiyaporn',
  'Ndiaye',
];

const CLUB_COLORS: [string, string, string][] = [
  ['#dc2626', '#f8fafc', '#facc15'],
  ['#1d4ed8', '#f8fafc', '#38bdf8'],
  ['#15803d', '#f8fafc', '#eab308'],
  ['#7c3aed', '#f8fafc', '#c4b5fd'],
  ['#ea580c', '#111827', '#fde047'],
  ['#0f172a', '#eab308', '#f8fafc'],
  ['#be123c', '#38bdf8', '#f8fafc'],
  ['#0d9488', '#0f172a', '#99f6e4'],
];

const TACTICS: TacticalStyle[] = [
  'gegenpress',
  'counter',
  'tiki_taka',
  'low_block',
  'wing_play',
];

export function rollBirthDestiny(seed: string): BirthDestiny {
  const rng = createRng(`BIRTH::${seed}`);

  // Weighted nation selection representing realistic global distribution ("1 in 8 billion")
  const nation = rng.weightedPick(
    NATIONS.map((n) => ({
      item: n,
      weight: n.regionTier === 1 ? 24 : n.regionTier === 2 ? 28 : n.regionTier === 3 ? 28 : 20,
    })),
  );

  const familyWealth = rng.weightedPick<FamilyWealth>([
    { item: 'destitute', weight: 28 },
    { item: 'working', weight: 38 },
    { item: 'middle', weight: 24 },
    { item: 'wealthy', weight: 10 },
  ]);

  const build = rng.weightedPick<BodyBuild>([
    { item: 'lean', weight: 28 },
    { item: 'athletic', weight: 38 },
    { item: 'stocky', weight: 20 },
    { item: 'towering', weight: 14 },
  ]);

  const heightCm =
    build === 'lean'
      ? rng.int(164, 178)
      : build === 'athletic'
        ? rng.int(172, 184)
        : build === 'stocky'
          ? rng.int(168, 181)
          : rng.int(185, 198);

  const foot = rng.weightedPick<PreferredFoot>([
    { item: 'right', weight: 69 },
    { item: 'left', weight: 24 },
    { item: 'both', weight: 7 },
  ]);

  const naturalAffinities: Record<PositionGroup, number> = {
    FWD: rng.int(45, 95),
    AM: rng.int(45, 95),
    CM: rng.int(45, 95),
    DM: rng.int(45, 95),
    DEF: rng.int(45, 95),
    GK: rng.int(35, 92),
  };

  const injuryProneness = rng.int(15, 78);
  const tierPotentialBias =
    nation.regionTier === 1 ? 4 : nation.regionTier === 2 ? 2 : nation.regionTier === 3 ? 0 : -2;
  const hiddenPotentialCeiling = Math.min(
    99,
    Math.max(62, rng.int(68, 96) + tierPotentialBias),
  );
  const gritBonus =
    familyWealth === 'destitute'
      ? rng.int(7, 12)
      : familyWealth === 'working'
        ? rng.int(4, 9)
        : familyWealth === 'middle'
          ? rng.int(1, 5)
          : rng.int(0, 3);

  const startingFunding =
    familyWealth === 'destitute'
      ? rng.int(80, 260)
      : familyWealth === 'working'
        ? rng.int(350, 950)
        : familyWealth === 'middle'
          ? rng.int(1500, 3800)
          : rng.int(6500, 18000);

  const familyObligationWeekly =
    familyWealth === 'destitute'
      ? 45
      : familyWealth === 'working'
        ? 25
        : familyWealth === 'middle'
          ? 0
          : 0;

  const academyAccessBoost =
    Math.round(nation.academyInfrastructure * 0.15) +
    (familyWealth === 'wealthy' ? 8 : familyWealth === 'middle' ? 3 : 0);

  const narrativeTag =
    familyWealth === 'destitute'
      ? 'street_survivor'
      : nation.regionTier >= 3 && familyWealth !== 'wealthy'
        ? 'rural_dreamer'
        : familyWealth === 'wealthy'
          ? 'academy_heir'
          : 'working_grit';

  return {
    seed,
    nationId: nation.id,
    regionTier: nation.regionTier,
    familyWealth,
    familyObligationWeekly,
    familyDebtOrSupport: startingFunding,
    heightCm,
    build,
    foot,
    naturalAffinities,
    injuryProneness,
    hiddenPotentialCeiling,
    gritBonus,
    startingFunding,
    academyAccessBoost,
    narrativeTag,
  };
}

export function buildStartingAttributes(
  birth: BirthDestiny,
  position: PositionGroup,
  seed: string,
): Attributes {
  const rng = createRng(`ATTR::${seed}::${position}`);
  const affinity = birth.naturalAffinities[position];
  const base = Math.round(38 + (affinity - 50) * 0.16 + birth.academyAccessBoost * 0.25);

  const rollStat = (bonus: number) =>
    Math.min(72, Math.max(26, base + bonus + rng.int(-4, 5)));

  const buildSpeedBonus = birth.build === 'lean' ? 6 : birth.build === 'towering' ? -4 : 2;
  const buildStrengthBonus =
    birth.build === 'stocky' ? 8 : birth.build === 'towering' ? 7 : birth.build === 'lean' ? -4 : 2;
  const buildHeadingBonus = birth.build === 'towering' ? 10 : birth.build === 'stocky' ? 4 : -2;

  const isFwd = position === 'FWD';
  const isAm = position === 'AM';
  const isCm = position === 'CM';
  const isDm = position === 'DM';
  const isDef = position === 'DEF';
  const isGk = position === 'GK';

  return {
    acceleration: rollStat((isFwd || isAm ? 8 : isGk ? -4 : 2) + buildSpeedBonus),
    sprintSpeed: rollStat((isFwd || isDef ? 7 : isGk ? -5 : 2) + buildSpeedBonus),
    finishing: rollStat(isFwd ? 14 : isAm ? 7 : isCm ? 2 : -10),
    shotPower: rollStat((isFwd || isAm ? 9 : isDm ? 5 : -2) + Math.floor(buildStrengthBonus / 2)),
    longShots: rollStat(isAm || isCm ? 8 : isFwd ? 5 : -6),
    shortPassing: rollStat(isCm || isAm || isDm ? 12 : isGk ? 2 : 4),
    vision: rollStat(isAm || isCm ? 12 : isDm ? 7 : 1),
    crossing: rollStat(isAm || isDef ? 6 : isFwd ? 3 : -4),
    dribbling: rollStat(isFwd || isAm ? 11 : isCm ? 7 : -6),
    ballControl: rollStat(isFwd || isAm || isCm ? 10 : 2),
    tackling: rollStat(isDef || isDm ? 13 : isCm ? 5 : -12),
    marking: rollStat(isDef || isDm ? 12 : isCm ? 4 : -12),
    heading: rollStat((isDef || isFwd ? 7 : 0) + buildHeadingBonus),
    stamina: rollStat((isCm || isDm ? 10 : 4) + Math.floor(birth.gritBonus / 2)),
    strength: rollStat((isDef || isDm ? 6 : 0) + buildStrengthBonus),
    agility: rollStat((isFwd || isAm || isGk ? 7 : 2) + buildSpeedBonus),
    composure: rollStat(4 + Math.floor(birth.gritBonus / 2)),
    workRate: rollStat(6 + birth.gritBonus),
    positioning: rollStat(isFwd || isDef || isGk ? 9 : 5),
    reflexes: rollStat(isGk ? 20 : -18),
    handling: rollStat(isGk ? 19 : -19),
    distribution: rollStat(isGk ? 15 : -12),
  };
}

export function calculateOvr(attrs: Attributes, role: PlayerRole): number {
  const group = ROLE_TO_GROUP[role];
  let weights: [keyof Attributes, number][];

  if (group === 'GK') {
    weights = [
      ['reflexes', 0.28],
      ['handling', 0.25],
      ['positioning', 0.2],
      ['distribution', 0.14],
      ['agility', 0.08],
      ['composure', 0.05],
    ];
  } else if (group === 'DEF') {
    weights = [
      ['tackling', 0.2],
      ['marking', 0.19],
      ['positioning', 0.14],
      ['heading', 0.12],
      ['strength', 0.11],
      ['sprintSpeed', 0.1],
      ['shortPassing', 0.08],
      ['stamina', 0.06],
    ];
  } else if (group === 'DM') {
    weights = [
      ['tackling', 0.17],
      ['marking', 0.15],
      ['shortPassing', 0.16],
      ['stamina', 0.14],
      ['positioning', 0.13],
      ['workRate', 0.1],
      ['strength', 0.08],
      ['vision', 0.07],
    ];
  } else if (group === 'CM') {
    weights = [
      ['shortPassing', 0.2],
      ['vision', 0.17],
      ['ballControl', 0.14],
      ['stamina', 0.13],
      ['dribbling', 0.1],
      ['workRate', 0.1],
      ['longShots', 0.08],
      ['tackling', 0.08],
    ];
  } else if (group === 'AM') {
    weights = [
      ['vision', 0.18],
      ['dribbling', 0.17],
      ['shortPassing', 0.16],
      ['ballControl', 0.14],
      ['finishing', 0.12],
      ['longShots', 0.1],
      ['acceleration', 0.07],
      ['composure', 0.06],
    ];
  } else {
    weights = [
      ['finishing', 0.24],
      ['positioning', 0.14],
      ['shotPower', 0.12],
      ['dribbling', 0.12],
      ['acceleration', 0.11],
      ['sprintSpeed', 0.1],
      ['ballControl', 0.09],
      ['heading', 0.08],
    ];
  }

  const total = weights.reduce((sum, [key, w]) => sum + attrs[key] * w, 0);
  return Math.round(total);
}

function createRandomAppearance(rng: ReturnType<typeof createRng>, gender: Gender): AppearanceConfig {
  return {
    skinTone: rng.int(0, 7),
    hairStyle: rng.int(0, 17),
    hairColor: rng.int(0, 31),
    facialHair: gender === 'male' ? rng.int(0, 7) : 0,
    eyebrowStyle: rng.int(0, 5),
    eyeShape: rng.int(0, 5),
    eyeColor: rng.int(0, 9),
    faceShape: rng.int(0, 4),
    marking: rng.chance(0.25) ? rng.int(1, 5) : 0,
    accessory: rng.chance(0.25) ? rng.int(1, 5) : 0,
    kitStyle: rng.int(0, 4),
  };
}

export function rollRandomAppearance(seed: string, gender: Gender): AppearanceConfig {
  const rng = createRng(`APP::${seed}::${gender}`);
  return createRandomAppearance(rng, gender);
}

export function generateWorldUniverse(
  seed: string,
  gender: Gender,
  birth: BirthDestiny,
): WorldState {
  const rng = createRng(`WORLD::${seed}::${gender}`);
  const clubs: Record<string, Club> = {};
  const leagues: League[] = [];
  const homeNation = NATIONS.find((n) => n.id === birth.nationId) ?? NATIONS[0]!;

  // Create Grassroots / Youth Street League in Home Nation (Tier 0)
  const grassrootsId = `lg_${homeNation.id}_t0`;
  const grassrootsClubIds: string[] = [];
  for (let i = 0; i < 8; i++) {
    const cId = `club_${homeNation.id}_t0_${i}`;
    const colors = CLUB_COLORS[i % CLUB_COLORS.length]!;
    const prefixes = CLUB_PREFIXES[homeNation.namingStyle];
    const name = `${prefixes[i % prefixes.length]!} Youth ${i + 1}`;
    const baseRating = 44 + rng.int(-4, 6) + Math.round(homeNation.academyInfrastructure * 0.08);
    clubs[cId] = {
      id: cId,
      name,
      shortCode: name.slice(0, 3).toUpperCase(),
      nationId: homeNation.id,
      leagueId: grassrootsId,
      tier: 0,
      reputation: 15 + rng.int(0, 12),
      budget: 25000,
      stadiumName: `${name} Community Pitch`,
      stadiumCapacity: rng.int(300, 1800),
      tacticalStyle: rng.pick(TACTICS),
      managerName: `${rng.pick(FIRST_NAMES_M)} ${rng.pick(LAST_NAMES)}`,
      managerPatience: rng.int(45, 85),
      primaryColor: colors[0],
      secondaryColor: colors[1],
      accentColor: colors[2],
      attackRating: baseRating,
      midfieldRating: baseRating,
      defenseRating: baseRating,
    };
    grassrootsClubIds.push(cId);
  }
  leagues.push({
    id: grassrootsId,
    nameEn: `${homeNation.nameEn} Grassroots Youth Circuit`,
    nameTh: `ลีกเยาวชนรากหญ้า ${homeNation.nameTh}`,
    nationId: homeNation.id,
    tier: 0,
    clubIds: grassrootsClubIds,
    standings: grassrootsClubIds.map((clubId) => ({
      clubId,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    })),
  });

  // Create Pro Leagues (Tiers 1..3) for home nation + major global nations
  const activeNations = [
    homeNation,
    ...NATIONS.filter((n) => n.id !== homeNation.id && n.regionTier <= 2).slice(0, 5),
  ];

  for (const nation of activeNations) {
    const tiers = nation.id === homeNation.id ? [1, 2, 3] : [1];
    for (const tier of tiers) {
      const leagueId = `lg_${nation.id}_t${tier}`;
      const clubIds: string[] = [];
      const count = 10;
      for (let i = 0; i < count; i++) {
        const cId = `club_${nation.id}_t${tier}_${i}`;
        const colors = CLUB_COLORS[(i + tier) % CLUB_COLORS.length]!;
        const prefix = CLUB_PREFIXES[nation.namingStyle][(i + tier) % CLUB_PREFIXES[nation.namingStyle].length]!;
        const suffix = CLUB_SUFFIXES[(i * 3 + tier) % CLUB_SUFFIXES.length]!;
        const cleanName = `${prefix} ${suffix} ${i + 1}`;
        const tierBase =
          tier === 1
            ? 74 + (4 - nation.regionTier) * 3
            : tier === 2
              ? 63 + (4 - nation.regionTier) * 2
              : 54 + (4 - nation.regionTier) * 2;
        const rating = Math.min(92, Math.max(46, tierBase + rng.int(-5, 6)));
        const rep = Math.min(96, Math.max(20, rating - 5 + rng.int(-4, 6)));

        clubs[cId] = {
          id: cId,
          name: cleanName,
          shortCode: `${nation.code[0]}${suffix.slice(0, 2).toUpperCase()}`,
          nationId: nation.id,
          leagueId,
          tier,
          reputation: rep,
          budget: Math.round(rep * rep * 450 * nation.currencyMultiplier),
          stadiumName: `${cleanName} Arena`,
          stadiumCapacity: tier === 1 ? rng.int(18000, 68000) : rng.int(4000, 18000),
          tacticalStyle: rng.pick(TACTICS),
          managerName: `${rng.pick(FIRST_NAMES_M)} ${rng.pick(LAST_NAMES)}`,
          managerPatience: rng.int(30, 85),
          primaryColor: colors[0],
          secondaryColor: colors[1],
          accentColor: colors[2],
          attackRating: rating + rng.int(-3, 3),
          midfieldRating: rating + rng.int(-3, 3),
          defenseRating: rating + rng.int(-3, 3),
        };
        clubIds.push(cId);
      }

      // Wire neighboring club rivalries
      for (let i = 0; i < clubIds.length; i += 2) {
        const a = clubs[clubIds[i]!]!;
        const b = clubs[clubIds[i + 1]!]!;
        a.rivalClubId = b.id;
        b.rivalClubId = a.id;
      }

      leagues.push({
        id: leagueId,
        nameEn: `${nation.nameEn} Division ${tier}`,
        nameTh: `ลีก ${nation.nameTh} Tier ${tier}`,
        nationId: nation.id,
        tier,
        clubIds,
        standings: clubIds.map((clubId) => ({
          clubId,
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          points: 0,
        })),
      });
    }
  }

  // Pick initial club for the player: Grassroots if poor/working, or Div 3 / Academy if wealthy
  const startingClubId =
    birth.familyWealth === 'wealthy' && birth.regionTier <= 2
      ? (leagues.find((l) => l.nationId === homeNation.id && l.tier === 3)?.clubIds[0] ??
        grassrootsClubIds[0]!)
      : grassrootsClubIds[0]!;

  const startingLeague = leagues.find((l) => l.clubIds.includes(startingClubId))!;
  const teammates = generateTeammatesForClub(
    clubs[startingClubId]!,
    gender,
    `TEAM::${seed}::${startingClubId}`,
  );
  const fixtures = generateSeasonFixturesForLeague(startingLeague, clubs, 1);

  return {
    seed,
    season: 1,
    week: 1,
    nations: NATIONS,
    leagues,
    clubs,
    teammates,
    fixtures,
    transferOffers: [],
    records: {
      mostCareerGoals: { holder: 'V. Romario', value: 420, isPlayer: false },
      mostCareerAssists: { holder: 'L. Maestro', value: 245, isPlayer: false },
      mostSeasonGoals: { holder: 'G. Striker', value: 44, isPlayer: false },
      mostNationalCaps: { holder: 'M. Captain', value: 162, isPlayer: false },
      mostWorldBestAwards: { holder: 'A. Legend', value: 5, isPlayer: false },
    },
    newsFeed: [
      {
        id: 'news_init',
        week: 1,
        season: 1,
        textEn: `A new football journey begins in ${homeNation.nameEn} with ${clubs[startingClubId]!.name}.`,
        textTh: `การเดินทางลูกหนังครั้งใหม่เริ่มต้นขึ้นที่ ${homeNation.nameTh} กับสโมสร ${clubs[startingClubId]!.name}`,
      },
    ],
  };
}

export function generateTeammatesForClub(club: Club, gender: Gender, seed: string) {
  const rng = createRng(seed);
  const roles: PlayerRole[] = ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
  const firstPool = gender === 'male' ? FIRST_NAMES_M : FIRST_NAMES_F;

  return roles.map((role, idx) => {
    const ovr = Math.min(92, Math.max(40, club.midfieldRating + rng.int(-6, 5)));
    return {
      id: `tm_${club.id}_${idx}`,
      name: `${rng.pick(firstPool)} ${rng.pick(LAST_NAMES)}`,
      age: rng.int(17, 33),
      role,
      ovr,
      potential: Math.min(95, ovr + rng.int(1, 14)),
      relationship: rng.int(20, 65),
      isRival: idx === 10 && rng.chance(0.4),
      goalsSeason: 0,
      assistsSeason: 0,
      appearance: createRandomAppearance(rng, gender),
    };
  });
}

export function generateSeasonFixturesForLeague(
  league: League,
  clubs: Record<string, Club>,
  season: number,
): Fixture[] {
  const teamIds = [...league.clubIds];
  const fixtures: Fixture[] = [];
  const n = teamIds.length;
  if (n < 2) return fixtures;

  const rotating = teamIds.slice(1);
  let weekCounter = 1;

  // Double round-robin (18 rounds for 10 teams, 14 rounds for 8 teams)
  for (let half = 0; half < 2; half++) {
    const list = [...rotating];
    for (let r = 0; r < n - 1; r++) {
      const roundOrder = [teamIds[0]!, ...list];
      for (let i = 0; i < n / 2; i++) {
        const home = half === 0 ? roundOrder[i]! : roundOrder[n - 1 - i]!;
        const away = half === 0 ? roundOrder[n - 1 - i]! : roundOrder[i]!;
        fixtures.push({
          id: `fix_s${season}_w${weekCounter}_${i}`,
          week: weekCounter,
          competitionType: league.tier === 0 ? 'grassroots' : 'league',
          competitionNameEn: league.nameEn,
          competitionNameTh: league.nameTh,
          homeClubId: home,
          awayClubId: away,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
        });
      }
      // Inject Domestic Cup & Continental fixtures at milestone weeks
      if (weekCounter === 8 || weekCounter === 16 || weekCounter === 22) {
        const opp = clubs[teamIds[(weekCounter + 3) % n]!]!;
        fixtures.push({
          id: `cup_s${season}_w${weekCounter}`,
          week: weekCounter + 1,
          competitionType: weekCounter === 22 && league.tier === 1 ? 'continental_cup' : 'domestic_cup',
          competitionNameEn:
            weekCounter === 22 && league.tier === 1 ? 'Continental Champions Cup' : 'National Knockout Cup',
          competitionNameTh:
            weekCounter === 22 && league.tier === 1 ? 'ถ้วยแชมป์ระดับทวีป' : 'ฟุตบอลถ้วยน็อกเอาต์แห่งชาติ',
          homeClubId: teamIds[0]!,
          awayClubId: opp.id,
          played: false,
          homeGoals: 0,
          awayGoals: 0,
        });
      }
      weekCounter += 2;
      const last = list.pop()!;
      list.unshift(last);
    }
  }

  return fixtures;
}

export function createInitialPlayerState(params: {
  name: string;
  gender: Gender;
  preferredPosition: PositionGroup;
  appearance: AppearanceConfig;
  birth: BirthDestiny;
  world: WorldState;
}): PlayerState {
  const { name, gender, preferredPosition, appearance, birth, world } = params;
  const primaryRole = GROUP_DEFAULT_ROLE[preferredPosition];
  const attributes = buildStartingAttributes(birth, preferredPosition, birth.seed);
  const ovr = calculateOvr(attributes, primaryRole);

  const startingLeague =
    world.leagues.find(
      (l) => l.nationId === birth.nationId && l.tier === (birth.familyWealth === 'wealthy' && birth.regionTier <= 2 ? 3 : 0),
    ) ?? world.leagues[0]!;
  const startingClubId = startingLeague.clubIds[0]!;
  const startingClub = world.clubs[startingClubId]!;
  const weeklyWage = startingClub.tier === 0 ? 120 : 650;

  return {
    name: name.trim() || 'Alex Starter',
    gender,
    age: 17,
    preferredPosition,
    primaryRole,
    appearance,
    birth,
    attributes,
    equippedTraits: [],
    unlockedTraits: [],
    ovr,
    energy: 92,
    morale: 76,
    sharpness: 68,
    discipline: 65 + Math.floor(birth.gritBonus / 2),
    integrity: 80,
    fame: 5,
    fanApproval: 50,
    managerTrust: 58,
    familyBond: birth.familyWealth === 'wealthy' ? 70 : 82,
    relationshipStatus: 'single',
    money: birth.startingFunding,
    careerEarnings: birth.startingFunding,
    weeklyLivingCost: 45 + birth.familyObligationWeekly,
    ownedAssetIds: [],
    agentId: AGENTS[0]!.id,
    contract: {
      clubId: startingClubId,
      weeklyWage,
      yearsRemaining: 2,
      appearanceBonus: startingClub.tier === 0 ? 30 : 120,
      goalBonus: startingClub.tier === 0 ? 50 : 200,
      releaseClause: startingClub.tier === 0 ? 15000 : 150000,
      squadRole: 'prospect',
      signedSeason: 1,
      loyaltySeasons: 1,
    },
    injury: null,
    longTermWear: 0,
    nationalTeamCapped: false,
    nationalCaps: 0,
    nationalGoals: 0,
    nationalCaptain: false,
    careerAppearances: 0,
    careerGoals: 0,
    careerAssists: 0,
    careerCleanSheets: 0,
    careerSaves: 0,
    careerMotm: 0,
    careerYellows: 0,
    careerReds: 0,
    seasonAppearances: 0,
    seasonGoals: 0,
    seasonAssists: 0,
    seasonCleanSheets: 0,
    seasonSaves: 0,
    seasonRatingSum: 0,
    seasonMotm: 0,
    trophiesWon: [],
    awardsWon: [],
    seasonHistory: [],
    unlockedAchievementIds: {
      ach_first_step: { season: 1, week: 1 },
    },
    oneClubSeasons: 1,
    clubsPlayedCount: 1,
    scandalsCount: 0,
    retired: false,
    ending: null,
  };
}
