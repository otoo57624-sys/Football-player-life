import { useEffect } from 'react';
import { tr } from '../../data/i18n';
import { pixelAudio } from '../../engine/audio';
import { getClubDisplayName, resolveFixtureClub } from '../../engine/careerEngine';
import type { Language, PlayerState, WorldState } from '../../engine/types';
import { AnimatedNumber, usePixelFx } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelClubCrest, PixelPortrait } from '../PixelPortrait';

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
  const club = resolveFixtureClub(player.contract.clubId, world);
  const ending = player.ending;
  const { emitConfetti } = usePixelFx();

  useEffect(() => {
    pixelAudio.playSfx('celebrate');
    emitConfetti();
  }, [emitConfetti]);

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

        <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
          <button
            type="button"
            onClick={() => {
              pixelAudio.playSfx('stamp');
              onBecomeManager();
            }}
            className="pixel-btn pixel-btn-emerald px-5 py-3 text-sm font-bold flex items-center gap-2"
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
  );
}
