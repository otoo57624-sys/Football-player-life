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

function parseHexColor(hex: string | undefined, fallback = '#2563eb'): [number, number, number] {
  const clean = (hex || fallback).trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0]! + clean[0]!, 16),
      parseInt(clean[1]! + clean[1]!, 16),
      parseInt(clean[2]! + clean[2]!, 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return parseHexColor(fallback, '#2563eb');
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * 16-bit hue-shifted shade helper: lighter values warm slightly toward gold/ivory,
 * darker values cool slightly toward deep slate/indigo.
 */
function shiftHex(hex: string, delta: number): string {
  const [r, g, b] = parseHexColor(hex);
  if (delta >= 0) {
    return toHex(r + delta * 1.02, g + delta * 0.96, b + delta * 0.86);
  }
  const d = Math.abs(delta);
  return toHex(r - d * 1.06, g - d * 0.98, b - d * 0.82);
}

function relativeLuma(hex: string): number {
  const [r, g, b] = parseHexColor(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function resolveEmblemTone(accent: string, primary: string): string {
  const [ar, ag, ab] = parseHexColor(accent, '#fde047');
  const [pr, pg, pb] = parseHexColor(primary, '#1e3a8a');
  const dist = Math.abs(ar - pr) + Math.abs(ag - pg) + Math.abs(ab - pb);
  if (dist < 135) {
    return relativeLuma(primary) > 0.58 ? '#0f172a' : '#f8fafc';
  }
  return toHex(ar, ag, ab);
}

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
        [15, 5, 18, 38],
        [11, 6, 26, 36],
        [8, 8, 32, 32],
        [6, 11, 36, 26],
        [5, 15, 38, 18],
      ];
    case 'oval':
      return [
        [16, 4, 16, 40],
        [12, 6, 24, 36],
        [9, 10, 30, 28],
        [7, 15, 34, 18],
      ];
    case 'diamond':
      return [
        [22, 4, 4, 40],
        [18, 7, 12, 34],
        [14, 11, 20, 26],
        [10, 15, 28, 18],
        [6, 19, 36, 10],
        [4, 22, 40, 4],
      ];
    case 'heater':
      return [
        [7, 5, 34, 18],
        [8, 23, 32, 6],
        [11, 29, 26, 5],
        [14, 34, 20, 4],
        [18, 38, 12, 3],
        [21, 41, 6, 2],
        [23, 43, 2, 1],
      ];
    case 'banner':
      return [
        [7, 6, 34, 28],
        [7, 34, 13, 6],
        [28, 34, 13, 6],
        [8, 40, 8, 3],
        [32, 40, 8, 3],
      ];
    case 'wreath':
      return [
        [15, 6, 18, 32],
        [11, 9, 26, 26],
        [9, 13, 30, 18],
      ];
    case 'crowned':
      return [
        [7, 11, 34, 16],
        [8, 27, 32, 5],
        [11, 32, 26, 5],
        [15, 37, 18, 4],
        [19, 41, 10, 3],
        [22, 44, 4, 1],
      ];
    case 'shield':
    default:
      return [
        [6, 5, 36, 21],
        [7, 26, 34, 6],
        [10, 32, 28, 5],
        [14, 37, 20, 4],
        [18, 41, 12, 3],
        [22, 44, 4, 1],
      ];
  }
}

