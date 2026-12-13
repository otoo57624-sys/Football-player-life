import { useEffect, useRef, type ReactNode } from 'react';
import { I18N, enforceThaiBilateralSpacing, tr } from '../data/i18n';
import { EYE_COLORS, HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import { pixelAudio } from '../engine/audio';
import type {
  AppearanceConfig,
  Club,
  ClubKitPattern,
  HeroicCutInEvent,
  Language,
  PlayerState,
} from '../engine/types';
import { usePixelFx } from './PixelFx';
import { PixelIcon } from './PixelIcon';
import {
  APPEARANCE_LIMITS,
  PixelClubCrest,
  PixelPortrait,
  resolveKitPatternIndex,
} from './PixelPortrait';

type HeroicCutInOverlayProps = {
  event: HeroicCutInEvent;
  player: PlayerState;
  club: Club;
  language: Language;
  onComplete: () => void;
};

const OUTLINE = '#090e1c';

function r(x: number, y: number, w: number, h: number, fill: string, key: string): ReactNode {
  return <rect key={key} x={x} y={y} width={w} height={h} fill={fill} />;
}

function PixelTelstarBall({ x, y, prefix }: { x: number; y: number; prefix: string }) {
  return (
    <g>
      {r(x + 1, y, 5, 1, OUTLINE, `${prefix}_t`)}
      {r(x + 1, y + 6, 5, 1, OUTLINE, `${prefix}_b`)}
      {r(x, y + 1, 1, 5, OUTLINE, `${prefix}_l`)}
      {r(x + 6, y + 1, 1, 5, OUTLINE, `${prefix}_r`)}
      {r(x + 1, y + 1, 5, 5, '#f8fafc', `${prefix}_f`)}
      {r(x + 2, y + 1, 2, 2, '#ffffff', `${prefix}_hi`)}
      {r(x + 1, y + 4, 5, 2, '#cbd5e1', `${prefix}_sh`)}
      {r(x + 3, y + 2, 2, 2, '#0f172a', `${prefix}_p1`)}
      {r(x + 1, y + 3, 1, 1, '#1e293b', `${prefix}_p2`)}
      {r(x + 5, y + 3, 1, 1, '#1e293b', `${prefix}_p3`)}
      {r(x + 3, y + 5, 1, 1, '#1e293b', `${prefix}_p4`)}
    </g>
  );
}

type PixelHeroFigureProps = {
  x: number;
  y: number;
  appearance: AppearanceConfig;
  kitPrimary: string;
  kitSecondary: string;
  kitAccent: string;
  kitPattern?: ClubKitPattern;
  captain: boolean;
  pose: 'goal_leap' | 'assist_point' | 'save_clutch' | 'teammate_cheer';
  scale?: number;
  prefix: string;
};

/**
 * Renders a full-character expressive 16-bit pixel footballer dynamically from
 * AppearanceConfig (skin, jaw, hair, eyes, facial hair, markings, accessories) and active Club kit.
 */
function PixelHeroFigure({
  x,
  y,
  appearance,
  kitPrimary,
  kitSecondary,
  kitAccent,
  kitPattern,
  captain,
  pose,
  scale = 1,
  prefix,
}: PixelHeroFigureProps) {
  const safeMod = (val: number | undefined, len: number) => {
    const n = Number.isFinite(val) ? Math.trunc(val ?? 0) : 0;
    return ((n % len) + len) % len;
  };
  const skin = SKIN_PALETTES[safeMod(appearance.skinTone, SKIN_PALETTES.length)]!;
  const hair = HAIR_PALETTES[safeMod(appearance.hairColor, HAIR_PALETTES.length)]!;
  const hiColor = HAIR_PALETTES[safeMod(appearance.highlightColor, HAIR_PALETTES.length)]!;
  const eyeColor = EYE_COLORS[safeMod(appearance.eyeColor, EYE_COLORS.length)]!;

  const faceShape = safeMod(appearance.faceShape, APPEARANCE_LIMITS.faceShape);
  const hairStyle = safeMod(appearance.hairStyle, APPEARANCE_LIMITS.hairStyle);
  const hairHighlight = safeMod(appearance.hairHighlight, APPEARANCE_LIMITS.hairHighlight);
  const facialHair = safeMod(appearance.facialHair, APPEARANCE_LIMITS.facialHair);
  const eyeShape = safeMod(appearance.eyeShape, APPEARANCE_LIMITS.eyeShape);
  const marking = safeMod(appearance.marking, APPEARANCE_LIMITS.marking);
  const accessory = safeMod(appearance.accessory, APPEARANCE_LIMITS.accessory);
  const wristGear = safeMod(appearance.wristGear, APPEARANCE_LIMITS.wristGear);
  const kitStyle = resolveKitPatternIndex(appearance.kitStyle, kitPattern);

  const isGkSave = pose === 'save_clutch';
  const jerseyMain = isGkSave ? kitAccent : kitPrimary;
  const jerseyTrim = kitSecondary;
  const jerseyAccent = isGkSave ? kitPrimary : kitAccent;

  const headW = faceShape === 3 ? 16 : faceShape === 4 || faceShape === 7 ? 14 : 15;
  const headX = Math.floor((24 - headW) / 2);

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Ground shadow (dithered oval) */}
      {pose !== 'goal_leap' ? (
        <>
          {r(4, 48, 16, 2, 'rgba(2, 6, 23, 0.52)', `${prefix}_sh1`)}
          {r(6, 47, 12, 1, 'rgba(2, 6, 23, 0.3)', `${prefix}_sh2`)}
        </>
      ) : (
        <>
          {r(6, 51, 12, 2, 'rgba(2, 6, 23, 0.38)', `${prefix}_sh_air`)}
        </>
      )}

      {/* Back Hair Layer */}
      {(hairStyle === 3 ||
        hairStyle === 10 ||
        hairStyle === 15 ||
        hairStyle === 16 ||
        hairStyle === 26 ||
        hairStyle === 27 ||
        hairStyle === 32) && (
        <>
          {r(headX - 2, 3, headW + 4, 15, OUTLINE, `${prefix}_bho`)}
          {r(headX - 1, 4, headW + 2, 13, hair.shadow, `${prefix}_bhs`)}
          {r(headX, 5, headW, 10, hair.base, `${prefix}_bhb`)}
          {r(headX + 1, 6, 2, 7, hair.high, `${prefix}_bhh`)}
          {hairHighlight === 3 && r(headX - 1, 13, headW + 2, 3, hiColor.base, `${prefix}_bhom`)}
        </>
      )}
      {hairStyle === 7 && (
        <>
          {r(headX + headW - 2, 1, 5, 9, OUTLINE, `${prefix}_pto`)}
          {r(headX + headW - 1, 2, 3, 7, hairHighlight > 0 ? hiColor.base : hair.base, `${prefix}_ptb`)}
          {r(headX + headW, 3, 1, 4, hairHighlight > 0 ? hiColor.high : hair.high, `${prefix}_pth`)}
        </>
      )}
      {(hairStyle === 8 || hairStyle === 20 || hairStyle === 31) && (
        <>
          {r(headX - 2, 7, 3, 12, OUTLINE, `${prefix}_tbo1`)}
          {r(headX + headW - 1, 7, 3, 12, OUTLINE, `${prefix}_tbo2`)}
          {r(headX - 1, 8, 2, 10, hair.base, `${prefix}_tbb1`)}
          {r(headX + headW - 1, 8, 2, 10, hairHighlight === 5 ? hiColor.base : hair.base, `${prefix}_tbb2`)}
          {r(headX - 1, 15, 2, 2, jerseyAccent, `${prefix}_tbt1`)}
          {r(headX + headW - 1, 15, 2, 2, jerseyAccent, `${prefix}_tbt2`)}
        </>
      )}
      {(hairStyle === 9 || hairStyle === 30) && (
        <>
          {r(headX - 3, 0, headW + 6, 13, OUTLINE, `${prefix}_afo`)}
          {r(headX - 2, 1, headW + 4, 11, hair.shadow, `${prefix}_afs`)}
          {r(headX - 1, 2, headW + 2, 8, hair.base, `${prefix}_afb`)}
          {r(headX + 1, 2, headW - 4, 2, hair.high, `${prefix}_afh`)}
          {hairHighlight === 5 && r(headX + Math.floor(headW / 2), 2, Math.ceil(headW / 2) + 1, 7, hiColor.base, `${prefix}_afsp`)}
        </>
      )}
      {hairStyle === 29 && (
        <>
          {r(headX - 2, 0, 5, 5, OUTLINE, `${prefix}_dbo1`)}
          {r(headX + headW - 3, 0, 5, 5, OUTLINE, `${prefix}_dbo2`)}
          {r(headX - 1, 1, 3, 3, hair.base, `${prefix}_dbb1`)}
          {r(headX + headW - 2, 1, 3, 3, hairHighlight === 5 ? hiColor.base : hair.base, `${prefix}_dbb2`)}
        </>
      )}

      {/* Legs, Socks (with cuff stripe), & Cleated Boots */}
      {pose === 'goal_leap' ? (
        <>
          {/* Left raised bent knee */}
          {r(5, 34, 6, 9, OUTLINE, `${prefix}_ll_o`)}
          {r(6, 35, 4, 4, skin.base, `${prefix}_ll_s`)}
          {r(6, 35, 1, 4, skin.mid, `${prefix}_ll_sh`)}
          {r(6, 38, 4, 1, jerseyAccent, `${prefix}_ll_cuff`)}
          {r(6, 39, 4, 3, jerseyTrim, `${prefix}_ll_sk`)}
          {r(4, 41, 6, 4, OUTLINE, `${prefix}_bl_o`)}
          {r(5, 42, 4, 2, jerseyAccent, `${prefix}_bl_b`)}
          {r(5, 42, 2, 1, '#f8fafc', `${prefix}_bl_hi`)}
          {r(5, 44, 1, 1, '#94a3b8', `${prefix}_bl_st1`)}
          {r(8, 44, 1, 1, '#94a3b8', `${prefix}_bl_st2`)}

          {/* Right kicked-back dynamic leg */}
          {r(13, 33, 7, 8, OUTLINE, `${prefix}_rl_o`)}
          {r(14, 34, 5, 3, skin.base, `${prefix}_rl_s`)}
          {r(14, 36, 5, 1, jerseyAccent, `${prefix}_rl_cuff`)}
          {r(15, 37, 4, 2, jerseyTrim, `${prefix}_rl_sk`)}
          {r(15, 38, 5, 3, jerseyAccent, `${prefix}_br_b`)}
          {r(17, 38, 2, 1, '#f8fafc', `${prefix}_br_hi`)}
        </>
      ) : (
        <>
          {/* Left standing leg */}
          {r(6, 35, 5, 11, OUTLINE, `${prefix}_ll_o`)}
          {r(7, 36, 3, 4, skin.base, `${prefix}_ll_s`)}
          {r(7, 36, 1, 4, skin.mid, `${prefix}_ll_sh`)}
          {r(7, 40, 3, 1, jerseyAccent, `${prefix}_ll_cuff`)}
          {r(7, 41, 3, 4, jerseyTrim, `${prefix}_ll_sk`)}
          {r(5, 45, 6, 3, OUTLINE, `${prefix}_bl_o`)}
          {r(6, 46, 4, 1, jerseyAccent, `${prefix}_bl_b`)}
          {r(6, 46, 1, 1, '#ffffff', `${prefix}_bl_hi`)}
          {r(6, 47, 4, 1, '#334155', `${prefix}_bl_sole`)}

          {/* Right standing leg */}
          {r(13, 35, 5, 11, OUTLINE, `${prefix}_rl_o`)}
          {r(14, 36, 3, 4, skin.base, `${prefix}_rl_s`)}
          {r(14, 36, 1, 4, skin.mid, `${prefix}_rl_sh`)}
          {r(14, 40, 3, 1, jerseyAccent, `${prefix}_rl_cuff`)}
          {r(14, 41, 3, 4, jerseyTrim, `${prefix}_rl_sk`)}
          {r(13, 45, 6, 3, OUTLINE, `${prefix}_br_o`)}
          {r(14, 46, 4, 1, jerseyAccent, `${prefix}_br_b`)}
          {r(17, 46, 1, 1, '#ffffff', `${prefix}_br_hi`)}
          {r(14, 47, 4, 1, '#334155', `${prefix}_br_sole`)}
        </>
      )}

      {/* Shorts with hem piping & inner shadow */}
      {r(5, 30, 14, 7, OUTLINE, `${prefix}_sho`)}
      {r(6, 31, 12, 5, isGkSave ? '#0f172a' : jerseyTrim, `${prefix}_shb`)}
      {r(11, 33, 2, 3, 'rgba(9,14,28,0.35)', `${prefix}_sh_split`)}
      {r(6, 31, 12, 1, 'rgba(9,14,28,0.22)', `${prefix}_sh_top`)}
      {r(6, 35, 5, 1, jerseyAccent, `${prefix}_sht_l`)}
      {r(13, 35, 5, 1, jerseyAccent, `${prefix}_sht_r`)}

      {/* Arms (Dynamic Hero Poses with sleeves & shading) */}
      {pose === 'goal_leap' && (
        <>
          {r(1, 21, 4, 10, OUTLINE, `${prefix}_la_o`)}
          {r(2, 20, 3, 3, jerseyMain, `${prefix}_la_sl`)}
          {r(2, 23, 2, 7, skin.base, `${prefix}_la_s`)}
          {r(2, 26, 1, 4, skin.mid, `${prefix}_la_sh`)}
          {r(18, 9, 5, 13, OUTLINE, `${prefix}_ra_o`)}
          {r(18, 19, 4, 3, jerseyMain, `${prefix}_ra_sl`)}
          {r(19, 10, 3, 10, skin.base, `${prefix}_ra_s`)}
          {r(19, 12, 1, 7, skin.mid, `${prefix}_ra_sh`)}
          {wristGear > 0 && r(19, 13, 3, 2, wristGear === 5 ? '#facc15' : '#f8fafc', `${prefix}_wg_gl`)}
          {r(18, 8, 5, 4, skin.high, `${prefix}_ra_fist`)}
          {r(19, 9, 3, 1, skin.mid, `${prefix}_ra_knuck`)}
        </>
      )}
      {pose === 'assist_point' && (
        <>
          {r(1, 20, 4, 9, OUTLINE, `${prefix}_la_o`)}
          {r(2, 20, 3, 3, jerseyMain, `${prefix}_la_sl`)}
          {r(2, 23, 2, 5, skin.base, `${prefix}_la_s`)}
          {r(18, 19, 11, 5, OUTLINE, `${prefix}_ra_o`)}
          {r(18, 19, 3, 4, jerseyMain, `${prefix}_ra_sl`)}
          {r(21, 20, 7, 3, skin.base, `${prefix}_ra_s`)}
          {r(21, 22, 6, 1, skin.mid, `${prefix}_ra_sh`)}
          {r(27, 20, 2, 1, skin.high, `${prefix}_ra_pt`)}
          {wristGear > 0 && r(24, 20, 2, 3, wristGear === 5 ? '#facc15' : '#f8fafc', `${prefix}_wg_as`)}
        </>
      )}
      {pose === 'save_clutch' && (
        <>
          {r(0, 20, 5, 10, OUTLINE, `${prefix}_la_o`)}
          {r(1, 20, 4, 3, jerseyMain, `${prefix}_la_sl`)}
          {r(1, 23, 3, 6, skin.base, `${prefix}_la_s`)}
          {r(0, 25, 5, 4, '#f8fafc', `${prefix}_gk_gl_l`)}
          {r(1, 26, 3, 1, jerseyAccent, `${prefix}_gk_gl_lt`)}
          <PixelTelstarBall x={1} y={20} prefix={`${prefix}_svball`} />
          {r(18, 10, 5, 12, OUTLINE, `${prefix}_ra_o`)}
          {r(18, 19, 4, 3, jerseyMain, `${prefix}_ra_sl`)}
          {r(19, 11, 3, 9, skin.base, `${prefix}_ra_s`)}
          {r(18, 8, 5, 5, '#f8fafc', `${prefix}_gk_gl_r`)}
          {r(19, 11, 3, 1, jerseyAccent, `${prefix}_gk_gl_rt`)}
          {r(19, 9, 3, 1, '#cbd5e1', `${prefix}_gk_gl_rf`)}
        </>
      )}
      {pose === 'teammate_cheer' && (
        <>
          {r(1, 11, 4, 12, OUTLINE, `${prefix}_la_o`)}
          {r(2, 19, 3, 3, jerseyMain, `${prefix}_la_sl`)}
          {r(2, 12, 2, 8, skin.base, `${prefix}_la_s`)}
          {r(2, 11, 2, 2, skin.high, `${prefix}_la_fi`)}
          {r(19, 11, 4, 12, OUTLINE, `${prefix}_ra_o`)}
          {r(19, 19, 3, 3, jerseyMain, `${prefix}_ra_sl`)}
          {r(20, 12, 2, 8, skin.base, `${prefix}_ra_s`)}
          {r(20, 11, 2, 2, skin.high, `${prefix}_ra_fi`)}
        </>
      )}

      {/* Torso / Jersey + Cel Shading + Kit Patterns + Detailed Crest */}
      {r(4, 18, 16, 13, OUTLINE, `${prefix}_tor_o`)}
      {r(5, 19, 14, 11, jerseyMain, `${prefix}_tor_b`)}
      {r(5, 19, 14, 2, 'rgba(255,255,255,0.22)', `${prefix}_tor_sp`)}
      {r(5, 28, 14, 2, 'rgba(9,14,28,0.24)', `${prefix}_tor_bot`)}

      {kitStyle === 1 && (
        <>
          {r(7, 19, 2, 11, jerseyTrim, `${prefix}_ks1a`)}
          {r(11, 19, 2, 11, jerseyTrim, `${prefix}_ks1b`)}
          {r(15, 19, 2, 11, jerseyTrim, `${prefix}_ks1c`)}
        </>
      )}
      {kitStyle === 2 && r(12, 19, 7, 11, jerseyTrim, `${prefix}_ks2`)}
      {kitStyle === 3 && (
        <>
          {r(5, 22, 14, 2, jerseyTrim, `${prefix}_ks3a`)}
          {r(5, 26, 14, 2, jerseyTrim, `${prefix}_ks3b`)}
        </>
      )}
      {kitStyle === 4 && (
        <>
          {r(6, 19, 3, 3, jerseyTrim, `${prefix}_ks4a`)}
          {r(9, 22, 3, 3, jerseyTrim, `${prefix}_ks4b`)}
          {r(12, 25, 3, 3, jerseyTrim, `${prefix}_ks4c`)}
          {r(15, 28, 3, 2, jerseyTrim, `${prefix}_ks4d`)}
        </>
      )}
      {kitStyle === 6 && r(5, 23, 14, 3, jerseyTrim, `${prefix}_ks6`)}
      {kitStyle === 7 && (
        <>
          {r(5, 19, 3, 11, jerseyTrim, `${prefix}_ks7l`)}
          {r(16, 19, 3, 11, jerseyTrim, `${prefix}_ks7r`)}
        </>
      )}
      {kitStyle === 0 && r(8, 19, 8, 2, jerseyAccent, `${prefix}_ks0`)}

      {/* Side torso shadow & Ribbed V-Collar & Club Badge */}
      {r(5, 20, 1, 10, 'rgba(9,14,28,0.22)', `${prefix}_tor_ls`)}
      {r(9, 19, 6, 2, jerseyAccent, `${prefix}_col`)}
      {r(11, 21, 2, 1, jerseyTrim, `${prefix}_col_v`)}
      {r(14, 22, 3, 3, OUTLINE, `${prefix}_cro`)}
      {r(14, 22, 3, 3, jerseyAccent, `${prefix}_cr`)}
      {r(15, 23, 1, 1, jerseyTrim, `${prefix}_cri`)}

      {/* Captain Armband */}
      {(captain || accessory === 2) && (
        <>
          {r(4, 21, 3, 3, OUTLINE, `${prefix}_capo`)}
          {r(5, 22, 2, 2, '#facc15', `${prefix}_capg`)}
          {r(5, 22, 1, 1, '#fef08a', `${prefix}_caph`)}
        </>
      )}

      {/* Neck & Ears (with inner ear shadow) */}
      {r(9, 15, 6, 4, OUTLINE, `${prefix}_nko`)}
      {r(10, 16, 4, 3, skin.deep, `${prefix}_nks`)}
      {r(headX - 1, 9, 2, 4, OUTLINE, `${prefix}_el_o`)}
      {r(headX - 1, 10, 1, 2, skin.mid, `${prefix}_el_i`)}
      {r(headX + headW - 1, 9, 2, 4, OUTLINE, `${prefix}_er_o`)}
      {r(headX + headW, 10, 1, 2, skin.base, `${prefix}_er_i`)}

      {/* Head & Sculpted Cel-Shaded Face */}
      {r(headX, 4, headW, 13, OUTLINE, `${prefix}_hdo`)}
      {r(headX + 1, 5, headW - 2, 11, skin.base, `${prefix}_hdb`)}
      {r(headX + 1, 5, 2, 10, skin.mid, `${prefix}_hds1`)}
      {r(headX + 2, 14, headW - 4, 2, skin.mid, `${prefix}_hds2`)}
      {r(headX + 4, 11, 2, 1, skin.high, `${prefix}_chk1`)}
      {r(headX + headW - 6, 11, 2, 1, skin.high, `${prefix}_chk2`)}
      {r(headX + Math.floor(headW / 2), 11, 1, 1, skin.mid, `${prefix}_nose`)}

      {/* Expressive Eyes & Determined Brows */}
      {r(headX + 3, 8, 3, 1, hair.shadow, `${prefix}_brl`)}
      {r(headX + headW - 6, 8, 3, 1, hair.shadow, `${prefix}_brr`)}
      {r(headX + 3, 9, 3, eyeShape === 2 ? 2 : 3, '#f8fafc', `${prefix}_eyl`)}
      {r(headX + headW - 6, 9, 3, eyeShape === 2 ? 2 : 3, '#f8fafc', `${prefix}_eyr`)}
      {r(headX + 3, 9, 3, 1, '#cbd5e1', `${prefix}_eyl_sh`)}
      {r(headX + headW - 6, 9, 3, 1, '#cbd5e1', `${prefix}_eyr_sh`)}
      {r(headX + 4, 9, 2, 2, eyeColor, `${prefix}_irl`)}
      {r(headX + headW - 5, 9, 2, 2, eyeColor, `${prefix}_irr`)}
      {r(headX + 5, 9, 1, 1, '#ffffff', `${prefix}_spl`)}
      {r(headX + headW - 4, 9, 1, 1, '#ffffff', `${prefix}_spr`)}

      {/* Triumphant Hero Mouth */}
      {r(headX + 5, 13, headW - 10, 2, '#7f1d1d', `${prefix}_mo1`)}
      {r(headX + 6, 13, headW - 12, 1, '#ffffff', `${prefix}_mo2`)}

      {/* Facial Hair */}
      {facialHair === 1 && r(headX + 3, 14, headW - 6, 2, 'rgba(15,23,42,0.28)', `${prefix}_fh1`)}
      {facialHair === 2 && r(headX + 5, 12, headW - 10, 1, hair.shadow, `${prefix}_fh2`)}
      {(facialHair === 3 || facialHair === 4) && (
        <>
          {r(headX + 5, 12, headW - 10, 1, hair.shadow, `${prefix}_fh3a`)}
          {r(headX + 5, 14, headW - 10, 2, hair.shadow, `${prefix}_fh3b`)}
        </>
      )}
      {facialHair >= 5 && (
        <>
          {r(headX + 2, 12, headW - 4, 4, hair.base, `${prefix}_fh5a`)}
          {r(headX + 5, 13, headW - 10, 1, '#ffffff', `${prefix}_fh5b`)}
        </>
      )}

      {/* Markings & Accessories */}
      {marking === 1 && r(headX + 4, 6, 1, 4, '#c27a68', `${prefix}_mk1`)}
      {marking === 2 && r(headX + headW - 5, 11, 3, 1, '#c27a68', `${prefix}_mk2`)}
      {marking === 3 && r(headX + headW - 5, 11, 4, 2, '#fef3c7', `${prefix}_mk3`)}
      {(marking === 4 || marking === 7) && (
        <>
          {r(headX + 3, 11, 3, 1, marking === 7 ? jerseyMain : '#1e293b', `${prefix}_mk4a`)}
          {r(headX + headW - 6, 11, 3, 1, marking === 7 ? jerseyAccent : '#1e293b', `${prefix}_mk4b`)}
        </>
      )}
      {marking === 6 && r(headX + 5, 10, headW - 10, 1, '#f8fafc', `${prefix}_mk6`)}
      {marking === 9 && r(headX + headW - 5, 11, 2, 2, '#fde047', `${prefix}_mk9`)}
      {(accessory === 1 || accessory === 8) && (
        <>
          {r(headX + 1, 5, headW - 2, 2, accessory === 8 ? '#f8fafc' : jerseyMain, `${prefix}_hb1`)}
          {r(headX + 5, 5, 4, 2, accessory === 8 ? '#ef4444' : jerseyAccent, `${prefix}_hb2`)}
        </>
      )}
      {(accessory === 3 || accessory === 4 || accessory === 6 || accessory === 10 || accessory === 13) && (
        <>
          {r(headX + 2, 8, 4, 3, OUTLINE, `${prefix}_gl1`)}
          {r(headX + headW - 6, 8, 4, 3, OUTLINE, `${prefix}_gl2`)}
          {r(headX + 3, 9, 2, 1, accessory === 13 ? '#22d3ee' : accessory === 4 ? '#0f172a' : '#38bdf8', `${prefix}_gl1i`)}
          {r(headX + headW - 5, 9, 2, 1, accessory === 13 ? '#22d3ee' : accessory === 4 ? '#0f172a' : '#38bdf8', `${prefix}_gl2i`)}
        </>
      )}

      {/* Front Hair with 3-tier highlights */}
      {hairStyle === 17 ? (
        r(headX + 5, 5, 4, 1, skin.high, `${prefix}_bald`)
      ) : (
        <>
          {r(headX, 2, headW, 5, OUTLINE, `${prefix}_fho`)}
          {r(headX + 1, 3, headW - 2, 4, hair.base, `${prefix}_fhb`)}
          {r(headX + 1, 6, headW - 2, 1, hair.shadow, `${prefix}_fhs`)}
          {r(headX + 3, 3, Math.max(4, headW - 7), 2, hairHighlight === 1 ? hiColor.high : hair.high, `${prefix}_fhh`)}
          {hairHighlight === 2 && (
            <>
              {r(headX + 1, 4, 2, 4, hiColor.base, `${prefix}_hhts1`)}
              {r(headX + headW - 3, 4, 2, 4, hiColor.base, `${prefix}_hhts2`)}
            </>
          )}
          {hairHighlight === 5 && r(headX + Math.floor(headW / 2), 3, Math.ceil(headW / 2) - 1, 4, hiColor.base, `${prefix}_hhsp`)}
          {(hairStyle === 2 || hairStyle === 15 || hairStyle === 22 || hairStyle === 28) && (
            <>
              {r(headX + 1, 0, 3, 3, hair.base, `${prefix}_sp1`)}
              {r(headX + 6, 0, 3, 3, hairHighlight > 0 ? hiColor.high : hair.high, `${prefix}_sp2`)}
              {r(headX + 10, 1, 3, 2, hair.base, `${prefix}_sp3`)}
            </>
          )}
          {(hairStyle === 4 || hairStyle === 13 || hairStyle === 18) && (
            <>
              {r(headX + 2, 0, headW - 4, 4, hair.base, `${prefix}_pm1`)}
              {r(headX + 4, 1, headW - 8, 1, hairHighlight > 0 ? hiColor.high : hair.high, `${prefix}_pm2`)}
            </>
          )}
          {(hairStyle === 14 || hairStyle === 26) && r(headX + 5, 0, 5, 3, hair.base, `${prefix}_tk`)}
          {hairStyle === 11 && r(headX + 1, 5, headW - 2, 2, jerseyAccent, `${prefix}_hbb`)}
        </>
      )}
    </g>
  );
}

