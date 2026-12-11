import { useEffect, useState } from 'react';
import { enforceThaiBilateralSpacing, tr } from '../../data/i18n';
import { LEGACY_BUCKET_LIST, computeRetirementStatueTier } from '../../data/legacyBucketList';
import { pixelAudio } from '../../engine/audio';
import { resolveFixtureClub } from '../../engine/careerEngine';
import { DIFFICULTY_PROFILES, LEGEND_BADGE_CATALOG } from '../../engine/difficultyConfig';
import { formatCleanClubShortCode } from '../../engine/worldGen';
import type {
  Club,
  ClubCrestShape,
  ClubCrestSymbol,
  ClubKitPattern,
  CustomClubDraft,
  Language,
  ManagerEntryPath,
  PlayerState,
  WorldState,
} from '../../engine/types';
import { AnimatedNumber, usePixelFx } from '../PixelFx';
import { CareerScrapbookModal } from '../CareerScrapbookModal';
import { PixelIcon } from '../PixelIcon';
import { PixelPortrait } from '../PixelPortrait';
import { PixelTrophy } from '../PixelTrophy';
import { PolaroidSnapshot } from '../PolaroidSnapshot';
import { TeamBanner } from '../TeamBanner';
import { TrophyCabinetPanel } from '../TrophyCabinetPanel';

type EndingPageProps = {
  language: Language;
  player: PlayerState;
  world: WorldState;
  onBecomeManager: (
    path?: ManagerEntryPath,
    options?: { offerId?: string; customClub?: CustomClubDraft },
  ) => void;
  onViewHallOfFame: () => void;
  onReturnToTitle: () => void;
};

const COLOR_SWATCHES = [
  '#dc2626',
  '#2563eb',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#0f172a',
  '#f8fafc',
  '#0891b2',
];

const KIT_PATTERNS: ClubKitPattern[] = [
  'solid',
  'stripes',
  'hoops',
  'halved',
  'sash',
  'band',
  'sleeves',
];

const CREST_SHAPES: ClubCrestShape[] = [
  'shield',
  'heater',
  'diamond',
  'circle',
  'banner',
  'crowned',
];

const CREST_SYMBOLS: ClubCrestSymbol[] = [
  'lion',
  'eagle',
  'phoenix',
  'dragon',
  'star',
  'crown',
  'wolf',
  'trident',
];

