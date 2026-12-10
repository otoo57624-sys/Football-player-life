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
    <div className="min-h-screen flex flex-col items-center justify-between py-8 px-3 sm:px-6 max-w-5xl mx-auto gap-6">
      {/* Top quick language toggle (leaves room for global gear button on top-right) */}
      <div className="w-full flex items-center justify-start pr-24">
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
      </div>

      {/* Main Hero Panel */}
      <main className="w-full space-y-6">
        <section className="pixel-panel p-5 sm:p-9 text-center space-y-5 relative overflow-hidden">
          <div className="pixel-header-gradient h-2 -mx-5 sm:-mx-9 -mt-5 sm:-mt-9 mb-4 border-b-2 border-sky-400/30" />

          {/* Pixel stadium floodlight emblem header */}
          <div className="flex items-center justify-center gap-4">
            <div className="pixel-panel-emerald p-2.5 animate-stagger-in" style={{ '--stagger': 0 } as CSSProperties}>
              <PixelIcon id="trophy" size={30} />
            </div>
            <div className="pixel-panel-gold p-3 animate-float-bob">
              <PixelIcon id="ball" size={40} />
            </div>
            <div className="pixel-panel-dark border-sky-400/70 p-2.5 animate-stagger-in" style={{ '--stagger': 1 } as CSSProperties}>
              <PixelIcon id="boot" size={30} />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="font-pixel text-[10px] sm:text-xs text-amber-300 tracking-wider drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]">
              16-BIT CHAMPIONSHIP CAREER SANDBOX
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance] drop-shadow-[0_3px_0_rgba(4,9,23,0.9)]">
              {tr(language, I18N.appTitle.en, I18N.appTitle.th)}
            </h1>
            <p className="text-sm sm:text-base font-bold text-emerald-300">
              {tr(language, I18N.appEdition.en, I18N.appEdition.th)}
            </p>
          </div>

          {/* Animated 16-bit Broadcast Marquee Ticker */}
          <div className="pixel-ticker-viewport pixel-panel-dark border-cyan-500/40 py-1.5 px-2 text-[11px] font-bold text-cyan-200">
            <div className="pixel-ticker-track">
              <span>{tr(language, '1 IN 8,000,000,000 FATE ORIGIN', 'ชะตาชีวิต 1 ใน 8,000,000,000 คน')}</span>
              <span className="text-amber-300">{tr(language, '60 FPS DYNAMIC 2D PIXEL MATCH', 'แมตช์พิกเซล 2D เคลื่อนไหวลื่นไหล 60 FPS')}</span>
              <span className="text-emerald-300">{tr(language, '32 NATIONS · 38 LEAGUES · 410+ CLUBS · 30 BADGES', '32 ชาติ · 38 ลีก · 410+ สโมสร · 30 ตราความสำเร็จ')}</span>
              <span className="text-sky-300">{tr(language, '64x64 ETHERIA PIXEL PORTRAIT STUDIO', 'สตูดิโอพอร์ตเทรตพิกเซล 64x64')}</span>
              <span>{tr(language, '1 IN 8,000,000,000 FATE ORIGIN', 'ชะตาชีวิต 1 ใน 8,000,000,000 คน')}</span>
              <span className="text-amber-300">{tr(language, '60 FPS DYNAMIC 2D PIXEL MATCH', 'แมตช์พิกเซล 2D เคลื่อนไหวลื่นไหล 60 FPS')}</span>
              <span className="text-emerald-300">{tr(language, '32 NATIONS · 38 LEAGUES · 410+ CLUBS · 30 BADGES', '32 ชาติ · 38 ลีก · 410+ สโมสร · 30 ตราความสำเร็จ')}</span>
              <span className="text-sky-300">{tr(language, '64x64 ETHERIA PIXEL PORTRAIT STUDIO', 'สตูดิโอพอร์ตเทรตพิกเซล 64x64')}</span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {tr(
              language,
              'Every life begins with a random roll across 8 billion souls. Rise from dusty street pitches to World Cup glory, manage your off-pitch life, and forge an unforgettable football legacy.',
              'ทุกชีวิตเริ่มต้นจากการสุ่มชะตาในหมู่ประชากร 8,000,000,000 คน ไต่เต้าจากสนามดินสู่เวที World Cup บริหารชีวิตนอกสนาม และสร้างตำนานลูกหนังของคุณเอง',
            )}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={() => {
                pixelAudio.unlock();
                pixelAudio.playSfx('whistle');
                onStartNewCareer();
              }}
              className="pixel-btn pixel-btn-emerald px-6 py-3 text-sm sm:text-base font-bold flex items-center gap-2 min-h-[48px]"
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
              className="pixel-btn pixel-btn-gold px-5 py-3 text-sm font-bold flex items-center gap-2 min-h-[48px]"
            >
              <PixelIcon id="crown" size={18} />
              <span>
                {tr(language, I18N.hallOfFame.en, I18N.hallOfFame.th)} (
                <AnimatedNumber value={hofCount} />)
              </span>
            </button>
          </div>
        </section>

        {/* Save Slots Section */}
        <section className="pixel-panel p-4 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2 border-b border-sky-400/25 pb-2">
            <PixelIcon id="save" size={18} />
            <h2 className="text-sm sm:text-base font-bold text-amber-300">
              {tr(language, I18N.continueCareer.en, I18N.continueCareer.th)}
            </h2>
          </div>

          {saveSlots.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-300 py-3">
              {tr(language, I18N.noEmptySaveSlots.en, I18N.noEmptySaveSlots.th)}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {saveSlots.map((slot, idx) => {
                const club = resolveFixtureClub(slot.player.contract.clubId, slot.world);
                return (
                  <div
                    key={slot.slotId}
                    style={{ '--stagger': idx } as CSSProperties}
                    className="pixel-panel-dark animate-stagger-in p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PixelPortrait
                        appearance={slot.player.appearance}
                        kitPrimary={club?.primaryColor}
                        kitSecondary={club?.secondaryColor}
                        kitAccent={club?.accentColor}
                        kitPattern={club?.kitPattern}
                        size={58}
                      />
                      <div className="min-w-0 space-y-0.5">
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
                          <span className="text-slate-400">·</span>
                          <span className="text-amber-300 tabular-nums shrink-0">
                            {slot.player.primaryRole} · OVR{' '}
                            <AnimatedNumber value={slot.player.ovr} />
                          </span>
                        </div>
                        <p className="text-[11px] text-sky-200/80">
                          {tr(
                            language,
                            `Season ${slot.world.season} · Age ${slot.player.age}`,
                            `ฤดูกาล ${slot.world.season} · อายุ ${slot.player.age} ปี`,
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.unlock();
                          pixelAudio.playSfx('swoosh');
                          onLoadSlot(slot);
                        }}
                        className="pixel-btn pixel-btn-sapphire px-3.5 py-1.5 text-xs font-bold"
                      >
                        {tr(language, 'Load', 'โหลดเซฟ')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onDeleteSlot(slot.slotId);
                        }}
                        className="pixel-btn pixel-btn-crimson px-3.5 py-1 text-[11px] font-bold"
                      >
                        {tr(language, 'Delete', 'ลบ')}
                      </button>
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
