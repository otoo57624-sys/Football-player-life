import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';

export type FxTone = 'gold' | 'emerald' | 'sky' | 'rose';
export type ImpactKind = 'goal' | 'post' | 'foul';

type SparkParticle = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  size: number;
  color: string;
};

type ConfettiParticle = {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  w: number;
  h: number;
  color: string;
};

type FloatingPopup = {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: FxTone;
};

type ClickRipple = {
  id: number;
  x: number;
  y: number;
  color: string;
};

type PixelFxContextValue = {
  reducedMotion: boolean;
  emitSparks: (x: number, y: number, tone?: FxTone, count?: number) => void;
  emitConfetti: (originX?: number, originY?: number) => void;
  emitFloatingText: (x: number, y: number, text: string, tone?: FxTone) => void;
  triggerImpact: (kind: ImpactKind) => void;
};

const TONE_PALETTES: Record<FxTone, string[]> = {
  gold: ['#fef08a', '#facc15', '#eab308', '#ffffff'],
  emerald: ['#a7f3d0', '#34d399', '#10b981', '#fef08a'],
  sky: ['#bae6fd', '#38bdf8', '#0284c7', '#ffffff'],
  rose: ['#fecdd3', '#fb7185', '#e11d48', '#fef08a'],
};

const CONFETTI_COLORS = [
  '#facc15',
  '#34d399',
  '#38bdf8',
  '#fb7185',
  '#fde047',
  '#f8fafc',
];

const NOOP_FX: PixelFxContextValue = {
  reducedMotion: false,
  emitSparks: () => undefined,
  emitConfetti: () => undefined,
  emitFloatingText: () => undefined,
  triggerImpact: () => undefined,
};

const PixelFxContext = createContext<PixelFxContextValue>(NOOP_FX);

export function usePixelFx(): PixelFxContextValue {
  return useContext(PixelFxContext);
}

