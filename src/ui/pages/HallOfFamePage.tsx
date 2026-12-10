import type { CSSProperties } from 'react';
import { I18N, tr } from '../../data/i18n';
import { NATIONS } from '../../data/worldCatalog';
import { pixelAudio } from '../../engine/audio';
import type { HallOfFameEntry, Language } from '../../engine/types';
import { AnimatedNumber } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelNationCrest, PixelPortrait } from '../PixelPortrait';

type HallOfFamePageProps = {
  language: Language;
  entries: HallOfFameEntry[];
  onBack: () => void;
};

export function HallOfFamePage({ language, entries, onBack }: HallOfFamePageProps) {
  return (
    <div className="min-h-screen py-6 px-3 sm:px-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between pr-24 sm:pr-32">
        <button
          type="button"
          onClick={() => {
            pixelAudio.playSfx('click');
            onBack();
          }}
          className="pixel-btn bg-slate-800 text-white px-3 py-2 text-xs font-bold flex items-center gap-1.5"
        >
          <PixelIcon id="arrow_left" size={14} />
          <span>{tr(language, 'Back', 'ย้อนกลับ')}</span>
        </button>

        <h1 className="text-lg sm:text-2xl font-bold text-amber-300 flex items-center gap-2">
          <PixelIcon id="crown" size={22} />
          <span>{tr(language, I18N.hallOfFame.en, I18N.hallOfFame.th)}</span>
        </h1>
      </div>

      {entries.length === 0 ? (
        <div className="pixel-panel p-8 text-center text-slate-300 text-sm">
          {tr(language, I18N.emptyHallOfFame.en, I18N.emptyHallOfFame.th)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((entry, idx) => {
            const nation = NATIONS.find((n) => n.id === entry.nationId) ?? NATIONS[0]!;
            return (
              <div
                key={entry.id}
                style={{ '--stagger': idx } as CSSProperties}
                className="pixel-panel-gold animate-stagger-in p-4 flex gap-3.5 items-center"
              >
                <PixelPortrait
                  appearance={entry.appearance}
                  kitPrimary={entry.kitPrimary}
                  kitSecondary={entry.kitSecondary}
                  mood="confident"
                  size={76}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[11px] text-amber-300">#{idx + 1}</span>
                    <PixelNationCrest nation={nation} size={18} />
                  </div>
                  <h2 className="text-base font-bold text-white truncate">{entry.name}</h2>
                  <p className="text-xs text-amber-200 font-bold truncate">
                    {tr(language, entry.endingTitleEn, entry.endingTitleTh)}
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums">
                    {entry.primaryRole} · OVR {entry.peakOvr} · {entry.careerAppearances} Apps ·{' '}
                    {entry.careerGoals} G · {entry.trophiesCount} Trophies
                  </p>
                  <p className="text-[11px] text-emerald-300 font-bold tabular-nums">
                    {tr(language, 'Legacy Score', 'คะแนนตำนาน')}:{' '}
                    <AnimatedNumber value={entry.legacyScore} />
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
