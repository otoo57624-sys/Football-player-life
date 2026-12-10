import { useEffect, useRef } from 'react';
import { HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type {
  BallEventKind,
  HighlightActionType,
  Language,
  MatchSession,
  PlayerState,
} from '../engine/types';
import { usePixelFx } from './PixelFx';

type PitchCanvasProps = {
  session: MatchSession;
  player: PlayerState;
  language: Language;
  paused?: boolean;
  hoveredAction?: HighlightActionType | null;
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

type PhysBallRuntime = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  seq: number;
  targetX: number;
  targetY: number;
  activeKind: BallEventKind;
  rollAngle: number;
  netFlexLeft: number;
  netFlexRight: number;
  kickFlash: number;
  kickX: number;
  kickY: number;
  shakePower: number;
  trail: { x: number; y: number; z: number }[];
};

const GRAVITY = 56;

export function PitchCanvas({
  session,
  player,
  language,
  paused = false,
  hoveredAction = null,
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
  });
  latestRef.current = {
    session,
    player,
    language,
    reducedMotion,
    paused,
    hoveredAction,
  };

  const lastMsRef = useRef<number>(0);
  const posMapRef = useRef<Map<string, LerpedPos>>(new Map());
  const refPosRef = useRef<{ x: number; y: number }>({ x: 50, y: 40 });
  const particlesRef = useRef<TurfParticle[]>([]);
  const physBallRef = useRef<PhysBallRuntime>({
    x: session.ballPhysics?.x ?? session.ballX,
    y: session.ballPhysics?.y ?? session.ballY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spin: 0,
    seq: session.ballPhysics?.seq ?? 0,
    targetX: session.ballTargetX,
    targetY: session.ballTargetY,
    activeKind: session.ballPhysics?.kind ?? 'kickoff',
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
      if (list.length > 90) {
        list.splice(0, list.length - 90);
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
      } = latestRef.current;
      ctx.imageSmoothingEnabled = false;

      const rawDt = isPaused
        ? 0
        : lastMsRef.current > 0
          ? Math.min(0.05, Math.max(0.001, (nowMs - lastMsRef.current) / 1000))
          : 1 / 60;
      lastMsRef.current = nowMs;

      // Tactical Slow-Motion anticipation during live highlight decision
      const timeScale = rm ? 1 : isPaused ? 0 : sess.phase === 'highlight' ? 0.08 : 1;
      const dt = rawDt * timeScale;
      const t = rm ? 0 : nowMs * 0.001;
      const tier = sess.homeClub.tier;
      const isGoalCelebration = sess.lastAnimation?.type === 'goal';

      // 0. Real-Time Continuous 3D Ball Physics Integration (Zero Teleportation)
      const pb = physBallRef.current;
      const netPhys = sess.ballPhysics;

      if (netPhys && netPhys.seq !== pb.seq) {
        pb.seq = netPhys.seq;
        pb.activeKind = netPhys.kind;
        pb.targetX = netPhys.targetX;
        pb.targetY = netPhys.targetY;

        if (rm) {
          pb.x = netPhys.targetX;
          pb.y = netPhys.targetY;
          pb.z = 0;
          pb.vx = 0;
          pb.vy = 0;
          pb.vz = 0;
          pb.spin = 0;
          pb.trail = [];
        } else if (netPhys.kind === 'kickoff') {
          pb.x = netPhys.fromX;
          pb.y = netPhys.fromY;
          pb.z = 0;
          const dur = Math.max(0.2, netPhys.durationSec);
          pb.vx = (netPhys.targetX - netPhys.fromX) / dur;
          pb.vy = (netPhys.targetY - netPhys.fromY) / dur;
          pb.vz = 0;
          pb.spin = 0;
          pb.trail = [];
        } else {
          const dur = Math.max(0.18, netPhys.durationSec);
          const isSetPiece =
            netPhys.kind === 'throw_in' ||
            netPhys.kind === 'corner' ||
            netPhys.kind === 'goal_kick' ||
            netPhys.kind === 'free_kick';
          if (isSetPiece && Math.hypot(pb.x - netPhys.fromX, pb.y - netPhys.fromY) < 16) {
            pb.x = netPhys.fromX;
            pb.y = netPhys.fromY;
          }
          pb.vx = (netPhys.targetX - pb.x) / dur;
          pb.vy = (netPhys.targetY - pb.y) / dur;
          pb.vz = netPhys.vz;
          pb.spin = netPhys.spin;

          if (netPhys.kind !== 'dribble') {
            pb.kickFlash = 0.28;
            pb.kickX = pb.x;
            pb.kickY = pb.y;
            spawnParticles(pb.x, pb.y, 5, ['#4ade80', '#16a34a', '#e2e8f0'], 16);
          }
          if (netPhys.kind === 'post_rebound') {
            pb.shakePower = 3.5;
            spawnParticles(
              netPhys.targetX > 50 ? 94 : 6,
              netPhys.targetY < 50 ? 39.5 : 60.5,
              12,
              ['#fde047', '#ffffff', '#fb923c'],
              32,
            );
          } else if (netPhys.kind === 'goal_net') {
            pb.shakePower = 4.2;
          } else if (netPhys.kind === 'interception') {
            spawnParticles(netPhys.targetX, netPhys.targetY, 10, ['#4ade80', '#86efac', '#e2e8f0'], 24);
          }
        }
      } else if (!netPhys) {
        pb.targetX = sess.ballX;
        pb.targetY = sess.ballY;
        if (rm) {
          pb.x = sess.ballX;
          pb.y = sess.ballY;
          pb.vx = 0;
          pb.vy = 0;
        } else {
          pb.vx = (sess.ballX - pb.x) * 4.2;
          pb.vy = (sess.ballY - pb.y) * 4.2;
        }
      }

      if (!rm && !isPaused) {
        // Magnus lateral spin curve
        if (Math.abs(pb.spin) > 0.02) {
          const ax = -pb.vy * pb.spin * 0.55;
          const ay = pb.vx * pb.spin * 0.55;
          pb.vx += ax * dt;
          pb.vy += ay * dt;
          pb.spin *= Math.pow(0.32, dt);
        }

        pb.x += pb.vx * dt;
        pb.y += pb.vy * dt;

        // Vertical gravity & turf bounce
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
        if (pb.activeKind !== 'goal_net' && distToTarget < 1.8) {
          pb.vx *= Math.pow(0.05, dt);
          pb.vy *= Math.pow(0.05, dt);
        } else if (pb.z <= 0.05) {
          pb.vx *= Math.pow(0.38, dt);
          pb.vy *= Math.pow(0.38, dt);
        }

        // Goal net mesh collision & goalpost ricochet
        if (pb.x >= 93.8 && pb.y >= 39.5 && pb.y <= 60.5) {
          pb.netFlexRight = Math.max(pb.netFlexRight, Math.min(8, Math.hypot(pb.vx, pb.vy) * 0.11 + 3));
          pb.vx *= Math.pow(0.02, dt);
          pb.vy *= Math.pow(0.02, dt);
          pb.x = Math.min(97.2, pb.x);
        } else if (pb.x <= 6.2 && pb.y >= 39.5 && pb.y <= 60.5) {
          pb.netFlexLeft = Math.max(pb.netFlexLeft, Math.min(8, Math.hypot(pb.vx, pb.vy) * 0.11 + 3));
          pb.vx *= Math.pow(0.02, dt);
          pb.vy *= Math.pow(0.02, dt);
          pb.x = Math.max(2.8, pb.x);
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
        pb.shakePower = Math.max(0, pb.shakePower - rawDt * 10);

        const speed2d = Math.hypot(pb.vx, pb.vy);
        pb.rollAngle += speed2d * dt * 0.72;
        if (speed2d > 22 || pb.z > 2) {
          pb.trail.push({ x: pb.x, y: pb.y, z: pb.z });
          if (pb.trail.length > 9) pb.trail.shift();
        } else if (pb.trail.length > 0) {
          pb.trail.shift();
        }
      }

      // Smooth frame-rate-independent interpolation for all 22 entities + referee
      const pMap = posMapRef.current;
      const entityAlpha = rm
        ? 1
        : isPaused
          ? 0
          : 1 - Math.exp(-8.5 * rawDt * (sess.phase === 'highlight' ? 0.18 : 1));
      for (const ent of sess.entities) {
        const cur = pMap.get(ent.id);
        if (!cur) {
          pMap.set(ent.id, { x: ent.x, y: ent.y, vx: 0, vy: 0 });
        } else if (entityAlpha > 0) {
          const nx = cur.x + (ent.x - cur.x) * entityAlpha;
          const ny = cur.y + (ent.y - cur.y) * entityAlpha;
          cur.vx = (nx - cur.x) / Math.max(0.004, rawDt);
          cur.vy = (ny - cur.y) / Math.max(0.004, rawDt);
          cur.x = nx;
          cur.y = ny;
        }
      }

      // Tether ball gently ahead of carrier's footsteps during active dribbling
      if (!rm && !isPaused && pb.activeKind === 'dribble' && sess.phase === 'playing') {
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

      // Update turf/spark particles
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
      }

      // Referee mirrors play from an unobstructed midfield/trailing offset
      const rp = refPosRef.current;
      const targetRefX = Math.min(82, Math.max(18, pb.x - 10));
      const targetRefY = Math.min(82, Math.max(18, pb.y + (pb.y > 50 ? -15 : 15)));
      const refAlpha = rm ? 1 : isPaused ? 0 : 1 - Math.exp(-4.5 * rawDt);
      rp.x += (targetRefX - rp.x) * refAlpha;
      rp.y += (targetRefY - rp.y) * refAlpha;

      // Apply subtle camera shake on goal impact or post hit
      ctx.save();
      if (!rm && pb.shakePower > 0.1 && !isPaused) {
        const sx = Math.round((Math.random() - 0.5) * pb.shakePower * 2);
        const sy = Math.round((Math.random() - 0.5) * pb.shakePower * 2);
        ctx.translate(sx, sy);
      }

      // 1. Vibrant Stadium Stands & Animated Cheering Crowds
      ctx.fillStyle = tier === 0 ? '#241b12' : '#0b1834';
      ctx.fillRect(0, 0, W, H);

      if (tier === 0) {
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(18, 25, W - 36, 4);
        ctx.fillRect(18, H - 29, W - 36, 4);
        ctx.fillStyle = '#7c5838';
        for (let fx = 18; fx < W - 18; fx += 26) {
          ctx.fillRect(fx, 23, 3, 8);
          ctx.fillRect(fx, H - 31, 3, 8);
        }
        for (let sx = 30; sx < W - 30; sx += 26) {
          const wave = rm
            ? 0
            : isGoalCelebration
              ? Math.round(Math.abs(Math.sin(t * 11 + sx)) * -4)
              : Math.round(Math.sin(t * 4 + sx) * 1.2);
          ctx.fillStyle = sx % 52 === 0 ? sess.homeClub.primaryColor : sess.homeClub.accentColor;
          ctx.fillRect(sx, 11 + wave, 6, 8);
          ctx.fillStyle = '#f9cba1';
          ctx.fillRect(sx + 1, 6 + wave, 4, 4);
          if (!rm && (sx % 52 === 0 || isGoalCelebration)) {
            ctx.fillStyle = sess.homeClub.secondaryColor;
            ctx.fillRect(sx + 6, 7 + wave + (Math.floor(t * 6) % 2), 3, 2);
          }
        }
      } else {
        ctx.fillStyle = '#122244';
        ctx.fillRect(0, 0, W, 27);
        ctx.fillRect(0, H - 27, W, 27);
        const rows = tier === 1 ? 3 : 2;
        for (let r = 0; r < rows; r++) {
          for (let sx = 6; sx < W - 6; sx += 8) {
            const cheerBoost = isGoalCelebration ? 11 : 4;
            const bounce = rm
              ? 0
              : Math.round(Math.sin(t * cheerBoost + sx * 0.35 + r * 1.4) * (isGoalCelebration ? 2.4 : 0.9));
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
            ctx.fillStyle = topShirt;
            ctx.fillRect(sx, 4 + r * 7 + bounce, 6, 5);
            ctx.fillStyle = botShirt;
            ctx.fillRect(sx, H - 10 - r * 7 + bounce, 6, 5);

            if (!rm && (isGoalCelebration || sx % 48 === 0)) {
              const flagY = 2 + r * 7 + bounce - (Math.floor(t * 7 + sx) % 2);
              ctx.fillStyle = sx % 2 === 0 ? sess.homeClub.accentColor : '#fef08a';
              ctx.fillRect(sx + 1, flagY, 3, 2);
            }
          }
        }

        // Animated Scrolling Pitch-Side LED Sponsor Boards
        ctx.fillStyle = '#070f21';
        ctx.fillRect(px - 4, 27, pw + 8, 6);
        ctx.fillRect(px - 4, H - 33, pw + 8, 6);
        const ledOffset = rm ? 0 : Math.floor(t * 36) % 64;
        for (let ax = px - 4; ax < px + pw + 4; ax += 34) {
          const idx = Math.floor((ax + ledOffset) / 34) % 3;
          ctx.fillStyle = isGoalCelebration
            ? Math.floor(t * 10) % 2 === 0
              ? '#facc15'
              : '#10b981'
            : idx === 0
              ? sess.homeClub.accentColor
              : idx === 1
                ? '#38bdf8'
                : '#10b981';
          ctx.fillRect(ax + 4, 28, 24, 4);
          ctx.fillRect(ax + 4, H - 32, 24, 4);
        }
      }

      // 2. Lush Mowed Emerald Turf Stripes & Hue-Shifted Grass
      const stripeCount = 14;
      const stripeW = pw / stripeCount;
      const turfA = tier === 0 ? '#3b7333' : sess.weather === 'snow' ? '#2f6e5c' : '#14874a';
      const turfB = tier === 0 ? '#46843d' : sess.weather === 'snow' ? '#387e6a' : '#199b56';

      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? turfA : turfB;
        ctx.fillRect(Math.floor(px + i * stripeW), py, Math.ceil(stripeW), ph);
      }

      if (tier === 0) {
        ctx.fillStyle = 'rgba(154, 102, 56, 0.45)';
        ctx.fillRect(px + 8, py + ph / 2 - 28, 32, 56);
        ctx.fillRect(px + pw - 40, py + ph / 2 - 28, 32, 56);
        ctx.fillRect(px + pw / 2 - 20, py + ph / 2 - 16, 40, 32);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      for (let gx = px + 6; gx < px + pw - 4; gx += 16) {
        for (let gy = py + 6; gy < py + ph - 4; gy += 16) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }

      // 3. Crisp Chalk Pitch Markings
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

      // Penalty spots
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
        // 3D roof slant perspective
        const slant = 4;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(drawX, gy - slant, drawW, gh + slant);

        // Net mesh with dynamic wave offset
        ctx.fillStyle = 'rgba(248, 250, 252, 0.32)';
        for (let nx = drawX + 2; nx < drawX + drawW; nx += 4) {
          const localWave = rm ? 0 : Math.round(Math.sin(t * 24 + nx * 0.5) * waveAmp * 0.3);
          ctx.fillRect(nx, gy - slant + localWave, 1, gh + slant);
        }
        for (let ny = gy - slant + 2; ny < gy + gh; ny += 4) {
          const localWave = rm ? 0 : Math.round(Math.cos(t * 22 + ny * 0.4) * waveAmp * 0.4);
          ctx.fillRect(drawX + (isLeft ? -localWave : 0), ny, drawW + Math.abs(localWave), 1);
        }

        // 3D angled stanchions & bright goal frame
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
        // Goalposts circular/pixel caps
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

      // Kick Impulse Ring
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

      // 4. Tactical Slow-Motion Highlight Spotlight & Directional Preview Lanes
      const userEnt = sess.entities.find((e) => e.isUser);
      if (sess.phase === 'highlight' && sess.activeHighlight && userEnt) {
        const up = pMap.get(userEnt.id) ?? { x: userEnt.x, y: userEnt.y, vx: 0, vy: 0 };
        const ux = Math.round(px + (up.x / 100) * pw);
        const uy = Math.round(py + (up.y / 100) * ph);

        // Soft focus spotlight vignette emphasizing active zone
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
          ctx.strokeStyle = isHot ? '#fde047' : 'rgba(125, 211, 252, 0.5)';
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

          // Directional arrowhead / target ring
          ctx.fillStyle = isHot ? '#fde047' : 'rgba(125, 211, 252, 0.72)';
          ctx.fillRect(x2 - 3, y2 - 3, 6, 6);
          if (isHot) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x2 - 5, y2 - 5, 10, 10);
          }
          ctx.restore();
        };

        for (const opt of sess.activeHighlight.options) {
          const isHot = hovAction === opt.action;
          const act = opt.action;
          if (act === 'finesse_shot' || act === 'knuckle_free_kick') {
            drawCueLane(ux, uy, attackGoalX, up.y > 50 ? goalTopY : goalBotY, -24, isHot, false);
          } else if (act === 'power_shot' || act === 'long_strike' || act === 'first_time_volley') {
            drawCueLane(ux, uy, attackGoalX, goalMidY, 0, isHot, false);
          } else if (act === 'chip_shot') {
            drawCueLane(ux, uy, attackGoalX, goalMidY, -44, isHot, true);
          } else if (act === 'layoff_pass' || act === 'through_ball' || act === 'switch_flank') {
            const passX = Math.round(
              px + ((Math.min(90, Math.max(10, up.x + (sess.isHomeUser ? 16 : -16)))) / 100) * pw,
            );
            const passY = Math.round(
              py + ((act === 'switch_flank' ? (up.y < 50 ? 78 : 22) : up.y + (up.y < 50 ? 14 : -14)) / 100) * ph,
            );
            drawCueLane(ux, uy, passX, passY, act === 'switch_flank' ? -18 : 0, isHot, true);
          } else if (act === 'skill_dribble' || act === 'draw_foul' || act === 'high_press') {
            const dribX = Math.round(
              px + ((Math.min(90, Math.max(10, up.x + (sess.isHomeUser ? 10 : -10)))) / 100) * pw,
            );
            drawCueLane(ux, uy, dribX, uy, 14, isHot, true);
          } else if (
            act === 'gk_dive_left' ||
            act === 'gk_dive_right' ||
            act === 'gk_rush_out' ||
            act === 'gk_reflex_parry'
          ) {
            const dy =
              act === 'gk_dive_left'
                ? goalTopY
                : act === 'gk_dive_right'
                  ? goalBotY
                  : goalMidY;
            const dx =
              act === 'gk_rush_out'
                ? ux + (sess.isHomeUser ? 28 : -28)
                : defendGoalX + (sess.isHomeUser ? 8 : -8);
            drawCueLane(ux, uy, dx, dy, 0, isHot, false);
          } else {
            // Defensive options
            const clrX = Math.round(
              px + ((Math.min(88, Math.max(12, up.x + (sess.isHomeUser ? 14 : -14)))) / 100) * pw,
            );
            const clrY = Math.round(py + ((up.y < 50 ? 28 : 72) / 100) * ph);
            drawCueLane(ux, uy, clrX, clrY, act === 'aerial_clear' ? -22 : 0, isHot, act === 'tactical_foul');
          }
        }
      } else if (userEnt) {
        // Subtle open-play teammate option & sprint line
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
        SKIN_PALETTES[(pl.appearance.skinTone ?? 0) % SKIN_PALETTES.length]!.base;
      const userHair =
        HAIR_PALETTES[(pl.appearance.hairColor ?? 0) % HAIR_PALETTES.length]!.base;
      const userKitStyle = pl.appearance.kitStyle ?? 0;

      for (const item of drawList) {
        if (item.kind === 'referee') {
          const rx = Math.round(px + (rp.x / 100) * pw);
          const ry = Math.round(py + (rp.y / 100) * ph);
          const refWalk = rm ? 0 : Math.floor(t * 9) % 4;
          const refLeg = refWalk === 1 ? 1 : refWalk === 3 ? -1 : 0;
          const sig = sess.refereeSignal ?? 'none';

          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.fillRect(rx - 5, ry + 6, 10, 3);

          ctx.fillStyle = '#090e1c';
          ctx.fillRect(rx - 5, ry - 6, 10, 11);
          ctx.fillRect(rx - 4, ry - 12, 8, 7);

          ctx.fillStyle = '#1e293b';
          ctx.fillRect(rx - 4, ry - 5, 8, 8);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(rx - 2, ry - 5, 4, 2);

          ctx.fillStyle = '#f9cba1';
          if (sig === 'yellow' || sig === 'red') {
            ctx.fillRect(rx + 4, ry - 12, 2, 7);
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
          ctx.fillRect(rx - 3, ry - 10, 6, 5);
          ctx.fillStyle = '#334155';
          ctx.fillRect(rx - 3, ry - 11, 6, 2);

          ctx.fillStyle = '#020617';
          ctx.fillRect(rx - 3 + refLeg, ry + 3, 2, 3);
          ctx.fillRect(rx + 1 - refLeg, ry + 3, 2, 3);
          continue;
        }

        const ent = item.ent;
        const cur = pMap.get(ent.id) ?? { x: ent.x, y: ent.y, vx: 0, vy: 0 };
        const ex = Math.round(px + (cur.x / 100) * pw);
        const ey = Math.round(py + (cur.y / 100) * ph);
        const isHome = ent.team === 'home';
        const speed = Math.hypot(cur.vx, cur.vy);
        const hx = ent.headingX ?? ent.facing ?? (isHome ? 1 : -1);
        const hy = ent.headingY ?? 0;
        const facing = hx >= 0 ? 1 : -1;
        const actionState = ent.actionState ?? (speed > 2 ? 'run' : 'idle');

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

        // Pulsing Controlled Player Tactical Ring, Stamina Arc, Spotlight & Role Label
        if (ent.isUser) {
          const pulse = rm ? 12 : 11 + Math.sin(t * 7) * 1.6;
          ctx.strokeStyle =
            sess.phase === 'highlight' ? '#fde047' : 'rgba(253, 224, 71, 0.92)';
          ctx.lineWidth = sess.phase === 'highlight' ? 2.5 : 2;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 7, pulse, pulse * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();

          const stamFrac = Math.max(0.05, Math.min(1, sess.playerStamina / 100));
          ctx.strokeStyle =
            sess.playerStamina > 50 ? '#34d399' : sess.playerStamina > 25 ? '#fbbf24' : '#fb7185';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(
            ex,
            ey + 7,
            pulse + 3.5,
            (pulse + 3.5) * 0.5,
            0,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * stamFrac,
          );
          ctx.stroke();

          const chevBob = rm ? 0 : Math.round(Math.sin(t * 8) * 1.5);
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 4, ey - 22 + chevBob, 8, 5);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ex - 3, ey - 21 + chevBob, 6, 2);
          ctx.fillRect(ex - 1, ey - 19 + chevBob, 2, 2);

          // Crisp Role Pill Under User Feet
          ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
          ctx.fillRect(ex - 12, ey + 13, 24, 9);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 7px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(pl.primaryRole, ex, ey + 18);
        }

        // Ground shadow (always pinned to turf)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(ex - 6, ey + 5, 12, 3);

        if (actionState === 'slide') {
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 8, ey - 1, 16, 7);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 6, ey, 9, 5);
          ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
          ctx.fillRect(ex - facing * 6, ey - 5, 6, 5);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex + facing * 3, ey + 2, 5, 3);
          continue;
        }

        if (actionState === 'dive') {
          const diveDir = pb.y < 50 ? -1 : 1;
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 9, ey - 3 + diveDir * 2, 18, 8);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 7, ey - 2 + diveDir * 2, 13, 6);
          ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
          ctx.fillRect(ex - 3, ey - 6 + diveDir * 2, 6, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex + (isHome ? 6 : -11), ey - 3 + diveDir * 2, 5, 4);
          continue;
        }

        // Expressive multi-frame stride, kick wind-up, crouch, catch, and header leap
        const strideFreq = speed > 14 ? 14 : speed > 4 ? 10 : 6;
        const strideFrame = rm ? 0 : Math.floor(t * strideFreq + ent.shirtNumber) % 4;
        const isMoving = speed > 2 || actionState === 'run' || actionState === 'dribble';
        const legOffset = isMoving
          ? strideFrame === 1
            ? 2
            : strideFrame === 3
              ? -2
              : 0
          : 0;
        const jumpOffset = rm
          ? 0
          : actionState === 'celebrate'
            ? Math.round(Math.abs(Math.sin(t * 10 + ent.shirtNumber)) * -6)
            : actionState === 'header'
              ? -6
              : actionState === 'crouch'
                ? 2
                : 0;
        const pySprite = ey + jumpOffset;
        const leanX = Math.round(hx * 1);

        // 1px Dark Outline around torso & head
        ctx.fillStyle = '#090e1c';
        ctx.fillRect(ex - 6 + leanX, pySprite - 6, 12, 11);
        ctx.fillRect(ex - 5 + leanX, pySprite - 13, 10, 8);

        // Animated Arms (celebrate / catch / crouch / kick / stride swing)
        ctx.fillStyle = ent.role === 'GK' ? '#ffffff' : ent.isUser ? userSkin : '#f9cba1';
        if (actionState === 'celebrate' || actionState === 'header') {
          ctx.fillRect(ex - 7, pySprite - 10, 2, 5);
          ctx.fillRect(ex + 5, pySprite - 10, 2, 5);
        } else if (actionState === 'catch') {
          ctx.fillRect(ex + facing * 4, pySprite - 6, 3, 4);
          ctx.fillRect(ex + facing * 4, pySprite - 2, 3, 3);
        } else if (actionState === 'crouch') {
          ctx.fillRect(ex - 7, pySprite - 4, 3, 4);
          ctx.fillRect(ex + 4, pySprite - 4, 3, 4);
        } else if (actionState === 'kick' || actionState === 'shoot' || actionState === 'pass') {
          ctx.fillRect(ex - facing * 7, pySprite - 7, 2, 5);
          ctx.fillRect(ex + facing * 5, pySprite - 4, 2, 4);
        } else {
          ctx.fillRect(ex - 7, pySprite - 4 + (legOffset > 0 ? 1 : 0), 2, 4);
          ctx.fillRect(ex + 5, pySprite - 4 + (legOffset < 0 ? 1 : 0), 2, 4);
        }

        // Pixel Jersey + Kit Pattern + Shorts
        ctx.fillStyle = shirtColor;
        ctx.fillRect(ex - 5 + leanX, pySprite - 5, 10, 6);
        ctx.fillStyle = trimColor;
        if (ent.isUser && userKitStyle === 1) {
          ctx.fillRect(ex - 1 + leanX, pySprite - 5, 2, 6);
        } else if (ent.isUser && userKitStyle === 2) {
          ctx.fillRect(ex + leanX, pySprite - 5, 5, 6);
        } else {
          ctx.fillRect(ex - 3 + leanX, pySprite - 5, 6, 2);
        }
        // Shorts
        ctx.fillStyle = isHome ? '#f8fafc' : '#1e293b';
        ctx.fillRect(ex - 4 + leanX, pySprite + 1, 8, 3);

        if (ent.isUser && (pl.contract.squadRole === 'captain' || pl.appearance.accessory === 2)) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(ex - 5 + leanX, pySprite - 3, 2, 2);
        }

        // Head & 8-Direction Hair / Eyes
        ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
        ctx.fillRect(ex - 4 + leanX, pySprite - 11, 8, 6);
        ctx.fillStyle = ent.isUser ? userHair : '#1e293b';
        ctx.fillRect(ex - 4 + leanX, pySprite - 12, 8, 2);
        // Back of head hair shift depending on vertical/horizontal heading
        if (hy < -0.5) {
          ctx.fillRect(ex - 4 + leanX, pySprite - 10, 8, 4);
        } else {
          ctx.fillRect(facing > 0 ? ex - 4 + leanX : ex + 2 + leanX, pySprite - 10, 2, 3);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(facing > 0 ? ex + 1 + leanX : ex - 2 + leanX, pySprite - 9, 1, 1);
        }

        if (ent.isUser && pl.appearance.accessory === 1) {
          ctx.fillStyle = sess.homeClub.accentColor;
          ctx.fillRect(ex - 4 + leanX, pySprite - 10, 8, 1);
        }

        // Animated Pixel Boots (Kick Follow-Through / Stride / Control)
        ctx.fillStyle = '#0f172a';
        if (actionState === 'kick' || actionState === 'shoot' || actionState === 'pass') {
          ctx.fillRect(ex - 3, pySprite + 4, 3, 3);
          ctx.fillRect(ex + facing * 3, pySprite + 2, 4, 3);
        } else if (actionState === 'crouch') {
          ctx.fillRect(ex - 5, pySprite + 3, 3, 3);
          ctx.fillRect(ex + 2, pySprite + 3, 3, 3);
        } else {
          ctx.fillRect(ex - 4 + legOffset, pySprite + 4, 3, 3);
          ctx.fillRect(ex + 1 - legOffset, pySprite + 4, 3, 3);
        }
      }

      // 6. Real-Time Physical Football & Parabolic Altitude Shadow
      const bx = Math.round(px + (pb.x / 100) * pw);
      const by = Math.round(py + (pb.y / 100) * ph);
      const ballPixelLift = Math.min(30, pb.z * 2.1);

      if (!rm && pb.trail.length > 1) {
        for (let i = 0; i < pb.trail.length; i++) {
          const pt = pb.trail[i]!;
          const frac = (i + 1) / pb.trail.length;
          const tx = Math.round(px + (pt.x / 100) * pw);
          const ty = Math.round(py + (pt.y / 100) * ph - Math.min(30, pt.z * 2.1));
          ctx.fillStyle =
            pb.activeKind === 'goal_net' || pb.activeKind === 'shot_power'
              ? `rgba(250, 204, 21, ${frac * 0.42})`
              : pb.activeKind === 'shot_finesse'
                ? `rgba(56, 189, 248, ${frac * 0.4})`
                : `rgba(248, 250, 252, ${frac * 0.3})`;
          const sz = Math.max(2, Math.round(frac * 4));
          ctx.fillRect(tx - Math.floor(sz / 2), ty - Math.floor(sz / 2), sz, sz);
        }
      }

      // Ground shadow shrinks smoothly with altitude pb.z
      const shadowScale = Math.max(0.4, 1 - ballPixelLift / 40);
      const sw = Math.round(9 * shadowScale);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(bx - Math.floor(sw / 2), by + 3, sw, 3);

      // Football sprite elevated by ballPixelLift with rotating pentagon pattern
      const ballDrawY = Math.round(by - ballPixelLift);
      ctx.fillStyle = '#090e1c';
      ctx.fillRect(bx - 4, ballDrawY - 4, 9, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 3, ballDrawY - 3, 7, 7);
      ctx.fillStyle = '#0f172a';
      const seamShift = Math.round(Math.cos(pb.rollAngle) * 1.5);
      ctx.fillRect(bx - 1 + seamShift, ballDrawY - 1, 2, 2);
      ctx.fillRect(bx - 2, ballDrawY - 3, 1, 1);
      ctx.fillRect(bx + 2, ballDrawY + 2, 1, 1);

      // 7. Dynamic Weather Particles & Stadium Floodlight Cones
      if (sess.weather === 'night' || tier === 1) {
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
        ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
        for (let i = 0; i < 52; i++) {
          const rx = ((i * 53 + Math.floor(t * 210)) % (W - 12)) + 6;
          const ry = ((i * 37 + Math.floor(t * 360)) % (H - 16)) + 6;
          ctx.fillRect(rx, ry, 2, 8);
          if (i % 7 === 0) {
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(rx - 2, ry + 8, 4, 2);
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

      // 8. Dramatic Broadcast Goal Banner, Referee Card Popup & Pause Indicator
      if (isPaused) {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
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
        ctx.fillRect(W / 2 - 144, 38, 288, 34);
        ctx.strokeStyle = isGoal ? '#fde047' : isCard ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 144, 38, 288, 34);

        if (isCard) {
          const isRed = sess.redCarded;
          ctx.fillStyle = isRed ? '#ef4444' : '#facc15';
          ctx.fillRect(W / 2 - 132, 46, 12, 18);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(W / 2 - 132, 46, 12, 18);
        }

        ctx.fillStyle = isGoal ? '#fef08a' : '#ffffff';
        ctx.font = 'bold 15px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, W / 2 + (isCard ? 6 : 0), 55);
      }

      ctx.restore();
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