export function PixelFxProvider({
  reducedMotion,
  children,
}: {
  reducedMotion: boolean;
  children: ReactNode;
}) {
  const [sparks, setSparks] = useState<SparkParticle[]>([]);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const [confetti, setConfetti] = useState<ConfettiParticle[]>([]);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [impact, setImpact] = useState<{ kind: ImpactKind; seq: number } | null>(null);
  const seqRef = useRef(1);
  const timeoutsRef = useRef<Set<number>>(new Set());

  const scheduleTimeout = useCallback((fn: () => void, delayMs: number) => {
    if (typeof window === 'undefined') return;
    const id = window.setTimeout(() => {
      timeoutsRef.current.delete(id);
      fn();
    }, delayMs);
    timeoutsRef.current.add(id);
  }, []);

  useEffect(() => {
    const timers = timeoutsRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const emitSparks = useCallback(
    (x: number, y: number, tone: FxTone = 'gold', count = 6) => {
      if (reducedMotion || typeof window === 'undefined') return;
      const clampedCount = Math.min(16, count);
      const palette = TONE_PALETTES[tone];
      const created: SparkParticle[] = [];
      for (let i = 0; i < clampedCount; i++) {
        const angle = (Math.PI * 2 * i) / clampedCount + ((i % 3) - 1) * 0.14;
        const dist = 14 + ((i * 9) % 22);
        created.push({
          id: seqRef.current++,
          x,
          y,
          dx: Math.round(Math.cos(angle) * dist),
          dy: Math.round(Math.sin(angle) * dist - 4),
          size: i % 2 === 0 ? 4 : 3,
          color: palette[i % palette.length]!,
        });
      }
      setSparks((prev) => [...prev.slice(-28), ...created]);
      scheduleTimeout(() => {
        const ids = new Set(created.map((p) => p.id));
        setSparks((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 360);
    },
    [reducedMotion, scheduleTimeout],
  );

  const emitConfetti = useCallback(
    (originX?: number, originY?: number) => {
      if (reducedMotion || typeof window === 'undefined') return;
      const cx = originX ?? Math.round(window.innerWidth / 2);
      const cy = originY ?? Math.round(window.innerHeight * 0.34);
      const created: ConfettiParticle[] = [];
      for (let i = 0; i < 24; i++) {
        const spread = ((i % 12) - 5.5) * 26;
        created.push({
          id: seqRef.current++,
          x: cx + ((i % 5) - 2) * 12,
          y: cy + ((i % 3) - 1) * 10,
          dx: Math.round(spread + ((i % 3) - 1) * 16),
          dy: 84 + (i % 6) * 22,
          rot: (i % 2 === 0 ? 1 : -1) * (140 + i * 16),
          w: i % 3 === 0 ? 6 : 5,
          h: i % 2 === 0 ? 4 : 3,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
        });
      }
      setConfetti((prev) => [...prev.slice(-48), ...created]);
      scheduleTimeout(() => {
        const ids = new Set(created.map((p) => p.id));
        setConfetti((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 980);
    },
    [reducedMotion, scheduleTimeout],
  );

  const emitFloatingText = useCallback(
    (x: number, y: number, text: string, tone: FxTone = 'emerald') => {
      if (typeof window === 'undefined') return;
      const id = seqRef.current++;
      const clampedX = Math.max(70, Math.min(window.innerWidth - 70, x));
      const clampedY = Math.max(48, Math.min(window.innerHeight - 40, y));
      setPopups((prev) => [...prev.slice(-8), { id, x: clampedX, y: clampedY, text, tone }]);
      scheduleTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, reducedMotion ? 600 : 900);
    },
    [reducedMotion, scheduleTimeout],
  );

  const triggerImpact = useCallback(
    (kind: ImpactKind) => {
      if (reducedMotion || typeof window === 'undefined') return;
      const seq = seqRef.current++;
      setImpact({ kind, seq });
      scheduleTimeout(() => {
        setImpact((curr) => (curr && curr.seq === seq ? null : curr));
      }, 480);
    },
    [reducedMotion, scheduleTimeout],
  );

  // Subtle concentric pixel ripple on every .pixel-btn press (never cluttered or noisy)
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('.pixel-btn') as HTMLButtonElement | null;
      if (!btn || btn.disabled) return;
      const rect = btn.getBoundingClientRect();
      const px = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
      const py = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;
      const cls = btn.className;
      const color = cls.includes('emerald')
        ? '#6ee7b7'
        : cls.includes('sapphire') || cls.includes('sky')
          ? '#7dd3fc'
          : cls.includes('crimson') || cls.includes('rose')
            ? '#fda4af'
            : '#fde047';
      const rippleId = seqRef.current++;
      setRipples((prev) => [...prev.slice(-8), { id: rippleId, x: px, y: py, color }]);
      scheduleTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== rippleId));
      }, 280);
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [reducedMotion, scheduleTimeout]);

  const value = useMemo<PixelFxContextValue>(
    () => ({
      reducedMotion,
      emitSparks,
      emitConfetti,
      emitFloatingText,
      triggerImpact,
    }),
    [reducedMotion, emitSparks, emitConfetti, emitFloatingText, triggerImpact],
  );

  return (
    <PixelFxContext.Provider value={value}>
      <div className={impact ? 'animate-impact-shake' : ''}>{children}</div>

      {/* Match Impact Stadium Flash Vignette */}
      {impact && (
        <div
          key={impact.seq}
          className="fixed inset-0 z-50 pointer-events-none animate-goal-flash"
          style={{
            background:
              impact.kind === 'goal'
                ? 'radial-gradient(circle at 50% 45%, rgba(250,204,21,0.34), rgba(16,185,129,0.22), transparent 72%)'
                : impact.kind === 'post'
                  ? 'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.28), transparent 70%)'
                  : 'radial-gradient(circle at 50% 45%, rgba(244,63,94,0.26), transparent 70%)',
          }}
        />
      )}

      {/* GPU-Accelerated Overlay Layer for Crisp Click Ripples, Micro-Sparks, Confetti & Floating Stat Popups */}
      <div
        className="fixed inset-0 z-50 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {ripples.map((r) => (
          <span
            key={r.id}
            style={{
              position: 'fixed',
              left: r.x,
              top: r.y,
              width: 16,
              height: 16,
              marginLeft: -8,
              marginTop: -8,
              border: `2px solid ${r.color}`,
              animation: 'pixel-ripple-expand 260ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
            }}
          />
        ))}

        {sparks.map((s) => (
          <span
            key={s.id}
            style={
              {
                position: 'fixed',
                left: s.x,
                top: s.y,
                width: s.size,
                height: s.size,
                backgroundColor: s.color,
                boxShadow: '0 0 0 1px #050911',
                '--dx': `${s.dx}px`,
                '--dy': `${s.dy}px`,
                animation: 'pixel-spark-fly 360ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
              } as CSSProperties
            }
          />
        ))}

        {confetti.map((c) => (
          <span
            key={c.id}
            style={
              {
                position: 'fixed',
                left: c.x,
                top: c.y,
                width: c.w,
                height: c.h,
                backgroundColor: c.color,
                boxShadow: '0 0 0 1px #050911',
                '--dx': `${c.dx}px`,
                '--dy': `${c.dy}px`,
                '--rot': `${c.rot}deg`,
                animation: 'pixel-confetti-fall 960ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
              } as CSSProperties
            }
          />
        ))}

        {popups.map((p) => {
          const colorClass =
            p.tone === 'gold'
              ? 'text-amber-300 border-amber-500 bg-amber-950/90'
              : p.tone === 'emerald'
                ? 'text-emerald-300 border-emerald-500 bg-emerald-950/90'
                : p.tone === 'sky'
                  ? 'text-sky-300 border-sky-500 bg-sky-950/90'
                  : 'text-rose-300 border-rose-500 bg-rose-950/90';
          return (
            <span
              key={p.id}
              className={`fixed px-2 py-0.5 text-xs font-bold border-2 shadow-md whitespace-nowrap ${colorClass}`}
              style={{
                left: p.x,
                top: p.y,
                animation: reducedMotion
                  ? undefined
                  : 'pixel-float-up 900ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
              }}
            >
              {p.text}
            </span>
          );
        })}
      </div>
    </PixelFxContext.Provider>
  );
}

