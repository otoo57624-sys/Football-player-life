import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { I18N, enforceThaiBilateralSpacing, tr } from '../../data/i18n';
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
  const [paused, setPaused] = useState(false);
  const [hoveredAction, setHoveredAction] = useState<HighlightActionType | null>(null);
  const [execHold, setExecHold] = useState(false);
  const execTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (execTimerRef.current !== null) {
        window.clearTimeout(execTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (session.phase !== 'playing' || paused || execHold) return;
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
  }, [session, player, matchSpeed, paused, execHold, onUpdateSession, triggerImpact, emitConfetti]);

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
    setHoveredAction(null);
    setPaused(false);
    setExecHold(true);
    if (execTimerRef.current !== null) {
      window.clearTimeout(execTimerRef.current);
    }
    execTimerRef.current = window.setTimeout(() => {
      setExecHold(false);
      execTimerRef.current = null;
    }, 1150);
    onUpdateSession(nextSession);
  };

  const handleSkipToEnd = () => {
    pixelAudio.playSfx('click');
    setPaused(false);
    setHoveredAction(null);
    setExecHold(false);
    if (execTimerRef.current !== null) {
      window.clearTimeout(execTimerRef.current);
      execTimerRef.current = null;
    }

    let cur = session;
    let guard = 0;
    while (cur.phase !== 'fulltime' && guard < 220) {
      guard += 1;
      if (cur.phase === 'pre_match' || cur.phase === 'halftime') {
        cur = { ...cur, phase: 'playing' };
      } else if (cur.phase === 'highlight' && cur.activeHighlight) {
        const bestOpt = [...cur.activeHighlight.options].sort(
          (a, b) => b.successOdds - a.successOdds,
        )[0]!;
        cur = resolveHighlightChoice(cur, bestOpt.action, seed).nextSession;
      } else {
        cur = stepMatchMinute(cur, player);
      }
    }

    pixelAudio.playSfx('whistle');
    const userWon = cur.isHomeUser ? cur.homeGoals > cur.awayGoals : cur.awayGoals > cur.homeGoals;
    if (cur.phase === 'fulltime' && userWon) {
      pixelAudio.playSfx('celebrate');
      emitConfetti();
    }
    onUpdateSession(cur);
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
      {/* Broadcast Live Scoreboard HUD */}
      <header className="pixel-panel overflow-hidden">
        <div className="pixel-header-gradient p-3 sm:p-4 pr-16 sm:pr-32 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-sky-200">
            <PixelIcon id={weatherIcon} size={18} />
            <span className="font-bold">
              {tr(language, session.fixture.competitionNameEn, session.fixture.competitionNameTh)}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 mx-auto">
            <div className="flex items-center gap-2">
              <span
                className="w-4 h-4 border-2 border-white inline-block shadow-sm"
                style={{ backgroundColor: session.homeClub.primaryColor }}
              />
              <span className="text-xs sm:text-base font-bold text-white tracking-wide">
                {session.homeClub.shortCode}
              </span>
            </div>

            <div className="pixel-panel-gold px-3.5 sm:px-5 py-1.5 font-pixel text-base sm:text-xl text-amber-200 tabular-nums">
              <AnimatedNumber value={session.homeGoals} /> - <AnimatedNumber value={session.awayGoals} />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-base font-bold text-white tracking-wide">
                {session.awayClub.shortCode}
              </span>
              <span
                className="w-4 h-4 border-2 border-white inline-block shadow-sm"
                style={{ backgroundColor: session.awayClub.primaryColor }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 font-pixel text-xs text-emerald-300 tabular-nums">
            {paused && session.phase === 'playing' && (
              <span className="pixel-panel-gold px-2 py-1 text-[10px] text-amber-200">
                {tr(language, I18N.pausedStatus.en, I18N.pausedStatus.th)}
              </span>
            )}
            <span className="pixel-panel-dark px-2.5 py-1">
              <AnimatedNumber value={session.minute} />&apos;
            </span>
            {session.minute >= 90 && (
              <span className="text-amber-300">+{session.stoppageTime}</span>
            )}
          </div>
        </div>

        {/* Live Possession Momentum Strip */}
        <div className="h-1.5 w-full bg-slate-950 flex">
          <div
            className="h-full transition-[width] duration-300"
            style={{
              width: `${session.possessionHome}%`,
              backgroundColor: session.homeClub.primaryColor,
            }}
          />
          <div
            className="h-full transition-[width] duration-300"
            style={{
              width: `${100 - session.possessionHome}%`,
              backgroundColor: session.awayClub.primaryColor,
            }}
          />
        </div>
      </header>

      {/* Live 2D Pixel Pitch, Inline Tactical Slow-Motion Highlight & HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 space-y-3">
          <PitchCanvas
            session={session}
            player={player}
            language={language}
            paused={paused}
            hoveredAction={hoveredAction}
          />

          {/* Seamless Inline Key Highlight Decision Bar (Pitch Stays 100% Visible Above) */}
          {session.phase === 'highlight' && session.activeHighlight && (
            <section
              aria-live="polite"
              className="pixel-panel-gold animate-modal-in p-3.5 sm:p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-500/45 pb-2.5">
                <div className="flex items-center gap-2">
                  <PixelIcon id="lightning" size={20} />
                  <h2 className="text-sm sm:text-base font-bold text-amber-200">
                    {tr(language, I18N.keyMomentTitle.en, I18N.keyMomentTitle.th)} ·{' '}
                    {session.activeHighlight.minute}&apos;
                  </h2>
                  <span className="pixel-panel-dark px-2 py-0.5 text-[10px] font-bold text-sky-300 whitespace-nowrap">
                    {tr(language, I18N.tacticalSlowMo.en, I18N.tacticalSlowMo.th)}
                  </span>
                </div>

                <div className="flex items-center gap-2 min-w-[150px]">
                  <span className="text-xs font-bold text-rose-200 whitespace-nowrap">
                    {tr(
                      language,
                      `Pressure: ${session.activeHighlight.defenderPressure}%`,
                      enforceThaiBilateralSpacing(
                        `ความกดดัน: ${session.activeHighlight.defenderPressure}%`,
                      ),
                    )}
                  </span>
                  <PixelStatBar
                    value={session.activeHighlight.defenderPressure}
                    color="rose"
                    heightClass="h-2.5"
                  />
                </div>
              </div>

              <div className="pixel-panel-dark p-3 space-y-1">
                <h3 className="text-sm sm:text-base font-bold text-white">
                  {tr(
                    language,
                    session.activeHighlight.titleEn,
                    session.activeHighlight.titleTh,
                  )}
                </h3>
                <p className="text-xs text-sky-100 leading-relaxed">
                  {tr(
                    language,
                    session.activeHighlight.promptEn,
                    session.activeHighlight.promptTh,
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {session.activeHighlight.options.map((opt, idx) => {
                  const barColor =
                    opt.successOdds >= 65
                      ? 'emerald'
                      : opt.successOdds >= 45
                        ? 'amber'
                        : 'rose';
                  const riskText =
                    opt.riskLevel === 'low'
                      ? tr(language, 'High Control', 'ความชัวร์สูง')
                      : opt.riskLevel === 'medium'
                        ? tr(language, 'Balanced Play', 'สมดุล')
                        : tr(language, 'High Reward', 'เสี่ยงสูงผลตอบแทนคุ้ม');
                  const isHovered = hoveredAction === opt.action;
                  return (
                    <button
                      key={opt.action}
                      type="button"
                      style={{ '--stagger': idx } as CSSProperties}
                      onMouseEnter={() => setHoveredAction(opt.action)}
                      onMouseLeave={() => setHoveredAction(null)}
                      onFocus={() => setHoveredAction(opt.action)}
                      onBlur={() => setHoveredAction(null)}
                      onTouchStart={() => setHoveredAction(opt.action)}
                      onClick={(e) => handleChoice(opt.action, e)}
                      className={`pixel-btn animate-stagger-in text-left p-3 space-y-1.5 transition-colors ${
                        isHovered
                          ? 'pixel-btn-gold text-slate-950'
                          : 'pixel-btn-slate border-sky-400/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs sm:text-sm font-bold ${
                            isHovered ? 'text-slate-950' : 'text-amber-200'
                          }`}
                        >
                          {tr(language, opt.labelEn, opt.labelTh)}
                        </span>
                        <span
                          className={`text-xs font-pixel px-1.5 py-0.5 shrink-0 ${
                            opt.successOdds >= 65
                              ? 'bg-emerald-700 text-emerald-100'
                              : opt.successOdds >= 45
                                ? 'bg-amber-600 text-slate-950'
                                : 'bg-rose-700 text-rose-100'
                          }`}
                        >
                          {opt.successOdds}%
                        </span>
                      </div>

                      <PixelStatBar value={opt.successOdds} color={barColor} heightClass="h-2" />

                      <div
                        className={`flex items-center justify-between gap-2 text-[11px] ${
                          isHovered ? 'text-slate-900' : 'text-slate-300'
                        }`}
                      >
                        <span>{tr(language, opt.descEn, opt.descTh)}</span>
                      </div>
                      <p
                        className={`text-[10px] font-bold ${
                          isHovered ? 'text-slate-950' : 'text-sky-300'
                        }`}
                      >
                        {riskText}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Active Replay / Broadcast Action Flash Strip */}
          {session.lastAnimation && (
            <div
              className={`p-2.5 flex items-center justify-between gap-2 text-xs font-bold animate-stagger-in ${
                session.lastAnimation.type === 'goal'
                  ? 'pixel-panel-gold text-amber-200'
                  : session.lastAnimation.type === 'foul_card'
                    ? 'pixel-panel border-rose-500 text-rose-200'
                    : 'pixel-panel-emerald text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <PixelIcon
                  id={
                    session.lastAnimation.type === 'goal'
                      ? 'trophy'
                      : session.lastAnimation.type === 'foul_card'
                        ? session.redCarded
                          ? 'card_red'
                          : 'card_yellow'
                        : 'lightning'
                  }
                  size={16}
                />
                <span>
                  {tr(
                    language,
                    session.lastAnimation.bannerEn,
                    session.lastAnimation.bannerTh,
                  )}
                </span>
              </div>
              <span className="font-pixel text-[10px] text-amber-300">
                {tr(language, 'LIVE ACTION', 'จังหวะสำคัญ')}
              </span>
            </div>
          )}

          {/* Match Controls Bar: Kickoff / Pause-Resume / Speed / Skip-to-End / Mentalities */}
          <div className="pixel-panel p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              {session.phase === 'pre_match' && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('whistle');
                    setPaused(false);
                    onUpdateSession({ ...session, phase: 'playing' });
                  }}
                  className="pixel-btn pixel-btn-emerald px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0"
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
                    setPaused(false);
                    onUpdateSession({ ...session, phase: 'playing' });
                  }}
                  className="pixel-btn pixel-btn-emerald px-4 py-2 text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <PixelIcon id="play" size={16} />
                  <span>{tr(language, I18N.secondHalf.en, I18N.secondHalf.th)}</span>
                </button>
              )}
              {session.phase === 'playing' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setPaused((p) => !p);
                    }}
                    className={`pixel-btn px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      paused ? 'pixel-btn-emerald' : 'pixel-btn-gold'
                    }`}
                  >
                    <PixelIcon id={paused ? 'play' : 'pause'} size={14} />
                    <span>
                      {paused
                        ? tr(language, I18N.resumeMatch.en, I18N.resumeMatch.th)
                        : tr(language, I18N.pauseMatch.en, I18N.pauseMatch.th)}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {([1, 2, 4] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onChangeSpeed(spd);
                        }}
                        className={`pixel-btn px-2.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                          matchSpeed === spd
                            ? 'pixel-btn-sapphire animate-tab-glow'
                            : 'pixel-btn-slate'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </>
              )}

              {session.phase !== 'fulltime' && (
                <button
                  type="button"
                  onClick={handleSkipToEnd}
                  className="pixel-btn pixel-btn-indigo px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <PixelIcon id="fast_forward" size={14} />
                  <span>{tr(language, I18N.skipToEnd.en, I18N.skipToEnd.th)}</span>
                </button>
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
                  className={`pixel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                    session.mentality === m
                      ? m === 'attacking'
                        ? 'pixel-btn-crimson'
                        : m === 'defensive'
                          ? 'pixel-btn-sapphire'
                          : 'pixel-btn-gold'
                      : 'pixel-btn-slate'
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
              <span className="text-xs font-bold text-slate-200">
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
                <span className="font-bold text-slate-200">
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
                <p className="text-[11px] text-slate-300">{tr(language, 'Goals', 'ประตู')}</p>
                <p className="font-bold text-emerald-300 tabular-nums">
                  <AnimatedNumber value={session.playerGoals} />
                </p>
              </div>
              <div className="pixel-panel-dark p-2">
                <p className="text-[11px] text-slate-300">{tr(language, 'Assists', 'แอสซิสต์')}</p>
                <p className="font-bold text-amber-300 tabular-nums">
                  <AnimatedNumber value={session.playerAssists} />
                </p>
              </div>
              <div className="pixel-panel-dark p-2">
                <p className="text-[11px] text-slate-300">{tr(language, 'Poss.', 'ครองบอล')}</p>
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
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-100 font-bold'
                      : line.type === 'card'
                        ? 'bg-amber-950/80 border-amber-500 text-amber-100'
                        : line.type === 'save'
                          ? 'bg-sky-950/80 border-sky-500 text-sky-100'
                          : 'bg-slate-900/90 border-slate-700 text-slate-100'
                  }`}
                >
                  <span className="font-pixel text-[10px] text-amber-300 mr-2">
                    {line.minute}&apos;
                  </span>
                  <span>{tr(language, line.textEn, line.textTh)}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Post-Match Breakdown & Manager Evaluation Modal */}
      {session.phase === 'fulltime' && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/85 flex items-center justify-center p-3 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel animate-modal-in w-full max-w-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-sky-500/40 pb-3">
              <div className="flex items-center gap-2">
                <PixelIcon id="whistle" size={20} />
                <h2 className="text-base sm:text-xl font-bold text-amber-300">
                  {tr(language, 'Full-Time Analytics', 'สรุปผลการแข่งขัน')}
                </h2>
              </div>
              <span className="pixel-panel-gold px-3 py-1 font-pixel text-sm text-amber-200">
                {session.homeClub.shortCode} <AnimatedNumber value={session.homeGoals} /> -{' '}
                <AnimatedNumber value={session.awayGoals} /> {session.awayClub.shortCode}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-300">{tr(language, 'Rating', 'เรตติ้ง')}</p>
                <p className="font-pixel text-sm text-amber-300">
                  <AnimatedNumber
                    value={session.playerRating}
                    decimals={1}
                    formatter={(n) => n.toFixed(1)}
                  />
                </p>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-300">{tr(language, 'Goals / Ast', 'ยิง / จ่าย')}</p>
                <p className="font-bold text-emerald-300">
                  <AnimatedNumber value={session.playerGoals} /> /{' '}
                  <AnimatedNumber value={session.playerAssists} />
                </p>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-300">{tr(language, 'Key Passes', 'จ่ายสำคัญ')}</p>
                <p className="font-bold text-sky-300">
                  <AnimatedNumber value={session.playerKeyPasses} />
                </p>
              </div>
              <div className="pixel-panel-dark p-2.5">
                <p className="text-[11px] text-slate-300">{tr(language, 'Tackles / Saves', 'สกัด / เซฟ')}</p>
                <p className="font-bold text-emerald-300">
                  <AnimatedNumber value={session.playerTacklesWon} /> /{' '}
                  <AnimatedNumber value={session.playerSaves} />
                </p>
              </div>
            </div>

            <div className="pixel-panel-dark p-3.5 space-y-1.5 text-xs sm:text-sm">
              <p className="text-amber-300 font-bold">
                {tr(language, 'Man of the Match', 'นักเตะยอดเยี่ยมประจำนัด')}: {session.motmName}
              </p>
              <p className="text-slate-200 tabular-nums">
                {tr(language, 'Distance Covered', 'ระยะทางวิ่งรวม')}:{' '}
                {session.distanceKm.toFixed(2)} km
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
              className="w-full pixel-btn pixel-btn-emerald py-3 text-sm font-bold"
            >
              {tr(language, I18N.finishMatch.en, I18N.finishMatch.th)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