function renderOuterOutline(shape: ClubCrestShape, darkEdge: string, trimBase: string) {
  const rimHi = shiftHex(trimBase, 42);
  const rimMid = trimBase;
  const rimLo = shiftHex(trimBase, -44);

  if (shape === 'circle') {
    return (
      <>
        <rect x={14} y={2} width={20} height={44} fill={darkEdge} />
        <rect x={10} y={4} width={28} height={40} fill={darkEdge} />
        <rect x={6} y={6} width={36} height={36} fill={darkEdge} />
        <rect x={4} y={10} width={40} height={28} fill={darkEdge} />
        <rect x={2} y={14} width={44} height={20} fill={darkEdge} />
        {/* Beveled outer ring */}
        <rect x={15} y={3} width={18} height={2} fill={rimHi} />
        <rect x={11} y={5} width={26} height={2} fill={rimMid} />
        <rect x={7} y={7} width={34} height={34} fill={rimLo} opacity={0.35} />
        <rect x={15} y={43} width={18} height={2} fill={rimLo} />
        <rect x={3} y={15} width={2} height={18} fill={rimHi} />
        <rect x={43} y={15} width={2} height={18} fill={rimLo} />
        {/* 4 cardinal studs */}
        <rect x={23} y={3} width={2} height={2} fill="#ffffff" />
        <rect x={23} y={43} width={2} height={2} fill={rimMid} />
        <rect x={3} y={23} width={2} height={2} fill="#ffffff" />
        <rect x={43} y={23} width={2} height={2} fill={rimMid} />
      </>
    );
  }
  if (shape === 'oval') {
    return (
      <>
        <rect x={15} y={2} width={18} height={44} fill={darkEdge} />
        <rect x={11} y={4} width={26} height={40} fill={darkEdge} />
        <rect x={8} y={8} width={32} height={32} fill={darkEdge} />
        <rect x={5} y={13} width={38} height={22} fill={darkEdge} />
        <rect x={16} y={3} width={16} height={2} fill={rimHi} />
        <rect x={12} y={5} width={24} height={2} fill={rimMid} />
        <rect x={6} y={14} width={2} height={20} fill={rimHi} />
        <rect x={40} y={14} width={2} height={20} fill={rimLo} />
        <rect x={16} y={43} width={16} height={2} fill={rimLo} />
      </>
    );
  }
  if (shape === 'diamond') {
    return (
      <>
        <rect x={21} y={1} width={6} height={46} fill={darkEdge} />
        <rect x={17} y={4} width={14} height={40} fill={darkEdge} />
        <rect x={13} y={8} width={22} height={32} fill={darkEdge} />
        <rect x={9} y={12} width={30} height={24} fill={darkEdge} />
        <rect x={5} y={16} width={38} height={16} fill={darkEdge} />
        <rect x={2} y={20} width={44} height={8} fill={darkEdge} />
        {/* Facet trim */}
        <rect x={22} y={2} width={4} height={2} fill={rimHi} />
        <rect x={18} y={5} width={12} height={2} fill={rimMid} />
        <rect x={3} y={22} width={3} height={4} fill={rimHi} />
        <rect x={42} y={22} width={3} height={4} fill={rimLo} />
        <rect x={22} y={44} width={4} height={2} fill={rimLo} />
      </>
    );
  }
  if (shape === 'wreath') {
    return (
      <>
        <rect x={13} y={4} width={22} height={36} fill={darkEdge} />
        <rect x={9} y={7} width={30} height={30} fill={darkEdge} />
        <rect x={7} y={11} width={34} height={22} fill={darkEdge} />
        <rect x={15} y={5} width={18} height={2} fill={rimHi} />
        {/* Sculpted left & right pixel laurel branches */}
        {[10, 15, 20, 25, 30].map((ly, idx) => (
          <g key={`wreath_${ly}`}>
            <rect x={3} y={ly} width={4} height={3} fill={darkEdge} />
            <rect x={4} y={ly} width={3} height={2} fill={idx % 2 === 0 ? rimHi : rimMid} />
            <rect x={5} y={ly + 2} width={2} height={1} fill={rimLo} />
            <rect x={41} y={ly} width={4} height={3} fill={darkEdge} />
            <rect x={41} y={ly} width={3} height={2} fill={idx % 2 === 0 ? rimHi : rimMid} />
            <rect x={41} y={ly + 2} width={2} height={1} fill={rimLo} />
          </g>
        ))}
        {/* Wreath tie ribbon at bottom */}
        <rect x={7} y={35} width={7} height={4} fill={darkEdge} />
        <rect x={34} y={35} width={7} height={4} fill={darkEdge} />
        <rect x={8} y={36} width={5} height={2} fill={rimMid} />
        <rect x={35} y={36} width={5} height={2} fill={rimMid} />
        <rect x={14} y={39} width={20} height={4} fill={darkEdge} />
        <rect x={15} y={40} width={18} height={2} fill={rimMid} />
        <rect x={22} y={39} width={4} height={4} fill={rimHi} />
      </>
    );
  }
  if (shape === 'crowned') {
    return (
      <>
        {/* 5-spire Sovereign Crown */}
        <rect x={10} y={2} width={28} height={9} fill={darkEdge} />
        <rect x={10} y={2} width={4} height={7} fill={rimMid} />
        <rect x={11} y={2} width={2} height={2} fill={rimHi} />
        <rect x={17} y={1} width={3} height={8} fill={rimMid} />
        <rect x={22} y={0} width={4} height={9} fill={rimHi} />
        <rect x={28} y={1} width={3} height={8} fill={rimMid} />
        <rect x={34} y={2} width={4} height={7} fill={rimMid} />
        <rect x={35} y={2} width={2} height={2} fill={rimHi} />
        <rect x={10} y={6} width={28} height={3} fill={rimMid} />
        <rect x={10} y={8} width={28} height={1} fill={rimLo} />
        {/* Crown jewels */}
        <rect x={14} y={7} width={2} height={1} fill="#ef4444" />
        <rect x={23} y={6} width={2} height={2} fill="#ffffff" />
        <rect x={32} y={7} width={2} height={1} fill="#38bdf8" />
        {/* Shield Body */}
        <rect x={5} y={10} width={38} height={18} fill={darkEdge} />
        <rect x={6} y={28} width={36} height={6} fill={darkEdge} />
        <rect x={9} y={34} width={30} height={5} fill={darkEdge} />
        <rect x={13} y={39} width={22} height={4} fill={darkEdge} />
        <rect x={17} y={43} width={14} height={3} fill={darkEdge} />
        <rect x={21} y={46} width={6} height={1} fill={darkEdge} />
        {/* Bevel trim */}
        <rect x={6} y={10} width={36} height={2} fill={rimMid} />
        <rect x={6} y={10} width={2} height={17} fill={rimHi} />
        <rect x={40} y={10} width={2} height={17} fill={rimLo} />
      </>
    );
  }
  if (shape === 'banner') {
    return (
      <>
        {/* Top crossbar & finials */}
        <rect x={3} y={3} width={42} height={4} fill={darkEdge} />
        <rect x={4} y={4} width={40} height={2} fill={rimMid} />
        <rect x={4} y={4} width={3} height={2} fill={rimHi} />
        <rect x={41} y={4} width={3} height={2} fill={rimHi} />
        {/* Swallowtail body */}
        <rect x={5} y={6} width={38} height={30} fill={darkEdge} />
        <rect x={5} y={36} width={16} height={6} fill={darkEdge} />
        <rect x={27} y={36} width={16} height={6} fill={darkEdge} />
        <rect x={6} y={42} width={11} height={3} fill={darkEdge} />
        <rect x={31} y={42} width={11} height={3} fill={darkEdge} />
        <rect x={6} y={7} width={1} height={29} fill={rimHi} />
        <rect x={41} y={7} width={1} height={29} fill={rimLo} />
      </>
    );
  }
  if (shape === 'heater') {
    return (
      <>
        <rect x={5} y={3} width={38} height={21} fill={darkEdge} />
        <rect x={6} y={24} width={36} height={6} fill={darkEdge} />
        <rect x={9} y={30} width={30} height={5} fill={darkEdge} />
        <rect x={12} y={35} width={24} height={4} fill={darkEdge} />
        <rect x={16} y={39} width={16} height={3} fill={darkEdge} />
        <rect x={19} y={42} width={10} height={2} fill={darkEdge} />
        <rect x={22} y={44} width={4} height={2} fill={darkEdge} />
        <rect x={6} y={4} width={36} height={2} fill={rimHi} />
        <rect x={6} y={4} width={2} height={20} fill={rimHi} />
        <rect x={40} y={4} width={2} height={20} fill={rimLo} />
        {/* Corner rivets */}
        <rect x={8} y={6} width={2} height={2} fill="#ffffff" />
        <rect x={38} y={6} width={2} height={2} fill={rimMid} />
      </>
    );
  }
  // Classic Shield
  return (
    <>
      <rect x={4} y={3} width={40} height={24} fill={darkEdge} />
      <rect x={5} y={27} width={38} height={6} fill={darkEdge} />
      <rect x={8} y={33} width={32} height={5} fill={darkEdge} />
      <rect x={12} y={38} width={24} height={4} fill={darkEdge} />
      <rect x={16} y={42} width={16} height={3} fill={darkEdge} />
      <rect x={20} y={45} width={8} height={2} fill={darkEdge} />
      {/* Sculpted Bevel Rim */}
      <rect x={5} y={4} width={38} height={2} fill={rimHi} />
      <rect x={18} y={3} width={12} height={2} fill={rimMid} />
      <rect x={5} y={4} width={2} height={23} fill={rimHi} />
      <rect x={41} y={4} width={2} height={23} fill={rimLo} />
      <rect x={7} y={6} width={2} height={2} fill="#ffffff" />
      <rect x={39} y={6} width={2} height={2} fill={rimMid} />
    </>
  );
}