export function EndingPage({
  language,
  player,
  world,
  onBecomeManager,
  onViewHallOfFame,
  onReturnToTitle,
}: EndingPageProps) {
  const club = resolveFixtureClub(player.contract.clubId, world);
  const ending = player.ending;
  const { emitConfetti } = usePixelFx();
  const [showScrapbook, setShowScrapbook] = useState(false);

  const [selectedPath, setSelectedPath] = useState<ManagerEntryPath>('current_club');
  const [customDraft, setCustomDraft] = useState<CustomClubDraft>(() => {
    const defaultLg =
      world.leagues.find((l) => l.nationId === player.birth.nationId && l.tier >= 2) ??
      world.leagues.find((l) => l.nationId === player.birth.nationId) ??
      world.leagues[0]!;
    return {
      nameEn: `${player.name.split(' ')[0] || 'Legend'} Athletic FC`,
      nameTh: enforceThaiBilateralSpacing(`${player.name.split(' ')[0] || 'ตำนาน'} แอธเลติก เอฟซี`),
      shortCode: formatCleanClubShortCode(player.name.slice(0, 3) || 'LEG', 'LEG'),
      stadiumNameEn: `${player.name.split(' ')[0] || 'Legend'} Arena`,
      stadiumNameTh: enforceThaiBilateralSpacing(`สนามกีฬา${player.name.split(' ')[0] || 'ตำนาน'}`),
      nationId: defaultLg.nationId,
      leagueId: defaultLg.id,
      primaryColor: '#059669',
      secondaryColor: '#f8fafc',
      accentColor: '#facc15',
      kitPattern: 'sash',
      crest: {
        shape: 'shield',
        pattern: 'sash',
        symbol: 'phoenix',
      },
    };
  });

  useEffect(() => {
    pixelAudio.playSfx('celebrate');
    emitConfetti();
  }, [emitConfetti]);

  const previewClub: Club = {
    ...club,
    id: 'preview_custom_club',
    name: customDraft.nameEn || 'Founder FC',
    nameTh: customDraft.nameTh || 'สโมสรก่อตั้งใหม่',
    shortCode: formatCleanClubShortCode(customDraft.shortCode || 'FND', customDraft.nameEn || 'Founder FC'),
    primaryColor: customDraft.primaryColor,
    secondaryColor: customDraft.secondaryColor,
    accentColor: customDraft.accentColor,
    kitPattern: customDraft.kitPattern,
    crest: customDraft.crest,
  };

  return (
    <div className="min-h-screen pt-16 sm:pt-8 pb-8 px-3 sm:px-6 max-w-4xl mx-auto space-y-6">
      <div className="pixel-panel-gold p-6 sm:p-8 text-center space-y-5 overflow-hidden">
        <div className="pixel-header-gradient -mx-6 sm:-mx-8 -mt-6 sm:-mt-8 h-2.5 border-b-2 border-amber-300/40" />

        <div className="flex justify-center">
          <span className="animate-float-bob">
            <PixelIcon id={ending?.icon ?? 'trophy'} size={48} />
          </span>
        </div>

        <p className="font-pixel text-xs text-amber-200 tracking-wider">
          {tr(language, 'CAREER LEGACY SEALED', 'ปิดฉากเส้นทางนักฟุตบอล')}
        </p>

        <h1 className="pixel-title-extrude text-xl sm:text-3xl font-bold text-white [text-wrap:balance]">
          {ending
            ? tr(language, ending.titleEn, ending.titleTh)
            : tr(language, 'Football Legend', 'ตำนานลูกหนัง')}
        </h1>

        <div className="flex flex-col items-center gap-2.5">
          <div className="pixel-well p-2">
            <PixelPortrait
              appearance={player.appearance}
              kitPrimary={club?.primaryColor}
              kitSecondary={club?.secondaryColor}
              kitAccent={club?.accentColor}
              kitPattern={club?.kitPattern}
              captain={player.contract.squadRole === 'captain' || player.nationalCaptain}
              mood="confident"
              size={116}
            />
          </div>
          {club && (
            <div className="w-full max-w-md text-left">
              <TeamBanner
                club={club}
                language={language}
                compact
                badgeLabel={tr(language, 'FINAL CLUB', 'สโมสรสุดท้าย')}
              />
            </div>
          )}
        </div>

        <div className="pixel-panel-ivory p-4 max-w-2xl mx-auto">
          <p className="text-sm sm:text-base text-slate-900 font-bold leading-relaxed">
            {ending
              ? tr(language, ending.epilogueEn, ending.epilogueTh)
              : tr(
                  language,
                  'After years of dedication on the pitch, your football boots are hung up with pride and lasting memories.',
                  'หลังจากทุ่มเทแรงกายแรงใจบนผืนหญ้ามายาวนาน เส้นทางนักฟุตบอลอาชีพของคุณได้ปิดฉากลงอย่างภาคภูมิและน่าจดจำ',
                )}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="pixel-well p-3">
            <p className="text-xs text-sky-200 font-bold">{tr(language, 'Appearances', 'ลงสนาม')}</p>
            <p className="font-pixel text-sm text-white mt-1.5 tabular-nums">
              <AnimatedNumber value={player.careerAppearances} />
            </p>
          </div>
          <div className="pixel-well p-3">
            <p className="text-xs text-emerald-200 font-bold">{tr(language, 'Goals / Ast', 'ประตู / แอสซิสต์')}</p>
            <p className="font-pixel text-sm text-emerald-300 mt-1.5 tabular-nums">
              <AnimatedNumber value={player.careerGoals} /> /{' '}
              <AnimatedNumber value={player.careerAssists} />
            </p>
          </div>
          <div className="pixel-well p-3">
            <p className="text-xs text-amber-200 font-bold">{tr(language, 'Trophies', 'ถ้วยแชมป์')}</p>
            <p className="font-pixel text-sm text-amber-300 mt-1.5 tabular-nums">
              <AnimatedNumber value={player.trophiesWon.length} />
            </p>
          </div>
          <div className="pixel-mythic-frame p-3">
            <p className="text-xs text-cyan-200 font-bold">{tr(language, 'Legacy Score', 'คะแนนตำนาน')}</p>
            <p className="font-pixel text-sm text-amber-300 mt-1.5 tabular-nums">
              <AnimatedNumber value={ending?.legacyScore ?? 0} />
            </p>
          </div>
        </div>

        {/* Retirement Statue, Legacy Bucket List & Legend Badges */}
        {(() => {
          const bktCount = Object.keys(player.legacyBucketList ?? {}).length;
          const statueTier =
            player.retirementStatueTier ?? computeRetirementStatueTier(player.legacyBucketList);
          const diffProf = DIFFICULTY_PROFILES[player.difficultyMode ?? 'normal'];
          const badges = player.legendBadges ?? [];
          const tierBorder =
            statueTier === 'mythic'
              ? 'pixel-mythic-frame'
              : statueTier === 'gold'
                ? 'pixel-panel-gold'
                : statueTier === 'silver'
                  ? 'pixel-panel border-cyan-400'
                  : 'pixel-panel border-amber-700';
          const tierNameEn =
            statueTier === 'mythic'
              ? 'MYTHIC IMMORTAL STATUE'
              : statueTier === 'gold'
                ? 'GOLDEN LEGEND STATUE'
                : statueTier === 'silver'
                  ? 'SILVER HERO STATUE'
                  : 'BRONZE PIONEER STATUE';
          const tierNameTh = enforceThaiBilateralSpacing(
            statueTier === 'mythic'
              ? 'รูปปั้นตำนานระดับมหากาพย์ Mythic'
              : statueTier === 'gold'
                ? 'รูปปั้นตำนานทองคำ'
                : statueTier === 'silver'
                  ? 'รูปปั้นวีรบุรุษเงิน'
                  : 'รูปปั้นผู้บุกเบิกสัมฤทธิ์',
          );
          return (
            <div className={`${tierBorder} p-4 text-left flex flex-col sm:flex-row items-center gap-4`}>
              <div className="pixel-well p-2.5 shrink-0 flex flex-col items-center">
                <PixelTrophy trophyId="retirement_statue" size={64} />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-pixel text-[10px] text-amber-300">
                    {tr(language, tierNameEn, tierNameTh)}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-900 border border-slate-600 text-sky-200">
                    {tr(language, diffProf.nameEn, diffProf.nameTh)}
                  </span>
                </div>
                <p className="text-xs text-slate-200 tabular-nums">
                  {tr(
                    language,
                    `Career Bucket List Milestones Completed: ${bktCount} / ${LEGACY_BUCKET_LIST.length}`,
                    enforceThaiBilateralSpacing(
                      `ภารกิจทำเนียบเกียรติยศสำเร็จ: ${bktCount} / ${LEGACY_BUCKET_LIST.length}`,
                    ),
                  )}
                </p>
                {badges.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {badges.map((bid) => {
                      const def = LEGEND_BADGE_CATALOG[bid];
                      if (!def) return null;
                      return (
                        <span
                          key={bid}
                          className="text-[10px] font-bold px-2 py-0.5 bg-rose-950 border border-amber-400 text-amber-200"
                        >
                          {tr(language, def.nameEn, def.nameTh)}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Career Silverware Cabinet Preview */}
        <div className="text-left pt-2">
          <TrophyCabinetPanel
            language={language}
            trophies={player.trophiesWon}
            awards={player.awardsWon}
            titleEn="Player Career Trophy Showcase"
            titleTh="ตู้ถ้วยแชมป์ตลอดเส้นทางค้าแข้ง"
            compact
          />
        </div>

        {/* Career Polaroid Scrapbook Keepsake Preview */}
        <div className="pixel-panel p-4 text-left space-y-3 bg-[#1d140e] border-amber-700/75">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/35 pb-2">
            <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PixelIcon id="camera" size={16} />
              <span>
                {tr(
                  language,
                  `16-Bit Career Polaroid Scrapbook (${player.scrapbook?.length ?? 0})`,
                  enforceThaiBilateralSpacing(
                    `สมุดภาพความทรงจำ 16-bit ตลอดอาชีพ (${player.scrapbook?.length ?? 0})`,
                  ),
                )}
              </span>
            </h2>
            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('camera');
                setShowScrapbook(true);
              }}
              className="pixel-btn pixel-btn-gold text-slate-950 px-3 py-1.5 text-xs font-bold flex items-center gap-1.5"
            >
              <PixelIcon id="camera" size={14} />
              <span>{tr(language, 'Open Full Scrapbook', 'เปิดสมุดภาพความทรงจำ')}</span>
            </button>
          </div>
          {(player.scrapbook?.length ?? 0) > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {(player.scrapbook ?? []).slice(-3).map((snap) => (
                <PolaroidSnapshot
                  key={snap.id}
                  entry={snap}
                  language={language}
                  size="sm"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setShowScrapbook(true);
                  }}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-amber-100/75">
              {tr(
                language,
                'Open your album to inspect archived career moments.',
                'เปิดสมุดภาพเพื่อย้อนชมช่วงเวลาสำคัญตลอดชีวิตนักฟุตบอล',
              )}
            </p>
          )}
        </div>

        {/* Post-Retirement World All-Time Records & Team of the Era */}
        {world.allTimeLeaderboards && (
          <div className="pixel-panel p-4 text-left space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/35 pb-2">
              <h2 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                <PixelIcon id="crown" size={16} />
                <span>
                  {tr(
                    language,
                    'All-Time World Records & Team of the Era',
                    enforceThaiBilateralSpacing('ทำเนียบสถิติโลกตลอดกาลและทีมยอดเยี่ยมแห่งยุค'),
                  )}
                </span>
              </h2>
              <span className="text-[11px] text-sky-200 tabular-nums">
                {tr(
                  language,
                  `${world.teamOfTheEraHistory?.length ?? 0} Archived Eras`,
                  enforceThaiBilateralSpacing(`บันทึกทำเนียบ ${world.teamOfTheEraHistory?.length ?? 0} ยุคสมัย`),
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
              {(
                [
                  { titleEn: 'All-Time Goals', titleTh: 'ดาวยิงตลอดกาล', list: world.allTimeLeaderboards.goals, val: (e: { careerGoals: number }) => `${e.careerGoals}` },
                  { titleEn: 'All-Time Assists', titleTh: 'แอสซิสต์ตลอดกาล', list: world.allTimeLeaderboards.assists, val: (e: { careerAssists: number }) => `${e.careerAssists}` },
                  { titleEn: 'Most Appearances', titleTh: 'ลงสนามสูงสุด', list: world.allTimeLeaderboards.appearances, val: (e: { careerApps: number }) => `${e.careerApps}` },
                  { titleEn: 'Most Trophies', titleTh: 'แชมป์มากที่สุด', list: world.allTimeLeaderboards.trophies, val: (e: { trophiesCount: number }) => `${e.trophiesCount}` },
                ]
              ).map((col) => (
                <div key={col.titleEn} className="pixel-panel-dark p-2.5 space-y-1">
                  <p className="text-[11px] font-bold text-emerald-300">{tr(language, col.titleEn, col.titleTh)}</p>
                  {col.list.slice(0, 3).map((e, i) => (
                    <div
                      key={`${col.titleEn}_${e.id}`}
                      className={`flex items-center justify-between gap-1 px-1 py-0.5 text-[11px] ${
                        e.isPlayer ? 'bg-amber-500/20 text-amber-200 font-bold' : 'text-slate-300'
                      }`}
                    >
                      <span className="truncate">{i + 1}. {e.name}</span>
                      <span className="tabular-nums shrink-0 font-bold">{col.val(e)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {world.teamOfTheEraHistory && world.teamOfTheEraHistory.length > 0 && (
              <div className="pixel-panel-dark p-2.5 space-y-1.5 text-xs">
                <p className="text-[11px] font-bold text-sky-300">
                  {tr(language, 'Archived Teams of the Era', 'ทีมยอดเยี่ยมแห่งยุคที่จารึกไว้')}
                </p>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {world.teamOfTheEraHistory.slice(-4).map((era) => {
                    const champNation = world.nations.find((n) => n.id === era.worldChampionNationId);
                    return (
                      <div key={era.eraIndex} className="flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-slate-800 pb-1">
                        <span className="text-amber-300 font-bold">{era.seasonRangeLabel}</span>
                        <span className="text-slate-200">{tr(language, 'Icon', 'ตำนานยุค')}: {era.bestPlayerName}</span>
                        {champNation && (
                          <span className="text-emerald-300">
                            WC: {tr(language, champNation.nameEn, champNation.nameTh)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Post-Retirement Head Coach Pathway Selector */}
        <div className="pixel-panel p-4 text-left space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/35 pb-2">
            <h2 className="text-sm sm:text-base font-bold text-emerald-300 flex items-center gap-2">
              <PixelIcon id="tactics" size={18} />
              <span>
                {tr(
                  language,
                  'Next Chapter: Choose Your Coaching Pathway',
                  'บทใหม่หลังแขวนสตั๊ด: เลือกเส้นทางผู้จัดการทีมของคุณ',
                )}
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  id: 'current_club' as const,
                  en: 'Manage Final Club',
                  th: 'คุมทีมสโมสรเดิมต่อทันที',
                  descEn: `Take the dugout at ${club.name} right away.`,
                  descTh: enforceThaiBilateralSpacing(`ก้าวขึ้นรับตำแหน่งกุนซือของ ${club.nameTh || club.name} ทันที`),
                },
                {
                  id: 'ladder_offers' as const,
                  en: 'Youth / Lower League Ladder',
                  th: 'ไต่เต้าจากลีกล่างและอคาเดมี',
                  descEn: 'Earn your badges from Division 2/3 & build your coaching rep.',
                  descTh: 'เริ่มต้นจากดิวิชันล่าง สะสมใบอนุญาตโค้ชและสร้างตำนานด้วยฝีมือตัวเอง',
                },
                {
                  id: 'custom_club' as const,
                  en: 'Found Owner-Manager Club',
                  th: 'ก่อตั้งสโมสรใหม่และคุมทัพเอง',
                  descEn: 'Design club colors, crest, stadium & lead your creation from Day 1.',
                  descTh: enforceThaiBilateralSpacing('ออกแบบชื่อ สนาม สีเสื้อ โลโก้ และคุมสโมสรของคุณเองตั้งแต่วันแรก'),
                },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('click');
                  setSelectedPath(opt.id);
                }}
                className={`pixel-btn text-left p-3 space-y-1 ${
                  selectedPath === opt.id ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                }`}
              >
                <p className="text-xs font-bold text-white">{tr(language, opt.en, opt.th)}</p>
                <p className="text-[11px] text-slate-200/90 leading-snug">
                  {tr(language, opt.descEn, opt.descTh)}
                </p>
              </button>
            ))}
          </div>

          {selectedPath === 'custom_club' && (
            <div className="pixel-panel-dark p-3.5 space-y-3 border border-emerald-400/50">
              <TeamBanner
                club={previewClub}
                language={language}
                compact
                badgeLabel={tr(language, 'LIVE BANNER PREVIEW', 'ตัวอย่างปกสโมสรสด')}
                subtitle={`${tr(language, customDraft.stadiumNameEn, customDraft.stadiumNameTh)} (${previewClub.stadiumCapacity.toLocaleString()})`}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, 'Club Name (EN)', 'ชื่อสโมสร (อังกฤษ)')}
                  </span>
                  <input
                    type="text"
                    maxLength={28}
                    value={customDraft.nameEn}
                    onChange={(e) => setCustomDraft({ ...customDraft, nameEn: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, 'Club Name (TH)', 'ชื่อสโมสร (ไทย)')}
                  </span>
                  <input
                    type="text"
                    maxLength={32}
                    value={customDraft.nameTh}
                    onChange={(e) => setCustomDraft({ ...customDraft, nameTh: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, '3-Letter Code', 'รหัสย่อ 3 ตัวอักษร')}
                  </span>
                  <input
                    type="text"
                    maxLength={3}
                    value={customDraft.shortCode}
                    onChange={(e) =>
                      setCustomDraft({
                        ...customDraft,
                        shortCode: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3),
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-white uppercase"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, 'Target Division', 'ลีกที่ต้องการเข้าร่วม')}
                  </span>
                  <select
                    value={customDraft.leagueId}
                    onChange={(e) => {
                      const lg = world.leagues.find((l) => l.id === e.target.value);
                      setCustomDraft({
                        ...customDraft,
                        leagueId: e.target.value,
                        nationId: lg?.nationId ?? customDraft.nationId,
                      });
                    }}
                    className="w-full bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-white"
                  >
                    {world.leagues.map((lg) => (
                      <option key={lg.id} value={lg.id}>
                        {tr(language, `${lg.nameEn} (T${lg.tier})`, `${lg.nameTh} (T${lg.tier})`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, 'Primary Color', 'สีเสื้อหลัก')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setCustomDraft({ ...customDraft, primaryColor: hex })}
                        className={`w-6 h-6 border-2 ${
                          customDraft.primaryColor === hex ? 'border-amber-300 scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, 'Kit Pattern', 'ลายเสื้อแข่ง')}
                  </span>
                  <select
                    value={customDraft.kitPattern}
                    onChange={(e) =>
                      setCustomDraft({ ...customDraft, kitPattern: e.target.value as ClubKitPattern })
                    }
                    className="w-full bg-slate-900 border border-slate-600 px-2 py-1.5 text-white"
                  >
                    {KIT_PATTERNS.map((pat) => (
                      <option key={pat} value={pat}>
                        {pat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-300 font-bold block">
                    {tr(language, 'Crest Shape & Symbol', 'ทรงตราและสัญลักษณ์')}
                  </span>
                  <div className="flex gap-1.5">
                    <select
                      value={customDraft.crest.shape}
                      onChange={(e) =>
                        setCustomDraft({
                          ...customDraft,
                          crest: { ...customDraft.crest, shape: e.target.value as ClubCrestShape },
                        })
                      }
                      className="w-1/2 bg-slate-900 border border-slate-600 px-1.5 py-1.5 text-white"
                    >
                      {CREST_SHAPES.map((sh) => (
                        <option key={sh} value={sh}>
                          {sh}
                        </option>
                      ))}
                    </select>
                    <select
                      value={customDraft.crest.symbol}
                      onChange={(e) =>
                        setCustomDraft({
                          ...customDraft,
                          crest: { ...customDraft.crest, symbol: e.target.value as ClubCrestSymbol },
                        })
                      }
                      className="w-1/2 bg-slate-900 border border-slate-600 px-1.5 py-1.5 text-white"
                    >
                      {CREST_SYMBOLS.map((sym) => (
                        <option key={sym} value={sym}>
                          {sym}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('stamp');
                onBecomeManager(
                  selectedPath,
                  selectedPath === 'custom_club' ? { customClub: customDraft } : undefined,
                );
              }}
              className="pixel-btn pixel-btn-emerald px-5 py-3 text-sm font-bold flex items-center gap-2"
            >
              <PixelIcon id="tactics" size={18} />
              <span>
                {selectedPath === 'custom_club'
                  ? tr(language, 'Found Club & Begin Coaching Career', 'ก่อตั้งสโมสรและเริ่มอาชีพกุนซือทันที')
                  : selectedPath === 'ladder_offers'
                    ? tr(language, 'Start Coaching Ladder', 'เริ่มไต่เต้าอาชีพผู้จัดการทีม')
                    : tr(language, 'Become Club Manager in This World', 'ผันตัวเป็นผู้จัดการทีมในโลกใบเดิม')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('swoosh');
                onViewHallOfFame();
              }}
              className="pixel-btn pixel-btn-gold px-5 py-3 text-sm font-bold flex items-center gap-2"
            >
              <PixelIcon id="crown" size={18} />
              <span>{tr(language, 'Hall of Fame', 'หอเกียรติยศ')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                onReturnToTitle();
              }}
              className="pixel-btn pixel-btn-sapphire px-5 py-3 text-sm font-bold"
            >
              {tr(language, 'Return to Title', 'กลับหน้าแรก')}
            </button>
          </div>
        </div>
      </div>

      <CareerScrapbookModal
        open={showScrapbook}
        language={language}
        player={player}
        onClose={() => setShowScrapbook(false)}
      />
    </div>
  );
}
