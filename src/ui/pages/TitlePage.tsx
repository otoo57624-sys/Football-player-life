import type { CSSProperties } from 'react';
import { I18N, tr } from '../../data/i18n';
import { pixelAudio } from '../../engine/audio';
import { getClubDisplayName, resolveFixtureClub } from '../../engine/careerEngine';
import type { Language, SaveSlot } from '../../engine/types';
import { AnimatedNumber } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelClubCrest, PixelPortrait } from '../PixelPortrait';

type TitlePageProps = {
  language: Language;
  saveSlots: SaveSlot[];
  hofCount: number;
  onToggleLanguage: () => void;
  onStartNewCareer: () => void;
  onLoadSlot: (slot: SaveSlot) => void;
  onDeleteSlot: (slotId: string) => void;
  onOpenHallOfFame: () => void;
};

export function TitlePage({
  language,
  saveSlots,
  hofCount,
  onToggleLanguage,
  onStartNewCareer,
  onLoadSlot,
  onDeleteSlot,
  onOpenHallOfFame,
}: TitlePageProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-between py-6 sm:py-8 px-3 sm:px-6 max-w-5xl mx-auto gap-6">
      {/* Top quick language toggle (leaves room for global gear button on top-right) */}
      <div className="w-full flex items-center justify-between pr-16 sm:pr-28 gap-3">
        <button
          type="button"
          onClick={() => {
            pixelAudio.unlock();
            pixelAudio.playSfx('click');
            onToggleLanguage();
          }}
          className="pixel-btn pixel-btn-slate px-3.5 py-2 text-xs font-bold flex items-center gap-2 min-h-[40px]"
        >
          <PixelIcon id="globe" size={16} />
          <span>{language === 'th' ? 'TH / EN' : 'EN / TH'}</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 pixel-well px-3 py-1.5 text-[11px] font-bold text-amber-200">
          <PixelIcon id="star" size={14} />
          <span>{tr(language, '16-Bit Neo-Retro Football Saga', 'ตำนานลูกหนังพิกเซล 16 บิต')}</span>
        </div>
      </div>

      {/* Main Poster-Worthy Key-Art Hero Showcase */}
      <main className="w-full space-y-6">
        <section className="pixel-panel p-5 sm:p-10 text-center space-y-5 relative overflow-hidden">
          <div className="pixel-header-gradient h-2.5 -mx-5 sm:-mx-10 -mt-5 sm:-mt-10 mb-3 border-b-2 border-amber-400/35" />

          {/* Bespoke 16-Bit Stadium Key-Art Floodlight & Pitch Horizon Backdrop */}
          <svg
            viewBox="0 0 400 170"
            preserveAspectRatio="xMidYMid slice"
            shapeRendering="crispEdges"
            className="absolute inset-0 w-full h-full opacity-35 pointer-events-none pixelated"
            aria-hidden="true"
          >
            <rect x={0} y={0} width={400} height={170} fill="#091121" />
            {/* Floodlight Gantries */}
            <rect x={28} y={10} width={4} height={82} fill="#182234" />
            <rect x={20} y={6} width={20} height={8} fill="#1e293b" />
            <rect x={22} y={8} width={4} height={4} fill="#bae6fd" />
            <rect x={28} y={8} width={4} height={4} fill="#ffffff" />
            <rect x={34} y={8} width={4} height={4} fill="#bae6fd" />

            <rect x={368} y={10} width={4} height={82} fill="#182234" />
            <rect x={360} y={6} width={20} height={8} fill="#1e293b" />
            <rect x={362} y={8} width={4} height={4} fill="#fef08a" />
            <rect x={368} y={8} width={4} height={4} fill="#ffffff" />
            <rect x={374} y={8} width={4} height={4} fill="#fef08a" />

            {/* Diagonal Floodlight Cones */}
            <polygon points="30,14 178,136 105,136" fill="#38bdf8" opacity={0.14} />
            <polygon points="370,14 295,136 222,136" fill="#fbbf24" opacity={0.14} />

            {/* Distant Stadium Tiers */}
            <rect x={44} y={58} width={312} height={32} fill="#0e172a" />
            <rect x={54} y={66} width={292} height={4} fill="#1e293b" />
            <rect x={54} y={76} width={292} height={4} fill="#1e293b" />
            {/* Illuminated Turf Perspective */}
            <rect x={0} y={96} width={400} height={74} fill="#06291e" />
            <rect x={0} y={114} width={400} height={16} fill="#083829" opacity={0.6} />
            <rect x={0} y={146} width={400} height={16} fill="#083829" opacity={0.6} />
            <rect x={0} y={96} width={400} height={2} fill="#10b981" opacity={0.45} />
            {/* Center Pitch Circle & Halfway Line */}
            <rect x={199} y={96} width={2} height={74} fill="#6ee7b7" opacity={0.28} />
            <rect x={160} y={118} width={80} height={2} fill="#6ee7b7" opacity={0.22} />
            <rect x={160} y={148} width={80} height={2} fill="#6ee7b7" opacity={0.22} />
            <rect x={160} y={118} width={2} height={32} fill="#6ee7b7" opacity={0.22} />
            <rect x={238} y={118} width={2} height={32} fill="#6ee7b7" opacity={0.22} />
          </svg>

          {/* Subtle Radial Scrim for Razor-Sharp Text Contrast */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(11, 16, 27, 0.25) 0%, rgba(11, 16, 27, 0.72) 85%)',
            }}
          />

          <div className="relative z-10 space-y-5">
            {/* Pixel Championship Emblem Pedestal */}
            <div className="flex items-end justify-center gap-3 sm:gap-5">
              <div
                className="pixel-panel-emerald p-2.5 animate-stagger-in"
                style={{ '--stagger': 0 } as CSSProperties}
              >
                <PixelIcon id="trophy" size={30} />
              </div>
              <div className="pixel-panel-gold pixel-mythic-frame p-3.5 animate-float-bob">
                <PixelIcon id="ball" size={44} />
              </div>
              <div
                className="pixel-panel-dark border-sky-400/75 p-2.5 animate-stagger-in"
                style={{ '--stagger': 1 } as CSSProperties}
              >
                <PixelIcon id="boot" size={30} />
              </div>
            </div>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 pixel-well border-amber-400/50 px-3 py-1">
                <PixelIcon id="crown" size={13} />
                <span className="font-pixel text-[9px] sm:text-[10px] text-amber-300 tracking-wider">
                  16-BIT CHAMPIONSHIP CAREER SANDBOX
                </span>
              </div>

              <h1 className="text-2xl sm:text-5xl font-bold text-white leading-tight [text-wrap:balance] pixel-title-extrude">
                {tr(language, I18N.appTitle.en, I18N.appTitle.th)}
              </h1>

              <p className="text-sm sm:text-lg font-bold text-emerald-300 drop-shadow-[0_2px_0_rgba(5,10,24,0.9)]">
                {tr(language, I18N.appEdition.en, I18N.appEdition.th)}
              </p>
            </div>

            {/* Animated 16-bit Broadcast Marquee Ticker */}
            <div className="pixel-ticker-viewport pixel-well border-cyan-500/45 py-1.5 px-3 text-[11px] font-bold text-cyan-200">
              <div className="pixel-ticker-track">
                <span>{tr(language, '1 IN 8,000,000,000 FATE ORIGIN', 'ชะตาชีวิต 1 ใน 8,000,000,000 คน')}</span>
                <span className="text-amber-300">
                  {tr(language, '60 FPS DYNAMIC 2D PIXEL MATCH', 'แมตช์พิกเซล 2D เคลื่อนไหวลื่นไหล 60 FPS')}
                </span>
                <span className="text-emerald-300">
                  {tr(language, '32 NATIONS · 38 LEAGUES · 410+ CLUBS · 30 BADGES', '32 ชาติ · 38 ลีก · 410+ สโมสร · 30 ตราความสำเร็จ')}
                </span>
                <span className="text-sky-300">
                  {tr(language, '64x64 ETHERIA PIXEL PORTRAIT STUDIO', 'สตูดิโอพอร์ตเทรตพิกเซล 64x64')}
                </span>
                <span>{tr(language, '1 IN 8,000,000,000 FATE ORIGIN', 'ชะตาชีวิต 1 ใน 8,000,000,000 คน')}</span>
                <span className="text-amber-300">
                  {tr(language, '60 FPS DYNAMIC 2D PIXEL MATCH', 'แมตช์พิกเซล 2D เคลื่อนไหวลื่นไหล 60 FPS')}
                </span>
                <span className="text-emerald-300">
                  {tr(language, '32 NATIONS · 38 LEAGUES · 410+ CLUBS · 30 BADGES', '32 ชาติ · 38 ลีก · 410+ สโมสร · 30 ตราความสำเร็จ')}
                </span>
                <span className="text-sky-300">
                  {tr(language, '64x64 ETHERIA PIXEL PORTRAIT STUDIO', 'สตูดิโอพอร์ตเทรตพิกเซล 64x64')}
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
              {tr(
                language,
                'Every life begins with a random roll across 8 billion souls. Rise from dusty street pitches to World Cup glory, manage your off-pitch life, and forge an unforgettable football legacy.',
                'ทุกชีวิตเริ่มต้นจากการสุ่มชะตาในหมู่ประชากร 8,000,000,000 คน ไต่เต้าจากสนามดินสู่เวที World Cup บริหารชีวิตนอกสนาม และสร้างตำนานลูกหนังของคุณเอง',
              )}
            </p>

            {/* Bold Arcade CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  pixelAudio.unlock();
                  pixelAudio.playSfx('whistle');
                  onStartNewCareer();
                }}
                className="pixel-btn pixel-btn-emerald px-7 py-3.5 text-sm sm:text-base font-bold flex items-center gap-2.5 min-h-[50px]"
              >
                <PixelIcon id="play" size={18} />
                <span>{tr(language, I18N.newCareer.en, I18N.newCareer.th)}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  pixelAudio.unlock();
                  pixelAudio.playSfx('swoosh');
                  onOpenHallOfFame();
                }}
                className="pixel-btn pixel-btn-gold px-6 py-3.5 text-sm sm:text-base font-bold flex items-center gap-2.5 min-h-[50px]"
              >
                <PixelIcon id="crown" size={18} />
                <span>
                  {tr(language, I18N.hallOfFame.en, I18N.hallOfFame.th)} (
                  <AnimatedNumber value={hofCount} />)
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Save Slots Broadcast Dossier Grid */}
        <section className="pixel-panel p-4 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-sky-400/25 pb-2.5">
            <div className="flex items-center gap-2">
              <PixelIcon id="save" size={18} />
              <h2 className="text-sm sm:text-base font-bold text-amber-300">
                {tr(language, I18N.continueCareer.en, I18N.continueCareer.th)}
              </h2>
            </div>
            <span className="text-[11px] font-bold text-sky-200 tabular-nums">
              {saveSlots.length} {tr(language, 'Saved Careers', 'ไฟล์เซฟ')}
            </span>
          </div>

          {saveSlots.length === 0 ? (
            <div className="pixel-well p-4 text-center text-xs sm:text-sm text-slate-300">
              {tr(language, I18N.noEmptySaveSlots.en, I18N.noEmptySaveSlots.th)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {saveSlots.map((slot, idx) => {
                const club = resolveFixtureClub(slot.player.contract.clubId, slot.world);
                const pri = club?.primaryColor ?? '#10b981';
                const acc = club?.accentColor ?? '#fbbf24';
                return (
                  <div
                    key={slot.slotId}
                    style={{ '--stagger': idx } as CSSProperties}
                    className="pixel-panel-dark pixel-card-interactive animate-stagger-in overflow-hidden flex flex-col"
                  >
                    {/* Club Color Weave Header Strip */}
                    <div
                      className="h-1.5 w-full"
                      style={{
                        background: `linear-gradient(90deg, ${pri} 0%, ${acc} 50%, ${pri} 100%)`,
                      }}
                    />
                    <div className="p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <PixelPortrait
                            appearance={slot.player.appearance}
                            kitPrimary={club?.primaryColor}
                            kitSecondary={club?.secondaryColor}
                            kitAccent={club?.accentColor}
                            kitPattern={club?.kitPattern}
                            size={60}
                          />
                          <div className="pixel-ovr-shield px-1.5 py-0.5 absolute -bottom-1.5 -right-1.5">
                            <span className="font-pixel text-[9px] leading-none font-bold">
                              <AnimatedNumber value={slot.player.ovr} />
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5">
                            {club ? (
                              <PixelClubCrest club={club} size={20} className="shrink-0" />
                            ) : (
                              <span
                                className="w-2.5 h-2.5 border border-white/60 shrink-0"
                                style={{ backgroundColor: '#10b981' }}
                              />
                            )}
                            <p className="text-sm font-bold text-white truncate">
                              {slot.player.name}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-emerald-300 font-bold">
                            <span className="truncate">
                              {club ? getClubDisplayName(club, language) : '-'}
                            </span>
                            <span className="text-slate-500">·</span>
                            <span className="text-amber-300 tabular-nums shrink-0">
                              {slot.player.primaryRole} · OVR{' '}
                              <AnimatedNumber value={slot.player.ovr} />
                            </span>
                          </div>
                          <p className="text-[11px] text-sky-200/85 tabular-nums">
                            {tr(
                              language,
                              `Season ${slot.world.season} · Age ${slot.player.age}`,
                              `ฤดูกาล ${slot.world.season} · อายุ ${slot.player.age} ปี`,
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex sm:flex-col gap-1.5 shrink-0 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => {
                            pixelAudio.unlock();
                            pixelAudio.playSfx('swoosh');
                            onLoadSlot(slot);
                          }}
                          className="flex-1 sm:flex-none pixel-btn pixel-btn-sapphire px-3.5 py-1.5 text-xs font-bold"
                        >
                          {tr(language, 'Load', 'โหลดเซฟ')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            pixelAudio.playSfx('click');
                            onDeleteSlot(slot.slotId);
                          }}
                          className="flex-1 sm:flex-none pixel-btn pixel-btn-crimson px-3.5 py-1 text-[11px] font-bold"
                        >
                          {tr(language, 'Delete', 'ลบ')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Non-overlapping Gold-Bordered Pixel-Art Creator Credit Badge */}
      <footer className="pt-2 pb-4 flex justify-center">
        <div className="pixel-panel-gold px-5 py-2.5 flex items-center gap-2.5">
          <PixelIcon id="plaque" size={18} />
          <span className="text-xs sm:text-sm font-bold text-amber-200 tracking-wide">
            {tr(language, I18N.creatorCredit.en, I18N.creatorCredit.th)}
          </span>
        </div>
      </footer>
    </div>
  );
}
