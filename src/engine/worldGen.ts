import { EXPANDED_APPEARANCE_LIMITS } from '../data/appearanceCatalog';
import { computeTalentModifiers, rollBirthTalents } from '../data/birthTalentsCatalog';
import {
  DREAM_TEAM_CLUB_ID,
  DREAM_TEAM_SQUAD_SPECS,
  DREAM_TEAM_STAFF,
  isDreamTeamClub,
} from '../data/dreamTeamCatalog';
import { GLOBAL_LEAGUE_CATALOG } from '../data/globalClubsCatalog';
import { enforceThaiBilateralSpacing } from '../data/i18n';
import { resolveCompetitionMetadata, resolveCompetitionTrophyId } from '../data/trophyCompendium';
import {
  getSignatureMoveById,
  rollStartingSignatureMove,
} from '../data/signatureMovesCatalog';
import { AGENTS, NATIONS } from '../data/worldCatalog';
import { buildInternationalCycleState } from './internationalCycleEngine';
import { createDefaultOffPitchProfile } from './offPitchEngine';
import { createRng } from './prng';
import {
  buildAllTimeLeaderboards,
  generateInitialCohortStars,
  generateInitialProdigyRivals,
} from './rivalsAndHistoryEngine';
import { syncSquadRivalry } from './squadRivalrySystem';
import type {
  AppearanceConfig,
  Attributes,
  BirthDestiny,
  BodyBuild,
  Club,
  ClubCrestConfig,
  ClubCrestPattern,
  ClubCrestShape,
  ClubCrestSymbol,
  ClubKitPattern,
  ContinentId,
  DifficultyMode,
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

const KIT_PATTERNS: ClubKitPattern[] = ['solid', 'stripes', 'hoops', 'halved', 'sash', 'band', 'sleeves'];
const CREST_SHAPES: ClubCrestShape[] = [
  'shield',
  'heater',
  'diamond',
  'circle',
  'banner',
  'oval',
  'wreath',
  'crowned',
];
const CREST_PATTERNS: ClubCrestPattern[] = [
  'solid',
  'split',
  'stripes',
  'hoops',
  'sash',
  'chevron',
  'cross',
  'checkers',
];
const CREST_SYMBOLS: ClubCrestSymbol[] = [
  'star',
  'crown',
  'lion',
  'eagle',
  'wolf',
  'dragon',
  'ship',
  'anchor',
  'castle',
  'tower',
  'cannon',
  'tree',
  'bolt',
  'flame',
  'ball',
  'cross',
  'trident',
  'rose',
  'phoenix',
  'cockerel',
  'hammers',
  'fox',
  'zebra',
  'kirin',
  'rabbit',
  'shark',
  'beetle',
  'cat',
  'trex',
  'dolphin',
  'crescent',
  'bear_tree',
  'seahorse',
  'bridge',
];

function hashClubKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function clubCrestSignature(
  primaryColor: string,
  secondaryColor: string,
  crest: ClubCrestConfig,
): string {
  return `${primaryColor.toLowerCase()}|${secondaryColor.toLowerCase()}|${crest.shape}|${crest.pattern}|${crest.symbol}`;
}

export function ensureUniqueClubCrest(
  crest: ClubCrestConfig,
  primaryColor: string,
  secondaryColor: string,
  clubKey: string,
  usedSignatures: Set<string>,
): ClubCrestConfig {
  let candidate = { ...crest };
  let sig = clubCrestSignature(primaryColor, secondaryColor, candidate);
  if (!usedSignatures.has(sig)) {
    usedSignatures.add(sig);
    return candidate;
  }
  const baseHash = hashClubKey(clubKey);
  const shapeStart = Math.max(0, CREST_SHAPES.indexOf(crest.shape));
  const patStart = Math.max(0, CREST_PATTERNS.indexOf(crest.pattern));
  const symStart = Math.max(0, CREST_SYMBOLS.indexOf(crest.symbol));
  for (let step = 1; step <= 64; step++) {
    const nextShape = CREST_SHAPES[(shapeStart + step + (baseHash % 3)) % CREST_SHAPES.length]!;
    const nextPattern = CREST_PATTERNS[(patStart + Math.floor(step / 2) + ((baseHash >>> 3) % 5)) % CREST_PATTERNS.length]!;
    const nextSymbol =
      step <= 12
        ? crest.symbol
        : CREST_SYMBOLS[(symStart + step + (baseHash >>> 7)) % CREST_SYMBOLS.length]!;
    candidate = { shape: nextShape, pattern: nextPattern, symbol: nextSymbol };
    sig = clubCrestSignature(primaryColor, secondaryColor, candidate);
    if (!usedSignatures.has(sig)) {
      usedSignatures.add(sig);
      return candidate;
    }
  }
  usedSignatures.add(sig);
  return candidate;
}

export function buildDeterministicClubCrest(index: number, seedHint?: string): ClubCrestConfig {
  if (!seedHint) {
    return {
      shape: CREST_SHAPES[index % CREST_SHAPES.length]!,
      pattern: CREST_PATTERNS[(index * 3 + 1) % CREST_PATTERNS.length]!,
      symbol: CREST_SYMBOLS[(index * 5 + 2) % CREST_SYMBOLS.length]!,
    };
  }
  const h = hashClubKey(`${seedHint}::${index}`);
  const lower = seedHint.toLowerCase();
  let shape = CREST_SHAPES[h % CREST_SHAPES.length]!;
  let pattern = CREST_PATTERNS[(h >>> 4) % CREST_PATTERNS.length]!;
  let symbol = CREST_SYMBOLS[(h >>> 9) % CREST_SYMBOLS.length]!;

  if (/(amstel|harbor|port|dock|quay|bay|coast|marina|estuary|creek)/.test(lower)) {
    symbol = h % 3 === 0 ? 'ship' : h % 3 === 1 ? 'anchor' : 'bridge';
    shape = h % 2 === 0 ? 'wreath' : 'circle';
  } else if (/(shibuya|tokyo|sumida|kansai|kobe|osaka|nagoya|siam)/.test(lower)) {
    symbol = h % 3 === 0 ? 'kirin' : h % 3 === 1 ? 'fox' : 'dragon';
    shape = h % 2 === 0 ? 'diamond' : 'heater';
  } else if (/(najd|oasis|desert|diriyah|corniche|nile|red sea|palm)/.test(lower)) {
    symbol = h % 3 === 0 ? 'crescent' : h % 3 === 1 ? 'flame' : 'crown';
    shape = h % 2 === 0 ? 'crowned' : 'oval';
  } else if (/(canal|river|rhine|thames|mersey|han|seine|elbe|isar|maas)/.test(lower)) {
    symbol = h % 3 === 0 ? 'bridge' : h % 3 === 1 ? 'seahorse' : 'dolphin';
    shape = h % 2 === 0 ? 'circle' : 'shield';
  } else if (/(alpine|atlas|valley|forest|oak|meadow|hill)/.test(lower)) {
    symbol = h % 3 === 0 ? 'tree' : h % 3 === 1 ? 'eagle' : 'wolf';
    shape = h % 2 === 0 ? 'wreath' : 'banner';
  } else if (/(star|sky|nord|sunrise|golden)/.test(lower)) {
    symbol = h % 2 === 0 ? 'star' : 'phoenix';
    shape = h % 2 === 0 ? 'diamond' : 'crowned';
  }

  return { shape, pattern, symbol };
}

export function buildDeterministicKitPattern(index: number, seedHint?: string): ClubKitPattern {
  if (!seedHint) return KIT_PATTERNS[index % KIT_PATTERNS.length]!;
  const h = hashClubKey(`KIT::${seedHint}::${index}`);
  return KIT_PATTERNS[h % KIT_PATTERNS.length]!;
}

const CONTINENTAL_NATIONS_CUPS: Record<ContinentId, { en: string; th: string }> = {
  europe: { en: 'European Nations Cup', th: 'ฟุตบอลชิงแชมป์แห่งชาติยุโรป' },
  asia: { en: 'Asian Nations Cup', th: 'ฟุตบอลชิงแชมป์แห่งชาติเอเชีย' },
  south_america: { en: 'South American Nations Cup', th: 'ฟุตบอลชิงแชมป์แห่งชาติอเมริกาใต้' },
  north_america: { en: 'North American Nations Cup', th: 'ฟุตบอลชิงแชมป์แห่งชาติอเมริกาเหนือ' },
  africa: { en: 'African Nations Cup', th: 'ฟุตบอลชิงแชมป์แห่งชาติแอฟริกา' },
  oceania: { en: 'Oceania Nations Cup', th: 'ฟุตบอลชิงแชมป์แห่งชาติโอเชียเนีย' },
};

const GRASSROOTS_ACADEMY_NAMES: Record<Nation['namingStyle'], { en: string; th: string }[]> = {
  latin: [
    { en: 'Copacabana Street XI', th: 'โคปาคาบานา สตรีต' },
    { en: 'Vila Nova Juniors', th: 'วีลา โนวา จูเนียร์ส' },
    { en: 'Santa Cruz Youth', th: 'ซานตา ครูซ ยูธ' },
    { en: 'Bela Vista Cadets', th: 'เบลา วิสตา คาเด็ตส์' },
    { en: 'Estrela Rising FC', th: 'เอสเตรลา ไรซิง' },
    { en: 'Guaiba Harbor Youth', th: 'กวยบา ฮาร์เบอร์ ยูธ' },
    { en: 'Ipanema Wanderers', th: 'อิปาเนมา วันเดอเรอร์ส' },
    { en: 'Guanabara Futures', th: 'กัวนาบารา ฟิวเจอร์ส' },
  ],
  british: [
    { en: 'Thameside Street Colts', th: 'เทมส์ไซด์ สตรีต โคลต์ส' },
    { en: 'Camden Canal Juniors', th: 'แคมเดน คาแนล จูเนียร์ส' },
    { en: 'Mersey Park Youth', th: 'เมอร์ซีย์ พาร์ก ยูธ' },
    { en: 'Hackney Marshes Rovers', th: 'แฮกนีย์ มาร์ชเชส โรเวอร์ส' },
    { en: 'Tyne Valley Cadets', th: 'ไทน์ แวลลีย์ คาเด็ตส์' },
    { en: 'Salford Quays Boys', th: 'ซัลฟอร์ด คีย์ส บอยส์' },
    { en: 'Bristol Dock Juniors', th: 'บริสตอล ด็อก จูเนียร์ส' },
    { en: 'Midlands Canal Futures', th: 'มิดแลนด์ส คาแนล ฟิวเจอร์ส' },
  ],
  iberian: [
    { en: 'Barrio Alto Youth', th: 'บาร์ริโอ อัลโต ยูธ' },
    { en: 'Triana River Colts', th: 'ตริอานา ริเวอร์ โคลต์ส' },
    { en: 'Vallecas Juniors', th: 'บาเยกัส จูเนียร์ส' },
    { en: 'Gracia Park Cadets', th: 'กราเซีย พาร์ก คาเด็ตส์' },
    { en: 'Cantabria Colts', th: 'กันตาเบรีย โคลต์ส' },
    { en: 'Nervion Futures', th: 'เนร์บิออน ฟิวเจอร์ส' },
    { en: 'Turia Academy', th: 'ตูเรีย อคาเดมี' },
    { en: 'Andalucia Boys', th: 'อันดาลูเซีย บอยส์' },
  ],
  east_asian: [
    { en: 'Shibuya Street FC', th: 'ชิบูยะ สตรีต' },
    { en: 'Han River Youth', th: 'ฮัน ริเวอร์ ยูธ' },
    { en: 'Kansai Rising Boys', th: 'คันไซ ไรซิง บอยส์' },
    { en: 'Busan Port Juniors', th: 'ปูซาน พอร์ต จูเนียร์ส' },
    { en: 'Sumida Rovers', th: 'สุมิดะ โรเวอร์ส' },
    { en: 'Aichi Youth Academy', th: 'ไอจิ ยูธ อคาเดมี' },
    { en: 'Nakanoshima Colts', th: 'นาคาโนะชิมะ โคลต์ส' },
    { en: 'Incheon Bay Futures', th: 'อินชอน เบย์ ฟิวเจอร์ส' },
  ],
  thai: [
    { en: 'Bang Kapi Street', th: 'บางกะปิ สตรีต' },
    { en: 'Lat Phrao Youth', th: 'ลาดพร้าว ยูธ' },
    { en: 'Siam Rising Academy', th: 'สยาม ไรซิง อคาเดมี' },
    { en: 'Rangsit Futures', th: 'รังสิต ฟิวเจอร์ส' },
    { en: 'Thonburi Juniors', th: 'ธนบุรี จูเนียร์ส' },
    { en: 'Nonthaburi Rovers', th: 'นนทบุรี โรเวอร์ส' },
    { en: 'Phra Khanong FC', th: 'พระโขนง ยูธ' },
    { en: 'Sukhumvit Colts', th: 'สุขุมวิท โคลต์ส' },
  ],
  african: [
    { en: 'Soweto Street Stars', th: 'โซเวโต สตรีต สตาร์ส' },
    { en: 'Surulere Youth FC', th: 'ซูรูเลเร ยูธ' },
    { en: 'Kumasi Golden Boys', th: 'คูมาซี โกลเดน บอยส์' },
    { en: 'Medina Dakar Colts', th: 'เมดินา ดาการ์ โคลต์ส' },
    { en: 'Kibera Rising FC', th: 'คิเบรา ไรซิง' },
    { en: 'Abobo Academy', th: 'อาโบโบ อคาเดมี' },
    { en: 'Zanzibar Rovers', th: 'แซนซิบาร์ โรเวอร์ส' },
    { en: 'Atlas Foothill Youth', th: 'แอตลาส ฟุตฮิลล์ ยูธ' },
  ],
  nordic: [
    { en: 'Fjordvik Academy', th: 'ฟยอร์ดวิก อคาเดมี' },
    { en: 'Oslo Harbor Youth', th: 'ออสโล ฮาร์เบอร์ ยูธ' },
    { en: 'Nordkapp Juniors', th: 'นอร์ดแคปป์ จูเนียร์ส' },
    { en: 'Malmo Dockside FC', th: 'มัลเมอ ด็อกไซด์' },
    { en: 'Uppsala Rovers', th: 'อุปซอลา โรเวอร์ส' },
    { en: 'Reykjavik Colts', th: 'เรคยาวิก โคลต์ส' },
    { en: 'Aarhus Cadets', th: 'ออร์ฮูส คาเด็ตส์' },
    { en: 'Bergen Rising FC', th: 'แบร์เกน ไรซิง' },
  ],
  germanic: [
    { en: 'Isar Valley Youth', th: 'อีซาร์ แวลลีย์ ยูธ' },
    { en: 'Ruhr Street Colts', th: 'รูห์ร สตรีต โคลต์ส' },
    { en: 'Elbe Harbor Juniors', th: 'เอลเบ ฮาร์เบอร์ จูเนียร์ส' },
    { en: 'Neckar Cadets', th: 'เน็คคาร์ คาเด็ตส์' },
    { en: 'Limmat Youth XI', th: 'ลิมมัต ยูธ' },
    { en: 'Prater Park Rovers', th: 'พราเทอร์ พาร์ก โรเวอร์ส' },
    { en: 'Rhine Canal Boys', th: 'ไรน์ คาแนล บอยส์' },
    { en: 'Alpine Futures', th: 'อัลไพน์ ฟิวเจอร์ส' },
  ],
  dutch: [
    { en: 'Amstel Youth XI', th: 'อัมสเทล ยูธ' },
    { en: 'Maas Dock Juniors', th: 'มาส ด็อก จูเนียร์ส' },
    { en: 'Brabant Colts', th: 'บราแบนต์ โคลต์ส' },
    { en: 'Scheldt Cadets', th: 'เชลด์ คาเด็ตส์' },
    { en: 'Utrecht Canal Rovers', th: 'อูเทรคต์ คาแนล โรเวอร์ส' },
    { en: 'Flanders Academy', th: 'ฟลานเดอร์ส อคาเดมี' },
    { en: 'Haarlem Futures', th: 'ฮาร์เลม ฟิวเจอร์ส' },
    { en: 'Zenne Valley Boys', th: 'เซนเน แวลลีย์ บอยส์' },
  ],
  turkish: [
    { en: 'Bosphorus Youth XI', th: 'บอสฟอรัส ยูธ' },
    { en: 'Golden Horn Colts', th: 'โกลเดน ฮอร์น โคลต์ส' },
    { en: 'Anatolia Juniors', th: 'อนาโตเลีย จูเนียร์ส' },
    { en: 'Kadikoy Street FC', th: 'คาดึคอย สตรีต' },
    { en: 'Aegean Coast Rovers', th: 'อีเจียน โคสต์ โรเวอร์ส' },
    { en: 'Marmara Cadets', th: 'มาร์มารา คาเด็ตส์' },
    { en: 'Cappadocia Futures', th: 'คัปปาโดเกีย ฟิวเจอร์ส' },
    { en: 'Black Sea Boys', th: 'แบล็กซี บอยส์' },
  ],
  arabic: [
    { en: 'Najd Oasis Youth', th: 'นัจด์ โอเอซิส ยูธ' },
    { en: 'Corniche Street XI', th: 'คอร์นิช สตรีต' },
    { en: 'Dubai Creek Juniors', th: 'ดูไบ ครีก จูเนียร์ส' },
    { en: 'Red Sea Colts', th: 'เรดซี โคลต์ส' },
    { en: 'Nile Delta Cadets', th: 'ไนล์ เดลตา คาเด็ตส์' },
    { en: 'Al Ain Palm Academy', th: 'อัล ไอน์ ปาล์ม อคาเดมี' },
    { en: 'Diriyah Futures', th: 'ดิริยาห์ ฟิวเจอร์ส' },
    { en: 'Delta Rovers', th: 'เดลตา โรเวอร์ส' },
  ],
};

function makeClubShortCode(name: string, fallbackCode: string): string {
  const words = name
    .replace(/[^A-Za-z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && w !== 'FC' && w !== 'SC');
  if (words.length >= 3) {
    return `${words[0]![0]}${words[1]![0]}${words[2]![0]}`.toUpperCase();
  }
  if (words.length === 2) {
    return `${words[0]!.slice(0, 2)}${words[1]![0]}`.toUpperCase();
  }
  const letters = (words[0] ?? fallbackCode).replace(/[^A-Za-z]/g, '');
  return (letters + fallbackCode).slice(0, 3).toUpperCase();
}

export function formatCleanClubShortCode(raw: string, fallbackName = 'FC'): string {
  const trimmed = (raw ?? '').trim().toUpperCase();
  const baseToken = trimmed.includes('_') ? trimmed.split('_')[0]! : trimmed;
  const alphaNum = baseToken.replace(/[^A-Z0-9]/g, '');
  if (alphaNum.length >= 2) {
    return alphaNum.slice(0, 3);
  }
  const rawClean = trimmed.replace(/[^A-Z0-9]/g, '');
  if (rawClean.length >= 2) {
    return rawClean.slice(0, 3);
  }
  return makeClubShortCode(fallbackName, 'FC');
}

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

const LEGACY_CLUB_COLORS: [string, string, string][] = [
  ['#dc2626', '#f8fafc', '#facc15'],
  ['#1d4ed8', '#f8fafc', '#38bdf8'],
  ['#15803d', '#f8fafc', '#eab308'],
  ['#7c3aed', '#f8fafc', '#c4b5fd'],
  ['#ea580c', '#111827', '#fde047'],
  ['#0f172a', '#eab308', '#f8fafc'],
  ['#be123c', '#38bdf8', '#f8fafc'],
  ['#0d9488', '#0f172a', '#99f6e4'],
];

const CLUB_COLORS: [string, string, string][] = [
  ['#1d4ed8', '#f8fafc', '#38bdf8'],
  ['#15803d', '#f8fafc', '#eab308'],
  ['#7c3aed', '#f8fafc', '#c4b5fd'],
  ['#ea580c', '#111827', '#fde047'],
  ['#0f172a', '#eab308', '#f8fafc'],
  ['#be123c', '#38bdf8', '#f8fafc'],
  ['#0d9488', '#0f172a', '#99f6e4'],
  ['#dc2626', '#f8fafc', '#facc15'],
  ['#0284c7', '#0f172a', '#fde047'],
  ['#16a34a', '#052e16', '#facc15'],
  ['#b91c1c', '#111827', '#f8fafc'],
  ['#4338ca', '#f8fafc', '#38bdf8'],
  ['#d97706', '#1e293b', '#fef08a'],
  ['#9333ea', '#0f172a', '#f472b6'],
  ['#0f766e', '#f8fafc', '#fde047'],
  ['#e11d48', '#1e293b', '#38bdf8'],
  ['#2563eb', '#facc15', '#f8fafc'],
  ['#047857', '#ecfdf5', '#34d399'],
  ['#7f1d1d', '#38bdf8', '#facc15'],
  ['#1e3a8a', '#facc15', '#f8fafc'],
  ['#334155', '#38bdf8', '#facc15'],
  ['#c026d3', '#0f172a', '#f8fafc'],
  ['#ca8a04', '#111827', '#f8fafc'],
  ['#0891b2', '#f8fafc', '#fde047'],
];

export function isLegacyGenericGrassrootsVisual(club: Club): boolean {
  if (!club.crest) return true;
  if (club.tier !== 0) return false;
  for (let i = 0; i < 8; i++) {
    const legacyCols = LEGACY_CLUB_COLORS[i]!;
    const legacyShape = CREST_SHAPES[i % 5]!;
    const legacyPattern = CREST_PATTERNS[(i * 3 + 1) % 7]!;
    const legacySymbol = CREST_SYMBOLS[(i * 5 + 2) % 7]!;
    if (
      club.primaryColor === legacyCols[0] &&
      club.secondaryColor === legacyCols[1] &&
      club.accentColor === legacyCols[2] &&
      club.crest.shape === legacyShape &&
      club.crest.pattern === legacyPattern &&
      club.crest.symbol === legacySymbol
    ) {
      return true;
    }
  }
  return false;
}

export function buildUniqueGrassrootsVisuals(
  clubId: string,
  nameEn: string,
  nationId: string,
  index: number,
  usedSignatures?: Set<string>,
): {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  kitPattern: ClubKitPattern;
  crest: ClubCrestConfig;
} {
  const hint = `${clubId}::${nameEn}::${nationId}`;
  const h = hashClubKey(hint);
  const colorIdx = (h + index * 5) % CLUB_COLORS.length;
  let colors = CLUB_COLORS[colorIdx]!;
  const kitPattern = buildDeterministicKitPattern(index, hint);
  let crest = buildDeterministicClubCrest(index, hint);

  if (usedSignatures) {
    // Prefer distinct color palette inside same league too
    for (let cStep = 0; cStep < CLUB_COLORS.length; cStep++) {
      const altColors = CLUB_COLORS[(colorIdx + cStep) % CLUB_COLORS.length]!;
      const testSig = clubCrestSignature(altColors[0], altColors[1], crest);
      if (!usedSignatures.has(testSig)) {
        colors = altColors;
        break;
      }
    }
    crest = ensureUniqueClubCrest(crest, colors[0], colors[1], hint, usedSignatures);
  }

  return {
    primaryColor: colors[0],
    secondaryColor: colors[1],
    accentColor: colors[2],
    kitPattern,
    crest,
  };
}

const TACTICS: TacticalStyle[] = [
  'gegenpress',
  'counter',
  'tiki_taka',
  'low_block',
  'wing_play',
];

export function rollBirthDestiny(
  seed: string,
  preferredPosition: PositionGroup = 'FWD',
): BirthDestiny {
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

  const talents = rollBirthTalents(seed);
  const tMods = computeTalentModifiers(talents);

  const injuryProneness = Math.min(
    90,
    Math.max(8, Math.round(rng.int(15, 78) * tMods.injuryRiskMult)),
  );
  const tierPotentialBias =
    nation.regionTier === 1 ? 4 : nation.regionTier === 2 ? 2 : nation.regionTier === 3 ? 0 : -2;
  const hiddenPotentialCeiling = Math.min(
    99,
    Math.max(62, rng.int(68, 96) + tierPotentialBias + tMods.potentialBonus),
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
    talents,
    innateSignatureMoveId: rollStartingSignatureMove(seed, preferredPosition).id,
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
  const tMods = computeTalentModifiers(birth.talents);

  const rollStat = (key: keyof Attributes, bonus: number) => {
    const talentBoost = tMods.attributeBonuses[key] ?? 0;
    return Math.min(82, Math.max(24, base + bonus + talentBoost + rng.int(-4, 5)));
  };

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
    acceleration: rollStat('acceleration', (isFwd || isAm ? 8 : isGk ? -4 : 2) + buildSpeedBonus),
    sprintSpeed: rollStat('sprintSpeed', (isFwd || isDef ? 7 : isGk ? -5 : 2) + buildSpeedBonus),
    finishing: rollStat('finishing', isFwd ? 14 : isAm ? 7 : isCm ? 2 : -10),
    shotPower: rollStat(
      'shotPower',
      (isFwd || isAm ? 9 : isDm ? 5 : -2) + Math.floor(buildStrengthBonus / 2),
    ),
    longShots: rollStat('longShots', isAm || isCm ? 8 : isFwd ? 5 : -6),
    shortPassing: rollStat('shortPassing', isCm || isAm || isDm ? 12 : isGk ? 2 : 4),
    vision: rollStat('vision', isAm || isCm ? 12 : isDm ? 7 : 1),
    crossing: rollStat('crossing', isAm || isDef ? 6 : isFwd ? 3 : -4),
    dribbling: rollStat('dribbling', isFwd || isAm ? 11 : isCm ? 7 : -6),
    ballControl: rollStat('ballControl', isFwd || isAm || isCm ? 10 : 2),
    tackling: rollStat('tackling', isDef || isDm ? 13 : isCm ? 5 : -12),
    marking: rollStat('marking', isDef || isDm ? 12 : isCm ? 4 : -12),
    heading: rollStat('heading', (isDef || isFwd ? 7 : 0) + buildHeadingBonus),
    stamina: rollStat('stamina', (isCm || isDm ? 10 : 4) + Math.floor(birth.gritBonus / 2)),
    strength: rollStat('strength', (isDef || isDm ? 6 : 0) + buildStrengthBonus),
    agility: rollStat('agility', (isFwd || isAm || isGk ? 7 : 2) + buildSpeedBonus),
    composure: rollStat('composure', 4 + Math.floor(birth.gritBonus / 2)),
    workRate: rollStat('workRate', 6 + birth.gritBonus),
    positioning: rollStat('positioning', isFwd || isDef || isGk ? 9 : 5),
    reflexes: rollStat('reflexes', isGk ? 20 : -18),
    handling: rollStat('handling', isGk ? 19 : -19),
    distribution: rollStat('distribution', isGk ? 15 : -12),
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
    skinTone: rng.int(0, EXPANDED_APPEARANCE_LIMITS.skinTone - 1),
    hairStyle: rng.int(0, EXPANDED_APPEARANCE_LIMITS.hairStyle - 1),
    hairColor: rng.int(0, EXPANDED_APPEARANCE_LIMITS.hairColor - 1),
    hairHighlight: rng.chance(0.32) ? rng.int(1, EXPANDED_APPEARANCE_LIMITS.hairHighlight - 1) : 0,
    highlightColor: rng.int(0, EXPANDED_APPEARANCE_LIMITS.highlightColor - 1),
    facialHair: gender === 'male' ? rng.int(0, EXPANDED_APPEARANCE_LIMITS.facialHair - 1) : 0,
    eyebrowStyle: rng.int(0, EXPANDED_APPEARANCE_LIMITS.eyebrowStyle - 1),
    eyeShape: rng.int(0, EXPANDED_APPEARANCE_LIMITS.eyeShape - 1),
    eyeColor: rng.int(0, EXPANDED_APPEARANCE_LIMITS.eyeColor - 1),
    faceShape: rng.int(0, EXPANDED_APPEARANCE_LIMITS.faceShape - 1),
    expression: rng.int(0, EXPANDED_APPEARANCE_LIMITS.expression - 1),
    marking: rng.chance(0.28) ? rng.int(1, EXPANDED_APPEARANCE_LIMITS.marking - 1) : 0,
    accessory: rng.chance(0.3) ? rng.int(1, EXPANDED_APPEARANCE_LIMITS.accessory - 1) : 0,
    wristGear: rng.chance(0.35) ? rng.int(1, EXPANDED_APPEARANCE_LIMITS.wristGear - 1) : 0,
    kitStyle: rng.int(0, EXPANDED_APPEARANCE_LIMITS.kitStyle - 1),
    offPitchOutfit: rng.chance(0.45) ? rng.int(1, EXPANDED_APPEARANCE_LIMITS.offPitchOutfit - 1) : 0,
  };
}

export function rollRandomAppearance(seed: string, gender: Gender): AppearanceConfig {
  const rng = createRng(`APP::${seed}::${gender}`);
  return createRandomAppearance(rng, gender);
}

export function resolveStartingClubId(birth: BirthDestiny, leagues: League[]): string {
  const nationLeagues = leagues.filter((l) => l.nationId === birth.nationId);
  if (birth.familyWealth === 'wealthy' && birth.regionTier <= 2) {
    const proStarter =
      nationLeagues.find((l) => l.tier === 3) ??
      nationLeagues.find((l) => l.tier === 2);
    if (proStarter && proStarter.clubIds.length > 0) {
      return proStarter.clubIds[0]!;
    }
  }
  const t0 = nationLeagues.find((l) => l.tier === 0);
  if (t0 && t0.clubIds.length > 0) {
    return t0.clubIds[0]!;
  }
  const lowestTier = [...nationLeagues].sort((a, b) => b.tier - a.tier)[0];
  if (lowestTier && lowestTier.clubIds.length > 0) {
    return lowestTier.clubIds[0]!;
  }
  return leagues[0]!.clubIds[0]!;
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

  const codeToClubIdByNation: Record<string, string> = {};
  const globalCodeToClubId: Record<string, string> = {};
  const pendingRivals: { clubId: string; nationId: string; rivalCode: string }[] = [];
  const usedCrestSignatures = new Set<string>();

  // 1. Instantiate ALL 38+ curated global leagues & 500+ copyright-safe clubs
  for (const spec of GLOBAL_LEAGUE_CATALOG) {
    const nation = NATIONS.find((n) => n.id === spec.nationId);
    const currencyMult = nation?.currencyMultiplier ?? 1;
    const clubIds: string[] = [];

    for (const cSpec of spec.clubs) {
      const cId = `club_${spec.nationId}_t${spec.tier}_${cSpec.code.toLowerCase()}`;
      const baseStrength =
        spec.tier === 0
          ? 42 + Math.round((cSpec.rep - 20) * 0.4)
          : Math.max(44, Math.min(93, Math.round(cSpec.rep * 0.88 + (4 - Math.min(3, spec.tier)) * 1.5)));
      const uniqueCrest = ensureUniqueClubCrest(
        cSpec.crest,
        cSpec.colors[0],
        cSpec.colors[1],
        `${cId}::${cSpec.nameEn}`,
        usedCrestSignatures,
      );

      clubs[cId] = {
        id: cId,
        name: cSpec.nameEn,
        nameTh: enforceThaiBilateralSpacing(cSpec.nameTh),
        shortCode: formatCleanClubShortCode(cSpec.code, cSpec.nameEn),
        nationId: spec.nationId,
        continent: spec.continent,
        leagueId: spec.id,
        tier: spec.tier,
        reputation: cSpec.rep,
        ambition: Math.min(99, Math.max(20, cSpec.rep + rng.int(-3, 5))),
        budget: Math.round(cSpec.rep * cSpec.rep * 420 * currencyMult),
        stadiumName: cSpec.stadiumEn,
        stadiumNameTh: enforceThaiBilateralSpacing(cSpec.stadiumTh),
        stadiumCapacity: cSpec.capacity,
        tacticalStyle: cSpec.tactic,
        managerName:
          cId === DREAM_TEAM_CLUB_ID
            ? DREAM_TEAM_STAFF.managerName
            : `${rng.pick(FIRST_NAMES_M)} ${rng.pick(LAST_NAMES)}`,
        managerPatience: rng.int(35, 85),
        primaryColor: cSpec.colors[0],
        secondaryColor: cSpec.colors[1],
        accentColor: cSpec.colors[2],
        kitPattern: cSpec.kitPattern,
        crest: uniqueCrest,
        attackRating: Math.min(95, Math.max(38, baseStrength + rng.int(-2, 2))),
        midfieldRating: Math.min(95, Math.max(38, baseStrength + rng.int(-2, 2))),
        defenseRating: Math.min(95, Math.max(38, baseStrength + rng.int(-2, 2))),
      };

      clubIds.push(cId);
      codeToClubIdByNation[`${spec.nationId}::${cSpec.code}`] = cId;
      globalCodeToClubId[cSpec.code] = cId;
      if (cSpec.rivalCode) {
        pendingRivals.push({ clubId: cId, nationId: spec.nationId, rivalCode: cSpec.rivalCode });
      }
    }

    leagues.push({
      id: spec.id,
      nameEn: spec.nameEn,
      nameTh: enforceThaiBilateralSpacing(spec.nameTh),
      nationId: spec.nationId,
      continent: spec.continent,
      tier: spec.tier,
      promoteCount: spec.promoteCount,
      relegateCount: spec.relegateCount,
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

  // Wire catalog rivalries across tiers & cross-city pairs
  for (const rel of pendingRivals) {
    const targetId =
      codeToClubIdByNation[`${rel.nationId}::${rel.rivalCode}`] ??
      globalCodeToClubId[rel.rivalCode];
    if (targetId && targetId !== rel.clubId && clubs[rel.clubId]) {
      clubs[rel.clubId]!.rivalClubId = targetId;
    }
  }

  // 2. Ensure Home Nation has a Tier 0 Grassroots Youth Circuit if not already in catalog
  const existingHomeT0 = leagues.find((l) => l.nationId === homeNation.id && l.tier === 0);
  if (!existingHomeT0) {
    const grassrootsId = `lg_${homeNation.id}_t0`;
    const grassrootsClubIds: string[] = [];
    const academyPool = GRASSROOTS_ACADEMY_NAMES[homeNation.namingStyle];
    const continent = homeNation.continent ?? 'europe';

    for (let i = 0; i < 8; i++) {
      const cId = `club_${homeNation.id}_t0_${i}`;
      const entry = academyPool[i % academyPool.length]!;
      const visuals = buildUniqueGrassrootsVisuals(
        cId,
        entry.en,
        homeNation.id,
        i,
        usedCrestSignatures,
      );
      const baseRating = 44 + rng.int(-3, 5) + Math.round(homeNation.academyInfrastructure * 0.08);
      clubs[cId] = {
        id: cId,
        name: entry.en,
        nameTh: enforceThaiBilateralSpacing(entry.th),
        shortCode: formatCleanClubShortCode(makeClubShortCode(entry.en, homeNation.code), entry.en),
        nationId: homeNation.id,
        continent,
        leagueId: grassrootsId,
        tier: 0,
        reputation: 20 + rng.int(0, 10),
        ambition: 35 + rng.int(0, 15),
        budget: 25000,
        stadiumName: `${entry.en} Community Pitch`,
        stadiumNameTh: enforceThaiBilateralSpacing(`สนามชุมชน ${entry.th}`),
        stadiumCapacity: rng.int(500, 1800),
        tacticalStyle: rng.pick(TACTICS),
        managerName: `${rng.pick(FIRST_NAMES_M)} ${rng.pick(LAST_NAMES)}`,
        managerPatience: rng.int(45, 85),
        primaryColor: visuals.primaryColor,
        secondaryColor: visuals.secondaryColor,
        accentColor: visuals.accentColor,
        kitPattern: visuals.kitPattern,
        crest: visuals.crest,
        attackRating: baseRating,
        midfieldRating: baseRating,
        defenseRating: baseRating,
      };
      grassrootsClubIds.push(cId);
    }

    for (let i = 0; i < grassrootsClubIds.length; i += 2) {
      const a = clubs[grassrootsClubIds[i]!]!;
      const b = clubs[grassrootsClubIds[i + 1]!]!;
      a.rivalClubId = b.id;
      b.rivalClubId = a.id;
    }

    leagues.push({
      id: grassrootsId,
      nameEn: `${homeNation.nameEn} Grassroots Youth Circuit`,
      nameTh: enforceThaiBilateralSpacing(`ลีกเยาวชนรากหญ้า ${homeNation.nameTh}`),
      nationId: homeNation.id,
      continent,
      tier: 0,
      promoteCount: 0,
      relegateCount: 0,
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
  }

  const startingClubId = resolveStartingClubId(birth, leagues);
  const startingLeague = leagues.find((l) => l.clubIds.includes(startingClubId))!;
  const teammates = generateTeammatesForClub(
    clubs[startingClubId]!,
    gender,
    `TEAM::${seed}::${startingClubId}`,
  );
  const fixtures = generateSeasonFixturesForLeague(startingLeague, clubs, 1, homeNation);

  const worldCohortStars = generateInitialCohortStars({ seed, nations: NATIONS, clubs });
  const internationalCycle = buildInternationalCycleState(1, { seed, nations: NATIONS });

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
    scoutWatchlist: [],
    loyaltyCounterOffer: null,
    aiReport: {
      recentMoves: [],
      lastProcessedWeek: 0,
    },
    prodigyRivals: [],
    internationalCycle,
    worldCohortStars,
    teamOfTheEraHistory: [],
    clubEvolution: {},
    records: {
      mostCareerGoals: { holder: 'V. Ribeiro', value: 420, isPlayer: false },
      mostCareerAssists: { holder: 'L. Montoya', value: 245, isPlayer: false },
      mostSeasonGoals: { holder: 'G. Kessler', value: 44, isPlayer: false },
      mostNationalCaps: { holder: 'M. Takahashi', value: 162, isPlayer: false },
      mostWorldBestAwards: { holder: 'A. Duarte', value: 5, isPlayer: false },
    },
    newsFeed: [
      {
        id: 'news_init',
        week: 1,
        season: 1,
        textEn: `A new football journey begins in ${homeNation.nameEn} with ${clubs[startingClubId]!.name}.`,
        textTh: enforceThaiBilateralSpacing(
          `การเดินทางลูกหนังครั้งใหม่เริ่มต้นขึ้นที่ ${homeNation.nameTh} กับสโมสร ${clubs[startingClubId]!.nameTh ?? clubs[startingClubId]!.name}`,
        ),
      },
    ],
  };
}

function resolveDreamTeamArchetype(name: string): {
  archetype: 'playful_joker' | 'quiet_pro' | 'fierce_captain' | 'cocky_rival' | 'supportive_friend';
  roleTag: 'best_friend' | 'position_rival' | 'mentor' | 'captain' | 'tension' | 'teammate';
} {
  switch (name) {
    case 'Wai':
      return { archetype: 'cocky_rival', roleTag: 'position_rival' };
    case 'Jeng':
      return { archetype: 'cocky_rival', roleTag: 'position_rival' };
    case 'Man':
      return { archetype: 'playful_joker', roleTag: 'teammate' };
    case 'Natee':
      return { archetype: 'quiet_pro', roleTag: 'mentor' };
    case 'Gino':
      return { archetype: 'supportive_friend', roleTag: 'best_friend' };
    case 'Ohm':
      return { archetype: 'fierce_captain', roleTag: 'captain' };
    case 'Bonus':
      return { archetype: 'quiet_pro', roleTag: 'mentor' };
    case 'iPhone':
      return { archetype: 'playful_joker', roleTag: 'teammate' };
    case 'Smart':
      return { archetype: 'quiet_pro', roleTag: 'teammate' };
    case 'Ter':
      return { archetype: 'fierce_captain', roleTag: 'mentor' };
    default:
      return { archetype: 'supportive_friend', roleTag: 'teammate' };
  }
}

export function generateTeammatesForClub(club: Club, gender: Gender, seed: string) {
  const rng = createRng(seed);
  if (isDreamTeamClub(club)) {
    return DREAM_TEAM_SQUAD_SPECS.map((spec) => {
      const meta = resolveDreamTeamArchetype(spec.name);
      return {
        id: spec.id,
        name: spec.name,
        age: spec.age,
        role: spec.role,
        ovr: spec.ovr,
        potential: spec.potential,
        relationship:
          spec.name === 'Wai'
            ? rng.int(-15, 25)
            : spec.name === 'Jeng'
              ? rng.int(15, 45)
              : spec.name === 'Gino'
                ? rng.int(55, 82)
                : rng.int(42, 78),
        isRival: spec.name === 'Jeng' || spec.name === 'Wai',
        goalsSeason: 0,
        assistsSeason: 0,
        appearance: createRandomAppearance(rng, gender),
        archetype: meta.archetype,
        roleTag: meta.roleTag,
      };
    });
  }

  const roles: PlayerRole[] = ['GK', 'LB', 'CB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
  const firstPool = gender === 'male' ? FIRST_NAMES_M : FIRST_NAMES_F;
  const archetypes: Array<
    'playful_joker' | 'quiet_pro' | 'fierce_captain' | 'cocky_rival' | 'supportive_friend'
  > = ['quiet_pro', 'supportive_friend', 'fierce_captain', 'playful_joker', 'cocky_rival'];

  return roles.map((role, idx) => {
    const ovr = Math.min(92, Math.max(40, club.midfieldRating + rng.int(-6, 5)));
    const isRival = idx === 10 && rng.chance(0.45);
    const archetype = isRival
      ? 'cocky_rival'
      : idx === 2
        ? 'fierce_captain'
        : idx === 7
          ? 'supportive_friend'
          : archetypes[(idx + rng.int(0, 4)) % archetypes.length]!;
    const roleTag: 'best_friend' | 'position_rival' | 'mentor' | 'captain' | 'tension' | 'teammate' =
      isRival
        ? 'position_rival'
        : idx === 2
          ? 'captain'
          : idx === 7
            ? 'best_friend'
            : idx === 0 || idx === 5
              ? 'mentor'
              : 'teammate';
    const relationship =
      roleTag === 'best_friend'
        ? rng.int(58, 78)
        : roleTag === 'position_rival'
          ? rng.int(5, 32)
          : rng.int(24, 65);
    return {
      id: `tm_${club.id}_${idx}`,
      name: `${rng.pick(firstPool)} ${rng.pick(LAST_NAMES)}`,
      age: rng.int(17, 33),
      role,
      ovr,
      potential: Math.min(95, ovr + rng.int(1, 14)),
      relationship,
      isRival,
      goalsSeason: 0,
      assistsSeason: 0,
      appearance: createRandomAppearance(rng, gender),
      archetype,
      roleTag,
    };
  });
}

const RESERVED_CUP_WEEKS = new Set([4, 8, 12, 16, 20, 24, 28, 32, 36, 38]);
const LEAGUE_WEEK_SLOTS = Array.from({ length: 40 }, (_, i) => i + 1).filter(
  (w) => !RESERVED_CUP_WEEKS.has(w),
);

export function generateSeasonFixturesForLeague(
  league: League,
  clubs: Record<string, Club>,
  season: number,
  playerHomeNation?: Nation,
  focusClubId?: string,
): Fixture[] {
  const teamIds = [...league.clubIds];
  const fixtures: Fixture[] = [];
  const n = teamIds.length;
  if (n < 2) return fixtures;

  const anchorClubId = focusClubId && teamIds.includes(focusClubId) ? focusClubId : teamIds[0]!;
  const anchorClub = clubs[anchorClubId]!;
  const leagueNation = NATIONS.find((nat) => nat.id === league.nationId) ?? NATIONS[0]!;
  const continent: ContinentId = league.continent ?? leagueNation.continent ?? 'europe';
  const leagueTrophyId = resolveCompetitionTrophyId({
    competitionType: league.tier === 0 ? 'grassroots' : 'league',
    nationId: league.nationId,
    continent,
    leagueId: league.id,
  });

  // Generate round pairings for double round-robin (or triple if <= 6 clubs) with BYE padding for odd-sized leagues
  const paddedIds = n % 2 === 1 ? [...teamIds, '__BYE__'] : [...teamIds];
  const m = paddedIds.length;
  const rotating = paddedIds.slice(1);
  const roundPairings: { home: string; away: string }[][] = [];
  const halves = n <= 6 ? 3 : 2;
  for (let half = 0; half < halves; half++) {
    const list = [...rotating];
    for (let r = 0; r < m - 1; r++) {
      const roundOrder = [paddedIds[0]!, ...list];
      const matches: { home: string; away: string }[] = [];
      for (let i = 0; i < m / 2; i++) {
        const home = half % 2 === 0 ? roundOrder[i]! : roundOrder[m - 1 - i]!;
        const away = half % 2 === 0 ? roundOrder[m - 1 - i]! : roundOrder[i]!;
        if (home === '__BYE__' || away === '__BYE__') continue;
        matches.push({ home, away });
      }
      roundPairings.push(matches);
      const last = list.pop()!;
      list.unshift(last);
    }
  }

  // Spread rounds cleanly across the 30 open league weeks in 1..40 (Week 1 always included)
  const totalRounds = roundPairings.length;
  for (let idx = 0; idx < totalRounds; idx++) {
    const slotIdx = Math.min(
      LEAGUE_WEEK_SLOTS.length - 1,
      Math.floor((idx * LEAGUE_WEEK_SLOTS.length) / totalRounds),
    );
    const week = LEAGUE_WEEK_SLOTS[slotIdx]!;
    const matches = roundPairings[idx]!;
    matches.forEach((m, i) => {
      const hClub = clubs[m.home];
      const aClub = clubs[m.away];
      const isDerby = Boolean(
        hClub &&
          aClub &&
          (hClub.rivalClubId === aClub.id || aClub.rivalClubId === hClub.id),
      );
      fixtures.push({
        id: `fix_s${season}_w${week}_r${idx}_${i}`,
        week,
        competitionType: league.tier === 0 ? 'grassroots' : 'league',
        competitionNameEn: league.nameEn,
        competitionNameTh: league.nameTh,
        trophyId: leagueTrophyId,
        homeClubId: m.home,
        awayClubId: m.away,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        isDerby,
      });
    });
  }

  // Domestic clubs pool for cross-tier knockout cups
  const domesticPool = Object.values(clubs).filter(
    (c) => c.nationId === league.nationId && c.id !== anchorClubId && (league.tier === 0 ? c.tier === 0 : c.tier >= 1),
  );
  const pickDomesticOpp = (offset: number): Club => {
    if (domesticPool.length > 0) {
      return domesticPool[(season * 3 + offset) % domesticPool.length]!;
    }
    const fallbackId = teamIds[(offset + 1) % n]!;
    return clubs[fallbackId]!;
  };

  // Week 4: Season-Opening Domestic Super Cup (Community Shield / Champions Cup) for Tier 1 clubs
  if (league.tier === 1) {
    const superOpp = pickDomesticOpp(1);
    const superMeta = resolveCompetitionMetadata({
      competitionType: 'super_cup',
      nationId: league.nationId,
      nationEn: leagueNation.nameEn,
      nationTh: leagueNation.nameTh,
      continent,
      clubReputation: anchorClub.reputation,
      league,
      club: anchorClub,
    });
    fixtures.push({
      id: `cup_super_s${season}_w4`,
      week: 4,
      competitionType: 'super_cup',
      competitionNameEn: superMeta.nameEn,
      competitionNameTh: superMeta.nameTh,
      trophyId: superMeta.trophyId,
      homeClubId: anchorClubId,
      awayClubId: superOpp.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      isDerby: anchorClub.rivalClubId === superOpp.id || superOpp.rivalClubId === anchorClub.id,
    });
  }

  // Week 8, 16, 24: Domestic Knockout Cup (or Youth Shield for Tier 0)
  const domMeta = resolveCompetitionMetadata({
    competitionType: 'domestic_cup',
    nationId: league.nationId,
    nationEn: leagueNation.nameEn,
    nationTh: leagueNation.nameTh,
    continent,
    clubReputation: anchorClub.reputation,
    league,
    club: anchorClub,
  });
  const cupTitleEn =
    league.tier === 0 ? `${leagueNation.nameEn} Youth Shield` : domMeta.nameEn;
  const cupTitleTh = enforceThaiBilateralSpacing(
    league.tier === 0 ? `โล่เยาวชน ${leagueNation.nameTh}` : domMeta.nameTh,
  );
  for (const [idx, cupWeek] of [8, 16, 24].entries()) {
    const opp = pickDomesticOpp(idx + 2);
    const hostFirst = idx % 2 === 0;
    fixtures.push({
      id: `cup_dom_s${season}_w${cupWeek}`,
      week: cupWeek,
      competitionType: 'domestic_cup',
      competitionNameEn: cupWeek === 24 ? `${cupTitleEn} Final` : cupTitleEn,
      competitionNameTh:
        cupWeek === 24 ? enforceThaiBilateralSpacing(`${cupTitleTh} รอบชิงชนะเลิศ`) : cupTitleTh,
      trophyId: domMeta.trophyId,
      homeClubId: hostFirst ? anchorClubId : opp.id,
      awayClubId: hostFirst ? opp.id : anchorClubId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      isDerby: anchorClub.rivalClubId === opp.id || opp.rivalClubId === anchorClub.id,
    });
  }

  // Week 12: National League Cup (Pro tiers 1..3) or Regional Youth Showcase (Tier 0)
  {
    const opp12 = pickDomesticOpp(5);
    const isPro = league.tier >= 1;
    const lgMeta = resolveCompetitionMetadata({
      competitionType: 'league_cup',
      nationId: league.nationId,
      nationEn: leagueNation.nameEn,
      nationTh: leagueNation.nameTh,
      continent,
      clubReputation: anchorClub.reputation,
      league,
      club: anchorClub,
    });
    fixtures.push({
      id: `cup_lg_s${season}_w12`,
      week: 12,
      competitionType: isPro ? 'league_cup' : 'domestic_cup',
      competitionNameEn: isPro ? lgMeta.nameEn : `${leagueNation.nameEn} Academy Cup`,
      competitionNameTh: enforceThaiBilateralSpacing(
        isPro ? lgMeta.nameTh : `อคาเดมีคัพ ${leagueNation.nameTh}`,
      ),
      trophyId: lgMeta.trophyId,
      homeClubId: anchorClubId,
      awayClubId: opp12.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      isDerby: anchorClub.rivalClubId === opp12.id || opp12.rivalClubId === anchorClub.id,
    });
  }

  // Week 28 & 36: Continental Champions Cup / Global Club Cup for Tier 1 (or League Cup Final for T2/T3)
  if (league.tier === 1) {
    const continentalOppPool = Object.values(clubs).filter(
      (c) => c.continent === continent && c.tier === 1 && c.nationId !== league.nationId,
    );
    const contOpp =
      continentalOppPool.length > 0
        ? continentalOppPool[(season * 7 + anchorClub.reputation) % continentalOppPool.length]!
        : pickDomesticOpp(7);
    const contMeta = resolveCompetitionMetadata({
      competitionType: 'continental_cup',
      nationId: league.nationId,
      nationEn: leagueNation.nameEn,
      nationTh: leagueNation.nameTh,
      continent,
      clubReputation: anchorClub.reputation,
      league,
      club: anchorClub,
    });
    fixtures.push({
      id: `cup_cont_s${season}_w28`,
      week: 28,
      competitionType: 'continental_cup',
      competitionNameEn: contMeta.nameEn,
      competitionNameTh: contMeta.nameTh,
      trophyId: contMeta.trophyId,
      homeClubId: anchorClubId,
      awayClubId: contOpp.id,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
    });

    const isGlobalFinal = anchorClub.reputation >= 82;
    const globalOppPool = Object.values(clubs).filter(
      (c) => c.tier === 1 && c.nationId !== league.nationId && c.reputation >= 78,
    );
    const globalOpp =
      globalOppPool.length > 0
        ? globalOppPool[(season * 11 + 3) % globalOppPool.length]!
        : contOpp;
    const worldClubMeta = resolveCompetitionMetadata({
      competitionType: 'global_club_cup',
      nationId: league.nationId,
      nationEn: leagueNation.nameEn,
      nationTh: leagueNation.nameTh,
      continent,
      clubReputation: anchorClub.reputation,
      league,
      club: anchorClub,
    });

    fixtures.push({
      id: `cup_elite_s${season}_w36`,
      week: 36,
      competitionType: isGlobalFinal ? 'global_club_cup' : 'continental_cup',
      competitionNameEn: isGlobalFinal ? worldClubMeta.nameEn : `${contMeta.nameEn} Final`,
      competitionNameTh: enforceThaiBilateralSpacing(
        isGlobalFinal ? worldClubMeta.nameTh : `${contMeta.nameTh} รอบชิงชนะเลิศ`,
      ),
      trophyId: isGlobalFinal ? worldClubMeta.trophyId : contMeta.trophyId,
      homeClubId: season % 2 === 0 ? anchorClubId : globalOpp.id,
      awayClubId: season % 2 === 0 ? globalOpp.id : anchorClubId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
    });
  } else {
    const opp28 = pickDomesticOpp(8);
    const lgMeta2 = resolveCompetitionMetadata({
      competitionType: 'league_cup',
      nationId: league.nationId,
      nationEn: leagueNation.nameEn,
      nationTh: leagueNation.nameTh,
      continent,
      clubReputation: anchorClub.reputation,
      league,
      club: anchorClub,
    });
    fixtures.push({
      id: `cup_lg_s${season}_w28`,
      week: 28,
      competitionType: league.tier >= 1 ? 'league_cup' : 'domestic_cup',
      competitionNameEn: league.tier >= 1 ? `${lgMeta2.nameEn} Final` : `${leagueNation.nameEn} Youth Cup Final`,
      competitionNameTh: enforceThaiBilateralSpacing(
        league.tier >= 1
          ? `${lgMeta2.nameTh} รอบชิงชนะเลิศ`
          : `เยาวชนคัพ ${leagueNation.nameTh} รอบชิงชนะเลิศ`,
      ),
      trophyId: lgMeta2.trophyId,
      homeClubId: opp28.id,
      awayClubId: anchorClubId,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
    });
  }

  // Week 20, 32, 38: Connected National Team Fixtures (International Qualifiers, Continental Nations Cup, Quadrennial World Football Championship)
  const homeNat = playerHomeNation ?? leagueNation;
  const homeNatCont: ContinentId = homeNat.continent ?? 'europe';
  const sameContNations = NATIONS.filter((nat) => nat.id !== homeNat.id && nat.continent === homeNatCont);
  const globalNations = NATIONS.filter((nat) => nat.id !== homeNat.id);

  const pickNatOpponent = (pool: Nation[], salt: number): Nation => {
    const src = pool.length > 0 ? pool : globalNations;
    return src[(season * 5 + salt) % src.length]!;
  };

  const natOpp20 = pickNatOpponent(sameContNations, 1);
  fixtures.push({
    id: `nat_s${season}_w20`,
    week: 20,
    competitionType: 'international_qualifier',
    competitionNameEn: 'International Qualifier',
    competitionNameTh: enforceThaiBilateralSpacing('ฟุตบอลทีมชาติรอบคัดเลือก'),
    homeClubId: `nat_${homeNat.id}`,
    awayClubId: `nat_${natOpp20.id}`,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    isNationalTeam: true,
  });

  const isWorldCupYear = season % 4 === 0;
  const isContinentalNationsYear = season % 4 === 2;
  const contNatCup = CONTINENTAL_NATIONS_CUPS[homeNatCont];
  const natOpp32 = pickNatOpponent(isWorldCupYear ? globalNations : sameContNations, 4);
  const natOpp38 = pickNatOpponent(isWorldCupYear ? globalNations : sameContNations, 9);

  fixtures.push({
    id: `nat_s${season}_w32`,
    week: 32,
    competitionType: isWorldCupYear
      ? 'world_cup'
      : isContinentalNationsYear
        ? 'continental_nations_cup'
        : 'international_qualifier',
    competitionNameEn: isWorldCupYear
      ? 'World Football Championship'
      : isContinentalNationsYear
        ? contNatCup.en
        : 'International Friendly Showcase',
    competitionNameTh: enforceThaiBilateralSpacing(
      isWorldCupYear
        ? 'ฟุตบอลโลกชิงแชมป์โลก'
        : isContinentalNationsYear
          ? contNatCup.th
          : 'ฟุตบอลทีมชาติกระชับมิตร',
    ),
    trophyId: isWorldCupYear
      ? 'tr_world_nations_cup'
      : isContinentalNationsYear
        ? 'tr_continental_nations_cups'
        : undefined,
    homeClubId: `nat_${homeNat.id}`,
    awayClubId: `nat_${natOpp32.id}`,
    played: false,
    homeGoals: 0,
    awayGoals: 0,
    isNationalTeam: true,
  });

  if (isWorldCupYear || isContinentalNationsYear) {
    fixtures.push({
      id: `nat_s${season}_w38`,
      week: 38,
      competitionType: isWorldCupYear ? 'world_cup' : 'continental_nations_cup',
      competitionNameEn: isWorldCupYear ? 'World Football Championship Final' : `${contNatCup.en} Final`,
      competitionNameTh: enforceThaiBilateralSpacing(
        isWorldCupYear ? 'ฟุตบอลโลกชิงแชมป์โลก รอบชิงชนะเลิศ' : `${contNatCup.th} รอบชิงชนะเลิศ`,
      ),
      trophyId: isWorldCupYear ? 'tr_world_nations_cup' : 'tr_continental_nations_cups',
      homeClubId: `nat_${homeNat.id}`,
      awayClubId: `nat_${natOpp38.id}`,
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      isNationalTeam: true,
    });
  }

  return fixtures.sort((a, b) => a.week - b.week);
}

export function createInitialPlayerState(params: {
  name: string;
  gender: Gender;
  preferredPosition: PositionGroup;
  appearance: AppearanceConfig;
  birth: BirthDestiny;
  world: WorldState;
  difficultyMode?: DifficultyMode;
  innateSignatureMoveId?: string;
}): PlayerState {
  const {
    name,
    gender,
    preferredPosition,
    appearance,
    birth,
    world,
    difficultyMode = 'normal',
    innateSignatureMoveId,
  } = params;
  const primaryRole = GROUP_DEFAULT_ROLE[preferredPosition];
  const attributes = buildStartingAttributes(birth, preferredPosition, birth.seed);
  const ovr = calculateOvr(attributes, primaryRole);
  const resolvedMove =
    getSignatureMoveById(innateSignatureMoveId ?? birth.innateSignatureMoveId) ??
    rollStartingSignatureMove(birth.seed, preferredPosition);
  const resolvedBirth: BirthDestiny = {
    ...birth,
    innateSignatureMoveId: resolvedMove.id,
  };

  const startingClubId = resolveStartingClubId(birth, world.leagues);
  const startingClub = world.clubs[startingClubId] ?? Object.values(world.clubs)[0]!;
  const weeklyWage = startingClub.tier === 0 ? 120 : startingClub.tier === 3 ? 450 : 950;

  // Determine initial fixture-driven block (1-3 weeks -> 3/6/9 AP & 1/2/3 free rests)
  const upcomingPlayerFixtures = world.fixtures
    .filter(
      (f) =>
        !f.played &&
        f.week > world.week &&
        (f.homeClubId === startingClubId || f.awayClubId === startingClubId),
    )
    .sort((a, b) => a.week - b.week);
  const nextWeek = upcomingPlayerFixtures[0]?.week;
  const initialWeeks = nextWeek
    ? Math.max(1, Math.min(3, nextWeek - world.week))
    : 3;

  const basePlayer: PlayerState = {
    name: name.trim() || 'Alex Starter',
    gender,
    age: 17,
    preferredPosition,
    primaryRole,
    appearance,
    birth: resolvedBirth,
    difficultyMode,
    attributes,
    equippedTraits: [],
    unlockedTraits: [],
    unlockedSignatureMoves: [resolvedMove.id],
    equippedSignatureMoves: [resolvedMove.id],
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
    weeklyActionsRemaining: initialWeeks * 3,
    allocatedBlockActions: initialWeeks * 3,
    allocatedFreeRests: initialWeeks,
    weeklyFreeRestUsed: false,
    weeklyPaidPhysioUsed: false,
    weeklyFreeRestsUsed: 0,
    weeklyPaidPhysiosUsed: 0,
    attributeXp: {},
    attributeWeeksNeglected: {},
    potentialCeilingBonus: 0,
    bootDurability: 100,
    nationalTeamCapped: false,
    nationalCaps: 0,
    nationalGoals: 0,
    nationalAssists: 0,
    nationalCaptain: false,
    worldCupsPlayed: 0,
    worldCupsWon: 0,
    continentalCupsWon: 0,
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
    currentScoringStreak: 0,
    bestScoringStreak: 0,
    bestSeasonGoals: 0,
    pendingPeriodBonus: 0,
    processedPeriodKeys: [],
    lastFinancialStatement: null,
    financialHistory: [],
    trophiesWon: [],
    awardsWon: [],
    seasonHistory: [],
    unlockedAchievementIds: {
      ach_first_step: { season: 1, week: 1 },
    },
    legacyBucketList: {},
    retirementStatueTier: 'bronze',
    legendBadges: [],
    oneClubSeasons: 1,
    clubsPlayedCount: 1,
    clubCountriesPlayed: [startingClub.nationId],
    captainSeasons: 0,
    scandalsCount: 0,
    retired: false,
    ending: null,
    storyFlags: {},
    pendingFollowUps: [],
    recentMatchRatings: [],
    squadRivalry: null,
    offPitch: createDefaultOffPitchProfile(birth.nationId),
    comebackPending: false,
    formerClubs: [],
    lostCupFinals: [],
    matchesWithoutGoalOrAssist: 0,
    losingStreak: 0,
    unbeatenStreak: 0,
    careerMemories: [],
    scrapbook: [],
    seenPersonalStoryIds: [],
    seenEventHistory: {},
  };

  if (!world.prodigyRivals || world.prodigyRivals.length === 0) {
    world.prodigyRivals = generateInitialProdigyRivals({
      seed: world.seed,
      player: basePlayer,
      nations: world.nations,
      clubs: world.clubs,
    });
  }
  world.internationalCycle = buildInternationalCycleState(world.season, world, basePlayer);
  world.allTimeLeaderboards = buildAllTimeLeaderboards(basePlayer, world);

  return {
    ...basePlayer,
    squadRivalry: syncSquadRivalry(basePlayer, world.teammates, startingClub, `${birth.seed}_init`),
  };
}
