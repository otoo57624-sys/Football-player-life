import { useMemo, useState } from 'react';
import { enforceThaiBilateralSpacing, tr } from '../data/i18n';
import {
  TROPHY_BY_ID,
  TROPHY_CATEGORY_LABELS,
  TROPHY_COMPENDIUM,
  resolveCompetitionTrophyId,
} from '../data/trophyCompendium';
import { pixelAudio } from '../engine/audio';
import type {
  AwardRecord,
  CompetitionType,
  Language,
  TrophyCompendiumCategory,
  TrophyCompendiumEntry,
} from '../engine/types';
import { PixelIcon } from './PixelIcon';
import { PixelTrophy } from './PixelTrophy';

export type TrophyCabinetTrophy = {
  season: number;
  nameEn: string;
  nameTh: string;
  type: CompetitionType | 'individual_award';
  trophyId?: string;
  clubName?: string;
};

type TrophyCabinetPanelProps = {
  language: Language;
  trophies: TrophyCabinetTrophy[];
  awards: (AwardRecord & { trophyId?: string })[];
  titleEn?: string;
  titleTh?: string;
  compact?: boolean;
};

function resolveTrophyCompendiumId(record: TrophyCabinetTrophy): string {
  if (record.trophyId && TROPHY_BY_ID[record.trophyId]) {
    return record.trophyId;
  }
  const n = record.nameEn.toLowerCase();
  if (n.includes('thai')) {
    if (n.includes('super')) return 'tr_tha_super_cup';
    if (n.includes('division 2') || n.includes('t2')) return 'tr_tha_t2';
    if (n.includes('cup')) return 'tr_tha_cups';
    return 'tr_tha_t1';
  }
  if (n.includes('english') || n.includes('premier division')) {
    if (n.includes('shield') && n.includes('charity')) return 'tr_eng_super_cup';
    if (n.includes('league') && n.includes('cup')) return 'tr_eng_league_cup';
    if (n.includes('heritage') || n.includes('fa')) return 'tr_eng_fa_cup';
    if (n.includes('championship')) return 'tr_eng_t2';
    if (n.includes('third')) return 'tr_eng_t3';
    return 'tr_eng_t1';
  }
  if (n.includes('spanish') || n.includes('spain')) return n.includes('cup') ? 'tr_esp_cup' : 'tr_esp_t1';
  if (n.includes('italian') || n.includes('scudetto') || n.includes('italy')) return n.includes('cup') ? 'tr_ita_cup' : 'tr_ita_t1';
  if (n.includes('german') || n.includes('meisterschale')) return n.includes('cup') || n.includes('pokal') ? 'tr_ger_cup' : 'tr_ger_t1';
  if (n.includes('french') || n.includes('hexagone')) return n.includes('cup') ? 'tr_fra_cup' : 'tr_fra_t1';
  if (n.includes('world football championship') || n.includes('world championship')) return 'tr_world_nations_cup';
  if (n.includes('global club') || n.includes('world club')) return 'tr_world_club_cup';
  if (n.includes('asian')) return 'tr_asia_champ_cup';
  if (n.includes('liberators') || n.includes('south american')) return 'tr_sa_liberators_cup';
  return resolveCompetitionTrophyId({ competitionType: record.type });
}

function resolveAwardCompendiumId(record: AwardRecord & { trophyId?: string }): string {
  if (record.trophyId && TROPHY_BY_ID[record.trophyId]) {
    return record.trophyId;
  }
  return resolveCompetitionTrophyId({
    competitionType: 'individual_award',
    awardId: record.awardId,
  });
}

