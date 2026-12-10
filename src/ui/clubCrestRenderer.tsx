import { useId } from 'react';
import type {
  Club,
  ClubCrestConfig,
  ClubCrestPattern,
  ClubCrestShape,
  ClubCrestSymbol,
} from '../engine/types';

type PixelRect = [number, number, number, number, string?];

const ALL_SHAPES: ClubCrestShape[] = [
  'shield',
  'heater',
  'diamond',
  'circle',
  'banner',
  'oval',
  'wreath',
  'crowned',
];

const ALL_PATTERNS: ClubCrestPattern[] = [
  'solid',
  'split',
  'stripes',
  'hoops',
  'sash',
  'chevron',
  'cross',
  'checkers',
];

const ALL_SYMBOLS: ClubCrestSymbol[] = [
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

/**
 * Deterministic copyright-free heraldry mapper that inspects club ID, shortCode,
 * name, kitPattern, and tier to choose bespoke heraldic crests inspired by regional
 * football culture while remaining 100% original pixel art.
 */
export function resolveHeraldicCrest(
  club: Pick<Club, 'id' | 'shortCode' | 'crest' | 'kitPattern'> & {
    name?: string;
    tier?: number;
  },
): ClubCrestConfig {
  if (club.crest) return club.crest;

  const text = `${club.id} ${club.shortCode} ${club.name ?? ''}`.toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }

  let shape: ClubCrestShape = ALL_SHAPES[hash % ALL_SHAPES.length]!;
  let symbol: ClubCrestSymbol = ALL_SYMBOLS[(hash >>> 5) % ALL_SYMBOLS.length]!;
  let pattern: ClubCrestPattern = ALL_PATTERNS[(hash >>> 10) % ALL_PATTERNS.length]!;

  if (club.kitPattern === 'stripes') pattern = 'stripes';
  else if (club.kitPattern === 'hoops') pattern = 'hoops';
  else if (club.kitPattern === 'halved') pattern = 'split';
  else if (club.kitPattern === 'sash') pattern = 'sash';
  else if (club.kitPattern === 'band') pattern = 'chevron';

  // Thematic keyword cues (strictly non-trademarked football archetypes)
  if (/(cannon|gunner|northbridge|artillery|ironworks)/.test(text)) {
    symbol = 'cannon';
    shape = 'shield';
  } else if (/(trident|red devil|salford|manchester red)/.test(text)) {
    symbol = 'trident';
    shape = 'shield';
  } else if (/(phoenix|liver|merseyside red|blaze)/.test(text)) {
    symbol = 'phoenix';
    shape = 'heater';
  } else if (/(cockerel|lilywhite|rooster)/.test(text)) {
    symbol = 'cockerel';
    shape = 'shield';
  } else if (/(hammer|iron claret|thames iron)/.test(text)) {
    symbol = 'hammers';
    shape = 'heater';
  } else if (/(fox|leicester|midlands sapphire)/.test(text)) {
    symbol = 'fox';
    shape = 'circle';
  } else if (/(white rose|yorkshire|rose)/.test(text)) {
    symbol = 'rose';
    shape = 'wreath';
  } else if (/(zebra|piedmont|turin)/.test(text)) {
    symbol = 'zebra';
    shape = 'oval';
  } else if (/(kirin|muang thong|nonthaburi)/.test(text)) {
    symbol = 'kirin';
    shape = 'shield';
  } else if (/(rabbit|pathum)/.test(text)) {
    symbol = 'rabbit';
    shape = 'circle';
  } else if (/(shark|chonburi)/.test(text)) {
    symbol = 'shark';
    shape = 'shield';
  } else if (/(beetle|chiangrai|lanna)/.test(text)) {
    symbol = 'beetle';
    shape = 'diamond';
  } else if (/(cat|swatcat|khorat|korat)/.test(text)) {
    symbol = 'cat';
    shape = 'shield';
  } else if (/(t-rex|trex|khon kaen)/.test(text)) {
    symbol = 'trex';
    shape = 'heater';
  } else if (/(dolphin|kawasaki|tama river)/.test(text)) {
    symbol = 'dolphin';
    shape = 'circle';
  } else if (/(crescent|riyadh crescent|hilal)/.test(text)) {
    symbol = 'crescent';
    shape = 'shield';
  } else if (/(bear_tree|manzanares|bear)/.test(text)) {
    symbol = 'bear_tree';
    shape = 'shield';
  } else if (/(seahorse|magpie|tyneside)/.test(text)) {
    symbol = 'seahorse';
    shape = 'shield';
  } else if (/(bridge|basque|nervion)/.test(text)) {
    symbol = 'bridge';
    shape = 'heater';
  } else if (/(royal|monarch|crown|kaiser|bavaria|munich|castile|madrid)/.test(text)) {
    symbol = 'crown';
    shape = 'crowned';
    if (/(bavaria|munich)/.test(text)) pattern = 'checkers';
  } else if (/(mersey|harbor|port|mariner|sailor|galley|bay|coast)/.test(text)) {
    symbol = hash % 2 === 0 ? 'ship' : 'anchor';
    shape = 'wreath';
  } else if (/(dragon|drake|lombard|serpent|wales|cardiff|wrexham)/.test(text)) {
    symbol = 'dragon';
    shape = 'oval';
  } else if (/(wolf|lupus|tiber|romulus|pack)/.test(text)) {
    symbol = 'wolf';
    shape = 'heater';
  } else if (/(eagle|falcon|hawk|benfica|lazio|eintracht|frankfurt)/.test(text)) {
    symbol = 'eagle';
    shape = 'circle';
  } else if (/(lion|leone|leicester|westbridge|bilbao)/.test(text)) {
    symbol = 'lion';
    shape = 'shield';
  } else if (/(castle|fortress|citadel|rooks|edinburgh|buriram)/.test(text)) {
    symbol = 'castle';
    shape = 'heater';
  } else if (/(tower|spire|seine|eiffel|paris|belfry)/.test(text)) {
    symbol = 'tower';
    shape = 'circle';
  } else if (/(forest|oak|pine|timber|emerald|celtic|verdant)/.test(text)) {
    symbol = 'tree';
    shape = 'wreath';
  } else if (/(thunder|bolt|spark|dynamo|zenith|lightning|electric)/.test(text)) {
    symbol = 'bolt';
    shape = 'diamond';
  } else if (/(flame|fire|pyro|naples|vesuvio)/.test(text)) {
    symbol = 'flame';
    shape = 'banner';
  } else if (/(cross|st\.|saint|milan|genoa|catalonia)/.test(text)) {
    symbol = 'cross';
    pattern = 'cross';
  }

  return { shape, pattern, symbol };
}