export function HeroicCutInOverlay({
  event,
  player,
  club,
  language,
  onComplete,
}: HeroicCutInOverlayProps) {
  const { reducedMotion } = usePixelFx();
  const completedRef = useRef(false);
  const sfxPlayedRef = useRef<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const triggerComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    completedRef.current = false;
    if (sfxPlayedRef.current !== event.id) {
      sfxPlayedRef.current = event.id;
      const sfx =
        event.kind === 'signature_move'
          ? event.sfxProfile ?? 'sig_flame'
          : event.kind === 'player_goal'
            ? 'cutin_goal'
            : event.kind === 'player_assist'
              ? 'cutin_assist'
              : 'cutin_save';
      pixelAudio.playSfx(sfx);
    }

    const baseDuration = event.durationMs ?? (event.kind === 'signature_move' ? 1100 : 2550);
    const durationMs = reducedMotion ? Math.min(baseDuration, 900) : baseDuration;
    const timer = window.setTimeout(() => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    }, durationMs);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        if (completedRef.current) return;
        completedRef.current = true;
        onCompleteRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event.id, event.kind, reducedMotion]);

  const isGoal = event.kind === 'player_goal';
  const isAssist = event.kind === 'player_assist';
  const isSignature = event.kind === 'signature_move';
  const sigFx = event.cutInEffectType ?? 'FLAME_VOLLEY';

  const framePalette = isSignature
    ? sigFx === 'LIGHTNING_DASH'
      ? {
          border: 'border-cyan-300',
          badgeBg: 'pixel-btn-prismatic',
          accentText: 'text-slate-950',
          glow: 'shadow-[0_0_56px_rgba(34,211,238,0.62)]',
          rimGlow: '0 0 0 3px #22d3ee, 0 0 26px rgba(34, 211, 238, 0.92)',
          slashA: 'rgba(8, 51, 68, 0.88)',
          slashB: 'rgba(14, 116, 144, 0.82)',
          rayColor: '#22d3ee',
          stripeBg: '#083344',
          progressClass: 'bg-cyan-300',
        }
      : sigFx === 'GOLDEN_THREAD'
        ? {
            border: 'border-amber-300',
            badgeBg: 'pixel-panel-gold',
            accentText: 'text-amber-100',
            glow: 'shadow-[0_0_56px_rgba(251,191,36,0.62)]',
            rimGlow: '0 0 0 3px #facc15, 0 0 26px rgba(251, 191, 36, 0.92)',
            slashA: 'rgba(69, 26, 3, 0.88)',
            slashB: 'rgba(146, 64, 14, 0.8)',
            rayColor: '#facc15',
            stripeBg: '#451a03',
            progressClass: 'bg-amber-300',
          }
        : sigFx === 'IRON_WALL'
          ? {
              border: 'border-emerald-300',
              badgeBg: 'pixel-panel-emerald',
              accentText: 'text-emerald-100',
              glow: 'shadow-[0_0_56px_rgba(52,211,153,0.58)]',
              rimGlow: '0 0 0 3px #34d399, 0 0 26px rgba(52, 211, 153, 0.9)',
              slashA: 'rgba(2, 44, 34, 0.88)',
              slashB: 'rgba(6, 95, 70, 0.82)',
              rayColor: '#34d399',
              stripeBg: '#022c22',
              progressClass: 'bg-emerald-300',
            }
          : sigFx === 'METEOR_SAVE'
            ? {
                border: 'border-violet-300',
                badgeBg: 'pixel-panel',
                accentText: 'text-violet-100',
                glow: 'shadow-[0_0_58px_rgba(167,139,250,0.62)]',
                rimGlow: '0 0 0 3px #c4b5fd, 0 0 26px rgba(167, 139, 250, 0.92)',
                slashA: 'rgba(46, 16, 101, 0.88)',
                slashB: 'rgba(76, 29, 149, 0.8)',
                rayColor: '#a78bfa',
                stripeBg: '#2e1065',
                progressClass: 'bg-violet-300',
              }
            : {
                border: 'border-rose-400',
                badgeBg: 'pixel-panel-gold',
                accentText: 'text-amber-100',
                glow: 'shadow-[0_0_58px_rgba(251,113,133,0.62)]',
                rimGlow: '0 0 0 3px #fb7185, 0 0 26px rgba(249, 115, 22, 0.92)',
                slashA: 'rgba(76, 5, 25, 0.88)',
                slashB: 'rgba(153, 27, 27, 0.8)',
                rayColor: '#fb7185',
                stripeBg: '#4c0519',
                progressClass: 'bg-rose-400',
              }
    : isGoal
      ? {
          border: 'border-amber-400',
          badgeBg: 'pixel-panel-gold',
          accentText: 'text-amber-200',
          glow: 'shadow-[0_0_50px_rgba(251,191,36,0.45)]',
          rayColor: '#fde047',
          stripeBg: '#451a03',
          progressClass: 'bg-amber-400',
        }
      : isAssist
        ? {
            border: 'border-sky-400',
            badgeBg: 'pixel-panel',
            accentText: 'text-sky-200',
            glow: 'shadow-[0_0_50px_rgba(56,189,248,0.45)]',
            rayColor: '#38bdf8',
            stripeBg: '#0c274d',
            progressClass: 'bg-sky-400',
          }
        : {
            border: 'border-emerald-400',
            badgeBg: 'pixel-panel-emerald',
            accentText: 'text-emerald-200',
            glow: 'shadow-[0_0_50px_rgba(16,185,129,0.45)]',
            rayColor: '#34d399',
            stripeBg: '#064e3b',
            progressClass: 'bg-emerald-400',
          };

  // Derive 2 cheering teammate appearances (distinct hair/skin, wearing active team kit)
  const modPos = (v: number, m: number) => ((Math.trunc(v) % m) + m) % m;
  const tmA: AppearanceConfig = {
    skinTone: modPos(player.appearance.skinTone + 2, SKIN_PALETTES.length),
    hairStyle: modPos(player.appearance.hairStyle + 4, APPEARANCE_LIMITS.hairStyle),
    hairColor: modPos(player.appearance.hairColor + 7, HAIR_PALETTES.length),
    facialHair: 0,
    eyebrowStyle: 1,
    eyeShape: 0,
    eyeColor: 0,
    faceShape: 1,
    marking: 0,
    accessory: 0,
    kitStyle: player.appearance.kitStyle ?? 0,
  };
  const tmB: AppearanceConfig = {
    skinTone: modPos(player.appearance.skinTone + 5, SKIN_PALETTES.length),
    hairStyle: modPos(player.appearance.hairStyle + 9, APPEARANCE_LIMITS.hairStyle),
    hairColor: modPos(player.appearance.hairColor + 15, HAIR_PALETTES.length),
    facialHair: 2,
    eyebrowStyle: 0,
    eyeShape: 2,
    eyeColor: 2,
    faceShape: 0,
    marking: 0,
    accessory: 0,
    kitStyle: player.appearance.kitStyle ?? 0,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tr(language, event.bannerEn, event.bannerTh)}
      onClick={triggerComplete}
      className="fixed inset-0 z-[65] bg-slate-950/88 flex items-center justify-center p-2 sm:p-6 overflow-y-auto cursor-pointer select-none"
    >
      {/* Dramatic Cut-In Flash Backdrop */}
      {!reducedMotion && (
        <div
          className="fixed inset-0 pointer-events-none animate-goal-flash"
          style={{
            background: `radial-gradient(circle at center, ${framePalette.rayColor}55 0%, transparent 68%)`,
          }}
        />
      )}

      <div
        className={`relative w-full max-w-3xl max-h-[92vh] overflow-y-auto pixel-panel ${framePalette.border} ${framePalette.glow} animate-cutin-zoom`}
      >
        {/* Top Broadcast Cut-In Ribbon */}
        <div className="pixel-header-gradient px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 border-slate-900">
          <div className="flex items-center gap-2">
            <PixelClubCrest club={club} size={26} />
            <PixelIcon
              id={
                isSignature
                  ? sigFx === 'LIGHTNING_DASH'
                    ? 'lightning'
                    : sigFx === 'GOLDEN_THREAD'
                      ? 'target'
                      : sigFx === 'IRON_WALL'
                        ? 'shield'
                        : sigFx === 'METEOR_SAVE'
                          ? 'gloves'
                          : 'flame'
                  : isGoal
                    ? 'trophy'
                    : isAssist
                      ? 'lightning'
                      : 'shield'
              }
              size={18}
            />
            <span className="font-pixel text-[11px] sm:text-xs text-amber-200 tracking-wider">
              {isSignature ? `${tr(language, 'SIGNATURE', 'ท่าไม้ตาย')} · ` : ''}
              {club.shortCode} · {event.minute}&apos;
            </span>
          </div>
          <span className="text-xs font-bold text-white truncate">
            {player.name} (#{player.primaryRole})
          </span>
        </div>

        {/* 192x108 Bespoke 16-Bit Pixel-Art Action Cut-In Canvas */}
        <div className="relative bg-slate-950 overflow-hidden">
          {isSignature && (
            <>
              {/* Razor-Sharp Diagonal Manga Slash Panels Slamming Inward */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-[60%] z-10 animate-slash-left opacity-80"
                style={{
                  background: `linear-gradient(125deg, ${framePalette.slashA ?? '#0f172a'} 0%, transparent 92%)`,
                  clipPath: 'polygon(0 0, 100% 0, 74% 100%, 0 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-y-0 right-0 w-[60%] z-10 animate-slash-right opacity-80"
                style={{
                  background: `linear-gradient(305deg, ${framePalette.slashB ?? '#1e293b'} 0%, transparent 92%)`,
                  clipPath: 'polygon(26% 0, 100% 0, 100% 100%, 0 100%)',
                }}
              />
              {/* Continuous Pixel Speed-Lines Overlay */}
              {!reducedMotion && (
                <div
                  className="pointer-events-none absolute inset-y-0 -left-16 -right-16 z-10 opacity-35 animate-speed-lines"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, ${framePalette.rayColor} 0px, ${framePalette.rayColor} 12px, transparent 12px, transparent 32px)`,
                    maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.85) 100%)',
                  }}
                />
              )}
              {/* Enlarged Player Portrait with Category Rim-Glow */}
              <div className="pointer-events-none absolute left-3 sm:left-5 top-3 sm:top-4 z-20 animate-slash-left">
                <div
                  className="bg-slate-950 p-0.5"
                  style={{
                    boxShadow: framePalette.rimGlow ?? `0 0 0 3px ${framePalette.rayColor}`,
                  }}
                >
                  <PixelPortrait
                    appearance={player.appearance}
                    kitPrimary={club.primaryColor}
                    kitSecondary={club.secondaryColor}
                    kitAccent={club.accentColor}
                    kitPattern={club.kitPattern}
                    captain={player.contract.squadRole === 'captain'}
                    mood="fierce"
                    size={96}
                    goldFrame={false}
                    className="w-16 h-16 sm:w-24 sm:h-24"
                  />
                </div>
              </div>
            </>
          )}

          <svg
            viewBox="0 0 192 108"
            shapeRendering="crispEdges"
            className="w-full h-auto block pixelated relative z-10"
            aria-hidden="true"
          >
            {/* Layered Twilight Night Sky with Pixel Dither Horizon */}
            <rect x={0} y={0} width={192} height={108} fill="#071022" />
            <rect x={0} y={0} width={192} height={22} fill="#0b1a36" />
            <rect x={0} y={22} width={192} height={14} fill="#10254b" />
            <rect x={0} y={36} width={192} height={26} fill="#163161" />
            {Array.from({ length: 24 }).map((_, di) => (
              <rect key={`dth_${di}`} x={di * 8} y={21} width={4} height={1} fill="#10254b" />
            ))}
            {Array.from({ length: 24 }).map((_, di) => (
              <rect key={`dth2_${di}`} x={di * 8 + 4} y={35} width={4} height={1} fill="#163161" />
            ))}

            {/* Stadium Roof Canopies & Gantry Floodlights */}
            <rect x={0} y={0} width={52} height={4} fill="#050b18" />
            <rect x={0} y={4} width={40} height={2} fill="#1e293b" />
            <rect x={140} y={0} width={52} height={4} fill="#050b18" />
            <rect x={152} y={4} width={40} height={2} fill="#1e293b" />

            {/* Blazing Floodlight Cones & Detailed Bulb Arrays */}
            <polygon points="8,6 82,66 44,82 0,18" fill="#38bdf8" opacity={0.13} />
            <polygon points="184,6 110,66 148,82 192,18" fill="#fde047" opacity={0.13} />
            <rect x={5} y={3} width={16} height={6} fill="#0f172a" />
            <rect x={6} y={4} width={3} height={2} fill="#e0f2fe" />
            <rect x={10} y={4} width={3} height={2} fill="#ffffff" />
            <rect x={14} y={4} width={3} height={2} fill="#e0f2fe" />
            <rect x={8} y={7} width={3} height={1} fill="#7dd3fc" />
            <rect x={13} y={7} width={3} height={1} fill="#7dd3fc" />

            <rect x={171} y={3} width={16} height={6} fill="#0f172a" />
            <rect x={172} y={4} width={3} height={2} fill="#fef08a" />
            <rect x={176} y={4} width={3} height={2} fill="#ffffff" />
            <rect x={180} y={4} width={3} height={2} fill="#fef08a" />
            <rect x={174} y={7} width={3} height={1} fill="#fde047" />
            <rect x={179} y={7} width={3} height={1} fill="#fde047" />

            {/* Distant Twinkling Stars */}
            <rect x={56} y={7} width={1} height={1} fill="#e2e8f0" />
            <rect x={92} y={5} width={1} height={1} fill="#fef08a" />
            <rect x={128} y={9} width={1} height={1} fill="#bae6fd" />
            <rect x={74} y={13} width={1} height={1} fill="#ffffff" />
            <rect x={112} y={11} width={1} height={1} fill="#fde047" />

            {/* Dynamic Manga/16-bit Action Speed Lines */}
            <rect x={0} y={14} width={192} height={2} fill={framePalette.rayColor} opacity={0.16} />
            <rect x={0} y={24} width={192} height={1} fill="#ffffff" opacity={0.16} />
            <rect x={0} y={32} width={192} height={2} fill={framePalette.rayColor} opacity={0.2} />
            <rect x={0} y={48} width={192} height={1} fill="#ffffff" opacity={0.16} />
            <rect x={0} y={58} width={192} height={2} fill={framePalette.rayColor} opacity={0.18} />

            {/* Upper & Lower Stadium Terrace Stands + Cheering Club Crowd */}
            <rect x={0} y={31} width={192} height={8} fill="#0f2042" />
            <rect x={0} y={39} width={192} height={23} fill="#142952" />
            <rect x={0} y={38} width={192} height={1} fill="#334155" />
            {/* Upper tier dark silhouettes */}
            {Array.from({ length: 48 }).map((_, i) => (
              <rect
                key={`ucr_${i}`}
                x={i * 4 + 1}
                y={33 + ((i * 5) % 4)}
                width={3}
                height={4}
                fill={i % 4 === 0 ? club.primaryColor : i % 3 === 0 ? '#334155' : '#1e293b'}
                opacity={0.85}
              />
            ))}
            {/* Lower tier animated fans with raised arms & club scarves */}
            {Array.from({ length: 32 }).map((_, i) => {
              const fy = 43 + ((i * 3) % 5);
              const jersey =
                i % 3 === 0
                  ? club.primaryColor
                  : i % 2 === 0
                    ? club.accentColor
                    : club.secondaryColor;
              return (
                <g key={`cr_${i}`}>
                  <rect x={i * 6 + 1} y={fy} width={4} height={4} fill={jersey} />
                  <rect x={i * 6 + 2} y={fy - 2} width={2} height={2} fill={i % 2 === 0 ? '#f9cba1' : '#d19874'} />
                  {i % 3 === 0 && (
                    <rect x={i * 6} y={fy - 3} width={1} height={3} fill="#f9cba1" />
                  )}
                  {i % 4 === 1 && (
                    <rect x={i * 6 + 5} y={fy - 3} width={1} height={3} fill={club.accentColor} />
                  )}
                </g>
              );
            })}

            {/* Beveled LED Perimeter Ad Boards */}
            <rect x={0} y={61} width={192} height={6} fill="#050b16" />
            <rect x={0} y={61} width={192} height={1} fill="#334155" />
            <rect x={8} y={62} width={48} height={3} fill="#0f172a" />
            <rect x={10} y={63} width={44} height={1} fill={club.accentColor} />
            <rect x={72} y={62} width={48} height={3} fill="#0f172a" />
            <rect x={74} y={63} width={44} height={1} fill="#38bdf8" />
            <rect x={136} y={62} width={48} height={3} fill="#0f172a" />
            <rect x={138} y={63} width={44} height={1} fill="#10b981" />

            {/* Lush Striped Pixel Turf with Grass Tufts & Crisp Touchline */}
            <rect x={0} y={67} width={192} height={41} fill="#138246" />
            <rect x={0} y={76} width={192} height={10} fill="#189c54" />
            <rect x={0} y={96} width={192} height={12} fill="#189c54" />
            <rect x={0} y={67} width={192} height={2} fill="#f8fafc" />
            {/* Subtle Turf Blade Flecks */}
            <rect x={14} y={72} width={2} height={1} fill="#0f6b39" />
            <rect x={46} y={81} width={2} height={1} fill="#1eb864" />
            <rect x={92} y={91} width={2} height={1} fill="#0f6b39" />
            <rect x={138} y={79} width={2} height={1} fill="#1eb864" />
            <rect x={168} y={100} width={2} height={1} fill="#1eb864" />
            <rect x={28} y={99} width={2} height={1} fill="#1eb864" />

            {/* Scene Backdrop Props */}
            {isSignature && (
              <>
                {/* Signature Move Dynamic Background Aura + Diagonal Manga Slash Lines */}
                <rect x={0} y={0} width={192} height={108} fill={framePalette.stripeBg} opacity={0.36} />
                <polygon points="0,0 72,0 44,108 0,108" fill={framePalette.rayColor} opacity={0.14} />
                <polygon points="148,0 192,0 192,108 122,108" fill={framePalette.rayColor} opacity={0.14} />
                <line x1={72} y1={0} x2={44} y2={108} stroke={framePalette.rayColor} strokeWidth={1.5} opacity={0.75} />
                <line x1={148} y1={0} x2={122} y2={108} stroke="#ffffff" strokeWidth={1} opacity={0.65} />

                {sigFx === 'FLAME_VOLLEY' && (
                  <g>
                    {/* Roaring 16-bit Pixel Fire Aura + Swirling Embers + Crackling Ball */}
                    <rect x={68} y={14} width={44} height={60} fill="#dc2626" opacity={0.28} />
                    <rect x={73} y={19} width={34} height={50} fill="#f97316" opacity={0.34} />
                    <rect x={78} y={24} width={24} height={40} fill="#fde047" opacity={0.24} />
                    <rect x={16} y={40} width={54} height={4} fill="#dc2626" opacity={0.88} />
                    <rect x={24} y={44} width={68} height={5} fill="#f97316" />
                    <rect x={44} y={45} width={64} height={3} fill="#fde047" />
                    <rect x={118} y={32} width={28} height={20} fill="#dc2626" opacity={0.75} />
                    <rect x={122} y={36} width={22} height={14} fill="#f97316" opacity={0.92} />
                    <rect x={126} y={39} width={16} height={8} fill="#fde047" />
                    <rect x={130} y={41} width={10} height={4} fill="#ffffff" />
                    <PixelTelstarBall x={128} y={40} prefix="sig_flame_ball" />
                    {[20, 38, 58, 72, 108, 134, 152, 168, 178].map((fx, fi) => (
                      <rect
                        key={`flm_${fi}`}
                        x={fx}
                        y={22 + ((fi * 11) % 44)}
                        width={fi % 3 === 0 ? 4 : 3}
                        height={fi % 2 === 0 ? 6 : 4}
                        fill={fi % 3 === 0 ? '#fb7185' : fi % 2 === 0 ? '#f97316' : '#fde047'}
                      />
                    ))}
                  </g>
                )}
                {sigFx === 'LIGHTNING_DASH' && (
                  <g>
                    {/* 3 Rapid Afterimage Ghost Silhouettes + Jagged Cyan-Yellow Lightning Bolts */}
                    <g opacity={0.18}>
                      <PixelHeroFigure
                        x={34}
                        y={28}
                        appearance={player.appearance}
                        kitPrimary="#06b6d4"
                        kitSecondary="#0891b2"
                        kitAccent="#ffffff"
                        kitPattern={club.kitPattern}
                        captain={false}
                        pose="assist_point"
                        scale={1.36}
                        prefix="sig_ghost_1"
                      />
                    </g>
                    <g opacity={0.28}>
                      <PixelHeroFigure
                        x={48}
                        y={26}
                        appearance={player.appearance}
                        kitPrimary="#22d3ee"
                        kitSecondary="#0284c7"
                        kitAccent="#fde047"
                        kitPattern={club.kitPattern}
                        captain={false}
                        pose="assist_point"
                        scale={1.4}
                        prefix="sig_ghost_2"
                      />
                    </g>
                    <g opacity={0.42}>
                      <PixelHeroFigure
                        x={62}
                        y={25}
                        appearance={player.appearance}
                        kitPrimary="#67e8f9"
                        kitSecondary="#22d3ee"
                        kitAccent="#ffffff"
                        kitPattern={club.kitPattern}
                        captain={false}
                        pose="assist_point"
                        scale={1.44}
                        prefix="sig_ghost_3"
                      />
                    </g>
                    <polygon points="14,14 48,32 36,37 78,56 42,46 52,41" fill="#22d3ee" />
                    <polygon points="178,12 142,31 153,36 118,54 147,42 138,37" fill="#fde047" />
                    <polygon points="96,8 108,24 101,26 116,44 103,31 109,28" fill="#ffffff" />
                    <rect x={14} y={54} width={164} height={2} fill="#67e8f9" opacity={0.85} />
                    <PixelTelstarBall x={132} y={54} prefix="sig_bolt_ball" />
                  </g>
                )}
                {sigFx === 'GOLDEN_THREAD' && (
                  <g>
                    {/* Radiant Rotating Golden Compass Rings + Trajectory Arcs + Star-Dust */}
                    <g className={reducedMotion ? undefined : 'animate-sig-compass-spin'}>
                      <circle cx={148} cy={54} r={16} fill="none" stroke="#facc15" strokeWidth={1.5} strokeDasharray="4 3" />
                      <circle cx={148} cy={54} r={10} fill="none" stroke="#fef08a" strokeWidth={1} strokeDasharray="2 2" />
                      <rect x={147} y={35} width={2} height={5} fill="#ffffff" />
                      <rect x={147} y={68} width={2} height={5} fill="#ffffff" />
                      <rect x={129} y={53} width={5} height={2} fill="#ffffff" />
                      <rect x={162} y={53} width={5} height={2} fill="#ffffff" />
                    </g>
                    <path d="M 30 66 Q 94 26 148 54" fill="none" stroke="#f59e0b" strokeWidth={3} />
                    <path d="M 36 63 Q 96 29 148 54" fill="none" stroke="#fde047" strokeWidth={1.5} />
                    <path d="M 48 60 Q 98 33 148 54" fill="none" stroke="#ffffff" strokeWidth={1} />
                    <PixelTelstarBall x={144} y={51} prefix="sig_thread_ball" />
                  </g>
                )}
                {sigFx === 'IRON_WALL' && (
                  <g className={reducedMotion ? undefined : 'animate-sig-shield-slam'}>
                    {/* Heavy Metallic Hexagonal/Brick Pixel Shield + Shockwave Dust + Steel Sparks */}
                    {[0, 1, 2, 3, 4].map((bi) => (
                      <g key={`wall_${bi}`}>
                        <rect x={126 + (bi % 2) * 8} y={22 + bi * 11} width={16} height={9} fill="#065f46" stroke="#34d399" strokeWidth={1} />
                        <rect x={128 + (bi % 2) * 8} y={24 + bi * 11} width={12} height={2} fill="#a7f3d0" />
                        <rect x={128 + (bi % 2) * 8} y={28 + bi * 11} width={12} height={1} fill="#10b981" />
                      </g>
                    ))}
                    <rect x={106} y={76} width={56} height={3} fill="#e2e8f0" opacity={0.65} />
                    <rect x={112} y={73} width={44} height={2} fill="#34d399" opacity={0.8} />
                    <rect x={108} y={44} width={18} height={3} fill="#34d399" />
                    <rect x={114} y={38} width={3} height={3} fill="#fde047" />
                    <rect x={118} y={50} width={3} height={3} fill="#ffffff" />
                    <PixelTelstarBall x={100} y={42} prefix="sig_wall_ball" />
                  </g>
                )}
                {sigFx === 'METEOR_SAVE' && (
                  <g>
                    {/* Twin Glowing Aura Wings + Giant Pixel Gauntlet Shockwave Repelling Meteor */}
                    <polygon points="78,44 38,24 44,36 30,44 48,50 78,56" fill="#c4b5fd" opacity={0.72} />
                    <polygon points="78,46 46,32 50,42 38,48 78,54" fill="#e2e8f0" opacity={0.85} />
                    <polygon points="104,44 144,24 138,36 152,44 134,50 104,56" fill="#c4b5fd" opacity={0.72} />
                    <polygon points="104,46 136,32 132,42 144,48 104,54" fill="#e2e8f0" opacity={0.85} />
                    {/* Meteor Streak & Gauntlet Shockwave Ring */}
                    <polygon points="174,14 130,45 136,51 182,22" fill="#f97316" opacity={0.82} />
                    <polygon points="164,11 124,42 129,47 170,18" fill="#fde047" opacity={0.9} />
                    <rect x={116} y={36} width={22} height={22} fill="none" stroke="#c4b5fd" strokeWidth={2} />
                    <rect x={120} y={40} width={14} height={14} fill="none" stroke="#ffffff" strokeWidth={1} />
                    <PixelTelstarBall x={123} y={43} prefix="sig_meteor_ball" />
                  </g>
                )}

                <PixelHeroFigure
                  x={78}
                  y={24}
                  appearance={player.appearance}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={player.contract.squadRole === 'captain'}
                  pose={
                    sigFx === 'METEOR_SAVE'
                      ? 'save_clutch'
                      : sigFx === 'GOLDEN_THREAD'
                        ? 'assist_point'
                        : 'goal_leap'
                  }
                  scale={1.48}
                  prefix="hero_sig"
                />
              </>
            )}

            {!isSignature && isGoal && (
              <>
                {/* 3D Background Goal Frame & Telstar Ball Resting in Net */}
                <rect x={7} y={39} width={37} height={29} fill="rgba(9,14,28,0.58)" />
                <rect x={7} y={39} width={37} height={3} fill="#e2e8f0" />
                <rect x={7} y={39} width={37} height={1} fill="#ffffff" />
                <rect x={41} y={39} width={3} height={29} fill="#e2e8f0" />
                <rect x={41} y={39} width={1} height={29} fill="#ffffff" />
                {Array.from({ length: 6 }).map((_, ni) => (
                  <rect key={`gnv_${ni}`} x={11 + ni * 5} y={42} width={1} height={25} fill="#cbd5e1" opacity={0.45} />
                ))}
                {Array.from({ length: 5 }).map((_, ni) => (
                  <rect key={`gnh_${ni}`} x={9} y={45 + ni * 5} width={32} height={1} fill="#cbd5e1" opacity={0.45} />
                ))}
                <PixelTelstarBall x={16} y={58} prefix="goalnet_ball" />

                {/* Teammates rushing in to celebrate in matching kit */}
                <PixelHeroFigure
                  x={38}
                  y={42}
                  appearance={tmA}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={false}
                  pose="teammate_cheer"
                  scale={1.05}
                  prefix="tm_g1"
                />
                <PixelHeroFigure
                  x={136}
                  y={44}
                  appearance={tmB}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={false}
                  pose="teammate_cheer"
                  scale={1.0}
                  prefix="tm_g2"
                />

                {/* Hero Player Foreground Leaping Fist-Pump Celebration */}
                <PixelHeroFigure
                  x={78}
                  y={24}
                  appearance={player.appearance}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={player.contract.squadRole === 'captain'}
                  pose="goal_leap"
                  scale={1.45}
                  prefix="hero_goal"
                />
              </>
            )}

            {!isSignature && isAssist && (
              <>
                {/* Glowing Stepped Pass Trail Arc & Telstar Ball */}
                <rect x={68} y={69} width={52} height={2} fill="#0284c7" opacity={0.75} />
                <rect x={72} y={67} width={46} height={2} fill="#38bdf8" />
                <rect x={80} y={65} width={36} height={2} fill="#fde047" />
                <rect x={96} y={63} width={22} height={1} fill="#ffffff" />
                <PixelTelstarBall x={117} y={62} prefix="assist_ball" />

                {/* Goalscorer & Supporting Teammate Embracing in Matching Club Kit */}
                <PixelHeroFigure
                  x={124}
                  y={36}
                  appearance={tmA}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={false}
                  pose="goal_leap"
                  scale={1.25}
                  prefix="tm_a1"
                />
                <PixelHeroFigure
                  x={152}
                  y={44}
                  appearance={tmB}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={false}
                  pose="teammate_cheer"
                  scale={1.0}
                  prefix="tm_a2"
                />

                {/* Hero Playmaker Foreground Pointing & Celebrating */}
                <PixelHeroFigure
                  x={44}
                  y={26}
                  appearance={player.appearance}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={player.contract.squadRole === 'captain'}
                  pose="assist_point"
                  scale={1.45}
                  prefix="hero_ast"
                />
              </>
            )}

            {!isSignature && !isGoal && !isAssist && (
              <>
                {/* Grand Goal Frame & 3D Posts Behind Hero Goalkeeper */}
                <rect x={22} y={24} width={148} height={44} fill="rgba(9, 14, 28, 0.58)" />
                <rect x={22} y={24} width={148} height={3} fill="#e2e8f0" />
                <rect x={22} y={24} width={148} height={1} fill="#ffffff" />
                <rect x={22} y={24} width={3} height={44} fill="#e2e8f0" />
                <rect x={22} y={24} width={1} height={44} fill="#ffffff" />
                <rect x={167} y={24} width={3} height={44} fill="#e2e8f0" />
                <rect x={167} y={24} width={1} height={44} fill="#ffffff" />
                {Array.from({ length: 18 }).map((_, ni) => (
                  <rect key={`sv_v_${ni}`} x={28 + ni * 8} y={27} width={1} height={40} fill="#e2e8f0" opacity={0.38} />
                ))}
                {Array.from({ length: 7 }).map((_, ni) => (
                  <rect key={`sv_h_${ni}`} x={25} y={30 + ni * 5} width={142} height={1} fill="#e2e8f0" opacity={0.38} />
                ))}

                {/* Celebrating Defenders Flanking the Keeper */}
                <PixelHeroFigure
                  x={32}
                  y={43}
                  appearance={tmA}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={false}
                  pose="teammate_cheer"
                  scale={1.05}
                  prefix="tm_s1"
                />
                <PixelHeroFigure
                  x={136}
                  y={43}
                  appearance={tmB}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={false}
                  pose="teammate_cheer"
                  scale={1.05}
                  prefix="tm_s2"
                />

                {/* Hero Goalkeeper Clutching Ball + Fist Pump */}
                <PixelHeroFigure
                  x={78}
                  y={25}
                  appearance={player.appearance}
                  kitPrimary={club.primaryColor}
                  kitSecondary={club.secondaryColor}
                  kitAccent={club.accentColor}
                  kitPattern={club.kitPattern}
                  captain={player.contract.squadRole === 'captain'}
                  pose="save_clutch"
                  scale={1.45}
                  prefix="hero_save"
                />
              </>
            )}

            {/* Golden / Cyan / Emerald Pixel Spark Crosses & Confetti Ribbons */}
            {[
              [22, 16, '#fde047', true],
              [66, 12, '#fde047', true],
              [122, 15, '#34d399', true],
              [170, 14, '#fb7185', true],
              [28, 86, '#fde047', false],
              [162, 82, '#38bdf8', false],
              [48, 22, '#38bdf8', false],
              [148, 21, '#fde047', false],
              [108, 10, '#ffffff', false],
              [84, 8, '#fde047', false],
            ].map(([pxPos, pyPos, col, isCross], idx) =>
              isCross ? (
                <g key={`sp_${idx}`}>
                  <rect x={Number(pxPos) - 1} y={Number(pyPos)} width={3} height={1} fill={String(col)} />
                  <rect x={Number(pxPos)} y={Number(pyPos) - 1} width={1} height={3} fill={String(col)} />
                  <rect x={Number(pxPos)} y={Number(pyPos)} width={1} height={1} fill="#ffffff" />
                </g>
              ) : (
                <rect
                  key={`sp_${idx}`}
                  x={Number(pxPos)}
                  y={Number(pyPos)}
                  width={2}
                  height={2}
                  fill={String(col)}
                />
              ),
            )}
          </svg>

          {/* Bold Animated Heroic Banner Overlay */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950 via-slate-950/92 to-transparent px-4 pt-6 pb-3 text-center space-y-1">
            <div
              className={`inline-block ${framePalette.badgeBg} px-4 py-1.5 ${
                isSignature ? 'animate-banner-micro-shake' : 'animate-banner-slam'
              }`}
            >
              <span className={`font-pixel text-base sm:text-2xl tracking-wider ${framePalette.accentText}`}>
                {tr(language, event.bannerEn, event.bannerTh)}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]">
              {tr(language, event.subtitleEn, event.subtitleTh)}
            </p>
            <p className="text-[11px] font-bold text-slate-300 pt-0.5">
              {tr(language, I18N.tapToContinue.en, I18N.tapToContinue.th)} ·{' '}
              <span className="text-amber-300">
                {enforceThaiBilateralSpacing(
                  tr(language, event.actionLabelEn, event.actionLabelTh),
                )}
              </span>
            </p>
          </div>
        </div>

        {/* Auto-Advance Timer Strip */}
        <div className="h-1.5 w-full bg-slate-950 overflow-hidden">
          <div
            className={`h-full ${framePalette.progressClass} ${
              reducedMotion
                ? 'w-full'
                : (event.durationMs ?? 2550) <= 1200
                  ? 'animate-cutin-timer-sig'
                  : 'animate-cutin-timer'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
