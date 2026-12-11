import { DREAM_TEAM_SQUAD_SPECS, isDreamTeamClub } from '../data/dreamTeamCatalog';
import { enforceThaiBilateralSpacing, TACTICAL_STYLE_LABELS } from '../data/i18n';
import { evaluateLegacyBucketList } from '../data/legacyBucketList';
import { resolveCompetitionMetadata, resolveCompetitionTrophyId } from '../data/trophyCompendium';
import { NATIONS } from '../data/worldCatalog';
import { getDifficultyProfile } from './difficultyConfig';
import { createRng } from './prng';
import type {
  Club,
  ClubFacilityKey,
  ClubOwnershipUpgrades,
  CoachingLicenseTier,
  CustomClubDraft,
  DefensiveLineHeight,
  DifficultyMode,
  Fixture,
  League,
  ManagerAttributes,
  ManagerBoardObjective,
  ManagerEntryPath,
  ManagerFormation,
  ManagerJobOffer,
  ManagerModeState,
  ManagerSquadPlayer,
  ManagerTacticalSetup,
  ManagerTrophyRecord,
  PassingTempo,
  PlayerRole,
  PlayerState,
  PressingIntensity,
  TeamTalkType,
  TouchlineShout,
  WorldState,
} from './types';
import { formatCleanClubShortCode, generateSeasonFixturesForLeague } from './worldGen';

export const COACHING_LICENSE_ORDER: CoachingLicenseTier[] = [
  'continental_c',
  'continental_b',
  'continental_a',
  'pro_diploma',
];

export const COACHING_LICENSE_LABELS: Record<
  CoachingLicenseTier,
  {
    en: string;
    th: string;
    shortEn: string;
    cost: number;
    repFloor: number;
    descEn: string;
    descTh: string;
  }
> = {
  continental_c: {
    en: 'Continental C License',
    th: enforceThaiBilateralSpacing('ใบอนุญาตโค้ชระดับ C'),
    shortEn: 'Lic C',
    cost: 0,
    repFloor: 35,
    descEn: 'Entry coaching badge qualifying for youth academies and lower divisions.',
    descTh: enforceThaiBilateralSpacing('ใบรับรองพื้นฐานสำหรับคุมทีมเยาวชนและสโมสรลีกล่าง'),
  },
  continental_b: {
    en: 'Continental B License',
    th: enforceThaiBilateralSpacing('ใบอนุญาตโค้ชระดับ B'),
    shortEn: 'Lic B',
    cost: 4000,
    repFloor: 52,
    descEn: 'Unlocks Division 2 & 3 professional clubs and sharper training drills.',
    descTh: enforceThaiBilateralSpacing('ปลดล็อกงานคุมทีมระดับดิวิชัน 2 และ 3 พร้อมโบนัสการซ้อม'),
  },
  continental_a: {
    en: 'Continental A License',
    th: enforceThaiBilateralSpacing('ใบอนุญาตโค้ชระดับ A'),
    shortEn: 'Lic A',
    cost: 12000,
    repFloor: 68,
    descEn: 'Qualifies you for Top Division head coach interviews and tactical mastery.',
    descTh: enforceThaiBilateralSpacing('ผ่านเกณฑ์สัมภาษณ์งานกุนซือลีกสูงสุดทั่วโลก'),
  },
  pro_diploma: {
    en: 'Continental Pro Diploma',
    th: enforceThaiBilateralSpacing('ประกาศนียบัตร Pro Diploma'),
    shortEn: 'PRO',
    cost: 30000,
    repFloor: 84,
    descEn: 'Highest coaching qualification opening Champions Cup giants & National Teams.',
    descTh: enforceThaiBilateralSpacing('คุณวุฒิสูงสุดเปิดประตูสู่สโมสรระดับทวีปและทีมชาติชุดใหญ่'),
  },
};

export const MANAGER_FORMATIONS: ManagerFormation[] = [
  '4-3-3',
  '4-2-3-1',
  '3-5-2',
  '4-4-2_diamond',
  '3-4-3',
  '5-3-2',
];

export const MANAGER_FORMATION_LABELS: Record<ManagerFormation, { en: string; th: string }> = {
  '4-3-3': { en: '4-3-3 High Wing Attack', th: enforceThaiBilateralSpacing('4-3-3 เกมรุกริมเส้น') },
  '4-2-3-1': { en: '4-2-3-1 Double Pivot Control', th: enforceThaiBilateralSpacing('4-2-3-1 คุมจังหวะกลางสนาม') },
  '3-5-2': { en: '3-5-2 Wingback Overload', th: enforceThaiBilateralSpacing('3-5-2 วิงแบ็กเติมเกม') },
  '4-4-2_diamond': { en: '4-4-2 Diamond Strike Pair', th: enforceThaiBilateralSpacing('4-4-2 ไดมอนด์คู่กองหน้า') },
  '3-4-3': { en: '3-4-3 Total Press Attack', th: enforceThaiBilateralSpacing('3-4-3 เกมรุกเต็มสูบ') },
  '5-3-2': { en: '5-3-2 Fortress Counter', th: enforceThaiBilateralSpacing('5-3-2 ป้อมปราการสวนกลับ') },
};

export const FORMATION_LAYOUTS: Record<
  ManagerFormation,
  { role: PlayerRole; x: number; y: number }[]
> = {
  '4-3-3': [
    { role: 'GK', x: 7, y: 50 },
    { role: 'LB', x: 22, y: 18 },
    { role: 'CB', x: 20, y: 39 },
    { role: 'CB', x: 20, y: 61 },
    { role: 'RB', x: 22, y: 82 },
    { role: 'CDM', x: 35, y: 50 },
    { role: 'CM', x: 44, y: 31 },
    { role: 'CAM', x: 47, y: 68 },
    { role: 'LW', x: 60, y: 18 },
    { role: 'RW', x: 60, y: 82 },
    { role: 'ST', x: 66, y: 50 },
  ],
  '4-2-3-1': [
    { role: 'GK', x: 7, y: 50 },
    { role: 'LB', x: 22, y: 17 },
    { role: 'CB', x: 20, y: 39 },
    { role: 'CB', x: 20, y: 61 },
    { role: 'RB', x: 22, y: 83 },
    { role: 'CDM', x: 35, y: 37 },
    { role: 'CDM', x: 35, y: 63 },
    { role: 'LW', x: 52, y: 18 },
    { role: 'CAM', x: 53, y: 50 },
    { role: 'RW', x: 52, y: 82 },
    { role: 'ST', x: 67, y: 50 },
  ],
  '3-5-2': [
    { role: 'GK', x: 7, y: 50 },
    { role: 'CB', x: 20, y: 26 },
    { role: 'CB', x: 19, y: 50 },
    { role: 'CB', x: 20, y: 74 },
    { role: 'LB', x: 39, y: 14 },
    { role: 'CDM', x: 37, y: 38 },
    { role: 'CM', x: 40, y: 62 },
    { role: 'RB', x: 39, y: 86 },
    { role: 'CAM', x: 52, y: 50 },
    { role: 'ST', x: 65, y: 37 },
    { role: 'ST', x: 65, y: 63 },
  ],
  '4-4-2_diamond': [
    { role: 'GK', x: 7, y: 50 },
    { role: 'LB', x: 22, y: 17 },
    { role: 'CB', x: 20, y: 39 },
    { role: 'CB', x: 20, y: 61 },
    { role: 'RB', x: 22, y: 83 },
    { role: 'CDM', x: 34, y: 50 },
    { role: 'CM', x: 44, y: 28 },
    { role: 'CM', x: 44, y: 72 },
    { role: 'CAM', x: 54, y: 50 },
    { role: 'ST', x: 66, y: 37 },
    { role: 'ST', x: 66, y: 63 },
  ],
  '3-4-3': [
    { role: 'GK', x: 7, y: 50 },
    { role: 'CB', x: 21, y: 25 },
    { role: 'CB', x: 20, y: 50 },
    { role: 'CB', x: 21, y: 75 },
    { role: 'LB', x: 40, y: 16 },
    { role: 'CM', x: 40, y: 39 },
    { role: 'CM', x: 40, y: 61 },
    { role: 'RB', x: 40, y: 84 },
    { role: 'LW', x: 60, y: 20 },
    { role: 'RW', x: 60, y: 80 },
    { role: 'ST', x: 66, y: 50 },
  ],
  '5-3-2': [
    { role: 'GK', x: 7, y: 50 },
    { role: 'LB', x: 24, y: 13 },
    { role: 'CB', x: 19, y: 32 },
    { role: 'CB', x: 18, y: 50 },
    { role: 'CB', x: 19, y: 68 },
    { role: 'RB', x: 24, y: 87 },
    { role: 'CDM', x: 36, y: 50 },
    { role: 'CM', x: 43, y: 32 },
    { role: 'CM', x: 43, y: 68 },
    { role: 'ST', x: 62, y: 37 },
    { role: 'ST', x: 62, y: 63 },
  ],
};

export const PRESSING_INTENSITY_LABELS: Record<PressingIntensity, { en: string; th: string }> = {
  low: { en: 'Low Block Rest', th: enforceThaiBilateralSpacing('ตั้งรับต่ำออมแรง') },
  balanced: { en: 'Balanced Trigger', th: enforceThaiBilateralSpacing('เพรสซิ่งตามจังหวะ') },
  high: { en: 'High Press', th: enforceThaiBilateralSpacing('บีบสูงแดนบน') },
  gegenpress: { en: 'Gegenpress Swarm', th: enforceThaiBilateralSpacing('เกเก้นเพรสทันที') },
};