function renderCrestPattern(
  pattern: ClubCrestPattern,
  primary: string,
  secondary: string,
  accent: string,
) {
  const priShadow = shiftHex(primary, -18);
  const secShadow = shiftHex(secondary, -16);
  const seam = shiftHex(accent, 18);

  return (
    <>
      <rect x={0} y={0} width={48} height={48} fill={primary} />
      {/* Subtle vertical fabric micro-pinstripes */}
      {[4, 10, 16, 22, 28, 34, 40, 46].map((wx) => (
        <rect key={`wv_${wx}`} x={wx} y={0} width={1} height={48} fill={priShadow} opacity={0.28} />
      ))}

      {pattern === 'split' && (
        <>
          <rect x={24} y={0} width={24} height={48} fill={secondary} />
          <rect x={23} y={0} width={2} height={48} fill={seam} opacity={0.5} />
        </>
      )}
      {pattern === 'stripes' && (
        <>
          <rect x={7} y={0} width={6} height={48} fill={secondary} />
          <rect x={21} y={0} width={6} height={48} fill={secondary} />
          <rect x={35} y={0} width={6} height={48} fill={secondary} />
          <rect x={13} y={0} width={1} height={48} fill={secShadow} opacity={0.35} />
          <rect x={27} y={0} width={1} height={48} fill={secShadow} opacity={0.35} />
        </>
      )}
      {pattern === 'hoops' && (
        <>
          <rect x={0} y={10} width={48} height={6} fill={secondary} />
          <rect x={0} y={22} width={48} height={6} fill={secondary} />
          <rect x={0} y={34} width={48} height={6} fill={secondary} />
          <rect x={0} y={16} width={48} height={1} fill={secShadow} opacity={0.4} />
          <rect x={0} y={28} width={48} height={1} fill={secShadow} opacity={0.4} />
        </>
      )}
      {pattern === 'sash' && (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <g key={`sash_${i}`}>
              <rect x={3 + i * 5} y={37 - i * 5} width={10} height={8} fill={secondary} />
              <rect x={3 + i * 5} y={36 - i * 5} width={10} height={1} fill={seam} opacity={0.55} />
            </g>
          ))}
        </>
      )}
      {pattern === 'chevron' && (
        <>
          <rect x={3} y={13} width={10} height={7} fill={secondary} />
          <rect x={10} y={18} width={9} height={7} fill={secondary} />
          <rect x={18} y={23} width={12} height={7} fill={secondary} />
          <rect x={29} y={18} width={9} height={7} fill={secondary} />
          <rect x={35} y={13} width={10} height={7} fill={secondary} />
          <rect x={18} y={22} width={12} height={1} fill={seam} opacity={0.6} />
        </>
      )}
      {pattern === 'cross' && (
        <>
          <rect x={19} y={0} width={10} height={48} fill={secondary} />
          <rect x={0} y={18} width={48} height={10} fill={secondary} />
          <rect x={18} y={0} width={1} height={48} fill={seam} opacity={0.45} />
          <rect x={29} y={0} width={1} height={48} fill={seam} opacity={0.45} />
        </>
      )}
      {pattern === 'checkers' && (
        <>
          {[0, 1, 2, 3, 4, 5, 6].map((row) =>
            [0, 1, 2, 3, 4, 5, 6].map((col) =>
              (row + col) % 2 === 1 ? (
                <rect
                  key={`chk_${row}_${col}`}
                  x={2 + col * 6}
                  y={2 + row * 6}
                  width={6}
                  height={6}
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
  accentColor: string,
  primaryColor: string,
  outline = '#070b14',
  isCrownedShape = false,
) {
  if (symbol === 'none') return null;
  const dy = isCrownedShape ? 3 : 0;
  const fg = resolveEmblemTone(accentColor, primaryColor);
  const fgHi = shiftHex(fg, 36);
  const fgLo = shiftHex(fg, -36);

  switch (symbol) {
    case 'crown':
      return (
        <>
          <rect x={13} y={15 + dy} width={22} height={15} fill={outline} />
          <rect x={14} y={13 + dy} width={4} height={6} fill={fg} />
          <rect x={22} y={11 + dy} width={4} height={8} fill={fgHi} />
          <rect x={30} y={13 + dy} width={4} height={6} fill={fg} />
          <rect x={14} y={19 + dy} width={20} height={9} fill={fg} />
          <rect x={14} y={26 + dy} width={20} height={3} fill={fgLo} />
          <rect x={16} y={21 + dy} width={3} height={3} fill="#ef4444" />
          <rect x={22} y={20 + dy} width={4} height={4} fill="#ffffff" />
          <rect x={29} y={21 + dy} width={3} height={3} fill="#38bdf8" />
        </>
      );
    case 'star':
      return (
        <>
          <rect x={21} y={10 + dy} width={6} height={24} fill={outline} />
          <rect x={12} y={18 + dy} width={24} height={6} fill={outline} />
          <rect x={15} y={14 + dy} width={18} height={15} fill={outline} />
          <rect x={22} y={11 + dy} width={4} height={21} fill={fg} />
          <rect x={13} y={19 + dy} width={22} height={4} fill={fg} />
          <rect x={17} y={16 + dy} width={14} height={10} fill={fg} />
          <rect x={15} y={27 + dy} width={5} height={5} fill={fgLo} />
          <rect x={28} y={27 + dy} width={5} height={5} fill={fgLo} />
          <rect x={22} y={14 + dy} width={3} height={5} fill={fgHi} />
          <rect x={22} y={19 + dy} width={3} height={3} fill="#ffffff" />
        </>
      );
    case 'lion':
      return (
        <>
          {/* Rampant Heraldic Lion */}
          <rect x={14} y={11 + dy} width={20} height={22} fill={outline} />
          <rect x={16} y={12 + dy} width={12} height={9} fill={fg} />
          <rect x={14} y={14 + dy} width={6} height={6} fill={fgHi} />
          <rect x={18} y={21 + dy} width={11} height={7} fill={fg} />
          <rect x={15} y={27 + dy} width={4} height={5} fill={fgLo} />
          <rect x={26} y={27 + dy} width={4} height={5} fill={fgLo} />
          <rect x={30} y={16 + dy} width={3} height={9} fill={fgHi} />
          <rect x={28} y={15 + dy} width={4} height={2} fill={fg} />
          <rect x={19} y={14 + dy} width={3} height={2} fill="#ffffff" />
          <rect x={14} y={18 + dy} width={3} height={2} fill="#ef4444" />
          <rect x={17} y={11 + dy} width={7} height={2} fill="#fde047" />
        </>
      );
    case 'eagle':
      return (
        <>
          <rect x={10} y={15 + dy} width={28} height={9} fill={outline} />
          <rect x={19} y={11 + dy} width={10} height={22} fill={outline} />
          {/* Spread wings */}
          <rect x={11} y={16 + dy} width={26} height={4} fill={fgHi} />
          <rect x={13} y={20 + dy} width={22} height={3} fill={fg} />
          <rect x={16} y={23 + dy} width={16} height={2} fill={fgLo} />
          {/* Body & tail feathers */}
          <rect x={21} y={12 + dy} width={6} height={19} fill={fg} />
          <rect x={19} y={28 + dy} width={10} height={4} fill={fgLo} />
          <rect x={23} y={12 + dy} width={3} height={3} fill="#ffffff" />
          <rect x={26} y={13 + dy} width={3} height={2} fill="#fde047" />
        </>
      );
    case 'wolf':
      return (
        <>
          <rect x={14} y={11 + dy} width={20} height={21} fill={outline} />
          <rect x={15} y={11 + dy} width={4} height={6} fill={fg} />
          <rect x={29} y={11 + dy} width={4} height={6} fill={fg} />
          <rect x={16} y={13 + dy} width={2} height={3} fill={fgHi} />
          <rect x={30} y={13 + dy} width={2} height={3} fill={fgHi} />
          <rect x={15} y={16 + dy} width={18} height={9} fill={fg} />
          <rect x={18} y={25 + dy} width={12} height={6} fill={fgLo} />
          <rect x={20} y={23 + dy} width={8} height={5} fill="#cbd5e1" />
          <rect x={17} y={19 + dy} width={3} height={3} fill="#ef4444" />
          <rect x={28} y={19 + dy} width={3} height={3} fill="#ef4444" />
          <rect x={22} y={26 + dy} width={4} height={3} fill="#070b14" />
        </>
      );
    case 'dragon':
      return (
        <>
          <rect x={13} y={11 + dy} width={22} height={22} fill={outline} />
          <rect x={18} y={11 + dy} width={10} height={5} fill={fgHi} />
          <rect x={13} y={16 + dy} width={9} height={6} fill={fg} />
          <rect x={22} y={16 + dy} width={12} height={8} fill={fg} />
          <rect x={18} y={24 + dy} width={11} height={6} fill={fgLo} />
          <rect x={15} y={28 + dy} width={7} height={4} fill={fg} />
          <rect x={25} y={13 + dy} width={3} height={2} fill="#fde047" />
          <rect x={29} y={19 + dy} width={5} height={2} fill="#ef4444" />
        </>
      );
    case 'ship':
      return (
        <>
          <rect x={13} y={11 + dy} width={22} height={21} fill={outline} />
          <rect x={23} y={12 + dy} width={2} height={14} fill={fgHi} />
          <rect x={16} y={14 + dy} width={15} height={8} fill="#ffffff" />
          <rect x={18} y={16 + dy} width={11} height={4} fill={fg} />
          <rect x={14} y={24 + dy} width={20} height={5} fill={fg} />
          <rect x={16} y={28 + dy} width={16} height={3} fill={fgLo} />
          <rect x={13} y={31 + dy} width={22} height={2} fill="#38bdf8" />
        </>
      );
    case 'anchor':
      return (
        <>
          <rect x={20} y={11 + dy} width={8} height={22} fill={outline} />
          <rect x={15} y={15 + dy} width={18} height={5} fill={outline} />
          <rect x={13} y={25 + dy} width={22} height={7} fill={outline} />
          <rect x={22} y={12 + dy} width={4} height={19} fill={fg} />
          <rect x={17} y={16 + dy} width={14} height={3} fill={fgHi} />
          <rect x={15} y={27 + dy} width={18} height={4} fill={fg} />
          <rect x={14} y={24 + dy} width={4} height={5} fill={fgHi} />
          <rect x={30} y={24 + dy} width={4} height={5} fill={fgHi} />
          <rect x={22} y={12 + dy} width={4} height={3} fill="#ffffff" />
        </>
      );
    case 'castle':
      return (
        <>
          <rect x={13} y={13 + dy} width={22} height={19} fill={outline} />
          <rect x={14} y={13 + dy} width={5} height={6} fill={fgHi} />
          <rect x={21} y={13 + dy} width={6} height={6} fill={fgHi} />
          <rect x={29} y={13 + dy} width={5} height={6} fill={fgHi} />
          <rect x={14} y={19 + dy} width={20} height={12} fill={fg} />
          <rect x={14} y={28 + dy} width={20} height={3} fill={fgLo} />
          <rect x={21} y={24 + dy} width={6} height={7} fill={outline} />
          <rect x={16} y={21 + dy} width={3} height={3} fill={outline} />
          <rect x={29} y={21 + dy} width={3} height={3} fill={outline} />
        </>
      );
    case 'tower':
      return (
        <>
          <rect x={17} y={10 + dy} width={14} height={23} fill={outline} />
          <rect x={22} y={10 + dy} width={4} height={5} fill={fgHi} />
          <rect x={20} y={15 + dy} width={8} height={5} fill={fgHi} />
          <rect x={19} y={20 + dy} width={10} height={7} fill={fg} />
          <rect x={17} y={27 + dy} width={14} height={5} fill={fgLo} />
          <rect x={22} y={22 + dy} width={4} height={4} fill={outline} />
        </>
      );
    case 'cannon':
      return (
        <>
          <rect x={11} y={17 + dy} width={26} height={8} fill={outline} />
          <rect x={16} y={23 + dy} width={10} height={9} fill={outline} />
          <rect x={13} y={19 + dy} width={20} height={5} fill={fg} />
          <rect x={14} y={19 + dy} width={18} height={2} fill={fgHi} />
          <rect x={33} y={18 + dy} width={3} height={6} fill={fgHi} />
          <rect x={17} y={24 + dy} width={8} height={7} fill={fgLo} />
          <rect x={19} y={26 + dy} width={4} height={4} fill={fgHi} />
          <rect x={20} y={27 + dy} width={2} height={2} fill={outline} />
        </>
      );
    case 'tree':
      return (
        <>
          <rect x={14} y={11 + dy} width={20} height={21} fill={outline} />
          <rect x={17} y={12 + dy} width={14} height={11} fill={fgHi} />
          <rect x={14} y={16 + dy} width={20} height={8} fill={fg} />
          <rect x={21} y={24 + dy} width={6} height={8} fill="#92400e" />
          <rect x={18} y={31 + dy} width={12} height={2} fill="#78350f" />
        </>
      );
    case 'bolt':
      return (
        <>
          <rect x={21} y={10 + dy} width={10} height={7} fill={outline} />
          <rect x={16} y={17 + dy} width={14} height={6} fill={outline} />
          <rect x={18} y={23 + dy} width={8} height={9} fill={outline} />
          <rect x={23} y={11 + dy} width={7} height={6} fill={fgHi} />
          <rect x={17} y={17 + dy} width={11} height={5} fill={fg} />
          <rect x={21} y={22 + dy} width={6} height={6} fill={fg} />
          <rect x={18} y={28 + dy} width={4} height={5} fill="#ffffff" />
        </>
      );
    case 'flame':
      return (
        <>
          <rect x={18} y={11 + dy} width={12} height={21} fill={outline} />
          <rect x={16} y={17 + dy} width={16} height={13} fill={outline} />
          <rect x={22} y={12 + dy} width={4} height={6} fill={fgHi} />
          <rect x={17} y={18 + dy} width={14} height={11} fill={fg} />
          <rect x={19} y={28 + dy} width={10} height={4} fill={fgLo} />
          <rect x={21} y={20 + dy} width={6} height={7} fill="#fde047" />
          <rect x={22} y={23 + dy} width={4} height={4} fill="#ffffff" />
        </>
      );
    case 'cross':
      return (
        <>
          <rect x={19} y={10 + dy} width={10} height={24} fill={outline} />
          <rect x={12} y={17 + dy} width={24} height={10} fill={outline} />
          <rect x={21} y={12 + dy} width={6} height={20} fill={fg} />
          <rect x={14} y={19 + dy} width={20} height={6} fill={fg} />
          <rect x={22} y={13 + dy} width={2} height={18} fill={fgHi} />
        </>
      );
    case 'trident':
      return (
        <>
          <rect x={14} y={11 + dy} width={20} height={21} fill={outline} />
          <rect x={15} y={12 + dy} width={3} height={10} fill={fg} />
          <rect x={22} y={10 + dy} width={4} height={22} fill={fgHi} />
          <rect x={30} y={12 + dy} width={3} height={10} fill={fg} />
          <rect x={15} y={20 + dy} width={18} height={3} fill={fg} />
          <rect x={20} y={28 + dy} width={8} height={4} fill="#fde047" />
        </>
      );
    case 'rose':
      return (
        <>
          <rect x={15} y={12 + dy} width={18} height={19} fill={outline} />
          <rect x={17} y={14 + dy} width={14} height={12} fill="#f8fafc" />
          <rect x={15} y={17 + dy} width={18} height={6} fill="#e2e8f0" />
          <rect x={20} y={17 + dy} width={8} height={6} fill="#ef4444" />
          <rect x={22} y={19 + dy} width={4} height={3} fill="#fde047" />
          <rect x={16} y={27 + dy} width={16} height={4} fill="#15803d" />
          <rect x={22} y={29 + dy} width={4} height={4} fill="#16a34a" />
        </>
      );
    case 'phoenix':
      return (
        <>
          <rect x={12} y={12 + dy} width={24} height={20} fill={outline} />
          <rect x={12} y={15 + dy} width={7} height={8} fill={fgHi} />
          <rect x={29} y={15 + dy} width={7} height={8} fill={fgHi} />
          <rect x={19} y={12 + dy} width={10} height={14} fill={fg} />
          <rect x={21} y={10 + dy} width={6} height={4} fill="#fde047" />
          <rect x={18} y={26 + dy} width={12} height={6} fill="#ef4444" />
          <rect x={22} y={14 + dy} width={4} height={3} fill="#ffffff" />
        </>
      );
    case 'cockerel':
      return (
        <>
          <rect x={15} y={11 + dy} width={18} height={21} fill={outline} />
          <rect x={19} y={11 + dy} width={6} height={3} fill="#ef4444" />
          <rect x={20} y={14 + dy} width={6} height={6} fill={fgHi} />
          <rect x={26} y={16 + dy} width={4} height={3} fill="#fde047" />
          <rect x={16} y={19 + dy} width={11} height={7} fill={fg} />
          <rect x={14} y={17 + dy} width={5} height={6} fill={fgLo} />
          <rect x={20} y={26 + dy} width={8} height={6} fill="#f8fafc" />
          <rect x={22} y={28 + dy} width={4} height={3} fill={outline} />
        </>
      );
    case 'hammers':
      return (
        <>
          <rect x={13} y={12 + dy} width={22} height={20} fill={outline} />
          <rect x={14} y={13 + dy} width={7} height={5} fill={fgHi} />
          <rect x={27} y={13 + dy} width={7} height={5} fill={fgHi} />
          <rect x={16} y={18 + dy} width={3} height={11} fill="#d97706" />
          <rect x={29} y={18 + dy} width={3} height={11} fill="#d97706" />
          <rect x={21} y={20 + dy} width={6} height={5} fill="#fde047" />
          <rect x={16} y={28 + dy} width={16} height={3} fill={fg} />
        </>
      );
    case 'fox':
      return (
        <>
          <rect x={14} y={12 + dy} width={20} height={20} fill={outline} />
          <rect x={15} y={12 + dy} width={5} height={6} fill="#ea580c" />
          <rect x={28} y={12 + dy} width={5} height={6} fill="#ea580c" />
          <rect x={16} y={17 + dy} width={16} height={8} fill="#f97316" />
          <rect x={18} y={23 + dy} width={12} height={6} fill="#f8fafc" />
          <rect x={18} y={19 + dy} width={3} height={3} fill="#070b14" />
          <rect x={27} y={19 + dy} width={3} height={3} fill="#070b14" />
          <rect x={22} y={27 + dy} width={4} height={3} fill="#070b14" />
        </>
      );
    case 'zebra':
      return (
        <>
          <rect x={15} y={12 + dy} width={18} height={20} fill={outline} />
          <rect x={16} y={13 + dy} width={16} height={18} fill="#f8fafc" />
          <rect x={16} y={16 + dy} width={16} height={3} fill="#090e1c" />
          <rect x={16} y={22 + dy} width={16} height={3} fill="#090e1c" />
          <rect x={19} y={28 + dy} width={10} height={3} fill="#090e1c" />
          <rect x={19} y={13 + dy} width={10} height={3} fill={fg} />
          <rect x={26} y={18 + dy} width={3} height={3} fill="#ef4444" />
        </>
      );
    case 'kirin':
      return (
        <>
          <rect x={14} y={11 + dy} width={20} height={21} fill={outline} />
          <rect x={18} y={11 + dy} width={3} height={5} fill="#fde047" />
          <rect x={27} y={11 + dy} width={3} height={5} fill="#fde047" />
          <rect x={15} y={16 + dy} width={18} height={9} fill={fg} />
          <rect x={18} y={25 + dy} width={12} height={7} fill={fgLo} />
          <rect x={19} y={18 + dy} width={3} height={3} fill="#ffffff" />
          <rect x={26} y={18 + dy} width={3} height={3} fill="#ffffff" />
        </>
      );
    case 'rabbit':
      return (
        <>
          <rect x={15} y={10 + dy} width={18} height={22} fill={outline} />
          <rect x={18} y={11 + dy} width={3} height={9} fill="#f8fafc" />
          <rect x={27} y={11 + dy} width={3} height={9} fill="#f8fafc" />
          <rect x={16} y={19 + dy} width={16} height={12} fill="#f8fafc" />
          <rect x={19} y={22 + dy} width={3} height={3} fill="#38bdf8" />
          <rect x={26} y={22 + dy} width={3} height={3} fill="#38bdf8" />
          <rect x={22} y={26 + dy} width={4} height={3} fill="#ec4899" />
        </>
      );
    case 'shark':
      return (
        <>
          <rect x={14} y={12 + dy} width={20} height={19} fill={outline} />
          <rect x={21} y={12 + dy} width={6} height={6} fill="#38bdf8" />
          <rect x={15} y={18 + dy} width={18} height={7} fill="#0284c7" />
          <rect x={16} y={24 + dy} width={16} height={5} fill="#f8fafc" />
          <rect x={19} y={26 + dy} width={10} height={2} fill="#090e1c" />
          <rect x={27} y={20 + dy} width={3} height={3} fill="#ffffff" />
        </>
      );
    case 'beetle':
      return (
        <>
          <rect x={13} y={12 + dy} width={22} height={20} fill={outline} />
          <rect x={16} y={12 + dy} width={3} height={6} fill={fgHi} />
          <rect x={29} y={12 + dy} width={3} height={6} fill={fgHi} />
          <rect x={18} y={17 + dy} width={12} height={13} fill={fg} />
          <rect x={23} y={18 + dy} width={2} height={12} fill="#090e1c" />
          <rect x={13} y={19 + dy} width={5} height={3} fill={fgLo} />
          <rect x={30} y={19 + dy} width={5} height={3} fill={fgLo} />
          <rect x={13} y={25 + dy} width={5} height={3} fill={fgLo} />
          <rect x={30} y={25 + dy} width={5} height={3} fill={fgLo} />
        </>
      );
    case 'cat':
      return (
        <>
          <rect x={15} y={12 + dy} width={18} height={19} fill={outline} />
          <rect x={16} y={12 + dy} width={5} height={6} fill="#94a3b8" />
          <rect x={27} y={12 + dy} width={5} height={6} fill="#94a3b8" />
          <rect x={16} y={17 + dy} width={16} height={12} fill="#94a3b8" />
          <rect x={18} y={20 + dy} width={3} height={3} fill="#38bdf8" />
          <rect x={27} y={20 + dy} width={3} height={3} fill="#38bdf8" />
          <rect x={22} y={24 + dy} width={4} height={3} fill="#f8fafc" />
        </>
      );
    case 'trex':
      return (
        <>
          <rect x={14} y={12 + dy} width={20} height={20} fill={outline} />
          <rect x={18} y={13 + dy} width={14} height={8} fill={fgHi} />
          <rect x={24} y={19 + dy} width={8} height={3} fill="#f8fafc" />
          <rect x={15} y={20 + dy} width={10} height={11} fill={fg} />
          <rect x={13} y={26 + dy} width={5} height={5} fill={fgLo} />
          <rect x={21} y={15 + dy} width={3} height={3} fill="#fde047" />
        </>
      );
    case 'dolphin':
      return (
        <>
          <rect x={13} y={13 + dy} width={22} height={19} fill={outline} />
          <rect x={16} y={14 + dy} width={16} height={6} fill="#38bdf8" />
          <rect x={13} y={19 + dy} width={9} height={6} fill="#38bdf8" />
          <rect x={26} y={19 + dy} width={9} height={6} fill="#38bdf8" />
          <rect x={19} y={21 + dy} width={10} height={5} fill="#f8fafc" />
          <rect x={14} y={29 + dy} width={20} height={3} fill="#0284c7" />
        </>
      );
    case 'crescent':
      return (
        <>
          <rect x={16} y={12 + dy} width={18} height={20} fill={outline} />
          <rect x={17} y={13 + dy} width={13} height={18} fill={fg} />
          <rect x={22} y={16 + dy} width={11} height={12} fill={outline} />
          <rect x={27} y={20 + dy} width={4} height={4} fill="#fde047" />
        </>
      );
    case 'bear_tree':
      return (
        <>
          <rect x={14} y={12 + dy} width={20} height={20} fill={outline} />
          <rect x={22} y={12 + dy} width={10} height={9} fill="#16a34a" />
          <rect x={25} y={21 + dy} width={4} height={9} fill="#92400e" />
          <rect x={15} y={18 + dy} width={8} height={12} fill="#78350f" />
          <rect x={16} y={15 + dy} width={6} height={4} fill="#92400e" />
        </>
      );
    case 'seahorse':
      return (
        <>
          <rect x={15} y={11 + dy} width={18} height={21} fill={outline} />
          <rect x={20} y={12 + dy} width={8} height={6} fill={fgHi} />
          <rect x={27} y={15 + dy} width={5} height={3} fill={fg} />
          <rect x={19} y={18 + dy} width={8} height={9} fill={fg} />
          <rect x={16} y={20 + dy} width={3} height={6} fill="#38bdf8" />
          <rect x={21} y={27 + dy} width={6} height={4} fill={fgLo} />
        </>
      );
    case 'bridge':
      return (
        <>
          <rect x={13} y={13 + dy} width={22} height={19} fill={outline} />
          <rect x={14} y={20 + dy} width={20} height={3} fill={fgHi} />
          <rect x={16} y={14 + dy} width={4} height={17} fill={fg} />
          <rect x={28} y={14 + dy} width={4} height={17} fill={fg} />
          <rect x={20} y={17 + dy} width={8} height={3} fill="#fde047" />
          <rect x={14} y={29 + dy} width={20} height={3} fill="#38bdf8" />
        </>
      );
    case 'ball':
    default:
      return (
        <>
          <rect x={16} y={14 + dy} width={16} height={16} fill={outline} />
          <rect x={18} y={16 + dy} width={12} height={12} fill="#f8fafc" />
          <rect x={22} y={20 + dy} width={4} height={4} fill={outline} />
          <rect x={18} y={16 + dy} width={3} height={3} fill={fg} />
          <rect x={27} y={16 + dy} width={3} height={3} fill={fg} />
          <rect x={18} y={25 + dy} width={3} height={3} fill={fg} />
          <rect x={27} y={25 + dy} width={3} height={3} fill={fg} />
        </>
      );
  }
}

function PixelStar({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x + 1} y={y} width={3} height={5} fill="#070b14" />
      <rect x={x} y={y + 1} width={5} height={3} fill="#070b14" />
      <rect x={x + 2} y={y} width={1} height={5} fill="#fde047" />
      <rect x={x} y={y + 2} width={5} height={1} fill="#fde047" />
      <rect x={x + 1} y={y + 1} width={3} height={3} fill="#fef08a" />
      <rect x={x + 2} y={y + 2} width={1} height={1} fill="#ffffff" />
    </>
  );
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
  const trimBase = club.tier === 1 ? '#facc15' : club.accentColor;
  const clipRects = getClipRects(crest.shape);
  const starCount = club.tier === 1 ? 2 : club.tier === 2 ? 1 : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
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

      {renderOuterOutline(crest.shape, darkEdge, trimBase)}

      <g clipPath={`url(#${clipId})`}>
        {renderCrestPattern(crest.pattern, club.primaryColor, club.secondaryColor, trimBase)}

        {/* Inner enameled specular bevel & depth shading */}
        <rect x={5} y={5} width={38} height={2} fill="#ffffff" opacity={0.22} />
        <rect x={5} y={7} width={2} height={36} fill="#ffffff" opacity={0.14} />
        <rect x={41} y={7} width={2} height={36} fill="#000000" opacity={0.18} />
        <rect x={5} y={37} width={38} height={8} fill="#000000" opacity={0.26} />

        {/* Heraldic Emblem */}
        {renderCrestSymbol(
          crest.symbol,
          club.accentColor,
          club.primaryColor,
          darkEdge,
          crest.shape === 'crowned',
        )}

        {/* Division Tier Pixel Stars */}
        {starCount === 1 && <PixelStar x={21} y={34} />}
        {starCount === 2 && (
          <>
            <PixelStar x={16} y={34} />
            <PixelStar x={27} y={34} />
          </>
        )}
      </g>
    </svg>
  );
}
