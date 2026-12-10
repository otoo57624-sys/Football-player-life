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

  // Sculpted 64x64 Etheria Face Proportions across 8 distinct jaw/cheek silhouettes
  const jawInset =
    faceShape === 1 || faceShape === 5
      ? 1
      : faceShape === 4 || faceShape === 2
        ? 3
        : faceShape === 7
          ? 2
          : 2;
  const cheekWidth =
    faceShape === 3
      ? 26
      : faceShape === 4 || faceShape === 7
        ? 22
        : faceShape === 6
          ? 25
          : 24;
  const cheekX = Math.floor((64 - cheekWidth) / 2);
  const chinWidth =
    faceShape === 1
      ? 16
      : faceShape === 4
        ? 10
        : faceShape === 2 || faceShape === 7
          ? 12
          : 14;
  const chinX = Math.floor((64 - chinWidth) / 2);

  const hasLongBackHair =
    hairStyle === 3 ||
    hairStyle === 10 ||
    hairStyle === 15 ||
    hairStyle === 16 ||
    hairStyle === 26 ||
    hairStyle === 27 ||
    hairStyle === 32;

  const renderBackdrop = (): ReactNode[] => {
    const els: ReactNode[] = [];
    // Layered twilight stadium sky + dither horizon
    els.push(px(0, 0, 64, 64, '#081126', 'bg_0'));
    els.push(px(0, 8, 64, 56, '#0d1b3a', 'bg_1'));
    els.push(px(0, 20, 64, 44, '#122650', 'bg_2'));
    els.push(px(0, 34, 64, 30, '#183369', 'bg_3'));

    // Pixel dither transition bands
    for (let dx = 0; dx < 64; dx += 2) {
      els.push(px(dx, 19, 1, 1, '#122650', `bg_d1_${dx}`));
      els.push(px(dx + 1, 33, 1, 1, '#183369', `bg_d2_${dx}`));
    }

    // Distant stadium roof tiers & floodlight pylons
    els.push(px(0, 44, 64, 4, '#0c1833', 'st_tier1'));
    els.push(px(0, 48, 64, 16, '#091228', 'st_tier2'));
    els.push(px(2, 46, 60, 1, '#1e3a6e', 'st_rail'));

    // Left Cyan Floodlight Tower & Stepped Beam
    els.push(px(3, 5, 2, 39, '#1e3a6e', 'fl_lpole'));
    els.push(px(2, 4, 9, 5, '#090e1c', 'fl_lo'));
    els.push(px(3, 5, 7, 3, '#38bdf8', 'fl_lb'));
    els.push(px(4, 5, 2, 1, '#ffffff', 'fl_l1'));
    els.push(px(7, 5, 2, 1, '#e0f2fe', 'fl_l2'));
    els.push(px(4, 7, 2, 1, '#e0f2fe', 'fl_l3'));
    els.push(px(7, 7, 2, 1, '#ffffff', 'fl_l4'));
    els.push(<polygon key="fl_beam_l" points="4,9 26,46 14,46 2,9" fill="#38bdf8" opacity={0.1} />);

    // Right Amber Floodlight Tower & Stepped Beam
    els.push(px(59, 5, 2, 39, '#1e3a6e', 'fl_rpole'));
    els.push(px(53, 4, 9, 5, '#090e1c', 'fl_ro'));
    els.push(px(54, 5, 7, 3, '#f59e0b', 'fl_rb'));
    els.push(px(55, 5, 2, 1, '#fef9c3', 'fl_r1'));
    els.push(px(58, 5, 2, 1, '#ffffff', 'fl_r2'));
    els.push(px(55, 7, 2, 1, '#ffffff', 'fl_r3'));
    els.push(px(58, 7, 2, 1, '#fef9c3', 'fl_r4'));
    els.push(<polygon key="fl_beam_r" points="60,9 50,46 38,46 62,9" fill="#fbbf24" opacity={0.1} />);

    // Twinkling pixel stars & stadium bokeh
    els.push(px(17, 6, 1, 1, '#e0f2fe', 'st_1'));
    els.push(px(46, 7, 1, 1, '#fef08a', 'st_2'));
    els.push(px(24, 11, 1, 1, '#93c5fd', 'st_3'));
    els.push(px(40, 12, 1, 1, '#fde047', 'st_4'));
    els.push(px(12, 23, 2, 2, '#38bdf8', 'bk_1'));
    els.push(px(50, 24, 2, 2, '#fbbf24', 'bk_2'));
    els.push(px(8, 36, 1, 1, '#7dd3fc', 'bk_3'));
    els.push(px(55, 35, 1, 1, '#fde047', 'bk_4'));

    // Crowd glint dots in lower stadium bowl
    for (let cx = 4; cx < 60; cx += 5) {
      els.push(px(cx, 49 + (cx % 3), 1, 1, cx % 2 === 0 ? kitAccent : '#38bdf8', `cr_${cx}`));
    }

    // Subtle rim backlight behind head
    els.push(px(19, 15, 26, 26, '#38bdf8', 'rim_back'));
    // Re-cover interior so rim is only subtle halo edge
    els.push(px(20, 16, 24, 25, '#183369', 'rim_mask'));

    return els;
  };

  const renderBackHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    const ombreFill = hairHighlight === 3 ? hiColor.base : hair.shadow;
    const tipHiFill = hairHighlight === 1 || hairHighlight === 3 ? hiColor.high : hair.high;

    if (hasLongBackHair) {
      els.push(px(14, 14, 36, 32, OUTLINE, 'bh_o'));
      els.push(px(13, 20, 38, 22, OUTLINE, 'bh_o2'));
      els.push(px(15, 15, 34, 30, hair.shadow, 'bh_s'));
      els.push(px(16, 16, 32, 26, hair.base, 'bh_b'));
      // Textured strand highlights
      els.push(px(17, 20, 2, 16, hair.high, 'bh_hl1'));
      els.push(px(20, 24, 1, 10, hair.shadow, 'bh_sl1'));
      els.push(px(45, 20, 2, 16, hair.high, 'bh_hr1'));
      els.push(px(43, 24, 1, 10, hair.shadow, 'bh_sr1'));
      if (hairHighlight === 5) {
        els.push(px(32, 16, 16, 26, hiColor.base, 'bh_split'));
        els.push(px(44, 21, 2, 14, hiColor.high, 'bh_splith'));
      }
      if (hairStyle === 10 || hairStyle === 27 || hairStyle === 32) {
        // Layered wavy tips
        els.push(px(13, 39, 6, 9, OUTLINE, 'bh_wo1'));
        els.push(px(45, 39, 6, 9, OUTLINE, 'bh_wo2'));
        els.push(px(14, 40, 5, 7, ombreFill, 'bh_w1'));
        els.push(px(45, 40, 5, 7, ombreFill, 'bh_w2'));
        els.push(px(15, 42, 2, 3, tipHiFill, 'bh_wh1'));
        els.push(px(47, 42, 2, 3, tipHiFill, 'bh_wh2'));
      }
      if (hairHighlight === 3 || hairHighlight === 1) {
        els.push(px(16, 38, 32, 5, ombreFill, 'bh_omb'));
        els.push(px(18, 40, 7, 2, tipHiFill, 'bh_ombh1'));
        els.push(px(39, 40, 7, 2, tipHiFill, 'bh_ombh2'));
      }
    } else if (hairStyle === 7) {
      // High Samurai Ponytail with hair tie & cascading strands
      els.push(px(38, 6, 13, 18, OUTLINE, 'pt_o'));
      els.push(px(39, 7, 11, 16, hair.shadow, 'pt_s'));
      els.push(px(40, 8, 8, 12, hair.base, 'pt_b'));
      els.push(px(42, 9, 3, 6, hairHighlight > 0 ? hiColor.high : hair.high, 'pt_h'));
      els.push(px(38, 12, 3, 3, kitAccent, 'pt_tie'));
      els.push(px(46, 17, 3, 6, hair.shadow, 'pt_tip'));
    } else if (hairStyle === 8 || hairStyle === 31) {
      // Twin Braids / Halo Braid tails with woven bead segments
      els.push(px(13, 24, 7, 24, OUTLINE, 'tb_o1'));
      els.push(px(44, 24, 7, 24, OUTLINE, 'tb_o2'));
      for (let row = 0; row < 5; row++) {
        const y = 25 + row * 4;
        els.push(px(14, y, 5, 3, hair.base, `tb_b1_${row}`));
        els.push(px(15, y + 1, 3, 1, hairHighlight > 0 ? hiColor.high : hair.high, `tb_h1_${row}`));
        els.push(px(45, y, 5, 3, hairHighlight === 5 ? hiColor.base : hair.base, `tb_b2_${row}`));
        els.push(px(46, y + 1, 3, 1, hairHighlight > 0 ? hiColor.high : hair.high, `tb_h2_${row}`));
      }
      els.push(px(15, 44, 3, 2, kitAccent, 'tb_bd1'));
      els.push(px(46, 44, 3, 2, kitAccent, 'tb_bd2'));
    } else if (hairStyle === 9 || hairStyle === 30) {
      // Textured Afro with sculpted silhouette & curly highlight dither
      const expand = hairStyle === 9 ? 0 : 2;
      els.push(px(12 + expand, 5 + expand, 40 - expand * 2, 26 - expand, OUTLINE, 'af_o'));
      els.push(px(10 + expand, 9 + expand, 44 - expand * 2, 18 - expand, OUTLINE, 'af_o2'));
      els.push(px(13 + expand, 6 + expand, 38 - expand * 2, 24 - expand, hair.shadow, 'af_s'));
      els.push(px(12 + expand, 10 + expand, 40 - expand * 2, 16 - expand, hair.shadow, 'af_s2'));
      els.push(px(15 + expand, 8 + expand, 34 - expand * 2, 20 - expand, hair.base, 'af_b'));
      if (hairHighlight === 5) {
        els.push(px(32, 8 + expand, 17 - expand, 18 - expand, hiColor.base, 'af_sp'));
      }
      // Curly texture highlights
      const afHi = hairHighlight === 1 ? hiColor.high : hair.high;
      els.push(px(19, 8 + expand, 12, 3, afHi, 'af_h1'));
      els.push(px(34, 10 + expand, 8, 2, afHi, 'af_h2'));
      els.push(px(16, 13 + expand, 4, 2, afHi, 'af_h3'));
      els.push(px(23, 13 + expand, 3, 2, hair.shadow, 'af_c1'));
      els.push(px(38, 14 + expand, 3, 2, hair.shadow, 'af_c2'));
    } else if (hairStyle === 12) {
      // Retro Mullet layered back tail
      els.push(px(16, 28, 32, 19, OUTLINE, 'ml_o'));
      els.push(px(17, 29, 30, 17, hair.shadow, 'ml_s'));
      els.push(px(19, 31, 26, 13, hairHighlight === 3 ? hiColor.base : hair.base, 'ml_b'));
      els.push(px(21, 35, 3, 8, hair.high, 'ml_h1'));
      els.push(px(40, 35, 3, 8, hair.high, 'ml_h2'));
    } else if (hairStyle === 20) {
      // Swept Dreadlocks with gold/bead bands
      els.push(px(12, 18, 8, 28, OUTLINE, 'dr_o1'));
      els.push(px(44, 18, 8, 28, OUTLINE, 'dr_o2'));
      for (let row = 0; row < 5; row++) {
        const fill = hairHighlight === 3 && row >= 3 ? hiColor.base : row % 2 === 0 ? hair.base : hair.shadow;
        els.push(px(13, 19 + row * 5, 6, 4, fill, `dr_l_${row}`));
        els.push(px(14, 20 + row * 5, 2, 2, hair.high, `dr_lh_${row}`));
        els.push(px(45, 19 + row * 5, 6, 4, hairHighlight === 5 ? hiColor.base : fill, `dr_r_${row}`));
        els.push(px(47, 20 + row * 5, 2, 2, hair.high, `dr_rh_${row}`));
      }
      els.push(px(14, 39, 4, 1, kitAccent, 'dr_bd1'));
      els.push(px(46, 39, 4, 1, kitAccent, 'dr_bd2'));
    } else if (hairStyle === 29) {
      // Twin Dread Buns with texture rings
      els.push(px(11, 5, 11, 11, OUTLINE, 'tdb_o1'));
      els.push(px(42, 5, 11, 11, OUTLINE, 'tdb_o2'));
      els.push(px(12, 6, 9, 9, hair.shadow, 'tdb_s1'));
      els.push(px(43, 6, 9, 9, hair.shadow, 'tdb_s2'));
      els.push(px(13, 6, 7, 7, hair.base, 'tdb_b1'));
      els.push(px(44, 6, 7, 7, hairHighlight === 5 ? hiColor.base : hair.base, 'tdb_b2'));
      els.push(px(14, 7, 4, 2, hairHighlight > 0 ? hiColor.high : hair.high, 'tdb_h1'));
      els.push(px(45, 7, 4, 2, hairHighlight > 0 ? hiColor.high : hair.high, 'tdb_h2'));
    } else if (hairStyle === 28) {
      // Burst Fade Mohawk back neck tail
      els.push(px(26, 28, 12, 17, OUTLINE, 'bfm_o'));
      els.push(px(27, 29, 10, 15, hair.shadow, 'bfm_s'));
      els.push(px(28, 30, 8, 13, hairHighlight === 3 ? hiColor.base : hair.base, 'bfm_b'));
      els.push(px(30, 32, 3, 8, hair.high, 'bfm_h'));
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
    els.push(px(51, 51, 10, 13, OUTLINE, 'wg_arm_o'));
    els.push(px(52, 52, 8, 6, skin.base, 'wg_arm_s'));
    els.push(px(53, 52, 4, 2, skin.high, 'wg_arm_h'));
    els.push(px(52, 59, 8, 5, skin.mid, 'wg_arm_m'));
    els.push(px(51, 56, 10, 5, OUTLINE, 'wg_b_o'));
    els.push(px(52, 57, 8, 3, bandColor, 'wg_b_c'));
    els.push(px(52, 57, 8, 1, 'rgba(255,255,255,0.25)', 'wg_b_hi'));
    els.push(px(54, 58, 4, 1, trimColor, 'wg_b_t'));
    return els;
  };

  const renderOffPitchOutfit = (): ReactNode[] => {
    const els: ReactNode[] = [];
    els.push(px(8, 45, 48, 19, OUTLINE, 'kit_o1'));
    els.push(px(11, 42, 42, 5, OUTLINE, 'kit_o2'));

    switch (offPitchOutfit) {
      case 1: {
        // Streetwear Oversize Hoodie with ribbed seams & strings
        els.push(px(9, 46, 46, 18, '#1e293b', 'hd_b'));
        els.push(px(12, 43, 40, 4, '#334155', 'hd_sh'));
        els.push(px(9, 52, 4, 12, '#0f172a', 'hd_sl_sh'));
        els.push(px(51, 52, 4, 12, '#0f172a', 'hd_sr_sh'));
        els.push(px(20, 43, 24, 6, '#0f172a', 'hd_rim'));
        els.push(px(22, 44, 20, 4, '#1e293b', 'hd_rim_i'));
        els.push(px(27, 48, 2, 10, '#f8fafc', 'hd_str1'));
        els.push(px(27, 57, 2, 2, '#94a3b8', 'hd_ag1'));
        els.push(px(35, 48, 2, 10, '#f8fafc', 'hd_str2'));
        els.push(px(35, 57, 2, 2, '#94a3b8', 'hd_ag2'));
        els.push(px(38, 53, 7, 5, '#090e1c', 'hd_patch_o'));
        els.push(px(39, 54, 5, 3, kitAccent, 'hd_patch'));
        break;
      }
      case 2: {
        // Varsity Bomber Jacket
        els.push(px(9, 46, 46, 18, kitPrimary, 'vb_b'));
        els.push(px(9, 46, 11, 18, '#f8fafc', 'vb_sl'));
        els.push(px(44, 46, 11, 18, '#f8fafc', 'vb_sr'));
        els.push(px(10, 50, 8, 1, '#cbd5e1', 'vb_sl_f'));
        els.push(px(46, 50, 8, 1, '#cbd5e1', 'vb_sr_f'));
        els.push(px(23, 44, 18, 5, '#0f172a', 'vb_col'));
        els.push(px(24, 45, 16, 1, kitAccent, 'vb_col_st'));
        els.push(px(31, 49, 2, 15, '#e2e8f0', 'vb_snap'));
        els.push(px(31, 52, 2, 1, '#94a3b8', 'vb_b1'));
        els.push(px(31, 57, 2, 1, '#94a3b8', 'vb_b2'));
        els.push(px(38, 52, 6, 6, '#090e1c', 'vb_vo'));
        els.push(px(39, 53, 4, 4, kitAccent, 'vb_v'));
        break;
      }
      case 3: {
        // Pro Tech Tracksuit
        els.push(px(9, 46, 46, 18, '#0f172a', 'ts_b'));
        els.push(px(12, 43, 40, 4, '#1e293b', 'ts_sh'));
        els.push(px(12, 46, 3, 18, '#38bdf8', 'ts_l'));
        els.push(px(49, 46, 3, 18, '#38bdf8', 'ts_r'));
        els.push(px(13, 46, 1, 18, '#e0f2fe', 'ts_lh'));
        els.push(px(50, 46, 1, 18, '#e0f2fe', 'ts_rh'));
        els.push(px(31, 47, 2, 17, '#94a3b8', 'ts_zip'));
        els.push(px(31, 49, 2, 2, '#f8fafc', 'ts_pull'));
        els.push(px(23, 43, 18, 5, '#38bdf8', 'ts_col'));
        break;
      }
      case 4: {
        // Charcoal Tailored Suit
        els.push(px(9, 46, 46, 18, '#1e293b', 'cs_b'));
        els.push(px(12, 43, 40, 4, '#334155', 'cs_sh'));
        els.push(px(25, 45, 14, 19, '#f8fafc', 'cs_shrt'));
        els.push(px(27, 45, 10, 2, '#e2e8f0', 'cs_col'));
        els.push(px(30, 47, 4, 17, '#0ea5e9', 'cs_tie'));
        els.push(px(31, 47, 2, 2, '#38bdf8', 'cs_knot'));
        els.push(px(21, 45, 4, 14, '#0f172a', 'cs_ll'));
        els.push(px(39, 45, 4, 14, '#0f172a', 'cs_lr'));
        els.push(px(41, 54, 5, 2, '#f8fafc', 'cs_psq'));
        break;
      }
      case 5: {
        // Training Compression Bib
        els.push(px(9, 46, 46, 18, '#0f172a', 'tb_under'));
        els.push(px(16, 46, 32, 18, '#84cc16', 'tb_bib'));
        els.push(px(18, 47, 28, 2, '#bef264', 'tb_hi'));
        els.push(px(24, 44, 16, 4, '#0f172a', 'tb_neck'));
        els.push(px(38, 51, 5, 4, '#090e1c', 'tb_tag'));
        break;
      }
      case 6: {
        // Retro 90s Collar Jersey
        els.push(px(9, 46, 46, 18, kitSecondary, 'r9_b'));
        els.push(px(13, 46, 6, 18, kitPrimary, 'r9_s1'));
        els.push(px(45, 46, 6, 18, kitPrimary, 'r9_s2'));
        els.push(px(21, 43, 22, 6, kitPrimary, 'r9_col'));
        els.push(px(25, 44, 14, 4, skin.deep, 'r9_neck'));
        els.push(px(31, 48, 2, 5, '#090e1c', 'r9_pl'));
        break;
      }
      case 7: {
        // Gala White Tuxedo
        els.push(px(9, 46, 46, 18, '#f1f5f9', 'gt_b'));
        els.push(px(12, 43, 40, 4, '#ffffff', 'gt_sh'));
        els.push(px(25, 45, 14, 19, '#ffffff', 'gt_shrt'));
        els.push(px(22, 46, 3, 12, '#cbd5e1', 'gt_ll'));
        els.push(px(39, 46, 3, 12, '#cbd5e1', 'gt_lr'));
        els.push(px(28, 47, 8, 3, '#0f172a', 'gt_bow'));
        els.push(px(31, 47, 2, 3, '#facc15', 'gt_knot'));
        els.push(px(40, 54, 5, 2, '#fbbf24', 'gt_pin'));
        break;
      }
      case 8: {
        // Stadium Windbreaker
        els.push(px(9, 46, 46, 18, '#0369a1', 'wb_b'));
        els.push(px(12, 43, 40, 4, '#0284c7', 'wb_sh'));
        els.push(px(9, 52, 46, 5, '#fde047', 'wb_band'));
        els.push(px(9, 52, 46, 1, '#fef9c3', 'wb_band_hi'));
        els.push(px(24, 44, 16, 4, '#0c4a6e', 'wb_col'));
        els.push(px(31, 48, 2, 16, '#e0f2fe', 'wb_zip'));
        break;
      }
      case 9: {
        // Urban Puffer Vest
        els.push(px(9, 46, 46, 18, '#e2e8f0', 'pv_sleeves'));
        els.push(px(16, 45, 32, 19, '#0f172a', 'pv_vest'));
        els.push(px(17, 46, 30, 2, '#1e293b', 'pv_p1'));
        els.push(px(16, 51, 32, 1, '#334155', 'pv_s1'));
        els.push(px(17, 52, 30, 2, '#1e293b', 'pv_p2'));
        els.push(px(16, 57, 32, 1, '#334155', 'pv_s2'));
        els.push(px(31, 45, 2, 19, '#475569', 'pv_zip'));
        break;
      }
      case 10: {
        // Minimalist Henley Tee
        els.push(px(9, 46, 46, 18, '#475569', 'hn_b'));
        els.push(px(12, 43, 40, 4, '#64748b', 'hn_sh'));
        els.push(px(25, 44, 14, 4, '#334155', 'hn_col'));
        els.push(px(30, 47, 4, 9, '#64748b', 'hn_pl'));
        els.push(px(31, 49, 2, 1, '#f8fafc', 'hn_b1'));
        els.push(px(31, 53, 2, 1, '#f8fafc', 'hn_b2'));
        break;
      }
      case 11: {
        // Track Zip Cardigan
        els.push(px(9, 46, 46, 18, '#7c2d12', 'zc_b'));
        els.push(px(12, 43, 40, 4, '#9a3412', 'zc_sh'));
        els.push(px(26, 45, 12, 19, '#fef3c7', 'zc_in'));
        els.push(px(31, 46, 2, 18, '#ea580c', 'zc_zip'));
        break;
      }
      case 12: {
        // Leather Moto Jacket
        els.push(px(9, 46, 46, 18, '#111827', 'lm_b'));
        els.push(px(12, 43, 40, 4, '#1f2937', 'lm_sh'));
        els.push(px(25, 45, 14, 19, '#e2e8f0', 'lm_tee'));
        els.push(px(21, 45, 5, 10, '#374151', 'lm_lp1'));
        els.push(px(38, 45, 5, 10, '#374151', 'lm_lp2'));
        els.push(px(22, 47, 1, 1, '#e2e8f0', 'lm_st1'));
        els.push(px(41, 47, 1, 1, '#e2e8f0', 'lm_st2'));
        els.push(px(39, 53, 2, 6, '#94a3b8', 'lm_zip'));
        break;
      }
      case 13: {
        // Coastal Linen Shirt
        els.push(px(9, 46, 46, 18, '#38bdf8', 'cl_b'));
        els.push(px(12, 43, 40, 4, '#7dd3fc', 'cl_sh'));
        els.push(px(23, 43, 18, 6, '#e0f2fe', 'cl_col'));
        els.push(px(26, 44, 12, 5, skin.base, 'cl_v'));
        els.push(px(31, 50, 2, 14, '#0284c7', 'cl_pl'));
        break;
      }
      case 14: {
        // Academy Rain Anorak
        els.push(px(9, 46, 46, 18, '#065f46', 'ra_b'));
        els.push(px(12, 43, 40, 4, '#047857', 'ra_sh'));
        els.push(px(22, 43, 20, 6, '#047857', 'ra_hood'));
        els.push(px(20, 54, 24, 8, '#10b981', 'ra_pkt'));
        els.push(px(20, 54, 24, 1, '#6ee7b7', 'ra_pkt_hi'));
        break;
      }
      case 15: {
        // Press Conference Blazer
        els.push(px(9, 46, 46, 18, '#1e3a8a', 'pb_b'));
        els.push(px(12, 43, 40, 4, '#1d4ed8', 'pb_sh'));
        els.push(px(25, 45, 14, 19, '#f8fafc', 'pb_shrt'));
        els.push(px(22, 46, 4, 12, '#172554', 'pb_ll'));
        els.push(px(38, 46, 4, 12, '#172554', 'pb_lr'));
        els.push(px(39, 53, 5, 2, '#fde047', 'pb_pin'));
        break;
      }
      case 16: {
        // Champion Gold Tracksuit
        els.push(px(9, 46, 46, 18, '#0f172a', 'cg_b'));
        els.push(px(12, 43, 40, 4, '#1e293b', 'cg_sh'));
        els.push(px(13, 46, 3, 18, '#facc15', 'cg_sl'));
        els.push(px(48, 46, 3, 18, '#facc15', 'cg_sr'));
        els.push(px(14, 46, 1, 18, '#fef9c3', 'cg_slh'));
        els.push(px(49, 46, 1, 18, '#fef9c3', 'cg_srh'));
        els.push(px(24, 44, 16, 4, '#facc15', 'cg_col'));
        els.push(px(38, 51, 6, 6, '#fde047', 'cg_cr'));
        break;
      }
      case 17:
      default: {
        // Vintage Polo Knit
        els.push(px(9, 46, 46, 18, '#9f1239', 'vp_b'));
        els.push(px(12, 43, 40, 4, '#be123c', 'vp_sh'));
        els.push(px(23, 43, 18, 6, '#fef3c7', 'vp_col'));
        els.push(px(26, 44, 12, 3, skin.deep, 'vp_n'));
        els.push(px(9, 53, 46, 2, '#fbbf24', 'vp_st'));
        els.push(px(9, 53, 46, 1, '#fef08a', 'vp_sth'));
        break;
      }
    }

    if (accessory === 12) {
      els.push(px(20, 41, 24, 8, OUTLINE, 'sn_o'));
      els.push(px(21, 42, 22, 6, '#0f172a', 'sn_b'));
      els.push(px(22, 43, 20, 1, '#334155', 'sn_hi'));
      els.push(px(22, 45, 20, 1, kitAccent, 'sn_t'));
    }

    return els;
  };

  const renderKit = (): ReactNode[] => {
    if (previewOutfitMode === 'off_pitch' && offPitchOutfit > 0) {
      return renderOffPitchOutfit();
    }

    const els: ReactNode[] = [];
    // Sculpted shoulder & torso outline
    els.push(px(8, 46, 48, 18, OUTLINE, 'kit_o1'));
    els.push(px(10, 44, 44, 4, OUTLINE, 'kit_o2'));
    els.push(px(13, 42, 38, 4, OUTLINE, 'kit_o3'));

    if (kitStyle === 5) {
      // Off-pitch Tailored Manager Blazer + Tie
      els.push(px(9, 47, 46, 17, '#1e293b', 'suit_b'));
      els.push(px(12, 44, 40, 4, '#334155', 'suit_sh'));
      els.push(px(25, 45, 14, 19, '#f8fafc', 'shirt'));
      els.push(px(27, 45, 10, 2, '#e2e8f0', 'shirt_c'));
      els.push(px(30, 47, 4, 17, kitPrimary, 'tie'));
      els.push(px(31, 47, 2, 2, kitAccent, 'tie_k'));
      els.push(px(22, 46, 4, 13, '#0f172a', 'lapel_l'));
      els.push(px(38, 46, 4, 13, '#0f172a', 'lapel_r'));
      els.push(px(39, 53, 6, 2, kitAccent, 'pocket_sq'));
    } else {
      // Vibrant Jersey with shoulder seams, chest highlight & side contour shadows
      els.push(px(9, 47, 46, 17, kitPrimary, 'kit_base'));
      els.push(px(12, 44, 40, 4, kitPrimary, 'kit_top'));
      els.push(px(15, 43, 34, 2, kitPrimary, 'kit_top2'));
      els.push(px(15, 44, 34, 2, 'rgba(255,255,255,0.2)', 'kit_spec'));
      els.push(px(9, 51, 4, 13, 'rgba(0,0,0,0.26)', 'kit_sh_l'));
      els.push(px(51, 51, 4, 13, 'rgba(0,0,0,0.26)', 'kit_sh_r'));

      if (kitStyle === 1) {
        els.push(px(15, 45, 5, 19, kitSecondary, 'ks_v1'));
        els.push(px(27, 45, 10, 19, kitSecondary, 'ks_v'));
        els.push(px(44, 45, 5, 19, kitSecondary, 'ks_v2'));
      } else if (kitStyle === 2) {
        els.push(px(32, 44, 23, 20, kitSecondary, 'ks_half'));
      } else if (kitStyle === 3) {
        els.push(px(9, 50, 46, 4, kitSecondary, 'ks_h1'));
        els.push(px(9, 58, 46, 4, kitSecondary, 'ks_h2'));
      } else if (kitStyle === 4) {
        for (let i = 0; i < 16; i++) {
          els.push(px(15 + i * 2, 45 + i, 7, 2, kitSecondary, `ks_sash_${i}`));
        }
      } else if (kitStyle === 6) {
        els.push(px(9, 52, 46, 6, kitSecondary, 'ks_band'));
        els.push(px(9, 51, 46, 1, kitAccent, 'ks_band_t'));
        els.push(px(9, 58, 46, 1, kitAccent, 'ks_band_b'));
      } else if (kitStyle === 7) {
        els.push(px(9, 47, 10, 17, kitSecondary, 'ks_slv_l'));
        els.push(px(45, 47, 10, 17, kitSecondary, 'ks_slv_r'));
      }

      // Raglan shoulder seam stitching & chest crease shading
      els.push(px(18, 47, 1, 16, 'rgba(0,0,0,0.25)', 'seam_l'));
      els.push(px(45, 47, 1, 16, 'rgba(0,0,0,0.25)', 'seam_r'));
      els.push(px(22, 57, 2, 4, 'rgba(0,0,0,0.16)', 'fold_l'));
      els.push(px(40, 57, 2, 4, 'rgba(0,0,0,0.16)', 'fold_r'));

      // Stitched V-collar & inner neckline
      els.push(px(22, 43, 20, 6, OUTLINE, 'col_o'));
      els.push(px(24, 47, 16, 3, OUTLINE, 'col_o2'));
      els.push(px(23, 44, 18, 4, kitAccent, 'col_a'));
      els.push(px(26, 48, 12, 1, kitAccent, 'col_av'));
      els.push(px(25, 44, 14, 3, skin.deep, 'col_in'));

      // Stitched Metallic Club Crest Badge
      els.push(px(38, 50, 9, 10, OUTLINE, 'cr_o'));
      els.push(px(39, 51, 7, 8, kitAccent, 'cr_f'));
      els.push(px(40, 52, 5, 6, kitSecondary, 'cr_i'));
      els.push(px(41, 53, 3, 3, kitPrimary, 'cr_c'));
      els.push(px(41, 53, 1, 1, '#ffffff', 'cr_sp'));
    }

    if (accessory === 12) {
      els.push(px(20, 41, 24, 8, OUTLINE, 'sn_o'));
      els.push(px(21, 42, 22, 6, '#0f172a', 'sn_b'));
      els.push(px(22, 43, 20, 1, '#334155', 'sn_hi'));
      els.push(px(22, 45, 20, 1, kitAccent, 'sn_t'));
    }

    // Captain Armband with metallic trim
    if (captain || accessory === 2) {
      els.push(px(8, 53, 7, 6, OUTLINE, 'cap_o'));
      els.push(px(9, 54, 5, 4, '#facc15', 'cap_g'));
      els.push(px(9, 54, 5, 1, '#fef9c3', 'cap_h'));
      els.push(px(11, 55, 2, 2, '#78350f', 'cap_c'));
    }

    return els;
  };

  const renderEyesAndBrows = (): ReactNode[] => {
    const els: ReactNode[] = [];
    const lx = 23;
    const rx = 36;
    const ey = 28;
    const browColor = hair.shadow;
    const browHi = hair.base;

    // 8 distinct Eyebrow Styles with brow-bone depth
    if (browStyle === 0) {
      els.push(px(lx - 1, ey - 4, 6, 2, browColor, 'br_l1'));
      els.push(px(lx, ey - 4, 3, 1, browHi, 'br_lh'));
      els.push(px(lx + 3, ey - 3, 2, 1, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r1'));
      els.push(px(rx + 2, ey - 4, 3, 1, browHi, 'br_rh'));
      els.push(px(rx, ey - 3, 2, 1, browColor, 'br_r2'));
    } else if (browStyle === 1) {
      els.push(px(lx - 1, ey - 4, 6, 2, browColor, 'br_l'));
      els.push(px(lx, ey - 4, 4, 1, browHi, 'br_lh'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r'));
      els.push(px(rx + 1, ey - 4, 4, 1, browHi, 'br_rh'));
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
      // Left eye with sclera top shadow, dual-tone iris, pupil & crisp twin catchlights
      els.push(px(lx, ey, 5, eyeH, '#f8fafc', 'el_sc'));
      els.push(px(lx, ey, 5, 1, '#cbd5e1', 'el_sc_sh'));
      els.push(px(lx + 1, ey, 3, eyeH, eyeColor, 'el_ir'));
      els.push(px(lx + 1, ey, 3, 1, 'rgba(0,0,0,0.28)', 'el_ir_top'));
      els.push(px(lx + 2, ey + 1, 1, Math.max(1, eyeH - 2), OUTLINE, 'el_pu'));
      els.push(px(lx + 3, ey, 1, 1, '#ffffff', 'el_sp1'));
      els.push(px(lx + 1, ey + eyeH - 1, 1, 1, 'rgba(255,255,255,0.65)', 'el_sp2'));
      els.push(px(lx, ey + eyeH, 5, 1, skin.mid, 'el_low'));

      // Right eye (wink if effectiveMood === 'wink')
      if (effectiveMood === 'wink') {
        els.push(px(rx, ey + 1, 5, 1, OUTLINE, 'er_wink1'));
        els.push(px(rx + 1, ey, 3, 1, OUTLINE, 'er_wink2'));
        els.push(px(rx + 1, ey + 2, 3, 1, skin.high, 'er_wink3'));
      } else {
        els.push(px(rx, ey, 5, eyeH, '#f8fafc', 'er_sc'));
        els.push(px(rx, ey, 5, 1, '#cbd5e1', 'er_sc_sh'));
        els.push(px(rx + 1, ey, 3, eyeH, eyeColor, 'er_ir'));
        els.push(px(rx + 1, ey, 3, 1, 'rgba(0,0,0,0.28)', 'er_ir_top'));
        els.push(px(rx + 2, ey + 1, 1, Math.max(1, eyeH - 2), OUTLINE, 'er_pu'));
        els.push(px(rx + 3, ey, 1, 1, '#ffffff', 'er_sp1'));
        els.push(px(rx + 1, ey + eyeH - 1, 1, 1, 'rgba(255,255,255,0.65)', 'er_sp2'));
        els.push(px(rx, ey + eyeH, 5, 1, skin.mid, 'er_low'));
      }

      if (eyeShape === 4 || eyeShape === 7) {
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
      els.push(px(30, 41, 4, 1, skin.mid, 'm_c3'));
      els.push(px(27, 37, 1, 1, skin.mid, 'm_d1'));
      els.push(px(36, 37, 1, 1, skin.mid, 'm_d2'));
    } else if (effectiveMood === 'confident' || effectiveMood === 'wink') {
      els.push(px(28, 38, 6, 1, '#7c2d12', 'm_sm1'));
      els.push(px(34, 37, 2, 1, '#7c2d12', 'm_sm2'));
      els.push(px(30, 40, 4, 1, skin.mid, 'm_sm3'));
    } else if (effectiveMood === 'fierce') {
      els.push(px(28, 38, 8, 3, '#7f1d1d', 'm_f1'));
      els.push(px(29, 39, 6, 1, '#f8fafc', 'm_f2'));
      els.push(px(30, 41, 4, 1, skin.deep, 'm_f3'));
    } else if (effectiveMood === 'tense' || effectiveMood === 'injured' || effectiveMood === 'exhausted') {
      els.push(px(28, 39, 8, 1, '#7c2d12', 'm_t1'));
      els.push(px(27, 40, 1, 1, '#7c2d12', 'm_t2'));
      els.push(px(36, 40, 1, 1, '#7c2d12', 'm_t3'));
    } else if (effectiveMood === 'stoic' || effectiveMood === 'neutral') {
      els.push(px(29, 39, 6, 1, '#7c2d12', 'm_st1'));
      els.push(px(30, 40, 4, 1, skin.mid, 'm_st2'));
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
      els.push(px(21, 12, 5, 2, hiColor.base, 'hh_ft1'));
      els.push(px(35, 12, 6, 2, hiColor.base, 'hh_ft2'));
      els.push(px(27, 11, 5, 2, hiColor.high, 'hh_ft3'));
    } else if (hairHighlight === 2) {
      els.push(px(18, 14, 3, 9, hiColor.base, 'hh_ts1'));
      els.push(px(43, 14, 3, 9, hiColor.base, 'hh_ts2'));
      els.push(px(19, 15, 1, 5, hiColor.high, 'hh_ts1h'));
      els.push(px(44, 15, 1, 5, hiColor.high, 'hh_ts2h'));
    } else if (hairHighlight === 3) {
      els.push(px(18, 18, 5, 4, hiColor.base, 'hh_om1'));
      els.push(px(41, 18, 5, 4, hiColor.base, 'hh_om2'));
    } else if (hairHighlight === 4) {
      els.push(px(38, 12, 4, 2, hiColor.high, 'hh_lt1'));
      els.push(px(36, 14, 4, 2, hiColor.base, 'hh_lt2'));
      els.push(px(39, 16, 4, 2, hiColor.high, 'hh_lt3'));
    } else if (hairHighlight === 5) {
      els.push(px(32, 12, 14, 8, hiColor.base, 'hh_sp1'));
      els.push(px(34, 13, 8, 3, hiColor.high, 'hh_sp2'));
    }
    return els;
  };

  const renderFrontHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    if (hairStyle === 17) {
      els.push(px(25, 16, 7, 2, skin.high, 'bald_h1'));
      els.push(px(26, 17, 3, 1, '#ffffff', 'bald_sp'));
      els.push(px(27, 18, 3, 1, skin.high, 'bald_h2'));
      return els;
    }

    if (hairStyle === 5 || hairStyle === 33) {
      els.push(px(18, 13, 28, 6, OUTLINE, 'bz_o'));
      els.push(px(19, 14, 26, 5, hair.base, 'bz_b'));
      els.push(px(21, 14, 18, 2, hair.high, 'bz_h'));
      els.push(px(19, 18, 26, 1, hair.shadow, 'bz_s'));
      if (hairStyle === 33) {
        els.push(px(41, 15, 3, 1, skin.base, 'lt_sh1'));
        els.push(px(40, 16, 2, 1, skin.base, 'lt_sh2'));
        els.push(px(41, 17, 3, 1, skin.base, 'lt_sh3'));
      }
      els.push(...renderHairHighlightAccents());
      return els;
    }

    // Sculpted upper scalp cap with temple corners & stepped crown shine
    els.push(px(18, 10, 28, 3, OUTLINE, 'hc_top_o'));
    els.push(px(17, 12, 30, 8, OUTLINE, 'hc_o'));
    els.push(px(18, 12, 28, 8, hair.base, 'hc_b'));
    els.push(px(20, 12, 24, 2, hair.high, 'hc_h'));
    els.push(px(23, 13, 12, 1, hair.high, 'hc_h2'));
    els.push(px(18, 18, 28, 2, hair.shadow, 'hc_s'));

    if (hairStyle === 0 || hairStyle === 1 || hairStyle === 23) {
      els.push(px(17, 17, 4, 9, hair.base, 'hs1_l'));
      els.push(px(43, 17, 4, 9, hair.base, 'hs1_r'));
      els.push(px(17, 23, 2, 3, hair.shadow, 'hs1_ls'));
      els.push(px(45, 23, 2, 3, hair.shadow, 'hs1_rs'));
      els.push(px(21, 17, 14, 4, hair.base, 'hs1_b1'));
      els.push(px(24, 19, 8, 2, hair.high, 'hs1_b2'));
      if (hairStyle === 1 || hairStyle === 23) {
        els.push(px(28, 9, 13, 4, OUTLINE, 'hs1_swo'));
        els.push(px(29, 10, 11, 3, hair.base, 'hs1_sw'));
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
        els.push(px(17, 16, 4, 4, skin.mid, 'mh_tl'));
        els.push(px(43, 16, 4, 4, skin.mid, 'mh_tr'));
      } else {
        els.push(px(17, 18, 4, 12, hair.shadow, 'sp_sl'));
        els.push(px(43, 18, 4, 12, hair.shadow, 'sp_sr'));
      }
      els.push(px(21, 18, 4, 6, hair.base, 'sp_f1'));
      els.push(px(29, 18, 4, 6, hair.base, 'sp_f2'));
      els.push(px(37, 18, 4, 6, hair.base, 'sp_f3'));
      els.push(px(22, 19, 2, 3, hair.high, 'sp_fh1'));
      els.push(px(30, 19, 2, 3, hair.high, 'sp_fh2'));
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
      els.push(px(17, 22, 3, 3, hair.shadow, 'cm_sl'));
      els.push(px(44, 22, 3, 3, hair.shadow, 'cm_sr'));
      if (hairStyle === 25) {
        els.push(px(25, 16, 14, 5, hair.base, 'tb_bang'));
      }
    } else if (hairStyle === 14 || hairStyle === 26) {
      els.push(px(27, 4, 10, 8, OUTLINE, 'tk_o'));
      els.push(px(28, 5, 8, 6, hair.base, 'tk_b'));
      els.push(px(30, 6, 4, 2, hair.high, 'tk_h'));
      els.push(px(29, 10, 6, 1, kitAccent, 'tk_band'));
    } else if (hairStyle === 11) {
      els.push(px(17, 17, 4, 9, hair.base, 'hb_l'));
      els.push(px(43, 17, 4, 9, hair.base, 'hb_r'));
      els.push(px(18, 17, 28, 3, kitAccent, 'hb_band'));
      els.push(px(18, 17, 28, 1, 'rgba(255,255,255,0.35)', 'hb_band_h'));
    } else if (hairStyle === 18) {
      els.push(px(18, 3, 28, 11, OUTLINE, 'ht_o'));
      els.push(px(19, 4, 26, 10, hair.base, 'ht_b'));
      els.push(px(21, 5, 22, 3, hair.high, 'ht_h'));
      els.push(px(17, 15, 2, 5, hair.shadow, 'ht_fl'));
      els.push(px(45, 15, 2, 5, hair.shadow, 'ht_fr'));
    } else if (hairStyle === 19 || hairStyle === 31) {
      for (let cx = 20; cx <= 40; cx += 5) {
        els.push(px(cx, 12, 3, 8, hair.shadow, `cr_${cx}`));
        els.push(px(cx + 1, 13, 1, 6, hair.high, `crh_${cx}`));
      }
      if (hairStyle === 31) {
        els.push(px(17, 15, 30, 3, hair.high, 'halo_rim'));
      }
    } else if (hairStyle === 21 || hairStyle === 24) {
      els.push(px(18, 16, 28, 6, hair.base, 'ed_fr'));
      els.push(px(21, 17, 18, 2, hair.high, 'ed_frh'));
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
      els.push(px(29, 36, 6, 1, hair.base, 'fh_msh'));
    } else if (facialHair === 3) {
      els.push(px(27, 36, 10, 2, hair.shadow, 'fh_gt1'));
      els.push(px(28, 41, 8, 4, hair.shadow, 'fh_gt2'));
      els.push(px(30, 42, 4, 2, hair.base, 'fh_gt3'));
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
      els.push(px(26, 36, 12, 2, hair.shadow, 'fh_vd1'));
      els.push(px(30, 41, 4, 6, hair.base, 'fh_vd2'));
    } else if (facialHair === 7) {
      els.push(px(21, 35, 3, 8, hair.base, 'fh_bx1'));
      els.push(px(40, 35, 3, 8, hair.base, 'fh_bx2'));
      els.push(px(24, 41, 16, 3, hair.shadow, 'fh_bx3'));
    } else if (facialHair === 8) {
      els.push(px(22, 36, 20, 6, 'rgba(15,23,42,0.34)', 'fh_ds'));
    } else if (facialHair === 9) {
      els.push(px(25, 36, 14, 2, hair.shadow, 'fh_hb1'));
      els.push(px(24, 37, 2, 3, hair.shadow, 'fh_hb2'));
      els.push(px(38, 37, 2, 3, hair.shadow, 'fh_hb3'));
    } else if (facialHair === 10) {
      els.push(px(26, 42, 12, 2, hair.shadow, 'fh_an1'));
      els.push(px(31, 40, 2, 4, hair.shadow, 'fh_an2'));
    } else if (facialHair === 11) {
      els.push(px(19, 27, 3, 11, hair.base, 'fh_sb1'));
      els.push(px(42, 27, 3, 11, hair.base, 'fh_sb2'));
    } else if (facialHair === 12) {
      els.push(px(31, 41, 2, 3, hair.shadow, 'fh_sp'));
    } else if (facialHair === 13) {
      els.push(px(20, 34, 4, 10, hair.shadow, 'fh_vk1'));
      els.push(px(40, 34, 4, 10, hair.shadow, 'fh_vk2'));
      els.push(px(24, 40, 16, 5, hair.base, 'fh_vk3'));
      els.push(px(29, 45, 6, 6, hair.shadow, 'fh_vk4'));
      els.push(px(30, 48, 4, 1, '#facc15', 'fh_vk5'));
    }

    // 10 Markings
    if (marking === 1) {
      els.push(px(24, 21, 1, 7, '#c27a68', 'mk_sc1'));
      els.push(px(25, 22, 1, 4, skin.high, 'mk_sc1h'));
    } else if (marking === 2) {
      els.push(px(39, 33, 4, 1, '#c27a68', 'mk_sc2'));
      els.push(px(40, 34, 3, 1, '#a35645', 'mk_sc3'));
    } else if (marking === 3 || effectiveMood === 'injured') {
      els.push(px(37, 32, 7, 4, OUTLINE, 'mk_bd_o'));
      els.push(px(38, 33, 5, 2, '#fef3c7', 'mk_bd_i'));
      els.push(px(40, 33, 1, 2, '#ffffff', 'mk_bd_p'));
    } else if (marking === 4) {
      els.push(px(22, 33, 6, 1, '#1e293b', 'mk_eb1'));
      els.push(px(36, 33, 6, 1, '#1e293b', 'mk_eb2'));
    } else if (marking === 5) {
      els.push(px(22, 33, 1, 1, skin.deep, 'mk_fr1'));
      els.push(px(25, 35, 1, 1, skin.deep, 'mk_fr2'));
      els.push(px(39, 33, 1, 1, skin.deep, 'mk_fr3'));
      els.push(px(42, 35, 1, 1, skin.deep, 'mk_fr4'));
    } else if (marking === 6) {
      els.push(px(29, 32, 6, 2, '#f8fafc', 'mk_ns'));
      els.push(px(30, 32, 4, 1, '#e2e8f0', 'mk_nsh'));
    } else if (marking === 7) {
      els.push(px(21, 33, 5, 1, kitPrimary, 'mk_wp1'));
      els.push(px(21, 35, 5, 1, kitAccent, 'mk_wp2'));
      els.push(px(38, 33, 5, 1, kitPrimary, 'mk_wp3'));
      els.push(px(38, 35, 5, 1, kitAccent, 'mk_wp4'));
    } else if (marking === 8) {
      els.push(px(30, 42, 4, 1, '#7f1d1d', 'mk_cs0'));
      els.push(px(31, 41, 1, 3, '#1e293b', 'mk_cs1'));
      els.push(px(33, 41, 1, 3, '#1e293b', 'mk_cs2'));
    } else if (marking === 9) {
      els.push(px(40, 32, 3, 3, '#fde047', 'mk_st'));
      els.push(px(41, 33, 1, 1, '#ffffff', 'mk_sth'));
    }

    // 14 Accessories
    if (accessory === 1 || accessory === 8) {
      const hCol = accessory === 8 ? '#f8fafc' : kitPrimary;
      const hTrim = accessory === 8 ? '#ef4444' : kitAccent;
      els.push(px(18, 17, 28, accessory === 8 ? 2 : 3, hCol, 'acc_hb1'));
      els.push(px(18, 17, 28, 1, 'rgba(255,255,255,0.28)', 'acc_hbh'));
      els.push(px(29, 17, 6, accessory === 8 ? 2 : 3, hTrim, 'acc_hb2'));
    } else if (accessory === 3 || accessory === 4 || accessory === 6 || accessory === 10 || accessory === 13) {
      const frameCol = accessory === 10 ? '#eab308' : accessory === 13 ? '#0f172a' : OUTLINE;
      const lensCol =
        accessory === 4
          ? 'rgba(15,23,42,0.88)'
          : accessory === 6
            ? 'rgba(250,204,21,0.48)'
            : accessory === 10
              ? 'rgba(180,83,9,0.74)'
              : accessory === 13
                ? '#22d3ee'
                : 'rgba(56,189,248,0.36)';
      if (accessory === 13) {
        els.push(px(20, 26, 24, 5, frameCol, 'acc_vis_o'));
        els.push(px(21, 27, 22, 3, lensCol, 'acc_vis_l'));
        els.push(px(23, 27, 7, 1, '#e0f2fe', 'acc_vis_s'));
        els.push(px(24, 28, 3, 1, '#ffffff', 'acc_vis_s2'));
      } else {
        els.push(px(20, 26, 8, 5, frameCol, 'acc_gl1'));
        els.push(px(36, 26, 8, 5, frameCol, 'acc_gl2'));
        els.push(px(28, 27, 8, 1, frameCol, 'acc_glb'));
        els.push(px(21, 27, 6, 3, lensCol, 'acc_gll'));
        els.push(px(37, 27, 6, 3, lensCol, 'acc_glr'));
        // Crisp diagonal pixel lens glare
        els.push(px(22, 27, 2, 1, 'rgba(255,255,255,0.65)', 'acc_gl1_s'));
        els.push(px(38, 27, 2, 1, 'rgba(255,255,255,0.65)', 'acc_gl2_s'));
      }
    } else if (accessory === 5 || accessory === 9 || accessory === 11) {
      const studCol = accessory === 11 ? '#e0f2fe' : '#fde047';
      els.push(px(17, 33, 2, accessory === 9 ? 3 : 2, studCol, 'acc_ear_l'));
      els.push(px(17, 33, 1, 1, '#ffffff', 'acc_ear_lh'));
      if (accessory === 9 || accessory === 11) {
        els.push(px(45, 33, 2, accessory === 9 ? 3 : 2, studCol, 'acc_ear_r'));
        els.push(px(45, 33, 1, 1, '#ffffff', 'acc_ear_rh'));
      }
    } else if (accessory === 7) {
      els.push(px(16, 39, 6, 8, OUTLINE, 'hp_lo'));
      els.push(px(17, 40, 4, 6, '#38bdf8', 'hp_li'));
      els.push(px(18, 41, 1, 3, '#e0f2fe', 'hp_lh'));
      els.push(px(42, 39, 6, 8, OUTLINE, 'hp_ro'));
      els.push(px(43, 40, 4, 6, '#38bdf8', 'hp_ri'));
      els.push(px(44, 41, 1, 3, '#e0f2fe', 'hp_rh'));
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
      {renderBackdrop()}
      {renderBackHair()}
      {renderKit()}

      {/* Neck + Clavicle Shading + Cast Chin Shadow */}
      <rect x={25} y={39} width={14} height={9} fill={OUTLINE} />
      <rect x={26} y={40} width={12} height={8} fill={skin.base} />
      <rect x={26} y={40} width={12} height={3} fill={skin.deep} />
      <rect x={26} y={43} width={2} height={4} fill={skin.mid} />
      <rect x={36} y={43} width={2} height={4} fill={skin.mid} />
      <rect x={28} y={45} width={3} height={1} fill={skin.mid} />
      <rect x={33} y={45} width={3} height={1} fill={skin.mid} />

      {/* Ears with inner helix & shadow */}
      <rect x={16 - (faceShape === 3 ? 1 : 0)} y={27} width={5} height={8} fill={OUTLINE} />
      <rect x={17 - (faceShape === 3 ? 1 : 0)} y={28} width={3} height={6} fill={skin.mid} />
      <rect x={18 - (faceShape === 3 ? 1 : 0)} y={29} width={1} height={3} fill={skin.deep} />
      <rect x={43 + (faceShape === 3 ? 1 : 0)} y={27} width={5} height={8} fill={OUTLINE} />
      <rect x={44 + (faceShape === 3 ? 1 : 0)} y={28} width={3} height={6} fill={skin.mid} />
      <rect x={45 + (faceShape === 3 ? 1 : 0)} y={29} width={1} height={3} fill={skin.deep} />

      {/* Sculpted Face & Tapered Jaw Outline */}
      <rect x={cheekX - 1} y={16} width={cheekWidth + 2} height={20} fill={OUTLINE} />
      <rect x={cheekX + jawInset - 1} y={35} width={cheekWidth - jawInset * 2 + 2} height={5} fill={OUTLINE} />
      <rect x={chinX - 1} y={39} width={chinWidth + 2} height={5} fill={OUTLINE} />

      {/* Base Skin Tone */}
      <rect x={cheekX} y={17} width={cheekWidth} height={19} fill={skin.base} />
      <rect x={cheekX + jawInset} y={35} width={cheekWidth - jawInset * 2} height={5} fill={skin.base} />
      <rect x={chinX} y={39} width={chinWidth} height={4} fill={skin.base} />

      {/* Hue-Shifted Cel-Shading (Temples, Cheek Hollows, Chin Shadow) */}
      <rect x={cheekX} y={17} width={2} height={18} fill={skin.mid} />
      <rect x={cheekX + cheekWidth - 2} y={17} width={2} height={18} fill={skin.mid} />
      <rect x={cheekX + jawInset} y={36} width={2} height={3} fill={skin.mid} />
      <rect x={cheekX + cheekWidth - jawInset - 2} y={36} width={2} height={3} fill={skin.mid} />
      <rect x={chinX} y={40} width={chinWidth} height={2} fill={skin.mid} />
      <rect x={chinX + 1} y={42} width={chinWidth - 2} height={1} fill={skin.deep} />

      {/* Forehead, Cheekbone & Sculpted Nose Bridge */}
      <rect x={24} y={20} width={16} height={2} fill={skin.high} />
      <rect x={22} y={32} width={4} height={2} fill={skin.high} />
      <rect x={38} y={32} width={4} height={2} fill={skin.high} />
      <rect x={31} y={28} width={2} height={6} fill={skin.high} />
      <rect x={31} y={34} width={2} height={1} fill={skin.mid} />
      <rect x={30} y={34} width={1} height={1} fill={skin.deep} />
      <rect x={33} y={34} width={1} height={1} fill={skin.deep} />

      {renderEyesAndBrows()}
      {renderMouth()}
      {renderFacialHairAndMarkings()}
      {renderFrontHair()}
      {renderWristGear()}

      {tired && (
        <>
          <rect x={45} y={20} width={4} height={6} fill={OUTLINE} />
          <rect x={46} y={21} width={2} height={4} fill="#38bdf8" />
          <rect x={46} y={21} width={1} height={2} fill="#e0f2fe" />
        </>
      )}

      {injured && (
        <>
          <rect x={21} y={19} width={8} height={4} fill={OUTLINE} />
          <rect x={22} y={20} width={6} height={2} fill="#f8fafc" />
          <rect x={24} y={20} width={2} height={2} fill="#e2e8f0" />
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