function getClipRects(shape: ClubCrestShape): PixelRect[] {
  switch (shape) {
    case 'circle':
      return [
        [10, 3, 12, 26],
        [7, 4, 18, 24],
        [5, 6, 22, 20],
        [4, 8, 24, 16],
        [3, 11, 26, 10],
      ];
    case 'oval':
      return [
        [11, 2, 10, 28],
        [8, 4, 16, 24],
        [6, 7, 20, 18],
        [5, 10, 22, 12],
      ];
    case 'diamond':
      return [
        [15, 2, 2, 28],
        [12, 4, 8, 24],
        [9, 7, 14, 18],
        [6, 10, 20, 12],
        [3, 13, 26, 6],
      ];
    case 'heater':
      return [
        [4, 3, 24, 13],
        [5, 16, 22, 4],
        [7, 20, 18, 3],
        [10, 23, 12, 3],
        [13, 26, 6, 2],
        [15, 28, 2, 2],
      ];
    case 'banner':
      return [
        [4, 3, 24, 21],
        [4, 24, 9, 4],
        [19, 24, 9, 4],
        [5, 28, 5, 2],
        [22, 28, 5, 2],
      ];
    case 'wreath':
      return [
        [10, 4, 12, 22],
        [7, 6, 18, 18],
        [6, 9, 20, 12],
      ];
    case 'crowned':
      return [
        [4, 7, 24, 11],
        [5, 18, 22, 4],
        [7, 22, 18, 3],
        [10, 25, 12, 3],
        [13, 28, 6, 2],
      ];
    case 'shield':
    default:
      return [
        [3, 3, 26, 15],
        [4, 18, 24, 4],
        [6, 22, 20, 3],
        [9, 25, 14, 3],
        [12, 28, 8, 2],
        [15, 30, 2, 1],
      ];
  }
}