export const DEFENSIVE_LINE_LABELS: Record<DefensiveLineHeight, { en: string; th: string }> = {
  deep: { en: 'Deep Line', th: enforceThaiBilateralSpacing('ไลน์รับต่ำ') },
  medium: { en: 'Mid Line', th: enforceThaiBilateralSpacing('ไลน์รับกลาง') },
  high: { en: 'High Trap', th: enforceThaiBilateralSpacing('ดันไลน์เช็กล้ำหน้า') },
};

export const PASSING_TEMPO_LABELS: Record<PassingTempo, { en: string; th: string }> = {
  short: { en: 'Patient Short', th: enforceThaiBilateralSpacing('ต่อบอลสั้นคุมเกม') },
  mixed: { en: 'Balanced Mix', th: enforceThaiBilateralSpacing('จังหวะผสมผสาน') },
  direct: { en: 'Vertical Direct', th: enforceThaiBilateralSpacing('บอลยาวจู่โจมเร็ว') },
};

export const TEAM_TALK_LABELS: Record<
  TeamTalkType,
  { en: string; th: string; descEn: string; descTh: string }
> = {
  inspirational: {
    en: 'Inspirational Speech',
    th: enforceThaiBilateralSpacing('ปลุกใจเต็มเปี่ยมด้วยศรัทธา'),
    descEn: 'Raises team morale and fuels brave attacking plays.',
    descTh: enforceThaiBilateralSpacing('ยกระดับขวัญกำลังใจและความกล้าเล่นเกมรุกทั้งทีม'),
  },
  tactical_focus: {
    en: 'Sharp Tactical Briefing',
    th: enforceThaiBilateralSpacing('ย้ำแผนการเล่นอย่างเฉียบขาด'),
    descEn: 'Tightens defensive shape and midfield discipline.',
    descTh: enforceThaiBilateralSpacing('เน้นวินัยเกมรับและการยืนตำแหน่งตามแท็กติก'),
  },
  hairdryer: {
    en: 'Fierce Hairdryer Demand',
    th: enforceThaiBilateralSpacing('กระตุ้นเข้มข้นเสียงดังสนั่น'),
    descEn: 'Sparks urgent pressing intensity—high reward, tests egos.',
    descTh: enforceThaiBilateralSpacing('เร่งความดุดันในการไล่บอล แต่ทดสอบอีโก้ของลูกทีม'),
  },
  calm_encouraging: {
    en: 'Calm & Composed Backing',
    th: enforceThaiBilateralSpacing('ปลอบโยนและลดความกดดัน'),
    descEn: 'Steadies nerves and protects match sharpness & focus.',
    descTh: enforceThaiBilateralSpacing('ลดความประหม่าและรักษาความนิ่งในจังหวะสำคัญ'),
  },
};

export const TOUCHLINE_SHOUT_LABELS: Record<
  TouchlineShout,
  { en: string; th: string; descEn: string; descTh: string }
> = {
  push_forward: {
    en: 'Push Forward!',
    th: enforceThaiBilateralSpacing('ดันเกมรุกเต็มสูบ!'),
    descEn: 'Surge attackers higher to hunt for goals.',
    descTh: enforceThaiBilateralSpacing('สั่งแนวรุกดันขึ้นสูงเพื่อล่าประตูทันที'),
  },
  park_the_bus: {
    en: 'Tighten Shape!',
    th: enforceThaiBilateralSpacing('ปิดโซนรับแน่นหนา!'),
    descEn: 'Pack behind the ball and protect the lead.',
    descTh: enforceThaiBilateralSpacing('ถอยแพ็กเกมรับรักษารูปทรงและสกอร์นำ'),
  },
  high_press: {
    en: 'Press Harder!',
    th: enforceThaiBilateralSpacing('ไล่บีบเพรสซิ่ง!'),
    descEn: 'Swarm the ball-carrier and force turnovers.',
    descTh: enforceThaiBilateralSpacing('วิ่งบีบกดดันตัวครองบอลคู่แข่งเพื่อแย่งคืนเร็ว'),
  },
  exploit_flanks: {
    en: 'Hit the Flanks!',
    th: enforceThaiBilateralSpacing('เจาะริมเส้นให้กว้าง!'),
    descEn: 'Stretch wide wingers and overlap fullbacks.',
    descTh: enforceThaiBilateralSpacing('ถ่างบอลออกปีกและเติมแบ็กโอเวอร์แลป'),
  },
};

const MGR_FIRST_NAMES = [
  'Lucas', 'Mateo', 'Liam', 'Kaito', 'Somchai', 'Min-Jun', 'Noah', 'Hugo', 'Tariq', 'Henrik',
  'Enzo', 'Santi', 'Kenji', 'Nattapong', 'Gavin', 'Tomas', 'Darius', 'Rafa',
];
const MGR_LAST_NAMES = [
  'Silva', 'Bennett', 'Kovacs', 'Tanaka', 'Rattanakorn', 'Park', 'Moretti', 'Fernandez',
  'Lindqvist', 'Alvarez', 'Keller', 'Vance', 'Diallo', 'Haddad', 'Sato', 'Costa',
];

function sortStandings(rows: League['standings']): League['standings'] {
  return [...rows].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor,
  );
}

function resolveClub(clubId: string, world: WorldState): Club {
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
      shortCode: nation.code,
      nationId: nation.id,
      continent: nation.continent ?? 'europe',
      leagueId: `nat_circuit_${nation.continent ?? 'global'}`,
      tier: 1,
      reputation: base + 6,
      ambition: 95,
      budget: 0,
      stadiumName: `${nation.nameEn} National Stadium`,
      stadiumNameTh: enforceThaiBilateralSpacing(`สนามกีฬาแห่งชาติ ${nation.nameTh}`),
      stadiumCapacity: 62000,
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
  const fallbackNat = world.nations[0] ?? NATIONS[0]!;
  return {
    id: clubId || 'fallback_fc',
    name: 'Independent FC',
    nameTh: enforceThaiBilateralSpacing('สโมสรอิสระเอฟซี'),
    shortCode: 'IND',
    nationId: fallbackNat.id,
    continent: fallbackNat.continent ?? 'europe',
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
    primaryColor: fallbackNat.primaryColor,
    secondaryColor: fallbackNat.secondaryColor,
    accentColor: fallbackNat.accentColor,
    kitPattern: 'solid',
    crest: { shape: 'shield', pattern: 'solid', symbol: 'ball' },
    attackRating: 60,
    midfieldRating: 60,
    defenseRating: 60,
  };
}

export function buildManagerSquadForClub(club: Club, seed: string): ManagerSquadPlayer[] {
  const rng = createRng(`MGR_SQ::${seed}::${club.id}`);
  if (isDreamTeamClub(club)) {
    return DREAM_TEAM_SQUAD_SPECS.map((spec) => ({
      id: `msq_${spec.id}`,
      name: spec.name,
      age: spec.age,
      role: spec.role,
      ovr: spec.ovr,
      potential: spec.potential,
      stamina: spec.name === 'Natee' ? 99 : spec.name === 'Gino' ? 68 : rng.int(84, 96),
      morale: spec.name === 'Gino' ? 52 : rng.int(70, 90),
      form: Number(rng.float(6.6, 7.8).toFixed(1)),
      egoLevel: spec.egoLevel,
      isYouthProspect: spec.isYouthProspect,
      injuredWeeks: 0,
      startingXI: spec.startingXI,
    }));
  }

  const roles: PlayerRole[] = [
    'GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST',
    'GK', 'CB', 'CM', 'CDM', 'LW', 'ST', 'CAM',
  ];
  const baseMid = Math.round((club.attackRating + club.midfieldRating + club.defenseRating) / 3);
  return roles.map((role, idx) => {
    const isStarter = idx < 11;
    const isYouth = idx >= 15;
    const ovr = isYouth
      ? Math.max(48, Math.min(82, baseMid - rng.int(4, 10)))
      : isStarter
        ? Math.max(52, Math.min(93, baseMid + rng.int(-3, 6)))
        : Math.max(50, Math.min(88, baseMid + rng.int(-6, 1)));
    return {
      id: `msq_${club.id}_${idx}`,
      name: `${rng.pick(MGR_FIRST_NAMES)} ${rng.pick(MGR_LAST_NAMES)}`,
      age: isYouth ? rng.int(17, 19) : rng.int(20, 32),
      role,
      ovr,
      potential: isYouth ? Math.min(96, ovr + rng.int(12, 24)) : Math.min(94, ovr + rng.int(1, 8)),
      stamina: rng.int(84, 98),
      morale: rng.int(65, 86),
      form: Number(rng.float(6.4, 7.6).toFixed(1)),
      egoLevel: isYouth ? rng.int(15, 42) : rng.int(25, 82),
      isYouthProspect: isYouth,
      injuredWeeks: 0,
      startingXI: isStarter,
    };
  });
}

