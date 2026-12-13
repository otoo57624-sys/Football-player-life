import { useEffect, useMemo, useRef, useState } from 'react';
import { I18N, enforceThaiBilateralSpacing, tr } from '../data/i18n';
import {
  MUSIC_CATALOG,
  MUSIC_MOOD_LABELS,
  getTrackTitle,
} from '../data/musicCatalog';
import { pixelAudio } from '../engine/audio';
import type { Language, MusicMood, SettingsState, ThaiFont } from '../engine/types';
import { PixelIcon } from './PixelIcon';

type SettingsModalProps = {
  settings: SettingsState;
  autoFitScale?: number;
  onUpdate: (next: SettingsState) => void;
  hasActiveGame: boolean;
  onSaveNow?: () => void;
  onExportJson?: () => void;
  onImportJson?: (raw: string) => boolean;
  onReturnToTitle?: () => void;
};

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const MOOD_FILTERS: { id: 'all' | MusicMood; en: string; th: string }[] = [
  {
    id: 'all',
    en: `All (${MUSIC_CATALOG.length})`,
    th: `ทั้งหมด (${MUSIC_CATALOG.length})`,
  },
  { id: 'title_anthem', ...MUSIC_MOOD_LABELS.title_anthem },
  { id: 'hub_upbeat', ...MUSIC_MOOD_LABELS.hub_upbeat },
  { id: 'training_drive', ...MUSIC_MOOD_LABELS.training_drive },
  { id: 'life_chill', ...MUSIC_MOOD_LABELS.life_chill },
  { id: 'match_hype', ...MUSIC_MOOD_LABELS.match_hype },
  { id: 'derby_boss', ...MUSIC_MOOD_LABELS.derby_boss },
  { id: 'triumph_legacy', ...MUSIC_MOOD_LABELS.triumph_legacy },
];