const STARS = [
  { left: '7%', top: '8%', delay: '0s', cross: true },
  { left: '16%', top: '14%', delay: '1.1s', cross: false },
  { left: '28%', top: '6%', delay: '2.2s', cross: true },
  { left: '44%', top: '11%', delay: '0.6s', cross: false },
  { left: '62%', top: '7%', delay: '1.7s', cross: true },
  { left: '76%', top: '13%', delay: '2.5s', cross: false },
  { left: '89%', top: '9%', delay: '0.9s', cross: true },
];

const MOTES = [
  { left: '12%', bottom: '18%', delay: '0s' },
  { left: '34%', bottom: '12%', delay: '2.1s' },
  { left: '58%', bottom: '20%', delay: '4.2s' },
  { left: '78%', bottom: '15%', delay: '1.4s' },
  { left: '91%', bottom: '22%', delay: '3.3s' },
];

export function StadiumAtmosphere({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {/* Night-Sky Crisp Pixel Cross & Spark Stars */}
      {STARS.map((star, idx) =>
        star.cross ? (
          <svg
            key={idx}
            viewBox="0 0 6 6"
            shapeRendering="crispEdges"
            className={`absolute w-2 h-2 pixelated ${reducedMotion ? '' : 'animate-star-twinkle'}`}
            style={{
              left: star.left,
              top: star.top,
              animationDelay: star.delay,
            }}
          >
            <rect x={2} y={0} width={2} height={6} fill={idx % 2 === 0 ? '#fde68a' : '#bae6fd'} opacity={0.75} />
            <rect x={0} y={2} width={6} height={2} fill={idx % 2 === 0 ? '#fde68a' : '#bae6fd'} opacity={0.75} />
            <rect x={2} y={2} width={2} height={2} fill="#ffffff" />
          </svg>
        ) : (
          <span
            key={idx}
            className={`absolute w-1 h-1 ${
              idx % 2 === 0 ? 'bg-amber-200/80' : 'bg-sky-200/80'
            } ${reducedMotion ? '' : 'animate-star-twinkle'}`}
            style={{
              left: star.left,
              top: star.top,
              animationDelay: star.delay,
            }}
          />
        ),
      )}

      {/* Luminous Electric Stadium Spotlight Beams */}
      <div
        className={`absolute -top-12 left-[6%] w-48 h-[58vh] bg-gradient-to-b from-sky-300/15 via-cyan-300/6 to-transparent ${
          reducedMotion ? '' : 'animate-beam-sway'
        }`}
      />
      <div
        className={`absolute -top-12 right-[8%] w-52 h-[60vh] bg-gradient-to-b from-amber-200/14 via-emerald-300/6 to-transparent ${
          reducedMotion ? '' : 'animate-beam-sway'
        }`}
        style={{ animationDelay: '-4.2s' }}
      />

      {/* Rising Golden & Cyan Pixel Dust Motes */}
      {!reducedMotion &&
        MOTES.map((mote, idx) => (
          <span
            key={idx}
            className={`absolute w-1.5 h-1.5 shadow-[0_0_0_1px_rgba(5,9,17,0.4)] animate-mote-rise ${
              idx % 2 === 0 ? 'bg-amber-300/70' : 'bg-sky-300/65'
            }`}
            style={{
              left: mote.left,
              bottom: mote.bottom,
              animationDelay: mote.delay,
            }}
          />
        ))}

      {/* Subtle 16-Bit Pixel Stadium Horizon Silhouette, Stands & Floodlight Gantries */}
      <svg
        viewBox="0 0 320 56"
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        className="absolute bottom-0 inset-x-0 w-full h-28 opacity-70 pixelated"
      >
        {/* Left & Right Floodlight Pylons */}
        <rect x={14} y={2} width={3} height={38} fill="#0b1222" />
        <rect x={9} y={0} width={13} height={6} fill="#182234" />
        <rect x={11} y={1} width={2} height={1} fill="#bae6fd" />
        <rect x={15} y={1} width={2} height={1} fill="#ffffff" />
        <rect x={19} y={1} width={2} height={1} fill="#bae6fd" />
        <rect x={11} y={3} width={2} height={1} fill="#7dd3fc" />
        <rect x={15} y={3} width={2} height={1} fill="#e0f2fe" />
        <rect x={19} y={3} width={2} height={1} fill="#7dd3fc" />

        <rect x={303} y={2} width={3} height={38} fill="#0b1222" />
        <rect x={298} y={0} width={13} height={6} fill="#182234" />
        <rect x={300} y={1} width={2} height={1} fill="#fef08a" />
        <rect x={304} y={1} width={2} height={1} fill="#ffffff" />
        <rect x={308} y={1} width={2} height={1} fill="#fef08a" />
        <rect x={300} y={3} width={2} height={1} fill="#fde047" />
        <rect x={304} y={3} width={2} height={1} fill="#fef9c3" />
        <rect x={308} y={3} width={2} height={1} fill="#fde047" />

        {/* Stepped Stadium Roofline, Canopy & Crowd Pixel Silhouette */}
        <rect x={26} y={18} width={268} height={5} fill="#0b101b" />
        <rect x={22} y={23} width={276} height={10} fill="#09101c" />
        <rect x={34} y={26} width={252} height={2} fill="#1e293b" opacity={0.7} />
        <rect x={0} y={33} width={320} height={10} fill="#062118" />
        <rect x={0} y={43} width={320} height={13} fill="#063123" />
        <rect x={0} y={42} width={320} height={1} fill="#10b981" opacity={0.35} />
        <rect x={26} y={18} width={268} height={1} fill="#38bdf8" opacity={0.28} />
        <rect x={130} y={14} width={60} height={4} fill="#111827" />
        <rect x={134} y={15} width={52} height={2} fill="#fbbf24" opacity={0.32} />
      </svg>

      {/* Vibrant Emerald Turf Horizon Glow */}
      <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-emerald-950/60 via-emerald-950/20 to-transparent" />
    </div>
  );
}