export function buildManagerBoardObjective(
  club: Club,
  league?: League,
  isNationalTeam = false,
): ManagerBoardObjective {
  if (isNationalTeam) {
    return {
      type: 'international_glory',
      targetRank: 1,
      summaryEn: 'Qualify and challenge for Continental & World National honours.',
      summaryTh: enforceThaiBilateralSpacing('พาทีมชาติเก็บชัยและลุ้นความสำเร็จระดับทวีปและฟุตบอลโลก'),
    };
  }
  const size = Math.max(8, league?.clubIds.length ?? 16);
  if (club.reputation >= 82 || club.tier === 1 && club.reputation >= 76) {
    return {
      type: 'title',
      targetRank: 2,
      summaryEn: 'Challenge for the league title & qualify for Continental Cup.',
      summaryTh: enforceThaiBilateralSpacing('ลุ้นแชมป์ลีกสูงสุดและคว้าตั๋วลุยถ้วยสโมสรทวีป'),
    };
  }
  if (club.tier >= 2 && club.reputation >= 60) {
    return {
      type: 'promotion',
      targetRank: Math.max(2, league?.promoteCount ?? 3),
      summaryEn: 'Secure a promotion push into the higher division.',
      summaryTh: enforceThaiBilateralSpacing('พาสโมสรติดกลุ่มลุ้นเลื่อนชั้นสู่ดิวิชันบน'),
    };
  }
  if (club.reputation >= 55) {
    const rank = Math.max(4, Math.floor(size / 2));
    return {
      type: 'top_half',
      targetRank: rank,
      summaryEn: `Finish inside the top ${rank} while developing young talent.`,
      summaryTh: enforceThaiBilateralSpacing(`จบฤดูกาลในอันดับท็อป ${rank} พร้อมปั้นดาวรุ่งขึ้นชุดใหญ่`),
    };
  }
  const safeRank = Math.max(6, size - 4);
  return {
    type: 'survival',
    targetRank: safeRank,
    summaryEn: 'Stay clear of relegation danger and build club stability.',
    summaryTh: enforceThaiBilateralSpacing('ประคองทีมให้อยู่รอดปลอดภัยและวางรากฐานสโมสร'),
  };
}

export function getLicenseIndex(tier: CoachingLicenseTier): number {
  return COACHING_LICENSE_ORDER.indexOf(tier);
}

export function generateManagerJobOffers(
  manager: ManagerModeState,
  world: WorldState,
): ManagerJobOffer[] {
  const rep = manager.reputation ?? 48;
  const license = manager.licenseTier ?? 'continental_c';
  const licIdx = getLicenseIndex(license);
  const allClubs = Object.values(world.clubs).filter((c) => c.id !== manager.clubId);

  const pickOfferForClub = (c: Club): ManagerJobOffer => {
    const reqLic: CoachingLicenseTier =
      c.tier === 0
        ? 'continental_c'
        : c.tier >= 2
          ? c.reputation >= 66
            ? 'continental_b'
            : 'continental_c'
          : c.reputation >= 80
            ? 'pro_diploma'
            : 'continental_a';
    const reqRep = c.tier === 0 ? 25 : Math.max(35, c.reputation - 8);
    const league = world.leagues.find((l) => l.id === c.leagueId);
    const obj = buildManagerBoardObjective(c, league, false);
    return {
      id: `job_${c.id}_s${world.season}_w${world.week}`,
      clubId: c.id,
      clubNameEn: c.name,
      clubNameTh: enforceThaiBilateralSpacing(c.nameTh || c.name),
      nationId: c.nationId,
      leagueId: c.leagueId,
      tier: c.tier,
      isNationalTeam: false,
      requiredLicense: reqLic,
      requiredReputation: reqRep,
      weeklySalary: Math.max(800, Math.round(c.reputation * c.reputation * 3.5)),
      boardExpectationEn: obj.summaryEn,
      boardExpectationTh: obj.summaryTh,
      targetRank: obj.targetRank,
    };
  };

  // Tier-ladder offers: some immediately eligible, plus 1-2 aspirational targets
  const eligible = allClubs
    .filter((c) => {
      const needIdx = c.tier === 0 ? 0 : c.tier >= 2 ? 1 : c.reputation >= 80 ? 3 : 2;
      return needIdx <= licIdx + 1 && c.reputation <= rep + 18;
    })
    .sort((a, b) => Math.abs(b.reputation - rep) - Math.abs(a.reputation - rep));

  const sortedByClosest = [...allClubs].sort(
    (a, b) => Math.abs(a.reputation - (rep + 4)) - Math.abs(b.reputation - (rep + 4)),
  );

  const picks: Club[] = [];
  const seenNations = new Set<string>();
  for (const c of [...eligible.reverse(), ...sortedByClosest]) {
    if (picks.length >= 4) break;
    if (picks.some((x) => x.id === c.id)) continue;
    if (seenNations.size < 3 && seenNations.has(c.nationId)) continue;
    picks.push(c);
    seenNations.add(c.nationId);
  }

  const offers = picks.map(pickOfferForClub);

  // Add a National Team managerial opportunity (always visible as aspiration, unlocked at Pro Diploma & Rep >= 78)
  const rng = createRng(`NAT_JOB::${world.seed}::${world.season}`);
  const sampleNat = rng.pick(world.nations.length ? world.nations : NATIONS);
  offers.push({
    id: `job_nat_${sampleNat.id}_s${world.season}`,
    clubId: `nat_${sampleNat.id}`,
    clubNameEn: `${sampleNat.nameEn} National Team`,
    clubNameTh: enforceThaiBilateralSpacing(`ทีมชาติ${sampleNat.nameTh} ชุดใหญ่`),
    nationId: sampleNat.id,
    leagueId: `nat_circuit_${sampleNat.continent ?? 'global'}`,
    tier: 1,
    isNationalTeam: true,
    requiredLicense: 'pro_diploma',
    requiredReputation: sampleNat.regionTier === 1 ? 85 : 74,
    weeklySalary: 42000,
    boardExpectationEn: 'Lead the national side through Continental & World Cup campaigns.',
    boardExpectationTh: enforceThaiBilateralSpacing('พาทีมชาติลุยศึกทัวร์นาเมนต์ทวีปและฟุตบอลโลก'),
    targetRank: 1,
  });

  return offers;
}

export function deriveInitialManagerProfile(player: PlayerState): {
  licenseTier: CoachingLicenseTier;
  reputation: number;
  stats: ManagerAttributes;
} {
  const highLegacy = (player.ending?.legacyScore ?? 0) >= 650 || player.fame >= 72;
  const midLegacy = (player.ending?.legacyScore ?? 0) >= 350 || player.fame >= 45;
  const licenseTier: CoachingLicenseTier = highLegacy
    ? 'continental_b'
    : 'continental_c';
  const reputation = Math.min(82, Math.max(38, 36 + Math.round(player.fame * 0.35) + (midLegacy ? 6 : 0)));
  const tacticalBase = Math.min(
    86,
    Math.max(48, Math.round((player.attributes.vision + player.attributes.positioning + player.attributes.composure) / 3)),
  );
  return {
    licenseTier,
    reputation,
    stats: {
      tacticalKnowledge: tacticalBase,
      manManagement: Math.min(88, Math.max(48, Math.round((player.discipline + player.morale + player.fame) / 3))),
      youthDevelopment: Math.min(85, Math.max(50, 54 + Math.round(player.familyBond * 0.22))),
      attackingCoaching: Math.min(86, Math.max(48, Math.round((player.attributes.finishing + player.attributes.shortPassing) / 2))),
      defensiveOrganization: Math.min(86, Math.max(48, Math.round((player.attributes.tackling + player.attributes.marking) / 2))),
      mediaComposure: Math.min(88, Math.max(48, Math.round((player.attributes.composure + player.integrity) / 2))),
    },
  };
}

export function enrichManagerModeState(
  base: ManagerModeState,
  player: PlayerState,
  world: WorldState,
): ManagerModeState {
  const club = resolveClub(base.clubId, world);
  const league = world.leagues.find((l) => l.id === club.leagueId);
  const initial = deriveInitialManagerProfile(player);
  const defaultTactics: ManagerTacticalSetup = base.tactics ?? {
    formation: '4-3-3',
    tacticalStyle: base.tacticalStyle || club.tacticalStyle || 'gegenpress',
    pressingIntensity: 'balanced',
    defensiveLine: 'medium',
    passingTempo: 'mixed',
    keyInstruction: 'control_midfield',
  };
  const enriched: ManagerModeState = {
    ...base,
    clubId: club.id,
    tacticalStyle: defaultTactics.tacticalStyle,
    entryPath: base.entryPath ?? 'current_club',
    licenseTier: base.licenseTier ?? initial.licenseTier,
    licenseProgress: base.licenseProgress ?? 20,
    reputation: base.reputation ?? initial.reputation,
    managerStats: base.managerStats ?? initial.stats,
    tactics: defaultTactics,
    squad:
      Array.isArray(base.squad) && base.squad.length >= 11
        ? base.squad
        : buildManagerSquadForClub(club, world.seed),
    boardObjective:
      base.boardObjective ??
      buildManagerBoardObjective(club, league, club.id.startsWith('nat_')),
    managedTrophies: Array.isArray(base.managedTrophies) ? base.managedTrophies : [],
    managerAwards: Array.isArray(base.managerAwards) ? base.managerAwards : [],
    seasonHistory: Array.isArray(base.seasonHistory) ? base.seasonHistory : [],
    sackedCount: base.sackedCount ?? 0,
    customClubCreated: Boolean(base.customClubCreated),
    seasonWins: base.seasonWins ?? 0,
    seasonDraws: base.seasonDraws ?? 0,
    seasonLosses: base.seasonLosses ?? 0,
    managerMatchWeekIndex: base.managerMatchWeekIndex ?? world.week,
    ownershipUpgrades: base.ownershipUpgrades ?? {
      clubBudget: Math.max(280000, Math.round(club.budget * 0.45)),
      stadiumLevel: 1,
      academyLevel: 1,
      trainingLevel: 1,
      scoutingLevel: 1,
      brandingLevel: 1,
      totalInvested: 0,
    },
  };
  if (!Array.isArray(enriched.jobOffers) || enriched.jobOffers.length === 0) {
    enriched.jobOffers = generateManagerJobOffers(enriched, world);
  }
  return enriched;
}

