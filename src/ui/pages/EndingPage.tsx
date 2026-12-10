import { useEffect, useState } from 'react';
import { enforceThaiBilateralSpacing, tr } from '../../data/i18n';
import { pixelAudio } from '../../engine/audio';
import { getClubDisplayName, resolveFixtureClub } from '../../engine/careerEngine';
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
import { PixelIcon } from '../PixelIcon';
import { PixelClubCrest, PixelPortrait } from '../PixelPortrait';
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

  const [selectedPath, setSelectedPath] = useState<ManagerEntryPath>('current_club');
  const [customDraft, setCustomDraft] = useState<CustomClubDraft>(() => {
    const defaultLg =
      world.leagues.find((l) => l.nationId === player.birth.nationId && l.tier >= 2) ??
      world.leagues.find((l) => l.nationId === player.birth.nationId) ??
      world.leagues[0]!;
    return {
      nameEn: `${player.name.split(' ')[0] || 'Legend'} Athletic FC`,
      nameTh: enforceThaiBilateralSpacing(`${player.name.split(' ')[0] || 'ตำนาน'} แอธเลติก เอฟซี`),
      shortCode: (player.name.slice(0, 3) || 'LEG').toUpperCase(),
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
    shortCode: (customDraft.shortCode || 'FND').slice(0, 4).toUpperCase(),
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

        <h1 className="text-xl sm:text-3xl font-bold text-white [text-wrap:balance] drop-shadow-[0_2px_0_rgba(0,0,0,0.8)]">
          {ending
            ? tr(language, ending.titleEn, ending.titleTh)
            : tr(language, 'Football Legend', 'ตำนานลูกหนัง')}
        </h1>

        <div className="flex flex-col items-center gap-2">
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
          {club && (
            <div className="pixel-panel-dark px-3 py-1 inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
              <PixelClubCrest club={club} size={18} />
              <span>{getClubDisplayName(club, language)}</span>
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
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-sky-200 font-bold">{tr(language, 'Appearances', 'ลงสนาม')}</p>
            <p className="font-pixel text-sm text-white mt-1">
              <AnimatedNumber value={player.careerAppearances} />
            </p>
          </div>
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-emerald-200 font-bold">{tr(language, 'Goals / Ast', 'ประตู / แอสซิสต์')}</p>
            <p className="font-pixel text-sm text-emerald-300 mt-1">
              <AnimatedNumber value={player.careerGoals} /> /{' '}
              <AnimatedNumber value={player.careerAssists} />
            </p>
          </div>
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-amber-200 font-bold">{tr(language, 'Trophies', 'ถ้วยแชมป์')}</p>
            <p className="font-pixel text-sm text-amber-300 mt-1">
              <AnimatedNumber value={player.trophiesWon.length} />
            </p>
          </div>
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-cyan-200 font-bold">{tr(language, 'Legacy Score', 'คะแนนตำนาน')}</p>
            <p className="font-pixel text-sm text-cyan-300 mt-1">
              <AnimatedNumber value={ending?.legacyScore ?? 0} />
            </p>
          </div>
        </div>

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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PixelClubCrest club={previewClub} size={42} />
                  <div>
                    <p className="text-xs font-bold text-amber-300">
                      {tr(language, previewClub.name, previewClub.nameTh ?? previewClub.name)} ({previewClub.shortCode})
                    </p>
                    <p className="text-[11px] text-slate-300">
                      {tr(language, customDraft.stadiumNameEn, customDraft.stadiumNameTh)}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-300">
                  {tr(language, 'Owner-Manager Live Crest Preview', 'ตัวอย่างโลโก้สโมสรของคุณ')}
                </span>
              </div>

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
                    maxLength={4}
                    value={customDraft.shortCode}
                    onChange={(e) =>
                      setCustomDraft({ ...customDraft, shortCode: e.target.value.toUpperCase() })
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
    </div>
  );
}