function renderOuterOutline(shape: ClubCrestShape, darkEdge: string, goldTrim: string) {
  if (shape === 'circle') {
    return (
      <>
        <rect x={10} y={2} width={12} height={28} fill={darkEdge} />
        <rect x={6} y={4} width={20} height={24} fill={darkEdge} />
        <rect x={4} y={6} width={24} height={20} fill={darkEdge} />
        <rect x={2} y={10} width={28} height={12} fill={darkEdge} />
        <rect x={10} y={2} width={12} height={1} fill={goldTrim} />
        <rect x={10} y={29} width={12} height={1} fill={goldTrim} />
        <rect x={3} y={11} width={1} height={10} fill={goldTrim} />
        <rect x={28} y={11} width={1} height={10} fill={goldTrim} />
      </>
    );
  }
  if (shape === 'oval') {
    return (
      <>
        <rect x={10} y={1} width={12} height={30} fill={darkEdge} />
        <rect x={7} y={3} width={18} height={26} fill={darkEdge} />
        <rect x={5} y={6} width={22} height={20} fill={darkEdge} />
        <rect x={4} y={9} width={24} height={14} fill={darkEdge} />
        <rect x={11} y={1} width={10} height={1} fill={goldTrim} />
        <rect x={11} y={30} width={10} height={1} fill={goldTrim} />
      </>
    );
  }
  if (shape === 'diamond') {
    return (
      <>
        <rect x={14} y={1} width={4} height={30} fill={darkEdge} />
        <rect x={11} y={3} width={10} height={26} fill={darkEdge} />
        <rect x={8} y={6} width={16} height={20} fill={darkEdge} />
        <rect x={5} y={9} width={22} height={14} fill={darkEdge} />
        <rect x={2} y={12} width={28} height={8} fill={darkEdge} />
        <rect x={15} y={1} width={2} height={1} fill={goldTrim} />
        <rect x={15} y={30} width={2} height={1} fill={goldTrim} />
      </>
    );
  }
  if (shape === 'wreath') {
    return (
      <>
        <rect x={9} y={3} width={14} height={24} fill={darkEdge} />
        <rect x={6} y={5} width={20} height={20} fill={darkEdge} />
        <rect x={5} y={8} width={22} height={14} fill={darkEdge} />
        {/* Laurel Wreath Leaves */}
        {[8, 12, 16, 20].map((ly) => (
          <g key={`wreath_${ly}`}>
            <rect x={2} y={ly} width={3} height={2} fill={goldTrim} />
            <rect x={27} y={ly} width={3} height={2} fill={goldTrim} />
          </g>
        ))}
        <rect x={5} y={24} width={4} height={3} fill={goldTrim} />
        <rect x={23} y={24} width={4} height={3} fill={goldTrim} />
        <rect x={9} y={27} width={14} height={2} fill={goldTrim} />
      </>
    );
  }
  if (shape === 'crowned') {
    return (
      <>
        {/* Sovereign Crown on Top */}
        <rect x={6} y={1} width={3} height={5} fill={goldTrim} />
        <rect x={14} y={0} width={4} height={6} fill={goldTrim} />
        <rect x={23} y={1} width={3} height={5} fill={goldTrim} />
        <rect x={6} y={4} width={20} height={2} fill={goldTrim} />
        <rect x={10} y={5} width={2} height={1} fill="#ef4444" />
        <rect x={20} y={5} width={2} height={1} fill="#38bdf8" />
        {/* Shield Body Rim */}
        <rect x={3} y={6} width={26} height={13} fill={darkEdge} />
        <rect x={4} y={19} width={24} height={4} fill={darkEdge} />
        <rect x={6} y={23} width={20} height={3} fill={darkEdge} />
        <rect x={9} y={26} width={14} height={3} fill={darkEdge} />
        <rect x={12} y={29} width={8} height={2} fill={darkEdge} />
      </>
    );
  }
  if (shape === 'banner') {
    return (
      <>
        <rect x={3} y={2} width={26} height={23} fill={darkEdge} />
        <rect x={3} y={25} width={10} height={4} fill={darkEdge} />
        <rect x={19} y={25} width={10} height={4} fill={darkEdge} />
        <rect x={4} y={2} width={24} height={1} fill={goldTrim} />
      </>
    );
  }
  // Shield / Heater
  return (
    <>
      <rect x={2} y={2} width={28} height={16} fill={darkEdge} />
      <rect x={3} y={18} width={26} height={4} fill={darkEdge} />
      <rect x={5} y={22} width={22} height={4} fill={darkEdge} />
      <rect x={8} y={26} width={16} height={3} fill={darkEdge} />
      <rect x={11} y={29} width={10} height={2} fill={darkEdge} />
      <rect x={3} y={2} width={26} height={1} fill={goldTrim} />
    </>
  );
}

