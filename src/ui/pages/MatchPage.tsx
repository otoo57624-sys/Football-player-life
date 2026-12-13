import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  HALFTIME_ADJUSTMENT_LABELS,
  I18N,
  OFF_BALL_COMMAND_LABELS,
  PRE_MATCH_INSTRUCTION_LABELS,
  enforceThaiBilateralSpacing,
  getTacticalStyleLabel,
  tr,
} from '../../data/i18n';
import {
  SIGNATURE_CATEGORY_LABELS,
  SIGNATURE_RARITY_STYLES,
} from '../../data/signatureMovesCatalog';
import { pixelAudio } from '../../engine/audio';
import {
  getClubDisplayName,
  getStadiumDisplayName,
} from '../../engine/careerEngine';
import { getDifficultyProfile } from '../../engine/difficultyConfig';
import {
  applyManagerTouchlineShout,
  deliverManagerMatchTeamTalk,
  getMatchHalfBadge,
  makeManagerSubstitution,
  resolveHighlightChoice,
  stepMatchMinute,
  switchManagerFormationInMatch,
} from '../../engine/matchEngine';
import {
  MANAGER_FORMATIONS,
  MANAGER_FORMATION_LABELS,
  TEAM_TALK_LABELS,
  TOUCHLINE_SHOUT_LABELS,
} from '../../engine/managerCareerEngine';
import { generateLockerRoomThread } from '../../engine/lockerRoomEngine';
import type {
  HalftimeAdjustment,
  HeroicCutInEvent,
  HighlightActionType,
  Language,
  ManagerFormation,
  MatchMentality,
  MatchSession,
  OffBallCommand,
  PixelIconId,
  PlayerState,
  PreMatchInstruction,
  TeamTalkType,
  TouchlineShout,
  WorldState,
} from '../../engine/types';
import { HeroicCutInOverlay } from '../HeroicCutInOverlay';
import { LockerRoomChatModal } from '../LockerRoomChatModal';
import { AnimatedNumber, PixelStatBar, usePixelFx } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelClubCrest } from '../PixelPortrait';
import { PitchCanvas } from '../PitchCanvas';
import { MatchVsBanner } from '../TeamBanner';

type MatchPageProps = {
  language: Language;
  player: PlayerState;
  world?: WorldState;
  seed: string;
  session: MatchSession;
  matchSpeed: 1 | 2 | 3 | 4 | 5;
  onChangeSpeed: (spd: 1 | 2 | 3 | 4 | 5) => void;
  onUpdateSession: (next: MatchSession) => void;
  onUpdateCareerState?: (nextPlayer: PlayerState, nextWorld: WorldState) => void;
  onFinishMatch: (finalSession: MatchSession) => void;
};