export function AnimatedNumber({
  value,
  formatter = (n) => String(Math.round(n)),
  decimals = 0,
}: {
  value: number;
  formatter?: (n: number) => string;
  decimals?: number;
}) {
  const { reducedMotion } = usePixelFx();
  const safeValue = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState(safeValue);
  const currentRef = useRef(safeValue);

  useEffect(() => {
    if (reducedMotion || currentRef.current === safeValue || typeof window === 'undefined') {
      currentRef.current = safeValue;
      setDisplay(safeValue);
      return;
    }

    const startVal = currentRef.current;
    const diff = safeValue - startVal;
    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = startVal + diff * eased;
      const rounded =
        decimals > 0 ? Number(next.toFixed(decimals)) : Math.round(next);
      currentRef.current = next;
      setDisplay(rounded);
      if (elapsed < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = safeValue;
        setDisplay(safeValue);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [safeValue, decimals, reducedMotion]);

  return <span className="tabular-nums">{formatter(display)}</span>;
}

export function PixelStatBar({
  value,
  max = 100,
  color = 'emerald',
  heightClass = 'h-2.5',
}: {
  value: number;
  max?: number;
  color?: 'emerald' | 'sky' | 'amber' | 'rose' | 'cyan' | 'violet' | 'mythic' | 'bronze';
  heightClass?: string;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, (safeValue / safeMax) * 100));
  const fillClass =
    color === 'emerald'
      ? 'bg-gradient-to-r from-emerald-600 via-emerald-400 to-green-300 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
      : color === 'sky' || color === 'cyan'
        ? 'bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
        : color === 'amber'
          ? 'bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
          : color === 'violet'
            ? 'bg-gradient-to-r from-violet-600 via-purple-400 to-fuchsia-300 shadow-[0_0_8px_rgba(167,139,250,0.5)]'
            : color === 'mythic'
              ? 'bg-gradient-to-r from-amber-400 via-emerald-300 to-cyan-300 shadow-[0_0_10px_rgba(251,191,36,0.6)]'
              : color === 'bronze'
                ? 'bg-gradient-to-r from-slate-500 via-slate-400 to-slate-300'
                : 'bg-gradient-to-r from-rose-700 via-rose-500 to-pink-400 shadow-[0_0_8px_rgba(244,63,94,0.5)]';

  return (
    <div
      className={`w-full ${heightClass} bg-[#060a14] border-2 border-[#304973] shadow-[inset_0_2px_3px_rgba(0,0,0,0.85),0_1px_0_rgba(148,163,184,0.12)] relative overflow-hidden`}
    >
      <div
        className={`h-full ${fillClass} transition-[width] duration-300 ease-out relative`}
        style={{ width: `${pct}%` }}
      >
        <span className="absolute inset-x-0 top-0 h-0.5 bg-white/50 animate-bar-pulse" />
        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-black/30" />
        <span className="absolute right-0 top-0 bottom-0 w-0.5 bg-white/90" />
      </div>
      {/* Crisp 16-bit Pixel Segmented Gauge Ticks */}
      <span className="pointer-events-none absolute inset-y-0 left-[20%] w-px bg-[#060a14]/55" />
      <span className="pointer-events-none absolute inset-y-0 left-[40%] w-px bg-[#060a14]/55" />
      <span className="pointer-events-none absolute inset-y-0 left-[50%] w-px bg-[#060a14]/75" />
      <span className="pointer-events-none absolute inset-y-0 left-[60%] w-px bg-[#060a14]/55" />
      <span className="pointer-events-none absolute inset-y-0 left-[80%] w-px bg-[#060a14]/55" />
    </div>
  );
}
