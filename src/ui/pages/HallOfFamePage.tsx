import type { CSSProperties } from 'react';
import { I18N, tr } from '../../data/i18n';
import { NATIONS } from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import type { HallOfFameEntry, Language } from '../../engine/types';
import { AnimatedNumber, PixelStatBar } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelNationCrest, PixelPortrait } from '../PixelPortrait';

type HallOfFamePageProps = {
  language: Language;
  entries: HallOfFameEntry[];
  onBack: () => void;
};

export function HallOfFamePage({ language, entries, onBack }: HallOfFamePageProps) {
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
      </div>

      {entries.length === 0 ? (
        <div className="pixel-panel p-8 text-center text-sky-100 text-sm">
          {tr(language, I18N.emptyHallOfFame.en, I18N.emptyHallOfFame.th)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((entry, idx) => {
            const nation = NATIONS.find((n) => n.id === entry.nationId) ?? NATIONS[0]!;
            const panelCls =
              idx === 0
                ? 'pixel-panel-gold'
                : idx === 1
                  ? 'pixel-panel border-cyan-400'
                  : idx === 2
                    ? 'pixel-panel-emerald'
                    : 'pixel-panel';
            const rankTextCls =
              idx === 0
                ? 'text-amber-300'
                : idx === 1
                  ? 'text-cyan-300'
                  : idx === 2
                    ? 'text-emerald-300'
                    : 'text-slate-300';
            const barColor = idx === 0 ? 'amber' : idx === 1 ? 'cyan' : 'emerald';

            return (
              <div
                key={entry.id}
                style={{ '--stagger': idx } as CSSProperties}
                className={`${panelCls} animate-stagger-in p-4 flex gap-3.5 items-center`}
              >
                <PixelPortrait
                  appearance={entry.appearance}
                  kitPrimary={entry.kitPrimary}
                  kitSecondary={entry.kitSecondary}
                  mood="confident"
                  size={76}
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-pixel text-[11px] ${rankTextCls}`}>
                      #{idx + 1}
                    </span>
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