export function createManagerCareerWithPath(
  player: PlayerState,
  world: WorldState,
  path: ManagerEntryPath,
  options?: { offerId?: string; customClub?: CustomClubDraft },
): { manager: ManagerModeState; world: WorldState } {
  const initial = deriveInitialManagerProfile(player);
  let nextWorld: WorldState = {
    ...world,
    clubs: { ...world.clubs },
    leagues: world.leagues.map((l) => ({ ...l, clubIds: [...l.clubIds], standings: l.standings.map((r) => ({ ...r })) })),
  };
  let targetClubId = player.contract.clubId;
  let customClubCreated = false;
  let startingLic = initial.licenseTier;

  if (path === 'ladder_offers') {
    const tempMgr = enrichManagerModeState(
      {
        active: true,
        clubId: targetClubId,
        tacticalStyle: 'gegenpress',
        seasonsManaged: 1,
        wins: 0,
        draws: 0,
        losses: 0,
        trophiesWon: 0,
        boardConfidence: 74,
        licenseTier: 'continental_c',
        reputation: Math.min(58, initial.reputation),
      },
      player,
      nextWorld,
    );
    const chosen =
      tempMgr.jobOffers?.find((o) => o.id === options?.offerId) ??
      tempMgr.jobOffers?.find((o) => !o.isNationalTeam && o.tier >= 2) ??
      tempMgr.jobOffers?.[0];
    if (chosen && nextWorld.clubs[chosen.clubId]) {
      targetClubId = chosen.clubId;
    } else {
      const lowerClub = Object.values(nextWorld.clubs).find((c) => c.tier >= 2) ?? Object.values(nextWorld.clubs)[0];
      if (lowerClub) targetClubId = lowerClub.id;
    }
    startingLic = 'continental_c';
  } else if (path === 'custom_club' && options?.customClub) {
    const draft = options.customClub;
    const targetLeague =
      nextWorld.leagues.find((l) => l.id === draft.leagueId) ??
      nextWorld.leagues.find((l) => l.nationId === draft.nationId && l.tier >= 1) ??
      nextWorld.leagues[0]!;
    const newClubId = `club_custom_${Date.now()}`;
    const tierBase = targetLeague.tier === 1 ? 74 : targetLeague.tier === 2 ? 64 : targetLeague.tier === 3 ? 56 : 48;
    const newClub: Club = {
      id: newClubId,
      name: draft.nameEn.trim() || 'Phoenix Athletic FC',
      nameTh: enforceThaiBilateralSpacing(draft.nameTh.trim() || 'ฟีนิกซ์ แอธเลติก เอฟซี'),
      shortCode: formatCleanClubShortCode(draft.shortCode, draft.nameEn.trim() || 'Phoenix Athletic FC'),
      nationId: targetLeague.nationId,
      continent: targetLeague.continent ?? 'europe',
      leagueId: targetLeague.id,
      tier: targetLeague.tier,
      reputation: tierBase,
      ambition: Math.min(95, tierBase + 10),
      budget: tierBase * tierBase * 450,
      stadiumName: draft.stadiumNameEn.trim() || 'Founder Ground',
      stadiumNameTh: enforceThaiBilateralSpacing(draft.stadiumNameTh.trim() || 'สนามกีฬาผู้ก่อตั้ง'),
      stadiumCapacity: targetLeague.tier === 1 ? 32000 : targetLeague.tier === 2 ? 16000 : 8500,
      tacticalStyle: 'gegenpress',
      managerName: player.name,
      managerPatience: 90,
      primaryColor: draft.primaryColor,
      secondaryColor: draft.secondaryColor,
      accentColor: draft.accentColor,
      kitPattern: draft.kitPattern,
      crest: draft.crest,
      attackRating: tierBase,
      midfieldRating: tierBase,
      defenseRating: tierBase,
    };

    nextWorld.clubs[newClubId] = newClub;
    const leagueIdx = nextWorld.leagues.findIndex((l) => l.id === targetLeague.id);
    if (leagueIdx >= 0) {
      const lg = nextWorld.leagues[leagueIdx]!;
      // Replace the weakest non-player club so league size & parity stay clean
      const trimmedIds =
        lg.clubIds.length >= 6
          ? [...lg.clubIds.slice(0, lg.clubIds.length - 1), newClubId]
          : [...lg.clubIds, newClubId];
      const updatedLeague: League = {
        ...lg,
        clubIds: trimmedIds,
        standings: trimmedIds.map((clubId) => {
          const existingRow = lg.standings.find((r) => r.clubId === clubId);
          return (
            existingRow ?? {
              clubId,
              played: 0,
              won: 0,
              drawn: 0,
              lost: 0,
              goalsFor: 0,
              goalsAgainst: 0,
              points: 0,
            }
          );
        }),
      };
      nextWorld.leagues[leagueIdx] = updatedLeague;
      const nation = nextWorld.nations.find((n) => n.id === updatedLeague.nationId);
      nextWorld.fixtures = generateSeasonFixturesForLeague(
        updatedLeague,
        nextWorld.clubs,
        nextWorld.season,
        nation,
        newClubId,
      );
    }
    targetClubId = newClubId;
    customClubCreated = true;
  }

  const club = resolveClub(targetClubId, nextWorld);
  if (path !== 'custom_club') {
    const clubLeague = nextWorld.leagues.find((l) => l.id === club.leagueId);
    if (clubLeague) {
      const nation = nextWorld.nations.find((n) => n.id === clubLeague.nationId);
      nextWorld.fixtures = generateSeasonFixturesForLeague(
        clubLeague,
        nextWorld.clubs,
        nextWorld.season,
        nation,
        club.id,
      );
    }
  }

  const baseMgr: ManagerModeState = {
    active: true,
    clubId: club.id,
    tacticalStyle: club.tacticalStyle,
    seasonsManaged: 1,
    wins: 0,
    draws: 0,
    losses: 0,
    trophiesWon: 0,
    boardConfidence: customClubCreated ? 86 : 74,
    entryPath: path,
    licenseTier: startingLic,
    licenseProgress: 25,
    reputation: customClubCreated ? Math.max(55, initial.reputation) : initial.reputation,
    customClubCreated,
  };

  nextWorld.newsFeed = [
    {
      id: `news_mgr_start_${Date.now()}`,
      season: nextWorld.season,
      week: nextWorld.week,
      textEn: customClubCreated
        ? `NEW ERA: Legend ${player.name} founds and manages ${club.name}!`
        : `TOUCHLINE DEBUT: ${player.name} takes charge as Head Coach of ${club.name}!`,
      textTh: enforceThaiBilateralSpacing(
        customClubCreated
          ? `ยุคสมัยใหม่: ตำนาน ${player.name} ก่อตั้งและคุมทัพ ${club.nameTh ?? club.name} ด้วยตนเอง!`
          : `เปิดตัวข้างสนาม: ${player.name} เข้ารับตำแหน่งผู้จัดการทีมของ ${club.nameTh ?? club.name} อย่างเป็นทางการ!`,
      ),
    },
    ...nextWorld.newsFeed,
  ].slice(0, 20);

  return {
    manager: enrichManagerModeState(baseMgr, player, nextWorld),
    world: nextWorld,
  };
}

