import { useMemo } from 'react';
import { enforceThaiBilateralSpacing, tr } from '../data/i18n';
import { inferEventBackdrop, inferEventDomain } from '../data/lifeEvents/helpers';
import type {
  AppearanceConfig,
  Club,
  Language,
  LifeEvent,
  LifeEventOutcomeTier,
  LifeEventSceneBackdrop,
  PlayerState,
  WorldState,
} from '../engine/types';
import { PixelIcon } from './PixelIcon';
import { PixelPortrait } from './PixelPortrait';

type EventSceneIllustrationProps = {
  event: LifeEvent;
  player: PlayerState;
  world: WorldState;
  language: Language;
  outcomeTier?: LifeEventOutcomeTier;
  isManagerMode?: boolean;
};

function hashCode(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildContextualNpc(
  event: LifeEvent,
  backdrop: LifeEventSceneBackdrop,
  player: PlayerState,
  world: WorldState,
  club: Club | undefined,
  language: Language,
): {
  appearance: AppearanceConfig;
  name: string;
  kitPrimary: string;
  kitSecondary: string;
  kitAccent: string;
  offPitch: boolean;
} {
  const domain = inferEventDomain(event);
  const h = hashCode(`${event.id}::${world.season}::${club?.id ?? 'club'}`);

  if (domain === 'locker_room') {
    const mate =
      world.teammates.find((t) => !t.isRival && t.roleTag === 'best_friend') ??
      world.teammates.find((t) => !t.isRival) ??
      world.teammates[0];
    if (mate) {
      return {
        appearance: mate.appearance,
        name: mate.name,
        kitPrimary: club?.primaryColor ?? '#1d4ed8',
        kitSecondary: club?.secondaryColor ?? '#f8fafc',
        kitAccent: club?.accentColor ?? '#fbbf24',
        offPitch: false,
      };
    }
  }

  if (domain === 'rivals_derbies') {
    const rivalMate = world.teammates.find((t) => t.isRival);
    const rivalClub = club?.rivalClubId ? world.clubs[club.rivalClubId] : undefined;
    const rivalProdigy = world.prodigyRivals?.[0];
    if (rivalProdigy && (event.bodyEn.includes('{eternalRivalName}') || h % 2 === 0)) {
      return {
        appearance: {
          skinTone: h % 6,
          hairStyle: (h >> 2) % 10,
          hairColor: (h >> 4) % 8,
          hairHighlight: 0,
          highlightColor: 0,
          faceShape: h % 4,
          eyebrowStyle: 2,
          eyeShape: 2,
          eyeColor: h % 5,
          facialHair: (h >> 3) % 4,
          expression: 3, // fierce
          marking: 0,
          accessory: 0,
          wristGear: 1,
          offPitchOutfit: 1,
          kitStyle: 1,
        },
        name: rivalProdigy.name,
        kitPrimary: rivalClub?.primaryColor ?? '#dc2626',
        kitSecondary: rivalClub?.secondaryColor ?? '#fef2f2',
        kitAccent: rivalClub?.accentColor ?? '#f59e0b',
        offPitch: false,
      };
    }
    if (rivalMate) {
      return {
        appearance: rivalMate.appearance,
        name: rivalMate.name,
        kitPrimary: rivalClub?.primaryColor ?? club?.primaryColor ?? '#b91c1c',
        kitSecondary: rivalClub?.secondaryColor ?? '#f8fafc',
        kitAccent: rivalClub?.accentColor ?? '#fbbf24',
        offPitch: false,
      };
    }
  }

  const baseNpcAppearance: AppearanceConfig = {
    skinTone: (h + 2) % 6,
    hairStyle: (h + 5) % 10,
    hairColor: (h + 3) % 8,
    hairHighlight: 0,
    highlightColor: 0,
    faceShape: (h + 1) % 4,
    eyebrowStyle: backdrop === 'medical_rehab' ? 1 : 2,
    eyeShape: h % 4,
    eyeColor: (h + 2) % 5,
    facialHair: domain === 'manager_boardroom' || domain === 'sponsors_finances' ? 2 : (h % 3),
    expression: backdrop === 'press_media' ? 1 : backdrop === 'boardroom_office' ? 4 : 2,
    marking: 0,
    accessory: backdrop === 'boardroom_office' || backdrop === 'medical_rehab' ? 2 : 0,
    wristGear: 0,
    offPitchOutfit: (h % 4) + 1,
    kitStyle: 0,
  };

  if (backdrop === 'press_media') {
    return {
      appearance: baseNpcAppearance,
      name: tr(language, 'Press Correspondent', 'ผู้สื่อข่าวภาคสนาม'),
      kitPrimary: '#0f172a',
      kitSecondary: '#38bdf8',
      kitAccent: '#fbbf24',
      offPitch: true,
    };
  }
  if (backdrop === 'boardroom_office') {
    return {
      appearance: baseNpcAppearance,
      name:
        domain === 'sponsors_finances'
          ? player.offPitch?.activeSponsor?.brandEn ??
            tr(language, 'Brand Executive', 'ผู้บริหารแบรนด์')
          : club?.managerName ?? tr(language, 'Club Director', 'บอร์ดบริหารสโมสร'),
      kitPrimary: '#1e293b',
      kitSecondary: '#e2e8f0',
      kitAccent: '#f59e0b',
      offPitch: true,
    };
  }
  if (backdrop === 'medical_rehab') {
    return {
      appearance: baseNpcAppearance,
      name: tr(language, 'Head Sports Physio', 'หัวหน้าทีมแพทย์'),
      kitPrimary: '#0ea5e9',
      kitSecondary: '#f8fafc',
      kitAccent: '#22d3ee',
      offPitch: true,
    };
  }
  if (backdrop === 'hometown_night') {
    return {
      appearance: {
        ...player.appearance,
        hairStyle: (player.appearance.hairStyle + 2) % 10,
        expression: 2,
        facialHair: 0,
        offPitchOutfit: 2,
      },
      name: tr(language, 'Family & Roots', 'ครอบครัวและบ้านเกิด'),
      kitPrimary: '#b45309',
      kitSecondary: '#fef3c7',
      kitAccent: '#f59e0b',
      offPitch: true,
    };
  }
  if (backdrop === 'international_stage') {
    const nation = world.nations.find((n) => n.id === player.birth.nationId);
    return {
      appearance: baseNpcAppearance,
      name:
        event.managerEraOnly
          ? tr(language, 'Touchline Staff', 'สตาฟฟ์โค้ชข้างสนาม')
          : tr(
              language,
              `${nation?.nameEn ?? 'National'} Camp`,
              enforceThaiBilateralSpacing(`แคมป์ทีมชาติ ${nation?.nameTh ?? ''}`).trim(),
            ),
      kitPrimary: nation?.primaryColor ?? '#1d4ed8',
      kitSecondary: nation?.secondaryColor ?? '#f8fafc',
      kitAccent: '#fbbf24',
      offPitch: Boolean(event.managerEraOnly),
    };
  }

  return {
    appearance: baseNpcAppearance,
    name: club?.managerName ?? tr(language, 'Head Coach', 'หัวหน้าผู้ฝึกสอน'),
    kitPrimary: club?.primaryColor ?? '#065f46',
    kitSecondary: club?.secondaryColor ?? '#f8fafc',
    kitAccent: club?.accentColor ?? '#fbbf24',
    offPitch: false,
  };
}

function renderPixelBackdropSvg(
  backdrop: LifeEventSceneBackdrop,
  clubPrimary: string,
  clubAccent: string,
) {
  switch (backdrop) {
    case 'locker_room':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#171b2e" />
          <rect x="0" y="0" width="360" height="12" fill="#0d111e" />
          {/* Warm overhead pixel strip lights */}
          <rect x="44" y="4" width="68" height="4" fill="#fef08a" />
          <rect x="146" y="4" width="68" height="4" fill="#fef08a" />
          <rect x="248" y="4" width="68" height="4" fill="#fef08a" />
          <rect x="44" y="8" width="68" height="2" fill="#f59e0b" opacity="0.45" />
          <rect x="146" y="8" width="68" height="2" fill="#f59e0b" opacity="0.45" />
          <rect x="248" y="8" width="68" height="2" fill="#f59e0b" opacity="0.45" />
          {/* Locker bays */}
          {[18, 68, 118, 202, 252, 302].map((x, idx) => (
            <g key={x}>
              <rect x={x} y="16" width="40" height="62" fill="#29314d" />
              <rect x={x + 2} y="18" width="36" height="58" fill="#1c2238" />
              <rect x={x + 6} y="22" width="28" height="6" fill="#0f1526" />
              {/* Hanging club jersey pixel silhouette */}
              <rect x={x + 12} y="32" width="16" height="22" fill={idx % 2 === 0 ? clubPrimary : '#334155'} />
              <rect x={x + 9} y="32" width="5" height="9" fill={idx % 2 === 0 ? clubPrimary : '#334155'} />
              <rect x={x + 26} y="32" width="5" height="9" fill={idx % 2 === 0 ? clubPrimary : '#334155'} />
              <rect x={x + 17} y="33" width="6" height="2" fill={clubAccent} />
            </g>
          ))}
          {/* Center tactics magnet board */}
          <rect x="162" y="18" width="36" height="28" fill="#cbd5e1" />
          <rect x="164" y="20" width="32" height="24" fill="#15803d" />
          <rect x="179" y="20" width="2" height="24" fill="#bbf7d0" opacity="0.7" />
          <rect x="169" y="26" width="3" height="3" fill="#fef08a" />
          <rect x="175" y="34" width="3" height="3" fill="#fef08a" />
          <rect x="186" y="29" width="3" height="3" fill="#f87171" />
          {/* Wooden dressing bench & tiled floor */}
          <rect x="0" y="78" width="360" height="32" fill="#121827" />
          <rect x="12" y="74" width="336" height="6" fill="#92400e" />
          <rect x="12" y="74" width="336" height="2" fill="#d97706" />
          <rect x="28" y="80" width="6" height="12" fill="#451a03" />
          <rect x="177" y="80" width="6" height="12" fill="#451a03" />
          <rect x="326" y="80" width="6" height="12" fill="#451a03" />
        </>
      );
    case 'press_media':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#0c1224" />
          {/* Broadcast step-and-repeat sponsor wall */}
          <rect x="14" y="10" width="332" height="66" fill="#172554" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i}>
              <rect x={26 + i * 46} y="18" width="32" height="10" fill="#1e3a8a" />
              <rect x={26 + i * 46} y="36" width="32" height="10" fill="#1e40af" />
              <rect x={28 + i * 46} y="21" width="12" height="4" fill={clubAccent} opacity="0.65" />
            </g>
          ))}
          {/* Studio flash sparkles */}
          <rect x="52" y="12" width="4" height="4" fill="#ffffff" />
          <rect x="50" y="14" width="8" height="2" fill="#e0f2fe" />
          <rect x="302" y="14" width="4" height="4" fill="#ffffff" />
          <rect x="300" y="16" width="8" height="2" fill="#fde68a" />
          {/* Camera silhouettes & broadcast desk */}
          <rect x="126" y="56" width="108" height="22" fill="#0f172a" />
          <rect x="126" y="56" width="108" height="3" fill="#38bdf8" />
          <rect x="150" y="44" width="4" height="12" fill="#94a3b8" />
          <rect x="148" y="42" width="8" height="4" fill="#ef4444" />
          <rect x="204" y="44" width="4" height="12" fill="#94a3b8" />
          <rect x="202" y="42" width="8" height="4" fill="#22c55e" />
          <rect x="0" y="78" width="360" height="32" fill="#090d1a" />
          <rect x="164" y="64" width="32" height="8" fill={clubPrimary} />
        </>
      );
    case 'stadium_tunnel':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#111625" />
          {/* Concrete tunnel archway */}
          <rect x="0" y="0" width="110" height="110" fill="#1e2436" />
          <rect x="250" y="0" width="110" height="110" fill="#1e2436" />
          <rect x="110" y="0" width="140" height="16" fill="#283047" />
          {/* Bright stadium exit */}
          <rect x="116" y="16" width="128" height="62" fill="#1e3a8a" />
          <rect x="116" y="16" width="128" height="24" fill="#0f172a" />
          {/* Floodlights at stadium exit */}
          <rect x="128" y="20" width="14" height="6" fill="#fef9c3" />
          <rect x="218" y="20" width="14" height="6" fill="#fef9c3" />
          {/* Crowd silhouettes */}
          <rect x="116" y="40" width="128" height="14" fill="#334155" />
          <rect x="122" y="44" width="116" height="4" fill={clubAccent} opacity="0.5" />
          {/* Pitch glow */}
          <rect x="116" y="54" width="128" height="24" fill="#16a34a" />
          <rect x="116" y="60" width="128" height="6" fill="#22c55e" />
          {/* Tunnel floor and club stripes */}
          <rect x="0" y="78" width="360" height="32" fill="#0d1321" />
          <rect x="100" y="78" width="160" height="32" fill="#15803d" opacity="0.35" />
          <rect x="18" y="26" width="70" height="8" fill={clubPrimary} />
          <rect x="272" y="26" width="70" height="8" fill={clubPrimary} />
        </>
      );
    case 'boardroom_office':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#131624" />
          {/* Panoramic glass skyline window */}
          <rect x="86" y="8" width="188" height="58" fill="#0c1936" />
          <rect x="84" y="6" width="192" height="2" fill="#475569" />
          <rect x="84" y="66" width="192" height="3" fill="#475569" />
          {/* City skyscrapers & lights */}
          {[96, 118, 138, 166, 194, 218, 242].map((bx, idx) => (
            <g key={bx}>
              <rect x={bx} y={24 + (idx % 3) * 8} width="18" height={42 - (idx % 3) * 8} fill="#1e293b" />
              <rect x={bx + 4} y={30 + (idx % 3) * 8} width="3" height="3" fill="#fde047" />
              <rect x={bx + 11} y={36 + (idx % 3) * 8} width="3" height="3" fill="#38bdf8" />
            </g>
          ))}
          {/* Framed trophy poster & digital wall screen */}
          <rect x="20" y="16" width="44" height="34" fill="#27272a" />
          <rect x="23" y="19" width="38" height="28" fill="#0f172a" />
          <rect x="38" y="25" width="8" height="12" fill="#fbbf24" />
          <rect x="296" y="16" width="44" height="34" fill="#27272a" />
          <rect x="299" y="19" width="38" height="28" fill="#064e3b" />
          <rect x="305" y="25" width="26" height="4" fill="#34d399" />
          <rect x="305" y="33" width="18" height="4" fill="#fbbf24" />
          {/* Mahogany boardroom desk */}
          <rect x="0" y="78" width="360" height="32" fill="#0b0f1c" />
          <rect x="92" y="68" width="176" height="16" fill="#451a03" />
          <rect x="92" y="68" width="176" height="3" fill="#b45309" />
          <rect x="166" y="64" width="28" height="4" fill="#e2e8f0" />
        </>
      );
    case 'medical_rehab':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#0b1829" />
          <rect x="12" y="8" width="336" height="70" fill="#10253f" />
          {/* Clinical wall tiles & cross */}
          <rect x="168" y="16" width="24" height="24" fill="#0f172a" />
          <rect x="177" y="20" width="6" height="16" fill="#ef4444" />
          <rect x="172" y="25" width="16" height="6" fill="#ef4444" />
          {/* ECG telemetry screen */}
          <rect x="110" y="18" width="46" height="26" fill="#020617" />
          <rect x="112" y="20" width="42" height="22" fill="#064e3b" />
          <rect x="116" y="31" width="10" height="2" fill="#34d399" />
          <rect x="126" y="24" width="4" height="9" fill="#34d399" />
          <rect x="130" y="31" width="4" height="7" fill="#34d399" />
          <rect x="134" y="31" width="16" height="2" fill="#34d399" />
          {/* Cryo / MRI scanner bay */}
          <rect x="206" y="18" width="46" height="32" fill="#1e293b" />
          <rect x="214" y="24" width="30" height="18" fill="#0ea5e9" opacity="0.45" />
          <rect x="218" y="28" width="22" height="10" fill="#bae6fd" opacity="0.6" />
          {/* Physio treatment table */}
          <rect x="118" y="62" width="124" height="8" fill="#38bdf8" />
          <rect x="128" y="70" width="8" height="12" fill="#64748b" />
          <rect x="224" y="70" width="8" height="12" fill="#64748b" />
          <rect x="0" y="78" width="360" height="32" fill="#091526" />
        </>
      );
    case 'hometown_night':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#10152b" />
          <rect x="0" y="0" width="360" height="44" fill="#1a1f3d" />
          {/* Pixel stars & crescent moon */}
          <rect x="48" y="10" width="2" height="2" fill="#fef08a" />
          <rect x="112" y="16" width="2" height="2" fill="#e2e8f0" />
          <rect x="184" y="8" width="2" height="2" fill="#fef08a" />
          <rect x="242" y="18" width="2" height="2" fill="#e2e8f0" />
          <rect x="298" y="10" width="10" height="10" fill="#fde047" />
          <rect x="302" y="10" width="8" height="8" fill="#1a1f3d" />
          {/* Nostalgic neighborhood houses & warm porch lanterns */}
          <rect x="108" y="34" width="60" height="44" fill="#292524" />
          <rect x="102" y="26" width="72" height="10" fill="#7c2d12" />
          <rect x="120" y="44" width="14" height="12" fill="#fbbf24" />
          <rect x="146" y="44" width="14" height="12" fill="#f59e0b" />
          <rect x="192" y="38" width="58" height="40" fill="#1e293b" />
          <rect x="188" y="30" width="66" height="9" fill="#475569" />
          <rect x="204" y="48" width="12" height="12" fill="#fde047" />
          {/* Street lamp */}
          <rect x="178" y="24" width="3" height="54" fill="#64748b" />
          <rect x="175" y="22" width="9" height="4" fill="#fef08a" />
          {/* Cobblestone night street */}
          <rect x="0" y="78" width="360" height="32" fill="#0c0f1d" />
          <rect x="0" y="78" width="360" height="2" fill="#475569" />
        </>
      );
    case 'international_stage':
      return (
        <>
          <rect x="0" y="0" width="360" height="110" fill="#0b132b" />
          {/* Grand tournament stands */}
          <rect x="0" y="14" width="360" height="46" fill="#1e293b" />
          <rect x="0" y="18" width="360" height="8" fill={clubPrimary} opacity="0.7" />
          <rect x="0" y="30" width="360" height="8" fill={clubAccent} opacity="0.55" />
          <rect x="0" y="42" width="360" height="8" fill="#38bdf8" opacity="0.45" />
          {/* Floodlights & gold confetti */}
          <rect x="40" y="4" width="30" height="6" fill="#fef9c3" />
          <rect x="290" y="4" width="30" height="6" fill="#fef9c3" />
          <rect x="140" y="18" width="4" height="4" fill="#fbbf24" />
          <rect x="168" y="24" width="4" height="4" fill="#38bdf8" />
          <rect x="196" y="16" width="4" height="4" fill="#f472b6" />
          <rect x="218" y="26" width="4" height="4" fill="#fbbf24" />
          {/* National pitch */}
          <rect x="0" y="60" width="360" height="50" fill="#15803d" />
          <rect x="0" y="74" width="360" height="16" fill="#16a34a" />
          <rect x="179" y="60" width="2" height="50" fill="#dcfce7" opacity="0.75" />
          <rect x="140" y="80" width="80" height="2" fill="#dcfce7" opacity="0.55" />
        </>
      );
    case 'training_pitch':
    default:
      return (
        <>
          <rect x="0" y="0" width="360" height="54" fill="#0f1d38" />
          {/* Stadium floodlights */}
          <rect x="52" y="8" width="4" height="46" fill="#475569" />
          <rect x="44" y="6" width="20" height="6" fill="#fef9c3" />
          <rect x="304" y="8" width="4" height="46" fill="#475569" />
          <rect x="296" y="6" width="20" height="6" fill="#fef9c3" />
          {/* Scoreboard */}
          <rect x="144" y="12" width="72" height="26" fill="#090d1a" />
          <rect x="146" y="14" width="68" height="22" fill="#1e293b" />
          <rect x="152" y="18" width="22" height="5" fill={clubPrimary} />
          <rect x="186" y="18" width="22" height="5" fill={clubAccent} />
          <rect x="158" y="27" width="44" height="4" fill="#34d399" />
          {/* Crisp mowed training turf */}
          <rect x="0" y="54" width="360" height="56" fill="#15803d" />
          <rect x="0" y="64" width="360" height="14" fill="#16a34a" />
          <rect x="0" y="90" width="360" height="20" fill="#166534" />
          {/* Touchline & cones */}
          <rect x="0" y="54" width="360" height="2" fill="#bbf7d0" />
          <rect x="136" y="78" width="6" height="6" fill="#f97316" />
          <rect x="177" y="84" width="6" height="6" fill="#f97316" />
          <rect x="218" y="78" width="6" height="6" fill="#f97316" />
        </>
      );
  }
}