export function TrophyCabinetPanel({
  language,
  trophies,
  awards,
  titleEn = '16-Bit Trophy Cabinet & Global Compendium',
  titleTh = 'ตู้ถ้วยรางวัล 16 บิต และสารานุกรมถ้วยแชมป์โลก',
  compact = false,
}: TrophyCabinetPanelProps) {
  const [category, setCategory] = useState<TrophyCompendiumCategory | 'all'>('all');
  const [selectedEntryId, setSelectedEntryId] = useState<string>(TROPHY_COMPENDIUM[0]?.id ?? 'tr_eng_t1');

  const earnedCounts = useMemo(() => {
    const map = new Map<
      string,
      {
        count: number;
        seasons: number[];
        lastClub?: string;
        customNamesEn: string[];
        customNamesTh: string[];
      }
    >();

    for (const t of trophies) {
      const id = resolveTrophyCompendiumId(t);
      const prev = map.get(id) ?? {
        count: 0,
        seasons: [],
        customNamesEn: [],
        customNamesTh: [],
      };
      prev.count += 1;
      prev.seasons.push(t.season);
      if (t.clubName) prev.lastClub = t.clubName;
      prev.customNamesEn.push(t.nameEn);
      prev.customNamesTh.push(t.nameTh);
      map.set(id, prev);
    }

    for (const a of awards) {
      const id = resolveAwardCompendiumId(a);
      const prev = map.get(id) ?? {
        count: 0,
        seasons: [],
        customNamesEn: [],
        customNamesTh: [],
      };
      prev.count += 1;
      prev.seasons.push(a.season);
      prev.lastClub = a.clubName;
      prev.customNamesEn.push(a.nameEn);
      prev.customNamesTh.push(a.nameTh);
      map.set(id, prev);
    }
    return map;
  }, [trophies, awards]);

  const unlockedCount = earnedCounts.size;
  const totalHonors = trophies.length + awards.length;

  const filteredCatalog = useMemo(() => {
    if (category === 'all') return TROPHY_COMPENDIUM;
    return TROPHY_COMPENDIUM.filter((item) => item.category === category);
  }, [category]);

  const inspectedEntry: TrophyCompendiumEntry =
    TROPHY_BY_ID[selectedEntryId] ?? TROPHY_COMPENDIUM[0]!;
  const inspectedEarned = earnedCounts.get(inspectedEntry.id);

  return (
    <section className="pixel-panel p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-500/35 pb-2.5">
        <div className="flex items-center gap-2">
          <PixelIcon id="trophy" size={18} />
          <h2 className="text-sm sm:text-base font-bold text-amber-300">
            {tr(language, titleEn, enforceThaiBilateralSpacing(titleTh))}
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
          <span className="pixel-panel-gold px-2.5 py-1 text-amber-200">
            {tr(
              language,
              `Won: ${totalHonors} (${unlockedCount}/${TROPHY_COMPENDIUM.length} Archetypes)`,
              enforceThaiBilateralSpacing(
                `คว้ามาแล้ว: ${totalHonors} รางวัล (${unlockedCount}/${TROPHY_COMPENDIUM.length} แบบ)`,
              ),
            )}
          </span>
        </div>
      </div>

      {/* Earned Shelf */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-emerald-300">
          {tr(language, 'Your Championship & Honor Shelf', 'ชั้นวางถ้วยแชมป์และรางวัลเกียรติยศของคุณ')}
        </p>
        {totalHonors === 0 ? (
          <div className="pixel-panel-dark p-3 text-xs text-slate-300">
            {tr(
              language,
              'Your trophy shelf is waiting for its first silverware. Compete in leagues, cups, and awards to unlock gleaming 16-bit trophies!',
              'ตู้ถ้วยรางวัลยังรอคอยความสำเร็จแรกของคุณ ลุยศึกฟุตบอลลีก บอลถ้วย และคว้ารางวัลส่วนตัวเพื่อปลดล็อกถ้วย 16 บิต!',
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {Array.from(earnedCounts.entries()).map(([id, info]) => {
              const entry = TROPHY_BY_ID[id];
              if (!entry) return null;
              const isSelected = selectedEntryId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setSelectedEntryId(id);
                  }}
                  className={`pixel-btn pixel-card-interactive p-2.5 flex flex-col items-center text-center gap-1.5 relative overflow-hidden ${
                    isSelected ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-slate'
                  }`}
                >
                  <div
                    className={`w-full py-2 flex items-center justify-center relative border ${
                      isSelected
                        ? 'bg-slate-950/20 border-slate-900/35'
                        : 'bg-[#070b14] border-slate-700/80 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)]'
                    }`}
                  >
                    <PixelTrophy trophyId={id} size={compact ? 44 : 52} />
                    {info.count > 1 && (
                      <span
                        className="absolute top-1 right-1 bg-amber-400 text-slate-950 border border-slate-900 font-pixel text-[8px] px-1 py-0.5 leading-none"
                      >
                        x{info.count}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-bold leading-tight line-clamp-2 ${
                      isSelected ? 'text-slate-950' : 'text-amber-200'
                    }`}
                  >
                    {tr(
                      language,
                      info.customNamesEn[0] ?? entry.nameEn,
                      info.customNamesTh[0] ?? entry.nameTh,
                    )}
                  </span>
                  <span
                    className={`text-[10px] tabular-nums ${
                      isSelected ? 'text-slate-800' : 'text-sky-200'
                    }`}
                  >
                    S{info.seasons.join(', S')}
                    {info.lastClub ? ` · ${info.lastClub}` : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Global Trophy Compendium Browser */}
      {!compact && (
        <div className="space-y-3 pt-2 border-t border-slate-700/80">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-sky-200">
              {tr(language, 'Global Championship Trophy Compendium', 'ทำเนียบถ้วยรางวัลทั่วโลก')}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(TROPHY_CATEGORY_LABELS) as (TrophyCompendiumCategory | 'all')[]).map(
                (cat) => {
                  const lbl = TROPHY_CATEGORY_LABELS[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        setCategory(cat);
                      }}
                      className={`pixel-btn px-2 py-1 text-[10px] font-bold ${
                        category === cat ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-slate'
                      }`}
                    >
                      {tr(language, lbl.en, lbl.th)}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
              {filteredCatalog.map((item) => {
                const earned = earnedCounts.get(item.id);
                const selected = selectedEntryId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setSelectedEntryId(item.id);
                    }}
                    className={`pixel-btn p-2 flex flex-col items-center text-center gap-1 ${
                      selected
                        ? 'pixel-btn-sapphire'
                        : earned
                          ? 'pixel-btn-emerald'
                          : 'pixel-btn-slate'
                    }`}
                  >
                    <PixelTrophy trophyId={item.id} size={42} locked={!earned} />
                    <span className="text-[10px] font-bold text-white leading-tight line-clamp-2">
                      {tr(language, item.nameEn, item.nameTh)}
                    </span>
                    <span className="text-[9px] text-amber-200 font-bold">
                      {earned
                        ? tr(language, `Won x${earned.count}`, enforceThaiBilateralSpacing(`ได้แชมป์ ${earned.count} สมัย`))
                        : tr(language, 'Locked', 'ยังไม่ปลดล็อก')}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-5 pixel-well p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 shrink-0 ${
                    inspectedEarned ? 'pixel-mythic-frame' : 'pixel-panel-dark'
                  }`}
                >
                  <PixelTrophy trophyId={inspectedEntry.id} size={64} locked={!inspectedEarned} />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-block bg-slate-800 border border-sky-400/50 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                    {tr(
                      language,
                      TROPHY_CATEGORY_LABELS[inspectedEntry.category].en,
                      TROPHY_CATEGORY_LABELS[inspectedEntry.category].th,
                    )}
                  </span>
                  <h4 className="text-sm font-bold text-amber-200 leading-snug">
                    {tr(language, inspectedEntry.nameEn, inspectedEntry.nameTh)}
                  </h4>
                  <p className="text-[11px] font-bold text-emerald-300">
                    {inspectedEarned
                      ? tr(
                          language,
                          `Unlocked · Won ${inspectedEarned.count}x (Seasons: ${inspectedEarned.seasons.join(', ')})`,
                          enforceThaiBilateralSpacing(
                            `ปลดล็อกแล้ว · คว้าแชมป์ ${inspectedEarned.count} สมัย (ฤดูกาล ${inspectedEarned.seasons.join(', ')})`,
                          ),
                        )
                      : tr(language, 'Not Yet Won — Silhouette Preview', 'ยังไม่เคยคว้าแชมป์ — แสดงเงารูปทรงถ้วย')}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="bg-[#070b14] border border-slate-700/80 p-2.5">
                  <p className="text-[10px] font-bold text-amber-300">
                    {tr(language, 'Competition Format', 'รูปแบบการแข่งขัน')}
                  </p>
                  <p className="text-slate-200 mt-0.5 leading-snug">
                    {tr(language, inspectedEntry.formatEn, inspectedEntry.formatTh)}
                  </p>
                </div>
                <div className="bg-[#070b14] border border-slate-700/80 p-2.5">
                  <p className="text-[10px] font-bold text-sky-300">
                    {tr(language, '16-Bit Trophy Craftsmanship', 'ดีไซน์ถ้วยรางวัล 16 บิต')}
                  </p>
                  <p className="text-slate-200 mt-0.5 leading-snug">
                    {tr(language, inspectedEntry.designDescEn, inspectedEntry.designDescTh)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
