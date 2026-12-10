import { useEffect } from 'react';
import { tr } from '../../data/i18n';
import { pixelAudio } from '../../engine/audio';
import type { Language, PlayerState, WorldState } from '../../engine/types';
import { AnimatedNumber, usePixelFx } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelPortrait } from '../PixelPortrait';

type EndingPageProps = {
  language: Language;
  player: PlayerState;
  world: WorldState;
  onBecomeManager: () => void;
  onViewHallOfFame: () => void;
  onReturnToTitle: () => void;
};

export function EndingPage({
  language,
  player,
  world,
  onBecomeManager,
  onViewHallOfFame,
  onReturnToTitle,
}: EndingPageProps) {
  const club = world.clubs[player.contract.clubId];
  const ending = player.ending;
  const { emitConfetti } = usePixelFx();

  useEffect(() => {
    pixelAudio.playSfx('celebrate');
    emitConfetti();
  }, [emitConfetti]);

  return (
    <div className="min-h-screen py-8 px-3 sm:px-6 max-w-4xl mx-auto space-y-6">
      <div className="pixel-panel-gold p-6 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <PixelIcon id={ending?.icon ?? 'trophy'} size={44} />
        </div>

        <p className="font-pixel text-xs text-amber-300">
          {tr(language, 'CAREER LEGACY SEALED', 'ปิดฉากเส้นทางนักฟุตบอล')}
        </p>

        <h1 className="text-xl sm:text-3xl font-bold text-white [text-wrap:balance]">
          {ending
            ? tr(language, ending.titleEn, ending.titleTh)
            : tr(language, 'Football Legend', 'ตำนานลูกหนัง')}
        </h1>

        <div className="flex justify-center">
          <PixelPortrait
            appearance={player.appearance}
            kitPrimary={club?.primaryColor}
            kitSecondary={club?.secondaryColor}
            kitAccent={club?.accentColor}
            captain={player.contract.squadRole === 'captain' || player.nationalCaptain}
            mood="confident"
            size={112}
          />
        </div>

        <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed">
          {ending ? tr(language, ending.epilogueEn, ending.epilogueTh) : ''}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-slate-400">{tr(language, 'Appearances', 'ลงสนาม')}</p>
            <p className="font-pixel text-sm text-white">
              <AnimatedNumber value={player.careerAppearances} />
            </p>
          </div>
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-slate-400">{tr(language, 'Goals / Ast', 'ประตู / แอสซิสต์')}</p>
            <p className="font-pixel text-sm text-emerald-400">
              <AnimatedNumber value={player.careerGoals} /> /{' '}
              <AnimatedNumber value={player.careerAssists} />
            </p>
          </div>
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-slate-400">{tr(language, 'Trophies', 'ถ้วยแชมป์')}</p>
            <p className="font-pixel text-sm text-amber-300">
              <AnimatedNumber value={player.trophiesWon.length} />
            </p>
          </div>
          <div className="pixel-panel-dark p-3">
            <p className="text-xs text-slate-400">{tr(language, 'Legacy Score', 'คะแนนตำนาน')}</p>
            <p className="font-pixel text-sm text-sky-300">
              <AnimatedNumber value={ending?.legacyScore ?? 0} />
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <button
            type="button"
            onClick={() => {
              pixelAudio.playSfx('stamp');
              onBecomeManager();
            }}
            className="pixel-btn bg-emerald-600 text-white px-5 py-3 text-sm font-bold flex items-center gap-2"
          >
            <PixelIcon id="tactics" size={18} />
            <span>
              {tr(
                language,
                'Become Club Manager in This World',
                'ผันตัวเป็นผู้จัดการทีมในโลกใบเดิม',
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              pixelAudio.playSfx('swoosh');
              onViewHallOfFame();
            }}
            className="pixel-btn bg-amber-600 text-slate-950 px-5 py-3 text-sm font-bold flex items-center gap-2"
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
            className="pixel-btn bg-slate-700 text-white px-5 py-3 text-sm font-bold"
          >
            {tr(language, 'Return to Title', 'กลับหน้าแรก')}
          </button>
        </div>
      </div>
    </div>
  );
}
