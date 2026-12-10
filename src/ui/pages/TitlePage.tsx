import type { CSSProperties } from 'react';
import { I18N, tr } from '../../data/i18n';
import { pixelAudio } from '../../engine/audio';
import type { Language, SaveSlot } from '../../engine/types';
import { AnimatedNumber } from '../PixelFx';
import { PixelIcon } from '../PixelIcon';
import { PixelPortrait } from '../PixelPortrait';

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
          className="pixel-btn bg-slate-800 text-slate-100 px-3.5 py-2 text-xs font-bold flex items-center gap-2 min-h-[40px]"
        >
          <PixelIcon id="globe" size={16} />
          <span>{language === 'th' ? 'TH / EN' : 'EN / TH'}</span>
        </button>
      </div>

      {/* Main Hero Panel */}
      <main className="w-full space-y-6">
        <section className="pixel-panel p-5 sm:p-9 text-center space-y-5 relative overflow-hidden">
          {/* Pixel stadium floodlight emblem header */}
          <div className="flex items-center justify-center gap-4">
            <div className="pixel-panel-dark p-2">
              <PixelIcon id="trophy" size={30} />
            </div>
            <div className="pixel-panel-gold p-2.5">
              <PixelIcon id="ball" size={38} />
            </div>
            <div className="pixel-panel-dark p-2">
              <PixelIcon id="boot" size={30} />
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="font-pixel text-[10px] sm:text-xs text-amber-400 tracking-wider">
              16-BIT CHAMPIONSHIP CAREER SANDBOX
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance]">
              {tr(language, I18N.appTitle.en, I18N.appTitle.th)}
            </h1>
            <p className="text-sm sm:text-base font-bold text-emerald-400">
              {tr(language, I18N.appEdition.en, I18N.appEdition.th)}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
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
              className="pixel-btn bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 text-sm sm:text-base font-bold flex items-center gap-2 min-h-[48px]"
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
              className="pixel-btn bg-amber-600 hover:bg-amber-500 text-slate-950 px-5 py-3 text-sm font-bold flex items-center gap-2 min-h-[48px]"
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
          <div className="flex items-center gap-2 border-b-2 border-slate-700 pb-2">
            <PixelIcon id="save" size={18} />
            <h2 className="text-sm sm:text-base font-bold text-amber-300">
              {tr(language, I18N.continueCareer.en, I18N.continueCareer.th)}
            </h2>
          </div>

          {saveSlots.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-400 py-3">
              {tr(language, I18N.noEmptySaveSlots.en, I18N.noEmptySaveSlots.th)}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {saveSlots.map((slot, idx) => {
                const club = slot.world.clubs[slot.player.contract.clubId];
                return (
                  <div
                    key={slot.slotId}
                    style={{ '--stagger': idx } as CSSProperties}
                    className="pixel-panel-dark animate-stagger-in p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <PixelPortrait
                        appearance={slot.player.appearance}
                        kitPrimary={club?.primaryColor}
                        kitSecondary={club?.secondaryColor}
                        kitAccent={club?.accentColor}
                        size={56}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {slot.player.name}
                        </p>
                        <p className="text-xs text-emerald-400 truncate">
                          {club?.name ?? '-'} · {slot.player.primaryRole} · OVR{' '}
                          <AnimatedNumber value={slot.player.ovr} />
                        </p>
                        <p className="text-[11px] text-slate-400">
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
                        className="pixel-btn bg-sky-700 text-white px-3.5 py-1.5 text-xs font-bold"
                      >
                        {tr(language, 'Load', 'โหลดเซฟ')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onDeleteSlot(slot.slotId);
                        }}
                        className="pixel-btn bg-rose-900 text-rose-100 px-3.5 py-1 text-[11px] font-bold"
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
