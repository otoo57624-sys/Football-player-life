import { useRef, useState } from 'react';
import { I18N, tr } from '../data/i18n';
import { pixelAudio } from '../engine/audio';
import type { Language, SettingsState, ThaiFont } from '../engine/types';
import { PixelIcon } from './PixelIcon';

type SettingsModalProps = {
  settings: SettingsState;
  onUpdate: (next: SettingsState) => void;
  hasActiveGame: boolean;
  onSaveNow?: () => void;
  onExportJson?: () => void;
  onImportJson?: (raw: string) => boolean;
  onReturnToTitle?: () => void;
};

export function GlobalSettingsButton({
  settings,
  onUpdate,
  hasActiveGame,
  onSaveNow,
  onExportJson,
  onImportJson,
  onReturnToTitle,
}: SettingsModalProps) {
  const [open, setOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lang = settings.language;

  const setLang = (language: Language) => {
    pixelAudio.playSfx('click');
    onUpdate({ ...settings, language });
  };

  const setFont = (thaiFont: ThaiFont) => {
    pixelAudio.playSfx('click');
    onUpdate({ ...settings, thaiFont });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportJson) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportJson(String(reader.result ?? ''));
      setStatusMsg(
        ok
          ? tr(lang, 'Save file imported successfully.', 'นำเข้าไฟล์เซฟเรียบร้อยแล้ว')
          : tr(lang, 'Invalid JSON save file.', 'ไฟล์เซฟ JSON ไม่ถูกต้อง'),
      );
    };
    reader.onerror = () => {
      setStatusMsg(tr(lang, 'Failed to read save file.', 'ไม่สามารถอ่านไฟล์เซฟได้'));
    };
    reader.readAsText(file);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          pixelAudio.unlock();
          pixelAudio.playSfx('swoosh');
          setStatusMsg('');
          setOpen(true);
        }}
        aria-label={tr(lang, I18N.settings.en, I18N.settings.th)}
        className="fixed top-3 right-3 z-50 pixel-btn pixel-btn-slate text-amber-300 px-3 py-2 flex items-center gap-2 text-xs font-bold min-h-[42px]"
      >
        <PixelIcon id="gear" size={18} />
        <span className="hidden sm:inline">{tr(lang, I18N.settings.en, I18N.settings.th)}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel animate-modal-in w-full max-w-xl p-4 sm:p-5 text-slate-100 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-400/25 pb-3">
              <div className="flex items-center gap-2">
                <PixelIcon id="gear" size={22} />
                <h2 className="text-base sm:text-lg font-bold text-amber-300">
                  {tr(lang, I18N.settings.en, I18N.settings.th)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  pixelAudio.playSfx('click');
                  setOpen(false);
                }}
                className="pixel-btn pixel-btn-crimson px-3 py-1.5 text-xs font-bold"
              >
                {tr(lang, I18N.close.en, I18N.close.th)}
              </button>
            </div>

            {/* Language */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                {tr(lang, I18N.language.en, I18N.language.th)}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLang('th')}
                  className={`pixel-btn py-2 px-3 text-sm font-bold ${
                    settings.language === 'th'
                      ? 'pixel-btn-emerald'
                      : 'pixel-btn-slate'
                  }`}
                >
                  ภาษาไทย (TH)
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`pixel-btn py-2 px-3 text-sm font-bold ${
                    settings.language === 'en'
                      ? 'pixel-btn-emerald'
                      : 'pixel-btn-slate'
                  }`}
                >
                  English (EN)
                </button>
              </div>
            </div>

            {/* Thai Display Font */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300">
                {tr(lang, I18N.thaiFont.en, I18N.thaiFont.th)}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'chakra', label: 'Chakra Petch' },
                    { id: 'noto-serif', label: 'Noto Serif Thai' },
                    { id: 'ibm-plex', label: 'IBM Plex Sans Thai' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFont(f.id)}
                    className={`pixel-btn py-2 px-2 text-xs font-bold ${
                      settings.thaiFont === f.id
                        ? 'pixel-btn-gold'
                        : 'pixel-btn-slate'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* UI Scale & Auto-Fit */}
            <div className="space-y-2 pixel-panel-dark p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-200">
                  {tr(lang, I18N.uiScale.en, I18N.uiScale.th)}: {settings.uiScale}%
                </span>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.autoFit}
                    onChange={(e) =>
                      onUpdate({ ...settings, autoFit: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span>{tr(lang, I18N.autoFitViewport.en, I18N.autoFitViewport.th)}</span>
                </label>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={settings.uiScale}
                disabled={settings.autoFit}
                onChange={(e) =>
                  onUpdate({ ...settings, uiScale: Number(e.target.value) })
                }
                className="w-full accent-amber-400"
              />
            </div>

            {/* Audio Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="pixel-panel-dark p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <PixelIcon id="music" size={14} />
                    {tr(lang, I18N.bgmVolume.en, I18N.bgmVolume.th)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({ ...settings, bgmMuted: !settings.bgmMuted })
                    }
                    className={`pixel-btn px-2.5 py-1 text-xs font-bold ${
                      settings.bgmMuted ? 'pixel-btn-crimson' : 'pixel-btn-emerald'
                    }`}
                  >
                    {settings.bgmMuted
                      ? tr(lang, I18N.mute.en, I18N.mute.th)
                      : tr(lang, I18N.unmute.en, I18N.unmute.th)}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.bgmVolume * 100)}
                  onChange={(e) =>
                    onUpdate({ ...settings, bgmVolume: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="pixel-panel-dark p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <PixelIcon id={settings.sfxMuted ? 'sound_off' : 'sound_on'} size={14} />
                    {tr(lang, I18N.sfxVolume.en, I18N.sfxVolume.th)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate({ ...settings, sfxMuted: !settings.sfxMuted })
                    }
                    className={`pixel-btn px-2.5 py-1 text-xs font-bold ${
                      settings.sfxMuted ? 'pixel-btn-crimson' : 'pixel-btn-emerald'
                    }`}
                  >
                    {settings.sfxMuted
                      ? tr(lang, I18N.mute.en, I18N.mute.th)
                      : tr(lang, I18N.unmute.en, I18N.unmute.th)}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) =>
                    onUpdate({ ...settings, sfxVolume: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>

            {/* Match Speed & Motion Accessibility */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-300">
                  {tr(lang, I18N.matchSpeed.en, I18N.matchSpeed.th)}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 4] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        onUpdate({ ...settings, matchSpeed: spd });
                      }}
                      className={`pixel-btn py-1.5 text-xs font-bold ${
                        settings.matchSpeed === spd
                          ? 'pixel-btn-sapphire'
                          : 'pixel-btn-slate'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <label className="pixel-panel-dark px-3 py-2.5 flex items-center justify-between gap-2 text-xs cursor-pointer">
                <span className="font-bold text-slate-200">
                  {tr(lang, I18N.reducedMotion.en, I18N.reducedMotion.th)}
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.reducedMotion)}
                  onChange={(e) => {
                    pixelAudio.playSfx('click');
                    onUpdate({ ...settings, reducedMotion: e.target.checked });
                  }}
                  className="w-4 h-4 accent-amber-400"
                />
              </label>
            </div>

            {/* Save & Navigation */}
            <div className="border-t border-sky-400/25 pt-3 flex flex-wrap gap-2">
              {hasActiveGame && onSaveNow && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('stamp');
                    onSaveNow();
                    setStatusMsg(tr(lang, 'Career saved locally.', 'บันทึกความคืบหน้าเรียบร้อยแล้ว'));
                  }}
                  className="pixel-btn pixel-btn-emerald px-3 py-2 text-xs font-bold flex items-center gap-1.5"
                >
                  <PixelIcon id="save" size={14} />
                  {tr(lang, 'Save Career', 'บันทึกเกม')}
                </button>
              )}

              {hasActiveGame && onExportJson && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    onExportJson();
                  }}
                  className="pixel-btn pixel-btn-slate px-3 py-2 text-xs font-bold flex items-center gap-1.5"
                >
                  <PixelIcon id="folder" size={14} />
                  {tr(lang, I18N.exportSave.en, I18N.exportSave.th)}
                </button>
              )}

              {onImportJson && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="pixel-btn pixel-btn-slate px-3 py-2 text-xs font-bold flex items-center gap-1.5"
                  >
                    <PixelIcon id="folder" size={14} />
                    {tr(lang, I18N.importSave.en, I18N.importSave.th)}
                  </button>
                </>
              )}

              {hasActiveGame && onReturnToTitle && (
                <button
                  type="button"
                  onClick={() => {
                    pixelAudio.playSfx('click');
                    setOpen(false);
                    onReturnToTitle();
                  }}
                  className="pixel-btn pixel-btn-gold px-3 py-2 text-xs font-bold ml-auto"
                >
                  {tr(lang, I18N.backToTitle.en, I18N.backToTitle.th)}
                </button>
              )}
            </div>

            {statusMsg && (
              <p className="text-xs font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-700 px-3 py-2">
                {statusMsg}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