function renderCrestPattern(
  pattern: ClubCrestPattern,
  primary: string,
  secondary: string,
) {
  return (
    <>
      <rect x={0} y={0} width={32} height={32} fill={primary} />
      {pattern === 'split' && (
        <rect x={16} y={0} width={16} height={32} fill={secondary} />
      )}
      {pattern === 'stripes' && (
        <>
          <rect x={6} y={0} width={4} height={32} fill={secondary} />
          <rect x={14} y={0} width={4} height={32} fill={secondary} />
          <rect x={22} y={0} width={4} height={32} fill={secondary} />
        </>
      )}
      {pattern === 'hoops' && (
        <>
          <rect x={0} y={7} width={32} height={4} fill={secondary} />
          <rect x={0} y={15} width={32} height={4} fill={secondary} />
          <rect x={0} y={23} width={32} height={4} fill={secondary} />
        </>
      )}
      {pattern === 'sash' && (
        <>
          <rect x={2} y={22} width={7} height={7} fill={secondary} />
          <rect x={7} y={17} width={7} height={7} fill={secondary} />
          <rect x={12} y={12} width={7} height={7} fill={secondary} />
          <rect x={17} y={7} width={7} height={7} fill={secondary} />
          <rect x={22} y={2} width={7} height={7} fill={secondary} />
        </>
      )}
      {pattern === 'chevron' && (
        <>
          <rect x={2} y={9} width={7} height={5} fill={secondary} />
          <rect x={7} y={12} width={6} height={5} fill={secondary} />
          <rect x={12} y={15} width={8} height={5} fill={secondary} />
          <rect x={19} y={12} width={6} height={5} fill={secondary} />
          <rect x={23} y={9} width={7} height={5} fill={secondary} />
        </>
      )}
      {pattern === 'cross' && (
        <>
          <rect x={13} y={0} width={6} height={32} fill={secondary} />
          <rect x={0} y={12} width={32} height={6} fill={secondary} />
        </>
      )}
      {pattern === 'checkers' && (
        <>
          {[0, 1, 2, 3, 4, 5].map((row) =>
            [0, 1, 2, 3, 4, 5].map((col) =>
              (row + col) % 2 === 1 ? (
                <rect
                  key={`chk_${row}_${col}`}
                  x={2 + col * 5}
                  y={2 + row * 5}
                  width={5}
                  height={5}
                  fill={secondary}
                />
              ) : null,
            ),
          )}
        </>
      )}
    </>
  );
}

