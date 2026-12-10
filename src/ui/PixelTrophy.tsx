import { TROPHY_BY_ID } from '../data/trophyCompendium';
import type { PixelTrophyDesign } from '../engine/types';

type PixelTrophyProps = {
  trophyId?: string;
  design?: PixelTrophyDesign;
  primaryColor?: string;
  secondaryColor?: string;
  ribbonColor?: string;
  size?: number;
  locked?: boolean;
  className?: string;
};

type RectDef = [number, number, number, number, string];

function buildPlinth(woodColor = '#5c2d0c', trimColor = '#b45309', plateColor = '#fde047'): RectDef[] {
  return [
    [9, 25, 14, 2, trimColor],
    [7, 27, 18, 4, woodColor],
    [8, 28, 16, 2, '#78350f'],
    [12, 28, 8, 2, plateColor],
  ];
}

function getDesignRects(
  design: PixelTrophyDesign,
  primary: string,
  secondary: string,
  ribbon: string,
): RectDef[] {
  const hi = '#fef9c3';
  const silverHi = '#ffffff';
  const darkRim = '#475569';

  switch (design) {
    case 'crowned_gold_cup':
    case 'laurel_gilt_cup':
      return [
        // Crown finial
        [11, 2, 2, 2, hi],
        [15, 1, 2, 3, hi],
        [19, 2, 2, 2, hi],
        [11, 4, 10, 2, primary],
        // Cup bowl
        [9, 6, 14, 9, primary],
        [10, 7, 3, 6, hi],
        [10, 15, 12, 3, secondary],
        // Two handles & ribbons
        [5, 7, 4, 2, primary],
        [4, 9, 2, 5, primary],
        [6, 13, 3, 2, primary],
        [23, 7, 4, 2, primary],
        [26, 9, 2, 5, primary],
        [23, 13, 3, 2, primary],
        [6, 15, 2, 6, ribbon],
        [24, 15, 2, 6, ribbon],
        // Stem
        [14, 18, 4, 7, primary],
        [12, 23, 8, 2, secondary],
        ...buildPlinth('#1e3a8a', primary, hi),
      ];

    case 'big_ears_amphora':
      return [
        // Sweeping Big-Ears handles
        [3, 5, 5, 2, primary],
        [2, 7, 3, 8, primary],
        [5, 14, 4, 2, primary],
        [24, 5, 5, 2, primary],
        [27, 7, 3, 8, primary],
        [23, 14, 4, 2, primary],
        // Amphora body
        [10, 3, 12, 2, silverHi],
        [9, 5, 14, 11, primary],
        [10, 6, 3, 8, silverHi],
        [11, 16, 10, 3, secondary],
        [14, 19, 4, 6, primary],
        [11, 23, 10, 2, secondary],
        // Ribbons
        [5, 16, 2, 6, ribbon],
        [25, 16, 2, 6, ribbon],
        ...buildPlinth('#0f172a', '#cbd5e1', '#facc15'),
      ];

    case 'meisterschale_platter':
    case 'platter_ring':
      return [
        // Wide championship platter
        [10, 3, 12, 2, primary],
        [7, 5, 18, 2, primary],
        [5, 7, 22, 12, primary],
        [7, 19, 18, 2, primary],
        [10, 21, 12, 2, primary],
        // Inner ring & inlay gems
        [9, 8, 14, 10, silverHi],
        [11, 10, 10, 6, design === 'platter_ring' ? '#0f172a' : secondary],
        [13, 12, 6, 2, primary],
        [7, 9, 2, 2, secondary],
        [23, 9, 2, 2, secondary],
        [7, 15, 2, 2, secondary],
        [23, 15, 2, 2, secondary],
        [15, 5, 2, 2, '#facc15'],
        [15, 19, 2, 2, '#facc15'],
        // Stand
        [13, 23, 6, 3, darkRim],
        ...buildPlinth('#1e293b', '#94a3b8', '#fde047'),
      ];

    case 'hexagone_ring':
      return [
        // Sculpted hexagonal ring
        [11, 3, 10, 2, primary],
        [8, 5, 16, 3, primary],
        [6, 8, 4, 10, secondary],
        [22, 8, 4, 10, secondary],
        [10, 8, 12, 10, '#090e1c'],
        [13, 11, 6, 4, primary],
        [8, 18, 16, 3, primary],
        [11, 21, 10, 2, primary],
        [14, 23, 4, 2, secondary],
        [7, 17, 2, 5, ribbon],
        [23, 17, 2, 5, ribbon],
        ...buildPlinth('#1e293b', '#facc15', '#ffffff'),
      ];

    case 'lotus_gold_spire':
    case 'teak_silver_cup':
      return [
        // Thai-inspired tapered lotus spire lid
        [15, 1, 2, 3, hi],
        [14, 4, 4, 2, primary],
        [12, 6, 8, 2, primary],
        [10, 8, 12, 8, primary],
        [11, 9, 3, 5, hi],
        [8, 10, 2, 5, secondary],
        [22, 10, 2, 5, secondary],
        [12, 16, 8, 3, secondary],
        [14, 19, 4, 6, primary],
        // Tricolor ribbons
        [7, 15, 2, 7, ribbon],
        [23, 15, 2, 7, '#1d4ed8'],
        ...buildPlinth(design === 'teak_silver_cup' ? '#78350f' : '#1e3a8a', primary, hi),
      ];

    case 'engraved_shield':
      return [
        [7, 4, 18, 2, primary],
        [5, 6, 22, 11, primary],
        [7, 17, 18, 4, primary],
        [10, 21, 12, 3, primary],
        [14, 24, 4, 2, primary],
        [8, 7, 16, 10, secondary],
        [11, 9, 10, 6, primary],
        [14, 11, 4, 2, ribbon],
        [6, 17, 2, 6, ribbon],
        [24, 17, 2, 6, ribbon],
        ...buildPlinth('#334155', '#facc15', '#ffffff'),
      ];

    case 'scudetto_wings':
    case 'taeguk_winged_cup':
      return [
        // Winged spiral silhouettes
        [4, 5, 4, 3, hi],
        [3, 8, 5, 4, primary],
        [6, 12, 3, 4, secondary],
        [24, 5, 4, 3, hi],
        [24, 8, 5, 4, primary],
        [23, 12, 3, 4, secondary],
        // Center cup + shield
        [10, 5, 12, 11, primary],
        [12, 8, 8, 6, secondary],
        [14, 10, 4, 2, ribbon],
        [14, 16, 4, 8, primary],
        ...buildPlinth('#0f172a', primary, '#ffffff'),
      ];

    case 'orbital_world_globe':
      return [
        // Orbital rings & golden globe
        [11, 4, 10, 10, primary],
        [13, 5, 4, 4, hi],
        [6, 8, 20, 2, secondary],
        [8, 12, 16, 2, secondary],
        [14, 2, 4, 20, ribbon],
        [13, 14, 6, 5, primary],
        [11, 19, 10, 6, secondary],
        ...buildPlinth('#0f172a', '#facc15', '#38bdf8'),
      ];

    case 'spiral_ribbon_globe':
      return [
        // World Cup Globe top
        [12, 2, 8, 8, primary],
        [13, 3, 3, 3, hi],
        [16, 6, 3, 2, '#eab308'],
        // Dynamic twin spiral ribbons supporting globe
        [11, 10, 10, 4, secondary],
        [12, 14, 8, 5, primary],
        [11, 19, 10, 4, secondary],
        [13, 20, 6, 2, ribbon],
        [10, 23, 12, 2, primary],
        ...buildPlinth('#14532d', '#facc15', '#fef08a'),
      ];

    case 'liberators_figure':
      return [
        // Golden footballer figurine crowning silver globe
        [15, 1, 2, 2, '#facc15'],
        [14, 3, 4, 3, '#facc15'],
        [11, 6, 10, 8, primary],
        [12, 7, 3, 3, silverHi],
        [10, 14, 12, 4, '#facc15'],
        [9, 18, 14, 7, secondary],
        [11, 19, 10, 5, '#92400e'],
        ...buildPlinth('#451a03', '#facc15', '#fde047'),
      ];

    case 'spiral_flame':
      return [
        // Sculpted radiant flame spiral
        [15, 1, 3, 4, secondary],
        [12, 4, 6, 4, primary],
        [10, 8, 10, 6, secondary],
        [12, 9, 5, 4, silverHi],
        [11, 14, 10, 5, primary],
        [13, 19, 6, 6, secondary],
        [8, 16, 2, 6, ribbon],
        [22, 16, 2, 6, ribbon],
        ...buildPlinth('#1e293b', '#facc15', '#ffffff'),
      ];

    case 'golden_ball':
      return [
        // Faceted golden football on pedestal
        [12, 4, 8, 12, primary],
        [10, 6, 12, 8, primary],
        [13, 6, 3, 3, hi],
        [15, 9, 4, 3, '#d97706'],
        [11, 11, 3, 2, '#d97706'],
        [13, 16, 6, 4, '#b45309'],
        [10, 20, 12, 5, '#78350f'],
        ...buildPlinth('#090e1c', primary, hi),
      ];

    case 'golden_boot':
      return [
        // Sculpted 16-bit golden boot on obsidian plinth
        [8, 8, 6, 9, primary],
        [14, 11, 10, 6, primary],
        [22, 13, 4, 4, hi],
        [9, 10, 3, 5, hi],
        [8, 17, 17, 2, '#d97706'],
        [9, 19, 2, 2, silverHi],
        [14, 19, 2, 2, silverHi],
        [20, 19, 2, 2, silverHi],
        [7, 21, 18, 4, secondary],
        ...buildPlinth('#020617', primary, hi),
      ];

    case 'golden_glove':
    case 'golden_boy':
      return [
        // Golden GK Glove / Rising Star Crest
        [10, 4, 3, 7, primary],
        [14, 3, 3, 8, hi],
        [18, 4, 3, 7, primary],
        [7, 9, 3, 5, primary],
        [10, 10, 12, 8, primary],
        [12, 12, 8, 4, secondary],
        [12, 18, 8, 5, ribbon],
        ...buildPlinth('#0f172a', primary, '#ffffff'),
      ];

    case 'manager_laurel':
      return [
        // Laurel wreath framing golden tactical whistle
        [6, 6, 3, 10, secondary],
        [8, 16, 4, 3, secondary],
        [23, 6, 3, 10, secondary],
        [20, 16, 4, 3, secondary],
        [11, 9, 9, 7, primary],
        [20, 10, 4, 3, hi],
        [13, 11, 4, 3, '#0f172a'],
        [14, 19, 4, 6, primary],
        ...buildPlinth('#451a03', primary, hi),
      ];

    default:
      // Ornate amphora / urn / pitcher / chalice / lotus bowl
      return [
        [10, 3, 12, 2, hi],
        [9, 5, 14, 10, primary],
        [10, 6, 3, 7, hi],
        [6, 7, 3, 5, secondary],
        [23, 7, 3, 5, secondary],
        [11, 15, 10, 4, secondary],
        [14, 19, 4, 6, primary],
        [6, 14, 2, 7, ribbon],
        [24, 14, 2, 7, ribbon],
        ...buildPlinth('#1e293b', primary, hi),
      ];
  }
}

export function PixelTrophy({
  trophyId,
  design,
  primaryColor,
  secondaryColor,
  ribbonColor,
  size = 48,
  locked = false,
  className = '',
}: PixelTrophyProps) {
  const entry = trophyId ? TROPHY_BY_ID[trophyId] : undefined;
  const resolvedDesign = design ?? entry?.design ?? 'crowned_gold_cup';
  const primary = locked ? '#334155' : (primaryColor ?? entry?.primaryColor ?? '#facc15');
  const secondary = locked ? '#1e293b' : (secondaryColor ?? entry?.secondaryColor ?? '#0284c7');
  const ribbon = locked ? '#475569' : (ribbonColor ?? entry?.ribbonColor ?? '#ef4444');

  const rects = getDesignRects(resolvedDesign, primary, secondary, ribbon);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      className={`inline-block shrink-0 pixelated ${locked ? 'opacity-65' : ''} ${className}`}
      aria-hidden="true"
    >
      {rects.map(([x, y, w, h, fill], idx) => (
        <rect key={idx} x={x} y={y} width={w} height={h} fill={locked ? (idx % 2 === 0 ? '#334155' : '#1e293b') : fill} />
      ))}
    </svg>
  );
}