export function GlobalSettingsButton({
  settings,
  autoFitScale = 1,
  onUpdate,
  hasActiveGame,
  onSaveNow,
  onExportJson,
  onImportJson,
  onReturnToTitle,
}: SettingsModalProps) {
  const [open, setOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [moodFilter, setMoodFilter] = useState<'all' | MusicMood>('all');
  const [, setAudioTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lang = settings.language;

  useEffect(() => {
    if (!open) return;
    const unsub = pixelAudio.subscribe(() => setAudioTick((v) => v + 1));
    const progressTimer = window.setInterval(() => {
      if (pixelAudio.isRealAudioActive()) {
        setAudioTick((v) => v + 1);
      }
    }, 500);
    return () => {
      unsub();
      window.clearInterval(progressTimer);
    };
  }, [open]);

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

  const playbackState = pixelAudio.getPlaybackState();
  const currentTrack = pixelAudio.getCurrentTrack();
  const trackProgress = pixelAudio.getTrackProgress();
  const audioMode = settings.audioMode ?? playbackState.audioMode;
  const loopMode = settings.jukeboxLoop ?? playbackState.loopMode;

  const filteredTracks = useMemo(() => {
    if (moodFilter === 'all') return MUSIC_CATALOG;
    return MUSIC_CATALOG.filter((t) => t.mood === moodFilter);
  }, [moodFilter]);

  const effectivePercent = settings.autoFit
    ? Math.round(autoFitScale * 100)
    : settings.uiScale;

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
        className="fixed top-2 right-2 sm:top-3 sm:right-3 z-[70] pixel-btn pixel-btn-slate text-amber-300 px-3 py-2 flex items-center gap-2 text-xs font-bold min-h-[42px]"
      >
        <PixelIcon id="gear" size={18} />
        <span className="hidden sm:inline">{tr(lang, I18N.settings.en, I18N.settings.th)}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[75] bg-black/85 backdrop-blur-[1px] flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="pixel-panel animate-modal-in w-full max-w-2xl p-4 sm:p-5 text-slate-100 max-h-[92vh] overflow-y-auto space-y-4">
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

            {/* Language & Thai Display Font */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  {tr(lang, I18N.language.en, I18N.language.th)}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLang('th')}
                    className={`pixel-btn py-2 px-3 text-xs sm:text-sm font-bold ${
                      settings.language === 'th' ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                    }`}
                  >
                    ภาษาไทย (TH)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`pixel-btn py-2 px-3 text-xs sm:text-sm font-bold ${
                      settings.language === 'en' ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                    }`}
                  >
                    English (EN)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  {tr(lang, I18N.thaiFont.en, I18N.thaiFont.th)}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'chakra', label: 'Chakra' },
                      { id: 'noto-serif', label: 'Noto Serif' },
                      { id: 'ibm-plex', label: 'IBM Plex' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFont(f.id)}
                      className={`pixel-btn py-2 px-1.5 text-[11px] font-bold ${
                        settings.thaiFont === f.id ? 'pixel-btn-gold' : 'pixel-btn-slate'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Display Scale: Auto vs Manual Mode */}
            <div className="space-y-2.5 pixel-panel-dark p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-200">
                  {enforceThaiBilateralSpacing(
                    tr(
                      lang,
                      `Display Scale (${effectivePercent}%)`,
                      `โหมดปรับขนาดหน้าจอ (${effectivePercent}%)`,
                    ),
                  )}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      onUpdate({ ...settings, autoFit: true });
                    }}
                    className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                      settings.autoFit ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(lang, 'Auto Fit', 'โหมดอัตโนมัติ (พอดีจอ)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      onUpdate({ ...settings, autoFit: false });
                    }}
                    className={`pixel-btn px-2.5 py-1 text-[11px] font-bold ${
                      !settings.autoFit ? 'pixel-btn-gold' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(lang, 'Manual Scale', 'โหมดปรับขนาดเอง')}
                  </button>
                </div>
              </div>

              {!settings.autoFit && (
                <div className="space-y-2 pt-1">
                  <input
                    type="range"
                    min={50}
                    max={150}
                    step={5}
                    value={settings.uiScale}
                    onChange={(e) =>
                      onUpdate({ ...settings, uiScale: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400"
                  />
                  <div className="grid grid-cols-6 gap-1">
                    {[75, 90, 100, 115, 125, 150].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          pixelAudio.playSfx('click');
                          onUpdate({ ...settings, uiScale: pct });
                        }}
                        className={`pixel-btn py-1 text-[10px] font-bold ${
                          settings.uiScale === pct ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Volume Controls */}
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

            {/* Stadium & 16-Bit Jukebox (Real MP3 Audio + 30 Original Chiptune Tracks) */}
            <div className="pixel-panel-dark p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <PixelIcon id="music" size={16} />
                  <span className="text-xs font-bold text-amber-300">
                    {enforceThaiBilateralSpacing(
                      tr(lang, 'Stadium & 16-Bit Jukebox', 'เครื่องเล่นเพลงสนาม & 16-Bit Jukebox'),
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.unlock();
                      pixelAudio.playSfx('click');
                      pixelAudio.setAudioMode('auto');
                      onUpdate({ ...settings, audioMode: 'auto' });
                    }}
                    className={`pixel-btn px-2 py-1 text-[10px] font-bold ${
                      audioMode === 'auto' ? 'pixel-btn-emerald' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(lang, 'Auto Mood', 'Auto Mood (เปลี่ยนตามฉาก)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.unlock();
                      pixelAudio.playSfx('click');
                      pixelAudio.setAudioMode('manual');
                      onUpdate({
                        ...settings,
                        audioMode: 'manual',
                        selectedTrackId: currentTrack.id,
                      });
                    }}
                    className={`pixel-btn px-2 py-1 text-[10px] font-bold ${
                      audioMode === 'manual' ? 'pixel-btn-gold' : 'pixel-btn-slate'
                    }`}
                  >
                    {tr(lang, 'Manual Track', 'เลือกเพลงเอง')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      const nextLoop = loopMode === 'playlist' ? 'single' : 'playlist';
                      pixelAudio.setLoopMode(nextLoop);
                      onUpdate({ ...settings, jukeboxLoop: nextLoop });
                    }}
                    className="pixel-btn pixel-btn-sapphire px-2 py-1 text-[10px] font-bold"
                  >
                    {loopMode === 'playlist'
                      ? tr(lang, 'Loop: Playlist', 'วน: รายการเพลง')
                      : tr(lang, 'Loop: Single', 'วน: เพลงเดียว')}
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-slate-300 leading-relaxed">
                {enforceThaiBilateralSpacing(
                  tr(
                    lang,
                    'Auto Mood plays the real main anthem on main screens and automatically falls back to 16-bit synth in scenes without MP3 files.',
                    'โหมด Auto Mood จะเล่นเพลงหลักฉบับจริงในฉากหลัก และใช้เพลงสังเคราะห์ 16-Bit สำรองอัตโนมัติในฉากที่ยังไม่มีไฟล์เพลง',
                  ),
                )}
              </p>

              {/* Now Playing Bar + Play/Pause + Prev/Next */}
              <div className="bg-slate-950/90 border border-sky-400/35 px-2.5 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-sky-300 font-bold">
                    <span
                      className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase ${
                        playbackState.loadingRealAudio
                          ? 'bg-amber-950/80 border-amber-400 text-amber-200 animate-pulse'
                          : playbackState.usingRealAudio
                            ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300'
                            : 'bg-indigo-950/80 border-sky-400/60 text-sky-200'
                      }`}
                    >
                      {playbackState.loadingRealAudio
                        ? tr(lang, 'LOADING MP3...', 'กำลังโหลด MP3...')
                        : playbackState.usingRealAudio
                          ? tr(lang, 'REAL AUDIO MP3', 'ไฟล์เพลงจริง MP3')
                          : tr(lang, '16-BIT SYNTH', 'สังเคราะห์ 16-Bit')}
                    </span>
                    <span>
                      {tr(
                        lang,
                        MUSIC_MOOD_LABELS[currentTrack.mood].en,
                        MUSIC_MOOD_LABELS[currentTrack.mood].th,
                      )}{' '}
                      ·{' '}
                      {playbackState.usingRealAudio && trackProgress.duration > 0
                        ? `${formatSeconds(trackProgress.currentTime)} / ${formatSeconds(trackProgress.duration)}`
                        : `${currentTrack.bpm} BPM`}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-amber-200 truncate">
                    {getTrackTitle(currentTrack, lang)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      const id = pixelAudio.prevTrack();
                      onUpdate({ ...settings, selectedTrackId: id });
                    }}
                    className="pixel-btn pixel-btn-slate px-2 py-1 text-[11px] font-bold"
                    aria-label="Previous track"
                  >
                    &lt;
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      pixelAudio.togglePause();
                    }}
                    className={`pixel-btn px-2.5 py-1 text-[10px] font-bold ${
                      playbackState.paused ? 'pixel-btn-emerald' : 'pixel-btn-gold'
                    }`}
                  >
                    {playbackState.paused
                      ? tr(lang, 'Play', 'เล่น')
                      : tr(lang, 'Pause', 'พัก')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      const id = pixelAudio.nextTrack();
                      onUpdate({ ...settings, selectedTrackId: id });
                    }}
                    className="pixel-btn pixel-btn-slate px-2 py-1 text-[11px] font-bold"
                    aria-label="Next track"
                  >
                    &gt;
                  </button>
                </div>
              </div>

              {/* Mood Filter Pills + Track List */}
              <div className="flex flex-wrap gap-1">
                {MOOD_FILTERS.map((mf) => (
                  <button
                    key={mf.id}
                    type="button"
                    onClick={() => {
                      pixelAudio.playSfx('click');
                      setMoodFilter(mf.id);
                    }}
                    className={`pixel-btn px-2 py-0.5 text-[10px] font-bold ${
                      moodFilter === mf.id ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
                    }`}
                  >
                    {enforceThaiBilateralSpacing(tr(lang, mf.en, mf.th))}
                  </button>
                ))}
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                {filteredTracks.map((trk, idx) => {
                  const isActive = trk.id === currentTrack.id;
                  const hasRealAudio = Boolean(trk.audioSrc);
                  return (
                    <button
                      key={trk.id}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        pixelAudio.setAudioMode('manual');
                        pixelAudio.selectTrack(trk.id);
                        onUpdate({
                          ...settings,
                          audioMode: 'manual',
                          selectedTrackId: trk.id,
                        });
                      }}
                      className={`w-full text-left px-2.5 py-1.5 border text-xs flex items-center justify-between gap-2 transition-colors ${
                        isActive
                          ? 'bg-amber-950/60 border-amber-400 text-amber-200 font-bold'
                          : hasRealAudio
                            ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-100 hover:border-amber-400/70'
                            : 'bg-slate-950/65 border-slate-800 text-slate-300 hover:border-sky-400/50'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        {hasRealAudio && (
                          <span className="px-1 py-0.5 text-[9px] font-bold bg-emerald-600/35 border border-emerald-400 text-emerald-200 shrink-0">
                            MP3
                          </span>
                        )}
                        <span className="truncate">
                          {idx + 1}. {getTrackTitle(trk, lang)}
                        </span>
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                        {hasRealAudio
                          ? tr(lang, 'Real Song', 'ไฟล์เพลงจริง')
                          : `${trk.bpm} BPM`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Match Speed (1x..5x) & Motion Accessibility */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-300">
                  {tr(lang, I18N.matchSpeed.en, I18N.matchSpeed.th)} (1x - 5x)
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        pixelAudio.playSfx('click');
                        onUpdate({ ...settings, matchSpeed: spd });
                      }}
                      className={`pixel-btn py-1.5 text-xs font-bold ${
                        settings.matchSpeed === spd ? 'pixel-btn-sapphire' : 'pixel-btn-slate'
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