export function enrollCoachingLicenseCourse(
  manager: ManagerModeState,
  player: PlayerState,
): { manager: ManagerModeState; upgraded: boolean; summaryEn: string; summaryTh: string } {
  const curLic = manager.licenseTier ?? 'continental_c';
  const idx = getLicenseIndex(curLic);
  if (idx >= COACHING_LICENSE_ORDER.length - 1) {
    return {
      manager,
      upgraded: false,
      summaryEn: 'You already hold the prestigious Continental Pro Diploma!',
      summaryTh: enforceThaiBilateralSpacing('คุณสำเร็จหลักสูตรสูงสุด Continental Pro Diploma แล้ว!'),
    };
  }
  const nextLic = COACHING_LICENSE_ORDER[idx + 1]!;
  const prevProg = manager.licenseProgress ?? 0;
  const nextProg = prevProg + 50;
  const upgraded = nextProg >= 100;
  const stats = manager.managerStats ?? deriveInitialManagerProfile(player).stats;
  const nextStats: ManagerAttributes = {
    tacticalKnowledge: Math.min(99, stats.tacticalKnowledge + (upgraded ? 4 : 2)),
    manManagement: Math.min(99, stats.manManagement + (upgraded ? 3 : 1)),
    youthDevelopment: Math.min(99, stats.youthDevelopment + (upgraded ? 3 : 1)),
    attackingCoaching: Math.min(99, stats.attackingCoaching + (upgraded ? 3 : 1)),
    defensiveOrganization: Math.min(99, stats.defensiveOrganization + (upgraded ? 3 : 1)),
    mediaComposure: Math.min(99, stats.mediaComposure + (upgraded ? 2 : 1)),
  };

  const nextManager: ManagerModeState = {
    ...manager,
    licenseTier: upgraded ? nextLic : curLic,
    licenseProgress: upgraded ? 0 : nextProg,
    reputation: Math.min(99, (manager.reputation ?? 45) + (upgraded ? 7 : 2)),
    managerStats: nextStats,
  };
  const nextLabel = COACHING_LICENSE_LABELS[nextLic];
  return {
    manager: nextManager,
    upgraded,
    summaryEn: upgraded
      ? `GRADUATED! You earned your ${nextLabel.en}!`
      : `Completed tactical seminar toward ${nextLabel.en} (${nextProg}/100%).`,
    summaryTh: enforceThaiBilateralSpacing(
      upgraded
        ? `สำเร็จการศึกษา! คุณได้รับ ${nextLabel.th} อย่างเป็นทางการแล้ว`
        : `เข้าอบรมหลักสูตรโค้ชสู่ ${nextLabel.th} คืบหน้า ${nextProg}%`,
    ),
  };
}

export function setManagerTactics(
  manager: ManagerModeState,
  partial: Partial<ManagerTacticalSetup>,
): ManagerModeState {
  const current: ManagerTacticalSetup = manager.tactics ?? {
    formation: '4-3-3',
    tacticalStyle: manager.tacticalStyle,
    pressingIntensity: 'balanced',
    defensiveLine: 'medium',
    passingTempo: 'mixed',
    keyInstruction: 'control_midfield',
  };
  const updated: ManagerTacticalSetup = { ...current, ...partial };
  return {
    ...manager,
    tacticalStyle: updated.tacticalStyle,
    tactics: updated,
  };
}

export function toggleSquadStarter(
  manager: ManagerModeState,
  squadPlayerId: string,
): ManagerModeState {
  const squad = [...(manager.squad ?? [])];
  const idx = squad.findIndex((p) => p.id === squadPlayerId);
  if (idx < 0) return manager;
  const target = squad[idx]!;
  if (target.startingXI) {
    // Swap out starter only if there is a bench replacement
    const benchAlt = squad.find((p) => !p.startingXI && p.injuredWeeks <= 0 && (target.role === 'GK' ? p.role === 'GK' : p.role !== 'GK'));
    if (!benchAlt) return manager;
    return {
      ...manager,
      squad: squad.map((p) =>
        p.id === target.id
          ? { ...p, startingXI: false }
          : p.id === benchAlt.id
            ? { ...p, startingXI: true }
            : p,
      ),
    };
  } else {
    // Promote bench player to startingXI and demote lowest-OVR/stamina matching starter
    const starters = squad.filter((p) => p.startingXI);
    if (starters.length < 11) {
      return {
        ...manager,
        squad: squad.map((p) => (p.id === target.id ? { ...p, startingXI: true } : p)),
      };
    }
    const dropCandidate =
      starters.find((s) => s.role === target.role) ??
      [...starters].filter((s) => s.role !== 'GK').sort((a, b) => a.ovr - b.ovr)[0];
    if (!dropCandidate) return manager;
    return {
      ...manager,
      squad: squad.map((p) =>
        p.id === target.id
          ? { ...p, startingXI: true }
          : p.id === dropCandidate.id
            ? { ...p, startingXI: false }
            : p,
      ),
    };
  }
}

export function promoteAcademyWonderkid(
  manager: ManagerModeState,
  world: WorldState,
): { manager: ManagerModeState; promoted: ManagerSquadPlayer; summaryEn: string; summaryTh: string } {
  const club = resolveClub(manager.clubId, world);
  const rng = createRng(`YTH::${world.seed}::${world.season}::${world.week}::${(manager.squad ?? []).length}`);
  const youthDev = manager.managerStats?.youthDevelopment ?? 60;
  const roles: PlayerRole[] = ['ST', 'LW', 'CAM', 'CM', 'CB', 'GK'];
  const role = rng.pick(roles);
  const baseMid = Math.round((club.attackRating + club.midfieldRating + club.defenseRating) / 3);
  const ovr = Math.max(54, Math.min(79, baseMid - rng.int(1, 7) + Math.round((youthDev - 55) * 0.14)));
  const kid: ManagerSquadPlayer = {
    id: `msq_yth_${world.season}_${world.week}_${rng.int(100, 999)}`,
    name: `${rng.pick(MGR_FIRST_NAMES)} ${rng.pick(MGR_LAST_NAMES)}`,
    age: rng.int(17, 18),
    role,
    ovr,
    potential: Math.min(97, ovr + rng.int(14, 24)),
    stamina: 96,
    morale: 92,
    form: 7.2,
    egoLevel: rng.int(12, 30),
    isYouthProspect: true,
    injuredWeeks: 0,
    startingXI: false,
  };
  const nextSquad = [...(manager.squad ?? []).slice(0, 20), kid];
  return {
    manager: {
      ...manager,
      squad: nextSquad,
      boardConfidence: Math.min(100, manager.boardConfidence + 3),
    },
    promoted: kid,
    summaryEn: `Promoted ${kid.age}yo academy graduate ${kid.name} (${kid.role}, OVR ${kid.ovr}, POT ${kid.potential})!`,
    summaryTh: enforceThaiBilateralSpacing(
      `ดันดาวรุ่งอคาเดมี ${kid.name} วัย ${kid.age} ปี (${kid.role} · พลัง ${kid.ovr} · ศักยภาพ ${kid.potential}) ขึ้นสู่ชุดใหญ่!`,
    ),
  };
}

export function addressSquadEgo(
  manager: ManagerModeState,
  squadPlayerId: string,
  approach: 'reassure' | 'discipline',
): { manager: ManagerModeState; summaryEn: string; summaryTh: string } {
  const squad = manager.squad ?? [];
  const target = squad.find((p) => p.id === squadPlayerId);
  if (!target) {
    return {
      manager,
      summaryEn: 'Player not found in dressing room.',
      summaryTh: enforceThaiBilateralSpacing('ไม่พบนักเตะในห้องแต่งตัว'),
    };
  }
  const manMgmt = manager.managerStats?.manManagement ?? 60;
  const success = manMgmt >= 55 || approach === 'reassure';
  const nextSquad = squad.map((p) => {
    if (p.id !== squadPlayerId) return p;
    if (approach === 'reassure') {
      return {
        ...p,
        morale: Math.min(100, p.morale + 12),
        egoLevel: Math.max(10, p.egoLevel - 6),
      };
    }
    return {
      ...p,
      morale: success ? Math.min(100, p.morale + 6) : Math.max(20, p.morale - 8),
      egoLevel: Math.max(10, p.egoLevel - (success ? 18 : 5)),
    };
  });

  return {
    manager: { ...manager, squad: nextSquad },
    summaryEn:
      approach === 'reassure'
        ? `Put an arm around ${target.name}; dressing room morale lifted.`
        : `Laid down the law to ${target.name}; squad discipline sharpened.`,
    summaryTh: enforceThaiBilateralSpacing(
      approach === 'reassure'
        ? `พูดคุยให้กำลังใจ ${target.name} ช่วยดึงความมั่นใจและสปิริตในทีมกลับมา`
        : `ตักเตือน ${target.name} เรื่องระเบียบวินัยในห้องแต่งตัวได้ผลชัดเจน`,
    ),
  };
}

export function applyPreMatchTeamTalk(
  manager: ManagerModeState,
  talkType: TeamTalkType,
): ManagerModeState {
  const lbl = TEAM_TALK_LABELS[talkType];
  const moraleShift =
    talkType === 'inspirational'
      ? 7
      : talkType === 'calm_encouraging'
        ? 5
        : talkType === 'tactical_focus'
          ? 4
          : 6;
  const nextSquad = (manager.squad ?? []).map((p) => ({
    ...p,
    morale: Math.min(100, Math.max(25, p.morale + (talkType === 'hairdryer' && p.egoLevel > 72 ? -3 : moraleShift))),
  }));
  return {
    ...manager,
    squad: nextSquad,
    lastTeamTalk: {
      type: talkType,
      summaryEn: `${lbl.en}: ${lbl.descEn}`,
      summaryTh: enforceThaiBilateralSpacing(`${lbl.th}: ${lbl.descTh}`),
    },
  };
}