function renderCrestSymbol(
  symbol: ClubCrestSymbol,
  fg: string,
  outline = '#090e1c',
  isCrownedShape = false,
) {
  if (symbol === 'none') return null;
  const dy = isCrownedShape ? 2 : 0;

  // Center badge backdrop contrast plate so emblems read cleanly over stripes/checkers
  const badgePlate = (
    <rect x={9} y={8 + dy} width={14} height={14} fill={outline} opacity={0.42} rx={1} />
  );

  switch (symbol) {
    case 'crown':
      return (
        <>
          {badgePlate}
          <rect x={9} y={10 + dy} width={14} height={9} fill={outline} />
          <rect x={10} y={9 + dy} width={2} height={4} fill={fg} />
          <rect x={15} y={8 + dy} width={2} height={5} fill={fg} />
          <rect x={20} y={9 + dy} width={2} height={4} fill={fg} />
          <rect x={10} y={13 + dy} width={12} height={5} fill={fg} />
          <rect x={12} y={15 + dy} width={2} height={2} fill="#ef4444" />
          <rect x={15} y={14 + dy} width={2} height={2} fill="#ffffff" />
          <rect x={18} y={15 + dy} width={2} height={2} fill="#38bdf8" />
        </>
      );
    case 'star':
      return (
        <>
          <rect x={14} y={7 + dy} width={4} height={16} fill={outline} />
          <rect x={8} y={13 + dy} width={16} height={4} fill={outline} />
          <rect x={11} y={10 + dy} width={10} height={10} fill={outline} />
          <rect x={15} y={8 + dy} width={2} height={14} fill={fg} />
          <rect x={9} y={14 + dy} width={14} height={2} fill={fg} />
          <rect x={12} y={11 + dy} width={8} height={7} fill={fg} />
          <rect x={11} y={19 + dy} width={3} height={3} fill={fg} />
          <rect x={18} y={19 + dy} width={3} height={3} fill={fg} />
          <rect x={14} y={13 + dy} width={2} height={2} fill="#ffffff" />
        </>
      );
    case 'lion':
      return (
        <>
          {badgePlate}
          <rect x={10} y={8 + dy} width={12} height={13} fill={outline} />
          <rect x={12} y={8 + dy} width={8} height={6} fill={fg} />
          <rect x={10} y={10 + dy} width={4} height={4} fill={fg} />
          <rect x={13} y={14 + dy} width={7} height={5} fill={fg} />
          <rect x={11} y={18 + dy} width={3} height={4} fill={fg} />
          <rect x={17} y={18 + dy} width={3} height={4} fill={fg} />
          <rect x={20} y={12 + dy} width={2} height={5} fill={fg} />
          <rect x={14} y={10 + dy} width={2} height={1} fill="#ffffff" />
        </>
      );
    case 'eagle':
      return (
        <>
          {badgePlate}
          <rect x={7} y={11 + dy} width={18} height={6} fill={outline} />
          <rect x={13} y={8 + dy} width={6} height={14} fill={outline} />
          <rect x={8} y={12 + dy} width={16} height={3} fill={fg} />
          <rect x={10} y={15 + dy} width={12} height={2} fill={fg} />
          <rect x={15} y={9 + dy} width={2} height={12} fill={fg} />
          <rect x={13} y={19 + dy} width={6} height={3} fill={fg} />
          <rect x={16} y={9 + dy} width={2} height={2} fill="#ffffff" />
        </>
      );
    case 'wolf':
      return (
        <>
          {badgePlate}
          <rect x={10} y={8 + dy} width={12} height={13} fill={outline} />
          <rect x={11} y={8 + dy} width={2} height={4} fill={fg} />
          <rect x={19} y={8 + dy} width={2} height={4} fill={fg} />
          <rect x={11} y={11 + dy} width={10} height={6} fill={fg} />
          <rect x={13} y={17 + dy} width={6} height={4} fill={fg} />
          <rect x={12} y={13 + dy} width={2} height={2} fill="#ef4444" />
          <rect x={18} y={13 + dy} width={2} height={2} fill="#ef4444" />
          <rect x={15} y={18 + dy} width={2} height={2} fill="#090e1c" />
        </>
      );
    case 'dragon':
      return (
        <>
          {badgePlate}
          <rect x={9} y={8 + dy} width={14} height={14} fill={outline} />
          <rect x={13} y={8 + dy} width={6} height={3} fill={fg} />
          <rect x={9} y={11 + dy} width={6} height={4} fill={fg} />
          <rect x={15} y={11 + dy} width={7} height={5} fill={fg} />
          <rect x={13} y={16 + dy} width={6} height={4} fill={fg} />
          <rect x={11} y={19 + dy} width={4} height={3} fill={fg} />
          <rect x={16} y={12 + dy} width={2} height={1} fill="#fde047" />
        </>
      );
    case 'ship':
      return (
        <>
          {badgePlate}
          <rect x={15} y={8 + dy} width={2} height={9} fill={fg} />
          <rect x={11} y={9 + dy} width={9} height={5} fill="#ffffff" />
          <rect x={12} y={10 + dy} width={7} height={3} fill={fg} />
          <rect x={9} y={16 + dy} width={14} height={3} fill={fg} />
          <rect x={11} y={19 + dy} width={10} height={2} fill={fg} />
          <rect x={9} y={21 + dy} width={14} height={1} fill="#38bdf8" />
        </>
      );
    case 'anchor':
      return (
        <>
          {badgePlate}
          <rect x={14} y={8 + dy} width={4} height={14} fill={outline} />
          <rect x={15} y={8 + dy} width={2} height={13} fill={fg} />
          <rect x={11} y={11 + dy} width={10} height={2} fill={fg} />
          <rect x={10} y={18 + dy} width={12} height={3} fill={fg} />
          <rect x={9} y={16 + dy} width={3} height={3} fill={fg} />
          <rect x={20} y={16 + dy} width={3} height={3} fill={fg} />
        </>
      );
    case 'castle':
      return (
        <>
          {badgePlate}
          <rect x={9} y={9 + dy} width={14} height={12} fill={outline} />
          <rect x={10} y={9 + dy} width={3} height={4} fill={fg} />
          <rect x={14} y={9 + dy} width={4} height={4} fill={fg} />
          <rect x={19} y={9 + dy} width={3} height={4} fill={fg} />
          <rect x={10} y={13 + dy} width={12} height={8} fill={fg} />
          <rect x={14} y={16 + dy} width={4} height={5} fill={outline} />
        </>
      );
    case 'tower':
      return (
        <>
          {badgePlate}
          <rect x={12} y={7 + dy} width={8} height={15} fill={outline} />
          <rect x={15} y={7 + dy} width={2} height={3} fill={fg} />
          <rect x={14} y={10 + dy} width={4} height={3} fill={fg} />
          <rect x={13} y={13 + dy} width={6} height={5} fill={fg} />
          <rect x={11} y={18 + dy} width={10} height={4} fill={fg} />
        </>
      );
    case 'cannon':
      return (
        <>
          {badgePlate}
          <rect x={8} y={12 + dy} width={16} height={5} fill={outline} />
          <rect x={9} y={13 + dy} width={13} height={3} fill={fg} />
          <rect x={22} y={12 + dy} width={2} height={4} fill={fg} />
          <rect x={11} y={16 + dy} width={6} height={5} fill={outline} />
          <rect x={12} y={17 + dy} width={4} height={4} fill={fg} />
          <rect x={13} y={18 + dy} width={2} height={2} fill="#090e1c" />
        </>
      );
    case 'tree':
      return (
        <>
          {badgePlate}
          <rect x={11} y={8 + dy} width={10} height={8} fill={fg} />
          <rect x={9} y={11 + dy} width={14} height={5} fill={fg} />
          <rect x={14} y={16 + dy} width={4} height={6} fill="#92400e" />
          <rect x={12} y={21 + dy} width={8} height={1} fill="#92400e" />
        </>
      );
    case 'bolt':
      return (
        <>
          <rect x={15} y={7 + dy} width={6} height={4} fill={outline} />
          <rect x={11} y={11 + dy} width={8} height={4} fill={outline} />
          <rect x={16} y={8 + dy} width={4} height={4} fill={fg} />
          <rect x={12} y={12 + dy} width={7} height={3} fill={fg} />
          <rect x={14} y={15 + dy} width={4} height={4} fill={fg} />
          <rect x={12} y={19 + dy} width={3} height={3} fill="#ffffff" />
        </>
      );
    case 'flame':
      return (
        <>
          {badgePlate}
          <rect x={13} y={8 + dy} width={6} height={13} fill={outline} />
          <rect x={15} y={8 + dy} width={2} height={4} fill={fg} />
          <rect x={12} y={12 + dy} width={8} height={7} fill={fg} />
          <rect x={13} y={19 + dy} width={6} height={2} fill={fg} />
          <rect x={14} y={14 + dy} width={4} height={4} fill="#ffffff" />
        </>
      );
    case 'cross':
      return (
        <>
          <rect x={13} y={7 + dy} width={6} height={16} fill={outline} />
          <rect x={8} y={12 + dy} width={16} height={6} fill={outline} />
          <rect x={14} y={8 + dy} width={4} height={14} fill={fg} />
          <rect x={9} y={13 + dy} width={14} height={4} fill={fg} />
        </>
      );
    case 'trident':
      return (
        <>
          {badgePlate}
          <rect x={10} y={8 + dy} width={2} height={7} fill={fg} />
          <rect x={15} y={7 + dy} width={2} height={15} fill={fg} />
          <rect x={20} y={8 + dy} width={2} height={7} fill={fg} />
          <rect x={10} y={13 + dy} width={12} height={2} fill={fg} />
          <rect x={14} y={19 + dy} width={4} height={2} fill="#fde047" />
        </>
      );
    case 'rose':
      return (
        <>
          {badgePlate}
          <rect x={11} y={9 + dy} width={10} height={10} fill={outline} />
          <rect x={12} y={10 + dy} width={8} height={8} fill="#f8fafc" />
          <rect x={11} y={12 + dy} width={10} height={4} fill="#f8fafc" />
          <rect x={14} y={12 + dy} width={4} height={4} fill="#ef4444" />
          <rect x={15} y={13 + dy} width={2} height={2} fill="#fde047" />
          <rect x={11} y={19 + dy} width={10} height={2} fill="#15803d" />
        </>
      );
    case 'phoenix':
      return (
        <>
          {badgePlate}
          <rect x={8} y={10 + dy} width={5} height={5} fill={fg} />
          <rect x={19} y={10 + dy} width={5} height={5} fill={fg} />
          <rect x={13} y={8 + dy} width={6} height={10} fill={fg} />
          <rect x={14} y={7 + dy} width={4} height={3} fill="#fde047" />
          <rect x={12} y={18 + dy} width={8} height={4} fill="#ef4444" />
          <rect x={15} y={9 + dy} width={2} height={2} fill="#ffffff" />
        </>
      );
    case 'cockerel':
      return (
        <>
          {badgePlate}
          <rect x={13} y={8 + dy} width={4} height={2} fill="#ef4444" />
          <rect x={14} y={10 + dy} width={4} height={4} fill={fg} />
          <rect x={18} y={11 + dy} width={2} height={2} fill="#fde047" />
          <rect x={11} y={13 + dy} width={7} height={5} fill={fg} />
          <rect x={10} y={12 + dy} width={3} height={4} fill={fg} />
          <rect x={13} y={18 + dy} width={6} height={4} fill="#f8fafc" />
          <rect x={15} y={19 + dy} width={2} height={2} fill={outline} />
        </>
      );
    case 'hammers':
      return (
        <>
          {badgePlate}
          <rect x={9} y={9 + dy} width={5} height={3} fill={fg} />
          <rect x={18} y={9 + dy} width={5} height={3} fill={fg} />
          <rect x={11} y={12 + dy} width={2} height={8} fill="#d97706" />
          <rect x={19} y={12 + dy} width={2} height={8} fill="#d97706" />
          <rect x={14} y={14 + dy} width={4} height={3} fill="#fde047" />
          <rect x={11} y={19 + dy} width={10} height={2} fill={fg} />
        </>
      );
    case 'fox':
      return (
        <>
          {badgePlate}
          <rect x={10} y={8 + dy} width={3} height={4} fill="#ea580c" />
          <rect x={19} y={8 + dy} width={3} height={4} fill="#ea580c" />
          <rect x={11} y={11 + dy} width={10} height={6} fill="#ea580c" />
          <rect x={12} y={15 + dy} width={8} height={4} fill="#f8fafc" />
          <rect x={12} y={13 + dy} width={2} height={2} fill="#090e1c" />
          <rect x={18} y={13 + dy} width={2} height={2} fill="#090e1c" />
          <rect x={15} y={18 + dy} width={2} height={2} fill="#090e1c" />
        </>
      );
    case 'zebra':
      return (
        <>
          {badgePlate}
          <rect x={11} y={8 + dy} width={10} height={13} fill="#f8fafc" />
          <rect x={11} y={10 + dy} width={10} height={2} fill="#090e1c" />
          <rect x={11} y={14 + dy} width={10} height={2} fill="#090e1c" />
          <rect x={13} y={18 + dy} width={6} height={2} fill="#090e1c" />
          <rect x={13} y={8 + dy} width={6} height={2} fill={fg} />
          <rect x={17} y={11 + dy} width={2} height={2} fill="#ef4444" />
        </>
      );
    case 'kirin':
      return (
        <>
          {badgePlate}
          <rect x={12} y={7 + dy} width={2} height={3} fill="#fde047" />
          <rect x={18} y={7 + dy} width={2} height={3} fill="#fde047" />
          <rect x={10} y={10 + dy} width={12} height={6} fill={fg} />
          <rect x={12} y={16 + dy} width={8} height={5} fill={fg} />
          <rect x={13} y={12 + dy} width={2} height={2} fill="#ffffff" />
          <rect x={17} y={12 + dy} width={2} height={2} fill="#ffffff" />
        </>
      );
    case 'rabbit':
      return (
        <>
          {badgePlate}
          <rect x={12} y={7 + dy} width={2} height={6} fill="#f8fafc" />
          <rect x={18} y={7 + dy} width={2} height={6} fill="#f8fafc" />
          <rect x={11} y={12 + dy} width={10} height={8} fill="#f8fafc" />
          <rect x={13} y={14 + dy} width={2} height={2} fill="#38bdf8" />
          <rect x={17} y={14 + dy} width={2} height={2} fill="#38bdf8" />
          <rect x={15} y={17 + dy} width={2} height={2} fill="#ec4899" />
        </>
      );
    case 'shark':
      return (
        <>
          {badgePlate}
          <rect x={14} y={8 + dy} width={4} height={4} fill="#38bdf8" />
          <rect x={10} y={12 + dy} width={12} height={5} fill="#0284c7" />
          <rect x={11} y={16 + dy} width={10} height={3} fill="#f8fafc" />
          <rect x={13} y={17 + dy} width={6} height={1} fill="#090e1c" />
          <rect x={18} y={13 + dy} width={2} height={2} fill="#ffffff" />
        </>
      );
    case 'beetle':
      return (
        <>
          {badgePlate}
          <rect x={11} y={8 + dy} width={2} height={4} fill={fg} />
          <rect x={19} y={8 + dy} width={2} height={4} fill={fg} />
          <rect x={12} y={11 + dy} width={8} height={9} fill={fg} />
          <rect x={15} y={12 + dy} width={2} height={8} fill="#090e1c" />
          <rect x={9} y={13 + dy} width={3} height={2} fill={fg} />
          <rect x={20} y={13 + dy} width={3} height={2} fill={fg} />
          <rect x={9} y={17 + dy} width={3} height={2} fill={fg} />
          <rect x={20} y={17 + dy} width={3} height={2} fill={fg} />
        </>
      );
    case 'cat':
      return (
        <>
          {badgePlate}
          <rect x={11} y={8 + dy} width={3} height={4} fill="#94a3b8" />
          <rect x={18} y={8 + dy} width={3} height={4} fill="#94a3b8" />
          <rect x={11} y={11 + dy} width={10} height={8} fill="#94a3b8" />
          <rect x={12} y={13 + dy} width={2} height={2} fill="#38bdf8" />
          <rect x={18} y={13 + dy} width={2} height={2} fill="#38bdf8" />
          <rect x={15} y={16 + dy} width={2} height={2} fill="#f8fafc" />
        </>
      );
    case 'trex':
      return (
        <>
          {badgePlate}
          <rect x={12} y={8 + dy} width={9} height={5} fill={fg} />
          <rect x={16} y={12 + dy} width={5} height={2} fill="#f8fafc" />
          <rect x={10} y={13 + dy} width={6} height={7} fill={fg} />
          <rect x={9} y={17 + dy} width={3} height={3} fill={fg} />
          <rect x={14} y={9 + dy} width={2} height={2} fill="#fde047" />
        </>
      );
    case 'dolphin':
      return (
        <>
          {badgePlate}
          <rect x={11} y={10 + dy} width={10} height={4} fill="#38bdf8" />
          <rect x={9} y={13 + dy} width={6} height={4} fill="#38bdf8" />
          <rect x={17} y={13 + dy} width={6} height={4} fill="#38bdf8" />
          <rect x={13} y={14 + dy} width={6} height={3} fill="#f8fafc" />
          <rect x={10} y={19 + dy} width={12} height={2} fill="#0284c7" />
        </>
      );
    case 'crescent':
      return (
        <>
          {badgePlate}
          <rect x={12} y={8 + dy} width={8} height={13} fill={fg} />
          <rect x={15} y={10 + dy} width={7} height={9} fill={outline} />
          <rect x={18} y={13 + dy} width={3} height={3} fill="#fde047" />
        </>
      );
    case 'bear_tree':
      return (
        <>
          {badgePlate}
          <rect x={15} y={8 + dy} width={6} height={6} fill="#15803d" />
          <rect x={17} y={14 + dy} width={2} height={6} fill="#92400e" />
          <rect x={10} y={12 + dy} width={5} height={8} fill="#78350f" />
          <rect x={11} y={10 + dy} width={3} height={3} fill="#78350f" />
        </>
      );
    case 'seahorse':
      return (
        <>
          {badgePlate}
          <rect x={14} y={8 + dy} width={5} height={4} fill={fg} />
          <rect x={18} y={10 + dy} width={3} height={2} fill={fg} />
          <rect x={13} y={12 + dy} width={5} height={6} fill={fg} />
          <rect x={11} y={13 + dy} width={2} height={4} fill="#38bdf8" />
          <rect x={14} y={18 + dy} width={4} height={3} fill={fg} />
        </>
      );
    case 'bridge':
      return (
        <>
          {badgePlate}
          <rect x={9} y={13 + dy} width={14} height={2} fill={fg} />
          <rect x={11} y={9 + dy} width={2} height={12} fill={fg} />
          <rect x={19} y={9 + dy} width={2} height={12} fill={fg} />
          <rect x={13} y={11 + dy} width={6} height={2} fill="#fde047" />
          <rect x={9} y={19 + dy} width={14} height={2} fill="#38bdf8" />
        </>
      );
    case 'ball':
    default:
      return (
        <>
          <rect x={11} y={10 + dy} width={10} height={10} fill={outline} />
          <rect x={12} y={11 + dy} width={8} height={8} fill="#f8fafc" />
          <rect x={15} y={14 + dy} width={2} height={2} fill={outline} />
          <rect x={12} y={11 + dy} width={2} height={2} fill={fg} />
          <rect x={18} y={11 + dy} width={2} height={2} fill={fg} />
          <rect x={12} y={17 + dy} width={2} height={2} fill={fg} />
          <rect x={18} y={17 + dy} width={2} height={2} fill={fg} />
        </>
      );
  }
}

