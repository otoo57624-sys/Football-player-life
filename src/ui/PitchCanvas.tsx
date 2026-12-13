import { useEffect, useRef } from 'react';
import { HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type {
  BallEventKind,
  HighlightActionType,
  Language,
  MatchSession,
  PitchPlayerActionState,
  PlayerState,
  SignatureMoveCutInEffect,
} from '../engine/types';
import { usePixelFx } from './PixelFx';

type PitchCanvasProps = {
  session: MatchSession;
  player: PlayerState;
  language: Language;
  paused?: boolean;
  hoveredAction?: HighlightActionType | null;
  cameraMode?: 'broadcast' | 'full';
  playOutActive?: boolean;
  playOutElapsedMs?: number;
};

type LerpedPos = {
  x: number;
  y: number;
  vx: number;
  vy: number;
};

type TurfParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
};

type ShockwaveRing = {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  color: string;
};

type AfterimageGhost = {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
};

type PhysBallRuntime = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  seq: number;
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  activeKind: BallEventKind;
  elementalFx?: SignatureMoveCutInEffect;
  hasBounced: boolean;
  rollAngle: number;
  netFlexLeft: number;
  netFlexRight: number;
  kickFlash: number;
  kickX: number;
  kickY: number;
  shakePower: number;
  trail: { x: number; y: number; z: number }[];
};

type CameraRuntime = {
  cx: number;
  cy: number;
  zoom: number;
};

const GRAVITY = 56;