export function acceptManagerJobOffer(
  manager: ManagerModeState,
  world: WorldState,
  offerId: string,
): { manager: ManagerModeState; world: WorldState; accepted: boolean; summaryEn: string; summaryTh: string } {
  const offer = (manager.jobOffers ?? []).find((o) => o.id === offerId);
  if (!offer) {
    return {
      manager,
      world,
      accepted: false,
      summaryEn: 'Offer is no longer available.',
      summaryTh: enforceThaiBilateralSpacing('ข้อเสนอนี้หมดอายุแล้ว'),
    };
  }
  const licIdx = getLicenseIndex(manager.licenseTier ?? 'continental_c');
  const reqIdx = getLicenseIndex(offer.requiredLicense);
  const rep = manager.reputation ?? 48;
  if (licIdx < reqIdx || rep < offer.requiredReputation) {
    return {
      manager,
      world,
      accepted: false,
      summaryEn: `Board requires ${COACHING_LICENSE_LABELS[offer.requiredLicense].en} & Reputation ${offer.requiredReputation}+.`,
      summaryTh: enforceThaiBilateralSpacing(
        `บอร์ดบริหารต้องการ ${COACHING_LICENSE_LABELS[offer.requiredLicense].th} และชื่อเสียง ${offer.requiredReputation}+`,
      ),
    };
  }

  const nextClub = resolveClub(offer.clubId, world);
  const nextLeague = world.leagues.find((l) => l.id === nextClub.leagueId);
  let nextFixtures = world.fixtures;
  if (!offer.isNationalTeam && nextLeague) {
    const nation = world.nations.find((n) => n.id === nextLeague.nationId);
    nextFixtures = generateSeasonFixturesForLeague(
      nextLeague,
      world.clubs,
      world.season,
      nation,
      nextClub.id,
    );
  }

  const nextWorld: WorldState = {
    ...world,
    fixtures: nextFixtures,
    newsFeed: [
      {
        id: `news_mgr_hire_${Date.now()}`,
        season: world.season,
        week: world.week,
        textEn: `APPOINTED: ${offer.clubNameEn} name new Head Coach!`,
        textTh: enforceThaiBilateralSpacing(`แต่งตั้งกุนซือใหม่: ${offer.clubNameTh} เปิดตัวผู้จัดการทีมคนใหม่แล้ว!`),
      },
      ...world.newsFeed,
    ].slice(0, 20),
  };

  const nextManagerBase: ManagerModeState = {
    ...manager,
    clubId: nextClub.id,
    tacticalStyle: manager.tactics?.tacticalStyle ?? nextClub.tacticalStyle,
    boardConfidence: 76,
    squad: buildManagerSquadForClub(nextClub, `${world.seed}::${nextClub.id}`),
    boardObjective: buildManagerBoardObjective(nextClub, nextLeague, offer.isNationalTeam),
    seasonWins: 0,
    seasonDraws: 0,
    seasonLosses: 0,
  };
  nextManagerBase.jobOffers = generateManagerJobOffers(nextManagerBase, nextWorld);

  return {
    manager: nextManagerBase,
    world: nextWorld,
    accepted: true,
    summaryEn: `Took charge of ${offer.clubNameEn}!`,
    summaryTh: enforceThaiBilateralSpacing(`เข้ารับตำแหน่งผู้จัดการทีมของ ${offer.clubNameTh} เรียบร้อยแล้ว!`),
  };
}

export function getNextManagerFixture(manager: ManagerModeState, world: WorldState): Fixture {
  const club = resolveClub(manager.clubId, world);
  const upcoming = world.fixtures.find(
    (f) =>
      !f.played &&
      f.week >= world.week &&
      (f.homeClubId === club.id || f.awayClubId === club.id),
  );
  if (upcoming) return upcoming;

  const isNat = club.id.startsWith('nat_');
  const rng = createRng(`MGR_FIX::${world.seed}::${world.season}::${world.week}::${club.id}`);
  if (isNat) {
    const oppNat = rng.pick(world.nations.filter((n) => n.id !== club.nationId)) ?? world.nations[0]!;
    return {
      id: `mgr_nat_${world.season}_${world.week}`,
      week: world.week,
      competitionType: world.season % 4 === 0 ? 'world_cup' : world.season % 4 === 2 ? 'continental_nations_cup' : 'international_qualifier',
      competitionNameEn: world.season % 4 === 0 ? 'World Football Championship' : 'International Fixture',
      competitionNameTh: enforceThaiBilateralSpacing(world.season % 4 === 0 ? 'ฟุตบอลโลกชิงแชมป์โลก' : 'ฟุตบอลทีมชาติอุ่นเครื่อง'),
      trophyId: world.season % 4 === 0 ? 'tr_world_nations_cup' : undefined,
      homeClubId: club.id,
      awayClubId: `nat_${oppNat.id}`,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      isNationalTeam: true,
    };
  }

  const league = world.leagues.find((l) => l.id === club.leagueId) ?? world.leagues[0];
  const leagueOpps = (league?.clubIds ?? []).filter((id) => id !== club.id && Boolean(world.clubs[id]));
  const globalOpps = Object.keys(world.clubs).filter((id) => id !== club.id);
  const oppId = (leagueOpps.length > 0 ? rng.pick(leagueOpps) : rng.pick(globalOpps)) ?? club.id;
  const hostHome = world.week % 2 === 1;

  return {
    id: `mgr_fix_s${world.season}_w${world.week}`,
    week: world.week,
    competitionType: league?.tier === 0 ? 'grassroots' : 'league',
    competitionNameEn: league?.nameEn ?? 'League Matchday',
    competitionNameTh: enforceThaiBilateralSpacing(league?.nameTh ?? 'ฟุตบอลลีกประจำสัปดาห์'),
    trophyId: league ? resolveCompetitionTrophyId({ competitionType: 'league', nationId: league.nationId, continent: league.continent, leagueId: league.id }) : undefined,
    homeClubId: hostHome ? club.id : oppId,
    awayClubId: hostHome ? oppId : club.id,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    isDerby: club.rivalClubId === oppId,
  };
}

