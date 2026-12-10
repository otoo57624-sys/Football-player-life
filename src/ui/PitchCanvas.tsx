import { useEffect, useRef } from 'react';
import { HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type { BallEventKind, Language, MatchSession, PlayerState } from '../engine/types';
import { usePixelFx } from './PixelFx';

type PitchCanvasProps = {
  session: MatchSession;
  player: PlayerState;
  language: Language;
};

type LerpedPos = {
  x: number;
  y: number;
  vx: number;
  vy: number;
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
  trail: { x: number; y: number; z: number }[];
};

const GRAVITY = 56;

export function PitchCanvas({ session, player, language }: PitchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { reducedMotion } = usePixelFx();

  const latestRef = useRef({ session, player, language, reducedMotion });
  latestRef.current = { session, player, language, reducedMotion };

  const lastMsRef = useRef<number>(0);
  const posMapRef = useRef<Map<string, LerpedPos>>(new Map());
  const refPosRef = useRef<{ x: number; y: number }>({ x: 50, y: 40 });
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
    trail: [],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 576;
    const H = 336;
    const px = 28;
    const py = 32;
    const pw = W - 56;
    const ph = H - 64;

    let rafId = 0;

    const renderFrame = (nowMs: number) => {
      const { session: sess, player: pl, language: lang, reducedMotion: rm } = latestRef.current;
      ctx.imageSmoothingEnabled = false;

      const rawDt =
        lastMsRef.current > 0
          ? Math.min(0.05, Math.max(0.001, (nowMs - lastMsRef.current) / 1000))
          : 1 / 60;
      lastMsRef.current = nowMs;

      // Slow-motion anticipation while highlight decision modal is active
      const timeScale = rm ? 1 : sess.phase === 'highlight' ? 0.14 : 1;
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

        if (rm || netPhys.kind === 'kickoff') {
          pb.x = netPhys.targetX;
          pb.y = netPhys.targetY;
          pb.z = 0;
          pb.vx = 0;
          pb.vy = 0;
          pb.vz = 0;
          pb.spin = 0;
          pb.trail = [];
        } else {
          const dur = Math.max(0.18, netPhys.durationSec);
          pb.vx = (netPhys.targetX - pb.x) / dur;
          pb.vy = (netPhys.targetY - pb.y) / dur;
          pb.vz = netPhys.vz;
          pb.spin = netPhys.spin;
          if (netPhys.kind !== 'dribble') {
            pb.kickFlash = 0.24;
            pb.kickX = pb.x;
            pb.kickY = pb.y;
          }
        }
      } else if (!netPhys) {
        // Fallback compatibility for legacy saved match sessions without ballPhysics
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

      if (!rm) {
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
          pb.netFlexRight = Math.max(pb.netFlexRight, Math.min(7, Math.hypot(pb.vx, pb.vy) * 0.1 + 2.5));
          pb.vx *= Math.pow(0.02, dt);
          pb.vy *= Math.pow(0.02, dt);
          pb.x = Math.min(97.2, pb.x);
        } else if (pb.x <= 6.2 && pb.y >= 39.5 && pb.y <= 60.5) {
          pb.netFlexLeft = Math.max(pb.netFlexLeft, Math.min(7, Math.hypot(pb.vx, pb.vy) * 0.1 + 2.5));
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
          // Keep ball inside stadium perimeter
          pb.x = Math.min(98, Math.max(2, pb.x));
          pb.y = Math.min(96, Math.max(4, pb.y));
        }

        pb.netFlexLeft *= Math.pow(0.08, dt);
        pb.netFlexRight *= Math.pow(0.08, dt);
        pb.kickFlash = Math.max(0, pb.kickFlash - rawDt);

        const speed2d = Math.hypot(pb.vx, pb.vy);
        pb.rollAngle += speed2d * dt * 0.72;
        if (speed2d > 24 || pb.z > 2) {
          pb.trail.push({ x: pb.x, y: pb.y, z: pb.z });
          if (pb.trail.length > 8) pb.trail.shift();
        } else if (pb.trail.length > 0) {
          pb.trail.shift();
        }
      }

      // Smooth frame-rate-independent interpolation for all 22 entities + referee
      const pMap = posMapRef.current;
      const entityAlpha = rm ? 1 : 1 - Math.exp(-8.5 * rawDt * (sess.phase === 'highlight' ? 0.25 : 1));
      for (const ent of sess.entities) {
        const cur = pMap.get(ent.id);
        if (!cur) {
          pMap.set(ent.id, { x: ent.x, y: ent.y, vx: 0, vy: 0 });
        } else {
          const nx = cur.x + (ent.x - cur.x) * entityAlpha;
          const ny = cur.y + (ent.y - cur.y) * entityAlpha;
          cur.vx = (nx - cur.x) / Math.max(0.004, rawDt);
          cur.vy = (ny - cur.y) / Math.max(0.004, rawDt);
          cur.x = nx;
          cur.y = ny;
        }
      }

      // Referee mirrors play from an unobstructed midfield/trailing offset
      const rp = refPosRef.current;
      const targetRefX = Math.min(82, Math.max(18, pb.x - 10));
      const targetRefY = Math.min(82, Math.max(18, pb.y + (pb.y > 50 ? -15 : 15)));
      const refAlpha = rm ? 1 : 1 - Math.exp(-4.5 * rawDt);
      rp.x += (targetRefX - rp.x) * refAlpha;
      rp.y += (targetRefY - rp.y) * refAlpha;

      // 1. Vibrant Stadium Stands & Animated Cheering Crowds
      ctx.fillStyle = tier === 0 ? '#241b12' : '#0b1834';
      ctx.fillRect(0, 0, W, H);

      if (tier === 0) {
        ctx.fillStyle = '#5c4028';
        ctx.fillRect(16, 22, W - 32, 4);
        ctx.fillRect(16, H - 26, W - 32, 4);
        ctx.fillStyle = '#7c5838';
        for (let fx = 16; fx < W - 16; fx += 24) {
          ctx.fillRect(fx, 20, 3, 7);
          ctx.fillRect(fx, H - 27, 3, 7);
        }
        for (let sx = 28; sx < W - 28; sx += 24) {
          const wave = rm
            ? 0
            : isGoalCelebration
              ? Math.round(Math.abs(Math.sin(t * 11 + sx)) * -4)
              : Math.round(Math.sin(t * 4 + sx) * 1.2);
          ctx.fillStyle = sx % 48 === 0 ? sess.homeClub.primaryColor : sess.homeClub.accentColor;
          ctx.fillRect(sx, 10 + wave, 6, 7);
          ctx.fillStyle = '#f9cba1';
          ctx.fillRect(sx + 1, 5 + wave, 4, 4);
          if (!rm && (sx % 48 === 0 || isGoalCelebration)) {
            ctx.fillStyle = sess.homeClub.secondaryColor;
            ctx.fillRect(sx + 6, 6 + wave + (Math.floor(t * 6) % 2), 3, 2);
          }
        }
      } else {
        ctx.fillStyle = '#122244';
        ctx.fillRect(0, 0, W, 24);
        ctx.fillRect(0, H - 24, W, 24);
        const rows = tier === 1 ? 3 : 2;
        for (let r = 0; r < rows; r++) {
          for (let sx = 6; sx < W - 6; sx += 7) {
            const cheerBoost = isGoalCelebration ? 11 : 4;
            const bounce = rm
              ? 0
              : Math.round(Math.sin(t * cheerBoost + sx * 0.35 + r * 1.4) * (isGoalCelebration ? 2.4 : 0.9));
            const topShirt =
              sx % 14 === 0
                ? sess.homeClub.primaryColor
                : sx % 21 === 0
                  ? sess.homeClub.accentColor
                  : sess.homeClub.secondaryColor;
            const botShirt =
              sx % 14 === 0
                ? sess.awayClub.primaryColor
                : sx % 21 === 0
                  ? sess.awayClub.accentColor
                  : '#94a3b8';
            ctx.fillStyle = topShirt;
            ctx.fillRect(sx, 4 + r * 6 + bounce, 5, 5);
            ctx.fillStyle = botShirt;
            ctx.fillRect(sx, H - 9 - r * 6 + bounce, 5, 5);

            if (!rm && (isGoalCelebration || sx % 49 === 0)) {
              const flagY = 2 + r * 6 + bounce - (Math.floor(t * 7 + sx) % 2);
              ctx.fillStyle = sx % 2 === 0 ? sess.homeClub.accentColor : '#fef08a';
              ctx.fillRect(sx + 1, flagY, 3, 2);
            }
          }
        }

        // Animated Scrolling Pitch-Side LED Sponsor Boards
        ctx.fillStyle = '#070f21';
        ctx.fillRect(px - 4, 24, pw + 8, 5);
        ctx.fillRect(px - 4, H - 29, pw + 8, 5);
        const ledOffset = rm ? 0 : Math.floor(t * 36) % 64;
        for (let ax = px - 4; ax < px + pw + 4; ax += 32) {
          const idx = Math.floor((ax + ledOffset) / 32) % 3;
          ctx.fillStyle = isGoalCelebration
            ? Math.floor(t * 10) % 2 === 0
              ? '#facc15'
              : '#10b981'
            : idx === 0
              ? sess.homeClub.accentColor
              : idx === 1
                ? '#38bdf8'
                : '#10b981';
          ctx.fillRect(ax + 4, 25, 22, 3);
          ctx.fillRect(ax + 4, H - 28, 22, 3);
        }
      }

      // 2. Lush Mowed Emerald Turf Stripes & Hue-Shifted Grass
      const stripeCount = 14;
      const stripeW = pw / stripeCount;
      const turfA =
        tier === 0 ? '#3b7333' : sess.weather === 'snow' ? '#2f6e5c' : '#14874a';
      const turfB =
        tier === 0 ? '#46843d' : sess.weather === 'snow' ? '#387e6a' : '#199b56';

      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? turfA : turfB;
        ctx.fillRect(Math.floor(px + i * stripeW), py, Math.ceil(stripeW), ph);
      }

      if (tier === 0) {
        ctx.fillStyle = 'rgba(154, 102, 56, 0.45)';
        ctx.fillRect(px + 8, py + ph / 2 - 26, 30, 52);
        ctx.fillRect(px + pw - 38, py + ph / 2 - 26, 30, 52);
        ctx.fillRect(px + pw / 2 - 18, py + ph / 2 - 14, 36, 28);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      for (let gx = px + 6; gx < px + pw - 4; gx += 14) {
        for (let gy = py + 6; gy < py + ph - 4; gy += 14) {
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
      ctx.arc(px + pw / 2, py + ph / 2, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + pw / 2 - 2, py + ph / 2 - 2, 4, 4);

      const boxW = 58;
      const boxH = 132;
      const boxY = py + (ph - boxH) / 2;
      ctx.strokeRect(px, boxY, boxW, boxH);
      ctx.strokeRect(px + pw - boxW, boxY, boxW, boxH);
      const sixW = 22;
      const sixH = 68;
      const sixY = py + (ph - sixH) / 2;
      ctx.strokeRect(px, sixY, sixW, sixH);
      ctx.strokeRect(px + pw - sixW, sixY, sixW, sixH);

      // Dynamic Goal Nets with Shot Ripple Flex
      const drawGoalNet = (gx: number, gy: number, gw: number, gh: number, flex: number, isLeft: boolean) => {
        const bulge = rm ? 0 : Math.round(flex * (0.7 + 0.3 * Math.sin(t * 28)));
        const drawX = isLeft ? gx - bulge : gx;
        const drawW = gw + bulge;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
        ctx.fillRect(drawX, gy, drawW, gh);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.28)';
        for (let nx = drawX + 2; nx < drawX + drawW; nx += 4) {
          ctx.fillRect(nx, gy, 1, gh);
        }
        for (let ny = gy + 2; ny < gy + gh; ny += 4) {
          ctx.fillRect(drawX, ny, drawW, 1);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(drawX, gy, drawW, gh);
      };
      drawGoalNet(px - 12, py + ph / 2 - 28, 12, 56, pb.netFlexLeft, true);
      drawGoalNet(px + pw, py + ph / 2 - 28, 12, 56, pb.netFlexRight, false);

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
        ctx.fillRect(cx, cy - 6, 2, 7);
        ctx.fillStyle = sess.homeClub.accentColor;
        ctx.fillRect(cx + 2, cy - 6 + flutter, 5, 3);
      }

      // Kick Impulse Ring
      if (!rm && pb.kickFlash > 0) {
        const kx = Math.round(px + (pb.kickX / 100) * pw);
        const ky = Math.round(py + (pb.kickY / 100) * ph);
        const progress = 1 - pb.kickFlash / 0.24;
        ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - progress) * 0.7})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(kx, ky + 3, 4 + progress * 10, (4 + progress * 10) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Controlled Player Pass/Sprint Option Lines (behind sprites)
      const userEnt = sess.entities.find((e) => e.isUser);
      if (userEnt) {
        const up = pMap.get(userEnt.id) ?? { x: userEnt.x, y: userEnt.y, vx: 0, vy: 0 };
        const ux = Math.round(px + (up.x / 100) * pw);
        const uy = Math.round(py + (up.y / 100) * ph);

        const tx = Math.round(px + (userEnt.targetX / 100) * pw);
        const ty = Math.round(py + (userEnt.targetY / 100) * ph);
        if (Math.hypot(tx - ux, ty - uy) > 10) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(ux, uy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        let nearestMate: { x: number; y: number } | null = null;
        let bestD = Infinity;
        for (const mate of sess.entities) {
          if (mate.isUser || mate.team !== userEnt.team || mate.role === 'GK') continue;
          const mp = pMap.get(mate.id) ?? mate;
          const d = Math.hypot(mp.x - up.x, mp.y - up.y);
          if (d < bestD) {
            bestD = d;
            nearestMate = mp;
          }
        }
        if (nearestMate && bestD < 28) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(ux, uy);
          ctx.lineTo(
            Math.round(px + (nearestMate.x / 100) * pw),
            Math.round(py + (nearestMate.y / 100) * ph),
          );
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

          // Referee shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
          ctx.fillRect(rx - 5, ry + 5, 10, 3);

          // Referee outline & neon-trimmed black kit
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(rx - 5, ry - 5, 10, 10);
          ctx.fillRect(rx - 4, ry - 11, 8, 7);

          ctx.fillStyle = '#1e293b';
          ctx.fillRect(rx - 4, ry - 4, 8, 7);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(rx - 2, ry - 4, 4, 2);

          // Referee arms & Card / Goal / Kickoff signal
          ctx.fillStyle = '#f9cba1';
          if (sig === 'yellow' || sig === 'red') {
            ctx.fillRect(rx + 4, ry - 11, 2, 7);
            ctx.fillStyle = sig === 'red' ? '#ef4444' : '#facc15';
            ctx.fillRect(rx + 4, ry - 15, 4, 5);
          } else if (sig === 'goal' || sig === 'kickoff') {
            ctx.fillRect(rx - 6, ry - 8, 2, 5);
            ctx.fillRect(rx + 4, ry - 6, 3, 2);
          } else {
            ctx.fillRect(rx - 5, ry - 3 + (refLeg > 0 ? 1 : 0), 2, 4);
            ctx.fillRect(rx + 3, ry - 3 + (refLeg < 0 ? 1 : 0), 2, 4);
          }

          // Head & hair
          ctx.fillStyle = '#f9cba1';
          ctx.fillRect(rx - 3, ry - 9, 6, 5);
          ctx.fillStyle = '#334155';
          ctx.fillRect(rx - 3, ry - 10, 6, 2);

          // Boots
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
        const facing = ent.facing ?? (isHome ? 1 : -1);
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

        // Pulsing Controlled Player Tactical Ring & Stamina Arc
        if (ent.isUser) {
          const pulse = rm ? 11 : 10 + Math.sin(t * 7) * 1.6;
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(ex, ey + 6, pulse, pulse * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();

          const stamFrac = Math.max(0.05, Math.min(1, sess.playerStamina / 100));
          ctx.strokeStyle =
            sess.playerStamina > 50 ? '#34d399' : sess.playerStamina > 25 ? '#fbbf24' : '#fb7185';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(
            ex,
            ey + 6,
            pulse + 3,
            (pulse + 3) * 0.5,
            0,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * stamFrac,
          );
          ctx.stroke();

          const chevBob = rm ? 0 : Math.round(Math.sin(t * 8) * 1.5);
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 4, ey - 19 + chevBob, 8, 5);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ex - 3, ey - 18 + chevBob, 6, 2);
          ctx.fillRect(ex - 1, ey - 16 + chevBob, 2, 2);
        }

        // Ground shadow (always pinned to turf)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(ex - 5, ey + 5, 10, 3);

        if (actionState === 'slide') {
          if (!rm) {
            ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
            ctx.fillRect(ex - facing * 9, ey + 3, 4, 3);
            ctx.fillRect(ex - facing * 13, ey + 1, 3, 3);
            ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
            ctx.fillRect(ex - facing * 7, ey + 5, 3, 2);
          }
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 7, ey - 1, 14, 7);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 5, ey, 8, 5);
          ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
          ctx.fillRect(ex - facing * 5, ey - 5, 6, 5);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(ex + facing * 3, ey + 2, 4, 3);
          continue;
        }

        if (actionState === 'dive') {
          const diveDir = pb.y < 50 ? -1 : 1;
          ctx.fillStyle = '#090e1c';
          ctx.fillRect(ex - 8, ey - 3 + diveDir * 2, 16, 8);
          ctx.fillStyle = shirtColor;
          ctx.fillRect(ex - 6, ey - 2 + diveDir * 2, 12, 6);
          ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
          ctx.fillRect(ex - 3, ey - 6 + diveDir * 2, 6, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ex + (isHome ? 6 : -10), ey - 3 + diveDir * 2, 4, 4);
          continue;
        }

        // Running stride scaled dynamically to movement speed + header/celebrate vertical hop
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
            ? Math.round(Math.abs(Math.sin(t * 10 + ent.shirtNumber)) * -5)
            : actionState === 'header'
              ? -5
              : 0;
        const pySprite = ey + jumpOffset;

        // 1px Dark Outline around torso & head
        ctx.fillStyle = '#090e1c';
        ctx.fillRect(ex - 6, pySprite - 5, 12, 10);
        ctx.fillRect(ex - 5, pySprite - 11, 10, 7);

        // Animated Arms (celebrate / kick wind-up / stride swing)
        ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
        if (actionState === 'celebrate' || actionState === 'header') {
          ctx.fillRect(ex - 6, pySprite - 9, 2, 5);
          ctx.fillRect(ex + 4, pySprite - 9, 2, 5);
        } else if (actionState === 'kick' || actionState === 'shoot' || actionState === 'pass') {
          ctx.fillRect(ex - facing * 6, pySprite - 6, 2, 4);
          ctx.fillRect(ex + facing * 4, pySprite - 3, 2, 4);
        } else {
          ctx.fillRect(ex - 6, pySprite - 3 + (legOffset > 0 ? 1 : 0), 2, 4);
          ctx.fillRect(ex + 4, pySprite - 3 + (legOffset < 0 ? 1 : 0), 2, 4);
        }

        // Pixel Jersey + Kit Pattern + Trim
        ctx.fillStyle = shirtColor;
        ctx.fillRect(ex - 4, pySprite - 4, 8, 7);
        ctx.fillStyle = trimColor;
        if (ent.isUser && userKitStyle === 1) {
          ctx.fillRect(ex - 1, pySprite - 4, 2, 7);
        } else if (ent.isUser && userKitStyle === 2) {
          ctx.fillRect(ex, pySprite - 4, 4, 7);
        } else {
          ctx.fillRect(ex - 2, pySprite - 4, 4, 2);
        }

        if (ent.isUser && (pl.contract.squadRole === 'captain' || pl.appearance.accessory === 2)) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(ex - 4, pySprite - 2, 2, 2);
        }

        // Head & Hair
        ctx.fillStyle = ent.isUser ? userSkin : '#f9cba1';
        ctx.fillRect(ex - 4, pySprite - 9, 8, 5);
        ctx.fillStyle = ent.isUser ? userHair : '#1e293b';
        ctx.fillRect(ex - 4, pySprite - 10, 8, 2);
        ctx.fillRect(facing > 0 ? ex - 4 : ex + 2, pySprite - 9, 2, 3);
        if (ent.isUser && pl.appearance.accessory === 1) {
          ctx.fillStyle = sess.homeClub.accentColor;
          ctx.fillRect(ex - 4, pySprite - 8, 8, 1);
        }

        // Animated Pixel Boots (Kick Follow-Through / Stride / Control)
        ctx.fillStyle = '#0f172a';
        if (actionState === 'kick' || actionState === 'shoot' || actionState === 'pass') {
          ctx.fillRect(ex - 3, pySprite + 3, 3, 3);
          ctx.fillRect(ex + facing * 3, pySprite + 1, 3, 3);
        } else {
          ctx.fillRect(ex - 4 + legOffset, pySprite + 3, 3, 3);
          ctx.fillRect(ex + 1 - legOffset, pySprite + 3, 3, 3);
        }
      }

      // 6. Real-Time Physical Football & Parabolic Altitude Shadow
      const bx = Math.round(px + (pb.x / 100) * pw);
      const by = Math.round(py + (pb.y / 100) * ph);
      const ballPixelLift = Math.min(28, pb.z * 2.1);

      // Clean velocity comet trail only on high-speed shots/lofted balls
      if (!rm && pb.trail.length > 1) {
        for (let i = 0; i < pb.trail.length; i++) {
          const pt = pb.trail[i]!;
          const frac = (i + 1) / pb.trail.length;
          const tx = Math.round(px + (pt.x / 100) * pw);
          const ty = Math.round(py + (pt.y / 100) * ph - Math.min(28, pt.z * 2.1));
          ctx.fillStyle =
            pb.activeKind === 'goal_net' || pb.activeKind === 'shot_power'
              ? `rgba(250, 204, 21, ${frac * 0.38})`
              : pb.activeKind === 'shot_finesse'
                ? `rgba(56, 189, 248, ${frac * 0.36})`
                : `rgba(248, 250, 252, ${frac * 0.28})`;
          const sz = Math.max(2, Math.round(frac * 4));
          ctx.fillRect(tx - Math.floor(sz / 2), ty - Math.floor(sz / 2), sz, sz);
        }
      }

      // Ground shadow shrinks smoothly with altitude pb.z
      const shadowScale = Math.max(0.42, 1 - ballPixelLift / 38);
      const sw = Math.round(8 * shadowScale);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(bx - Math.floor(sw / 2), by + 3, sw, 3);

      // Football sprite elevated by ballPixelLift with rotating pentagon pattern
      const ballDrawY = Math.round(by - ballPixelLift);
      ctx.fillStyle = '#090e1c';
      ctx.fillRect(bx - 4, ballDrawY - 4, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 3, ballDrawY - 3, 6, 6);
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
        ctx.lineTo(190, 115);
        ctx.lineTo(105, 195);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(W, 0);
        ctx.lineTo(W - 190, 115);
        ctx.lineTo(W - 105, 195);
        ctx.closePath();
        ctx.fill();
      } else if (sess.weather === 'clear') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.06)';
        ctx.beginPath();
        ctx.moveTo(40, 0);
        ctx.lineTo(220, 0);
        ctx.lineTo(310, H);
        ctx.lineTo(110, H);
        ctx.closePath();
        ctx.fill();
      }

      if (!rm && sess.weather === 'rain') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
        for (let i = 0; i < 48; i++) {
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
        for (let i = 0; i < 40; i++) {
          const rx = ((i * 61 + Math.floor(t * 26 + Math.sin(t + i) * 14)) % (W - 12)) + 6;
          const ry = ((i * 43 + Math.floor(t * 48)) % (H - 12)) + 6;
          ctx.fillRect(rx, ry, 3, 3);
        }
      } else if (!rm && sess.weather === 'wind') {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
        for (let i = 0; i < 16; i++) {
          const rx = ((i * 71 + Math.floor(t * 260)) % (W - 40)) + 10;
          const ry = ((i * 41) % (H - 40)) + 20;
          ctx.fillRect(rx, ry, 18, 1);
        }
      }

      // 8. Dramatic Broadcast Goal Banner & Referee Card Graphic Popups
      if (sess.lastAnimation) {
        const anim = sess.lastAnimation;
        const label = lang === 'th' ? anim.bannerTh : anim.bannerEn;
        const isCard = anim.type === 'foul_card';
        const isGoal = anim.type === 'goal';

        ctx.fillStyle = isGoal
          ? 'rgba(6, 78, 59, 0.94)'
          : isCard
            ? 'rgba(127, 29, 29, 0.94)'
            : 'rgba(15, 23, 42, 0.92)';
        ctx.fillRect(W / 2 - 134, 34, 268, 34);
        ctx.strokeStyle = isGoal ? '#fde047' : isCard ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 134, 34, 268, 34);

        if (isCard) {
          const isRed = sess.redCarded;
          ctx.fillStyle = isRed ? '#ef4444' : '#facc15';
          ctx.fillRect(W / 2 - 122, 42, 12, 18);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(W / 2 - 122, 42, 12, 18);
        }

        ctx.fillStyle = isGoal ? '#fef08a' : '#ffffff';
        ctx.font = 'bold 15px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, W / 2 + (isCard ? 6 : 0), 51);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={576}
      height={336}
      className="w-full h-auto max-w-3xl mx-auto block border-2 border-sky-400/55 shadow-[0_0_20px_rgba(16,185,129,0.2)] pixelated bg-slate-950"
    />
  );
}