export function PitchCanvas({
  session,
  player,
  language,
  paused = false,
  hoveredAction = null,
  cameraMode = 'broadcast',
  playOutActive = false,
  playOutElapsedMs = 0,
}: PitchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = usePixelFx();

  const latestRef = useRef({
    session,
    player,
    language,
    reducedMotion,
    paused,
    hoveredAction,
    cameraMode,
    playOutActive,
    playOutElapsedMs,
  });
  latestRef.current = {
    session,
    player,
    language,
    reducedMotion,
    paused,
    hoveredAction,
    cameraMode,
    playOutActive,
    playOutElapsedMs,
  };

  const lastMsRef = useRef<number>(0);
  const posMapRef = useRef<Map<string, LerpedPos>>(new Map());
  const refPosRef = useRef<{ x: number; y: number }>({ x: 50, y: 40 });
  const particlesRef = useRef<TurfParticle[]>([]);
  const shockwavesRef = useRef<ShockwaveRing[]>([]);
  const afterimagesRef = useRef<AfterimageGhost[]>([]);
  const hitStopTimerRef = useRef<number>(0);
  const confettiSeqRef = useRef<number>(-1);
  const camRef = useRef<CameraRuntime>({ cx: 320, cy: 192, zoom: 1.55 });
  const physBallRef = useRef<PhysBallRuntime>({
    x: session.ballPhysics?.x ?? session.ballX,
    y: session.ballPhysics?.y ?? session.ballY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    seq: session.ballPhysics?.seq ?? 0,
    fromX: session.ballPhysics?.fromX ?? session.ballX,
    fromY: session.ballPhysics?.fromY ?? session.ballY,
    targetX: session.ballTargetX,
    targetY: session.ballTargetY,
    activeKind: session.ballPhysics?.kind ?? 'kickoff',
    elementalFx: session.ballPhysics?.elementalFx,
    hasBounced: false,
    rollAngle: 0,
    netFlexLeft: 0,
    netFlexRight: 0,
    kickFlash: 0,
    kickX: 50,
    kickY: 50,
    shakePower: 0,
    trail: [],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 640;
    const H = 384;
    const px = 32;
    const py = 36;
    const pw = W - 64;
    const ph = H - 72;

    let rafId = 0;

    const spawnParticles = (
      pitchX: number,
      pitchY: number,
      count: number,
      palette: string[],
      spread = 28,
    ) => {
      const list = particlesRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.6;
        const spd = 8 + Math.random() * spread;
        list.push({
          x: pitchX,
          y: pitchY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color: palette[i % palette.length]!,
          size: i % 3 === 0 ? 3 : 2,
        });
      }
      if (list.length > 96) {
        list.splice(0, list.length - 96);
      }
    };

    const renderFrame = (nowMs: number) => {
      const {
        session: sess,
        player: pl,
        language: lang,
        reducedMotion: rm,
        paused: isPaused,
        hoveredAction: hovAction,
        cameraMode: camMode,
        playOutActive: isPlayOut,
        playOutElapsedMs: playOutMs,
      } = latestRef.current;
      ctx.imageSmoothingEnabled = false;

      const rawDt = isPaused
        ? 0
        : lastMsRef.current > 0
          ? Math.min(0.05, Math.max(0.001, (nowMs - lastMsRef.current) / 1000))
          : 1 / 60;
      lastMsRef.current = nowMs;

      const spawnShockwave = (pitchX: number, pitchY: number, color: string, maxRadius = 26, maxLife = 0.36) => {
        if (rm) return;
        shockwavesRef.current.push({
          x: pitchX,
          y: pitchY,
          life: maxLife,
          maxLife,
          maxRadius,
          color,
        });
        if (shockwavesRef.current.length > 10) {
          shockwavesRef.current.shift();
        }
      };

      // Hit-Stop (60ms-90ms dramatic freeze frame on thunderous impacts)
      const isHitStopFrozen = !rm && !isPaused && hitStopTimerRef.current > 0;
      if (isHitStopFrozen) {
        hitStopTimerRef.current = Math.max(0, hitStopTimerRef.current - rawDt);
      }

      // Tactical Slow-Motion anticipation during live highlight decision
      const timeScale = rm || isHitStopFrozen || isPaused ? (isPaused || isHitStopFrozen ? 0 : 1) : sess.phase === 'highlight' ? 0.08 : 1;
      const dt = rawDt * timeScale;
      const t = rm ? 0 : nowMs * 0.001;
      const tier = sess.homeClub.tier;
      const isPlayOutGoalCelebrate =
        isPlayOut && sess.lastAnimation?.type === 'goal' && playOutMs >= 680;
      const isGoalCelebration =
        sess.lastAnimation?.type === 'goal' && (!isPlayOut || isPlayOutGoalCelebrate);

      // 0. Real-Time Continuous 3D Ball Physics Integration (Zero Teleportation)
      const pb = physBallRef.current;
      const netPhys = sess.ballPhysics;
      const activeAnimForFx = isPlayOut ? sess.lastAnimation : null;

      if (netPhys && netPhys.seq !== pb.seq) {
        const safeFromX = Number.isFinite(netPhys.fromX) ? netPhys.fromX : pb.x;
        const safeFromY = Number.isFinite(netPhys.fromY) ? netPhys.fromY : pb.y;
        const safeTargetX = Number.isFinite(netPhys.targetX) ? netPhys.targetX : 50;
        const safeTargetY = Number.isFinite(netPhys.targetY) ? netPhys.targetY : 50;
        const safeVz = Number.isFinite(netPhys.vz) ? netPhys.vz : 0;
        const safeSpin = Number.isFinite(netPhys.spin) ? netPhys.spin : 0;
        const rawNetDur = Number.isFinite(netPhys.durationSec) ? netPhys.durationSec : 0.35;

        pb.seq = netPhys.seq;
        pb.activeKind = netPhys.kind;
        pb.elementalFx = netPhys.elementalFx ?? activeAnimForFx?.elementalFx;
        pb.fromX = safeFromX;
        pb.fromY = safeFromY;
        pb.targetX = safeTargetX;
        pb.targetY = safeTargetY;
        pb.hasBounced = false;

        if (rm) {
          pb.x = safeTargetX;
          pb.y = safeTargetY;
          pb.z = 0;
          pb.vx = 0;
          pb.vy = 0;
          pb.vz = 0;
          pb.spin = 0;
          pb.trail = [];
        } else if (netPhys.kind === 'kickoff') {
          pb.x = safeFromX;
          pb.y = safeFromY;
          pb.z = 0;
          const dur = Math.max(0.2, rawNetDur);
          pb.vx = (safeTargetX - safeFromX) / dur;
          pb.vy = (safeTargetY - safeFromY) / dur;
          pb.vz = 0;
          pb.spin = 0;
          pb.trail = [];
        } else {
          const dur = Math.max(0.18, rawNetDur);
          const isSetPiece =
            netPhys.kind === 'throw_in' ||
            netPhys.kind === 'corner' ||
            netPhys.kind === 'goal_kick' ||
            netPhys.kind === 'free_kick';
          if (isSetPiece && Math.hypot(pb.x - safeFromX, pb.y - safeFromY) < 16) {
            pb.x = safeFromX;
            pb.y = safeFromY;
          }
          pb.vx = (safeTargetX - pb.x) / dur;
          pb.vy = (safeTargetY - pb.y) / dur;
          pb.vz = safeVz;
          pb.spin = safeSpin;

          if (netPhys.kind !== 'dribble') {
            pb.kickFlash = 0.28;
            pb.kickX = pb.x;
            pb.kickY = pb.y;
            spawnParticles(pb.x, pb.y, 6, ['#4ade80', '#16a34a', '#e2e8f0'], 16);
          }

          if (pb.elementalFx) {
            // Trigger 75ms Hit-Stop freeze frame + elemental shockwave ring + shake on Signature Move launch
            hitStopTimerRef.current = 0.075;
            const ringColor =
              pb.elementalFx === 'LIGHTNING_DASH'
                ? '#22d3ee'
                : pb.elementalFx === 'GOLDEN_THREAD'
                  ? '#facc15'
                  : pb.elementalFx === 'IRON_WALL'
                    ? '#34d399'
                    : pb.elementalFx === 'METEOR_SAVE'
                      ? '#c4b5fd'
                      : '#fb7185';
            spawnShockwave(pb.x, pb.y, ringColor, 34, 0.42);
            pb.shakePower = pb.elementalFx === 'FLAME_VOLLEY' || pb.elementalFx === 'IRON_WALL' ? 5.6 : 4.2;
          } else if (netPhys.kind === 'post_rebound') {
            pb.shakePower = 4.6;
          } else if (netPhys.kind === 'goal_net') {
            hitStopTimerRef.current = 0.07;
            pb.shakePower = 5.4;
            spawnShockwave(safeTargetX, safeTargetY, '#fde047', 30, 0.38);
          } else if (netPhys.kind === 'shot_power') {
            hitStopTimerRef.current = 0.065;
            pb.shakePower = 3.8;
            spawnShockwave(pb.x, pb.y, '#fb923c', 24, 0.32);
          } else if (netPhys.kind === 'interception') {
            hitStopTimerRef.current = 0.065;
            pb.shakePower = 3.2;
            spawnShockwave(safeTargetX, safeTargetY, '#34d399', 24, 0.32);
            spawnParticles(safeTargetX, safeTargetY, 10, ['#4ade80', '#86efac', '#e2e8f0'], 24);
          }
        }
      } else if (!netPhys) {
        const safeBallX = Number.isFinite(sess.ballX) ? sess.ballX : 50;
        const safeBallY = Number.isFinite(sess.ballY) ? sess.ballY : 50;
        pb.targetX = safeBallX;
        pb.targetY = safeBallY;
        if (rm) {
          pb.x = safeBallX;
          pb.y = safeBallY;
          pb.vx = 0;
          pb.vy = 0;
        } else {
          pb.vx = (safeBallX - pb.x) * 4.2;
          pb.vy = (safeBallY - pb.y) * 4.2;
        }
      }

      const isGoalOutcome =
        sess.lastAnimation?.type === 'goal' ||
        (pb.activeKind === 'goal_net' && (!sess.lastAnimation || sess.lastAnimation.timer <= 0));

      if (!rm && !isPaused && !isHitStopFrozen) {
        if (Math.abs(pb.spin) > 0.02) {
          const ax = -pb.vy * pb.spin * 0.55;
          const ay = pb.vx * pb.spin * 0.55;
          pb.vx += ax * dt;
          pb.vy += ay * dt;
          pb.spin *= Math.pow(0.32, dt);
        }

        pb.x += pb.vx * dt;
        pb.y += pb.vy * dt;

        pb.vz -= GRAVITY * dt;
        pb.z += pb.vz * dt;
        if (pb.z <= 0) {
          pb.z = 0;
          if (Math.abs(pb.vz) > 4.2) {
            pb.vz = -pb.vz * 0.44;
            spawnParticles(pb.x, pb.y, 3, ['#86efac', '#e2e8f0'], 10);
          } else {
            pb.vz = 0;
          }
        }

        const distToTarget = Math.hypot(pb.targetX - pb.x, pb.targetY - pb.y);

        // Two-stage real physical deflections for goalpost ricochets & goalkeeper saves
        if (
          pb.activeKind === 'post_rebound' &&
          !pb.hasBounced &&
          (distToTarget <= 2.4 || pb.x >= 92.9 || pb.x <= 7.1)
        ) {
          pb.hasBounced = true;
          const impactX = pb.targetX > 50 ? 93.3 : 6.7;
          const impactY = pb.targetY < 50 ? 39.3 : 60.7;
          pb.x = impactX;
          pb.y = impactY;
          pb.vx = impactX > 50 ? -24 : 24;
          pb.vy = impactY < 50 ? -16 : 16;
          pb.vz = 7.5;
          pb.spin = 0;
          hitStopTimerRef.current = 0.075;
          pb.shakePower = 5.2;
          pb.targetX = impactX > 50 ? 83 : 17;
          pb.targetY = impactY < 50 ? 32 : 68;
          spawnShockwave(impactX, impactY, '#fde047', 28, 0.35);
          spawnParticles(impactX, impactY, 16, ['#fde047', '#ffffff', '#fb923c', '#f97316'], 36);
        } else if (
          pb.activeKind === 'save_deflect' &&
          !pb.hasBounced &&
          (distToTarget <= 2.6 || pb.x >= 89.8 || pb.x <= 10.2)
        ) {
          pb.hasBounced = true;
          const deflectRight = pb.targetX < 50;
          pb.x = Math.min(90.5, Math.max(9.5, pb.x));
          pb.vx = deflectRight ? 25 : -25;
          pb.vy = pb.targetY < 50 ? -22 : 22;
          pb.vz = 6.2;
          pb.spin = 0;
          hitStopTimerRef.current = 0.08;
          pb.shakePower = 4.0;
          pb.targetX = deflectRight ? 22 : 78;
          pb.targetY = pb.targetY < 50 ? 27 : 73;
          spawnShockwave(pb.x, pb.y, pb.elementalFx === 'METEOR_SAVE' ? '#c4b5fd' : '#38bdf8', 30, 0.38);
          spawnParticles(pb.x, pb.y, 14, ['#38bdf8', '#c4b5fd', '#ffffff', '#fde047'], 30);
        } else if (!isGoalOutcome && distToTarget < 1.8) {
          pb.vx *= Math.pow(0.05, dt);
          pb.vy *= Math.pow(0.05, dt);
        } else if (pb.z <= 0.05) {
          pb.vx *= Math.pow(0.38, dt);
          pb.vy *= Math.pow(0.38, dt);
        }

        // Strict goal-line physics: ONLY real goal outcomes may cross goal line or flex the net
        if (isGoalOutcome && pb.x >= 93.8 && pb.y >= 39.5 && pb.y <= 60.5) {
          pb.netFlexRight = Math.max(pb.netFlexRight, Math.min(8, Math.hypot(pb.vx, pb.vy) * 0.11 + 3));
          pb.vx *= Math.pow(0.02, dt);
          pb.vy *= Math.pow(0.02, dt);
          pb.x = Math.min(97.2, pb.x);
          if (confettiSeqRef.current !== pb.seq) {
            confettiSeqRef.current = pb.seq;
            const scorerPalette = [
              sess.homeClub.primaryColor,
              sess.homeClub.accentColor,
              sess.awayClub.accentColor,
              '#fde047',
              '#ffffff',
            ];
            spawnParticles(pb.x, pb.y, 28, scorerPalette, 52);
            if (pb.elementalFx === 'FLAME_VOLLEY') {
              spawnParticles(pb.x, pb.y, 16, ['#f97316', '#dc2626', '#fde047', '#64748b'], 44);
            }
          }
        } else if (isGoalOutcome && pb.x <= 6.2 && pb.y >= 39.5 && pb.y <= 60.5) {
          pb.netFlexLeft = Math.max(pb.netFlexLeft, Math.min(8, Math.hypot(pb.vx, pb.vy) * 0.11 + 3));
          pb.vx *= Math.pow(0.02, dt);
          pb.vy *= Math.pow(0.02, dt);
          pb.x = Math.max(2.8, pb.x);
          if (confettiSeqRef.current !== pb.seq) {
            confettiSeqRef.current = pb.seq;
            const scorerPalette = [
              sess.awayClub.primaryColor,
              sess.awayClub.accentColor,
              sess.homeClub.accentColor,
              '#fde047',
              '#ffffff',
            ];
            spawnParticles(pb.x, pb.y, 28, scorerPalette, 52);
            if (pb.elementalFx === 'FLAME_VOLLEY') {
              spawnParticles(pb.x, pb.y, 16, ['#f97316', '#dc2626', '#fde047', '#64748b'], 44);
            }
          }
        } else if (!isGoalOutcome && (pb.x >= 93.2 || pb.x <= 6.8) && pb.y >= 38.8 && pb.y <= 61.2) {
          // Hard outside-goal boundary guard for missed/parried shots: steer wide, never ripple net
          pb.y = pb.y < 50 ? 34.5 : 65.5;
          pb.vx *= 0.45;
        } else if (
          (pb.x > 93 || pb.x < 7) &&
          (Math.abs(pb.y - 39.5) < 1.8 || Math.abs(pb.y - 60.5) < 1.8)
        ) {
          pb.vx = -pb.vx * 0.65;
          pb.vy += pb.y < 50 ? -12 : 12;
        } else {
          pb.x = Math.min(98, Math.max(2, pb.x));
          pb.y = Math.min(96, Math.max(4, pb.y));
        }

        pb.netFlexLeft *= Math.pow(0.08, dt);
        pb.netFlexRight *= Math.pow(0.08, dt);
        pb.kickFlash = Math.max(0, pb.kickFlash - rawDt);
        pb.shakePower = Math.max(0, pb.shakePower - rawDt * 11);

        const speed2d = Math.hypot(pb.vx, pb.vy);
        pb.rollAngle += speed2d * dt * 0.72;
        if (speed2d > 18 || pb.z > 2 || (isPlayOut && pb.elementalFx)) {
          pb.trail.push({ x: pb.x, y: pb.y, z: pb.z });
          if (pb.trail.length > (pb.elementalFx ? 13 : 9)) pb.trail.shift();
          if (pb.elementalFx === 'FLAME_VOLLEY' && Math.random() < 0.55) {
            spawnParticles(pb.x, pb.y, 2, ['#f97316', '#dc2626', '#fde047', '#475569'], 12);
          } else if (pb.elementalFx === 'GOLDEN_THREAD' && Math.random() < 0.45) {
            spawnParticles(pb.x, pb.y, 2, ['#fde047', '#ffffff', '#f59e0b'], 10);
          }
        } else if (pb.trail.length > 0) {
          pb.trail.shift();
        }
      }

      // Smooth frame-rate-independent interpolation for all 22 entities + coherent staged play-outs
      const pMap = posMapRef.current;
      const entityAlpha = rm
        ? 1
        : isPaused
          ? 0
          : 1 - Math.exp(-8.5 * rawDt * (sess.phase === 'highlight' ? 0.18 : 1));
      const userEnt = sess.isManagerMatch ? undefined : sess.entities.find((e) => e.isUser);
      const userCur = userEnt ? pMap.get(userEnt.id) : null;
      const activeAnim = isPlayOut ? sess.lastAnimation : null;

      for (const ent of sess.entities) {
        let destX = ent.x;
        let destY = ent.y;

        if (activeAnim && !rm) {
          if (activeAnim.type === 'tackle_won' && ent.isUser) {
            if (playOutMs < 360) {
              destX = activeAnim.startX;
              destY = activeAnim.startY;
            } else {
              destX = Math.min(94, Math.max(6, (activeAnim.startX + activeAnim.endX) * 0.5));
              destY = Math.min(90, Math.max(10, (activeAnim.startY + activeAnim.endY) * 0.5));
            }
          } else if (
            activeAnim.type === 'pass_success' &&
            userEnt &&
            ent.team === userEnt.team &&
            !ent.isUser &&
            ent.role !== 'GK' &&
            Math.hypot(ent.x - activeAnim.endX, ent.y - activeAnim.endY) < 18
          ) {
            destX = activeAnim.endX;
            destY = activeAnim.endY;
          } else if (isPlayOutGoalCelebrate && userEnt && userCur && ent.team === userEnt.team && ent.role !== 'GK' && !ent.isUser) {
            const distToHero = Math.hypot(ent.x - userCur.x, ent.y - userCur.y);
            if (distToHero < 28) {
              destX = userCur.x + (ent.shirtNumber % 2 === 0 ? -4 : 4);
              destY = userCur.y + ((ent.shirtNumber % 3) - 1) * 4;
            }
          }
        }

        const cur = pMap.get(ent.id);
        if (!cur) {
          pMap.set(ent.id, { x: destX, y: destY, vx: 0, vy: 0 });
        } else if (entityAlpha > 0) {
          const nx = cur.x + (destX - cur.x) * entityAlpha;
          const ny = cur.y + (destY - cur.y) * entityAlpha;
          cur.vx = (nx - cur.x) / Math.max(0.004, rawDt);
          cur.vy = (ny - cur.y) / Math.max(0.004, rawDt);
          cur.x = nx;
          cur.y = ny;
        }
      }

      // Emit subtle turf dust particles beneath fast-sprinting / sliding players + Lightning Dash afterimages
      if (!rm && !isPaused && !isHitStopFrozen) {
        if (sess.phase === 'playing') {
          for (const ent of sess.entities) {
            const cur = pMap.get(ent.id);
            if (!cur) continue;
            const spd = Math.hypot(cur.vx, cur.vy);
            if ((ent.actionState === 'slide' || spd > 18) && Math.random() < 0.05) {
              spawnParticles(cur.x, cur.y, 2, ['#4ade80', '#bbf7d0', '#854d0e'], 7);
            }
          }
        }
        if (isPlayOut && userEnt && userCur && pb.elementalFx === 'LIGHTNING_DASH') {
          const ghosts = afterimagesRef.current;
          if (ghosts.length < 3 && (ghosts.length === 0 || Math.hypot(ghosts[ghosts.length - 1]!.x - userCur.x, ghosts[ghosts.length - 1]!.y - userCur.y) > 2)) {
            ghosts.push({
              x: userCur.x,
              y: userCur.y,
              life: 0.42,
              maxLife: 0.42,
              color: ghosts.length % 2 === 0 ? '#22d3ee' : '#fde047',
            });
          }
        }
      }

      // Tether ball gently ahead of carrier's footsteps during active dribbling
      if (!rm && !isPaused && !isHitStopFrozen && pb.activeKind === 'dribble' && sess.phase === 'playing' && !isPlayOut) {
        const carrier = sess.entities.find((e) => e.id === sess.carrierId);
        const cp = carrier ? pMap.get(carrier.id) : null;
        if (carrier && cp && Math.hypot(pb.x - cp.x, pb.y - cp.y) < 10) {
          const hx = carrier.headingX ?? carrier.facing ?? 1;
          const hy = carrier.headingY ?? 0;
          const tap = Math.max(0, Math.sin(t * 14)) * 0.8;
          const desiredX = cp.x + hx * (1.8 + tap);
          const desiredY = cp.y + hy * (1.8 + tap);
          pb.x += (desiredX - pb.x) * Math.min(1, rawDt * 12);
          pb.y += (desiredY - pb.y) * Math.min(1, rawDt * 12);
        }
      }

      // Update turf/spark particles, shockwaves, and lightning afterimage ghosts
      if (!rm && !isPaused) {
        const plist = particlesRef.current;
        for (let i = plist.length - 1; i >= 0; i--) {
          const p = plist[i]!;
          p.x += p.vx * dt * 0.45;
          p.y += p.vy * dt * 0.45;
          p.vx *= Math.pow(0.15, dt);
          p.vy *= Math.pow(0.15, dt);
          p.life -= rawDt;
          if (p.life <= 0) plist.splice(i, 1);
        }
        const swList = shockwavesRef.current;
        for (let i = swList.length - 1; i >= 0; i--) {
          swList[i]!.life -= rawDt;
          if (swList[i]!.life <= 0) swList.splice(i, 1);
        }
        const ghList = afterimagesRef.current;
        for (let i = ghList.length - 1; i >= 0; i--) {
          ghList[i]!.life -= rawDt;
          if (ghList[i]!.life <= 0) ghList.splice(i, 1);
        }
      }

      // Referee mirrors play from an unobstructed midfield/trailing offset
      const rp = refPosRef.current;
      const targetRefX = Math.min(82, Math.max(18, pb.x - 10));
      const targetRefY = Math.min(82, Math.max(18, pb.y + (pb.y > 50 ? -15 : 15)));
      const refAlpha = rm ? 1 : isPaused ? 0 : 1 - Math.exp(-4.5 * rawDt);
      rp.x += (targetRefX - rp.x) * refAlpha;
      rp.y += (targetRefY - rp.y) * refAlpha;

      // Dynamic Broadcast Camera Tracking & Tactical Final-Third Zoom (with 1.0x -> 1.08x Penalty/1v1 pulse)
      const cam = camRef.current;
      let targetZoom = 1;
      let targetCx = W / 2;
      let targetCy = H / 2;

      if (camMode === 'broadcast') {
        let focusPitchX = pb.x;
        let focusPitchY = pb.y;
        const sc = sess.activeHighlight?.scenario;
        const isClutchZoomScenario =
          sc === 'penalty_kick' ||
          sc === 'gk_penalty_faceoff' ||
          sc === 'one_on_one' ||
          sc === 'gk_one_on_one';
        if (sess.phase === 'highlight' && userEnt) {
          const up = pMap.get(userEnt.id) ?? { x: userEnt.x, y: userEnt.y, vx: 0, vy: 0 };
          const goalLookX = sess.isHomeUser ? 92 : 8;
          focusPitchX = up.x * 0.65 + goalLookX * 0.35;
          focusPitchY = up.y * 0.72 + 50 * 0.28;
          const zoomPulse = isClutchZoomScenario && !rm ? 1.04 + Math.sin(t * 4.5) * 0.04 : 1.0;
          targetZoom = 1.92 * zoomPulse;
        } else if (isPlayOutGoalCelebrate && userEnt) {
          const up = pMap.get(userEnt.id) ?? { x: userEnt.x, y: userEnt.y, vx: 0, vy: 0 };
          focusPitchX = up.x * 0.65 + pb.x * 0.35;
          focusPitchY = up.y * 0.65 + pb.y * 0.35;
          targetZoom = 2.02;
        } else if (isPlayOut) {
          focusPitchX = pb.x;
          focusPitchY = pb.y;
          targetZoom = 1.94;
        } else {
          const inBoxZone = pb.x > 74 || pb.x < 26;
          const inFinalThird = pb.x > 63 || pb.x < 37;
          targetZoom = inBoxZone ? 1.86 : inFinalThird ? 1.72 : 1.56;
          if (userEnt && sess.phase === 'playing') {
            const up = pMap.get(userEnt.id);
            if (up) {
              focusPitchX = pb.x * 0.78 + up.x * 0.22;
              focusPitchY = pb.y * 0.78 + up.y * 0.22;
            }
          }
        }

        const rawCamX = px + (focusPitchX / 100) * pw;
        const rawCamY = py + (focusPitchY / 100) * ph;
        const halfViewW = W / (2 * targetZoom);
        const halfViewH = H / (2 * targetZoom);
        targetCx = Math.max(halfViewW, Math.min(W - halfViewW, rawCamX));
        targetCy = Math.max(halfViewH, Math.min(H - halfViewH, rawCamY));
      }

      const camAlpha = rm ? 1 : isPaused ? 0 : 1 - Math.exp(-5.2 * rawDt);
      cam.zoom += (targetZoom - cam.zoom) * (camAlpha || 1);
      cam.cx += (targetCx - cam.cx) * (camAlpha || 1);
      cam.cy += (targetCy - cam.cy) * (camAlpha || 1);

      // Apply camera transform + subtle impact shake
      ctx.save();
      const stadiumBg =
        tier === 0 ? '#241b12' : sess.weather === 'sunset' ? '#1f1632' : '#0b1834';
      ctx.fillStyle = stadiumBg;
      ctx.fillRect(0, 0, W, H);

      const shakeX =
        !rm && pb.shakePower > 0.1 && !isPaused
          ? Math.round((Math.random() - 0.5) * pb.shakePower * 2)
          : 0;
      const shakeY =
        !rm && pb.shakePower > 0.1 && !isPaused
          ? Math.round((Math.random() - 0.5) * pb.shakePower * 2)
          : 0;

      ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.cx, -cam.cy);

      // 1. Vibrant Stadium Stands, Floodlight Pylons & Animated Cheering Crowds
      ctx.fillStyle = stadiumBg;
      ctx.fillRect(0, 0, W, H);

      if (tier === 0) {
        // Street/Dirt Pitch Timber Perimeter, Floodlight Poles & Local Crowd
        ctx.fillStyle = '#332417';
        ctx.fillRect(0, 0, W, 28);
        ctx.fillRect(0, H - 28, W, 28);
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(18, 25, W - 36, 4);
        ctx.fillRect(18, H - 29, W - 36, 4);
        ctx.fillStyle = '#8c6642';
        ctx.fillRect(18, 25, W - 36, 1);
        ctx.fillRect(18, H - 29, W - 36, 1);
        for (let fx = 18; fx < W - 18; fx += 26) {
          ctx.fillStyle = '#7c5838';
          ctx.fillRect(fx, 23, 3, 8);
          ctx.fillRect(fx, H - 31, 3, 8);
          ctx.fillStyle = '#a17650';
          ctx.fillRect(fx, 23, 1, 8);
          ctx.fillRect(fx, H - 31, 1, 8);
        }
        // Corner lamp posts for street pitch
        for (const [lx, ly] of [[14, 16], [W - 22, 16], [14, H - 22], [W - 22, H - 22]]) {
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(lx, ly, 8, 5);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(lx + 1, ly + 1, 6, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(lx + 2, ly + 1, 2, 1);
        }
        for (let sx = 30; sx < W - 30; sx += 24) {
          const wave = rm
            ? 0
            : isGoalCelebration
              ? Math.round(Math.abs(Math.sin(t * 11 + sx)) * -4)
              : Math.round(Math.sin(t * 4 + sx) * 1.2);
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(sx - 1, 5 + wave, 8, 15);
          ctx.fillStyle = sx % 48 === 0 ? sess.homeClub.primaryColor : sess.homeClub.accentColor;
          ctx.fillRect(sx, 11 + wave, 6, 8);
          ctx.fillStyle = '#f9cba1';
          ctx.fillRect(sx + 1, 6 + wave, 4, 4);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(sx + 1, 5 + wave, 4, 2);
          if (!rm && (sx % 48 === 0 || isGoalCelebration)) {
            ctx.fillStyle = sess.homeClub.secondaryColor;
            ctx.fillRect(sx + 6, 7 + wave + (Math.floor(t * 6) % 2), 3, 2);
          }
        }
      } else {
        const cap = sess.homeClub.stadiumCapacity ?? (tier === 1 ? 35000 : 12000);
        const isDerby = Boolean(sess.fixture.isDerby);
        const rows = cap >= 45000 ? 4 : cap >= 18000 ? 3 : 2;
        ctx.fillStyle = cap >= 45000 ? '#13204a' : '#0f1d3b';
        ctx.fillRect(0, 0, W, 27);
        ctx.fillRect(0, H - 27, W, 27);
        // Concrete terrace riser lines + aisle stairs
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        for (let r = 0; r < rows; r++) {
          ctx.fillRect(0, 6 + r * 6, W, 1);
          ctx.fillRect(0, H - 7 - r * 6, W, 1);
        }
        ctx.fillStyle = '#1e293b';
        for (let ax = 64; ax < W - 40; ax += 120) {
          ctx.fillRect(ax, 0, 8, 27);
          ctx.fillRect(ax, H - 27, 8, 27);
        }

        for (let r = 0; r < rows; r++) {
          const rowStep = cap >= 45000 ? 7 : 8;
          for (let sx = 6; sx < W - 6; sx += rowStep) {
            if ((sx - 64) % 120 >= 0 && (sx - 64) % 120 < 8) continue;
            const cheerBoost = isGoalCelebration || isDerby ? 11 : 4;
            const bounce = rm
              ? 0
              : Math.round(Math.sin(t * cheerBoost + sx * 0.35 + r * 1.4) * (isGoalCelebration ? 2.4 : isDerby ? 1.3 : 0.9));
            const topShirt =
              sx % 16 === 0
                ? sess.homeClub.primaryColor
                : sx % 24 === 0
                  ? sess.homeClub.accentColor
                  : sess.homeClub.secondaryColor;
            const botShirt =
              sx % 16 === 0
                ? sess.awayClub.primaryColor
                : sx % 24 === 0
                  ? sess.awayClub.accentColor
                  : '#94a3b8';
            // Top stand fan (head + jersey)
            ctx.fillStyle = '#f9cba1';
            ctx.fillRect(sx + 1, 1 + r * 6 + bounce, 3, 2);
            ctx.fillStyle = topShirt;
            ctx.fillRect(sx, 3 + r * 6 + bounce, 5, 4);
            // Bottom stand fan (head + jersey)
            ctx.fillStyle = '#f9cba1';
            ctx.fillRect(sx + 1, H - 9 - r * 6 + bounce, 3, 2);
            ctx.fillStyle = botShirt;
            ctx.fillRect(sx, H - 7 - r * 6 + bounce, 5, 4);

            if (!rm && (isGoalCelebration || isDerby || sx % 48 === 0)) {
              const flagY = r * 6 + bounce - (Math.floor(t * 7 + sx) % 2);
              ctx.fillStyle = isDerby && sx % 32 === 0 ? '#fb7185' : sx % 2 === 0 ? sess.homeClub.accentColor : '#fef08a';
              ctx.fillRect(sx + 1, Math.max(0, flagY), 3, 2);
            }

            // Sparkling 16-bit camera flashes in stadium stands during big moments
            const inBoxMoment = pb.x > 74 || pb.x < 26 || sess.phase === 'highlight';
            const flashRate = isGoalCelebration ? 15 : inBoxMoment ? 10 : 5;
            const flashSeed = Math.sin(t * flashRate + sx * 1.9 + r * 3.7);
            const flashGate = isGoalCelebration ? 0.91 : inBoxMoment ? 0.955 : 0.988;
            if (!rm && flashSeed > flashGate) {
              const flashTop = sx % 2 === 0;
              const fxPos = sx + 1;
              const fyPos = flashTop ? 2 + r * 6 + bounce : H - 8 - r * 6 + bounce;
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(fxPos - 1, fyPos, 3, 1);
              ctx.fillRect(fxPos, fyPos - 1, 1, 3);
              ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
              ctx.fillRect(fxPos, fyPos, 1, 1);
            }
          }
        }

        // Corner Stadium Floodlight Banks
        for (const [fx, fy] of [[4, 4], [W - 20, 4], [4, H - 14], [W - 20, H - 14]]) {
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(fx, fy, 16, 10);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(fx + 1, fy + 1, 14, 8);
          for (let lx = 2; lx <= 12; lx += 4) {
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(fx + lx, fy + 2, 2, 2);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(fx + lx, fy + 5, 2, 2);
          }
        }

        // Animated Scrolling Pitch-Side LED Sponsor Boards with Pixel Bevel
        ctx.fillStyle = '#050a16';
        ctx.fillRect(px - 4, 27, pw + 8, 6);
        ctx.fillRect(px - 4, H - 33, pw + 8, 6);
        const ledOffset = rm ? 0 : Math.floor(t * 36) % 64;
        for (let ax = px - 4; ax < px + pw + 4; ax += 34) {
          const idx = Math.floor((ax + ledOffset) / 34) % 3;
          const boardCol = isGoalCelebration
            ? Math.floor(t * 10) % 2 === 0
              ? '#facc15'
              : '#10b981'
            : idx === 0
              ? sess.homeClub.accentColor
              : idx === 1
                ? '#38bdf8'
                : '#10b981';
          ctx.fillStyle = boardCol;
          ctx.fillRect(ax + 4, 28, 24, 4);
          ctx.fillRect(ax + 4, H - 32, 24, 4);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(ax + 4, 28, 24, 1);
          ctx.fillRect(ax + 4, H - 32, 24, 1);
          ctx.fillStyle = '#050a16';
          ctx.fillRect(ax + 12, 29, 2, 2);
          ctx.fillRect(ax + 18, 29, 4, 2);
          ctx.fillRect(ax + 12, H - 31, 2, 2);
          ctx.fillRect(ax + 18, H - 31, 4, 2);
        }
      }

      // 2. Lush Mowed Emerald Turf Stripes & Hue-Shifted Grass Texture
      const stripeCount = 14;
      const stripeW = pw / stripeCount;
      const turfA =
        tier === 0
          ? '#3b7333'
          : sess.weather === 'snow'
            ? '#2f6e5c'
            : sess.weather === 'sunset'
              ? '#167d46'
              : sess.weather === 'rain'
                ? '#10723e'
                : '#14874a';
      const turfB =
        tier === 0
          ? '#46843d'
          : sess.weather === 'snow'
            ? '#387e6a'
            : sess.weather === 'sunset'
              ? '#1c9253'
              : sess.weather === 'rain'
                ? '#148449'
                : '#199b56';

      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? turfA : turfB;
        ctx.fillRect(Math.floor(px + i * stripeW), py, Math.ceil(stripeW), ph);
      }

      // Subtle goal-mouth wear shading & perimeter shadow
      ctx.fillStyle = tier === 0 ? 'rgba(154, 102, 56, 0.48)' : 'rgba(133, 94, 44, 0.14)';
      ctx.fillRect(px + 2, py + ph / 2 - 26, 22, 52);
      ctx.fillRect(px + pw - 24, py + ph / 2 - 26, 22, 52);
      if (tier === 0) {
        ctx.fillStyle = 'rgba(154, 102, 56, 0.42)';
        ctx.fillRect(px + pw / 2 - 20, py + ph / 2 - 16, 40, 32);
      }

      // Crisp 16-bit pixel grass tufts
      for (let gx = px + 6; gx < px + pw - 6; gx += 18) {
        for (let gy = py + 6; gy < py + ph - 6; gy += 16) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.fillRect(gx, gy, 2, 1);
          ctx.fillRect(gx + 3, gy + 1, 1, 1);
          ctx.fillStyle = 'rgba(6, 40, 22, 0.12)';
          ctx.fillRect(gx + 1, gy + 2, 2, 1);
        }
      }

      // 3. Crisp Chalk Pitch Markings + Penalty D-Arcs & Corner Arcs
      ctx.strokeStyle = tier === 0 ? '#e2e8f0' : '#f8fafc';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);

      ctx.beginPath();
      ctx.moveTo(px + pw / 2, py);
      ctx.lineTo(px + pw / 2, py + ph);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px + pw / 2, py + ph / 2, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + pw / 2 - 2, py + ph / 2 - 2, 4, 4);

      const boxW = 66;
      const boxH = 152;
      const boxY = py + (ph - boxH) / 2;
      ctx.strokeRect(px, boxY, boxW, boxH);
      ctx.strokeRect(px + pw - boxW, boxY, boxW, boxH);
      const sixW = 24;
      const sixH = 78;
      const sixY = py + (ph - sixH) / 2;
      ctx.strokeRect(px, sixY, sixW, sixH);
      ctx.strokeRect(px + pw - sixW, sixY, sixW, sixH);

      // Penalty D-arcs
      ctx.beginPath();
      ctx.arc(px + 45, py + ph / 2, 31, -0.78, 0.78);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + pw - 45, py + ph / 2, 31, Math.PI - 0.78, Math.PI + 0.78);
      ctx.stroke();

      // Corner quarter-arcs
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + pw, py, 9, Math.PI / 2, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py + ph, 9, -Math.PI / 2, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + pw, py + ph, 9, Math.PI, Math.PI * 1.5);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 44, py + ph / 2 - 1, 3, 3);
      ctx.fillRect(px + pw - 47, py + ph / 2 - 1, 3, 3);

      // 3D-Angled Goalposts & Traveling Wave Net Mesh
      const drawGoal3D = (
        gx: number,
        gy: number,
        gw: number,
        gh: number,
        flex: number,
        isLeft: boolean,
      ) => {
        const waveAmp = rm ? 0 : flex;
        const bulge = Math.round(waveAmp * (0.7 + 0.3 * Math.sin(t * 28)));
        const drawX = isLeft ? gx - bulge : gx;
        const drawW = gw + bulge;
        const slant = 4;

        ctx.fillStyle = 'rgba(9, 14, 28, 0.8)';
        ctx.fillRect(drawX, gy - slant, drawW, gh + slant);

        ctx.fillStyle = 'rgba(248, 250, 252, 0.36)';
        for (let nx = drawX + 2; nx < drawX + drawW; nx += 4) {
          const localWave = rm ? 0 : Math.round(Math.sin(t * 24 + nx * 0.5) * waveAmp * 0.3);
          ctx.fillRect(nx, gy - slant + localWave, 1, gh + slant);
        }
        for (let ny = gy - slant + 2; ny < gy + gh; ny += 4) {
          const localWave = rm ? 0 : Math.round(Math.cos(t * 22 + ny * 0.4) * waveAmp * 0.4);
          ctx.fillRect(drawX + (isLeft ? -localWave : 0), ny, drawW + Math.abs(localWave), 1);
        }

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(gx + gw, gy);
          ctx.lineTo(drawX, gy - slant);
          ctx.moveTo(gx + gw, gy + gh);
          ctx.lineTo(drawX, gy + gh - slant);
        } else {
          ctx.moveTo(gx, gy);
          ctx.lineTo(drawX + drawW, gy - slant);
          ctx.moveTo(gx, gy + gh);
          ctx.lineTo(drawX + drawW, gy + gh - slant);
        }
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(drawX, gy - slant, drawW, gh);
        // Back anchor stanchions + post specular caps
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(isLeft ? drawX - 1 : drawX + drawW - 1, gy - slant, 2, gh);
        ctx.fillStyle = '#ffffff';
        const postX = isLeft ? gx + gw - 2 : gx - 1;
        ctx.fillRect(postX, gy - 2, 4, 4);
        ctx.fillRect(postX, gy + gh - 2, 4, 4);
      };
      drawGoal3D(px - 14, py + ph / 2 - 32, 14, 64, pb.netFlexLeft, true);
      drawGoal3D(px + pw, py + ph / 2 - 32, 14, 64, pb.netFlexRight, false);

      // Fluttering Corner Flags
      const flagSpeed = sess.weather === 'wind' ? 14 : 6;
      const flutter = rm ? 0 : Math.floor(t * flagSpeed) % 2;
      const corners: [number, number][] = [
        [px, py],
        [px + pw - 2, py],
        [px, py + ph - 5],
        [px + pw - 2, py + ph - 5],
      ];
      for (const [cx, cy] of corners) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx, cy - 7, 2, 8);
        ctx.fillStyle = sess.homeClub.accentColor;
        ctx.fillRect(cx + 2, cy - 7 + flutter, 6, 3);
      }

      // Turf & Post Sparks Particles
      for (const p of particlesRef.current) {
        const pxPos = Math.round(px + (p.x / 100) * pw);
        const pyPos = Math.round(py + (p.y / 100) * ph);
        ctx.globalAlpha = Math.max(0.15, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(pxPos, pyPos, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Kick Impulse Ring + Hit-Stop Radial Shockwave Rings
      if (!rm && pb.kickFlash > 0) {
        const kx = Math.round(px + (pb.kickX / 100) * pw);
        const ky = Math.round(py + (pb.kickY / 100) * ph);
        const progress = 1 - pb.kickFlash / 0.28;
        ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - progress) * 0.75})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(kx, ky + 3, 4 + progress * 12, (4 + progress * 12) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (!rm && shockwavesRef.current.length > 0) {
        for (const sw of shockwavesRef.current) {
          const sx = Math.round(px + (sw.x / 100) * pw);
          const sy = Math.round(py + (sw.y / 100) * ph);
          const prog = 1 - sw.life / sw.maxLife;
          const rad = 5 + prog * sw.maxRadius;
          ctx.save();
          ctx.globalAlpha = Math.max(0.1, (1 - prog) * 0.9);
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = prog < 0.4 ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 2, rad, rad * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (isHitStopFrozen) {
        const hx = Math.round(px + (pb.x / 100) * pw);
        const hy = Math.round(py + (pb.y / 100) * ph);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(hx - 10, hy - 1, 20, 2);
        ctx.fillRect(hx - 1, hy - 10, 2, 20);
      }

      // 3 Fading Cyan/Gold Afterimage Ghosts for Lightning Dash
      if (!rm && afterimagesRef.current.length > 0) {
        for (const gh of afterimagesRef.current) {
          const gx = Math.round(px + (gh.x / 100) * pw);
          const gy = Math.round(py + (gh.y / 100) * ph);
          ctx.save();
          ctx.globalAlpha = Math.max(0.12, (gh.life / gh.maxLife) * 0.55);
          ctx.fillStyle = gh.color;
          ctx.fillRect(gx - 4, gy - 14, 8, 6);
          ctx.fillRect(gx - 5, gy - 7, 10, 10);
          ctx.fillRect(gx - 3, gy + 3, 2, 4);
          ctx.fillRect(gx + 1, gy + 3, 2, 4);
          ctx.restore();
        }
      }

      // 4. Tactical Slow-Motion Highlight Spotlight & Directional Preview Lanes
      if (sess.phase === 'highlight' && sess.activeHighlight && userEnt) {
        const up = pMap.get(userEnt.id) ?? { x: userEnt.x, y: userEnt.y, vx: 0, vy: 0 };
        const ux = Math.round(px + (up.x / 100) * pw);
        const uy = Math.round(py + (up.y / 100) * ph);

        const grad = ctx.createRadialGradient(ux, uy, 36, ux, uy, 240);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.08)');
        grad.addColorStop(0.45, 'rgba(2, 6, 23, 0.16)');
        grad.addColorStop(1, 'rgba(2, 6, 23, 0.44)');
        ctx.fillStyle = grad;
        ctx.fillRect(px, py, pw, ph);

        const attackGoalX = Math.round(px + ((sess.isHomeUser ? 96 : 4) / 100) * pw);
        const defendGoalX = Math.round(px + ((sess.isHomeUser ? 4 : 96) / 100) * pw);
        const goalTopY = Math.round(py + (41 / 100) * ph);
        const goalBotY = Math.round(py + (59 / 100) * ph);
        const goalMidY = Math.round(py + ph / 2);

        const drawCueLane = (
          x1: number,
          y1: number,
          x2: number,
          y2: number,
          curveY: number,
          isHot: boolean,
          dashed: boolean,
        ) => {
          ctx.save();
          ctx.strokeStyle = isHot ? '#fde047' : 'rgba(125, 211, 252, 0.52)';
          ctx.lineWidth = isHot ? 3 : 1.5;
          if (dashed) ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          if (curveY !== 0) {
            ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + curveY, x2, y2);
          } else {
            ctx.lineTo(x2, y2);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = isHot ? '#fde047' : 'rgba(125, 211, 252, 0.72)';
          ctx.fillRect(x2 - 3, y2 - 3, 6, 6);
          if (isHot) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x2 - 5, y2 - 5, 10, 10);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(x2 - 7, y2 - 1, 2, 2);
            ctx.fillRect(x2 + 5, y2 - 1, 2, 2);
            ctx.fillRect(x2 - 1, y2 - 7, 2, 2);
            ctx.fillRect(x2 - 1, y2 + 5, 2, 2);
          }
          ctx.restore();
        };

        for (const opt of sess.activeHighlight.options) {
          const isHot = hovAction === opt.action;
          const act = opt.action;
          if (
            act === 'finesse_shot' ||
            act === 'knuckle_free_kick' ||
            act === 'top_corner_curl' ||
            act === 'placed_corner_pen' ||
            act === 'far_post_whip'
          ) {
            const targetCornerY =
              act === 'far_post_whip'
                ? up.y > 50
                  ? goalTopY
                  : goalBotY
                : up.y > 50
                  ? goalTopY
                  : goalBotY;
            drawCueLane(ux, uy, attackGoalX, targetCornerY, -26, isHot, false);
          } else if (
            act === 'power_shot' ||
            act === 'long_strike' ||
            act === 'first_time_volley' ||
            act === 'low_under_wall' ||
            act === 'near_post_flick'
          ) {
            const targetY =
              act === 'low_under_wall'
                ? goalMidY
                : act === 'near_post_flick'
                  ? up.y < 50
                    ? goalTopY + 5
                    : goalBotY - 5
                  : goalMidY;
            drawCueLane(
              ux,
              uy,
              attackGoalX,
              targetY,
              act === 'low_under_wall' || act === 'near_post_flick' ? 8 : 0,
              isHot,
              false,
            );
          } else if (act === 'chip_shot' || act === 'panenka_chip') {
            drawCueLane(ux, uy, attackGoalX, goalMidY, -46, isHot, true);
          } else if (act === 'short_corner_play') {
            const boxEdgeX = Math.round(px + ((sess.isHomeUser ? 82 : 18) / 100) * pw);
            const boxEdgeY = Math.round(py + ((up.y < 50 ? 22 : 78) / 100) * ph);
            drawCueLane(ux, uy, boxEdgeX, boxEdgeY, 0, isHot, true);
          } else if (
            act === 'layoff_pass' ||
            act === 'through_ball' ||
            act === 'switch_flank' ||
            act === 'def_progressive_pass' ||
            act === 'gk_short_build_pass' ||
            act === 'gk_counter_launch'
          ) {
            const forwardStep =
              act === 'gk_counter_launch' ? 48 : act === 'def_progressive_pass' ? 22 : 16;
            const passX = Math.round(
              px + ((Math.min(90, Math.max(10, up.x + (sess.isHomeUser ? forwardStep : -forwardStep)))) / 100) * pw,
            );
            const passY = Math.round(
              py +
                ((act === 'switch_flank' || act === 'gk_counter_launch'
                  ? up.y < 50
                    ? 76
                    : 24
                  : up.y + (up.y < 50 ? 12 : -12)) /
                  100) *
                  ph,
            );
            drawCueLane(
              ux,
              uy,
              passX,
              passY,
              act === 'switch_flank' || act === 'gk_counter_launch' ? -22 : 0,
              isHot,
              true,
            );
          } else if (
            act === 'skill_dribble' ||
            act === 'draw_foul' ||
            act === 'high_press' ||
            act === 'def_carry_forward'
          ) {
            const dribX = Math.round(
              px + ((Math.min(90, Math.max(10, up.x + (sess.isHomeUser ? 14 : -14)))) / 100) * pw,
            );
            drawCueLane(ux, uy, dribX, uy, 14, isHot, true);
          } else if (
            act === 'gk_dive_left' ||
            act === 'gk_dive_right' ||
            act === 'gk_rush_out' ||
            act === 'gk_reflex_parry' ||
            act === 'gk_read_hips' ||
            act === 'gk_sweeper_clear' ||
            act === 'gk_hold_line_angle' ||
            act === 'gk_command_cbs' ||
            act === 'gk_punch_clear' ||
            act === 'gk_claim_catch' ||
            act === 'gk_box_assign' ||
            act === 'gk_slow_tempo_hold'
          ) {
            const dy =
              act === 'gk_dive_left'
                ? goalTopY
                : act === 'gk_dive_right'
                  ? goalBotY
                  : act === 'gk_punch_clear'
                    ? up.y < 50
                      ? goalTopY - 14
                      : goalBotY + 14
                    : goalMidY;
            const dx =
              act === 'gk_sweeper_clear'
                ? ux + (sess.isHomeUser ? 48 : -48)
                : act === 'gk_rush_out' || act === 'gk_punch_clear' || act === 'gk_claim_catch'
                  ? ux + (sess.isHomeUser ? 26 : -26)
                  : act === 'gk_command_cbs' || act === 'gk_box_assign'
                    ? ux + (sess.isHomeUser ? 18 : -18)
                    : defendGoalX + (sess.isHomeUser ? 8 : -8);
            drawCueLane(
              ux,
              uy,
              dx,
              dy,
              act === 'gk_sweeper_clear' || act === 'gk_punch_clear' ? -18 : 0,
              isHot,
              act === 'gk_command_cbs' || act === 'gk_box_assign' || act === 'gk_slow_tempo_hold',
            );
          } else if (
            act === 'drop_demand_ball' ||
            act === 'track_back_defend' ||
            act === 'signal_bench' ||
            act === 'def_jockey_wide'
          ) {
            const backX = Math.round(
              px + ((Math.min(88, Math.max(12, up.x + (sess.isHomeUser ? -12 : 12)))) / 100) * pw,
            );
            const targetY =
              act === 'def_jockey_wide'
                ? Math.round(py + ((up.y < 50 ? 16 : 84) / 100) * ph)
                : uy;
            drawCueLane(ux, uy, backX, targetY, 8, isHot, true);
          } else if (act === 'drift_opposite_flank') {
            const flankY = Math.round(py + ((up.y < 50 ? 80 : 20) / 100) * ph);
            drawCueLane(ux, uy, ux, flankY, 12, isHot, true);
          } else if (
            act === 'gamble_counter' ||
            act === 'rally_teammates' ||
            act === 'demand_urgency' ||
            act === 'channel_pressing' ||
            act === 'ice_cold_response' ||
            act === 'fire_back_trash' ||
            act === 'sell_contact_ref' ||
            act === 'calm_teammate' ||
            act === 'argue_referee'
          ) {
            const fwdX = Math.round(
              px + ((Math.min(90, Math.max(10, up.x + (sess.isHomeUser ? 12 : -12)))) / 100) * pw,
            );
            drawCueLane(ux, uy, fwdX, goalMidY, -10, isHot, act !== 'gamble_counter');
          } else if (act === 'organize_wall' || act === 'bluff_penalty_taker') {
            drawCueLane(
              ux,
              uy,
              defendGoalX + (sess.isHomeUser ? 14 : -14),
              goalMidY,
              0,
              isHot,
              act === 'bluff_penalty_taker',
            );
          } else if (act === 'def_sprint_cover' || act === 'def_hold_offside_line' || act === 'def_step_press_early') {
            const stepDir =
              act === 'def_sprint_cover'
                ? -14
                : 12;
            const targetX = Math.round(
              px + ((Math.min(88, Math.max(12, up.x + (sess.isHomeUser ? stepDir : -stepDir)))) / 100) * pw,
            );
            const targetY = act === 'def_sprint_cover' ? goalMidY : uy;
            drawCueLane(ux, uy, targetX, targetY, 0, isHot, act === 'def_hold_offside_line');
          } else {
            const clrDist = act === 'def_clear_long' ? 28 : 14;
            const clrX = Math.round(
              px + ((Math.min(88, Math.max(12, up.x + (sess.isHomeUser ? clrDist : -clrDist)))) / 100) * pw,
            );
            const clrY = Math.round(py + ((up.y < 50 ? 28 : 72) / 100) * ph);
            drawCueLane(
              ux,
              uy,
              clrX,
              clrY,
              act === 'aerial_clear' || act === 'def_zonal_clear' || act === 'def_clear_long' ? -22 : 0,
              isHot,
              act === 'tactical_foul' || act === 'last_ditch_tactical_foul',
            );
          }
        }
      } else if (userEnt) {
        const up = pMap.get(userEnt.id) ?? { x: userEnt.x, y: userEnt.y, vx: 0, vy: 0 };
        const ux = Math.round(px + (up.x / 100) * pw);
        const uy = Math.round(py + (up.y / 100) * ph);
        const tx = Math.round(px + (userEnt.targetX / 100) * pw);
        const ty = Math.round(py + (userEnt.targetY / 100) * ph);
        if (Math.hypot(tx - ux, ty - uy) > 12) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.38)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(ux, uy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 5. Sort Players + Referee Top-to-Bottom for 2.5D Depth
      type RenderableSprite =
        | { kind: 'player'; ySort: number; ent: (typeof sess.entities)[number] }
        | { kind: 'referee'; ySort: number };

      const drawList: RenderableSprite[] = [
        ...sess.entities.map((ent) => ({
          kind: 'player' as const,
          ySort: pMap.get(ent.id)?.y ?? ent.y,
          ent,
        })),
        { kind: 'referee' as const, ySort: rp.y },
      ];
      drawList.sort((a, b) => a.ySort - b.ySort);

      const userSkin =
        SKIN_PALETTES[((pl.appearance.skinTone ?? 0) % SKIN_PALETTES.length + SKIN_PALETTES.length) % SKIN_PALETTES.length]!.base;
      const userHair =
        HAIR_PALETTES[((pl.appearance.hairColor ?? 0) % HAIR_PALETTES.length + HAIR_PALETTES.length) % HAIR_PALETTES.length]!.base;
      const userHairHi =
        HAIR_PALETTES[((pl.appearance.highlightColor ?? 0) % HAIR_PALETTES.length + HAIR_PALETTES.length) % HAIR_PALETTES.length]!.high;
      const userHasHighlight = (pl.appearance.hairHighlight ?? 0) > 0;
      const userHairStyle = pl.appearance.hairStyle ?? 0;
      const userAccessory = pl.appearance.accessory ?? 0;
      const userWrist = pl.appearance.wristGear ?? 0;
      const userKitStyle = pl.appearance.kitStyle ?? 0;

      for (const item of drawList) {
        if (item.kind === 'referee') {
          const rx = Math.round(px + (rp.x / 100) * pw);
          const ry = Math.round(py + (rp.y / 100) * ph);
          const refWalk = rm ? 0 : Math.floor(t * 9) % 4;
          const refLeg = refWalk === 1 ? 1 : refWalk === 3 ? -1 : 0;
          const sig = sess.refereeSignal ?? 'none';

          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(rx - 6, ry + 6, 12, 3);

          ctx.fillStyle = '#090e1c';
          ctx.fillRect(rx - 5, ry - 6, 10, 11);
          ctx.fillRect(rx - 4, ry - 13, 8, 7);

          // Referee black & neon collar kit
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(rx - 4, ry - 5, 8, 7);
          ctx.fillStyle = '#334155';
          ctx.fillRect(rx - 3, ry - 5, 6, 2);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(rx - 2, ry - 5, 4, 1);
          ctx.fillRect(rx + 1, ry - 3, 2, 2);

          // Shorts & socks
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(rx - 3, ry + 1, 6, 2);

          ctx.fillStyle = '#f9cba1';
          if (sig === 'yellow' || sig === 'red') {
            ctx.fillRect(rx + 4, ry - 12, 2, 7);
            ctx.fillStyle = '#090e1c';
            ctx.fillRect(rx + 3, ry - 17, 6, 7);
            ctx.fillStyle = sig === 'red' ? '#ef4444' : '#facc15';
            ctx.fillRect(rx + 4, ry - 16, 4, 5);
          } else if (sig === 'goal' || sig === 'kickoff') {
            ctx.fillRect(rx - 6, ry - 9, 2, 5);
            ctx.fillRect(rx + 4, ry - 7, 3, 2);
          } else {
            ctx.fillRect(rx - 5, ry - 4 + (refLeg > 0 ? 1 : 0), 2, 4);
            ctx.fillRect(rx + 3, ry - 4 + (refLeg < 0 ? 1 : 0), 2, 4);
          }

          ctx.fillStyle = '#f9cba1';
          ctx.fillRect(rx - 3, ry - 11, 6, 5);
          ctx.fillStyle = '#334155';
          ctx.fillRect(rx - 3, ry - 12, 6, 2);
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(rx - 2, ry - 9, 1, 1);
          ctx.fillRect(rx + 1, ry - 9, 1, 1);

          // Boots
          ctx.fillStyle = '#020617';
          ctx.fillRect(rx - 3 + refLeg, ry + 3, 2, 3);
          ctx.fillRect(rx + 1 - refLeg, ry + 3, 2, 3);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(rx - 3 + refLeg, ry + 5, 2, 1);
          ctx.fillRect(rx + 1 - refLeg, ry + 5, 2, 1);
          continue;
        }

        const ent = item.ent;
        const cur = pMap.get(ent.id) ?? { x: ent.x, y: ent.y, vx: 0, vy: 0 };
        const ex = Math.round(px + (cur.x / 100) * pw);
        const ey = Math.round(py + (cur.y / 100) * ph);
        const isHome = ent.team === 'home';
        const speed = Math.hypot(cur.vx, cur.vy);

        // Compute crisp 4-direction / 8-direction heading vector from smoothed velocity or ball look-at
        let hx = ent.headingX ?? ent.facing ?? (isHome ? 1 : -1);
        let hy = ent.headingY ?? 0;
        if (speed > 1.2) {
          hx = cur.vx / speed;
          hy = cur.vy / speed;
        } else if (ent.role === 'GK') {
          hx = isHome ? 1 : -1;
          hy = Math.max(-0.5, Math.min(0.5, (pb.y - cur.y) * 0.04));
        } else {
          const bdx = pb.x - cur.x;
          const bdy = pb.y - cur.y;
          const bd = Math.hypot(bdx, bdy);
          if (bd > 1.5) {
            hx = bdx / bd;
            hy = bdy / bd;
          }
        }
        const facing = hx >= 0 ? 1 : -1;
        // Distinct 4-way cardinal facing: Up (Back), Down (Front), Left/Right (Side)
        const isFacingBack = hy < -0.35 && Math.abs(hy) >= Math.abs(hx) * 0.72;
        const isFacingFront = hy > 0.35 && Math.abs(hy) >= Math.abs(hx) * 0.72;
        const isSideView = !isFacingBack && !isFacingFront;

        let actionState: PitchPlayerActionState = ent.actionState ?? (speed > 1.5 ? 'run' : 'idle');
        if (isPlayOut && activeAnim) {
          if (activeAnim.type === 'tackle_won' && ent.isUser) {
            actionState = playOutMs < 360 ? 'run' : 'slide';
          } else if (isPlayOutGoalCelebrate && userEnt && ent.team === userEnt.team && ent.role !== 'GK') {
            actionState = 'celebrate';
          }
        } else if (isPlayOutGoalCelebrate && userEnt && ent.team === userEnt.team && ent.role !== 'GK') {
          actionState = 'celebrate';
        }

        const shirtColor =
          ent.role === 'GK'
            ? isHome
              ? '#fbbf24'
              : '#38bdf8'
            : isHome
              ? sess.homeClub.primaryColor
              : sess.awayClub.primaryColor;
        const trimColor = isHome
          ? sess.homeClub.secondaryColor
          : sess.awayClub.secondaryColor;
        const accentColor = isHome
          ? sess.homeClub.accentColor
          : sess.awayClub.accentColor;

        // Pulsing Controlled Player Tactical Ring, Stamina Arc, Spotlight & Role Label
        if (ent.isUser && !sess.isManagerMatch) {
          const pulse = rm ? 11 : 10 + Math.sin(t * 7) * 1.4;
          ctx.strokeStyle =
            sess.phase === 'highlight' ? '#fde047' : 'rgba(253, 224, 71, 0.92)';
          ctx.lineWidth = sess.phase === 'highlight' ? 2.2 : 1.8;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 8, pulse, pulse * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Segmented gold/cyan tactical cardinal markers around user ring
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(Math.round(ex - pulse - 2), ey + 7, 2, 2);
          ctx.fillRect(Math.round(ex + pulse), ey + 7, 2, 2);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ex - 1, Math.round(ey + 8 - pulse * 0.48 - 2), 2, 2);
          ctx.fillRect(ex - 1, Math.round(ey + 8 + pulse * 0.48), 2, 2);

          const stamFrac = Math.max(0.05, Math.min(1, sess.playerStamina / 100));
          ctx.strokeStyle =
            sess.playerStamina > 50 ? '#34d399' : sess.playerStamina > 25 ? '#fbbf24' : '#fb7185';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(
            ex,
            ey + 8,
            pulse + 3,
            (pulse + 3) * 0.48,
            0,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * stamFrac,
          );
          ctx.stroke();

          const chevBob = rm ? 0 : Math.round(Math.sin(t * 8) * 1.5);
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 4, ey - 24 + chevBob, 8, 5);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ex - 3, ey - 23 + chevBob, 6, 2);
          ctx.fillRect(ex - 1, ey - 21 + chevBob, 2, 2);

          ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
          ctx.fillRect(ex - 11, ey + 13, 22, 8);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 6px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pl.primaryRole, ex, ey + 17);

          if (sess.aiTacticalState?.doubleMarkingUser) {
            ctx.save();
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.ellipse(ex, ey + 8, pulse + 6, (pulse + 6) * 0.48, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#ea580c';
            ctx.fillRect(ex + 9, ey - 24 + chevBob, 14, 8);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 6px "Press Start 2P", monospace';
            ctx.fillText('2X', ex + 16, ey - 20 + chevBob);
            ctx.restore();
          }
        }

        // Crisp elliptical turf ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.fillRect(ex - 6, ey + 6, 12, 3);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(ex - 7, ey + 7, 14, 1);

        if (actionState === 'slide') {
          if (!rm) {
            // Turf dust kick-up trail during sliding tackle
            const dustShift = Math.floor(t * 18) % 4;
            ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
            ctx.fillRect(ex - facing * (10 + dustShift), ey + 4, 3, 2);
            ctx.fillStyle = 'rgba(52, 211, 153, 0.65)';
            ctx.fillRect(ex - facing * (13 + dustShift), ey + 2, 2, 2);
          }
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 9, ey - 1, 18, 7);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 7, ey, 10, 5);
          ctx.fillStyle = trimColor;
          ctx.fillRect(ex - 5, ey + 1, 4, 3);
          ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
          ctx.fillRect(ex - facing * 6, ey - 5, 6, 5);
          ctx.fillStyle = ent.isUser ? userHair : '#1e293b';
          ctx.fillRect(ex - facing * 6, ey - 6, 6, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex + facing * 3, ey + 2, 6, 3);
          ctx.fillStyle = accentColor;
          ctx.fillRect(ex + facing * 6, ey + 2, 2, 2);
          continue;
        }

        if (actionState === 'dive') {
          const diveDir = pb.y < 50 ? -1 : 1;
          if (!rm) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.5)';
            ctx.fillRect(ex - (isHome ? 15 : -9), ey - 1 + diveDir * 2, 4, 1);
            ctx.fillRect(ex - (isHome ? 17 : -11), ey + 2 + diveDir * 2, 5, 1);
          }
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 10, ey - 3 + diveDir * 2, 20, 8);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 8, ey - 2 + diveDir * 2, 14, 6);
          ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
          ctx.fillRect(ex - 3, ey - 6 + diveDir * 2, 6, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex + (isHome ? 6 : -12), ey - 3 + diveDir * 2, 6, 4);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ex + (isHome ? 8 : -10), ey - 2 + diveDir * 2, 3, 2);
          continue;
        }

        // 24x32-Proportioned Multi-Frame 4-Direction 16-Bit Pixel Sprite
        const isMoving = speed > 1.2 || actionState === 'run' || actionState === 'dribble';
        const isDribbling = actionState === 'dribble';
        const isKneeSlide =
          !rm && actionState === 'celebrate' && (Math.floor(t * 0.65) + ent.shirtNumber) % 2 === 0;
        const strideFreq = isDribbling ? 16 : speed > 15 ? 15 : speed > 7 ? 11 : 7;
        const strideFrame = rm ? 0 : Math.floor(t * strideFreq + ent.shirtNumber * 0.7) % 4;
        const legOffset = isMoving
          ? strideFrame === 0
            ? 2
            : strideFrame === 2
              ? -2
              : 0
          : 0;
        const strideBob = !rm && isMoving && (strideFrame === 0 || strideFrame === 2) ? -1 : 0;
        const idleBreath = !rm && !isMoving && actionState === 'idle' ? (Math.floor(t * 2.4 + ent.shirtNumber) % 2 === 0 ? 0 : 1) : 0;
        const jumpOffset = rm
          ? 0
          : isKneeSlide
            ? 2
            : actionState === 'celebrate'
              ? Math.round(Math.abs(Math.sin(t * 10 + ent.shirtNumber)) * -6)
              : actionState === 'header'
                ? -6
                : actionState === 'crouch' || isDribbling
                  ? 1 + (isDribbling ? strideBob : 0)
                  : strideBob + idleBreath;
        const pySprite = ey + jumpOffset;
        const leanX = isSideView ? facing : Math.round(hx * (isDribbling ? 1.8 : 1.2));
        const bodyW = isSideView ? 8 : 10;
        const halfW = Math.floor(bodyW / 2);

        if (isKneeSlide && !rm) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.7)';
          ctx.fillRect(ex - facing * 8, ey + 5, 3, 2);
          ctx.fillStyle = 'rgba(52, 211, 153, 0.8)';
          ctx.fillRect(ex - facing * 11, ey + 4, 2, 2);
        } else if (isDribbling && !rm && strideFrame % 2 === 0) {
          ctx.fillStyle = 'rgba(52, 211, 153, 0.6)';
          ctx.fillRect(ex - facing * 4, ey + 6, 2, 1);
        }

        // 1px Dark Outline around torso & head
        ctx.fillStyle = '#090e1c';
        ctx.fillRect(ex - halfW - 1 + leanX, pySprite - 7, bodyW + 2, 12);
        ctx.fillRect(ex - 5 + leanX, pySprite - 15, 10, 9);

        // Animated Arms with Opposite Stride Swing & GK Padded Gloves
        const armFill = ent.role === 'GK' ? '#f8fafc' : ent.isUser ? userSkin : '#f9cba1';
        ctx.fillStyle = armFill;
        if (actionState === 'celebrate' || actionState === 'header') {
          ctx.fillRect(ex - halfW - 2 + leanX, pySprite - (isKneeSlide ? 9 : 13), 2, 6);
          ctx.fillRect(ex + halfW + leanX, pySprite - (isKneeSlide ? 9 : 13), 2, 6);
        } else if (actionState === 'catch') {
          ctx.fillRect(ex + facing * 4 + leanX, pySprite - 7, 3, 4);
          ctx.fillRect(ex + facing * 4 + leanX, pySprite - 3, 3, 3);
        } else if (actionState === 'crouch') {
          ctx.fillRect(ex - halfW - 2 + leanX, pySprite - 5, 3, 4);
          ctx.fillRect(ex + halfW - 1 + leanX, pySprite - 5, 3, 4);
        } else if (actionState === 'kick' || actionState === 'shoot' || actionState === 'pass') {
          ctx.fillRect(ex - facing * (halfW + 2) + leanX, pySprite - 8, 2, 5);
          ctx.fillRect(ex + facing * halfW + leanX, pySprite - 4, 2, 4);
        } else if (isSideView) {
          // Side profile arm swings visibly forward & back opposite to lead leg
          ctx.fillRect(ex + leanX + (legOffset > 0 ? -2 : legOffset < 0 ? 2 : 0), pySprite - 5, 2, 5);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex + leanX + (legOffset > 0 ? -2 : legOffset < 0 ? 2 : 0), pySprite - 6, 2, 2);
        } else {
          const leftArmY = legOffset > 0 ? 1 : legOffset < 0 ? -1 : 0;
          const rightArmY = -leftArmY;
          ctx.fillRect(ex - halfW - 2 + leanX, pySprite - 5 + leftArmY, 2, 5);
          ctx.fillRect(ex + halfW + leanX, pySprite - 5 + rightArmY, 2, 5);
        }
        // Jersey shoulder sleeves
        if (!isSideView && actionState !== 'celebrate' && actionState !== 'header') {
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - halfW - 2 + leanX, pySprite - 6, 2, 2);
          ctx.fillRect(ex + halfW + leanX, pySprite - 6, 2, 2);
        }

        // Pixel Jersey + Kit Pattern (Distinct Back Jersey Number when Facing Up)
        const activeClub = isHome ? sess.homeClub : sess.awayClub;
        const kitPat = activeClub.kitPattern;
        ctx.fillStyle = shirtColor;
        ctx.fillRect(ex - halfW + leanX, pySprite - 6, bodyW, 7);
        ctx.fillStyle = trimColor;
        if (isFacingBack) {
          ctx.fillRect(ex - 2 + leanX, pySprite - 6, 4, 1);
          // Crisp pixel jersey back number patch
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(ex - 2 + leanX, pySprite - 4, 1, 3);
          ctx.fillRect(ex + 1 + leanX, pySprite - 4, 1, 3);
          ctx.fillRect(ex - 1 + leanX, pySprite - 4, 2, 1);
          ctx.fillRect(ex - 1 + leanX, pySprite - 2, 2, 1);
        } else if (ent.role !== 'GK' && (kitPat === 'stripes' || (ent.isUser && userKitStyle === 1))) {
          ctx.fillRect(ex - halfW + 1 + leanX, pySprite - 6, 2, 7);
          ctx.fillRect(ex - 1 + leanX, pySprite - 6, 2, 7);
          ctx.fillRect(ex + halfW - 3 + leanX, pySprite - 6, 2, 7);
        } else if (ent.role !== 'GK' && (kitPat === 'halved' || (ent.isUser && userKitStyle === 2))) {
          ctx.fillRect(ex + leanX, pySprite - 6, halfW, 7);
        } else if (ent.role !== 'GK' && (kitPat === 'hoops' || (ent.isUser && userKitStyle === 3))) {
          ctx.fillRect(ex - halfW + leanX, pySprite - 4, bodyW, 2);
          ctx.fillRect(ex - halfW + leanX, pySprite - 1, bodyW, 1);
        } else if (ent.role !== 'GK' && (kitPat === 'sash' || (ent.isUser && userKitStyle === 4))) {
          ctx.fillRect(ex - halfW + 1 + leanX, pySprite - 6, 3, 2);
          ctx.fillRect(ex - 1 + leanX, pySprite - 4, 3, 2);
          ctx.fillRect(ex + 1 + leanX, pySprite - 2, 3, 2);
        } else if (ent.role !== 'GK' && kitPat === 'band') {
          ctx.fillRect(ex - halfW + leanX, pySprite - 4, bodyW, 3);
        } else if (ent.role !== 'GK' && kitPat === 'sleeves') {
          ctx.fillRect(ex - halfW + leanX, pySprite - 6, 2, 5);
          ctx.fillRect(ex + halfW - 2 + leanX, pySprite - 6, 2, 5);
        } else {
          ctx.fillRect(ex - halfW + 1 + leanX, pySprite - 6, bodyW - 2, 2);
        }
        // Subtle jersey hem & shoulder specular
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(ex - halfW + 1 + leanX, pySprite - 6, bodyW - 2, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(ex - halfW + leanX, pySprite, bodyW, 1);

        // Shorts with trim stripe
        ctx.fillStyle = isHome ? '#f8fafc' : '#1e293b';
        ctx.fillRect(ex - halfW + 1 + leanX, pySprite + 1, bodyW - 2, 3);
        ctx.fillStyle = accentColor;
        ctx.fillRect(ex - halfW + 1 + leanX, pySprite + 1, 1, 3);
        ctx.fillRect(ex + halfW - 2 + leanX, pySprite + 1, 1, 3);

        if (ent.isUser && (pl.contract.squadRole === 'captain' || pl.appearance.accessory === 2)) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(ex - halfW + leanX, pySprite - 4, 2, 2);
        }

        // 4-Direction Head, Side Nose Tip, Ear Pixel, Hair & Accessories
        const skinCol = ent.isUser ? userSkin : '#f9cba1';
        const hairCol = ent.isUser ? userHair : '#1e293b';
        ctx.fillStyle = skinCol;
        ctx.fillRect(ex - 4 + leanX, pySprite - 13, 8, 7);
        if (isSideView) {
          // Subtle 1px nose profile facing left/right
          ctx.fillRect(facing > 0 ? ex + 4 + leanX : ex - 5 + leanX, pySprite - 10, 1, 2);
        }
        // Subtle chin/neck shadow row
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(ex - 3 + leanX, pySprite - 7, 6, 1);

        if (ent.isUser && userHairStyle === 17) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex - 1 + leanX, pySprite - 13, 2, 1);
        } else {
          ctx.fillStyle = hairCol;
          ctx.fillRect(ex - 4 + leanX, pySprite - 14, 8, 3);
          if (ent.isUser && (userHairStyle === 9 || userHairStyle === 18 || userHairStyle === 30)) {
            ctx.fillRect(ex - 5 + leanX, pySprite - 16, 10, 3);
          } else if (ent.isUser && (userHairStyle === 2 || userHairStyle === 15 || userHairStyle === 22 || userHairStyle === 28)) {
            ctx.fillRect(ex - 3 + leanX, pySprite - 16, 2, 2);
            ctx.fillRect(ex + 1 + leanX, pySprite - 16, 2, 2);
          } else if (ent.isUser && (userHairStyle === 7 || userHairStyle === 14 || userHairStyle === 26 || userHairStyle === 29)) {
            ctx.fillRect(ex - 1 + leanX, pySprite - 16, 3, 2);
          }
          if (ent.isUser && userHasHighlight) {
            ctx.fillStyle = userHairHi;
            ctx.fillRect(ex - 2 + leanX, pySprite - 14, 4, 1);
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.18)';
            ctx.fillRect(ex - 2 + leanX, pySprite - 14, 4, 1);
          }
        }

        if (isFacingBack) {
          // Upward facing: full back of hair covers head down to collar, zero face features
          if (!(ent.isUser && userHairStyle === 17)) {
            ctx.fillStyle = hairCol;
            ctx.fillRect(ex - 4 + leanX, pySprite - 12, 8, 6);
          }
        } else if (isFacingFront) {
          // Downward facing: symmetric eyes + mouth line
          const eyeShift = Math.round(hx * 1);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex - 2 + leanX + eyeShift, pySprite - 10, 1, 2);
          ctx.fillRect(ex + 1 + leanX + eyeShift, pySprite - 10, 1, 2);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.fillRect(ex - 1 + leanX + eyeShift, pySprite - 8, 2, 1);
        } else {
          // Left/Right side profile: hair on back of head + clear side eye toward facing
          if (!(ent.isUser && userHairStyle === 17)) {
            ctx.fillStyle = hairCol;
            ctx.fillRect(facing > 0 ? ex - 4 + leanX : ex + 1 + leanX, pySprite - 12, 3, 5);
          }
          ctx.fillStyle = skinCol;
          ctx.fillRect(facing > 0 ? ex - 1 + leanX : ex + leanX, pySprite - 10, 1, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(facing > 0 ? ex + 2 + leanX : ex - 3 + leanX, pySprite - 10, 1, 2);
        }

        if (ent.isUser && (userAccessory === 1 || userAccessory === 8)) {
          ctx.fillStyle = userAccessory === 8 ? '#f8fafc' : sess.homeClub.accentColor;
          ctx.fillRect(ex - 4 + leanX, pySprite - 12, 8, 1);
        } else if (!isFacingBack && ent.isUser && (userAccessory === 3 || userAccessory === 4 || userAccessory === 6 || userAccessory === 10 || userAccessory === 13)) {
          ctx.fillStyle = userAccessory === 13 ? '#22d3ee' : userAccessory === 4 ? '#0f172a' : '#38bdf8';
          ctx.fillRect(ex - 3 + leanX, pySprite - 10, 6, 1);
        }
        if (ent.isUser && userWrist > 0) {
          ctx.fillStyle = userWrist === 5 ? '#facc15' : userWrist === 4 ? '#22d3ee' : '#f8fafc';
          ctx.fillRect(ex + halfW + leanX, pySprite - 2, 2, 1);
        }

        // Club Socks + 4-Frame Multi-Direction Boots
        if (actionState === 'kick' || actionState === 'shoot' || actionState === 'pass') {
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 3 + leanX, pySprite + 3, 2, 2);
          ctx.fillRect(ex + facing * 2 + leanX, pySprite + 2, 2, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex - 3 + leanX, pySprite + 5, 3, 2);
          ctx.fillRect(ex + facing * 3 + leanX, pySprite + 2, 4, 3);
          ctx.fillStyle = accentColor;
          ctx.fillRect(ex + facing * 5 + leanX, pySprite + 3, 2, 1);
        } else if (actionState === 'crouch') {
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 5 + leanX, pySprite + 2, 3, 2);
          ctx.fillRect(ex + 2 + leanX, pySprite + 2, 3, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex - 5 + leanX, pySprite + 4, 3, 2);
          ctx.fillRect(ex + 2 + leanX, pySprite + 4, 3, 2);
        } else if (isSideView) {
          // Sideways scissor-leg stride animation
          const frontLegX = legOffset;
          const backLegX = -legOffset;
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 1 + backLegX + leanX, pySprite + 3, 2, 2);
          ctx.fillRect(ex - 1 + frontLegX + leanX, pySprite + 3, 2, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex - 1 + backLegX + leanX, pySprite + 5, 3, 2);
          ctx.fillRect(ex - 1 + frontLegX + leanX, pySprite + 5, 3, 2);
          ctx.fillStyle = ent.isUser ? '#fde047' : '#e2e8f0';
          ctx.fillRect(ex + (facing > 0 ? 1 : -1) + frontLegX + leanX, pySprite + 5, 1, 1);
        } else {
          // Up/Down alternating vertical knee-lift stride
          const leftStrideY = legOffset > 0 ? -1 : legOffset < 0 ? 1 : 0;
          const rightStrideY = -leftStrideY;
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 3 + leanX, pySprite + 3 + leftStrideY, 2, 2);
          ctx.fillRect(ex + 1 + leanX, pySprite + 3 + rightStrideY, 2, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex - 3 + leanX, pySprite + 5 + leftStrideY, 3, 2);
          ctx.fillRect(ex + 1 + leanX, pySprite + 5 + rightStrideY, 3, 2);
          ctx.fillStyle = ent.isUser ? '#fde047' : '#e2e8f0';
          ctx.fillRect(ex - 2 + leanX, pySprite + 5 + leftStrideY, 1, 1);
          ctx.fillRect(ex + 2 + leanX, pySprite + 5 + rightStrideY, 1, 1);
        }
        if (actionState === 'celebrate' && !rm) {
          // Floating 16-bit Pixel Musical Note / Heart Celebration Particle above Scorer/Teammate
          const floatCycle = (t * 2.2 + ent.shirtNumber * 0.45) % 1;
          const noteY = Math.round(pySprite - 19 - floatCycle * 11);
          const noteX = ex + (ent.shirtNumber % 2 === 0 ? 5 : -6);
          ctx.save();
          ctx.globalAlpha = Math.max(0.2, 1 - floatCycle);
          if (ent.isUser || ent.shirtNumber % 2 === 0) {
            // Crisp Pixel Heart
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(noteX - 2, noteY - 1, 2, 2);
            ctx.fillRect(noteX + 1, noteY - 1, 2, 2);
            ctx.fillRect(noteX - 2, noteY, 5, 2);
            ctx.fillRect(noteX - 1, noteY + 2, 3, 1);
            ctx.fillRect(noteX, noteY + 3, 1, 1);
          } else {
            // Crisp Pixel Eighth-Note
            ctx.fillStyle = '#fde047';
            ctx.fillRect(noteX, noteY - 2, 1, 5);
            ctx.fillRect(noteX + 1, noteY - 2, 2, 1);
            ctx.fillRect(noteX - 2, noteY + 2, 3, 2);
          }
          ctx.restore();
        }
      }

      // 6. Real-Time Physical Octagonal Telstar Football, Elemental Trails & Parabolic Altitude Shadow
      const bx = Math.round(px + (pb.x / 100) * pw);
      const by = Math.round(py + (pb.y / 100) * ph);
      const ballPixelLift = Math.min(34, pb.z * 2.2);

      if (!rm && pb.trail.length > 1) {
        if (pb.elementalFx === 'LIGHTNING_DASH') {
          // Jagged cyan & yellow electric arc trails
          ctx.save();
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < pb.trail.length; i++) {
            const pt = pb.trail[i]!;
            const jitterY = i % 2 === 0 ? -3 : 3;
            const tx = Math.round(px + (pt.x / 100) * pw);
            const ty = Math.round(py + (pt.y / 100) * ph - Math.min(34, pt.z * 2.2)) + jitterY;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          }
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        } else {
          for (let i = 0; i < pb.trail.length; i++) {
            const pt = pb.trail[i]!;
            const frac = (i + 1) / pb.trail.length;
            const tx = Math.round(px + (pt.x / 100) * pw);
            const ty = Math.round(py + (pt.y / 100) * ph - Math.min(34, pt.z * 2.2));
            if (pb.elementalFx === 'FLAME_VOLLEY') {
              // Roaring pixel flame & smoke ribbon trail
              ctx.fillStyle = `rgba(100, 116, 139, ${frac * 0.35})`;
              ctx.fillRect(tx - 4, ty - 4, 8, 8);
              ctx.fillStyle = i % 2 === 0 ? `rgba(249, 115, 22, ${frac * 0.85})` : `rgba(220, 38, 38, ${frac * 0.8})`;
              const fSz = Math.max(3, Math.round(frac * 7));
              ctx.fillRect(tx - Math.floor(fSz / 2), ty - Math.floor(fSz / 2), fSz, fSz);
              ctx.fillStyle = `rgba(253, 224, 71, ${frac * 0.9})`;
              ctx.fillRect(tx - 1, ty - 1, 2, 2);
            } else if (pb.elementalFx === 'GOLDEN_THREAD') {
              // Shimmering gold-and-starlight comet trail
              ctx.fillStyle = `rgba(250, 204, 21, ${frac * 0.72})`;
              const gSz = Math.max(2, Math.round(frac * 5));
              ctx.fillRect(tx - Math.floor(gSz / 2), ty - Math.floor(gSz / 2), gSz, gSz);
              if (i % 2 === 1) {
                ctx.fillStyle = `rgba(255, 255, 255, ${frac * 0.95})`;
                ctx.fillRect(tx - 3, ty, 7, 1);
                ctx.fillRect(tx, ty - 3, 1, 7);
              }
            } else if (pb.elementalFx === 'IRON_WALL' || pb.elementalFx === 'METEOR_SAVE') {
              ctx.fillStyle =
                pb.elementalFx === 'IRON_WALL'
                  ? `rgba(52, 211, 153, ${frac * 0.65})`
                  : `rgba(196, 181, 253, ${frac * 0.65})`;
              const sSz = Math.max(2, Math.round(frac * 5));
              ctx.fillRect(tx - Math.floor(sSz / 2), ty - Math.floor(sSz / 2), sSz, sSz);
            } else {
              ctx.fillStyle =
                pb.activeKind === 'goal_net' || pb.activeKind === 'shot_power'
                  ? `rgba(250, 204, 21, ${frac * 0.45})`
                  : pb.activeKind === 'shot_finesse'
                    ? `rgba(56, 189, 248, ${frac * 0.42})`
                    : `rgba(248, 250, 252, ${frac * 0.34})`;
              const sz = Math.max(2, Math.round(frac * 4));
              ctx.fillRect(tx - Math.floor(sz / 2), ty - Math.floor(sz / 2), sz, sz);
            }
          }
        }
      }

      const shadowScale = Math.max(0.4, 1 - ballPixelLift / 40);
      const sw = Math.round(10 * shadowScale);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(bx - Math.floor(sw / 2), by + 3, sw, 3);

      const ballDrawY = Math.round(by - ballPixelLift);
      // Rounded 10x10 octagonal silhouette
      ctx.fillStyle = '#090e1c';
      ctx.fillRect(bx - 3, ballDrawY - 5, 6, 10);
      ctx.fillRect(bx - 5, ballDrawY - 3, 10, 6);
      ctx.fillRect(bx - 4, ballDrawY - 4, 8, 8);
      // White lit ball + shaded bottom-right crescent
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 3, ballDrawY - 4, 6, 8);
      ctx.fillRect(bx - 4, ballDrawY - 3, 8, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(bx - 2, ballDrawY + 2, 5, 2);
      ctx.fillRect(bx + 2, ballDrawY - 1, 2, 4);
      // Rotating pentagon seam pattern
      ctx.fillStyle = '#0f172a';
      const seamShift = Math.round(Math.cos(pb.rollAngle) * 1.6);
      const seamYShift = Math.round(Math.sin(pb.rollAngle * 0.7) * 1);
      ctx.fillRect(bx - 1 + seamShift, ballDrawY - 1 + seamYShift, 2, 2);
      ctx.fillRect(bx - 3, ballDrawY - 3, 1, 1);
      ctx.fillRect(bx + 2, ballDrawY - 3, 1, 1);
      ctx.fillRect(bx - 2, ballDrawY + 2, 1, 1);
      ctx.fillRect(bx + 2, ballDrawY + 2, 1, 1);

      // 7. Dynamic Weather Particles & Stadium Floodlight Cones
      if (sess.weather === 'sunset') {
        const sunsetWash = ctx.createLinearGradient(0, 0, 0, H);
        sunsetWash.addColorStop(0, 'rgba(251, 146, 60, 0.14)');
        sunsetWash.addColorStop(1, 'rgba(244, 63, 94, 0.08)');
        ctx.fillStyle = sunsetWash;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(253, 186, 116, 0.12)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(220, 0);
        ctx.lineTo(390, H);
        ctx.lineTo(140, H);
        ctx.closePath();
        ctx.fill();
      } else if (sess.weather === 'night' || tier === 1) {
        ctx.fillStyle =
          sess.weather === 'night'
            ? 'rgba(125, 211, 252, 0.11)'
            : 'rgba(255, 255, 255, 0.04)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(210, 130);
        ctx.lineTo(120, 220);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(W, 0);
        ctx.lineTo(W - 210, 130);
        ctx.lineTo(W - 120, 220);
        ctx.closePath();
        ctx.fill();
      } else if (sess.weather === 'clear') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.06)';
        ctx.beginPath();
        ctx.moveTo(50, 0);
        ctx.lineTo(250, 0);
        ctx.lineTo(350, H);
        ctx.lineTo(120, H);
        ctx.closePath();
        ctx.fill();
      }

      if (!rm && sess.weather === 'rain') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.68)';
        for (let i = 0; i < 58; i++) {
          const rx = ((i * 53 + Math.floor(t * 210)) % (W - 12)) + 6;
          const ry = ((i * 37 + Math.floor(t * 360)) % (H - 16)) + 6;
          ctx.fillRect(rx, ry, 2, 8);
          if (i % 6 === 0) {
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
            ctx.lineWidth = 1;
            ctx.strokeRect(rx - 2, ry + 8, 5, 2);
          }
        }
      } else if (!rm && sess.weather === 'snow') {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
        for (let i = 0; i < 44; i++) {
          const rx = ((i * 61 + Math.floor(t * 26 + Math.sin(t + i) * 14)) % (W - 12)) + 6;
          const ry = ((i * 43 + Math.floor(t * 48)) % (H - 12)) + 6;
          ctx.fillRect(rx, ry, 3, 3);
        }
      } else if (!rm && sess.weather === 'wind') {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
        for (let i = 0; i < 18; i++) {
          const rx = ((i * 71 + Math.floor(t * 260)) % (W - 40)) + 10;
          const ry = ((i * 41) % (H - 40)) + 20;
          ctx.fillRect(rx, ry, 20, 1);
        }
      }

      // End Camera Transform -> Draw Crisp Screen-Space Broadcast HUD & Tactical Mini-Radar
      ctx.restore();

      // 8. Tactical Mini-Radar Overlay (Visible in Broadcast Zoom Mode for Full Spatial Awareness)
      if (camMode === 'broadcast') {
        const mw = 114;
        const mh = 66;
        const mx = W - mw - 10;
        const my = H - mh - 8;

        ctx.fillStyle = 'rgba(7, 15, 34, 0.84)';
        ctx.fillRect(mx, my, mw, mh);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, my, mw, mh);

        const padX = 5;
        const padY = 5;
        const rW = mw - padX * 2;
        const rH = mh - padY * 2;
        const rx0 = mx + padX;
        const ry0 = my + padY;

        ctx.fillStyle = 'rgba(20, 135, 74, 0.4)';
        ctx.fillRect(rx0, ry0, rW, rH);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx0, ry0, rW, rH);
        ctx.beginPath();
        ctx.moveTo(rx0 + rW / 2, ry0);
        ctx.lineTo(rx0 + rW / 2, ry0 + rH);
        ctx.stroke();
        ctx.strokeRect(rx0, ry0 + rH * 0.25, 11, rH * 0.5);
        ctx.strokeRect(rx0 + rW - 11, ry0 + rH * 0.25, 11, rH * 0.5);
        ctx.beginPath();
        ctx.arc(rx0 + rW / 2, ry0 + rH / 2, 6, 0, Math.PI * 2);
        ctx.stroke();

        // Camera Viewport Indicator Frame on Mini-Radar
        const safeZoom = Number.isFinite(cam.zoom) && cam.zoom > 0.1 ? cam.zoom : 1;
        const viewW = W / safeZoom;
        const viewH = H / safeZoom;
        const vpLeftPitch = Math.max(0, ((cam.cx - viewW / 2 - px) / pw) * 100);
        const vpTopPitch = Math.max(0, ((cam.cy - viewH / 2 - py) / ph) * 100);
        const vpRightPitch = Math.min(100, ((cam.cx + viewW / 2 - px) / pw) * 100);
        const vpBotPitch = Math.min(100, ((cam.cy + viewH / 2 - py) / ph) * 100);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          rx0 + (vpLeftPitch / 100) * rW,
          ry0 + (vpTopPitch / 100) * rH,
          Math.max(8, ((vpRightPitch - vpLeftPitch) / 100) * rW),
          Math.max(8, ((vpBotPitch - vpTopPitch) / 100) * rH),
        );

        // Plot all 22 players + Ball on Mini-Radar
        for (const ent of sess.entities) {
          const cur = pMap.get(ent.id) ?? { x: ent.x, y: ent.y };
          const dotX = Math.round(rx0 + (cur.x / 100) * rW);
          const dotY = Math.round(ry0 + (cur.y / 100) * rH);
          const isHighlightEnt = ent.isUser && !sess.isManagerMatch;
          ctx.fillStyle = isHighlightEnt
            ? '#fde047'
            : ent.team === 'home'
              ? sess.homeClub.primaryColor
              : sess.awayClub.primaryColor;
          const sz = isHighlightEnt ? 4 : 3;
          ctx.fillRect(dotX - Math.floor(sz / 2), dotY - Math.floor(sz / 2), sz, sz);
        }

        const rBallX = Math.round(rx0 + (pb.x / 100) * rW);
        const rBallY = Math.round(ry0 + (pb.y / 100) * rH);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rBallX - 2, rBallY - 2, 4, 4);
      }

      // 9. Dramatic Broadcast Goal Banner, Referee Card Popup & Pause Indicator
      if (isPaused) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
        ctx.fillRect(W / 2 - 96, H / 2 - 20, 192, 40);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 96, H / 2 - 20, 192, 40);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 14px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lang === 'th' ? 'หยุดชั่วคราว' : 'PAUSED', W / 2, H / 2);
      } else if (sess.lastAnimation) {
        const anim = sess.lastAnimation;
        const label = lang === 'th' ? anim.bannerTh : anim.bannerEn;
        const isCard = anim.type === 'foul_card';
        const isGoal = anim.type === 'goal';

        ctx.fillStyle = isGoal
          ? 'rgba(6, 78, 59, 0.94)'
          : isCard
            ? 'rgba(127, 29, 29, 0.94)'
            : 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(W / 2 - 144, 14, 288, 34);
        ctx.strokeStyle = isGoal ? '#fde047' : isCard ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 144, 14, 288, 34);

        if (isCard) {
          const isRed = sess.redCarded;
          ctx.fillStyle = isRed ? '#ef4444' : '#facc15';
          ctx.fillRect(W / 2 - 132, 22, 12, 18);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(W / 2 - 132, 22, 12, 18);
        }

        ctx.fillStyle = isGoal ? '#fef08a' : '#ffffff';
        ctx.font = 'bold 15px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, W / 2 + (isCard ? 6 : 0), 31);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={384}
      className="w-full h-auto max-w-4xl mx-auto block border-2 border-sky-400/55 shadow-[0_0_24px_rgba(16,185,129,0.22)] pixelated bg-slate-950"
    />
  );
}