export function finalizeManagerMatch(params: {
  manager: ManagerModeState;
  player: PlayerState;
  world: WorldState;
  fixture: Fixture;
  homeGoals: number;
  awayGoals: number;
}): {
  manager: ManagerModeState;
  world: WorldState;
  summaryEn: string;
  summaryTh: string;
  wonTrophy?: ManagerTrophyRecord;
} {
  const { manager, player, world, fixture, homeGoals, awayGoals } = params;
  const club = resolveClub(manager.clubId, world);
  const isHome = fixture.homeClubId === club.id;
  const ourGoals = isHome ? homeGoals : awayGoals;
  const oppGoals = isHome ? awayGoals : homeGoals;
  const oppClub = resolveClub(isHome ? fixture.awayClubId : fixture.homeClubId, world);
  const won = ourGoals > oppGoals;
  const drew = ourGoals === oppGoals;

  // Update fixture list if present
  const updatedFixtures = world.fixtures.map((f) =>
    f.id === fixture.id ? { ...f, played: true, homeGoals, awayGoals } : f,
  );

  // Update league standings when league fixture
  let updatedLeagues = world.leagues.map((lg) => ({
    ...lg,
    standings: lg.standings.map((r) => ({ ...r })),
  }));
  if (fixture.competitionType === 'league' || fixture.competitionType === 'grassroots') {
    const rng = createRng(`MGR_LG::${world.seed}::${world.season}::${world.week}`);
    updatedLeagues = updatedLeagues.map((lg) => {
      if (lg.id !== club.leagueId) return lg;
      const rows = lg.standings.map((r) => ({ ...r }));
      const hRow = rows.find((r) => r.clubId === fixture.homeClubId);
      const aRow = rows.find((r) => r.clubId === fixture.awayClubId);
      if (hRow && aRow) {
        hRow.played += 1;
        aRow.played += 1;
        hRow.goalsFor += homeGoals;
        hRow.goalsAgainst += awayGoals;
        aRow.goalsFor += awayGoals;
        aRow.goalsAgainst += homeGoals;
        if (homeGoals > awayGoals) {
          hRow.won += 1;
          hRow.points += 3;
          aRow.lost += 1;
        } else if (awayGoals > homeGoals) {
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
      // Simulate peer clubs on matchday for realistic table race
      for (const r of rows) {
        if (r.clubId === fixture.homeClubId || r.clubId === fixture.awayClubId) continue;
        if (r.played < Math.min(34, world.week)) {
          const peer = world.clubs[r.clubId];
          const str = peer ? (peer.attackRating + peer.midfieldRating + peer.defenseRating) / 3 : 60;
          const pFor = Math.max(0, Math.min(4, Math.round(rng.float(0.3, 1.9) + (str - 60) * 0.025)));
          const pAg = Math.max(0, Math.min(4, Math.round(rng.float(0.3, 1.9))));
          r.played += 1;
          r.goalsFor += pFor;
          r.goalsAgainst += pAg;
          if (pFor > pAg) {
            r.won += 1;
            r.points += 3;
          } else if (pFor === pAg) {
            r.drawn += 1;
            r.points += 1;
          } else {
            r.lost += 1;
          }
        }
      }
      return { ...lg, standings: sortStandings(rows) };
    });
  }

  // Cup trophy check on finals / Super Cup
  const nextTrophiesList = [...(manager.managedTrophies ?? [])];
  const nextAwardsList = [...(manager.managerAwards ?? [])];
  let wonTrophy: ManagerTrophyRecord | undefined;
  const isFinalOrSuperCup =
    won &&
    (fixture.competitionType === 'super_cup' ||
      ((fixture.competitionType === 'domestic_cup' ||
        fixture.competitionType === 'league_cup' ||
        fixture.competitionType === 'continental_cup' ||
        fixture.competitionType === 'global_club_cup' ||
        fixture.competitionType === 'world_cup' ||
        fixture.competitionType === 'continental_nations_cup') &&
        (fixture.competitionNameEn.toLowerCase().includes('final') || fixture.week >= 24)));

  if (isFinalOrSuperCup) {
    const nation = world.nations.find((n) => n.id === club.nationId) ?? NATIONS[0]!;
    const compType = fixture.competitionType;
    const resolvedId =
      fixture.trophyId ??
      resolveCompetitionTrophyId({
        competitionType: compType,
        nationId: nation.id,
        continent: club.continent ?? nation.continent ?? 'europe',
        leagueId: club.leagueId,
      });
    const duplicate = nextTrophiesList.some(
      (t) => t.season === world.season && t.trophyId === resolvedId && t.nameEn === fixture.competitionNameEn,
    );
    if (!duplicate) {
      wonTrophy = {
        season: world.season,
        trophyId: resolvedId,
        nameEn: fixture.competitionNameEn,
        nameTh: enforceThaiBilateralSpacing(fixture.competitionNameTh),
        clubName: club.name,
        type: compType,
      };
      nextTrophiesList.push(wonTrophy);
    }
  }

  // Squad stamina/form recovery & morale update
  const pressingDrain =
    manager.tactics?.pressingIntensity === 'gegenpress'
      ? 11
      : manager.tactics?.pressingIntensity === 'high'
        ? 8
        : 5;
  const nextSquad = (manager.squad ?? []).map((p) => {
    const drain = p.startingXI ? pressingDrain : -10;
    const nextStamina = Math.min(100, Math.max(42, p.stamina - drain + 4));
    const nextMorale = Math.min(100, Math.max(25, p.morale + (won ? 4 : drew ? 0 : -3)));
    const nextForm = Number(
      Math.min(9.5, Math.max(5.5, p.form + (won ? 0.2 : drew ? 0 : -0.15))).toFixed(1),
    );
    return { ...p, stamina: nextStamina, morale: nextMorale, form: nextForm };
  });

  let nextConfidence = Math.min(100, Math.max(10, manager.boardConfidence + (won ? 5 : drew ? 1 : -5) + (wonTrophy ? 8 : 0)));
  let nextRep = Math.min(99, Math.max(20, (manager.reputation ?? 48) + (won ? 1 : drew ? 0 : -1) + (wonTrophy ? 4 : 0)));
  const stats = manager.managerStats ?? deriveInitialManagerProfile(player).stats;
  const nextStats: ManagerAttributes = {
    ...stats,
    tacticalKnowledge: Math.min(99, stats.tacticalKnowledge + (won ? 1 : 0)),
    attackingCoaching: Math.min(99, stats.attackingCoaching + (ourGoals >= 3 ? 1 : 0)),
    defensiveOrganization: Math.min(99, stats.defensiveOrganization + (oppGoals === 0 ? 1 : 0)),
  };

  let nextWeek = world.week + 1;
  let nextSeason = world.season;
  let nextSeasonsManaged = manager.seasonsManaged;
  let seasonWins = (manager.seasonWins ?? 0) + (won ? 1 : 0);
  let seasonDraws = (manager.seasonDraws ?? 0) + (drew ? 1 : 0);
  let seasonLosses = (manager.seasonLosses ?? 0) + (!won && !drew ? 1 : 0);
  const seasonHistory = [...(manager.seasonHistory ?? [])];
  let nextFixtures = updatedFixtures;
  let nextClubId = club.id;
  let sackedCount = manager.sackedCount ?? 0;
  let eosBannerEn = '';
  let eosBannerTh = '';

  if (nextWeek > 40) {
    nextWeek = 1;
    nextSeason += 1;
    nextSeasonsManaged += 1;
    const currentLg = updatedLeagues.find((l) => l.id === club.leagueId);
    const sortedRows = currentLg ? sortStandings(currentLg.standings) : [];
    const posIdx = sortedRows.findIndex((r) => r.clubId === club.id);
    const leaguePos = posIdx >= 0 ? posIdx + 1 : 5;
    const seasonWonTitlesEn: string[] = [];
    const seasonWonTitlesTh: string[] = [];

    if (leaguePos === 1 && currentLg && !club.id.startsWith('nat_')) {
      const leagueTrophyId = resolveCompetitionTrophyId({
        competitionType: currentLg.tier === 0 ? 'grassroots' : 'league',
        nationId: currentLg.nationId,
        continent: currentLg.continent,
        leagueId: currentLg.id,
      });
      const titleEn = `${currentLg.nameEn} Champion`;
      const titleTh = enforceThaiBilateralSpacing(`แชมป์ ${currentLg.nameTh}`);
      nextTrophiesList.push({
        season: world.season,
        trophyId: leagueTrophyId,
        nameEn: titleEn,
        nameTh: titleTh,
        clubName: club.name,
        type: currentLg.tier === 0 ? 'grassroots' : 'league',
      });
      seasonWonTitlesEn.push(titleEn);
      seasonWonTitlesTh.push(titleTh);
      nextRep = Math.min(99, nextRep + 5);
    }

    if (leaguePos <= 2 || seasonWins >= 20) {
      nextAwardsList.push({
        season: world.season,
        trophyId: 'aw_manager_year',
        nameEn: 'Manager of the Year Laurel',
        nameTh: enforceThaiBilateralSpacing('รางวัลผู้จัดการทีมยอดเยี่ยมแห่งปี'),
        clubName: club.name,
        type: 'individual_award',
      });
    }

    seasonHistory.push({
      season: world.season,
      clubName: club.name,
      leagueNameEn: currentLg?.nameEn ?? 'Continental Circuit',
      leagueNameTh: currentLg?.nameTh ?? enforceThaiBilateralSpacing('ทัวร์นาเมนต์ระดับทวีป'),
      played: seasonWins + seasonDraws + seasonLosses,
      wins: seasonWins,
      draws: seasonDraws,
      losses: seasonLosses,
      leaguePosition: leaguePos,
      boardConfidence: nextConfidence,
      trophiesWonEn: seasonWonTitlesEn,
      trophiesWonTh: seasonWonTitlesTh,
    });

    // Check sacking if board confidence collapses & club isn't owner-created
    if (nextConfidence <= 14 && !manager.customClubCreated) {
      sackedCount += 1;
      nextConfidence = 68;
      const rescue = Object.values(world.clubs).find((c) => c.id !== club.id && c.tier >= 2) ?? club;
      nextClubId = rescue.id;
      eosBannerEn = ` Board parted ways after tough campaign; hired by ${rescue.name}.`;
      eosBannerTh = enforceThaiBilateralSpacing(` บอร์ดแยกทางหลังผลงานต่ำกว่าเป้า แต่ ${rescue.nameTh ?? rescue.name} ดึงไปคุมทัพทันที`);
    } else if (leaguePos === 1) {
      eosBannerEn = ` CHAMPIONS! Won ${currentLg?.nameEn ?? 'the league'}!`;
      eosBannerTh = enforceThaiBilateralSpacing(` คว้าแชมป์ ${currentLg?.nameTh ?? 'ลีก'} สำเร็จ!`);
    }

    // Reset league tables for fresh season & generate fresh fixtures
    updatedLeagues = updatedLeagues.map((lg) => ({
      ...lg,
      standings: lg.clubIds.map((clubId) => ({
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
    const activeLeague = updatedLeagues.find((l) => l.id === resolveClub(nextClubId, world).leagueId);
    if (activeLeague) {
      const nat = world.nations.find((n) => n.id === activeLeague.nationId);
      nextFixtures = generateSeasonFixturesForLeague(
        activeLeague,
        world.clubs,
        nextSeason,
        nat,
        nextClubId,
      );
    }
    seasonWins = 0;
    seasonDraws = 0;
    seasonLosses = 0;
  }

  const prevOwn: ClubOwnershipUpgrades = manager.ownershipUpgrades ?? {
    clubBudget: Math.max(280000, Math.round(club.budget * 0.45)),
    stadiumLevel: 1,
    academyLevel: 1,
    trainingLevel: 1,
    scoutingLevel: 1,
    brandingLevel: 1,
    totalInvested: 0,
  };
  const weeklyClubRev =
    prevOwn.stadiumLevel * 24000 +
    prevOwn.brandingLevel * 20000 +
    (won ? 28000 : drew ? 12000 : 5000) +
    (wonTrophy ? 180000 : 0);

  const nextManager: ManagerModeState = {
    ...manager,
    clubId: nextClubId,
    seasonsManaged: nextSeasonsManaged,
    wins: manager.wins + (won ? 1 : 0),
    draws: manager.draws + (drew ? 1 : 0),
    losses: manager.losses + (!won && !drew ? 1 : 0),
    trophiesWon: nextTrophiesList.length,
    boardConfidence: nextConfidence,
    reputation: nextRep,
    managerStats: nextStats,
    squad: nextSquad,
    managedTrophies: nextTrophiesList,
    managerAwards: nextAwardsList,
    seasonHistory,
    sackedCount,
    seasonWins,
    seasonDraws,
    seasonLosses,
    managerMatchWeekIndex: nextWeek,
    ownershipUpgrades: {
      ...prevOwn,
      clubBudget: prevOwn.clubBudget + weeklyClubRev,
    },
  };
  nextManager.jobOffers = generateManagerJobOffers(nextManager, world);

  const nextWorld: WorldState = {
    ...world,
    season: nextSeason,
    week: nextWeek,
    leagues: updatedLeagues,
    fixtures: nextFixtures,
  };

  const tacLabel = TACTICAL_STYLE_LABELS[manager.tacticalStyle] ?? {
    en: manager.tacticalStyle,
    th: manager.tacticalStyle,
  };
  const clubTh = club.nameTh || club.name;
  const oppTh = oppClub.nameTh || oppClub.name;

  return {
    manager: nextManager,
    world: nextWorld,
    wonTrophy,
    summaryEn: `Managed ${club.name} ${ourGoals} - ${oppGoals} ${oppClub.name} (${tacLabel.en}).${eosBannerEn}`,
    summaryTh: enforceThaiBilateralSpacing(
      `คุมทีม ${clubTh} ${ourGoals} - ${oppGoals} ${oppTh} ด้วยแท็กติก ${tacLabel.th}${eosBannerTh}`,
    ),
  };
}

export function resolveMetadataForCustomTrophy(
  club: Club,
  world: WorldState,
  compType: 'super_cup' | 'domestic_cup' | 'league_cup' | 'continental_cup' | 'global_club_cup',
) {
  const nat = world.nations.find((n) => n.id === club.nationId) ?? NATIONS[0]!;
  return resolveCompetitionMetadata({
    competitionType: compType,
    nationId: nat.id,
    nationEn: nat.nameEn,
    nationTh: nat.nameTh,
    continent: club.continent ?? nat.continent ?? 'europe',
    clubReputation: club.reputation,
    club,
  });
}

export const CLUB_FACILITY_META: Record<
  ClubFacilityKey,
  {
    en: string;
    th: string;
    descEn: string;
    descTh: string;
    baseCost: number;
  }
> = {
  stadium: {
    en: 'Stadium Expansion',
    th: enforceThaiBilateralSpacing('ขยายความจุสนามเหย้า'),
    descEn: '+5,000 seats, higher matchday gate revenue & club prestige.',
    descTh: enforceThaiBilateralSpacing('เพิ่มความจุ + 5,000 ที่นั่ง รายได้วันแข่งและชื่อเสียงสโมสร'),
    baseCost: 160000,
  },
  academy: {
    en: 'Youth Academy',
    th: enforceThaiBilateralSpacing('ศูนย์ฝึกเยาวชน'),
    descEn: 'Accelerates U21 squad OVR growth and boosts club depth.',
    descTh: enforceThaiBilateralSpacing('ปั้นดาวรุ่ง U 21 พัฒนาพลัง OVR เร็วขึ้นพร้อมเสริมความแกร่งทีม'),
    baseCost: 140000,
  },
  training: {
    en: 'Training Complex',
    th: enforceThaiBilateralSpacing('ศูนย์ฝึกซ้อมครบวงจร'),
    descEn: 'Boosts attack, midfield & defense ratings plus squad fitness.',
    descTh: enforceThaiBilateralSpacing('ยกระดับค่าพลังรุก กลาง รับ และความฟิตนักเตะยกทีม'),
    baseCost: 150000,
  },
  scouting: {
    en: 'Global Scouting Network',
    th: enforceThaiBilateralSpacing('เครือข่ายแมวมองโลก'),
    descEn: 'Raises club reputation and unlocks stronger manager offers.',
    descTh: enforceThaiBilateralSpacing('ขยายอิทธิพลแมวมอง เพิ่มชื่อเสียงและข้อเสนองานระดับทวีป'),
    baseCost: 130000,
  },
  branding: {
    en: 'Commercial & Branding',
    th: enforceThaiBilateralSpacing('การตลาดและแบรนด์สโมสร'),
    descEn: 'Increases weekly commercial income and injects brand sponsorship cash.',
    descTh: enforceThaiBilateralSpacing('เพิ่มรายได้พาณิชย์รายสัปดาห์และดึงดูดสปอนเซอร์ก้อนใหม่'),
    baseCost: 135000,
  },
};

export function getOwnershipUpgradeCost(
  facility: ClubFacilityKey,
  currentLevel: number,
  difficulty?: DifficultyMode,
): number {
  const base = CLUB_FACILITY_META[facility].baseCost;
  const mult = getDifficultyProfile(difficulty).ownershipThresholdMult;
  return Math.round(base * Math.pow(1.45, Math.max(0, currentLevel - 1)) * mult);
}

function getFacilityFieldKey(
  facility: ClubFacilityKey,
): keyof Pick<
  ClubOwnershipUpgrades,
  'stadiumLevel' | 'academyLevel' | 'trainingLevel' | 'scoutingLevel' | 'brandingLevel'
> {
  switch (facility) {
    case 'stadium':
      return 'stadiumLevel';
    case 'academy':
      return 'academyLevel';
    case 'training':
      return 'trainingLevel';
    case 'scouting':
      return 'scoutingLevel';
    case 'branding':
    default:
      return 'brandingLevel';
  }
}

export function upgradeOwnedClubFacility(
  manager: ManagerModeState,
  world: WorldState,
  player: PlayerState,
  facility: ClubFacilityKey,
): {
  ok: boolean;
  manager: ManagerModeState;
  world: WorldState;
  player: PlayerState;
  messageEn: string;
  messageTh: string;
} {
  const club = resolveClub(manager.clubId, world);
  const upg: ClubOwnershipUpgrades = manager.ownershipUpgrades ?? {
    clubBudget: Math.max(280000, Math.round(club.budget * 0.45)),
    stadiumLevel: 1,
    academyLevel: 1,
    trainingLevel: 1,
    scoutingLevel: 1,
    brandingLevel: 1,
    totalInvested: 0,
  };
  const fieldKey = getFacilityFieldKey(facility);
  const curLevel = upg[fieldKey];
  if (curLevel >= 5) {
    return {
      ok: false,
      manager,
      world,
      player,
      messageEn: `${CLUB_FACILITY_META[facility].en} is already at max Lv.5.`,
      messageTh: enforceThaiBilateralSpacing(`${CLUB_FACILITY_META[facility].th} อยู่ในระดับสูงสุด Lv.5 แล้ว`),
    };
  }
  const cost = getOwnershipUpgradeCost(facility, curLevel, player.difficultyMode);
  if (upg.clubBudget < cost) {
    return {
      ok: false,
      manager,
      world,
      player,
      messageEn: `Insufficient club budget ($${upg.clubBudget.toLocaleString()} / $${cost.toLocaleString()}).`,
      messageTh: enforceThaiBilateralSpacing(
        `งบสโมสรไม่พอ (${upg.clubBudget.toLocaleString()} / ${cost.toLocaleString()})`,
      ),
    };
  }

  const nextLevel = curLevel + 1;
  let nextBudget = upg.clubBudget - cost;
  let nextClub: Club = { ...club };
  let nextSquad = (manager.squad ?? []).map((p) => ({ ...p }));

  if (facility === 'stadium') {
    nextClub = {
      ...nextClub,
      stadiumCapacity: nextClub.stadiumCapacity + 5000,
      reputation: Math.min(99, nextClub.reputation + 1),
    };
  } else if (facility === 'academy') {
    nextClub = {
      ...nextClub,
      midfieldRating: Math.min(99, nextClub.midfieldRating + 1),
    };
    nextSquad = nextSquad.map((sq) =>
      sq.age <= 22 ? { ...sq, ovr: Math.min(99, sq.ovr + 2), potential: Math.min(99, sq.potential + 2) } : sq,
    );
  } else if (facility === 'training') {
    nextClub = {
      ...nextClub,
      attackRating: Math.min(99, nextClub.attackRating + 1),
      midfieldRating: Math.min(99, nextClub.midfieldRating + 1),
      defenseRating: Math.min(99, nextClub.defenseRating + 1),
    };
    nextSquad = nextSquad.map((sq) => ({
      ...sq,
      stamina: Math.min(100, sq.stamina + 8),
      form: Number(Math.min(9.5, sq.form + 0.2).toFixed(1)),
    }));
  } else if (facility === 'scouting') {
    nextClub = {
      ...nextClub,
      reputation: Math.min(99, nextClub.reputation + 2),
      ambition: Math.min(99, (nextClub.ambition ?? 60) + 2),
    };
  } else if (facility === 'branding') {
    nextBudget += 95000;
    nextClub = {
      ...nextClub,
      reputation: Math.min(99, nextClub.reputation + 2),
    };
  }

  const nextUpgrades: ClubOwnershipUpgrades = {
    ...upg,
    clubBudget: nextBudget,
    totalInvested: (upg.totalInvested ?? 0) + cost,
    [fieldKey]: nextLevel,
  };
  const nextWorld: WorldState = {
    ...world,
    clubs: {
      ...world.clubs,
      [nextClub.id]: nextClub,
    },
  };
  const nextManager: ManagerModeState = {
    ...manager,
    squad: nextSquad,
    reputation: Math.min(99, (manager.reputation ?? 50) + 1),
    ownershipUpgrades: nextUpgrades,
  };
  nextManager.jobOffers = generateManagerJobOffers(nextManager, nextWorld);

  const bktRes = evaluateLegacyBucketList(player, nextWorld, nextManager);

  return {
    ok: true,
    manager: nextManager,
    world: nextWorld,
    player: bktRes.player,
    messageEn: `Upgraded ${CLUB_FACILITY_META[facility].en} to Lv.${nextLevel}!`,
    messageTh: enforceThaiBilateralSpacing(`อัปเกรด ${CLUB_FACILITY_META[facility].th} เป็นระดับ Lv.${nextLevel} สำเร็จ!`),
  };
}
