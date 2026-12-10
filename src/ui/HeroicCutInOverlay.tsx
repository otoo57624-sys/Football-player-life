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
import { APPEARANCE_LIMITS, PixelClubCrest, resolveKitPatternIndex } from './PixelPortrait';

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
      {/* Ground shadow */}
      {pose !== 'goal_leap' && r(4, 48, 16, 3, 'rgba(2, 6, 23, 0.55)', `${prefix}_sh`)}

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
          {hairHighlight === 3 && r(headX - 1, 13, headW + 2, 3, hiColor.base, `${prefix}_bhom`)}
        </>
      )}
      {hairStyle === 7 && (
        <>
          {r(headX + headW - 2, 1, 5, 9, OUTLINE, `${prefix}_pto`)}
          {r(headX + headW - 1, 2, 3, 7, hairHighlight > 0 ? hiColor.base : hair.base, `${prefix}_ptb`)}
        </>
      )}
      {(hairStyle === 8 || hairStyle === 20 || hairStyle === 31) && (
        <>
          {r(headX - 2, 7, 3, 12, OUTLINE, `${prefix}_tbo1`)}
          {r(headX + headW - 1, 7, 3, 12, OUTLINE, `${prefix}_tbo2`)}
          {r(headX - 1, 8, 2, 10, hair.base, `${prefix}_tbb1`)}
          {r(headX + headW - 1, 8, 2, 10, hairHighlight === 5 ? hiColor.base : hair.base, `${prefix}_tbb2`)}
        </>
      )}
      {(hairStyle === 9 || hairStyle === 30) && (
        <>
          {r(headX - 3, 0, headW + 6, 13, OUTLINE, `${prefix}_afo`)}
          {r(headX - 2, 1, headW + 4, 11, hair.shadow, `${prefix}_afs`)}
          {r(headX - 1, 2, headW + 2, 8, hair.base, `${prefix}_afb`)}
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

      {/* Legs & Boots */}
      {pose === 'goal_leap' ? (
        <>
          {/* Bent celebrating knee + extended kick-jump leg */}
          {r(5, 34, 6, 9, OUTLINE, `${prefix}_ll_o`)}
          {r(6, 35, 4, 5, skin.base, `${prefix}_ll_s`)}
          {r(6, 39, 4, 3, jerseyTrim, `${prefix}_ll_sk`)}
          {r(4, 41, 6, 3, OUTLINE, `${prefix}_bl_o`)}
          {r(5, 42, 4, 2, jerseyAccent, `${prefix}_bl_b`)}

          {r(13, 33, 7, 8, OUTLINE, `${prefix}_rl_o`)}
          {r(14, 34, 5, 4, skin.base, `${prefix}_rl_s`)}
          {r(15, 37, 5, 4, jerseyAccent, `${prefix}_br_b`)}
        </>
      ) : (
        <>
          {r(6, 35, 5, 11, OUTLINE, `${prefix}_ll_o`)}
          {r(7, 36, 3, 5, skin.base, `${prefix}_ll_s`)}
          {r(7, 41, 3, 4, jerseyTrim, `${prefix}_ll_sk`)}
          {r(5, 45, 6, 3, OUTLINE, `${prefix}_bl_o`)}
          {r(6, 46, 4, 2, jerseyAccent, `${prefix}_bl_b`)}

          {r(13, 35, 5, 11, OUTLINE, `${prefix}_rl_o`)}
          {r(14, 36, 3, 5, skin.base, `${prefix}_rl_s`)}
          {r(14, 41, 3, 4, jerseyTrim, `${prefix}_rl_sk`)}
          {r(13, 45, 6, 3, OUTLINE, `${prefix}_br_o`)}
          {r(14, 46, 4, 2, jerseyAccent, `${prefix}_br_b`)}
        </>
      )}

      {/* Shorts */}
      {r(5, 30, 14, 7, OUTLINE, `${prefix}_sho`)}
      {r(6, 31, 12, 5, isGkSave ? '#0f172a' : jerseyTrim, `${prefix}_shb`)}
      {r(6, 31, 12, 1, jerseyAccent, `${prefix}_sht`)}

      {/* Arms (Dynamic Hero Poses) */}
      {pose === 'goal_leap' && (
        <>
          {r(1, 22, 4, 9, OUTLINE, `${prefix}_la_o`)}
          {r(2, 23, 2, 7, skin.base, `${prefix}_la_s`)}
          {r(18, 9, 5, 13, OUTLINE, `${prefix}_ra_o`)}
          {r(19, 10, 3, 11, skin.base, `${prefix}_ra_s`)}
          {wristGear > 0 && r(19, 13, 3, 2, wristGear === 5 ? '#facc15' : '#f8fafc', `${prefix}_wg_gl`)}
          {r(18, 8, 5, 4, skin.high, `${prefix}_ra_fist`)}
        </>
      )}
      {pose === 'assist_point' && (
        <>
          {r(1, 21, 4, 8, OUTLINE, `${prefix}_la_o`)}
          {r(2, 22, 2, 6, skin.base, `${prefix}_la_s`)}
          {r(18, 20, 10, 4, OUTLINE, `${prefix}_ra_o`)}
          {r(19, 21, 8, 2, skin.base, `${prefix}_ra_s`)}
          {wristGear > 0 && r(24, 21, 2, 2, wristGear === 5 ? '#facc15' : '#f8fafc', `${prefix}_wg_as`)}
        </>
      )}
      {pose === 'save_clutch' && (
        <>
          {r(0, 21, 5, 9, OUTLINE, `${prefix}_la_o`)}
          {r(1, 22, 3, 7, skin.base, `${prefix}_la_s`)}
          {r(0, 25, 5, 4, '#f8fafc', `${prefix}_gk_gl_l`)}
          {r(1, 21, 7, 7, OUTLINE, `${prefix}_ball_o`)}
          {r(2, 22, 5, 5, '#ffffff', `${prefix}_ball_w`)}
          {r(3, 23, 2, 2, '#0f172a', `${prefix}_ball_p1`)}
          {r(5, 25, 1, 1, '#0f172a', `${prefix}_ball_p2`)}
          {r(18, 10, 5, 12, OUTLINE, `${prefix}_ra_o`)}
          {r(19, 11, 3, 10, skin.base, `${prefix}_ra_s`)}
          {r(18, 9, 5, 4, '#f8fafc', `${prefix}_gk_gl_r`)}
        </>
      )}
      {pose === 'teammate_cheer' && (
        <>
          {r(1, 12, 4, 11, OUTLINE, `${prefix}_la_o`)}
          {r(2, 13, 2, 9, skin.base, `${prefix}_la_s`)}
          {r(19, 12, 4, 11, OUTLINE, `${prefix}_ra_o`)}
          {r(20, 13, 2, 9, skin.base, `${prefix}_ra_s`)}
        </>
      )}

      {/* Torso / Jersey + Dynamic Kit Style + Crest */}
      {r(4, 18, 16, 13, OUTLINE, `${prefix}_tor_o`)}
      {r(5, 19, 14, 11, jerseyMain, `${prefix}_tor_b`)}
      {r(6, 19, 12, 2, 'rgba(255,255,255,0.2)', `${prefix}_tor_sp`)}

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

      {/* Collar & Crest */}
      {r(9, 19, 6, 2, jerseyAccent, `${prefix}_col`)}
      {r(14, 22, 3, 3, jerseyAccent, `${prefix}_cr`)}
      {r(15, 23, 1, 1, jerseyTrim, `${prefix}_cri`)}

      {/* Captain Armband */}
      {(captain || accessory === 2) && (
        <>
          {r(4, 21, 3, 3, OUTLINE, `${prefix}_capo`)}
          {r(5, 22, 2, 2, '#facc15', `${prefix}_capg`)}
        </>
      )}

      {/* Neck & Ears */}
      {r(9, 15, 6, 4, OUTLINE, `${prefix}_nko`)}
      {r(10, 16, 4, 3, skin.deep, `${prefix}_nks`)}
      {r(headX - 1, 9, 2, 4, OUTLINE, `${prefix}_el_o`)}
      {r(headX + headW - 1, 9, 2, 4, OUTLINE, `${prefix}_er_o`)}

      {/* Head & Cel-Shaded Face */}
      {r(headX, 4, headW, 13, OUTLINE, `${prefix}_hdo`)}
      {r(headX + 1, 5, headW - 2, 11, skin.base, `${prefix}_hdb`)}
      {r(headX + 1, 5, 2, 10, skin.mid, `${prefix}_hds1`)}
      {r(headX + 2, 14, headW - 4, 2, skin.mid, `${prefix}_hds2`)}
      {r(headX + 4, 11, 2, 1, skin.high, `${prefix}_chk1`)}
      {r(headX + headW - 6, 11, 2, 1, skin.high, `${prefix}_chk2`)}

      {/* Expressive Eyes & Brows */}
      {r(headX + 3, 8, 3, 1, hair.shadow, `${prefix}_brl`)}
      {r(headX + headW - 6, 8, 3, 1, hair.shadow, `${prefix}_brr`)}
      {r(headX + 3, 9, 3, eyeShape === 2 ? 2 : 3, '#f8fafc', `${prefix}_eyl`)}
      {r(headX + headW - 6, 9, 3, eyeShape === 2 ? 2 : 3, '#f8fafc', `${prefix}_eyr`)}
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

      {/* Front Hair */}
      {hairStyle === 17 ? (
        r(headX + 5, 5, 4, 1, skin.high, `${prefix}_bald`)
      ) : (
        <>
          {r(headX, 2, headW, 5, OUTLINE, `${prefix}_fho`)}
          {r(headX + 1, 3, headW - 2, 4, hair.base, `${prefix}_fhb`)}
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
        event.kind === 'player_goal'
          ? 'cutin_goal'
          : event.kind === 'player_assist'
            ? 'cutin_assist'
            : 'cutin_save';
      pixelAudio.playSfx(sfx);
    }

    const durationMs = reducedMotion ? 1250 : 2550;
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

  const framePalette = isGoal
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
      className="fixed inset-0 z-40 bg-slate-950/88 flex items-center justify-center p-2 sm:p-6 overflow-y-auto cursor-pointer select-none"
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
              id={isGoal ? 'trophy' : isAssist ? 'lightning' : 'shield'}
              size={18}
            />
            <span className="font-pixel text-[11px] sm:text-xs text-amber-200 tracking-wider">
              {club.shortCode} · {event.minute}&apos;
            </span>
          </div>
          <span className="text-xs font-bold text-white truncate">
            {player.name} (#{player.primaryRole})
          </span>
        </div>

        {/* 192x108 Bespoke 16-Bit Pixel-Art Action Cut-In Canvas */}
        <div className="relative bg-slate-950">
          <svg
            viewBox="0 0 192 108"
            shapeRendering="crispEdges"
            className="w-full h-auto block pixelated"
            aria-hidden="true"
          >
            {/* Stadium Twilight Sky & Crowd Silhouette Tier */}
            <rect x={0} y={0} width={192} height={108} fill="#09152b" />
            <rect x={0} y={0} width={192} height={38} fill="#0e2144" />
            <rect x={0} y={38} width={192} height={24} fill="#162e59" />

            {/* Blazing Floodlight Cones */}
            <polygon points="8,0 78,66 42,84 0,14" fill="#38bdf8" opacity={0.14} />
            <polygon points="184,0 114,66 150,84 192,14" fill="#fde047" opacity={0.14} />
            <rect x={6} y={3} width={14} height={5} fill="#e0f2fe" />
            <rect x={172} y={3} width={14} height={5} fill="#fef08a" />

            {/* Dynamic Action Speed Lines */}
            <rect x={0} y={14} width={192} height={2} fill={framePalette.rayColor} opacity={0.18} />
            <rect x={0} y={24} width={192} height={1} fill="#ffffff" opacity={0.16} />
            <rect x={0} y={34} width={192} height={2} fill={framePalette.rayColor} opacity={0.22} />
            <rect x={0} y={48} width={192} height={1} fill="#ffffff" opacity={0.18} />
            <rect x={0} y={60} width={192} height={2} fill={framePalette.rayColor} opacity={0.2} />

            {/* Cheering Crowd Pixels in Club Colors */}
            {Array.from({ length: 32 }).map((_, i) => (
              <g key={`cr_${i}`}>
                <rect
                  x={i * 6 + 1}
                  y={42 + ((i * 3) % 5)}
                  width={4}
                  height={4}
                  fill={i % 3 === 0 ? club.primaryColor : i % 2 === 0 ? club.accentColor : club.secondaryColor}
                />
                <rect x={i * 6 + 2} y={39 + ((i * 3) % 5)} width={2} height={2} fill="#f9cba1" />
              </g>
            ))}

            {/* Stadium Perimeter & Lush Pixel Turf */}
            <rect x={0} y={62} width={192} height={4} fill="#071022" />
            <rect x={10} y={63} width={44} height={2} fill={club.accentColor} />
            <rect x={74} y={63} width={44} height={2} fill="#38bdf8" />
            <rect x={138} y={63} width={44} height={2} fill="#10b981" />

            <rect x={0} y={66} width={192} height={42} fill="#138246" />
            <rect x={0} y={76} width={192} height={10} fill="#189c54" />
            <rect x={0} y={96} width={192} height={12} fill="#189c54" />
            <rect x={0} y={66} width={192} height={2} fill="#f8fafc" />

            {/* Scene Backdrop Props */}
            {isGoal && (
              <>
                {/* Background Goal Frame & Ball Resting in Net */}
                <rect x={8} y={40} width={34} height={28} fill="rgba(15,23,42,0.55)" />
                <rect x={8} y={40} width={34} height={2} fill="#ffffff" />
                <rect x={40} y={40} width={2} height={28} fill="#ffffff" />
                {Array.from({ length: 6 }).map((_, ni) => (
                  <rect key={`gnv_${ni}`} x={12 + ni * 5} y={42} width={1} height={25} fill="#cbd5e1" opacity={0.45} />
                ))}
                {Array.from({ length: 5 }).map((_, ni) => (
                  <rect key={`gnh_${ni}`} x={10} y={45 + ni * 5} width={30} height={1} fill="#cbd5e1" opacity={0.45} />
                ))}
                <rect x={16} y={58} width={6} height={6} fill="#ffffff" />
                <rect x={18} y={60} width={2} height={2} fill="#0f172a" />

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

            {isAssist && (
              <>
                {/* Glowing Pass Trail Arc */}
                <rect x={68} y={68} width={52} height={2} fill="#38bdf8" />
                <rect x={76} y={65} width={38} height={2} fill="#fde047" />
                <rect x={118} y={64} width={6} height={6} fill="#ffffff" />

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

            {!isGoal && !isAssist && (
              <>
                {/* Goal Net Behind Hero Goalkeeper */}
                <rect x={22} y={24} width={148} height={44} fill="rgba(9, 14, 28, 0.55)" />
                <rect x={22} y={24} width={148} height={3} fill="#ffffff" />
                <rect x={22} y={24} width={3} height={44} fill="#ffffff" />
                <rect x={167} y={24} width={3} height={44} fill="#ffffff" />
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

            {/* Golden / Cyan / Emerald Pixel Spark & Confetti Particles */}
            {[
              [22, 16, '#fde047', 3],
              [48, 22, '#38bdf8', 2],
              [66, 12, '#fde047', 3],
              [122, 15, '#34d399', 3],
              [148, 21, '#fde047', 2],
              [170, 14, '#fb7185', 3],
              [28, 86, '#fde047', 3],
              [162, 82, '#38bdf8', 3],
              [108, 10, '#ffffff', 2],
              [84, 8, '#fde047', 2],
            ].map(([pxPos, pyPos, col, sz], idx) => (
              <rect
                key={`sp_${idx}`}
                x={Number(pxPos)}
                y={Number(pyPos)}
                width={Number(sz)}
                height={Number(sz)}
                fill={String(col)}
              />
            ))}
          </svg>

          {/* Bold Animated Heroic Banner Overlay */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/92 to-transparent px-4 pt-6 pb-3 text-center space-y-1">
            <div className={`inline-block ${framePalette.badgeBg} px-4 py-1.5 animate-banner-slam`}>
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
              reducedMotion ? 'w-full' : 'animate-cutin-timer'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
