import { HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import { getScrapbookKindLabel } from '../engine/scrapbookEngine';
import type { AppearanceConfig, Club, Language, ScrapbookEntry } from '../engine/types';
import { PixelClubCrest } from './PixelPortrait';

type PolaroidSnapshotProps = {
  entry: ScrapbookEntry;
  language: Language;
  size?: 'sm' | 'lg';
  selected?: boolean;
  onClick?: () => void;
};

function modIdx(n: number | undefined, len: number): number {
  const v = Math.trunc(n ?? 0);
  return ((v % len) + len) % len;
}

function PixelMiniPlayer({
  x,
  y,
  appearance,
  kitPrimary,
  kitSecondary,
  celebrating = false,
}: {
  x: number;
  y: number;
  appearance: AppearanceConfig;
  kitPrimary: string;
  kitSecondary: string;
  celebrating?: boolean;
}) {
  const skin = SKIN_PALETTES[modIdx(appearance.skinTone, SKIN_PALETTES.length)]!;
  const hair = HAIR_PALETTES[modIdx(appearance.hairColor, HAIR_PALETTES.length)]!;

  return (
    <g>
      {/* Shadow */}
      <rect x={x - 1} y={y + 20} width={10} height={2} fill="#052e16" opacity={0.65} />
      {/* Hair & Head */}
      <rect x={x + 1} y={y} width={6} height={2} fill={hair.base} />
      <rect x={x + 1} y={y + 2} width={6} height={5} fill={skin.base} />
      <rect x={x + 2} y={y + 4} width={1} height={1} fill="#0f172a" />
      <rect x={x + 5} y={y + 4} width={1} height={1} fill="#0f172a" />
      {/* Arms */}
      {celebrating ? (
        <>
          <rect x={x - 2} y={y + 2} width={2} height={6} fill={skin.base} />
          <rect x={x + 8} y={y + 2} width={2} height={6} fill={skin.base} />
        </>
      ) : (
        <>
          <rect x={x - 1} y={y + 8} width={2} height={5} fill={skin.base} />
          <rect x={x + 7} y={y + 8} width={2} height={5} fill={skin.base} />
        </>
      )}
      {/* Jersey */}
      <rect x={x + 1} y={y + 7} width={6} height={7} fill={kitPrimary} />
      <rect x={x + 3} y={y + 7} width={2} height={7} fill={kitSecondary} />
      {/* Shorts & Legs */}
      <rect x={x + 1} y={y + 14} width={6} height={3} fill={kitSecondary} />
      <rect x={x + 1} y={y + 17} width={2} height={3} fill={skin.deep} />
      <rect x={x + 5} y={y + 17} width={2} height={3} fill={skin.deep} />
    </g>
  );
}

function PolaroidPixelScene({ entry }: { entry: ScrapbookEntry }) {
  const { kind, primaryColor, secondaryColor, accentColor, playerAppearance, featuredTeammateAppearance } =
    entry;

  const skyTop =
    kind === 'farewell_retirement'
      ? '#4c1d95'
      : kind === 'first_major_trophy' || kind === 'golden_award'
        ? '#0f172a'
        : kind === 'injury_comeback'
          ? '#1e293b'
          : '#0c4a6e';
  const skyMid =
    kind === 'farewell_retirement'
      ? '#ea580c'
      : kind === 'first_major_trophy' || kind === 'golden_award'
        ? '#1e1b4b'
        : '#0369a1';

  return (
    <svg
      viewBox="0 0 120 80"
      className="w-full h-auto block pixelated bg-slate-950"
      shapeRendering="crispEdges"
    >
      {/* Sky */}
      <rect x={0} y={0} width={120} height={26} fill={skyTop} />
      <rect x={0} y={26} width={120} height={20} fill={skyMid} />

      {/* Floodlight Towers */}
      <rect x={8} y={6} width={3} height={36} fill="#334155" />
      <rect x={6} y={4} width={8} height={5} fill="#cbd5e1" />
      <rect x={7} y={5} width={6} height={3} fill="#fef08a" />
      <rect x={109} y={6} width={3} height={36} fill="#334155" />
      <rect x={106} y={4} width={8} height={5} fill="#cbd5e1" />
      <rect x={107} y={5} width={6} height={3} fill="#fef08a" />

      {/* Stadium Stands */}
      <rect x={0} y={34} width={120} height={12} fill="#1e293b" />
      {Array.from({ length: 24 }).map((_, i) => (
        <rect
          key={`crowd_${i}`}
          x={i * 5 + 1}
          y={i % 2 === 0 ? 36 : 39}
          width={3}
          height={3}
          fill={i % 3 === 0 ? primaryColor : i % 3 === 1 ? accentColor : '#cbd5e1'}
        />
      ))}

      {/* Advertising Hoarding */}
      <rect x={0} y={45} width={120} height={4} fill={primaryColor} />
      <rect x={0} y={46} width={120} height={1} fill={accentColor} />

      {/* Pitch Turf Stripes */}
      <rect x={0} y={49} width={120} height={31} fill="#15803d" />
      <rect x={0} y={55} width={120} height={7} fill="#16a34a" />
      <rect x={0} y={68} width={120} height={7} fill="#16a34a" />
      <rect x={0} y={50} width={120} height={1} fill="#dcfce7" opacity={0.6} />

      {/* Milestone Specific Pixel Prop */}
      {(kind === 'first_major_trophy' || kind === 'golden_award') && (
        <g>
          {/* Pedestal & Gold Trophy / Golden Orb */}
          <rect x={54} y={64} width={12} height={6} fill="#334155" />
          <rect x={55} y={65} width={10} height={4} fill="#fbbf24" />
          {kind === 'golden_award' ? (
            <>
              <rect x={55} y={48} width={10} height={10} fill="#f59e0b" />
              <rect x={57} y={50} width={6} height={6} fill="#fde047" />
              <rect x={58} y={58} width={4} height={6} fill="#d97706" />
            </>
          ) : (
            <>
              <rect x={53} y={45} width={14} height={10} fill="#fbbf24" />
              <rect x={55} y={47} width={10} height={6} fill="#fef08a" />
              <rect x={51} y={47} width={2} height={5} fill="#d97706" />
              <rect x={67} y={47} width={2} height={5} fill="#d97706" />
              <rect x={58} y={55} width={4} height={9} fill="#f59e0b" />
            </>
          )}
        </g>
      )}

      {(kind === 'pro_debut' || kind === 'first_goal_or_clean_sheet' || kind === 'injury_comeback') && (
        <g>
          {/* Goal Post & Ball */}
          <rect x={84} y={37} width={26} height={2} fill="#f8fafc" />
          <rect x={84} y={37} width={2} height={16} fill="#f8fafc" />
          <rect x={108} y={37} width={2} height={16} fill="#f8fafc" />
          <rect x={86} y={39} width={22} height={12} fill="#e2e8f0" opacity={0.35} />
          <rect x={64} y={64} width={5} height={5} fill="#f8fafc" />
          <rect x={66} y={66} width={2} height={2} fill="#0f172a" />
        </g>
      )}

      {kind === 'farewell_retirement' && (
        <g>
          {/* Glowing Golden Sunset Sun & Boots */}
          <rect x={52} y={14} width={16} height={16} fill="#fbbf24" />
          <rect x={55} y={17} width={10} height={10} fill="#fef08a" />
          <rect x={44} y={65} width={7} height={4} fill="#0f172a" />
          <rect x={45} y={64} width={4} height={2} fill="#f8fafc" />
        </g>
      )}

      {/* Confetti Particles */}
      {(kind === 'first_major_trophy' ||
        kind === 'squad_celebration' ||
        kind === 'golden_award' ||
        kind === 'first_goal_or_clean_sheet') && (
        <>
          <rect x={22} y={18} width={2} height={2} fill="#fbbf24" />
          <rect x={35} y={12} width={2} height={2} fill="#38bdf8" />
          <rect x={47} y={24} width={2} height={2} fill="#f43f5e" />
          <rect x={76} y={16} width={2} height={2} fill="#fbbf24" />
          <rect x={92} y={22} width={2} height={2} fill="#34d399" />
          <rect x={28} y={29} width={2} height={2} fill="#fde047" />
          <rect x={86} y={28} width={2} height={2} fill="#f472b6" />
        </>
      )}

      {/* Main Player Sprite */}
      <PixelMiniPlayer
        x={kind === 'first_major_trophy' || kind === 'golden_award' ? 38 : 42}
        y={49}
        appearance={playerAppearance}
        kitPrimary={primaryColor}
        kitSecondary={secondaryColor}
        celebrating={kind !== 'farewell_retirement'}
      />

      {/* Featured Teammate Sprite */}
      {featuredTeammateAppearance && (
        <PixelMiniPlayer
          x={kind === 'first_major_trophy' || kind === 'golden_award' ? 72 : 64}
          y={51}
          appearance={featuredTeammateAppearance}
          kitPrimary={primaryColor}
          kitSecondary={secondaryColor}
          celebrating={kind === 'squad_celebration' || kind === 'first_major_trophy'}
        />
      )}
    </svg>
  );
}

export function PolaroidSnapshot({
  entry,
  language,
  size = 'sm',
  selected = false,
  onClick,
}: PolaroidSnapshotProps) {
  const clubStub: Club = {
    id: entry.clubId,
    name: entry.clubName,
    nameTh: entry.clubNameTh,
    shortCode: entry.clubName.slice(0, 3).toUpperCase(),
    nationId: 'tha',
    leagueId: 'lg',
    tier: 1,
    reputation: 70,
    budget: 0,
    stadiumName: '',
    stadiumCapacity: 10000,
    tacticalStyle: 'counter',
    managerName: '',
    managerPatience: 50,
    primaryColor: entry.primaryColor,
    secondaryColor: entry.secondaryColor,
    accentColor: entry.accentColor,
    kitPattern: entry.kitPattern,
    crest: entry.crest,
    attackRating: 70,
    midfieldRating: 70,
    defenseRating: 70,
  };

  const displayClub = language === 'th' ? entry.clubNameTh : entry.clubName;
  const dateText = language === 'th' ? entry.dateLabelTh : entry.dateLabelEn;
  const kindText = getScrapbookKindLabel(entry.kind, language);
  const captionText = language === 'th' ? entry.captionTh : entry.captionEn;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`relative text-left bg-[#f4efe4] text-slate-900 border-2 border-[#c8bfa8] shadow-[4px_4px_0px_0px_rgba(9,14,28,0.85)] transition-transform ${
        size === 'lg' ? 'p-3.5 sm:p-4 max-w-md w-full mx-auto' : 'p-2.5 hover:-translate-y-0.5'
      } ${selected ? 'ring-2 ring-amber-400 border-amber-500' : ''}`}
    >
      {/* Masking tape piece at top */}
      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3 bg-amber-200/85 border border-amber-400/60" />

      {/* Polaroid Photo Window */}
      <div className="relative border-2 border-slate-900 bg-slate-950 overflow-hidden">
        <PolaroidPixelScene entry={entry} />

        {/* Corner Crest Stamp */}
        <div className="absolute top-1.5 left-1.5 bg-slate-950/85 border border-amber-400/50 p-0.5">
          <PixelClubCrest club={clubStub} size={size === 'lg' ? 28 : 20} />
        </div>

        {/* Top-right Badge */}
        <div className="absolute top-1.5 right-1.5 bg-slate-950/90 border border-amber-400/60 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 uppercase">
          {kindText}
        </div>

        {/* Bottom-right Score Stamp if match photo */}
        {entry.matchScore && (
          <div className="absolute bottom-1.5 right-1.5 bg-slate-950/90 border border-emerald-400/70 px-1.5 py-0.5 text-[10px] font-pixel text-emerald-300 tabular-nums">
            {entry.matchScore}
          </div>
        )}
      </div>

      {/* Polaroid Handwritten Margin Notes */}
      <div className={size === 'lg' ? 'pt-3 space-y-1.5' : 'pt-2 space-y-1'}>
        <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-600">
          <span className="truncate">{displayClub}</span>
          <span className="shrink-0 tabular-nums">{dateText}</span>
        </div>

        <p
          className={`${
            size === 'lg' ? 'text-xs sm:text-sm leading-relaxed' : 'text-[11px] leading-snug line-clamp-2'
          } font-medium text-slate-900`}
        >
          {captionText}
        </p>

        {entry.featuredTeammateName && (
          <div className="text-[10px] font-bold text-blue-800 pt-0.5">
            {language === 'th'
              ? `ร่วมเฟรม: ${entry.featuredTeammateName}`
              : `With: ${entry.featuredTeammateName}`}
          </div>
        )}
      </div>
    </Wrapper>
  );
}
