import { useEffect } from 'react';
import { I18N, tr } from '../../data/i18n';
import { pixelAudio } from '../../engine/audio';
import { resolveHighlightChoice, stepMatchMinute } from '../../engine/matchEngine';
import type {
  HighlightActionType,
  Language,
  MatchMentality,
  MatchSession,
  PlayerState,
} from '../../engine/types';
import { AnimatedNumber, PixelStatBar, usePixelFx } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PitchCanvas } from '../PitchCanvas';

type MatchPageProps = {
  language: Language;
  player: PlayerState;
  seed: string;
  session: MatchSession;
  matchSpeed: 1 | 2 | 4;
  onChangeSpeed: (spd: 1 | 2 | 4) => void;
  onUpdateSession: (next: MatchSession) => void;
  onFinishMatch: (finalSession: MatchSession) => void;
};

export function MatchPage({
  language,
  player,
  seed,
  session,
  matchSpeed,
  onChangeSpeed,
  onUpdateSession,
  onFinishMatch,
}: MatchPageProps) {
  const { triggerImpact, emitConfetti, emitFloatingText } = usePixelFx();

  useEffect(() => {
    if (session.phase !== 'playing') return;
    const intervalMs = matchSpeed === 4 ? 120 : matchSpeed === 2 ? 250 : 480;
    const id = window.setInterval(() => {
      const next = stepMatchMinute(session, player);
      if (next.phase === 'highlight') {
        pixelAudio.playSfx('whistle');
      } else if (next.homeGoals !== session.homeGoals || next.awayGoals !== session.awayGoals) {
        pixelAudio.playSfx('roar');
        triggerImpact('goal');
      } else if (next.phase === 'halftime' || next.phase === 'fulltime') {
        pixelAudio.playSfx('whistle');
        const userWon = next.isHomeUser
          ? next.homeGoals > next.awayGoals
          : next.awayGoals > next.homeGoals;
        if (next.phase === 'fulltime' && userWon) {
          pixelAudio.playSfx('celebrate');
          emitConfetti();
        }
      }
      onUpdateSession(next);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [session, player, matchSpeed, onUpdateSession, triggerImpact, emitConfetti]);

  const handleChoice = (action: HighlightActionType, e: React.MouseEvent<HTMLButtonElement>) => {
    pixelAudio.playSfx('kick');
    const rect = e.currentTarget.getBoundingClientRect();
    const { nextSession, outcome } = resolveHighlightChoice(session, action, seed);
    if (outcome === 'goal') {
      pixelAudio.playSfx('goal');
      triggerImpact('goal');
      emitConfetti(rect.left + rect.width / 2, rect.top);
      emitFloatingText(rect.left + rect.width / 2, rect.top, 'GOAL!', 'gold');
    } else if (outcome === 'saved') {
      pixelAudio.playSfx('post');
      triggerImpact('post');
    } else if (outcome === 'foul_card') {
      pixelAudio.playSfx('whistle');
      triggerImpact('foul');
    } else if (outcome === 'miss') {
      pixelAudio.playSfx('groan');
    } else {
      pixelAudio.playSfx('roar');
      emitFloatingText(rect.left + rect.width / 2, rect.top, '+Rating', 'emerald');
    }
    onUpdateSession(nextSession);
  };

  const weatherIcon =
    session.weather === 'rain'
      ? 'rain'
      : session.weather === 'snow'
        ? 'snow'
        : session.weather === 'night'
          ? 'night'
          : session.weather === 'wind'
            ? 'wind'
            : 'sun';

  return (
    <div className="min-h-screen py-4 px-3 sm:px-6 max-w-6xl mx-auto space-y-4">
      {/* Live Scoreboard HUD */}
      <header className="pixel-panel p-3 sm:p-4 pr-16 sm:pr-32 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <PixelIcon id={weatherIcon} size={18} />
          <span className="font-bold">
            {tr(language, session.fixture.competitionNameEn, session.fixture.competitionNameTh)}
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-5 mx-auto">
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-3.5 border border-white inline-block"
              style={{ backgroundColor: session.homeClub.primaryColor }}
            />
            <span className="text-xs sm:text-base font-bold text-white">
              {session.homeClub.shortCode}
            </span>
          </div>

          <div className="pixel-panel-dark px-3 sm:px-4 py-1.5 font-pixel text-base sm:text-xl text-amber-300 tabular-nums">
            <AnimatedNumber value={session.homeGoals} /> - <AnimatedNumber value={session.awayGoals} />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-base font-bold text-white">
              {session.awayClub.shortCode}
            </span>
            <span
              className="w-3.5 h-3.5 border border-white inline-block"
              style={{ backgroundColor: session.awayClub.primaryColor }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 font-pixel text-xs text-emerald-400 tabular-nums">
          <span>
            <AnimatedNumber value={session.minute} />&apos;
          </span>
          {session.minute >= 90 && (
            <span className="text-amber-300">+{session.stoppageTime}</span>
          )}
        </div>
      </header>

      {/* Live 2D Pixel Pitch & Player HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 space-y-3">
          <PitchCanvas session={session} player={player} language={language} />

          {/* Match Controls Bar */}
          <div className="pixel-panel p-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {session.phase === 'pre_match' && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('whistle');
                    onUpdateSession({ ...session, phase: 'playing' });
                  }}
                  className="pixel-btn bg-emerald-600 text-white px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2"
                >
                  <PixelIcon id="play" size={16} />
                  <span>{tr(language, I18N.kickoff.en, I18N.kickoff.th)}</span>
                </button>
              )}
              {session.phase === 'halftime' && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('whistle');
                    onUpdateSession({ ...session, phase: 'playing' });
                  }}
                  className="pixel-btn bg-emerald-600 text-white px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2"
                >
                  <PixelIcon id="play" size={16} />
                  <span>{tr(language, I18N.secondHalf.en, I18N.secondHalf.th)}</span>
                </button>
              )}
              {session.phase === 'playing' && (
                <div className="flex items-center gap-1.5">
                  {([1, 2, 4] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        onChangeSpeed(spd);
                      }}
                      className={`pixel-btn px-3 py-1.5 text-xs font-bold ${
                        matchSpeed === spd
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tactical Mentality Toggle */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['defensive', 'balanced', 'attacking'] as MatchMentality[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    onUpdateSession({ ...session, mentality: m });
                  }}
                  className={`pixel-btn px-3 py-1.5 text-xs font-bold ${
                    session.mentality === m
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tr(language, I18N[`mentality_${m}`].en, I18N[`mentality_${m}`].th)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right HUD: Stamina, Rating, Live Stats & Commentary */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="pixel-panel p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">
                {tr(language, I18N.ratingHud.en, I18N.ratingHud.th)}
              </span>
              <span className="font-pixel text-sm text-amber-300 tabular-nums">
                <AnimatedNumber
                  value={session.playerRating}
                  decimals={1}
                  formatter={(n) => n.toFixed(1)}
                />
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300">
                  {tr(language, I18N.staminaHud.en, I18N.staminaHud.th)}
                </span>
                <span className="font-bold text-emerald-300 tabular-nums">
                  <AnimatedNumber value={Math.round(session.playerStamina)} />%
                </span>
              </div>
              <PixelStatBar
                value={session.playerStamina}
                color={
                  session.playerStamina > 50
                    ? 'emerald'
                    : session.playerStamina > 25
                      ? 'amber'
                      : 'rose'
                }
                heightClass="h-3"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="pixel-panel-dark p-2">
                <p className="text-[11px] text-slate-400">{tr(language, 'Goals', 'ประตู')}</p>
                <p className="font-bold text-white tabular-nums">
                  <AnimatedNumber value={session.playerGoals} />
                </p>
              </div>
              <div className="pixel-panel-dark p-2">
                <p className="text-[11px] text-slate-400">{tr(language, 'Assists', 'แอสซิสต์')}</p>
                <p className="font-bold text-white tabular-nums">
                  <AnimatedNumber value={session.playerAssists} />
                </p>
              </div>
              <div className="pixel-panel-dark p-2">
                <p className="text-[11px] text-slate-400">{tr(language, 'Poss.', 'ครองบอล')}</p>
                <p className="font-bold text-sky-300 tabular-nums">
                  <AnimatedNumber
                    value={session.isHomeUser ? session.possessionHome : 100 - session.possessionHome}
                  />
                  %
                </p>
              </div>
            </div>
          </div>

          {/* Scrolling Play-by-Play Commentary */}
          <div className="pixel-panel p-3.5 space-y-2">
            <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <PixelIcon id="mic" size={14} />
              <span>{tr(language, 'Live Commentary', 'เสียงบรรยายสด')}</span>
            </h3>
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {session.commentary.map((line) => (
                <div
                  key={line.id}
                  className={`text-xs p-2 border-2 ${
                    line.type === 'goal'
                      ? 'bg-emerald-950/70 border-emerald-600 text-emerald-200 font-bold'
                      : line.type === 'card'
                        ? 'bg-amber-950/70 border-amber-600 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-200'
                  }`}
                >
                  <span className="font-pixel text-[10px] text-amber-400 mr-2">
                    {line.minute}&apos;
                  </span>
                  <span>{tr(language, line.textEn, line.textTh)}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Interactive Key Highlight Moment Overlay */}
      {session.phase === 'highlight' && session.activeHighlight && (
        <div
          className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-3 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel-gold animate-modal-in w-full max-w-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b-2 border-amber-700/60 pb-2">
              <div className="flex items-center gap-2">
                <PixelIcon id="lightning" size={20} />
                <h2 className="text-sm sm:text-lg font-bold text-amber-300">
                  {tr(language, I18N.keyMomentTitle.en, I18N.keyMomentTitle.th)} ·{' '}
                  {session.activeHighlight.minute}&apos;
                </h2>
              </div>
              <span className="text-xs font-bold text-slate-200">
                {tr(
                  language,
                  `Pressure: ${session.activeHighlight.defenderPressure}%`,
                  `ความกดดัน: ${session.activeHighlight.defenderPressure}%`,
                )}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-base sm:text-xl font-bold text-white">
                {tr(
                  language,
                  session.activeHighlight.titleEn,
                  session.activeHighlight.titleTh,
                )}
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {tr(
                  language,
                  session.activeHighlight.promptEn,
                  session.activeHighlight.promptTh,
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {session.activeHighlight.options.map((opt) => (
                <button
                  key={opt.action}
                  type="button"
                  onClick={(e) => handleChoice(opt.action, e)}
                  className="pixel-btn bg-slate-900 hover:bg-slate-800 text-left p-3.5 space-y-1.5 border-2 border-slate-600"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold text-amber-300">
                      {tr(language, opt.labelEn, opt.labelTh)}
                    </span>
                    <span
                      className={`text-xs font-pixel px-1.5 py-0.5 ${
                        opt.successOdds >= 65
                          ? 'bg-emerald-800 text-emerald-200'
                          : opt.successOdds >= 45
                            ? 'bg-amber-800 text-amber-200'
                            : 'bg-rose-800 text-rose-200'
                      }`}
                    >
                      {opt.successOdds}%
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-300">
                    {tr(language, opt.descEn, opt.descTh)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Post-Match Breakdown & Manager Evaluation Modal */}
      {session.phase === 'fulltime' && (
        <div
          className="fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-3 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel animate-modal-in w-full max-w-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <PixelIcon id="whistle" size={20} />
                <h2 className="text-base sm:text-xl font-bold text-amber-300">
                  {tr(language, 'Full-Time Analytics', 'สรุปผลการแข่งขัน')}
                </h2>
              </div>
              <span className="font-pixel text-sm text-white">
                {session.homeClub.shortCode} {session.homeGoals} - {session.awayGoals}{' '}
                {session.awayClub.shortCode}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-400">{tr(language, 'Rating', 'เรตติ้ง')}</p>
                <p className="font-pixel text-sm text-amber-300">{session.playerRating.toFixed(1)}</p>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-400">{tr(language, 'Goals / Ast', 'ยิง / จ่าย')}</p>
                <p className="font-bold text-white">
                  {session.playerGoals} / {session.playerAssists}
                </p>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-400">{tr(language, 'Key Passes', 'จ่ายสำคัญ')}</p>
                <p className="font-bold text-sky-300">{session.playerKeyPasses}</p>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-400">{tr(language, 'Tackles / Saves', 'สกัด / เซฟ')}</p>
                <p className="font-bold text-emerald-300">
                  {session.playerTacklesWon} / {session.playerSaves}
                </p>
              </div>
            </div>

            <div className="pixel-panel-dark p-3 space-y-1.5 text-xs sm:text-sm">
              <p className="text-amber-300 font-bold">
                {tr(language, 'Man of the Match', 'นักเตะยอดเยี่ยมประจำนัด')}: {session.motmName}
              </p>
              <p className="text-slate-300">
                {tr(language, 'Distance Covered', 'ระยะทางวิ่งรวม')}: {session.distanceKm.toFixed(2)} km
              </p>
              <p className="text-emerald-300 pt-1">
                {tr(language, 'Manager Feedback', 'ความเห็นผู้จัดการทีม')}:{' '}
                {tr(language, session.managerFeedbackEn, session.managerFeedbackTh)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                pixelAudio.playSfx('click');
                onFinishMatch(session);
              }}
              className="w-full pixel-btn bg-emerald-600 hover:bg-emerald-500 text-white py-3 text-sm font-bold"
            >
              {tr(language, I18N.finishMatch.en, I18N.finishMatch.th)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