export function ClubCrestRenderer({
  club,
  size = 24,
  className = '',
}: {
  club: Pick<
    Club,
    'id' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'accentColor' | 'crest' | 'kitPattern'
  > & { name?: string; tier?: number };
  size?: number;
  className?: string;
}) {
  const reactUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const crest = resolveHeraldicCrest(club);
  const safeId = club.id.replace(/[^a-zA-Z0-9_-]/g, '_');
  const clipId = `heraldic_${safeId}_${crest.shape}_${crest.pattern}_${reactUid}`;
  const darkEdge = '#070b14';
  const goldTrim = club.tier === 1 ? '#fde047' : club.accentColor;
  const clipRects = getClipRects(crest.shape);
  const starCount = club.tier === 1 ? 2 : club.tier === 2 ? 1 : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={`inline-block shrink-0 pixelated drop-shadow-[0_1px_0_#070b14] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          {clipRects.map(([x, y, w, h], i) => (
            <rect key={`c_${i}`} x={x} y={y} width={w} height={h} />
          ))}
        </clipPath>
      </defs>

      {renderOuterOutline(crest.shape, darkEdge, goldTrim)}

      <g clipPath={`url(#${clipId})`}>
        {renderCrestPattern(crest.pattern, club.primaryColor, club.secondaryColor)}

        {/* Inner metallic bevel highlight & lower shadow */}
        <rect x={3} y={3} width={26} height={2} fill="#ffffff" opacity={0.18} />
        <rect x={3} y={26} width={26} height={4} fill="#000000" opacity={0.22} />

        {/* Heraldic Emblem */}
        {renderCrestSymbol(
          crest.symbol,
          club.accentColor,
          darkEdge,
          crest.shape === 'crowned',
        )}

        {/* Division Tier Stars along top/bottom ribbon */}
        {starCount === 1 && (
          <rect x={15} y={24} width={2} height={2} fill="#fde047" />
        )}
        {starCount === 2 && (
          <>
            <rect x={12} y={24} width={2} height={2} fill="#fde047" />
            <rect x={18} y={24} width={2} height={2} fill="#fde047" />
          </>
        )}
      </g>
    </svg>
  );
}
