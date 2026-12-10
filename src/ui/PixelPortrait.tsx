import type { ReactNode } from 'react';
import { EXPANDED_APPEARANCE_LIMITS } from '../data/appearanceCatalog';
import { EYE_COLORS, HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type {
  AppearanceConfig,
  Club,
  ClubCrestConfig,
  ClubKitPattern,
  Nation,
  PortraitExpression,
} from '../engine/types';
import { ClubCrestRenderer, resolveHeraldicCrest } from './clubCrestRenderer';

export const APPEARANCE_LIMITS = EXPANDED_APPEARANCE_LIMITS;

export function resolveKitPatternIndex(
  kitStyle: number | undefined,
  clubKitPattern?: ClubKitPattern,
): number {
  if (kitStyle === 5) return 5;
  if (clubKitPattern) {
    switch (clubKitPattern) {
      case 'stripes':
        return 1;
      case 'halved':
        return 2;
      case 'hoops':
        return 3;
      case 'sash':
        return 4;
      case 'band':
        return 6;
      case 'sleeves':
        return 7;
      case 'solid':
      default:
        return 0;
    }
  }
  return (((kitStyle ?? 0) % APPEARANCE_LIMITS.kitStyle) + APPEARANCE_LIMITS.kitStyle) % APPEARANCE_LIMITS.kitStyle;
}

type PixelPortraitProps = {
  appearance: AppearanceConfig;
  kitPrimary?: string;
  kitSecondary?: string;
  kitAccent?: string;
  kitPattern?: ClubKitPattern;
  injured?: boolean;
  tired?: boolean;
  captain?: boolean;
  mood?: PortraitExpression;
  previewOutfitMode?: 'match_kit' | 'off_pitch';
  size?: number;
  goldFrame?: boolean;
  className?: string;
};

const OUTLINE = '#090e1c';

function px(x: number, y: number, w: number, h: number, fill: string, key: string): ReactNode {
  return <rect key={key} x={x} y={y} width={w} height={h} fill={fill} />;
}

function modIndex(val: number | undefined, max: number): number {
  const n = Number.isFinite(val) ? Math.trunc(val ?? 0) : 0;
  return ((n % max) + max) % max;
}

const EXPRESSION_INDEX_MAP: (PortraitExpression | 'wink')[] = [
  'determined',
  'confident',
  'cheerful',
  'fierce',
  'stoic',
  'tense',
  'neutral',
  'wink',
];

export function PixelPortrait({
  appearance,
  kitPrimary = '#2563eb',
  kitSecondary = '#f8fafc',
  kitAccent = '#fbbf24',
  kitPattern,
  injured = false,
  tired = false,
  captain = false,
  mood = 'determined',
  previewOutfitMode = 'match_kit',
  size = 96,
  goldFrame = true,
  className = '',
}: PixelPortraitProps) {
  const skin = SKIN_PALETTES[modIndex(appearance.skinTone, SKIN_PALETTES.length)]!;
  const hair = HAIR_PALETTES[modIndex(appearance.hairColor, HAIR_PALETTES.length)]!;
  const hiColor = HAIR_PALETTES[modIndex(appearance.highlightColor, HAIR_PALETTES.length)]!;
  const eyeColor = EYE_COLORS[modIndex(appearance.eyeColor, EYE_COLORS.length)]!;

  const faceShape = modIndex(appearance.faceShape, APPEARANCE_LIMITS.faceShape);
  const hairStyle = modIndex(appearance.hairStyle, APPEARANCE_LIMITS.hairStyle);
  const hairHighlight = modIndex(appearance.hairHighlight, APPEARANCE_LIMITS.hairHighlight);
  const facialHair = modIndex(appearance.facialHair, APPEARANCE_LIMITS.facialHair);
  const browStyle = modIndex(appearance.eyebrowStyle, APPEARANCE_LIMITS.eyebrowStyle);
  const eyeShape = modIndex(appearance.eyeShape, APPEARANCE_LIMITS.eyeShape);
  const expressionIdx = modIndex(appearance.expression, APPEARANCE_LIMITS.expression);
  const marking = modIndex(appearance.marking, APPEARANCE_LIMITS.marking);
  const accessory = modIndex(appearance.accessory, APPEARANCE_LIMITS.accessory);
  const wristGear = modIndex(appearance.wristGear, APPEARANCE_LIMITS.wristGear);
  const offPitchOutfit = modIndex(appearance.offPitchOutfit, APPEARANCE_LIMITS.offPitchOutfit);
  const kitStyle = resolveKitPatternIndex(appearance.kitStyle, kitPattern);

  const effectiveMood: PortraitExpression | 'wink' = injured
    ? 'injured'
    : tired
      ? 'exhausted'
      : mood !== 'determined'
        ? mood
        : EXPRESSION_INDEX_MAP[expressionIdx] ?? 'determined';

  // Crisp 64x64 Etheria Hue-Shifted Face Proportions across 8 face shapes
  const jawInset =
    faceShape === 1 || faceShape === 5
      ? 2
      : faceShape === 4 || faceShape === 2
        ? 3
        : faceShape === 7
          ? 2
          : 1;
  const cheekWidth =
    faceShape === 3
      ? 26
      : faceShape === 4 || faceShape === 7
        ? 22
        : faceShape === 6
          ? 25
          : 24;
  const cheekX = Math.floor((64 - cheekWidth) / 2);

  // Determine back hair families
  const hasLongBackHair =
    hairStyle === 3 ||
    hairStyle === 10 ||
    hairStyle === 15 ||
    hairStyle === 16 ||
    hairStyle === 26 ||
    hairStyle === 27 ||
    hairStyle === 32;

  const renderBackHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    const ombreFill = hairHighlight === 3 ? hiColor.base : hair.shadow;
    const tipHiFill = hairHighlight === 1 || hairHighlight === 3 ? hiColor.high : hair.high;

    if (hasLongBackHair) {
      els.push(px(14, 15, 36, 30, OUTLINE, 'bh_o'));
      els.push(px(15, 16, 34, 28, hair.shadow, 'bh_s'));
      els.push(px(17, 17, 30, 24, hair.base, 'bh_b'));
      els.push(px(18, 22, 4, 12, hair.high, 'bh_hl'));
      els.push(px(42, 22, 4, 12, hair.high, 'bh_hr'));
      if (hairHighlight === 5) {
        els.push(px(32, 17, 15, 24, hiColor.base, 'bh_split'));
      }
      if (hairStyle === 10 || hairStyle === 27 || hairStyle === 32) {
        els.push(px(14, 41, 5, 7, ombreFill, 'bh_w1'));
        els.push(px(45, 41, 5, 7, ombreFill, 'bh_w2'));
      }
      if (hairHighlight === 3 || hairHighlight === 1) {
        els.push(px(16, 39, 32, 4, ombreFill, 'bh_omb'));
        els.push(px(19, 41, 6, 2, tipHiFill, 'bh_ombh1'));
        els.push(px(39, 41, 6, 2, tipHiFill, 'bh_ombh2'));
      }
    } else if (hairStyle === 7) {
      // High Samurai Ponytail
      els.push(px(39, 7, 11, 16, OUTLINE, 'pt_o'));
      els.push(px(40, 8, 9, 14, hair.shadow, 'pt_s'));
      els.push(px(41, 9, 6, 11, hair.base, 'pt_b'));
      els.push(px(42, 10, 3, 5, hairHighlight > 0 ? hiColor.high : hair.high, 'pt_h'));
    } else if (hairStyle === 8 || hairStyle === 31) {
      // Twin Braids / Halo Braid tails
      els.push(px(14, 24, 6, 23, OUTLINE, 'tb_o1'));
      els.push(px(44, 24, 6, 23, OUTLINE, 'tb_o2'));
      els.push(px(15, 25, 4, 21, hair.base, 'tb_b1'));
      els.push(px(45, 25, 4, 21, hairHighlight === 5 ? hiColor.base : hair.base, 'tb_b2'));
      els.push(px(15, 29, 3, 2, hairHighlight > 0 ? hiColor.high : hair.high, 'tb_h1'));
      els.push(px(46, 29, 3, 2, hairHighlight > 0 ? hiColor.high : hair.high, 'tb_h2'));
      els.push(px(15, 36, 3, 2, hairHighlight > 0 ? hiColor.base : hair.high, 'tb_h3'));
      els.push(px(46, 36, 3, 2, hairHighlight > 0 ? hiColor.base : hair.high, 'tb_h4'));
    } else if (hairStyle === 9 || hairStyle === 30) {
      // Classic Full Afro / Taper Afro
      const expand = hairStyle === 9 ? 0 : 2;
      els.push(px(12 + expand, 5 + expand, 40 - expand * 2, 26 - expand, OUTLINE, 'af_o'));
      els.push(px(13 + expand, 6 + expand, 38 - expand * 2, 24 - expand, hair.shadow, 'af_s'));
      els.push(px(15 + expand, 8 + expand, 34 - expand * 2, 20 - expand, hair.base, 'af_b'));
      if (hairHighlight === 5) {
        els.push(px(32, 8 + expand, 17 - expand, 18 - expand, hiColor.base, 'af_sp'));
      }
      els.push(px(19, 9 + expand, 16, 4, hairHighlight === 1 ? hiColor.high : hair.high, 'af_h'));
    } else if (hairStyle === 12) {
      // Retro Mullet back tail
      els.push(px(17, 29, 30, 18, OUTLINE, 'ml_o'));
      els.push(px(18, 30, 28, 16, hair.shadow, 'ml_s'));
      els.push(px(20, 32, 24, 12, hairHighlight === 3 ? hiColor.base : hair.base, 'ml_b'));
    } else if (hairStyle === 20) {
      // Swept Dreadlocks
      els.push(px(13, 18, 7, 27, OUTLINE, 'dr_o1'));
      els.push(px(44, 18, 7, 27, OUTLINE, 'dr_o2'));
      for (let row = 0; row < 5; row++) {
        const fill = hairHighlight === 3 && row >= 3 ? hiColor.base : row % 2 === 0 ? hair.base : hair.shadow;
        els.push(px(14, 19 + row * 5, 5, 4, fill, `dr_l_${row}`));
        els.push(px(45, 19 + row * 5, 5, 4, hairHighlight === 5 ? hiColor.base : fill, `dr_r_${row}`));
      }
    } else if (hairStyle === 29) {
      // Twin Dread Buns
      els.push(px(11, 5, 11, 11, OUTLINE, 'tdb_o1'));
      els.push(px(42, 5, 11, 11, OUTLINE, 'tdb_o2'));
      els.push(px(12, 6, 9, 9, hair.base, 'tdb_b1'));
      els.push(px(43, 6, 9, 9, hairHighlight === 5 ? hiColor.base : hair.base, 'tdb_b2'));
      els.push(px(14, 7, 4, 3, hairHighlight > 0 ? hiColor.high : hair.high, 'tdb_h1'));
      els.push(px(45, 7, 4, 3, hairHighlight > 0 ? hiColor.high : hair.high, 'tdb_h2'));
    } else if (hairStyle === 28) {
      // Burst Fade Mohawk back neck tail
      els.push(px(26, 28, 12, 16, OUTLINE, 'bfm_o'));
      els.push(px(27, 29, 10, 14, hairHighlight === 3 ? hiColor.base : hair.base, 'bfm_b'));
    }
    return els;
  };

  const renderWristGear = (): ReactNode[] => {
    if (wristGear === 0) return [];
    const els: ReactNode[] = [];
    const bandColor =
      wristGear === 1
        ? '#f8fafc'
        : wristGear === 2
          ? '#1e293b'
          : wristGear === 3
            ? kitPrimary
            : wristGear === 4
              ? '#22d3ee'
              : wristGear === 5
                ? '#facc15'
                : wristGear === 6
                  ? '#e2e8f0'
                  : '#ef4444';
    const trimColor =
      wristGear === 3
        ? kitAccent
        : wristGear === 6
          ? '#0ea5e9'
          : wristGear === 7
            ? '#2563eb'
            : '#f8fafc';
    // Raised forearm / wrist peek at bottom-right frame corner for clear visibility
    els.push(px(51, 52, 9, 12, OUTLINE, 'wg_arm_o'));
    els.push(px(52, 53, 7, 6, skin.base, 'wg_arm_s'));
    els.push(px(52, 59, 7, 5, skin.mid, 'wg_arm_m'));
    els.push(px(51, 57, 9, 4, OUTLINE, 'wg_b_o'));
    els.push(px(52, 58, 7, 2, bandColor, 'wg_b_c'));
    els.push(px(54, 58, 3, 2, trimColor, 'wg_b_t'));
    return els;
  };

  const renderOffPitchOutfit = (): ReactNode[] => {
    const els: ReactNode[] = [];
    els.push(px(9, 45, 46, 19, OUTLINE, 'kit_o1'));
    els.push(px(12, 42, 40, 5, OUTLINE, 'kit_o2'));

    switch (offPitchOutfit) {
      case 1: {
        // Streetwear Oversize Hoodie
        els.push(px(10, 46, 44, 18, '#1e293b', 'hd_b'));
        els.push(px(13, 43, 38, 4, '#334155', 'hd_sh'));
        els.push(px(21, 43, 22, 6, '#0f172a', 'hd_rim'));
        els.push(px(27, 48, 2, 10, '#f8fafc', 'hd_str1'));
        els.push(px(35, 48, 2, 10, '#f8fafc', 'hd_str2'));
        els.push(px(38, 53, 6, 4, kitAccent, 'hd_patch'));
        break;
      }
      case 2: {
        // Varsity Bomber Jacket
        els.push(px(10, 46, 44, 18, kitPrimary, 'vb_b'));
        els.push(px(10, 46, 10, 18, '#f8fafc', 'vb_sl'));
        els.push(px(44, 46, 10, 18, '#f8fafc', 'vb_sr'));
        els.push(px(24, 45, 16, 4, '#0f172a', 'vb_col'));
        els.push(px(31, 49, 2, 15, '#e2e8f0', 'vb_snap'));
        els.push(px(38, 52, 5, 5, kitAccent, 'vb_v'));
        break;
      }
      case 3: {
        // Pro Tech Tracksuit
        els.push(px(10, 46, 44, 18, '#0f172a', 'ts_b'));
        els.push(px(13, 43, 38, 4, '#1e293b', 'ts_sh'));
        els.push(px(12, 46, 3, 18, '#38bdf8', 'ts_l'));
        els.push(px(49, 46, 3, 18, '#38bdf8', 'ts_r'));
        els.push(px(31, 47, 2, 17, '#94a3b8', 'ts_zip'));
        els.push(px(24, 43, 16, 5, '#38bdf8', 'ts_col'));
        break;
      }
      case 4: {
        // Charcoal Tailored Suit
        els.push(px(10, 46, 44, 18, '#1e293b', 'cs_b'));
        els.push(px(25, 45, 14, 19, '#f8fafc', 'cs_sh'));
        els.push(px(30, 47, 4, 17, '#0ea5e9', 'cs_tie'));
        els.push(px(22, 46, 4, 12, '#0f172a', 'cs_ll'));
        els.push(px(38, 46, 4, 12, '#0f172a', 'cs_lr'));
        break;
      }
      case 5: {
        // Training Compression Bib
        els.push(px(10, 46, 44, 18, '#0f172a', 'tb_under'));
        els.push(px(17, 46, 30, 18, '#84cc16', 'tb_bib'));
        els.push(px(24, 44, 16, 4, '#0f172a', 'tb_neck'));
        els.push(px(38, 51, 5, 4, '#090e1c', 'tb_tag'));
        break;
      }
      case 6: {
        // Retro 90s Collar Jersey
        els.push(px(10, 46, 44, 18, kitSecondary, 'r9_b'));
        els.push(px(14, 46, 6, 18, kitPrimary, 'r9_s1'));
        els.push(px(44, 46, 6, 18, kitPrimary, 'r9_s2'));
        els.push(px(22, 43, 20, 6, kitPrimary, 'r9_col'));
        els.push(px(26, 44, 12, 4, skin.deep, 'r9_neck'));
        break;
      }
      case 7: {
        // Gala White Tuxedo
        els.push(px(10, 46, 44, 18, '#f1f5f9', 'gt_b'));
        els.push(px(13, 43, 38, 4, '#e2e8f0', 'gt_sh'));
        els.push(px(25, 45, 14, 19, '#ffffff', 'gt_shrt'));
        els.push(px(28, 47, 8, 3, '#0f172a', 'gt_bow'));
        els.push(px(31, 47, 2, 3, '#facc15', 'gt_knot'));
        break;
      }
      case 8: {
        // Stadium Windbreaker
        els.push(px(10, 46, 44, 18, '#0369a1', 'wb_b'));
        els.push(px(10, 52, 44, 5, '#fde047', 'wb_band'));
        els.push(px(24, 44, 16, 4, '#0c4a6e', 'wb_col'));
        els.push(px(31, 48, 2, 16, '#e0f2fe', 'wb_zip'));
        break;
      }
      case 9: {
        // Urban Puffer Vest
        els.push(px(10, 46, 44, 18, '#e2e8f0', 'pv_sleeves'));
        els.push(px(17, 45, 30, 19, '#0f172a', 'pv_vest'));
        els.push(px(17, 51, 30, 1, '#334155', 'pv_s1'));
        els.push(px(17, 57, 30, 1, '#334155', 'pv_s2'));
        break;
      }
      case 10: {
        // Minimalist Henley Tee
        els.push(px(10, 46, 44, 18, '#475569', 'hn_b'));
        els.push(px(25, 44, 14, 4, '#334155', 'hn_col'));
        els.push(px(30, 47, 4, 9, '#64748b', 'hn_pl'));
        els.push(px(31, 49, 2, 1, '#f8fafc', 'hn_b1'));
        els.push(px(31, 53, 2, 1, '#f8fafc', 'hn_b2'));
        break;
      }
      case 11: {
        // Track Zip Cardigan
        els.push(px(10, 46, 44, 18, '#7c2d12', 'zc_b'));
        els.push(px(26, 45, 12, 19, '#fef3c7', 'zc_in'));
        els.push(px(31, 46, 2, 18, '#ea580c', 'zc_zip'));
        break;
      }
      case 12: {
        // Leather Moto Jacket
        els.push(px(10, 46, 44, 18, '#111827', 'lm_b'));
        els.push(px(25, 45, 14, 19, '#e2e8f0', 'lm_tee'));
        els.push(px(21, 45, 5, 10, '#374151', 'lm_lp1'));
        els.push(px(38, 45, 5, 10, '#374151', 'lm_lp2'));
        els.push(px(39, 53, 2, 6, '#94a3b8', 'lm_zip'));
        break;
      }
      case 13: {
        // Coastal Linen Shirt
        els.push(px(10, 46, 44, 18, '#38bdf8', 'cl_b'));
        els.push(px(24, 43, 16, 6, '#e0f2fe', 'cl_col'));
        els.push(px(26, 44, 12, 5, skin.base, 'cl_v'));
        break;
      }
      case 14: {
        // Academy Rain Anorak
        els.push(px(10, 46, 44, 18, '#065f46', 'ra_b'));
        els.push(px(22, 43, 20, 6, '#047857', 'ra_hood'));
        els.push(px(20, 54, 24, 8, '#10b981', 'ra_pkt'));
        break;
      }
      case 15: {
        // Press Conference Blazer
        els.push(px(10, 46, 44, 18, '#1e3a8a', 'pb_b'));
        els.push(px(25, 45, 14, 19, '#f8fafc', 'pb_sh'));
        els.push(px(22, 46, 4, 12, '#172554', 'pb_ll'));
        els.push(px(38, 46, 4, 12, '#172554', 'pb_lr'));
        els.push(px(39, 53, 5, 2, '#fde047', 'pb_pin'));
        break;
      }
      case 16: {
        // Champion Gold Tracksuit
        els.push(px(10, 46, 44, 18, '#0f172a', 'cg_b'));
        els.push(px(13, 46, 3, 18, '#facc15', 'cg_sl'));
        els.push(px(48, 46, 3, 18, '#facc15', 'cg_sr'));
        els.push(px(24, 44, 16, 4, '#facc15', 'cg_col'));
        els.push(px(38, 51, 6, 6, '#fde047', 'cg_cr'));
        break;
      }
      case 17:
      default: {
        // Vintage Polo Knit
        els.push(px(10, 46, 44, 18, '#9f1239', 'vp_b'));
        els.push(px(23, 43, 18, 6, '#fef3c7', 'vp_col'));
        els.push(px(26, 44, 12, 3, skin.deep, 'vp_n'));
        els.push(px(10, 53, 44, 2, '#fbbf24', 'vp_st'));
        break;
      }
    }

    if (accessory === 12) {
      // Thermal Neck Snood
      els.push(px(21, 41, 22, 8, OUTLINE, 'sn_o'));
      els.push(px(22, 42, 20, 6, '#0f172a', 'sn_b'));
      els.push(px(23, 44, 18, 1, kitAccent, 'sn_t'));
    }

    return els;
  };

  const renderKit = (): ReactNode[] => {
    if (previewOutfitMode === 'off_pitch' && offPitchOutfit > 0) {
      return renderOffPitchOutfit();
    }

    const els: ReactNode[] = [];
    // Shoulders & torso outline
    els.push(px(9, 45, 46, 19, OUTLINE, 'kit_o1'));
    els.push(px(12, 42, 40, 5, OUTLINE, 'kit_o2'));

    if (kitStyle === 5) {
      // Off-pitch Tailored Manager Blazer + Tie
      els.push(px(10, 46, 44, 18, '#1e293b', 'suit_b'));
      els.push(px(13, 43, 38, 4, '#334155', 'suit_sh'));
      els.push(px(25, 45, 14, 19, '#f8fafc', 'shirt'));
      els.push(px(30, 47, 4, 17, kitPrimary, 'tie'));
      els.push(px(23, 46, 3, 12, '#0f172a', 'lapel_l'));
      els.push(px(38, 46, 3, 12, '#0f172a', 'lapel_r'));
      els.push(px(39, 53, 6, 2, kitAccent, 'pocket_sq'));
    } else {
      // Vibrant Jersey with fabric highlight & side shadows
      els.push(px(10, 46, 44, 18, kitPrimary, 'kit_base'));
      els.push(px(13, 43, 38, 4, kitPrimary, 'kit_top'));
      els.push(px(16, 44, 32, 2, 'rgba(255,255,255,0.16)', 'kit_spec'));
      els.push(px(10, 52, 4, 12, 'rgba(0,0,0,0.24)', 'kit_sh_l'));
      els.push(px(50, 52, 4, 12, 'rgba(0,0,0,0.24)', 'kit_sh_r'));

      if (kitStyle === 1) {
        els.push(px(16, 45, 5, 19, kitSecondary, 'ks_v1'));
        els.push(px(27, 45, 10, 19, kitSecondary, 'ks_v'));
        els.push(px(43, 45, 5, 19, kitSecondary, 'ks_v2'));
      } else if (kitStyle === 2) {
        els.push(px(32, 45, 22, 19, kitSecondary, 'ks_half'));
      } else if (kitStyle === 3) {
        els.push(px(10, 50, 44, 4, kitSecondary, 'ks_h1'));
        els.push(px(10, 58, 44, 4, kitSecondary, 'ks_h2'));
      } else if (kitStyle === 4) {
        for (let i = 0; i < 16; i++) {
          els.push(px(16 + i * 2, 45 + i, 7, 2, kitSecondary, `ks_sash_${i}`));
        }
      } else if (kitStyle === 6) {
        els.push(px(10, 52, 44, 6, kitSecondary, 'ks_band'));
        els.push(px(10, 51, 44, 1, kitAccent, 'ks_band_t'));
        els.push(px(10, 58, 44, 1, kitAccent, 'ks_band_b'));
      } else if (kitStyle === 7) {
        els.push(px(10, 46, 9, 18, kitSecondary, 'ks_slv_l'));
        els.push(px(45, 46, 9, 18, kitSecondary, 'ks_slv_r'));
      }

      // Stitched V-collar & neckline
      els.push(px(23, 43, 18, 6, OUTLINE, 'col_o'));
      els.push(px(24, 44, 16, 4, kitAccent, 'col_a'));
      els.push(px(26, 44, 12, 3, skin.deep, 'col_in'));

      // Club Crest Badge
      els.push(px(39, 50, 8, 9, OUTLINE, 'cr_o'));
      els.push(px(40, 51, 6, 7, kitAccent, 'cr_f'));
      els.push(px(41, 52, 4, 5, kitSecondary, 'cr_i'));
      els.push(px(42, 53, 2, 2, kitPrimary, 'cr_c'));
    }

    if (accessory === 12) {
      els.push(px(21, 41, 22, 8, OUTLINE, 'sn_o'));
      els.push(px(22, 42, 20, 6, '#0f172a', 'sn_b'));
      els.push(px(23, 44, 18, 1, kitAccent, 'sn_t'));
    }

    // Captain Armband
    if (captain || accessory === 2) {
      els.push(px(9, 54, 6, 5, OUTLINE, 'cap_o'));
      els.push(px(10, 55, 4, 3, '#facc15', 'cap_g'));
      els.push(px(11, 56, 2, 1, '#fef9c3', 'cap_c'));
    }

    return els;
  };

  const renderEyesAndBrows = (): ReactNode[] => {
    const els: ReactNode[] = [];
    const lx = 23;
    const rx = 36;
    const ey = 28;
    const browColor = hair.shadow;

    // 8 distinct Eyebrow Styles
    if (browStyle === 0) {
      els.push(px(lx - 1, ey - 4, 6, 2, browColor, 'br_l1'));
      els.push(px(lx + 3, ey - 3, 2, 1, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r1'));
      els.push(px(rx, ey - 3, 2, 1, browColor, 'br_r2'));
    } else if (browStyle === 1) {
      els.push(px(lx - 1, ey - 4, 6, 2, browColor, 'br_l'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r'));
    } else if (browStyle === 2 || browStyle === 6) {
      els.push(px(lx - 1, ey - 5, 3, 1, browColor, 'br_l1'));
      els.push(px(lx + 1, ey - 4, 4, 2, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 4, 2, browColor, 'br_r1'));
      els.push(px(rx + 3, ey - 5, 3, 1, browColor, 'br_r2'));
    } else if (browStyle === 3) {
      els.push(px(lx - 1, ey - 4, 2, 2, browColor, 'br_l1'));
      els.push(px(lx + 3, ey - 4, 2, 2, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r'));
    } else if (browStyle === 4) {
      els.push(px(lx - 1, ey - 4, 6, 1, browColor, 'br_l'));
      els.push(px(rx, ey - 4, 6, 1, browColor, 'br_r'));
    } else if (browStyle === 5) {
      els.push(px(lx - 1, ey - 4, 2, 2, browColor, 'br_l1'));
      els.push(px(lx + 3, ey - 4, 2, 2, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 2, 2, browColor, 'br_r1'));
      els.push(px(rx + 4, ey - 4, 2, 2, browColor, 'br_r2'));
    } else {
      // Bold Expressive Wing (7)
      els.push(px(lx - 2, ey - 5, 3, 2, browColor, 'br_l1'));
      els.push(px(lx + 1, ey - 4, 4, 2, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 4, 2, browColor, 'br_r1'));
      els.push(px(rx + 4, ey - 5, 3, 2, browColor, 'br_r2'));
    }

    if (effectiveMood === 'exhausted') {
      els.push(px(lx, ey, 5, 1, OUTLINE, 'el_lash'));
      els.push(px(rx, ey, 5, 1, OUTLINE, 'er_lash'));
      els.push(px(lx, ey + 1, 5, 2, '#f8fafc', 'el_sc'));
      els.push(px(rx, ey + 1, 5, 2, '#f8fafc', 'er_sc'));
      els.push(px(lx + 1, ey + 1, 3, 2, eyeColor, 'el_ir'));
      els.push(px(rx + 1, ey + 1, 3, 2, eyeColor, 'er_ir'));
      els.push(px(lx, ey + 4, 5, 1, skin.deep, 'el_bag'));
      els.push(px(rx, ey + 4, 5, 1, skin.deep, 'er_bag'));
    } else {
      const eyeH = eyeShape === 2 || eyeShape === 4 || eyeShape === 7 ? 3 : eyeShape === 3 ? 5 : 4;
      els.push(px(lx - 1, ey - 1, 7, 1, OUTLINE, 'el_top'));
      els.push(px(rx - 1, ey - 1, 7, 1, OUTLINE, 'er_top'));
      if (eyeShape === 1 || eyeShape === 5) {
        els.push(px(lx - 2, ey, 1, 1, OUTLINE, 'el_wing'));
        els.push(px(rx + 6, ey, 1, 1, OUTLINE, 'er_wing'));
      }
      // Left eye
      els.push(px(lx, ey, 5, eyeH, '#f8fafc', 'el_sc'));
      els.push(px(lx + 1, ey, 3, eyeH, eyeColor, 'el_ir'));
      els.push(px(lx + 2, ey + 1, 1, Math.max(1, eyeH - 2), OUTLINE, 'el_pu'));
      els.push(px(lx + 3, ey, 1, 1, '#ffffff', 'el_sp1'));
      els.push(px(lx + 1, ey + eyeH - 1, 1, 1, 'rgba(255,255,255,0.6)', 'el_sp2'));
      els.push(px(lx, ey + eyeH, 5, 1, skin.mid, 'el_low'));

      // Right eye (wink if effectiveMood === 'wink')
      if (effectiveMood === 'wink') {
        els.push(px(rx, ey + 1, 5, 1, OUTLINE, 'er_wink1'));
        els.push(px(rx + 1, ey, 3, 1, OUTLINE, 'er_wink2'));
      } else {
        els.push(px(rx, ey, 5, eyeH, '#f8fafc', 'er_sc'));
        els.push(px(rx + 1, ey, 3, eyeH, eyeColor, 'er_ir'));
        els.push(px(rx + 2, ey + 1, 1, Math.max(1, eyeH - 2), OUTLINE, 'er_pu'));
        els.push(px(rx + 3, ey, 1, 1, '#ffffff', 'er_sp1'));
        els.push(px(rx + 1, ey + eyeH - 1, 1, 1, 'rgba(255,255,255,0.6)', 'er_sp2'));
        els.push(px(rx, ey + eyeH, 5, 1, skin.mid, 'er_low'));
      }

      if (eyeShape === 4 || eyeShape === 7) {
        // Half-lid / deep-set shadow line
        els.push(px(lx, ey, 5, 1, skin.mid, 'el_lid'));
        if (effectiveMood !== 'wink') els.push(px(rx, ey, 5, 1, skin.mid, 'er_lid'));
      }
    }

    return els;
  };

  const renderMouth = (): ReactNode[] => {
    const els: ReactNode[] = [];
    if (effectiveMood === 'happy' || effectiveMood === 'cheerful') {
      els.push(px(28, 38, 8, 1, '#7f1d1d', 'm_c1'));
      els.push(px(29, 39, 6, 2, '#f8fafc', 'm_c2'));
      els.push(px(27, 37, 1, 1, skin.mid, 'm_d1'));
      els.push(px(36, 37, 1, 1, skin.mid, 'm_d2'));
    } else if (effectiveMood === 'confident' || effectiveMood === 'wink') {
      els.push(px(28, 38, 6, 1, '#7c2d12', 'm_sm1'));
      els.push(px(34, 37, 2, 1, '#7c2d12', 'm_sm2'));
      els.push(px(30, 40, 4, 1, skin.mid, 'm_sm3'));
    } else if (effectiveMood === 'fierce') {
      els.push(px(28, 38, 8, 3, '#7f1d1d', 'm_f1'));
      els.push(px(29, 39, 6, 1, '#f8fafc', 'm_f2'));
    } else if (effectiveMood === 'tense' || effectiveMood === 'injured' || effectiveMood === 'exhausted') {
      els.push(px(28, 39, 8, 1, '#7c2d12', 'm_t1'));
      els.push(px(27, 40, 1, 1, '#7c2d12', 'm_t2'));
      els.push(px(36, 40, 1, 1, '#7c2d12', 'm_t3'));
    } else if (effectiveMood === 'stoic' || effectiveMood === 'neutral') {
      els.push(px(29, 39, 6, 1, '#7c2d12', 'm_st1'));
    } else {
      els.push(px(28, 38, 8, 1, '#7c2d12', 'm_n1'));
      els.push(px(30, 40, 4, 1, skin.mid, 'm_n2'));
    }
    return els;
  };

  const renderHairHighlightAccents = (): ReactNode[] => {
    if (hairHighlight === 0 || hairStyle === 17) return [];
    const els: ReactNode[] = [];
    if (hairHighlight === 1) {
      // Frosted Tips
      els.push(px(21, 12, 5, 2, hiColor.base, 'hh_ft1'));
      els.push(px(35, 12, 6, 2, hiColor.base, 'hh_ft2'));
      els.push(px(27, 11, 5, 2, hiColor.high, 'hh_ft3'));
    } else if (hairHighlight === 2) {
      // Twin Side Streaks
      els.push(px(18, 14, 3, 9, hiColor.base, 'hh_ts1'));
      els.push(px(43, 14, 3, 9, hiColor.base, 'hh_ts2'));
      els.push(px(19, 15, 1, 5, hiColor.high, 'hh_ts1h'));
      els.push(px(44, 15, 1, 5, hiColor.high, 'hh_ts2h'));
    } else if (hairHighlight === 3) {
      // Under-Dip Ombre front tips
      els.push(px(18, 18, 5, 4, hiColor.base, 'hh_om1'));
      els.push(px(41, 18, 5, 4, hiColor.base, 'hh_om2'));
    } else if (hairHighlight === 4) {
      // Lightning Temple Stripe
      els.push(px(38, 12, 4, 2, hiColor.high, 'hh_lt1'));
      els.push(px(36, 14, 4, 2, hiColor.base, 'hh_lt2'));
      els.push(px(39, 16, 4, 2, hiColor.high, 'hh_lt3'));
    } else if (hairHighlight === 5) {
      // Crown Split Duo-Tone (Right Half)
      els.push(px(32, 12, 14, 8, hiColor.base, 'hh_sp1'));
      els.push(px(34, 13, 8, 3, hiColor.high, 'hh_sp2'));
    }
    return els;
  };

  const renderFrontHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    if (hairStyle === 17) {
      els.push(px(26, 16, 6, 2, skin.high, 'bald_h1'));
      els.push(px(27, 18, 3, 1, skin.high, 'bald_h2'));
      return els;
    }

    if (hairStyle === 5 || hairStyle === 33) {
      els.push(px(18, 13, 28, 6, OUTLINE, 'bz_o'));
      els.push(px(19, 14, 26, 5, hair.base, 'bz_b'));
      els.push(px(22, 15, 14, 2, hair.high, 'bz_h'));
      if (hairStyle === 33) {
        // Lightning taper shaved groove on right temple
        els.push(px(41, 15, 3, 1, skin.base, 'lt_sh1'));
        els.push(px(40, 16, 2, 1, skin.base, 'lt_sh2'));
        els.push(px(41, 17, 3, 1, skin.base, 'lt_sh3'));
      }
      els.push(...renderHairHighlightAccents());
      return els;
    }

    // Standard upper scalp cap
    els.push(px(17, 11, 30, 9, OUTLINE, 'hc_o'));
    els.push(px(18, 12, 28, 8, hair.base, 'hc_b'));
    els.push(px(21, 13, 18, 3, hair.high, 'hc_h'));
    els.push(px(18, 18, 28, 2, hair.shadow, 'hc_s'));

    if (hairStyle === 0 || hairStyle === 1 || hairStyle === 23) {
      els.push(px(17, 17, 4, 9, hair.base, 'hs1_l'));
      els.push(px(43, 17, 4, 9, hair.base, 'hs1_r'));
      els.push(px(21, 17, 14, 4, hair.base, 'hs1_b1'));
      els.push(px(24, 19, 8, 2, hair.high, 'hs1_b2'));
      if (hairStyle === 1 || hairStyle === 23) {
        els.push(px(29, 9, 12, 4, hair.base, 'hs1_sw'));
        els.push(px(32, 10, 7, 2, hair.high, 'hs1_swh'));
      }
    } else if (hairStyle === 2 || hairStyle === 15 || hairStyle === 22 || hairStyle === 28) {
      els.push(px(16, 9, 6, 5, OUTLINE, 'sp_o1'));
      els.push(px(25, 7, 7, 5, OUTLINE, 'sp_o2'));
      els.push(px(36, 8, 8, 5, OUTLINE, 'sp_o3'));
      els.push(px(17, 10, 5, 5, hair.base, 'sp_1'));
      els.push(px(26, 8, 6, 5, hair.base, 'sp_2'));
      els.push(px(36, 9, 7, 5, hair.base, 'sp_3'));
      els.push(px(28, 9, 3, 2, hair.high, 'sp_h'));
      if (hairStyle === 22 || hairStyle === 28) {
        // Shaved fade temples for Mohawk/Faux Hawk
        els.push(px(17, 16, 4, 4, skin.mid, 'mh_tl'));
        els.push(px(43, 16, 4, 4, skin.mid, 'mh_tr'));
      } else {
        els.push(px(17, 18, 4, 12, hair.shadow, 'sp_sl'));
        els.push(px(43, 18, 4, 12, hair.shadow, 'sp_sr'));
      }
      els.push(px(21, 18, 4, 6, hair.base, 'sp_f1'));
      els.push(px(29, 18, 4, 6, hair.base, 'sp_f2'));
      els.push(px(37, 18, 4, 6, hair.base, 'sp_f3'));
    } else if (hairStyle === 4 || hairStyle === 13) {
      els.push(px(20, 7, 24, 7, OUTLINE, 'pm_o'));
      els.push(px(21, 8, 22, 6, hair.base, 'pm_b'));
      els.push(px(24, 9, 15, 3, hair.high, 'pm_h'));
      els.push(px(17, 17, 3, 8, hair.shadow, 'pm_sl'));
      els.push(px(44, 17, 3, 8, hair.shadow, 'pm_sr'));
    } else if (hairStyle === 6 || hairStyle === 16 || hairStyle === 25) {
      els.push(px(17, 16, 12, 8, hair.base, 'cm_l'));
      els.push(px(35, 16, 12, 8, hair.base, 'cm_r'));
      els.push(px(20, 18, 5, 2, hair.high, 'cm_hl'));
      els.push(px(39, 18, 5, 2, hair.high, 'cm_hr'));
      if (hairStyle === 25) {
        els.push(px(25, 16, 14, 5, hair.base, 'tb_bang'));
      }
    } else if (hairStyle === 14 || hairStyle === 26) {
      els.push(px(27, 4, 10, 8, OUTLINE, 'tk_o'));
      els.push(px(28, 5, 8, 6, hair.base, 'tk_b'));
      els.push(px(30, 6, 4, 2, hair.high, 'tk_h'));
    } else if (hairStyle === 11) {
      els.push(px(17, 17, 4, 9, hair.base, 'hb_l'));
      els.push(px(43, 17, 4, 9, hair.base, 'hb_r'));
      els.push(px(18, 17, 28, 3, kitAccent, 'hb_band'));
    } else if (hairStyle === 18) {
      // High-Top Box Fade
      els.push(px(18, 3, 28, 11, OUTLINE, 'ht_o'));
      els.push(px(19, 4, 26, 10, hair.base, 'ht_b'));
      els.push(px(21, 5, 22, 3, hair.high, 'ht_h'));
      els.push(px(17, 15, 2, 5, hair.shadow, 'ht_fl'));
      els.push(px(45, 15, 2, 5, hair.shadow, 'ht_fr'));
    } else if (hairStyle === 19 || hairStyle === 31) {
      // Tight Cornrows / Crown Halo Braid
      for (let cx = 20; cx <= 40; cx += 5) {
        els.push(px(cx, 12, 3, 8, hair.shadow, `cr_${cx}`));
        els.push(px(cx + 1, 13, 1, 6, hair.high, `crh_${cx}`));
      }
      if (hairStyle === 31) {
        els.push(px(17, 15, 30, 3, hair.high, 'halo_rim'));
      }
    } else if (hairStyle === 21 || hairStyle === 24) {
      // Edgar Fringe / French Crop
      els.push(px(18, 16, 28, 6, hair.base, 'ed_fr'));
      els.push(px(19, 21, 26, 1, hair.shadow, 'ed_ln'));
      if (hairStyle === 24) {
        els.push(px(24, 20, 3, 2, skin.base, 'fc_n1'));
        els.push(px(35, 20, 3, 2, skin.base, 'fc_n2'));
      }
    } else {
      els.push(px(20, 16, 24, 5, hair.base, 'uc_f'));
      els.push(px(23, 17, 16, 2, hair.high, 'uc_h'));
    }

    els.push(...renderHairHighlightAccents());
    return els;
  };

  const renderFacialHairAndMarkings = (): ReactNode[] => {
    const els: ReactNode[] = [];
    // 14 Facial Hair Styles
    if (facialHair === 1) {
      els.push(px(24, 39, 16, 4, 'rgba(15,23,42,0.22)', 'fh_st'));
    } else if (facialHair === 2) {
      els.push(px(27, 36, 10, 2, hair.shadow, 'fh_ms'));
    } else if (facialHair === 3) {
      els.push(px(27, 36, 10, 2, hair.shadow, 'fh_gt1'));
      els.push(px(28, 41, 8, 4, hair.shadow, 'fh_gt2'));
    } else if (facialHair === 4) {
      els.push(px(20, 35, 3, 8, hair.shadow, 'fh_cs1'));
      els.push(px(41, 35, 3, 8, hair.shadow, 'fh_cs2'));
      els.push(px(23, 41, 18, 3, hair.shadow, 'fh_cs3'));
    } else if (facialHair === 5) {
      els.push(px(20, 33, 4, 10, hair.shadow, 'fh_fb1'));
      els.push(px(40, 33, 4, 10, hair.shadow, 'fh_fb2'));
      els.push(px(23, 40, 18, 5, hair.base, 'fh_fb3'));
      els.push(px(27, 36, 10, 2, hair.shadow, 'fh_fb4'));
    } else if (facialHair === 6) {
      // Sharp Van Dyke
      els.push(px(26, 36, 12, 2, hair.shadow, 'fh_vd1'));
      els.push(px(30, 41, 4, 6, hair.base, 'fh_vd2'));
    } else if (facialHair === 7) {
      // Boxed Pro Beard
      els.push(px(21, 35, 3, 8, hair.base, 'fh_bx1'));
      els.push(px(40, 35, 3, 8, hair.base, 'fh_bx2'));
      els.push(px(24, 41, 16, 3, hair.shadow, 'fh_bx3'));
    } else if (facialHair === 8) {
      // Heavy Designer Stubble
      els.push(px(22, 36, 20, 6, 'rgba(15,23,42,0.34)', 'fh_ds'));
    } else if (facialHair === 9) {
      // Handlebar Mustache
      els.push(px(25, 36, 14, 2, hair.shadow, 'fh_hb1'));
      els.push(px(24, 37, 2, 3, hair.shadow, 'fh_hb2'));
      els.push(px(38, 37, 2, 3, hair.shadow, 'fh_hb3'));
    } else if (facialHair === 10) {
      // Anchor Chin Beard
      els.push(px(26, 42, 12, 2, hair.shadow, 'fh_an1'));
      els.push(px(31, 40, 2, 4, hair.shadow, 'fh_an2'));
    } else if (facialHair === 11) {
      // Wide Sideburns
      els.push(px(19, 27, 3, 11, hair.base, 'fh_sb1'));
      els.push(px(42, 27, 3, 11, hair.base, 'fh_sb2'));
    } else if (facialHair === 12) {
      // Soul Patch
      els.push(px(31, 41, 2, 3, hair.shadow, 'fh_sp'));
    } else if (facialHair === 13) {
      // Braided Viking Beard
      els.push(px(20, 34, 4, 10, hair.shadow, 'fh_vk1'));
      els.push(px(40, 34, 4, 10, hair.shadow, 'fh_vk2'));
      els.push(px(24, 40, 16, 5, hair.base, 'fh_vk3'));
      els.push(px(29, 45, 6, 6, hair.shadow, 'fh_vk4'));
      els.push(px(30, 48, 4, 1, '#facc15', 'fh_vk5'));
    }

    // 10 Markings
    if (marking === 1) {
      els.push(px(24, 21, 1, 7, '#c27a68', 'mk_sc1'));
    } else if (marking === 2) {
      els.push(px(39, 33, 4, 1, '#c27a68', 'mk_sc2'));
      els.push(px(40, 34, 3, 1, '#a35645', 'mk_sc3'));
    } else if (marking === 3 || effectiveMood === 'injured') {
      els.push(px(37, 32, 7, 4, OUTLINE, 'mk_bd_o'));
      els.push(px(38, 33, 5, 2, '#fef3c7', 'mk_bd_i'));
    } else if (marking === 4) {
      els.push(px(22, 33, 6, 1, '#1e293b', 'mk_eb1'));
      els.push(px(36, 33, 6, 1, '#1e293b', 'mk_eb2'));
    } else if (marking === 5) {
      els.push(px(22, 33, 1, 1, skin.deep, 'mk_fr1'));
      els.push(px(25, 35, 1, 1, skin.deep, 'mk_fr2'));
      els.push(px(39, 33, 1, 1, skin.deep, 'mk_fr3'));
      els.push(px(42, 35, 1, 1, skin.deep, 'mk_fr4'));
    } else if (marking === 6) {
      // Nasal Breath Strip
      els.push(px(29, 32, 6, 2, '#f8fafc', 'mk_ns'));
    } else if (marking === 7) {
      // War-Paint Double Stripes
      els.push(px(21, 33, 5, 1, kitPrimary, 'mk_wp1'));
      els.push(px(21, 35, 5, 1, kitAccent, 'mk_wp2'));
      els.push(px(38, 33, 5, 1, kitPrimary, 'mk_wp3'));
      els.push(px(38, 35, 5, 1, kitAccent, 'mk_wp4'));
    } else if (marking === 8) {
      // Chin Stitches
      els.push(px(30, 42, 4, 1, '#7f1d1d', 'mk_cs0'));
      els.push(px(31, 41, 1, 3, '#1e293b', 'mk_cs1'));
      els.push(px(33, 41, 1, 3, '#1e293b', 'mk_cs2'));
    } else if (marking === 9) {
      // Golden Star Sticker
      els.push(px(40, 33, 2, 2, '#fde047', 'mk_st'));
    }

    // 14 Accessories
    if (accessory === 1 || accessory === 8) {
      const hCol = accessory === 8 ? '#f8fafc' : kitPrimary;
      const hTrim = accessory === 8 ? '#ef4444' : kitAccent;
      els.push(px(18, 17, 28, accessory === 8 ? 2 : 3, hCol, 'acc_hb1'));
      els.push(px(29, 17, 6, accessory === 8 ? 2 : 3, hTrim, 'acc_hb2'));
    } else if (accessory === 3 || accessory === 4 || accessory === 6 || accessory === 10 || accessory === 13) {
      const frameCol = accessory === 10 ? '#eab308' : accessory === 13 ? '#0f172a' : OUTLINE;
      const lensCol =
        accessory === 4
          ? 'rgba(15,23,42,0.86)'
          : accessory === 6
            ? 'rgba(250,204,21,0.45)'
            : accessory === 10
              ? 'rgba(180,83,9,0.72)'
              : accessory === 13
                ? '#22d3ee'
                : 'rgba(56,189,248,0.34)';
      if (accessory === 13) {
        // Cyber Neon Visor unified bar
        els.push(px(20, 26, 24, 5, frameCol, 'acc_vis_o'));
        els.push(px(21, 27, 22, 3, lensCol, 'acc_vis_l'));
        els.push(px(23, 28, 7, 1, '#e0f2fe', 'acc_vis_s'));
      } else {
        els.push(px(20, 26, 8, 5, frameCol, 'acc_gl1'));
        els.push(px(36, 26, 8, 5, frameCol, 'acc_gl2'));
        els.push(px(28, 27, 8, 1, frameCol, 'acc_glb'));
        els.push(px(21, 27, 6, 3, lensCol, 'acc_gll'));
        els.push(px(37, 27, 6, 3, lensCol, 'acc_glr'));
      }
    } else if (accessory === 5 || accessory === 9 || accessory === 11) {
      const studCol = accessory === 11 ? '#e0f2fe' : '#fde047';
      els.push(px(17, 33, 2, accessory === 9 ? 3 : 2, studCol, 'acc_ear_l'));
      if (accessory === 9 || accessory === 11) {
        els.push(px(45, 33, 2, accessory === 9 ? 3 : 2, studCol, 'acc_ear_r'));
      }
    } else if (accessory === 7) {
      // Studio Neck Headphones
      els.push(px(17, 40, 5, 7, OUTLINE, 'hp_lo'));
      els.push(px(18, 41, 3, 5, '#38bdf8', 'hp_li'));
      els.push(px(42, 40, 5, 7, OUTLINE, 'hp_ro'));
      els.push(px(43, 41, 3, 5, '#38bdf8', 'hp_ri'));
      els.push(px(22, 45, 20, 2, '#1e293b', 'hp_bar'));
    }

    return els;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      shapeRendering="crispEdges"
      className={`pixelated shrink-0 bg-slate-950 ${
        goldFrame
          ? 'border-2 border-amber-400 shadow-[0_0_0_2px_#78350f,0_0_12px_rgba(251,191,36,0.28)]'
          : 'border-2 border-sky-400/50 shadow-[0_0_0_2px_#0b152c]'
      } ${className}`}
      aria-hidden="true"
    >
      {/* Vibrant Stadium-Night Twilight Backdrop + Floodlight Cyan/Gold Cones */}
      <rect x={0} y={0} width={64} height={64} fill="#0c1936" />
      <rect x={2} y={2} width={60} height={60} fill="#12244c" />
      <rect x={6} y={6} width={52} height={44} fill="#183163" />
      <rect x={4} y={4} width={12} height={8} fill="#38bdf8" opacity={0.14} />
      <rect x={48} y={4} width={12} height={8} fill="#fbbf24" opacity={0.14} />
      <rect x={8} y={8} width={3} height={3} fill="#38bdf8" opacity={0.6} />
      <rect x={53} y={9} width={3} height={3} fill="#fde047" opacity={0.6} />
      <rect x={13} y={19} width={1} height={1} fill="#e0f2fe" opacity={0.85} />
      <rect x={49} y={21} width={1} height={1} fill="#fef08a" opacity={0.85} />
      <rect x={9} y={32} width={2} height={2} fill="#60a5fa" opacity={0.45} />
      <rect x={53} y={34} width={2} height={2} fill="#fbbf24" opacity={0.45} />

      {renderBackHair()}
      {renderKit()}

      {/* Neck + Hue-Shifted Collarbone Shading */}
      <rect x={25} y={39} width={14} height={9} fill={OUTLINE} />
      <rect x={26} y={40} width={12} height={8} fill={skin.base} />
      <rect x={26} y={40} width={12} height={4} fill={skin.deep} />
      <rect x={28} y={45} width={3} height={1} fill={skin.mid} />
      <rect x={33} y={45} width={3} height={1} fill={skin.mid} />

      {/* Ears */}
      <rect x={17 - (faceShape === 3 ? 1 : 0)} y={27} width={4} height={8} fill={OUTLINE} />
      <rect x={18 - (faceShape === 3 ? 1 : 0)} y={28} width={3} height={6} fill={skin.mid} />
      <rect x={43 + (faceShape === 3 ? 1 : 0)} y={27} width={4} height={8} fill={OUTLINE} />
      <rect x={43 + (faceShape === 3 ? 1 : 0)} y={28} width={3} height={6} fill={skin.mid} />

      {/* Face & Jaw Outline */}
      <rect x={cheekX - 1} y={16} width={cheekWidth + 2} height={21} fill={OUTLINE} />
      <rect x={cheekX + jawInset} y={36} width={cheekWidth - jawInset * 2} height={6} fill={OUTLINE} />
      <rect x={24} y={41} width={16} height={4} fill={OUTLINE} />

      {/* Base Skin Tone */}
      <rect x={cheekX} y={17} width={cheekWidth} height={20} fill={skin.base} />
      <rect x={cheekX + 1 + jawInset} y={36} width={cheekWidth - 2 - jawInset * 2} height={5} fill={skin.base} />
      <rect x={25} y={40} width={14} height={4} fill={skin.base} />

      {/* Hue-Shifted Mid & Deep Cel-Shading */}
      <rect x={cheekX} y={17} width={3} height={18} fill={skin.mid} />
      <rect x={cheekX + cheekWidth - 3} y={17} width={3} height={18} fill={skin.mid} />
      <rect x={25} y={41} width={14} height={2} fill={skin.mid} />
      <rect x={27} y={42} width={10} height={2} fill={skin.deep} />

      {/* Warm Cheekbone & Nose Highlights */}
      <rect x={22} y={32} width={4} height={2} fill={skin.high} />
      <rect x={38} y={32} width={4} height={2} fill={skin.high} />
      <rect x={31} y={29} width={2} height={6} fill={skin.high} />
      <rect x={31} y={35} width={2} height={1} fill={skin.mid} />

      {renderEyesAndBrows()}
      {renderMouth()}
      {renderFacialHairAndMarkings()}
      {renderFrontHair()}
      {renderWristGear()}

      {tired && (
        <>
          <rect x={45} y={21} width={3} height={4} fill="#38bdf8" />
          <rect x={45} y={21} width={1} height={2} fill="#e0f2fe" />
        </>
      )}

      {injured && (
        <>
          <rect x={21} y={19} width={8} height={4} fill={OUTLINE} />
          <rect x={22} y={20} width={6} height={2} fill="#f8fafc" />
        </>
      )}
    </svg>
  );
}

export function PixelNationCrest({ nation, size = 22 }: { nation: Nation; size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 18 13"
      shapeRendering="crispEdges"
      className="inline-block shrink-0 border border-amber-300/60 shadow-[0_0_0_1px_#090e1c] pixelated"
      aria-hidden="true"
    >
      <rect x={0} y={0} width={18} height={13} fill={nation.primaryColor} />
      <rect x={0} y={4} width={18} height={5} fill={nation.secondaryColor} />
      <rect x={6} y={4} width={6} height={5} fill={nation.accentColor} />
      <rect x={1} y={1} width={16} height={1} fill="#ffffff" opacity={0.22} />
    </svg>
  );
}

export function resolveClubCrest(
  club: Pick<Club, 'id' | 'shortCode' | 'crest' | 'kitPattern'> & { name?: string; tier?: number },
): ClubCrestConfig {
  return resolveHeraldicCrest(club);
}

export function PixelClubCrest({
  club,
  size = 24,
  className = '',
}: {
  club: Pick<Club, 'id' | 'shortCode' | 'primaryColor' | 'secondaryColor' | 'accentColor' | 'crest' | 'kitPattern'> & {
    name?: string;
    tier?: number;
  };
  size?: number;
  className?: string;
}) {
  return <ClubCrestRenderer club={club} size={size} className={className} />;
}