export function EventSceneIllustration({
  event,
  player,
  world,
  language,
  outcomeTier,
  isManagerMode = false,
}: EventSceneIllustrationProps) {
  const club = world.clubs[player.contract.clubId];
  const backdrop = inferEventBackdrop(event);
  const npc = useMemo(
    () => buildContextualNpc(event, backdrop, player, world, club, language),
    [event, backdrop, player, world, club, language],
  );

  const playerOutfitOffPitch =
    isManagerMode ||
    backdrop === 'press_media' ||
    backdrop === 'boardroom_office' ||
    backdrop === 'hometown_night';

  const frameBorderClass =
    outcomeTier === 'critical'
      ? 'border-amber-400 shadow-[inset_0_0_24px_rgba(251,191,36,0.28)]'
      : outcomeTier === 'backfire'
        ? 'border-rose-500 shadow-[inset_0_0_24px_rgba(244,63,94,0.28)]'
        : outcomeTier === 'success'
          ? 'border-emerald-400 shadow-[inset_0_0_20px_rgba(52,211,153,0.22)]'
          : 'border-slate-600';

  return (
    <div
      className={`relative overflow-hidden border-2 bg-slate-950 ${frameBorderClass}`}
      data-scene-backdrop={backdrop}
    >
      {/* Crisp 360x110 16-bit SVG background */}
      <svg
        viewBox="0 0 360 110"
        shapeRendering="crispEdges"
        className="w-full h-28 sm:h-32 block pixelated select-none"
        aria-hidden="true"
      >
        {renderPixelBackdropSvg(
          backdrop,
          club?.primaryColor ?? '#2563eb',
          club?.accentColor ?? '#fbbf24',
        )}
      </svg>

      {/* Left & Right Portrait Stage */}
      <div className="absolute inset-0 flex items-center justify-between px-3 sm:px-5 pointer-events-none">
        {/* Player Portrait Pedestal */}
        <div className="flex items-end gap-2">
          <div className="bg-slate-950/90 border-2 border-amber-400/80 p-0.5 shadow-[0_3px_0_#04070e]">
            <PixelPortrait
              appearance={player.appearance}
              kitPrimary={club?.primaryColor ?? '#2563eb'}
              kitSecondary={club?.secondaryColor ?? '#f8fafc'}
              kitAccent={club?.accentColor ?? '#fbbf24'}
              kitPattern={club?.kitPattern}
              injured={Boolean(player.injury) && backdrop === 'medical_rehab'}
              captain={player.contract.squadRole === 'captain'}
              mood={
                outcomeTier === 'critical'
                  ? 'cheerful'
                  : outcomeTier === 'backfire'
                    ? 'tense'
                    : 'determined'
              }
              previewOutfitMode={playerOutfitOffPitch ? 'off_pitch' : 'match_kit'}
              size={64}
              goldFrame={false}
            />
          </div>
          <div className="hidden sm:block bg-slate-950/85 border border-amber-400/60 px-2 py-0.5 mb-1 max-w-[110px]">
            <p className="text-[10px] font-bold text-amber-200 truncate">{player.name}</p>
          </div>
        </div>

        {/* Center Scene Icon */}
        <div className="flex flex-col items-center justify-center bg-slate-950/85 border-2 border-slate-500/80 p-1.5 shadow-[0_3px_0_#04070e]">
          <PixelIcon id={event.icon} size={20} />
        </div>

        {/* Counterpart NPC Portrait Pedestal */}
        <div className="flex items-end gap-2">
          <div className="hidden sm:block bg-slate-950/85 border border-sky-400/60 px-2 py-0.5 mb-1 max-w-[120px] text-right">
            <p className="text-[10px] font-bold text-sky-200 truncate">{npc.name}</p>
          </div>
          <div className="bg-slate-950/90 border-2 border-sky-400/75 p-0.5 shadow-[0_3px_0_#04070e]">
            <PixelPortrait
              appearance={npc.appearance}
              kitPrimary={npc.kitPrimary}
              kitSecondary={npc.kitSecondary}
              kitAccent={npc.kitAccent}
              previewOutfitMode={npc.offPitch ? 'off_pitch' : 'match_kit'}
              size={64}
              goldFrame={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
