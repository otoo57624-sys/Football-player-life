import { useState, type CSSProperties } from 'react';
import { I18N, enforceThaiBilateralSpacing, tr } from '../../data/i18n';
import { LEGACY_BUCKET_LIST } from '../../data/legacyBucketList';
import { NATIONS } from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import { DIFFICULTY_PROFILES, LEGEND_BADGE_CATALOG } from '../../engine/difficultyConfig';
import { COACHING_LICENSE_LABELS } from '../../engine/managerCareerEngine';
import type { HallOfFameEntry, Language } from '../../engine/types';
import { AnimatedNumber, PixelStatBar } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelNationCrest, PixelPortrait } from '../PixelPortrait';
import { PixelTrophy } from '../PixelTrophy';

type HallOfFamePageProps = {
  language: Language;
  entries: HallOfFameEntry[];
  onBack: () => void;
};

export function HallOfFamePage({ language, entries, onBack }: HallOfFamePageProps) {
  const [filter, setFilter] = useState<'all' | 'players' | 'managers'>('all');
  const filtered =
    filter === 'managers'
      ? entries.filter((e) => Boolean(e.managerRecord))
      : entries;
  const maxLegacy = Math.max(100, ...entries.map((e) => e.legacyScore));

  return (
    <div className="min-h-screen py-6 px-3 sm:px-6 max-w-5xl mx-auto space-y-5">
      <div className="pixel-panel px-4 py-3 pr-14 sm:pr-32 flex flex-wrap items-center justify-between gap-2 sm:gap-3 overflow-hidden">
        <button
          type="button"
          onClick={() => {
            pixelAudio.playSfx('click');
            onBack();
          }}
          className="pixel-btn pixel-btn-slate px-3 py-2 text-xs font-bold flex items-center gap-1.5"
        >
          <PixelIcon id="arrow_left" size={14} />
          <span>{tr(language, 'Back', 'ย้อนกลับ')}</span>
        </button>

        <h1 className="text-lg sm:text-2xl font-bold text-amber-300 flex items-center gap-2">
          <span className="animate-float-bob">
            <PixelIcon id="crown" size={22} />
          </span>
          <span>{tr(language, I18N.hallOfFame.en, I18N.hallOfFame.th)}</span>
        </h1>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all' as const, en: 'All Legends', th: 'ตำนานทั้งหมด' },
              { id: 'players' as const, en: 'Player Icons', th: 'ยอดนักเตะ' },
              { id: 'managers' as const, en: 'Managerial Legends', th: 'ตำนานกุนซือ' },
            ]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                setFilter(f.id);
              }}
              className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                filter === f.id ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-slate'
              }`}
            >
              {tr(language, f.en, f.th)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="pixel-panel p-8 text-center text-sky-100 text-sm">
          {filter === 'managers'
            ? tr(
                language,
                'No retired legends have logged managerial careers yet. Retire a player and step onto the touchline!',
                'ยังไม่มีตำนานที่บันทึกสถิติผู้จัดการทีม แขวนสตั๊ดแล้วผันตัวเป็นกุนซือเพื่อจารึกชื่อที่นี่!',
              )
            : tr(language, I18N.emptyHallOfFame.en, I18N.emptyHallOfFame.th)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry, idx) => {
            const nation = NATIONS.find((n) => n.id === entry.nationId) ?? NATIONS[0]!;
            const panelCls =
              idx === 0
                ? 'pixel-mythic-frame'
                : idx === 1
                  ? 'pixel-panel border-cyan-400'
                  : idx === 2
                    ? 'pixel-panel-emerald'
                    : 'pixel-panel';
            const rankBadgeCls =
              idx === 0
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : idx === 1
                  ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                  : idx === 2
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-slate-800 text-slate-200 border-slate-600';
            const barColor = idx === 0 ? 'mythic' : idx === 1 ? 'cyan' : 'emerald';
            const mgrRec = entry.managerRecord;
            const licLabel = mgrRec
              ? COACHING_LICENSE_LABELS[mgrRec.licenseTier] ?? COACHING_LICENSE_LABELS.continental_c
              : null;

            return (
              <div
                key={entry.id}
                style={{ '--stagger': idx } as CSSProperties}
                className={`${panelCls} animate-stagger-in p-4 flex gap-3.5 items-center`}
              >
                <div className="pixel-well p-1 shrink-0">
                  <PixelPortrait
                    appearance={entry.appearance}
                    kitPrimary={entry.kitPrimary}
                    kitSecondary={entry.kitSecondary}
                    mood="confident"
                    size={76}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`font-pixel text-[10px] px-2 py-0.5 border ${rankBadgeCls}`}>
                        #{idx + 1}
                      </span>
                      {entry.difficultyMode && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-900 border border-slate-600 text-sky-200">
                          {tr(
                            language,
                            DIFFICULTY_PROFILES[entry.difficultyMode].nameEn,
                            DIFFICULTY_PROFILES[entry.difficultyMode].nameTh,
                          )}
                        </span>
                      )}
                    </div>
                    <PixelNationCrest nation={nation} size={18} />
                  </div>
                  <h2 className="text-base font-bold text-white truncate">{entry.name}</h2>
                  <p className="text-xs text-amber-200 font-bold truncate">
                    {tr(language, entry.endingTitleEn, entry.endingTitleTh)}
                  </p>
                  <p className="text-xs text-slate-200 tabular-nums">
                    {tr(
                      language,
                      `${entry.primaryRole} · OVR ${entry.peakOvr} · ${entry.careerAppearances} Apps · ${entry.careerGoals} G · ${entry.trophiesCount} Trophies`,
                      `${entry.primaryRole} · OVR ${entry.peakOvr} · ${entry.careerAppearances} นัด · ${entry.careerGoals} ประตู · ${entry.trophiesCount} ถ้วยแชมป์`,
                    )}
                  </p>

                  {(entry.retirementStatueTier || entry.legacyBucketCount !== undefined) && (
                    <div className="flex items-center gap-2 text-[11px] bg-slate-950/75 border border-amber-500/35 px-2 py-1">
                      <PixelTrophy trophyId="retirement_statue" size={20} />
                      <span className="text-amber-200 font-bold uppercase">
                        {entry.retirementStatueTier ?? 'bronze'}
                      </span>
                      {entry.legacyBucketCount !== undefined && (
                        <span className="text-slate-300 tabular-nums">
                          · {entry.legacyBucketCount}/{LEGACY_BUCKET_LIST.length}{' '}
                          {tr(language, 'Bucket Goals', 'เป้าหมายตำนาน')}
                        </span>
                      )}
                    </div>
                  )}

                  {entry.legendBadges && entry.legendBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {entry.legendBadges.map((bid) => {
                        const def = LEGEND_BADGE_CATALOG[bid];
                        if (!def) return null;
                        return (
                          <span
                            key={bid}
                            className="text-[9px] font-bold px-1.5 py-0.5 bg-rose-950 border border-amber-400 text-amber-200"
                          >
                            {tr(language, def.nameEn, def.nameTh)}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {mgrRec && licLabel && (
                    <div className="pixel-panel-dark p-2 flex items-center gap-2 text-[11px]">
                      <PixelTrophy
                        trophyId={mgrRec.managerTrophiesCount > 0 ? 'tr_eng_t1' : 'aw_manager_year'}
                        size={28}
                        locked={mgrRec.managerTrophiesCount === 0}
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-emerald-300 truncate">
                          {tr(language, `Coach: ${mgrRec.managedClubName}`, enforceThaiBilateralSpacing(`กุนซือ: ${mgrRec.managedClubName}`))} ·{' '}
                          {tr(language, licLabel.shortEn, licLabel.shortEn)}
                        </p>
                        <p className="text-slate-300 tabular-nums">
                          {tr(
                            language,
                            `${mgrRec.wins}W-${mgrRec.draws}D-${mgrRec.losses}L · ${mgrRec.managerTrophiesCount} Mgr Trophies`,
                            enforceThaiBilateralSpacing(
                              `ชนะ ${mgrRec.wins} เสมอ ${mgrRec.draws} แพ้ ${mgrRec.losses} · ${mgrRec.managerTrophiesCount} แชมป์โค้ช`,
                            ),
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold tabular-nums">
                      <span className="text-emerald-300">
                        {tr(language, 'Legacy Score', 'คะแนนตำนาน')}
                      </span>
                      <span className="text-amber-300">
                        <AnimatedNumber value={entry.legacyScore} />
                      </span>
                    </div>
                    <PixelStatBar value={entry.legacyScore} max={maxLegacy} color={barColor} heightClass="h-2" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
