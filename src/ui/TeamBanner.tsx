import type { ReactNode } from 'react';
import { enforceThaiBilateralSpacing, tr } from '../data/i18n';
import { getClubDisplayName, getStadiumDisplayName } from '../engine/careerEngine';
import type { Club, Language } from '../engine/types';
import { PixelClubCrest } from './PixelPortrait';

function normalizeHex(hex: string | undefined, fallback = '#2563eb'): string {
  const clean = (hex || fallback).trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(clean) ? clean : fallback;
}

type TeamBannerProps = {
  club: Club;
  language: Language;
  subtitle?: string;
  badgeLabel?: string;
  compact?: boolean;
  className?: string;
  rightSlot?: ReactNode;
};

/**
 * Sleek 16-bit sports-editorial club cover banner with pixel stadium architecture,
 * club color weave, floodlight rays, and framed crest pedestal.
 */
export function TeamBanner({
  club,
  language,
  subtitle,
  badgeLabel,
  compact = false,
  className = '',
  rightSlot,
}: TeamBannerProps) {
  const pri = normalizeHex(club.primaryColor, '#1d4ed8');
  const sec = normalizeHex(club.secondaryColor, '#f8fafc');
  const acc = normalizeHex(club.accentColor, '#facc15');
  const clubName = getClubDisplayName(club, language);
  const stadiumText = subtitle ?? `${getStadiumDisplayName(club, language)} (${club.stadiumCapacity.toLocaleString()})`;
  const cleanSubtitle = language === 'th' ? enforceThaiBilateralSpacing(stadiumText) : stadiumText;

  return (
    <div
      className={`relative overflow-hidden border-2 border-slate-950 bg-slate-950 shadow-[0_3px_0_#050a18] ${className}`}
      style={{ borderColor: acc }}
    >
      {/* 16-bit Stadium & Club Weave Pixel Backdrop */}
      <svg
        viewBox="0 0 240 64"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="absolute inset-0 w-full h-full pointer-events-none pixelated"
        aria-hidden="true"
      >
        <rect x={0} y={0} width={240} height={64} fill="#070d1d" />
        <rect x={0} y={0} width={240} height={18} fill="#0b1630" />
        <rect x={0} y={18} width={240} height={16} fill="#101f42" />
        <rect x={0} y={34} width={240} height={22} fill={pri} opacity={0.34} />

        {/* Subtle club-color diagonal weave ribbons on left & right flanks */}
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={`rw_${i}`}>
            <rect x={i * 12} y={0} width={5} height={64} fill={pri} opacity={0.28} />
            <rect x={i * 12 + 5} y={0} width={2} height={64} fill={sec} opacity={0.14} />
            <rect x={196 + i * 9} y={0} width={4} height={64} fill={pri} opacity={0.24} />
          </g>
        ))}

        {/* Pixel stadium roof canopy & twin floodlight trusses */}
        <rect x={0} y={6} width={240} height={3} fill="#1e293b" />
        <rect x={24} y={2} width={14} height={4} fill="#0f172a" />
        <rect x={26} y={3} width={10} height={2} fill="#fef08a" opacity={0.85} />
        <rect x={202} y={2} width={14} height={4} fill="#0f172a" />
        <rect x={204} y={3} width={10} height={2} fill="#fef08a" opacity={0.85} />

        {/* Floodlight pixel rays */}
        <polygon points="31,6 68,60 44,60" fill="#fef9c3" opacity={0.07} />
        <polygon points="209,6 196,60 172,60" fill="#fef9c3" opacity={0.07} />

        {/* Distant crowd tier dots */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((c) => (
          <rect
            key={`ct_${c}`}
            x={16 + c * 18}
            y={48 + (c % 2) * 2}
            width={4}
            height={2}
            fill={c % 3 === 0 ? acc : sec}
            opacity={0.38}
          />
        ))}

        {/* Pitch turf strip & accent trim */}
        <rect x={0} y={56} width={240} height={8} fill="#064e3b" opacity={0.75} />
        <rect x={0} y={56} width={240} height={1} fill={acc} opacity={0.85} />
        <rect x={0} y={60} width={240} height={1} fill="#34d399" opacity={0.35} />
      </svg>

      {/* Dark scrim for guaranteed high-contrast legibility */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-950/60 to-slate-950/80 pointer-events-none" />

      <div
        className={`relative z-10 flex items-center justify-between gap-3 ${
          compact ? 'px-3 py-2.5' : 'px-4 py-3'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="shrink-0 bg-slate-950/95 border-2 p-1 shadow-[0_2px_0_#050a18]"
            style={{ borderColor: sec }}
          >
            <PixelClubCrest club={club} size={compact ? 34 : 44} />
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="font-pixel text-[9px] px-1.5 py-0.5 border border-slate-950 shadow-[0_1px_0_#050a18] text-slate-950 font-bold"
                style={{ backgroundColor: acc }}
              >
                {club.shortCode}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-900/90 border border-slate-600 text-amber-200">
                {tr(language, `Tier ${club.tier}`, enforceThaiBilateralSpacing(`ดิวิชัน ${club.tier}`))}
              </span>
              {badgeLabel && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-950/90 border border-emerald-400/60 text-emerald-200">
                  {badgeLabel}
                </span>
              )}
            </div>
            <p
              className={`font-bold text-white truncate drop-shadow-[0_1px_0_#000000] ${
                compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
              }`}
            >
              {clubName}
            </p>
            <p className="text-[11px] text-sky-100/85 truncate">{cleanSubtitle}</p>
          </div>
        </div>

        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    </div>
  );
}

type MatchVsBannerProps = {
  homeClub: Club;
  awayClub: Club;
  language: Language;
  competitionTitle: string;
  weekLabel?: string;
  isDerby?: boolean;
  isNationalTeam?: boolean;
  homeGoals?: number;
  awayGoals?: number;
  compact?: boolean;
  rightSlot?: ReactNode;
};

/**
 * 16-bit sports-editorial Home vs Away matchup cover banner uniting both clubs'
 * colors, heraldic crests, floodlight stadium backdrop, and venue metadata.
 */
export function MatchVsBanner({
  homeClub,
  awayClub,
  language,
  competitionTitle,
  weekLabel,
  isDerby,
  isNationalTeam,
  homeGoals,
  awayGoals,
  compact = false,
  rightSlot,
}: MatchVsBannerProps) {
  const hPri = normalizeHex(homeClub.primaryColor, '#1d4ed8');
  const hAcc = normalizeHex(homeClub.accentColor, '#facc15');
  const aPri = normalizeHex(awayClub.primaryColor, '#dc2626');
  const aAcc = normalizeHex(awayClub.accentColor, '#38bdf8');
  const showScore = typeof homeGoals === 'number' && typeof awayGoals === 'number';
  const venueLabel = `${getStadiumDisplayName(homeClub, language)} · ${tr(
    language,
    'Cap.',
    'ความจุ',
  )} ${homeClub.stadiumCapacity.toLocaleString()}`;

  return (
    <div className="relative overflow-hidden border-2 border-slate-950 bg-slate-950 shadow-[0_3px_0_#050a18]">
      <svg
        viewBox="0 0 320 68"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="absolute inset-0 w-full h-full pointer-events-none pixelated"
        aria-hidden="true"
      >
        <rect x={0} y={0} width={160} height={68} fill="#081024" />
        <rect x={160} y={0} width={160} height={68} fill="#0b1021" />

        {/* Home & Away color blocks */}
        <polygon points="0,0 166,0 148,68 0,68" fill={hPri} opacity={0.32} />
        <polygon points="172,0 320,0 320,68 154,68" fill={aPri} opacity={0.32} />

        {/* Crisp stepped diagonal clash seam */}
        <polygon points="163,0 169,0 151,68 145,68" fill="#050a18" />
        <polygon points="164,0 166,0 148,68 146,68" fill="#facc15" opacity={0.75} />

        {/* Stadium floodlight towers */}
        <rect x={18} y={2} width={12} height={3} fill="#fef08a" opacity={0.75} />
        <rect x={290} y={2} width={12} height={3} fill="#fef08a" opacity={0.75} />
        <polygon points="24,5 76,62 42,62" fill="#fef9c3" opacity={0.07} />
        <polygon points="296,5 278,62 244,62" fill="#fef9c3" opacity={0.07} />

        {/* Pitch horizon bar */}
        <rect x={0} y={62} width={150} height={2} fill={hAcc} opacity={0.85} />
        <rect x={150} y={62} width={170} height={2} fill={aAcc} opacity={0.85} />
        <rect x={0} y={64} width={320} height={4} fill="#064e3b" opacity={0.8} />
      </svg>

      <div className="absolute inset-0 bg-slate-950/55 pointer-events-none" />

      <div className={`relative z-10 space-y-2 ${compact ? 'px-3 py-2.5' : 'px-4 py-3'}`}>
        {/* Top competition metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-emerald-300">
              {language === 'th' ? enforceThaiBilateralSpacing(competitionTitle) : competitionTitle}
            </span>
            {weekLabel && (
              <span className="text-slate-300 font-bold">
                · {language === 'th' ? enforceThaiBilateralSpacing(weekLabel) : weekLabel}
              </span>
            )}
            {isDerby && (
              <span className="bg-rose-700 text-rose-100 border border-rose-400/70 px-1.5 py-0.5 text-[10px] font-bold">
                {tr(language, 'DERBY', 'ดาร์บีแมตช์')}
              </span>
            )}
            {isNationalTeam && (
              <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold">
                {tr(language, 'NATIONAL TEAM', 'ทีมชาติ')}
              </span>
            )}
          </div>
          <span className="text-[10px] text-sky-200/85 truncate max-w-full">
            {language === 'th' ? enforceThaiBilateralSpacing(venueLabel) : venueLabel}
          </span>
        </div>

        {/* Center Home vs Away Crest Confrontation Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="bg-slate-950/90 border border-slate-600 p-1 shrink-0">
              <PixelClubCrest club={homeClub} size={compact ? 28 : 34} />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate drop-shadow-[0_1px_0_#000000]">
                {getClubDisplayName(homeClub, language)}
              </p>
              <p className="text-[10px] text-sky-200/80 font-bold">{homeClub.shortCode} · {tr(language, 'HOME', 'เจ้าบ้าน')}</p>
            </div>
          </div>

          <div className="shrink-0 px-2.5 py-1 bg-slate-950/95 border-2 border-amber-400 font-pixel text-xs sm:text-sm text-amber-300 shadow-[0_2px_0_#050a18] tabular-nums">
            {showScore ? `${homeGoals} - ${awayGoals}` : 'VS'}
          </div>

          <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate drop-shadow-[0_1px_0_#000000]">
                {getClubDisplayName(awayClub, language)}
              </p>
              <p className="text-[10px] text-sky-200/80 font-bold">{awayClub.shortCode} · {tr(language, 'AWAY', 'ทีมเยือน')}</p>
            </div>
            <div className="bg-slate-950/90 border border-slate-600 p-1 shrink-0">
              <PixelClubCrest club={awayClub} size={compact ? 28 : 34} />
            </div>
          </div>

          {rightSlot && <div className="shrink-0 pl-1">{rightSlot}</div>}
        </div>
      </div>
    </div>
  );
}
