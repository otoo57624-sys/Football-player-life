import type { ReactNode } from 'react';
import { EYE_COLORS, HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type { AppearanceConfig, Nation, PortraitExpression } from '../engine/types';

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

type PixelPortraitProps = {
  appearance: AppearanceConfig;
  kitPrimary?: string;
  kitSecondary?: string;
  kitAccent?: string;
  injured?: boolean;
  tired?: boolean;
  captain?: boolean;
  mood?: PortraitExpression;
  size?: number;
  goldFrame?: boolean;
  className?: string;
};

const OUTLINE = '#0b0e16';

function px(x: number, y: number, w: number, h: number, fill: string, key: string): ReactNode {
  return <rect key={key} x={x} y={y} width={w} height={h} fill={fill} />;
}

export function PixelPortrait({
  appearance,
  kitPrimary = '#2563eb',
  kitSecondary = '#f8fafc',
  kitAccent = '#facc15',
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
  const kitStyle = (appearance.kitStyle ?? 0) % APPEARANCE_LIMITS.kitStyle;

  const effectiveMood: PortraitExpression = injured
    ? 'injured'
    : tired
      ? 'exhausted'
      : mood;

  // Jaw geometry adjustments by faceShape
  const jawInset = faceShape === 1 ? 1 : faceShape === 4 ? 2 : 0;
  const cheekWidth = faceShape === 3 ? 20 : faceShape === 4 ? 16 : 18;
  const cheekX = Math.floor((48 - cheekWidth) / 2);

  const renderBackHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    // Long flowing back hair styles (3, 7, 10, 14, 15, 16)
    if (hairStyle === 3 || hairStyle === 10 || hairStyle === 15 || hairStyle === 16) {
      els.push(px(11, 11, 26, 23, OUTLINE, 'bh_o'));
      els.push(px(12, 12, 24, 21, hair.shadow, 'bh_s'));
      els.push(px(13, 13, 22, 18, hair.base, 'bh_b'));
      if (hairStyle === 10) {
        // Wavy tips
        els.push(px(11, 30, 3, 5, hair.shadow, 'bh_w1'));
        els.push(px(34, 30, 3, 5, hair.shadow, 'bh_w2'));
      }
    } else if (hairStyle === 7) {
      // High Ponytail
      els.push(px(29, 5, 8, 12, OUTLINE, 'pt_o'));
      els.push(px(30, 6, 6, 10, hair.shadow, 'pt_s'));
      els.push(px(31, 7, 4, 8, hair.base, 'pt_b'));
      els.push(px(32, 8, 2, 3, hair.high, 'pt_h'));
    } else if (hairStyle === 8) {
      // Twin Braids
      els.push(px(11, 18, 4, 17, OUTLINE, 'tb_o1'));
      els.push(px(33, 18, 4, 17, OUTLINE, 'tb_o2'));
      els.push(px(12, 19, 2, 15, hair.base, 'tb_b1'));
      els.push(px(34, 19, 2, 15, hair.base, 'tb_b2'));
      els.push(px(12, 22, 2, 1, hair.high, 'tb_h1'));
      els.push(px(34, 22, 2, 1, hair.high, 'tb_h2'));
      els.push(px(12, 27, 2, 1, hair.high, 'tb_h3'));
      els.push(px(34, 27, 2, 1, hair.high, 'tb_h4'));
    } else if (hairStyle === 9) {
      // Curly Afro silhouette
      els.push(px(9, 4, 30, 20, OUTLINE, 'af_o'));
      els.push(px(10, 5, 28, 18, hair.shadow, 'af_s'));
      els.push(px(11, 6, 26, 16, hair.base, 'af_b'));
    } else if (hairStyle === 12) {
      // Retro Mullet back tail
      els.push(px(13, 22, 22, 13, OUTLINE, 'ml_o'));
      els.push(px(14, 23, 20, 11, hair.shadow, 'ml_s'));
    }
    return els;
  };

  const renderKit = (): ReactNode[] => {
    const els: ReactNode[] = [];
    // Shoulders & torso outline
    els.push(px(7, 34, 34, 14, OUTLINE, 'kit_o1'));
    els.push(px(9, 32, 30, 4, OUTLINE, 'kit_o2'));

    if (kitStyle === 5) {
      // Off-pitch Formal Blazer + Dress Shirt + Tie
      els.push(px(8, 35, 32, 13, '#1e293b', 'suit_b'));
      els.push(px(10, 33, 28, 3, '#334155', 'suit_sh'));
      els.push(px(19, 34, 10, 14, '#f8fafc', 'shirt'));
      els.push(px(23, 35, 2, 13, kitPrimary, 'tie'));
      els.push(px(17, 35, 2, 8, '#0f172a', 'lapel_l'));
      els.push(px(29, 35, 2, 8, '#0f172a', 'lapel_r'));
    } else {
      // Base jersey
      els.push(px(8, 35, 32, 13, kitPrimary, 'kit_base'));
      els.push(px(10, 33, 28, 3, kitPrimary, 'kit_top'));
      // Shoulder shadows
      els.push(px(8, 40, 3, 8, 'rgba(0,0,0,0.22)', 'kit_sh_l'));
      els.push(px(37, 40, 3, 8, 'rgba(0,0,0,0.22)', 'kit_sh_r'));

      if (kitStyle === 1) {
        // Center vertical stripe
        els.push(px(20, 34, 8, 14, kitSecondary, 'ks_v'));
      } else if (kitStyle === 2) {
        // Halved bicolor
        els.push(px(24, 34, 16, 14, kitSecondary, 'ks_half'));
      } else if (kitStyle === 3) {
        // Horizontal hoops
        els.push(px(8, 38, 32, 3, kitSecondary, 'ks_h1'));
        els.push(px(8, 44, 32, 3, kitSecondary, 'ks_h2'));
      } else if (kitStyle === 4) {
        // Diagonal sash
        for (let i = 0; i < 12; i++) {
          els.push(px(12 + i * 2, 34 + i, 5, 2, kitSecondary, `ks_sash_${i}`));
        }
      }

      // Collar & trim
      els.push(px(17, 33, 14, 4, OUTLINE, 'col_o'));
      els.push(px(18, 34, 12, 3, kitAccent, 'col_a'));
      els.push(px(19, 34, 10, 2, skin.deep, 'col_in'));

      // Club crest emblem on left chest
      els.push(px(29, 38, 6, 7, OUTLINE, 'cr_o'));
      els.push(px(30, 39, 4, 5, kitAccent, 'cr_f'));
      els.push(px(31, 40, 2, 3, kitSecondary, 'cr_i'));
    }

    // Captain Armband (if captain or accessory === 2)
    if (captain || accessory === 2) {
      els.push(px(7, 41, 4, 4, OUTLINE, 'cap_o'));
      els.push(px(8, 42, 3, 2, '#facc15', 'cap_g'));
    }

    return els;
  };

  const renderEyesAndBrows = (): ReactNode[] => {
    const els: ReactNode[] = [];
    const lx = 17;
    const rx = 27;
    const ey = 21;

    // Eyebrows
    const browColor = hair.shadow;
    if (browStyle === 0) {
      // Determined angled
      els.push(px(lx - 1, ey - 3, 5, 1, browColor, 'br_l1'));
      els.push(px(lx + 2, ey - 2, 2, 1, browColor, 'br_l2'));
      els.push(px(rx, ey - 3, 5, 1, browColor, 'br_r1'));
      els.push(px(rx, ey - 2, 2, 1, browColor, 'br_r2'));
    } else if (browStyle === 1) {
      // Thick bold
      els.push(px(lx - 1, ey - 3, 5, 2, browColor, 'br_l'));
      els.push(px(rx, ey - 3, 5, 2, browColor, 'br_r'));
    } else if (browStyle === 2) {
      // Arched confident
      els.push(px(lx - 1, ey - 3, 2, 1, browColor, 'br_l1'));
      els.push(px(lx + 1, ey - 4, 3, 1, browColor, 'br_l2'));
      els.push(px(rx, ey - 4, 3, 1, browColor, 'br_r1'));
      els.push(px(rx + 3, ey - 3, 2, 1, browColor, 'br_r2'));
    } else if (browStyle === 3) {
      // Scar-split brow
      els.push(px(lx - 1, ey - 3, 2, 1, browColor, 'br_l1'));
      els.push(px(lx + 2, ey - 3, 2, 1, browColor, 'br_l2'));
      els.push(px(rx, ey - 3, 5, 1, browColor, 'br_r'));
    } else {
      // Calm straight
      els.push(px(lx - 1, ey - 3, 5, 1, browColor, 'br_l'));
      els.push(px(rx, ey - 3, 5, 1, browColor, 'br_r'));
    }

    // Eyes (Upper lash, sclera, iris, pupil, specular highlight)
    if (effectiveMood === 'exhausted') {
      // Half-lidded tired eyes + under-eye bags
      els.push(px(lx, ey, 4, 1, OUTLINE, 'el_lash'));
      els.push(px(rx, ey, 4, 1, OUTLINE, 'er_lash'));
      els.push(px(lx, ey + 1, 4, 2, '#f8fafc', 'el_sc'));
      els.push(px(rx, ey + 1, 4, 2, '#f8fafc', 'er_sc'));
      els.push(px(lx + 1, ey + 1, 2, 2, eyeColor, 'el_ir'));
      els.push(px(rx + 1, ey + 1, 2, 2, eyeColor, 'er_ir'));
      els.push(px(lx, ey + 3, 4, 1, skin.deep, 'el_bag'));
      els.push(px(rx, ey + 3, 4, 1, skin.deep, 'er_bag'));
    } else {
      const eyeH = eyeShape === 2 ? 2 : 3;
      // Upper lash line
      els.push(px(lx - 1, ey - 1, 5, 1, OUTLINE, 'el_top'));
      els.push(px(rx, ey - 1, 5, 1, OUTLINE, 'er_top'));
      if (eyeShape === 1) {
        // Winged lash corner
        els.push(px(lx - 1, ey, 1, 1, OUTLINE, 'el_wing'));
        els.push(px(rx + 4, ey, 1, 1, OUTLINE, 'er_wing'));
      }
      // Sclera
      els.push(px(lx, ey, 4, eyeH, '#f8fafc', 'el_sc'));
      els.push(px(rx, ey, 4, eyeH, '#f8fafc', 'er_sc'));
      // Iris
      els.push(px(lx + 1, ey, 2, eyeH, eyeColor, 'el_ir'));
      els.push(px(rx + 1, ey, 2, eyeH, eyeColor, 'er_ir'));
      // Pupil
      els.push(px(lx + 1, ey + (eyeH > 2 ? 1 : 0), 1, 1, OUTLINE, 'el_pu'));
      els.push(px(rx + 1, ey + (eyeH > 2 ? 1 : 0), 1, 1, OUTLINE, 'er_pu'));
      // Specular catchlight
      els.push(px(lx + 2, ey, 1, 1, '#ffffff', 'el_sp'));
      els.push(px(rx + 2, ey, 1, 1, '#ffffff', 'er_sp'));
      // Lower lash subtle tint
      els.push(px(lx, ey + eyeH, 4, 1, skin.mid, 'el_low'));
      els.push(px(rx, ey + eyeH, 4, 1, skin.mid, 'er_low'));
    }

    return els;
  };

  const renderMouth = (): ReactNode[] => {
    const els: ReactNode[] = [];
    if (effectiveMood === 'happy' || effectiveMood === 'cheerful') {
      els.push(px(21, 29, 6, 1, '#7f1d1d', 'm_c1'));
      els.push(px(22, 30, 4, 1, '#f8fafc', 'm_c2'));
      els.push(px(20, 28, 1, 1, skin.mid, 'm_d1'));
      els.push(px(27, 28, 1, 1, skin.mid, 'm_d2'));
    } else if (effectiveMood === 'confident') {
      els.push(px(21, 29, 5, 1, '#7c2d12', 'm_sm1'));
      els.push(px(26, 28, 2, 1, '#7c2d12', 'm_sm2'));
      els.push(px(23, 30, 2, 1, skin.mid, 'm_sm3'));
    } else if (effectiveMood === 'fierce') {
      els.push(px(21, 29, 6, 2, '#7f1d1d', 'm_f1'));
      els.push(px(22, 29, 4, 1, '#f8fafc', 'm_f2'));
    } else if (effectiveMood === 'tense' || effectiveMood === 'injured' || effectiveMood === 'exhausted') {
      els.push(px(21, 30, 6, 1, '#7c2d12', 'm_t1'));
      els.push(px(20, 31, 1, 1, '#7c2d12', 'm_t2'));
      els.push(px(27, 31, 1, 1, '#7c2d12', 'm_t3'));
    } else {
      // Determined / Stoic / Neutral
      els.push(px(21, 29, 6, 1, '#7c2d12', 'm_n1'));
      els.push(px(22, 30, 4, 1, skin.mid, 'm_n2'));
    }
    return els;
  };

  const renderFrontHair = (): ReactNode[] => {
    const els: ReactNode[] = [];
    if (hairStyle === 17) {
      // Clean Shaved / Bald (just subtle scalp shine)
      els.push(px(19, 12, 4, 1, skin.high, 'bald_h1'));
      els.push(px(20, 13, 2, 1, skin.high, 'bald_h2'));
      return els;
    }

    if (hairStyle === 5) {
      // Buzz cut
      els.push(px(14, 10, 20, 4, OUTLINE, 'bz_o'));
      els.push(px(15, 11, 18, 3, hair.base, 'bz_b'));
      els.push(px(17, 11, 10, 1, hair.high, 'bz_h'));
      return els;
    }

    // Crown cap with outline & 3-tone cel shading
    els.push(px(13, 8, 22, 7, OUTLINE, 'hc_o'));
    els.push(px(14, 9, 20, 6, hair.base, 'hc_b'));
    els.push(px(16, 10, 14, 2, hair.high, 'hc_h'));
    els.push(px(14, 13, 20, 2, hair.shadow, 'hc_s'));

    if (hairStyle === 0 || hairStyle === 1) {
      // Classic Taper / Swept Side-Part
      els.push(px(13, 13, 3, 7, hair.base, 'hs1_l'));
      els.push(px(32, 13, 3, 7, hair.base, 'hs1_r'));
      els.push(px(16, 13, 10, 3, hair.base, 'hs1_b1'));
      els.push(px(18, 15, 6, 2, hair.high, 'hs1_b2'));
      if (hairStyle === 1) {
        els.push(px(22, 7, 9, 3, hair.base, 'hs1_sw'));
        els.push(px(24, 8, 5, 1, hair.high, 'hs1_swh'));
      }
    } else if (hairStyle === 2 || hairStyle === 15) {
      // Spiky Anime Hero / Wolf Cut
      els.push(px(12, 7, 4, 4, OUTLINE, 'sp_o1'));
      els.push(px(19, 5, 5, 4, OUTLINE, 'sp_o2'));
      els.push(px(27, 6, 6, 4, OUTLINE, 'sp_o3'));
      els.push(px(13, 8, 4, 4, hair.base, 'sp_1'));
      els.push(px(20, 6, 4, 4, hair.base, 'sp_2'));
      els.push(px(27, 7, 5, 4, hair.base, 'sp_3'));
      els.push(px(21, 7, 2, 2, hair.high, 'sp_h'));
      els.push(px(13, 14, 3, 9, hair.shadow, 'sp_sl'));
      els.push(px(32, 14, 3, 9, hair.shadow, 'sp_sr'));
      els.push(px(16, 14, 3, 4, hair.base, 'sp_f1'));
      els.push(px(22, 14, 3, 4, hair.base, 'sp_f2'));
      els.push(px(28, 14, 3, 4, hair.base, 'sp_f3'));
    } else if (hairStyle === 4 || hairStyle === 13) {
      // Pompadour / Curly Fringe
      els.push(px(15, 5, 18, 5, OUTLINE, 'pm_o'));
      els.push(px(16, 6, 16, 5, hair.base, 'pm_b'));
      els.push(px(18, 7, 11, 2, hair.high, 'pm_h'));
      els.push(px(13, 13, 2, 6, hair.shadow, 'pm_sl'));
      els.push(px(33, 13, 2, 6, hair.shadow, 'pm_sr'));
    } else if (hairStyle === 6 || hairStyle === 16) {
      // Curtained Middle-Part / Flowing
      els.push(px(13, 12, 9, 6, hair.base, 'cm_l'));
      els.push(px(26, 12, 9, 6, hair.base, 'cm_r'));
      els.push(px(15, 13, 4, 2, hair.high, 'cm_hl'));
      els.push(px(29, 13, 4, 2, hair.high, 'cm_hr'));
    } else if (hairStyle === 14) {
      // Top Knot Bun
      els.push(px(20, 3, 8, 6, OUTLINE, 'tk_o'));
      els.push(px(21, 4, 6, 4, hair.base, 'tk_b'));
      els.push(px(22, 5, 3, 2, hair.high, 'tk_h'));
    } else if (hairStyle === 11) {
      // Headband Flow
      els.push(px(13, 13, 3, 7, hair.base, 'hb_l'));
      els.push(px(32, 13, 3, 7, hair.base, 'hb_r'));
      els.push(px(14, 13, 20, 2, kitAccent, 'hb_band'));
    } else {
      // Undercut / Tousled Crop
      els.push(px(15, 12, 18, 4, hair.base, 'uc_f'));
      els.push(px(17, 13, 12, 1, hair.high, 'uc_h'));
    }

    return els;
  };

  const renderFacialHairAndMarkings = (): ReactNode[] => {
    const els: ReactNode[] = [];
    // Facial Hair
    if (facialHair === 1) {
      // Light stubble
      els.push(px(18, 30, 12, 3, 'rgba(15,23,42,0.22)', 'fh_st'));
    } else if (facialHair === 2) {
      // Mustache
      els.push(px(20, 27, 8, 2, hair.shadow, 'fh_ms'));
    } else if (facialHair === 3) {
      // Goatee
      els.push(px(20, 27, 8, 1, hair.shadow, 'fh_gt1'));
      els.push(px(21, 31, 6, 3, hair.shadow, 'fh_gt2'));
    } else if (facialHair === 4) {
      // Chinstrap
      els.push(px(15, 26, 2, 6, hair.shadow, 'fh_cs1'));
      els.push(px(31, 26, 2, 6, hair.shadow, 'fh_cs2'));
      els.push(px(17, 31, 14, 2, hair.shadow, 'fh_cs3'));
    } else if (facialHair >= 5) {
      // Full Beard
      els.push(px(15, 25, 3, 7, hair.shadow, 'fh_fb1'));
      els.push(px(30, 25, 3, 7, hair.shadow, 'fh_fb2'));
      els.push(px(17, 30, 14, 4, hair.base, 'fh_fb3'));
      els.push(px(20, 27, 8, 2, hair.shadow, 'fh_fb4'));
    }

    // Markings
    if (marking === 1) {
      // Eyebrow scar
      els.push(px(18, 16, 1, 5, '#c27a68', 'mk_sc1'));
    } else if (marking === 2) {
      // Cheek scar
      els.push(px(29, 25, 3, 1, '#c27a68', 'mk_sc2'));
      els.push(px(30, 26, 2, 1, '#a35645', 'mk_sc3'));
    } else if (marking === 3 || effectiveMood === 'injured') {
      // Cheek / Forehead plaster bandage
      els.push(px(28, 24, 5, 3, OUTLINE, 'mk_bd_o'));
      els.push(px(29, 25, 3, 1, '#fef3c7', 'mk_bd_i'));
    } else if (marking === 4) {
      // Athletic under-eye black streaks
      els.push(px(17, 24, 4, 1, '#1e293b', 'mk_eb1'));
      els.push(px(27, 24, 4, 1, '#1e293b', 'mk_eb2'));
    } else if (marking === 5) {
      // Freckles
      els.push(px(17, 25, 1, 1, skin.deep, 'mk_fr1'));
      els.push(px(19, 26, 1, 1, skin.deep, 'mk_fr2'));
      els.push(px(29, 25, 1, 1, skin.deep, 'mk_fr3'));
      els.push(px(31, 26, 1, 1, skin.deep, 'mk_fr4'));
    }

    // Accessories
    if (accessory === 1) {
      // Athletic Headband
      els.push(px(14, 13, 20, 2, kitPrimary, 'acc_hb1'));
      els.push(px(22, 13, 4, 2, kitAccent, 'acc_hb2'));
    } else if (accessory === 3) {
      // Crisp pixel sports glasses
      els.push(px(15, 19, 6, 4, OUTLINE, 'acc_gl1'));
      els.push(px(27, 19, 6, 4, OUTLINE, 'acc_gl2'));
      els.push(px(21, 20, 6, 1, OUTLINE, 'acc_glb'));
      els.push(px(16, 20, 4, 2, 'rgba(56,189,248,0.28)', 'acc_gll'));
      els.push(px(28, 20, 4, 2, 'rgba(56,189,248,0.28)', 'acc_glr'));
    } else if (accessory === 5) {
      // Gold ear stud
      els.push(px(13, 25, 1, 1, '#fde047', 'acc_stud'));
    }

    return els;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      shapeRendering="crispEdges"
      className={`pixelated shrink-0 bg-slate-950 ${
        goldFrame
          ? 'border-2 border-amber-400 shadow-[0_0_0_2px_#78350f]'
          : 'border-2 border-slate-700'
      } ${className}`}
      aria-hidden="true"
    >
      {/* Etheria Starry Stadium-Night Vignette Backdrop */}
      <rect x={0} y={0} width={48} height={48} fill="#0b1220" />
      <rect x={2} y={2} width={44} height={44} fill="#111b30" />
      <rect x={5} y={5} width={38} height={34} fill="#172540" />
      {/* Floodlight Bokeh & Starlight Sparkles */}
      <rect x={6} y={6} width={2} height={2} fill="#38bdf8" opacity={0.45} />
      <rect x={40} y={7} width={2} height={2} fill="#fde047" opacity={0.45} />
      <rect x={10} y={14} width={1} height={1} fill="#e2e8f0" opacity={0.7} />
      <rect x={37} y={16} width={1} height={1} fill="#e2e8f0" opacity={0.7} />
      <rect x={7} y={24} width={1} height={1} fill="#93c5fd" opacity={0.5} />
      <rect x={41} y={26} width={1} height={1} fill="#fde047" opacity={0.5} />

      {/* Back Hair Silhouette */}
      {renderBackHair()}

      {/* Kit / Shoulders */}
      {renderKit()}

      {/* Neck + Collarbone Shading */}
      <rect x={19} y={29} width={10} height={7} fill={OUTLINE} />
      <rect x={20} y={30} width={8} height={6} fill={skin.base} />
      <rect x={20} y={30} width={8} height={3} fill={skin.deep} />
      <rect x={21} y={34} width={2} height={1} fill={skin.mid} />
      <rect x={25} y={34} width={2} height={1} fill={skin.mid} />

      {/* Ears with 1px Outline */}
      <rect x={13 - (faceShape === 3 ? 1 : 0)} y={20} width={3} height={6} fill={OUTLINE} />
      <rect x={14 - (faceShape === 3 ? 1 : 0)} y={21} width={2} height={4} fill={skin.mid} />
      <rect x={32 + (faceShape === 3 ? 1 : 0)} y={20} width={3} height={6} fill={OUTLINE} />
      <rect x={32 + (faceShape === 3 ? 1 : 0)} y={21} width={2} height={4} fill={skin.mid} />

      {/* Face & Jaw Outline */}
      <rect x={cheekX - 1} y={12} width={cheekWidth + 2} height={16} fill={OUTLINE} />
      <rect x={cheekX + jawInset} y={27} width={cheekWidth - jawInset * 2} height={5} fill={OUTLINE} />
      <rect x={18} y={31} width={12} height={3} fill={OUTLINE} />

      {/* Base Skin Tone */}
      <rect x={cheekX} y={13} width={cheekWidth} height={15} fill={skin.base} />
      <rect x={cheekX + 1 + jawInset} y={27} width={cheekWidth - 2 - jawInset * 2} height={4} fill={skin.base} />
      <rect x={19} y={30} width={10} height={3} fill={skin.base} />

      {/* Cel-Shaded Mid & Deep Lighting */}
      <rect x={cheekX} y={13} width={2} height={14} fill={skin.mid} />
      <rect x={cheekX + cheekWidth - 2} y={13} width={2} height={14} fill={skin.mid} />
      <rect x={19} y={31} width={10} height={2} fill={skin.mid} />
      <rect x={20} y={32} width={8} height={1} fill={skin.deep} />

      {/* Cheekbone & Nose Bridge Highlights */}
      <rect x={17} y={24} width={3} height={1} fill={skin.high} />
      <rect x={28} y={24} width={3} height={1} fill={skin.high} />
      <rect x={23} y={22} width={2} height={4} fill={skin.high} />
      <rect x={23} y={26} width={2} height={1} fill={skin.mid} />

      {/* Expressive Eyes & Brows */}
      {renderEyesAndBrows()}

      {/* Mouth */}
      {renderMouth()}

      {/* Facial Hair, Markings & Accessories */}
      {renderFacialHairAndMarkings()}

      {/* Front Hair & Bangs */}
      {renderFrontHair()}

      {/* Fatigue Sweat Drops */}
      {tired && (
        <>
          <rect x={33} y={16} width={2} height={3} fill="#38bdf8" />
          <rect x={33} y={16} width={1} height={1} fill="#e0f2fe" />
        </>
      )}

      {/* Injury Forehead Bandage */}
      {injured && (
        <>
          <rect x={16} y={14} width={6} height={3} fill={OUTLINE} />
          <rect x={17} y={15} width={4} height={1} fill="#f8fafc" />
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
      className="inline-block shrink-0 border border-slate-700 pixelated"
      aria-hidden="true"
    >
      <rect x={0} y={0} width={18} height={13} fill={nation.primaryColor} />
      <rect x={0} y={4} width={18} height={5} fill={nation.secondaryColor} />
      <rect x={6} y={4} width={6} height={5} fill={nation.accentColor} />
    </svg>
  );
}
