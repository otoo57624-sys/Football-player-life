import { useEffect, useRef } from 'react';
import { HAIR_PALETTES, SKIN_PALETTES } from '../data/worldCatalog';
import type { Language, MatchSession, PlayerState } from '../engine/types';

type PitchCanvasProps = {
  session: MatchSession;
  player: PlayerState;
  language: Language;
};

export function PitchCanvas({ session, player, language }: PitchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 480;
    const H = 280;
    ctx.imageSmoothingEnabled = false;

    const tier = session.homeClub.tier;

    // Stadium outer stands by tier
    ctx.fillStyle = tier === 0 ? '#1f1a14' : '#0b1320';
    ctx.fillRect(0, 0, W, H);

    if (tier === 0) {
      // Grassroots neighborhood pitch: wooden fence & sparse cheering locals
      ctx.fillStyle = '#473422';
      ctx.fillRect(14, 16, W - 28, 3);
      ctx.fillRect(14, H - 19, W - 28, 3);
      for (let sx = 28; sx < W - 28; sx += 26) {
        const bounce = (session.minute + sx) % 4 === 0 ? -1 : 0;
        ctx.fillStyle = sx % 52 === 0 ? session.homeClub.primaryColor : '#cbd5e1';
        ctx.fillRect(sx, 7 + bounce, 5, 6);
        ctx.fillStyle = '#e5b182';
        ctx.fillRect(sx + 1, 3 + bounce, 3, 3);
      }
    } else {
      // Pro stands with multi-row animated pixel crowds & ad boards
      const rows = tier === 1 ? 3 : 2;
      for (let r = 0; r < rows; r++) {
        for (let sx = 6; sx < W - 6; sx += 7) {
          const bounce = ((session.minute + sx + r) % 5 === 0) ? -1 : 0;
          const crowdTopColor =
            sx % 14 === 0
              ? session.homeClub.primaryColor
              : sx % 21 === 0
                ? session.homeClub.accentColor
                : session.homeClub.secondaryColor;
          const crowdBotColor =
            sx % 14 === 0 ? session.awayClub.primaryColor : '#94a3b8';
          ctx.fillStyle = crowdTopColor;
          ctx.fillRect(sx, 3 + r * 5 + bounce, 4, 4);
          ctx.fillStyle = crowdBotColor;
          ctx.fillRect(sx, H - 7 - r * 5 + bounce, 4, 4);
        }
      }
      // Perimeter LED ad boards for Tier 1/2
      ctx.fillStyle = tier === 1 ? '#0f172a' : '#1e293b';
      ctx.fillRect(20, 18, W - 40, 3);
      ctx.fillStyle = session.homeClub.accentColor;
      for (let ax = 26; ax < W - 32; ax += 34) {
        ctx.fillRect(ax, 19, 18, 1);
      }
    }

    // Turf area
    const px = 22;
    const py = 24;
    const pw = W - 44;
    const ph = H - 48;

    const stripeCount = 12;
    const stripeW = pw / stripeCount;
    const turfA =
      tier === 0
        ? '#3f6233'
        : session.weather === 'snow'
          ? '#2c5e4f'
          : '#156f3d';
    const turfB =
      tier === 0
        ? '#496e3b'
        : session.weather === 'snow'
          ? '#346d5b'
          : '#198047';

    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? turfA : turfB;
      ctx.fillRect(Math.floor(px + i * stripeW), py, Math.ceil(stripeW), ph);
    }

    // Grassroots dirt patches in goalmouths & center
    if (tier === 0) {
      ctx.fillStyle = 'rgba(146, 102, 62, 0.45)';
      ctx.fillRect(px + 6, py + ph / 2 - 22, 26, 44);
      ctx.fillRect(px + pw - 32, py + ph / 2 - 22, 26, 44);
      ctx.fillRect(px + pw / 2 - 16, py + ph / 2 - 12, 32, 24);
    }

    // Dither grass texture dots
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let gx = px + 4; gx < px + pw; gx += 12) {
      for (let gy = py + 4; gy < py + ph; gy += 12) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    // Pitch chalk lines
    ctx.strokeStyle = tier === 0 ? '#cbd5e1' : '#f1f5f9';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);

    // Halfway line & center circle
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py);
    ctx.lineTo(px + pw / 2, py + ph);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px + pw / 2, py + ph / 2, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px + pw / 2 - 2, py + ph / 2 - 2, 4, 4);

    // Penalty boxes & goals
    const boxW = 48;
    const boxH = 112;
    const boxY = py + (ph - boxH) / 2;
    ctx.strokeRect(px, boxY, boxW, boxH);
    ctx.strokeRect(px + pw - boxW, boxY, boxW, boxH);

    // Corner flags
    const flagCol = session.homeClub.accentColor;
    const corners: [number, number][] = [
      [px, py],
      [px + pw - 2, py],
      [px, py + ph - 4],
      [px + pw - 2, py + ph - 4],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx, cy - 4, 1, 5);
      ctx.fillStyle = flagCol;
      ctx.fillRect(cx + 1, cy - 4, 3, 2);
    }

    // Goal nets
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px - 10, py + ph / 2 - 24, 10, 48);
    ctx.fillRect(px + pw, py + ph / 2 - 24, 10, 48);
    ctx.strokeStyle = '#f8fafc';
    ctx.strokeRect(px - 10, py + ph / 2 - 24, 10, 48);
    ctx.strokeRect(px + pw, py + ph / 2 - 24, 10, 48);

    // Floodlight glow at night or Tier 1 mega-stadiums
    if (session.weather === 'night' || tier === 1) {
      ctx.fillStyle =
        session.weather === 'night'
          ? 'rgba(254, 240, 138, 0.09)'
          : 'rgba(255, 255, 255, 0.035)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(155, 95);
      ctx.lineTo(90, 155);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(W, 0);
      ctx.lineTo(W - 155, 95);
      ctx.lineTo(W - 90, 155);
      ctx.closePath();
      ctx.fill();
    }

    const userSkin = SKIN_PALETTES[(player.appearance.skinTone ?? 0) % SKIN_PALETTES.length]!.base;
    const userHair = HAIR_PALETTES[(player.appearance.hairColor ?? 0) % HAIR_PALETTES.length]!.base;
    const userKitStyle = player.appearance.kitStyle ?? 0;

    // Draw all 22 pixel players with 1px dark outlines & synchronized user sprite
    for (const ent of session.entities) {
      const ex = Math.round(px + (ent.x / 100) * pw);
      const ey = Math.round(py + (ent.y / 100) * ph);
      const isHome = ent.team === 'home';
      const shirtColor =
        ent.role === 'GK'
          ? isHome
            ? '#facc15'
            : '#38bdf8'
          : isHome
            ? session.homeClub.primaryColor
            : session.awayClub.primaryColor;
      const trimColor = isHome
        ? session.homeClub.secondaryColor
        : session.awayClub.secondaryColor;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(ex - 4, ey + 4, 8, 3);

      // Highlight user marker
      if (ent.isUser) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ex - 7, ey - 10, 14, 18);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(ex - 3, ey - 15, 6, 2);
        ctx.fillRect(ex - 1, ey - 13, 2, 2);
      }

      // 1px dark sprite outline
      ctx.fillStyle = '#0b0e16';
      ctx.fillRect(ex - 5, ey - 4, 10, 8);
      ctx.fillRect(ex - 4, ey - 9, 8, 6);

      // Pixel body + synchronized kit stripes for user
      ctx.fillStyle = shirtColor;
      ctx.fillRect(ex - 4, ey - 3, 8, 6);
      ctx.fillStyle = trimColor;
      if (ent.isUser && userKitStyle === 1) {
        ctx.fillRect(ex - 1, ey - 3, 2, 6);
      } else if (ent.isUser && userKitStyle === 2) {
        ctx.fillRect(ex, ey - 3, 4, 6);
      } else {
        ctx.fillRect(ex - 2, ey - 3, 4, 2);
      }

      // Captain armband on sprite
      if (ent.isUser && (player.contract.squadRole === 'captain' || player.appearance.accessory === 2)) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ex - 4, ey - 1, 2, 2);
      }

      // Pixel head & hair synchronized with user customization
      ctx.fillStyle = ent.isUser ? userSkin : '#f2c29b';
      ctx.fillRect(ex - 3, ey - 7, 6, 4);
      ctx.fillStyle = ent.isUser ? userHair : '#111827';
      ctx.fillRect(ex - 3, ey - 8, 6, 2);
      if (ent.isUser && player.appearance.accessory === 1) {
        ctx.fillStyle = session.homeClub.accentColor;
        ctx.fillRect(ex - 3, ey - 7, 6, 1);
      }

      // Pixel boots
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex - 3, ey + 3, 2, 2);
      ctx.fillRect(ex + 1, ey + 3, 2, 2);
    }

    // Highlight ball trajectory animation
    if (session.lastAnimation) {
      const anim = session.lastAnimation;
      const sx = px + (anim.startX / 100) * pw;
      const sy = py + (anim.startY / 100) * ph;
      const ex = px + (anim.endX / 100) * pw;
      const ey = py + (anim.endY / 100) * ph;

      ctx.strokeStyle = anim.type === 'goal' ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw football with 1px outline
    const bx = Math.round(px + (session.ballX / 100) * pw);
    const by = Math.round(py + (session.ballY / 100) * ph);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(bx - 3, by + 2, 6, 2);
    ctx.fillStyle = '#0b0e16';
    ctx.fillRect(bx - 4, by - 4, 8, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    ctx.fillStyle = '#111827';
    ctx.fillRect(bx - 1, by - 1, 2, 2);

    // Weather particles
    if (session.weather === 'rain') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
      for (let i = 0; i < 36; i++) {
        const rx = ((i * 53 + session.minute * 17) % (W - 10)) + 5;
        const ry = ((i * 37 + session.minute * 29) % (H - 12)) + 4;
        ctx.fillRect(rx, ry, 2, 7);
      }
    } else if (session.weather === 'snow') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      for (let i = 0; i < 32; i++) {
        const rx = ((i * 61 + session.minute * 11) % (W - 10)) + 5;
        const ry = ((i * 43 + session.minute * 19) % (H - 10)) + 5;
        ctx.fillRect(rx, ry, 3, 3);
      }
    }

    // Outcome celebration banner
    if (session.lastAnimation) {
      const label =
        language === 'th'
          ? session.lastAnimation.bannerTh
          : session.lastAnimation.bannerEn;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(W / 2 - 110, 28, 220, 30);
      ctx.strokeStyle =
        session.lastAnimation.type === 'goal' ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 110, 28, 220, 30);
      ctx.fillStyle =
        session.lastAnimation.type === 'goal' ? '#fde047' : '#f8fafc';
      ctx.font = 'bold 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, W / 2, 43);
    }
  }, [session, player, language]);

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={280}
      className="w-full h-auto max-w-3xl mx-auto block border-4 border-slate-700 pixelated bg-slate-950"
    />
  );
}