export function MatchPage({
  language,
  player,
  world,
  seed,
  session,
  matchSpeed,
  onChangeSpeed,
  onUpdateSession,
  onUpdateCareerState,
  onFinishMatch,
}: MatchPageProps) {
  const { reducedMotion, triggerImpact, emitConfetti, emitFloatingText, emitSparks } = usePixelFx();
  const [paused, setPaused] = useState(false);
  const [showLockerChat, setShowLockerChat] = useState(false);
  const [cameraMode, setCameraMode] = useState<'broadcast' | 'full'>('broadcast');
  const [hoveredAction, setHoveredAction] = useState<HighlightActionType | null>(null);
  const [execHold, setExecHold] = useState(false);
  const [playOutActive, setPlayOutActive] = useState(false);
  const [playOutElapsedMs, setPlayOutElapsedMs] = useState(0);
  const [activeCutIn, setActiveCutIn] = useState<HeroicCutInEvent | null>(null);
  const [timingCursor, setTimingCursor] = useState(0.5);
  const [lockedCursor, setLockedCursor] = useState<number | null>(null);
  const [subOutEntityId, setSubOutEntityId] = useState<string>('');

  const execTimerRef = useRef<number | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const playOutIntervalRef = useRef<number | null>(null);
  const timingRef = useRef(0.5);

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const playerRef = useRef(player);
  playerRef.current = player;
  const onUpdateSessionRef = useRef(onUpdateSession);
  onUpdateSessionRef.current = onUpdateSession;
  const triggerImpactRef = useRef(triggerImpact);
  triggerImpactRef.current = triggerImpact;
  const emitConfettiRef = useRef(emitConfetti);
  emitConfettiRef.current = emitConfetti;

  const commitSession = (
    updater: MatchSession | ((prev: MatchSession) => MatchSession),
  ): MatchSession => {
    const next =
      typeof updater === 'function' ? updater(sessionRef.current) : updater;
    sessionRef.current = next;
    onUpdateSessionRef.current(next);
    return next;
  };

  const clearPlayOutTimers = () => {
    if (execTimerRef.current !== null) {
      window.clearTimeout(execTimerRef.current);
      execTimerRef.current = null;
    }
    if (impactTimerRef.current !== null) {
      window.clearTimeout(impactTimerRef.current);
      impactTimerRef.current = null;
    }
    if (playOutIntervalRef.current !== null) {
      window.clearInterval(playOutIntervalRef.current);
      playOutIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearPlayOutTimers();
    };
  }, []);

  const activeHighlightId = session.activeHighlight?.id ?? '';

  useEffect(() => {
    setLockedCursor(null);
    timingRef.current = 0.5;
    setTimingCursor(0.5);
  }, [activeHighlightId]);

  useEffect(() => {
    if (session.phase !== 'highlight' || !session.activeHighlight || lockedCursor !== null) {
      return;
    }
    let rafId = 0;
    const startTs = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startTs;
      const val = 0.5 + 0.48 * Math.sin(elapsed * 0.0042);
      timingRef.current = val;
      setTimingCursor(val);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [session.phase, session.activeHighlight, lockedCursor]);

  useEffect(() => {
    if (session.phase === 'fulltime') {
      clearPlayOutTimers();
      setExecHold(false);
      setPlayOutActive(false);
      setActiveCutIn(null);
      setHoveredAction(null);
      setLockedCursor(null);
      setPaused(false);
      if (!session.isManagerMatch && world && onUpdateCareerState) {
        const expectedKey = `${world.season}_${world.week}_post_match`;
        if (playerRef.current.lockerRoom?.lastThreadSeasonWeek !== expectedKey) {
          const nextPlayer = generateLockerRoomThread({
            player: playerRef.current,
            world,
            context: 'post_match',
            session: sessionRef.current,
          });
          onUpdateCareerState(nextPlayer, world);
        }
      }
    }
  }, [session.phase, session.isManagerMatch, world, onUpdateCareerState]);

  const isSimulationActive =
    session.phase === 'playing' && !paused && !execHold && activeCutIn === null;

  useEffect(() => {
    if (!isSimulationActive) return;
    const intervalMs =
      matchSpeed === 5
        ? 92
        : matchSpeed === 4
          ? 175
          : matchSpeed === 3
            ? 320
            : matchSpeed === 2
              ? 540
              : 980;
    const id = window.setInterval(() => {
      const curSession = sessionRef.current;
      if (curSession.phase !== 'playing') return;
      const next = stepMatchMinute(curSession, playerRef.current);
      if (next.phase === 'highlight') {
        pixelAudio.playSfx('whistle');
      } else if (next.homeGoals !== curSession.homeGoals || next.awayGoals !== curSession.awayGoals) {
        pixelAudio.playSfx('roar');
        triggerImpactRef.current('goal');
      } else if (next.phase === 'halftime' || next.phase === 'fulltime') {
        pixelAudio.playSfx('whistle');
        const userWon = next.isHomeUser
          ? next.homeGoals > next.awayGoals
          : next.awayGoals > next.homeGoals;
        if (next.phase === 'fulltime' && userWon) {
          pixelAudio.playSfx('celebrate');
          emitConfettiRef.current();
        }
      }
      sessionRef.current = next;
      onUpdateSessionRef.current(next);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isSimulationActive, matchSpeed]);

  const handleChoice = (
    action: HighlightActionType,
    e: React.MouseEvent<HTMLButtonElement>,
    signatureMoveId?: string,
  ) => {
    clearPlayOutTimers();
    pixelAudio.playSfx('kick');
    const rect = e.currentTarget.getBoundingClientRect();
    emitSparks(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      signatureMoveId ? 'gold' : 'sky',
      signatureMoveId ? 16 : 12,
    );
    const cursorToUse = lockedCursor ?? timingRef.current;
    const { nextSession, outcome, heroicCutIn } = resolveHighlightChoice(
      session,
      action,
      seed,
      cursorToUse,
      signatureMoveId,
    );

    if (nextSession.lastTimingGrade === 'sweet_spot') {
      emitFloatingText(
        rect.left + rect.width / 2,
        Math.max(100, rect.top - 48),
        tr(language, 'SWEET SPOT!', 'จังหวะทอง!'),
        'emerald',
      );
    } else if (nextSession.lastTimingGrade === 'mistimed') {
      emitFloatingText(
        rect.left + rect.width / 2,
        Math.max(100, rect.top - 48),
        tr(language, 'MISTIMED', 'จังหวะพลาด'),
        'rose',
      );
    }

    setLockedCursor(null);
    setHoveredAction(null);
    setPaused(false);
    setExecHold(true);
    setPlayOutActive(true);
    setPlayOutElapsedMs(0);
    commitSession(nextSession);

    const startTime = Date.now();
    playOutIntervalRef.current = window.setInterval(() => {
      setPlayOutElapsedMs(Date.now() - startTime);
    }, 45);

    const impactDelayMs = outcome === 'goal' || outcome === 'saved' ? 420 : 280;
    impactTimerRef.current = window.setTimeout(() => {
      if (outcome === 'goal') {
        pixelAudio.playSfx('goal');
        triggerImpact('goal');
        emitConfetti(rect.left + rect.width / 2, Math.max(120, rect.top - 120));
        emitFloatingText(
          rect.left + rect.width / 2,
          Math.max(120, rect.top - 80),
          tr(language, 'GOAL!', 'เข้าประตู!'),
          'gold',
        );
      } else if (outcome === 'saved') {
        pixelAudio.playSfx(heroicCutIn ? 'roar' : 'post');
        triggerImpact('post');
      } else if (outcome === 'foul_card') {
        pixelAudio.playSfx('whistle');
        triggerImpact('foul');
      } else if (outcome === 'miss') {
        pixelAudio.playSfx('groan');
      } else {
        pixelAudio.playSfx('roar');
        emitFloatingText(
          rect.left + rect.width / 2,
          Math.max(120, rect.top - 80),
          tr(language, '+Rating', '+ เรตติ้ง'),
          'emerald',
        );
      }
      impactTimerRef.current = null;
    }, impactDelayMs);

    // Allow full ball flight, keeper dive, net ripple, and teammate convergence before cut-in or kickoff reset
    const playOutDurationMs =
      heroicCutIn?.kind === 'signature_move'
        ? outcome === 'goal'
          ? 920
          : 620
        : outcome === 'goal'
          ? 1480
          : heroicCutIn
            ? 1320
            : 980;
    execTimerRef.current = window.setTimeout(() => {
      if (playOutIntervalRef.current !== null) {
        window.clearInterval(playOutIntervalRef.current);
        playOutIntervalRef.current = null;
      }
      setPlayOutActive(false);
      execTimerRef.current = null;

      if (heroicCutIn) {
        setActiveCutIn(heroicCutIn);
      } else {
        setExecHold(false);
      }
    }, playOutDurationMs);
  };

  const handleCutInComplete = () => {
    setActiveCutIn(null);
    setExecHold(false);
  };

  const handleSkipToEnd = () => {
    pixelAudio.playSfx('click');
    clearPlayOutTimers();
    setPaused(false);
    setHoveredAction(null);
    setPlayOutActive(false);
    setActiveCutIn(null);
    setExecHold(false);

    let cur = session;
    let guard = 0;
    while (cur.phase !== 'fulltime' && guard < 220) {
      guard += 1;
      if (cur.phase === 'pre_match' || cur.phase === 'halftime') {
        cur = { ...cur, phase: 'playing' };
      } else if (cur.phase === 'highlight' && cur.activeHighlight) {
        const bestOpt = [...cur.activeHighlight.options].sort(
          (a, b) => b.successOdds - a.successOdds,
        )[0];
        if (!bestOpt) {
          cur = { ...cur, phase: 'playing', activeHighlight: null };
        } else {
          cur = resolveHighlightChoice(cur, bestOpt.action, seed).nextSession;
        }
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
    commitSession({ ...cur, pendingHeroicCutIn: null });
  };

  const weatherIcon: PixelIconId =
    session.weather === 'rain'
      ? 'rain'
      : session.weather === 'snow'
        ? 'snow'
        : session.weather === 'night'
          ? 'night'
          : session.weather === 'wind'
            ? 'wind'
            : session.weather === 'sunset'
              ? 'sunset'
              : 'sun';

  const weatherLabel =
    session.weather === 'rain'
      ? tr(language, 'Rainy', 'ฝนตก')
      : session.weather === 'snow'
        ? tr(language, 'Snow', 'หิมะตก')
        : session.weather === 'night'
          ? tr(language, 'Floodlit Night', 'ไฟสนามค่ำ')
          : session.weather === 'wind'
            ? tr(language, 'Windy', 'ลมแรง')
            : session.weather === 'sunset'
              ? tr(language, 'Sunset', 'พลบค่ำ')
              : tr(language, 'Sunny', 'แดดจ้า');

  const momentumHome = Math.max(10, Math.min(90, Math.round(session.momentumHome ?? 50)));
  const halfBadge = getMatchHalfBadge(session.minute, session.phase);
  const displayMinute = session.minute > 90 ? 90 : session.minute;
  const addedMinutes = session.minute > 90 ? session.minute - 90 : 0;
  const userClub = session.isHomeUser ? session.homeClub : session.awayClub;

  return (
    <div className="min-h-screen overflow-x-clip py-2.5 sm:py-4 px-2.5 sm:px-6 max-w-6xl mx-auto space-y-3 sm:space-y-4">
      {/* Pinned Top Broadcast Live Scoreboard HUD */}
      <header className="sticky top-1 sm:top-2 z-40 pixel-panel overflow-hidden shadow-[0_12px_32px_rgba(2,6,23,0.88)]">
        <div className="flex h-1.5 w-full">
          <div className="flex-1" style={{ backgroundColor: session.homeClub.primaryColor }} />
          <div className="w-8 bg-amber-400" />
          <div className="flex-1" style={{ backgroundColor: session.awayClub.primaryColor }} />
        </div>
        <div className="pixel-header-gradient p-2 sm:p-3 pr-14 sm:pr-36 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-sky-200 flex-wrap">
              <span className="inline-flex items-center gap-1 bg-slate-950/70 border border-slate-700/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-100">
                <PixelIcon id={weatherIcon} size={15} />
                <span className="hidden sm:inline">{weatherLabel}</span>
              </span>
              <span className="font-bold truncate max-w-[180px] sm:max-w-none">
                {tr(language, session.fixture.competitionNameEn, session.fixture.competitionNameTh)}
              </span>
              {session.fixture.isDerby && (
                <span className="bg-rose-700 text-rose-100 border border-rose-400/70 px-1.5 py-0.5 text-[10px] font-bold">
                  {tr(language, I18N.derbyMatch.en, I18N.derbyMatch.th)}
                </span>
              )}
              {session.fixture.isNationalTeam && (
                <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[10px] font-bold">
                  {tr(language, I18N.nationalTeamFixture.en, I18N.nationalTeamFixture.th)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 truncate hidden sm:block">
              {getStadiumDisplayName(session.homeClub, language)} ({session.homeClub.stadiumCapacity.toLocaleString()})
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3.5 mx-auto">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="pixel-well p-1 shrink-0">
                <PixelClubCrest club={session.homeClub} size={22} />
              </div>
              <span
                className="text-xs sm:text-base font-bold text-white tracking-wide drop-shadow-[0_1px_0_#04070e]"
                title={getClubDisplayName(session.homeClub, language)}
              >
                {session.homeClub.shortCode}
              </span>
            </div>

            <div className="pixel-panel-gold px-3 sm:px-5 py-1 sm:py-1.5 font-pixel text-sm sm:text-xl text-amber-200 tabular-nums shadow-[0_3px_0_#04070e]">
              <AnimatedNumber value={session.homeGoals} /> - <AnimatedNumber value={session.awayGoals} />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span
                className="text-xs sm:text-base font-bold text-white tracking-wide drop-shadow-[0_1px_0_#04070e]"
                title={getClubDisplayName(session.awayClub, language)}
              >
                {session.awayClub.shortCode}
              </span>
              <div className="pixel-well p-1 shrink-0">
                <PixelClubCrest club={session.awayClub} size={22} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 font-pixel text-xs text-emerald-300 tabular-nums">
            <span className="pixel-panel-emerald px-2 py-1 text-[10px] font-sans font-bold text-emerald-200 whitespace-nowrap">
              {halfBadge.code} · {tr(language, halfBadge.en, halfBadge.th)}
            </span>
            {paused && session.phase === 'playing' && (
              <span className="pixel-panel-gold px-2 py-1 text-[10px] text-amber-200">
                {tr(language, I18N.pausedStatus.en, I18N.pausedStatus.th)}
              </span>
            )}
            <span className="pixel-well px-2.5 py-1 text-emerald-300">
              <AnimatedNumber value={displayMinute} />&apos;
            </span>
            {addedMinutes > 0 && (
              <span className="text-amber-300">+{addedMinutes}</span>
            )}
          </div>
        </div>

        {/* Live Possession & Match Momentum Tug-of-War Strips */}
        <div className="relative h-1.5 w-full bg-[#060a14] flex">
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
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-950/90" />
        </div>

        <div className="bg-[#060a15] border-t border-slate-800/80 px-3 py-1 flex items-center gap-2 text-[10px] font-bold">
          <span className="text-slate-300 tabular-nums shrink-0">
            {session.homeClub.shortCode} {momentumHome}%
          </span>
          <div className="relative flex-1 h-2 bg-slate-950 border border-slate-700/80 overflow-hidden flex">
            <div
              className="h-full transition-[width] duration-300"
              style={{
                width: `${momentumHome}%`,
                backgroundColor: session.homeClub.accentColor || session.homeClub.primaryColor,
              }}
            />
            <div
              className="h-full transition-[width] duration-300"
              style={{
                width: `${100 - momentumHome}%`,
                backgroundColor: session.awayClub.accentColor || session.awayClub.primaryColor,
              }}
            />
            <div className="absolute left-1/2 top-0 bottom-0 w-[2px] -translate-x-1/2 bg-white/85" />
          </div>
          <span className="text-amber-300 uppercase tracking-wider shrink-0 hidden sm:inline">
            {tr(language, 'MOMENTUM', 'โมเมนตัมเกม')}
          </span>
          <span className="text-slate-300 tabular-nums shrink-0">
            {100 - momentumHome}% {session.awayClub.shortCode}
          </span>
        </div>

        {/* Opponent AI Tactical Adaptation & Psychological State Strip */}
        {(session.aiTacticalState || session.psychologicalTagEn) && (
          <div className="bg-[#070b14] border-t border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {session.aiTacticalState && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-slate-900 text-sky-200 border border-sky-500/45 px-1.5 py-0.5 font-bold tabular-nums">
                  AI: {session.aiTacticalState.formationLabel} ({session.aiTacticalState.mentality}) ·{' '}
                  {tr(language, 'Subs', 'เปลี่ยนตัว')} {session.aiTacticalState.subsUsed}/3
                </span>
                {session.aiTacticalState.doubleMarkingUser && (
                  <span className="bg-rose-800 text-amber-200 border border-amber-400/75 px-1.5 py-0.5 font-bold">
                    {tr(language, '2X DOUBLE-MARKED', '2X โดนรุมประกบสอง')}
                  </span>
                )}
                {session.aiTacticalState.adaptationReasonEn && (
                  <span className="text-slate-300 hidden md:inline">
                    {tr(
                      language,
                      session.aiTacticalState.adaptationReasonEn,
                      session.aiTacticalState.adaptationReasonTh ??
                        session.aiTacticalState.adaptationReasonEn,
                    )}
                  </span>
                )}
              </div>
            )}
            {session.psychologicalTagEn && (
              <span className="bg-emerald-950 text-emerald-200 border border-emerald-500/45 px-2 py-0.5 font-bold">
                {tr(
                  language,
                  session.psychologicalTagEn,
                  session.psychologicalTagTh ?? session.psychologicalTagEn,
                )}
              </span>
            )}
            {session.rivalInOpponentClub && (
              <span className="bg-amber-950 text-amber-200 border border-amber-400/70 px-2 py-0.5 font-bold">
                {tr(
                  language,
                  `RIVAL CLASH: vs ${session.rivalInOpponentClub.rivalName} (OVR ${session.rivalInOpponentClub.rivalOvr})`,
                  enforceThaiBilateralSpacing(
                    `ศึกคู่แข่งตลอดกาล: พบ ${session.rivalInOpponentClub.rivalName} (OVR ${session.rivalInOpponentClub.rivalOvr})`,
                  ),
                )}
              </span>
            )}
          </div>
        )}
      </header>

      {/* Live 2D Pixel Pitch, Broadcast Controls & HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-3">
          {session.touchlineBanner && session.phase !== 'fulltime' && (
            <div className="pixel-panel-emerald px-3 py-1.5 flex items-center justify-between gap-2 text-xs font-bold text-emerald-100 animate-stagger-in">
              <div className="flex items-center gap-2 min-w-0">
                <PixelIcon id="mic" size={14} className="shrink-0" />
                <span className="truncate">
                  {tr(language, session.touchlineBanner.en, session.touchlineBanner.th)}
                </span>
              </div>
              <span className="font-pixel text-[10px] text-amber-300 shrink-0 tabular-nums">
                {session.touchlineBanner.minute}&apos;
              </span>
            </div>
          )}

          <PitchCanvas
            session={session}
            player={player}
            language={language}
            paused={paused}
            hoveredAction={hoveredAction}
            cameraMode={cameraMode}
            playOutActive={playOutActive}
            playOutElapsedMs={playOutElapsedMs}
          />

          {/* Live Dream Team Squad & Touchline Speech Bubble */}
          {session.activeBanterBubble && (
            <div
              className={`p-2.5 flex items-start gap-2.5 text-xs animate-stagger-in border-2 ${
                session.activeBanterBubble.tone === 'roast'
                  ? 'bg-rose-950/90 border-rose-400 text-rose-100'
                  : session.activeBanterBubble.tone === 'burnout'
                    ? 'bg-slate-900/95 border-sky-400 text-sky-100'
                    : session.activeBanterBubble.tone === 'chaos'
                      ? 'bg-amber-950/90 border-amber-400 text-amber-100'
                      : 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
              }`}
            >
              <div className="shrink-0 mt-0.5 bg-slate-950/85 border border-white/25 p-1.5">
                <PixelIcon
                  id={
                    session.activeBanterBubble.tone === 'story'
                      ? 'tactics'
                      : session.activeBanterBubble.tone === 'roast'
                        ? 'mic'
                        : 'megaphone'
                  }
                  size={15}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-amber-300">
                      {session.activeBanterBubble.speakerName}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-950/75 border border-white/20 text-slate-200">
                      {tr(
                        language,
                        session.activeBanterBubble.roleLabelEn,
                        session.activeBanterBubble.roleLabelTh,
                      )}
                    </span>
                  </div>
                  <span className="font-pixel text-[10px] text-amber-300 tabular-nums shrink-0">
                    {session.activeBanterBubble.minute}&apos;
                  </span>
                </div>
                <p className="text-xs leading-snug text-slate-100">
                  &ldquo;
                  {tr(
                    language,
                    session.activeBanterBubble.textEn,
                    session.activeBanterBubble.textTh,
                  )}
                  &rdquo;
                </p>
              </div>
            </div>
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
              <div className="flex items-center gap-2 shrink-0">
                {session.lastTimingGrade && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold border ${
                      session.lastTimingGrade === 'sweet_spot'
                        ? 'bg-emerald-950 text-emerald-200 border-emerald-400'
                        : session.lastTimingGrade === 'mistimed'
                          ? 'bg-rose-950 text-rose-200 border-rose-400'
                          : 'bg-slate-900 text-sky-200 border-sky-400/50'
                    }`}
                  >
                    {session.lastTimingGrade === 'sweet_spot'
                      ? tr(language, 'SWEET SPOT', 'จังหวะทอง')
                      : session.lastTimingGrade === 'mistimed'
                        ? tr(language, 'MISTIMED', 'จังหวะพลาด')
                        : tr(language, 'GOOD TIMING', 'จังหวะดี')}
                  </span>
                )}
                <span className="font-pixel text-[10px] text-amber-300">
                  {tr(language, 'LIVE ACTION', 'จังหวะสำคัญ')}
                </span>
              </div>
            </div>
          )}

          {/* Match Controls Console Deck: Kickoff / Pause-Resume / Speed / Camera / Skip-to-End / Mentalities */}
          <div className="pixel-panel p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              {session.phase === 'pre_match' && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('whistle');
                    setPaused(false);
                    commitSession((cur) => ({ ...cur, phase: 'playing' }));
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
                    commitSession((cur) => ({ ...cur, phase: 'playing' }));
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

                  <div className="pixel-well p-1 flex items-center gap-1">
                    {([1, 2, 3, 4, 5] as const).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onChangeSpeed(spd);
                        }}
                        className={`pixel-btn px-2 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 tabular-nums ${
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

              {/* Toggle Dynamic Broadcast Cam / Full Pitch View */}
              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('click');
                  setCameraMode((prev) => (prev === 'broadcast' ? 'full' : 'broadcast'));
                }}
                className={`pixel-btn px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  cameraMode === 'broadcast' ? 'pixel-btn-teal' : 'pixel-btn-slate'
                }`}
              >
                <PixelIcon id="tactics" size={14} />
                <span>
                  {cameraMode === 'broadcast'
                    ? tr(language, I18N.broadcastCam.en, I18N.broadcastCam.th)
                    : tr(language, I18N.fullPitchCam.en, I18N.fullPitchCam.th)}
                </span>
              </button>

              {session.phase !== 'fulltime' && (
                <button
                  type="button"
                  onClick={handleSkipToEnd}
                  className="pixel-btn pixel-btn-indigo px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <PixelIcon id="fast_forward" size={14} />
                  <span>{tr(language, I18N.skipToEnd.en, I18N.skipToEnd.th)}</span>
                </button>
              )}
            </div>

            {/* Tactical Mentality Toggle */}
            <div className="pixel-well p-1 flex items-center gap-1 flex-wrap">
              {(['defensive', 'balanced', 'attacking'] as MatchMentality[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    commitSession((cur) => ({ ...cur, mentality: m }));
                  }}
                  className={`pixel-btn px-2.5 py-1 text-xs font-bold whitespace-nowrap shrink-0 ${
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

          {/* Live Off-Ball Positioning & Pressing Command Bar (Solo Player Mode) */}
          {!session.isManagerMatch && session.phase !== 'fulltime' && (
            <div className="pixel-panel p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <PixelIcon id="sprint" size={15} />
                  <span>
                    {tr(language, I18N.offBallControlTitle.en, I18N.offBallControlTitle.th)}
                  </span>
                </h3>
                <span className="text-[11px] text-slate-300">
                  {tr(
                    language,
                    OFF_BALL_COMMAND_LABELS[session.offBallCommand ?? 'hold_conserve'].descEn,
                    OFF_BALL_COMMAND_LABELS[session.offBallCommand ?? 'hold_conserve'].descTh,
                  )}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  ['make_run', 'drop_deep', 'high_press', 'hold_conserve'] as OffBallCommand[]
                ).map((cmd) => {
                  const active = (session.offBallCommand ?? 'hold_conserve') === cmd;
                  const pair = OFF_BALL_COMMAND_LABELS[cmd];
                  return (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        commitSession((cur) => ({ ...cur, offBallCommand: cmd }));
                      }}
                      className={`pixel-btn px-2.5 py-2 text-xs font-bold ${
                        active ? 'pixel-btn-teal' : 'pixel-btn-slate'
                      }`}
                    >
                      {tr(language, pair.en, pair.th)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Touchline Coaching Console (Head Coach Manager Mode) */}
          {session.isManagerMatch && session.phase !== 'fulltime' && (
            <div className="pixel-panel-emerald p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/35 pb-2">
                <h3 className="text-xs sm:text-sm font-bold text-emerald-200 flex items-center gap-1.5">
                  <PixelIcon id="tactics" size={15} />
                  <span>
                    {tr(language, 'Touchline Coaching Console', 'แผงสั่งการผู้จัดการทีมข้างสนาม')}
                  </span>
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span className="bg-slate-950/85 border border-sky-400/50 text-sky-200 px-2 py-0.5">
                    {tr(language, 'Formation', 'ระบบ')}: {session.managerFormation ?? '4-3-3'}
                  </span>
                  <span className="bg-slate-950/85 border border-amber-400/50 text-amber-200 px-2 py-0.5 tabular-nums">
                    {tr(language, 'Subs Left', 'เปลี่ยนตัวเหลือ')}:{' '}
                    {(session.managerMaxSubs ?? 5) - (session.managerSubsUsed ?? 0)}/
                    {session.managerMaxSubs ?? 5}
                  </span>
                </div>
              </div>

              {/* Formation Switcher */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-sky-200">
                  {tr(language, 'Live Formation Switch', 'ปรับระบบการเล่นสด')}
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {MANAGER_FORMATIONS.map((fmt: ManagerFormation) => {
                    const active = (session.managerFormation ?? '4-3-3') === fmt;
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          commitSession((cur) => switchManagerFormationInMatch(cur, fmt));
                        }}
                        className={`pixel-btn px-2 py-1.5 text-[11px] font-bold ${
                          active ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-slate'
                        }`}
                        title={tr(language, MANAGER_FORMATION_LABELS[fmt].en, MANAGER_FORMATION_LABELS[fmt].th)}
                      >
                        {fmt === '4-4-2_diamond' ? '4-4-2 D' : fmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Touchline Shouts */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-amber-200">
                  {tr(language, 'Touchline Shouts', 'คำสั่งตะโกนข้างสนาม')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(Object.keys(TOUCHLINE_SHOUT_LABELS) as TouchlineShout[]).map((shout) => {
                    const active = session.activeTouchlineShout === shout;
                    const pair = TOUCHLINE_SHOUT_LABELS[shout];
                    return (
                      <button
                        key={shout}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('stamp');
                          commitSession((cur) => applyManagerTouchlineShout(cur, shout));
                        }}
                        className={`pixel-btn px-2 py-1.5 text-xs font-bold ${
                          active ? 'pixel-btn-teal' : 'pixel-btn-slate'
                        }`}
                      >
                        {tr(language, pair.en, pair.th)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Substitutions */}
              {(session.managerBench?.length ?? 0) > 0 &&
                (session.managerSubsUsed ?? 0) < (session.managerMaxSubs ?? 5) && (
                  <div className="pixel-panel-dark p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-emerald-300">
                        {tr(language, 'Live Substitutions Bench', 'ม้านั่งสำรองเปลี่ยนตัวสด')}
                      </span>
                      <select
                        value={
                          subOutEntityId ||
                          session.entities.find(
                            (e) =>
                              e.team === (session.isHomeUser ? 'home' : 'away') &&
                              e.role !== 'GK',
                          )?.id ||
                          ''
                        }
                        onChange={(e) => setSubOutEntityId(e.target.value)}
                        className="bg-slate-900 border border-slate-600 text-xs text-slate-100 px-2 py-1"
                      >
                        {session.entities
                          .filter(
                            (e) =>
                              e.team === (session.isHomeUser ? 'home' : 'away') &&
                              e.role !== 'GK',
                          )
                          .map((ent) => (
                            <option key={ent.id} value={ent.id}>
                              #{ent.shirtNumber} {ent.role}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(session.managerBench ?? []).map((cand) => {
                        const targetOut =
                          subOutEntityId ||
                          session.entities.find(
                            (e) =>
                              e.team === (session.isHomeUser ? 'home' : 'away') &&
                              e.role === cand.role,
                          )?.id ||
                          session.entities.find(
                            (e) =>
                              e.team === (session.isHomeUser ? 'home' : 'away') &&
                              e.role !== 'GK',
                          )?.id ||
                          '';
                        return (
                          <button
                            key={cand.id}
                            type="button"
                            disabled={!targetOut}
                            onClick={() => {
                              pixelAudio.playSfx('click');
                              commitSession((cur) =>
                                makeManagerSubstitution(cur, targetOut, cand.id),
                              );
                            }}
                            className="pixel-btn pixel-btn-slate px-2 py-1 text-[11px] font-bold"
                          >
                            + {cand.name} ({cand.role} · {cand.ovr})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Manager Pre-Match & Halftime Dressing Room Team Talk */}
          {session.isManagerMatch &&
            (session.phase === 'pre_match' || session.phase === 'halftime') && (
              <div className="pixel-panel-gold p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/35 pb-2">
                  <h3 className="text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-1.5">
                    <PixelIcon id="mic" size={16} />
                    <span>
                      {session.phase === 'pre_match'
                        ? tr(language, 'Pre-Match Dressing Room Team Talk', 'ปลุกใจลูกทีมก่อนคิกออฟ')
                        : tr(language, 'Halftime Dressing Room Team Talk', 'แก้เกมและปลุกใจช่วงพักครึ่ง')}
                    </span>
                  </h3>
                  {session.teamTalkType && (
                    <span className="text-[11px] font-bold text-emerald-300">
                      {tr(
                        language,
                        TEAM_TALK_LABELS[session.teamTalkType].en,
                        TEAM_TALK_LABELS[session.teamTalkType].th,
                      )}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(TEAM_TALK_LABELS) as TeamTalkType[]).map((talk) => {
                    const active = session.teamTalkType === talk;
                    const pair = TEAM_TALK_LABELS[talk];
                    return (
                      <button
                        key={talk}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('stamp');
                          commitSession((cur) => deliverManagerMatchTeamTalk(cur, talk));
                        }}
                        className={`pixel-btn text-left p-2.5 space-y-1 ${
                          active ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                        }`}
                      >
                        <p className="text-xs font-bold text-white">
                          {tr(language, pair.en, pair.th)}
                        </p>
                        <p className="text-[11px] text-slate-200/90 leading-snug">
                          {tr(language, pair.descEn, pair.descTh)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Pre-Match Opposition Scouting Report & Gameplan (Solo Player Mode) */}
          {!session.isManagerMatch && session.phase === 'pre_match' && session.scoutingReport && (
            <div className="pixel-panel-gold p-3.5 space-y-3">
              <MatchVsBanner
                homeClub={session.homeClub}
                awayClub={session.awayClub}
                language={language}
                competitionTitle={tr(
                  language,
                  session.fixture.competitionNameEn,
                  session.fixture.competitionNameTh,
                )}
                isDerby={session.fixture.isDerby}
                isNationalTeam={session.fixture.isNationalTeam}
                compact
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/35 pb-2">
                <h3 className="text-xs sm:text-sm font-bold text-amber-200 flex items-center gap-1.5">
                  <PixelIcon id="eye" size={16} />
                  <span>
                    {tr(language, I18N.scoutingReportTitle.en, I18N.scoutingReportTitle.th)}
                  </span>
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {world && onUpdateCareerState && (
                    <button
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        setShowLockerChat(true);
                      }}
                      className="pixel-btn pixel-btn-sapphire px-2.5 py-1 text-[11px] font-bold flex items-center gap-1"
                    >
                      <PixelIcon id="chat" size={13} />
                      <span>{tr(language, 'Locker Chat', 'แชทกลุ่มทีม')}</span>
                      {(player.lockerRoom?.unreadCount ?? 0) > 0 && (
                        <span className="bg-amber-400 text-slate-950 px-1 text-[9px] font-pixel leading-none py-0.5 tabular-nums">
                          {player.lockerRoom?.unreadCount}
                        </span>
                      )}
                    </button>
                  )}
                  <span className="text-[11px] font-bold bg-slate-950/80 text-sky-200 px-2 py-0.5 border border-sky-400/40 tabular-nums">
                    {getTacticalStyleLabel(session.scoutingReport.oppStyle, language)} · OVR{' '}
                    {session.scoutingReport.oppStrength}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="pixel-panel-dark p-2.5 space-y-1">
                  <p className="text-[11px] font-bold text-rose-300">
                    {tr(language, 'Opposition Threat', 'จุดอันตรายของคู่แข่ง')}
                  </p>
                  <p className="text-slate-100 leading-snug">
                    {tr(
                      language,
                      session.scoutingReport.keyThreatEn,
                      session.scoutingReport.keyThreatTh,
                    )}
                  </p>
                </div>
                <div className="pixel-panel-dark p-2.5 space-y-1">
                  <p className="text-[11px] font-bold text-emerald-300">
                    {tr(language, 'Exploitable Weakness', 'ช่องโหว่ที่เจาะได้')}
                  </p>
                  <p className="text-slate-100 leading-snug">
                    {tr(
                      language,
                      session.scoutingReport.weaknessEn,
                      session.scoutingReport.weaknessTh,
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    'attack_channels',
                    'control_midfield',
                    'compact_block',
                    'target_man_link',
                  ] as PreMatchInstruction[]
                ).map((instr) => {
                  const selected =
                    (session.preMatchInstruction ??
                      session.scoutingReport?.recommendedInstruction) === instr;
                  const isRec = session.scoutingReport?.recommendedInstruction === instr;
                  const pair = PRE_MATCH_INSTRUCTION_LABELS[instr];
                  return (
                    <button
                      key={instr}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('stamp');
                        commitSession((cur) => ({ ...cur, preMatchInstruction: instr }));
                      }}
                      className={`pixel-btn text-left p-2.5 space-y-1 ${
                        selected ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-white">
                          {tr(language, pair.en, pair.th)}
                        </span>
                        {isRec && (
                          <span className="text-[10px] font-bold bg-amber-400 text-slate-950 px-1.5 py-0.5 shrink-0">
                            {tr(language, 'Scout Pick', 'แมวมองแนะนำ')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-200/90 leading-snug">
                        {tr(language, pair.descEn, pair.descTh)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Halftime Dressing Room Tactical Adjustments (Solo Player Mode) */}
          {!session.isManagerMatch && session.phase === 'halftime' && (
            <div className="pixel-panel-emerald p-3.5 space-y-3">
              <MatchVsBanner
                homeClub={session.homeClub}
                awayClub={session.awayClub}
                language={language}
                competitionTitle={tr(
                  language,
                  session.fixture.competitionNameEn,
                  session.fixture.competitionNameTh,
                )}
                isDerby={session.fixture.isDerby}
                isNationalTeam={session.fixture.isNationalTeam}
                homeGoals={session.homeGoals}
                awayGoals={session.awayGoals}
                compact
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/35 pb-2">
                <h3 className="text-xs sm:text-sm font-bold text-emerald-200 flex items-center gap-1.5">
                  <PixelIcon id="tactics" size={16} />
                  <span>
                    {tr(language, I18N.halftimeBriefingTitle.en, I18N.halftimeBriefingTitle.th)}
                  </span>
                </h3>
                <span className="text-[11px] font-bold text-amber-200 tabular-nums">
                  {session.homeClub.shortCode} {session.homeGoals} - {session.awayGoals}{' '}
                  {session.awayClub.shortCode} · {tr(language, 'Stamina', 'ความฟิต')}{' '}
                  {Math.round(session.playerStamina)}%
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    'exploit_flanks',
                    'high_tempo_press',
                    'counter_compact',
                    'roam_free',
                  ] as HalftimeAdjustment[]
                ).map((adj) => {
                  const active = session.halftimeAdjustment === adj;
                  const pair = HALFTIME_ADJUSTMENT_LABELS[adj];
                  return (
                    <button
                      key={adj}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('stamp');
                        commitSession((cur) => ({ ...cur, halftimeAdjustment: adj }));
                      }}
                      className={`pixel-btn text-left p-2.5 space-y-1 ${
                        active ? 'pixel-btn-gold text-slate-950' : 'pixel-btn-slate'
                      }`}
                    >
                      <p
                        className={`text-xs font-bold ${
                          active ? 'text-slate-950' : 'text-amber-200'
                        }`}
                      >
                        {tr(language, pair.en, pair.th)}
                      </p>
                      <p
                        className={`text-[11px] leading-snug ${
                          active ? 'text-slate-900' : 'text-slate-200/90'
                        }`}
                      >
                        {tr(language, pair.descEn, pair.descTh)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right HUD: Stamina, Rating, Live Stats & Commentary */}
        <aside className="lg:col-span-4 min-w-0 space-y-3">
          <div className="pixel-panel p-3 sm:p-3.5 space-y-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2 min-w-0 border-b border-slate-700/80 pb-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-200 truncate">
                  {tr(language, I18N.ratingHud.en, I18N.ratingHud.th)}
                </p>
                <p className="text-[10px] text-sky-200/75 truncate">
                  {player.primaryRole} · {getClubDisplayName(userClub, language)}
                </p>
              </div>
              <div className="pixel-ovr-shield bg-amber-400 text-slate-950 px-2.5 py-1 font-pixel text-sm tabular-nums shrink-0 shadow-[0_2px_0_#04070e]">
                <AnimatedNumber
                  value={session.playerRating}
                  decimals={1}
                  formatter={(n) => n.toFixed(1)}
                />
              </div>
            </div>

            <div className="pixel-well p-2.5 space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs min-w-0">
                <span className="font-bold text-slate-200 truncate">
                  {tr(language, I18N.staminaHud.en, I18N.staminaHud.th)}
                </span>
                <span className="font-bold text-emerald-300 tabular-nums shrink-0">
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

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center pt-0.5 min-w-0">
              {player.primaryRole === 'GK' ? (
                <>
                  <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                    <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Saves', 'เซฟ')}</p>
                    <p className="font-pixel text-xs text-cyan-300 tabular-nums mt-0.5">
                      <AnimatedNumber value={session.playerSaves} />
                    </p>
                  </div>
                  <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                    <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Key Pass', 'เปิดเกม')}</p>
                    <p className="font-pixel text-xs text-amber-300 tabular-nums mt-0.5">
                      <AnimatedNumber value={session.playerKeyPasses} />
                    </p>
                  </div>
                </>
              ) : player.primaryRole === 'CB' ||
                player.primaryRole === 'LB' ||
                player.primaryRole === 'RB' ||
                player.primaryRole === 'CDM' ? (
                <>
                  <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                    <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Tackles', 'สกัดบอล')}</p>
                    <p className="font-pixel text-xs text-emerald-300 tabular-nums mt-0.5">
                      <AnimatedNumber value={session.playerTacklesWon} />
                    </p>
                  </div>
                  <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                    <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Key Pass', 'จ่ายสำคัญ')}</p>
                    <p className="font-pixel text-xs text-amber-300 tabular-nums mt-0.5">
                      <AnimatedNumber value={session.playerKeyPasses} />
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                    <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Goals', 'ประตู')}</p>
                    <p className="font-pixel text-xs text-emerald-300 tabular-nums mt-0.5">
                      <AnimatedNumber value={session.playerGoals} />
                    </p>
                  </div>
                  <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                    <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Assists', 'แอสซิสต์')}</p>
                    <p className="font-pixel text-xs text-amber-300 tabular-nums mt-0.5">
                      <AnimatedNumber value={session.playerAssists} />
                    </p>
                  </div>
                </>
              )}
              <div className="pixel-well p-1.5 sm:p-2 min-w-0">
                <p className="text-[11px] text-slate-300 truncate">{tr(language, 'Poss.', 'ครองบอล')}</p>
                <p className="font-pixel text-xs text-sky-300 tabular-nums mt-0.5">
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
            <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 border-b border-slate-700/80 pb-1.5">
              <PixelIcon id="mic" size={14} />
              <span>{tr(language, 'Live Commentary', 'เสียงบรรยายสด')}</span>
            </h3>
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {session.commentary.map((line) => (
                <div
                  key={line.id}
                  className={`text-xs p-2 border-2 ${
                    line.type === 'goal'
                      ? 'bg-emerald-950/85 border-emerald-400 text-emerald-100 font-bold'
                      : line.type === 'card'
                        ? 'bg-amber-950/85 border-amber-400 text-amber-100'
                        : line.type === 'save'
                          ? 'bg-sky-950/85 border-sky-400 text-sky-100'
                          : 'bg-[#070b14] border-slate-700/80 text-slate-100'
                  }`}
                >
                  <span className="font-pixel text-[10px] text-amber-300 mr-2 tabular-nums">
                    {line.minute}&apos;
                  </span>
                  <span>{tr(language, line.textEn, line.textTh)}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Dead-Center Viewport Portal Key Highlight Decision Modal (Zero Clipping) */}
      {session.phase === 'highlight' &&
        session.activeHighlight &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            <section
              aria-live="polite"
              className="w-full max-w-2xl max-h-[94dvh] overflow-y-auto pixel-panel-gold animate-modal-in p-2 sm:p-3 space-y-1.5 shadow-[0_18px_60px_rgba(2,6,23,0.92)]"
            >
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-amber-500/45 pb-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <PixelIcon id="lightning" size={15} className="shrink-0" />
              <h2 className="text-xs sm:text-sm font-bold text-amber-200 truncate">
                {tr(language, I18N.keyMomentTitle.en, I18N.keyMomentTitle.th)} ·{' '}
                {session.activeHighlight.minute}&apos;
              </h2>
              {(
                ['free_kick', 'penalty_kick', 'corner_kick'] as const
              ).includes(session.activeHighlight.scenario as never) ? (
                <span className="bg-amber-800 border border-amber-400/75 px-1.5 py-0.5 text-[10px] font-bold text-amber-100 whitespace-nowrap">
                  {tr(language, 'SET PIECE TARGET', 'เล็งจุดลูกตั้งเตะ')}
                </span>
              ) : (
                [
                  'ball_starvation',
                  'trash_talk_duel',
                  'referee_controversy',
                  'tactical_exhaustion',
                  'gk_wall_command',
                  'defensive_tactical_foul',
                ] as const
              ).includes(session.activeHighlight.scenario as never) ? (
                <span className="bg-fuchsia-900 border border-fuchsia-400/60 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-100 whitespace-nowrap">
                  {tr(language, 'PSYCHOLOGY / DRAMA', 'จิตวิทยาและดราม่า')}
                </span>
              ) : (
                  [
                    'gk_one_on_one',
                    'gk_penalty_faceoff',
                    'gk_sweeper_rush',
                    'gk_distribution_launch',
                    'gk_corner_command',
                  ] as const
                ).includes(session.activeHighlight.scenario as never) ? (
                <span className="bg-cyan-900 border border-cyan-400/70 px-1.5 py-0.5 text-[10px] font-bold text-cyan-100 whitespace-nowrap">
                  {tr(language, 'GK DECISION', 'จังหวะผู้รักษาประตู')}
                </span>
              ) : (
                  [
                    'def_recovery_channel',
                    'def_tactical_duel',
                    'def_build_up_press',
                    'def_set_piece_marking',
                    'last_man_defense',
                    'aerial_corner',
                  ] as const
                ).includes(session.activeHighlight.scenario as never) ? (
                <span className="bg-emerald-900 border border-emerald-400/70 px-1.5 py-0.5 text-[10px] font-bold text-emerald-100 whitespace-nowrap">
                  {tr(language, 'DEFENSIVE DUEL', 'ดวลเกมรับสำคัญ')}
                </span>
              ) : (
                <span className="pixel-panel-dark px-1.5 py-0.5 text-[10px] font-bold text-sky-300 whitespace-nowrap hidden sm:inline-block">
                  {tr(language, I18N.tacticalSlowMo.en, I18N.tacticalSlowMo.th)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto sm:min-w-[150px]">
              <span className="text-[11px] font-bold text-rose-200 whitespace-nowrap">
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
                heightClass="h-1.5"
              />
            </div>
          </div>

          <div className="pixel-panel-dark px-2.5 py-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
              {tr(
                language,
                session.activeHighlight.titleEn,
                session.activeHighlight.titleTh,
              )}
            </h3>
            <p className="text-[11px] text-sky-100 leading-snug">
              {tr(
                language,
                session.activeHighlight.promptEn,
                session.activeHighlight.promptTh,
              )}
            </p>
          </div>

          {session.activeHighlight.tacticalCue && (
            <div className="pixel-panel-emerald px-2.5 py-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-emerald-200">
                <PixelIcon id="eye" size={14} className="shrink-0" />
                <span>
                  {tr(
                    language,
                    session.activeHighlight.tacticalCue.labelEn,
                    session.activeHighlight.tacticalCue.labelTh,
                  )}
                </span>
              </div>
              <span className="text-emerald-100/90">
                {tr(
                  language,
                  session.activeHighlight.tacticalCue.hintEn,
                  session.activeHighlight.tacticalCue.hintTh,
                )}
              </span>
            </div>
          )}

          {/* Interactive Precision Timing & Power Execution Gauge */}
          <div className="pixel-panel-dark px-2.5 py-1.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-amber-200 flex items-center gap-1.5">
                <PixelIcon id="target" size={13} />
                <span>
                  {tr(language, I18N.precisionTimingLabel.en, I18N.precisionTimingLabel.th)}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-emerald-300 font-bold hidden sm:inline">
                  {tr(
                    language,
                    'Strike near green center for +11% Sweet Spot!',
                    'กดตอนตัวชี้เข้าโซนเขียวเพื่อรับโบนัส +11%',
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setLockedCursor((prev) => (prev === null ? timingRef.current : null));
                  }}
                  className={`pixel-btn px-2 py-0.5 text-[10px] font-bold ${
                    lockedCursor !== null ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                  }`}
                >
                  {lockedCursor !== null
                    ? tr(language, 'Timing Locked', 'ล็อกจังหวะแล้ว')
                    : tr(language, 'Lock Timing', 'ล็อกจังหวะ')}
                </button>
              </div>
            </div>

            <div className="relative h-3.5 bg-[#060a14] border-2 border-slate-600 overflow-hidden shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]">
              {(() => {
                const prof = getDifficultyProfile(session.difficultyMode);
                const goodLeft = Math.round((0.5 - prof.goodWindowHalfWidth) * 100);
                const goodWidth = Math.round(prof.goodWindowHalfWidth * 200);
                const sweetLeft = Math.round((0.5 - prof.sweetSpotHalfWidth) * 100);
                const sweetWidth = Math.round(prof.sweetSpotHalfWidth * 200);
                return (
                  <>
                    <div
                      className="absolute top-0 bottom-0 bg-amber-500/30"
                      style={{ left: `${goodLeft}%`, width: `${goodWidth}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 bg-emerald-400/75 border-x border-emerald-200"
                      style={{ left: `${sweetLeft}%`, width: `${sweetWidth}%` }}
                    />
                  </>
                );
              })()}
              {[25, 50, 75].map((pct) => (
                <div
                  key={pct}
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-slate-950/60"
                  style={{ left: `${pct}%` }}
                />
              ))}
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_8px_#fde047]"
                style={{
                  left: `calc(${Math.round((lockedCursor ?? timingCursor) * 100)}% - 3px)`,
                }}
              />
            </div>
          </div>

          {session.activeHighlight.signatureOptions &&
            session.activeHighlight.signatureOptions.length > 0 && (
              <div className="space-y-1.5 pb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-amber-300 flex items-center gap-1.5">
                    <PixelIcon id="flame" size={14} />
                    <span>
                      {tr(
                        language,
                        'Signature Move Ready! (No Odds Spoiler)',
                        'ท่าไม้ตายพร้อมปลดปล่อย! (ลุ้นจังหวะจริง)',
                      )}
                    </span>
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {session.activeHighlight.signatureOptions.slice(0, 1).map((sig) => {
                    const catMeta = SIGNATURE_CATEGORY_LABELS[sig.category];
                    const rarMeta = SIGNATURE_RARITY_STYLES[sig.rarity];
                    const sparkTone =
                      sig.cutInEffectType === 'LIGHTNING_DASH'
                        ? 'bg-cyan-300'
                        : sig.cutInEffectType === 'IRON_WALL'
                          ? 'bg-emerald-300'
                          : sig.cutInEffectType === 'METEOR_SAVE'
                            ? 'bg-violet-300'
                            : 'bg-amber-300';
                    return (
                      <button
                        key={sig.moveId}
                        type="button"
                        onClick={(e) => handleChoice(sig.baseAction, e, sig.moveId)}
                        className={`pixel-btn pixel-btn-prismatic signature-aura-btn relative overflow-visible text-left p-2.5 space-y-1 border-2 ${rarMeta.borderClass}`}
                      >
                        {!reducedMotion && (
                          <>
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute -top-1 left-2 w-1.5 h-1.5 ${sparkTone} signature-ember-badge`}
                            />
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute -bottom-1 right-3 w-1.5 h-1.5 bg-white signature-ember-badge`}
                              style={{ animationDelay: '0.45s' }}
                            />
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute top-1.5 right-1.5 w-1 h-1 ${sparkTone} signature-ember-badge`}
                              style={{ animationDelay: '0.25s' }}
                            />
                          </>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-950 min-w-0">
                            <PixelIcon id={catMeta.icon} size={16} className="shrink-0" />
                            <span className="bg-slate-950 text-amber-300 px-1.5 py-0.5 font-pixel text-[9px] shrink-0">
                              {tr(language, I18N.signatureMoveBadge.en, I18N.signatureMoveBadge.th)}
                            </span>
                            <span className="truncate">{tr(language, sig.nameEn, sig.nameTh)}</span>
                          </span>
                          <span className="signature-ember-badge inline-flex items-center gap-1 text-[10px] font-bold bg-slate-950/95 border border-amber-400/70 text-cyan-200 px-2 py-0.5 shrink-0 tabular-nums">
                            <PixelIcon id={catMeta.icon} size={11} />
                            <span>
                              {tr(
                                language,
                                `Stamina -${sig.staminaCost}`,
                                enforceThaiBilateralSpacing(`พลังกาย -${sig.staminaCost}`),
                              )}
                            </span>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-900 font-semibold leading-snug line-clamp-2">
                          {tr(language, sig.descriptionEn, sig.descriptionTh)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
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
              const hasTacticalEdge = Boolean(
                session.activeHighlight?.tacticalCue?.bonusActions.includes(opt.action),
              );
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
                  className={`pixel-btn animate-stagger-in text-left p-2 space-y-1 transition-colors min-w-0 ${
                    isHovered
                      ? 'pixel-btn-gold text-slate-950'
                      : hasTacticalEdge
                        ? 'pixel-btn-slate border-emerald-400/75'
                        : 'pixel-btn-slate border-sky-400/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0 space-y-0.5">
                      <span
                        className={`text-[11px] sm:text-xs font-bold leading-snug line-clamp-2 block ${
                          isHovered ? 'text-slate-950' : 'text-amber-200'
                        }`}
                      >
                        {tr(language, opt.labelEn, opt.labelTh)}
                      </span>
                      {hasTacticalEdge && (
                        <span className="inline-block text-[9px] font-bold bg-emerald-700 text-emerald-100 px-1 py-0.5">
                          {tr(language, I18N.tacticalEdgeBadge.en, I18N.tacticalEdgeBadge.th)}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] sm:text-xs font-pixel px-1.5 py-0.5 shrink-0 ${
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

                  <PixelStatBar value={opt.successOdds} color={barColor} heightClass="h-1.5" />

                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] sm:text-[11px] leading-snug line-clamp-2 ${
                        isHovered ? 'text-slate-900' : 'text-slate-300'
                      }`}
                    >
                      {tr(language, opt.descEn, opt.descTh)}
                    </span>
                    <span
                      className={`text-[10px] font-bold shrink-0 hidden sm:inline ${
                        isHovered ? 'text-slate-950' : 'text-sky-300'
                      }`}
                    >
                      {riskText}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
            </section>
          </div>,
          document.body,
        )}

      {/* Heroic Player-Only 16-Bit Pixel Cut-In Illustration Overlay */}
      {activeCutIn && (
        <HeroicCutInOverlay
          event={activeCutIn}
          player={player}
          club={userClub}
          language={language}
          onComplete={handleCutInComplete}
        />
      )}

      {/* Post-Match Breakdown & Manager Evaluation Modal */}
      {session.phase === 'fulltime' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[62] bg-slate-950/85 flex items-center justify-center p-3 overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
          <div className="pixel-panel animate-modal-in w-full max-w-xl max-h-[92vh] overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-sky-500/40 pb-3">
              <div className="flex items-center gap-2">
                <PixelIcon id="whistle" size={20} />
                <h2 className="text-base sm:text-xl font-bold text-amber-300">
                  {tr(language, 'Full-Time Analytics', 'สรุปผลการแข่งขัน')}
                </h2>
              </div>
              <span className="pixel-panel-gold px-3 py-1 font-pixel text-sm text-amber-200 flex items-center gap-2">
                <PixelClubCrest club={session.homeClub} size={18} />
                <span>
                  {session.homeClub.shortCode} <AnimatedNumber value={session.homeGoals} /> -{' '}
                  <AnimatedNumber value={session.awayGoals} /> {session.awayClub.shortCode}
                </span>
                <PixelClubCrest club={session.awayClub} size={18} />
              </span>
            </div>

            {session.isManagerMatch ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Mgr Rating', 'คะแนนกุนซือ')}</p>
                  <p className="font-pixel text-sm text-amber-300 mt-1">
                    <AnimatedNumber
                      value={session.playerRating}
                      decimals={1}
                      formatter={(n) => n.toFixed(1)}
                    />
                  </p>
                </div>
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Formation', 'ระบบแผน')}</p>
                  <p className="font-bold text-emerald-300 mt-1">{session.managerFormation ?? '4-3-3'}</p>
                </div>
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Possession', 'ครองบอล')}</p>
                  <p className="font-bold text-sky-300 tabular-nums mt-1">
                    {session.isHomeUser ? session.possessionHome : 100 - session.possessionHome}%
                  </p>
                </div>
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Subs Used', 'เปลี่ยนตัว')}</p>
                  <p className="font-bold text-amber-300 tabular-nums mt-1">
                    {session.managerSubsUsed ?? 0}/{session.managerMaxSubs ?? 5}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Rating', 'เรตติ้ง')}</p>
                  <p className="font-pixel text-sm text-amber-300 mt-1">
                    <AnimatedNumber
                      value={session.playerRating}
                      decimals={1}
                      formatter={(n) => n.toFixed(1)}
                    />
                  </p>
                </div>
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Goals / Ast', 'ยิง / จ่าย')}</p>
                  <p className="font-bold text-emerald-300 mt-1">
                    <AnimatedNumber value={session.playerGoals} /> /{' '}
                    <AnimatedNumber value={session.playerAssists} />
                  </p>
                </div>
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Key Passes', 'จ่ายสำคัญ')}</p>
                  <p className="font-bold text-sky-300 mt-1">
                    <AnimatedNumber value={session.playerKeyPasses} />
                  </p>
                </div>
                <div className="pixel-well p-2.5">
                  <p className="text-[11px] text-slate-300">{tr(language, 'Tackles / Saves', 'สกัด / เซฟ')}</p>
                  <p className="font-bold text-emerald-300 mt-1">
                    <AnimatedNumber value={session.playerTacklesWon} /> /{' '}
                    <AnimatedNumber value={session.playerSaves} />
                  </p>
                </div>
              </div>
            )}

            <div className="pixel-panel-dark p-3.5 space-y-1.5 text-xs sm:text-sm">
              <p className="text-amber-300 font-bold">
                {tr(language, 'Man of the Match', 'นักเตะยอดเยี่ยมประจำนัด')}: {session.motmName}
              </p>
              {!session.isManagerMatch && (
                <p className="text-slate-200 tabular-nums">
                  {tr(language, 'Distance Covered', 'ระยะทางวิ่งรวม')}:{' '}
                  {(Number.isFinite(session.distanceKm) ? session.distanceKm : 0).toFixed(2)}{' '}
                  {tr(language, 'km', 'กม.')}
                </p>
              )}
              <p className="text-emerald-300 pt-1">
                {session.isManagerMatch
                  ? tr(language, 'Touchline Verdict', 'สรุปผลงานข้างสนาม')
                  : tr(language, 'Manager Feedback', 'ความเห็นผู้จัดการทีม')}
                :{' '}
                {tr(language, session.managerFeedbackEn, session.managerFeedbackTh)}
              </p>
            </div>

            {!session.isManagerMatch && world && onUpdateCareerState && (() => {
              const latestMsg =
                player.lockerRoom?.messages[player.lockerRoom.messages.length - 1];
              const unread = player.lockerRoom?.unreadCount ?? 0;
              return (
                <div className="pixel-panel-dark border-sky-500/50 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
                      <PixelIcon id="chat" size={15} />
                      <span>
                        {tr(language, 'Post-Match Locker Room Group Chat', 'แชทกลุ่มห้องแต่งตัวหลังจบเกม')}
                      </span>
                      {unread > 0 && (
                        <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 text-[9px] font-pixel tabular-nums">
                          {unread}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        setShowLockerChat(true);
                      }}
                      className="pixel-btn pixel-btn-sapphire px-3 py-1 text-xs font-bold"
                    >
                      {tr(language, 'Open Chat & Reply', 'เปิดแชทและตอบเพื่อนร่วมทีม')}
                    </button>
                  </div>
                  {latestMsg && (
                    <p className="text-[11px] text-slate-200 line-clamp-2 leading-snug">
                      <span className="font-bold text-amber-300">{latestMsg.speakerName}: </span>
                      {tr(language, latestMsg.textEn, latestMsg.textTh)}
                    </p>
                  )}
                </div>
              );
            })()}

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
        </div>,
        document.body,
      )}

      {world && onUpdateCareerState && (
        <LockerRoomChatModal
          open={showLockerChat}
          language={language}
          player={player}
          world={world}
          matchSession={session}
          onClose={() => setShowLockerChat(false)}
          onUpdateState={onUpdateCareerState}
        />
      )}
    </div>
  );
}
