import type { ReactNode } from 'react';
import { EYE_COLORS, HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type {
  AppearanceConfig,
  Club,
  ClubCrestConfig,
  ClubKitPattern,
  Nation,
  PortraitExpression,
} from '../engine/types';

export const APPEARANCE_LIMITS = {
  faceShape: 5,
  skinTone: SKIN_PALETTES.length,
  hairStyle: 18,
  hairColor: HAIR_PALETTES.length,
  facialHair: 8,
  eyebrowStyle: 6,
  eyeShape: 6,
  eyeColor: EYE_COLORS.length,
  marking: 6,
  accessory: 6,
  kitStyle: 6,
} as const;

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
  return (kitStyle ?? 0) % APPEARANCE_LIMITS.kitStyle;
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
  size?: number;
  goldFrame?: boolean;
  className?: string;
};

const OUTLINE = '#090e1c';

function px(x: number, y: number, w: number, h: number, fill: string, key: string): ReactNode {
  return <rect key={key} x={x} y={y} width={w} height={h} fill={fill} />;
}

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
  size = 96,
  goldFrame = true,
  className = '',
}: PixelPortraitProps) {
  const skin = SKIN_PALETTES[(appearance.skinTone ?? 0) % SKIN_PALETTES.length]!;
  const hair = HAIR_PALETTES[(appearance.hairColor ?? 0) % HAIR_PALETTES.length]!;
  const eyeColor = EYE_COLORS[(appearance.eyeColor ?? 0) % EYE_COLORS.length]!;

  const faceShape = (appearance.faceShape ?? 0) % APPEARANCE_LIMITS.faceShape;
  const hairStyle = (appearance.hairStyle ?? 0) % APPEARANCE_LIMITS.hairStyle;
  const facialHair = (appearance.facialHair ?? 0) % APPEARANCE_LIMITS.facialHair;
  const browStyle = (appearance.eyebrowStyle ?? 0) % APPEARANCE_LIMITS.eyebrowStyle;
  const eyeShape = (appearance.eyeShape ?? 0) % APPEARANCE_LIMITS.eyeShape;
  const marking = (appearance.marking ?? 0) % APPEARANCE_LIMITS.marking;
  const accessory = (appearance.accessory ?? 0) % APPEARANCE_LIMITS.accessory;
  const kitStyle = resolveKitPatternIndex(appearance.kitStyle, kitPattern);

  const effectiveMood: PortraitExpression = injured
    ? 'injured'
    : tired
      ? 'exhausted'
      : mood;

  // Crisp 64x64 Etheria Hue-Shifted Face Proportions
  const jawInset = faceShape === 1 ? 2 : faceShape === 4 ? 3 : 1;
  const cheekWidth = faceShape === 3 ? 26 : faceShape === 4 ? 22 : 24;
  const cheekX = Math.floor((64 - cheekWidth) / 2);

  const renderBackHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    if (hairStyle === 3 || hairStyle === 10 || hairStyle === 15 || hairStyle === 16) {
      els.push(px(14, 15, 36, 30, OUTLINE, 'bh_o'));
      els.push(px(15, 16, 34, 28, hair.shadow, 'bh_s'));
      els.push(px(17, 17, 30, 24, hair.base, 'bh_b'));
      els.push(px(18, 22, 4, 12, hair.high, 'bh_hl'));
      els.push(px(42, 22, 4, 12, hair.high, 'bh_hr'));
      if (hairStyle === 10) {
        els.push(px(14, 41, 4, 7, hair.shadow, 'bh_w1'));
        els.push(px(46, 41, 4, 7, hair.shadow, 'bh_w2'));
      }
    } else if (hairStyle === 7) {
      // High Ponytail
      els.push(px(39, 7, 11, 16, OUTLINE, 'pt_o'));
      els.push(px(40, 8, 9, 14, hair.shadow, 'pt_s'));
      els.push(px(41, 9, 6, 11, hair.base, 'pt_b'));
      els.push(px(42, 10, 3, 5, hair.high, 'pt_h'));
    } else if (hairStyle === 8) {
      // Twin Braids
      els.push(px(14, 24, 6, 23, OUTLINE, 'tb_o1'));
      els.push(px(44, 24, 6, 23, OUTLINE, 'tb_o2'));
      els.push(px(15, 25, 4, 21, hair.base, 'tb_b1'));
      els.push(px(45, 25, 4, 21, hair.base, 'tb_b2'));
      els.push(px(15, 29, 3, 2, hair.high, 'tb_h1'));
      els.push(px(46, 29, 3, 2, hair.high, 'tb_h2'));
      els.push(px(15, 36, 3, 2, hair.high, 'tb_h3'));
      els.push(px(46, 36, 3, 2, hair.high, 'tb_h4'));
    } else if (hairStyle === 9) {
      // Curly Afro silhouette
      els.push(px(12, 5, 40, 26, OUTLINE, 'af_o'));
      els.push(px(13, 6, 38, 24, hair.shadow, 'af_s'));
      els.push(px(15, 8, 34, 20, hair.base, 'af_b'));
      els.push(px(19, 9, 16, 4, hair.high, 'af_h'));
    } else if (hairStyle === 12) {
      // Retro Mullet back tail
      els.push(px(17, 29, 30, 18, OUTLINE, 'ml_o'));
      els.push(px(18, 30, 28, 16, hair.shadow, 'ml_s'));
      els.push(px(20, 32, 24, 12, hair.base, 'ml_b'));
    }
    return els;
  };

  const renderKit = (): ReactNode[] => {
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

    if (browStyle === 0) {
      els.push(px(lx - 1, ey - 4, 6, 2, browColor, 'br_l1'));
      els.push(px(lx + 3, ey - 3, 2, 1, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r1'));
      els.push(px(rx, ey - 3, 2, 1, browColor, 'br_r2'));
    } else if (browStyle === 1) {
      els.push(px(lx - 1, ey - 4, 6, 2, browColor, 'br_l'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r'));
    } else if (browStyle === 2) {
      els.push(px(lx - 1, ey - 4, 2, 1, browColor, 'br_l1'));
      els.push(px(lx + 1, ey - 5, 4, 2, browColor, 'br_l2'));
      els.push(px(rx, ey - 5, 4, 2, browColor, 'br_r1'));
      els.push(px(rx + 4, ey - 4, 2, 1, browColor, 'br_r2'));
    } else if (browStyle === 3) {
      els.push(px(lx - 1, ey - 4, 2, 2, browColor, 'br_l1'));
      els.push(px(lx + 3, ey - 4, 2, 2, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 6, 2, browColor, 'br_r'));
    } else {
      els.push(px(lx - 1, ey - 4, 6, 1, browColor, 'br_l'));
      els.push(px(rx, ey - 4, 6, 1, browColor, 'br_r'));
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
      const eyeH = eyeShape === 2 ? 3 : 4;
      els.push(px(lx - 1, ey - 1, 7, 1, OUTLINE, 'el_top'));
      els.push(px(rx - 1, ey - 1, 7, 1, OUTLINE, 'er_top'));
      if (eyeShape === 1) {
        els.push(px(lx - 2, ey, 1, 1, OUTLINE, 'el_wing'));
        els.push(px(rx + 6, ey, 1, 1, OUTLINE, 'er_wing'));
      }
      // Sclera
      els.push(px(lx, ey, 5, eyeH, '#f8fafc', 'el_sc'));
      els.push(px(rx, ey, 5, eyeH, '#f8fafc', 'er_sc'));
      // Iris
      els.push(px(lx + 1, ey, 3, eyeH, eyeColor, 'el_ir'));
      els.push(px(rx + 1, ey, 3, eyeH, eyeColor, 'er_ir'));
      // Pupil
      els.push(px(lx + 2, ey + 1, 1, 2, OUTLINE, 'el_pu'));
      els.push(px(rx + 2, ey + 1, 1, 2, OUTLINE, 'er_pu'));
      // Dual Specular Catchlights
      els.push(px(lx + 3, ey, 1, 1, '#ffffff', 'el_sp1'));
      els.push(px(rx + 3, ey, 1, 1, '#ffffff', 'er_sp1'));
      els.push(px(lx + 1, ey + eyeH - 1, 1, 1, 'rgba(255,255,255,0.6)', 'el_sp2'));
      els.push(px(rx + 1, ey + eyeH - 1, 1, 1, 'rgba(255,255,255,0.6)', 'er_sp2'));
      // Lower eyelid rim
      els.push(px(lx, ey + eyeH, 5, 1, skin.mid, 'el_low'));
      els.push(px(rx, ey + eyeH, 5, 1, skin.mid, 'er_low'));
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
    } else if (effectiveMood === 'confident') {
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
    } else {
      els.push(px(28, 38, 8, 1, '#7c2d12', 'm_n1'));
      els.push(px(30, 40, 4, 1, skin.mid, 'm_n2'));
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

    if (hairStyle === 5) {
      els.push(px(18, 13, 28, 6, OUTLINE, 'bz_o'));
      els.push(px(19, 14, 26, 5, hair.base, 'bz_b'));
      els.push(px(22, 15, 14, 2, hair.high, 'bz_h'));
      return els;
    }

    els.push(px(17, 11, 30, 9, OUTLINE, 'hc_o'));
    els.push(px(18, 12, 28, 8, hair.base, 'hc_b'));
    els.push(px(21, 13, 18, 3, hair.high, 'hc_h'));
    els.push(px(18, 18, 28, 2, hair.shadow, 'hc_s'));

    if (hairStyle === 0 || hairStyle === 1) {
      els.push(px(17, 17, 4, 9, hair.base, 'hs1_l'));
      els.push(px(43, 17, 4, 9, hair.base, 'hs1_r'));
      els.push(px(21, 17, 14, 4, hair.base, 'hs1_b1'));
      els.push(px(24, 19, 8, 2, hair.high, 'hs1_b2'));
      if (hairStyle === 1) {
        els.push(px(29, 9, 12, 4, hair.base, 'hs1_sw'));
        els.push(px(32, 10, 7, 2, hair.high, 'hs1_swh'));
      }
    } else if (hairStyle === 2 || hairStyle === 15) {
      els.push(px(16, 9, 6, 5, OUTLINE, 'sp_o1'));
      els.push(px(25, 7, 7, 5, OUTLINE, 'sp_o2'));
      els.push(px(36, 8, 8, 5, OUTLINE, 'sp_o3'));
      els.push(px(17, 10, 5, 5, hair.base, 'sp_1'));
      els.push(px(26, 8, 6, 5, hair.base, 'sp_2'));
      els.push(px(36, 9, 7, 5, hair.base, 'sp_3'));
      els.push(px(28, 9, 3, 2, hair.high, 'sp_h'));
      els.push(px(17, 18, 4, 12, hair.shadow, 'sp_sl'));
      els.push(px(43, 18, 4, 12, hair.shadow, 'sp_sr'));
      els.push(px(21, 18, 4, 6, hair.base, 'sp_f1'));
      els.push(px(29, 18, 4, 6, hair.base, 'sp_f2'));
      els.push(px(37, 18, 4, 6, hair.base, 'sp_f3'));
    } else if (hairStyle === 4 || hairStyle === 13) {
      els.push(px(20, 7, 24, 7, OUTLINE, 'pm_o'));
      els.push(px(21, 8, 22, 6, hair.base, 'pm_b'));
      els.push(px(24, 9, 15, 3, hair.high, 'pm_h'));
      els.push(px(17, 17, 3, 8, hair.shadow, 'pm_sl'));
      els.push(px(44, 17, 3, 8, hair.shadow, 'pm_sr'));
    } else if (hairStyle === 6 || hairStyle === 16) {
      els.push(px(17, 16, 12, 8, hair.base, 'cm_l'));
      els.push(px(35, 16, 12, 8, hair.base, 'cm_r'));
      els.push(px(20, 18, 5, 2, hair.high, 'cm_hl'));
      els.push(px(39, 18, 5, 2, hair.high, 'cm_hr'));
    } else if (hairStyle === 14) {
      els.push(px(27, 4, 10, 8, OUTLINE, 'tk_o'));
      els.push(px(28, 5, 8, 6, hair.base, 'tk_b'));
      els.push(px(30, 6, 4, 2, hair.high, 'tk_h'));
    } else if (hairStyle === 11) {
      els.push(px(17, 17, 4, 9, hair.base, 'hb_l'));
      els.push(px(43, 17, 4, 9, hair.base, 'hb_r'));
      els.push(px(18, 17, 28, 3, kitAccent, 'hb_band'));
    } else {
      els.push(px(20, 16, 24, 5, hair.base, 'uc_f'));
      els.push(px(23, 17, 16, 2, hair.high, 'uc_h'));
    }

    return els;
  };

  const renderFacialHairAndMarkings = (): ReactNode[] => {
    const els: ReactNode[] = [];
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
    } else if (facialHair >= 5) {
      els.push(px(20, 33, 4, 10, hair.shadow, 'fh_fb1'));
      els.push(px(40, 33, 4, 10, hair.shadow, 'fh_fb2'));
      els.push(px(23, 40, 18, 5, hair.base, 'fh_fb3'));
      els.push(px(27, 36, 10, 2, hair.shadow, 'fh_fb4'));
    }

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
    }

    if (accessory === 1) {
      els.push(px(18, 17, 28, 3, kitPrimary, 'acc_hb1'));
      els.push(px(29, 17, 6, 3, kitAccent, 'acc_hb2'));
    } else if (accessory === 3) {
      els.push(px(20, 26, 8, 5, OUTLINE, 'acc_gl1'));
      els.push(px(36, 26, 8, 5, OUTLINE, 'acc_gl2'));
      els.push(px(28, 27, 8, 1, OUTLINE, 'acc_glb'));
      els.push(px(21, 27, 6, 3, 'rgba(56,189,248,0.34)', 'acc_gll'));
      els.push(px(37, 27, 6, 3, 'rgba(56,189,248,0.34)', 'acc_glr'));
    } else if (accessory === 5) {
      els.push(px(17, 33, 2, 2, '#fde047', 'acc_stud'));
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
      {/* Stadium Light Rays */}
      <rect x={4} y={4} width={12} height={8} fill="#38bdf8" opacity={0.14} />
      <rect x={48} y={4} width={12} height={8} fill="#fbbf24" opacity={0.14} />
      {/* Floodlight Bokeh & Starlight Sparkles */}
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

      {/* Ears with 1px Outline & Inner Hue-Shifted Shadow */}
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

      {/* Warm Cheekbone, Rim Light & Nose Bridge Highlights */}
      <rect x={22} y={32} width={4} height={2} fill={skin.high} />
      <rect x={38} y={32} width={4} height={2} fill={skin.high} />
      <rect x={31} y={29} width={2} height={6} fill={skin.high} />
      <rect x={31} y={35} width={2} height={1} fill={skin.mid} />

      {renderEyesAndBrows()}
      {renderMouth()}
      {renderFacialHairAndMarkings()}
      {renderFrontHair()}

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

import { ClubCrestRenderer, resolveHeraldicCrest } from './clubCrestRenderer';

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

