import {
  MUSIC_CATALOG,
  type MusicTrackSpec,
  findMusicTrack,
  getTracksByMood,
} from '../data/musicCatalog';
import type {
  AudioPlaybackMode,
  JukeboxLoopMode,
  MusicMood,
  SettingsState,
} from './types';

export type BgmTrack = 'title' | 'menu' | 'match' | 'final' | 'legacy';

export type SfxKind =
  | 'click'
  | 'whistle'
  | 'kick'
  | 'post'
  | 'goal'
  | 'roar'
  | 'groan'
  | 'camera'
  | 'stamp'
  | 'injury'
  | 'reroll'
  | 'hover'
  | 'swoosh'
  | 'coin'
  | 'celebrate'
  | 'cutin_goal'
  | 'cutin_assist'
  | 'cutin_save'
  | 'sig_flame'
  | 'sig_lightning'
  | 'sig_thread'
  | 'sig_wall'
  | 'sig_meteor';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function legacyTrackToMood(track: BgmTrack): MusicMood {
  switch (track) {
    case 'title':
      return 'title_anthem';
    case 'match':
      return 'match_hype';
    case 'final':
      return 'derby_boss';
    case 'legacy':
      return 'triumph_legacy';
    case 'menu':
    default:
      return 'hub_upbeat';
  }
}

class PixelAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: SettingsState = {
    language: 'th',
    thaiFont: 'chakra',
    uiScale: 100,
    autoFit: true,
    bgmVolume: 0.4,
    sfxVolume: 0.65,
    bgmMuted: false,
    sfxMuted: false,
    matchSpeed: 1,
    audioMode: 'auto',
    jukeboxLoop: 'playlist',
    selectedTrackId: MUSIC_CATALOG[0]!.id,
  };

  private audioMode: AudioPlaybackMode = 'auto';
  private loopMode: JukeboxLoopMode = 'playlist';
  private currentMood: MusicMood = 'title_anthem';
  private currentTrackId: string = MUSIC_CATALOG[0]!.id;
  private stepIdx = 0;
  private barLoopsDone = 0;
  private timerId: number | null = null;
  private unlocked = false;
  private listeners: Set<() => void> = new Set();

  private notify(): void {
    for (const fn of this.listeners) {
      try {
        fn();
      } catch {
        /* ignore subscriber error */
      }
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return null;
        this.ctx = new AudioCtor();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private getOrCreateNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  public unlock(): void {
    this.unlocked = true;
    this.ensureContext();
    this.startLoopIfNeeded();
  }

  public updateSettings(next: SettingsState): void {
    const prevTrackId = this.currentTrackId;
    const prevMode = this.audioMode;

    this.settings = next;
    this.audioMode = next.audioMode === 'manual' ? 'manual' : 'auto';
    this.loopMode = next.jukeboxLoop === 'single' ? 'single' : 'playlist';

    if (this.audioMode === 'manual' && next.selectedTrackId) {
      const target = findMusicTrack(next.selectedTrackId);
      if (target.id !== this.currentTrackId) {
        this.currentTrackId = target.id;
        this.stepIdx = 0;
        this.barLoopsDone = 0;
      }
    } else if (prevMode === 'manual' && this.audioMode === 'auto') {
      const pool = getTracksByMood(this.currentMood);
      if (pool.length > 0 && !pool.some((t) => t.id === this.currentTrackId)) {
        this.currentTrackId = pool[0]!.id;
        this.stepIdx = 0;
        this.barLoopsDone = 0;
      }
    }

    if (this.settings.bgmMuted || this.settings.bgmVolume <= 0) {
      this.stopLoop();
    } else if (this.unlocked) {
      if (prevTrackId !== this.currentTrackId && this.timerId !== null) {
        this.stopLoop();
      }
      this.startLoopIfNeeded();
    }
  }

  public setAudioMode(mode: AudioPlaybackMode): void {
    if (this.audioMode === mode) return;
    this.audioMode = mode;
    if (mode === 'auto') {
      const pool = getTracksByMood(this.currentMood);
      if (pool.length > 0 && !pool.some((t) => t.id === this.currentTrackId)) {
        this.currentTrackId = pool[0]!.id;
        this.stepIdx = 0;
        this.barLoopsDone = 0;
        this.restartLoopIfPlaying();
      }
    }
    this.notify();
  }

  public setLoopMode(mode: JukeboxLoopMode): void {
    this.loopMode = mode;
    this.notify();
  }

  public setMood(mood: MusicMood): void {
    this.currentMood = mood;
    if (this.audioMode === 'manual') {
      return;
    }
    const pool = getTracksByMood(mood);
    if (pool.length === 0) return;
    const alreadyInMood = pool.some((t) => t.id === this.currentTrackId);
    if (!alreadyInMood) {
      this.currentTrackId = pool[0]!.id;
      this.stepIdx = 0;
      this.barLoopsDone = 0;
      this.restartLoopIfPlaying();
      this.notify();
    }
  }

  public setTrack(track: BgmTrack): void {
    this.setMood(legacyTrackToMood(track));
  }

  public selectTrack(trackId: string): void {
    const resolved = findMusicTrack(trackId);
    this.currentTrackId = resolved.id;
    this.stepIdx = 0;
    this.barLoopsDone = 0;
    this.restartLoopIfPlaying();
    this.notify();
  }

  public nextTrack(): string {
    const pool =
      this.audioMode === 'auto' ? getTracksByMood(this.currentMood) : MUSIC_CATALOG;
    const idx = pool.findIndex((t) => t.id === this.currentTrackId);
    const nextIdx = idx >= 0 ? (idx + 1) % pool.length : 0;
    const next = pool[nextIdx] ?? MUSIC_CATALOG[0]!;
    this.currentTrackId = next.id;
    this.stepIdx = 0;
    this.barLoopsDone = 0;
    this.restartLoopIfPlaying();
    this.notify();
    return next.id;
  }

  public prevTrack(): string {
    const pool =
      this.audioMode === 'auto' ? getTracksByMood(this.currentMood) : MUSIC_CATALOG;
    const idx = pool.findIndex((t) => t.id === this.currentTrackId);
    const prevIdx = idx >= 0 ? (idx - 1 + pool.length) % pool.length : 0;
    const prev = pool[prevIdx] ?? MUSIC_CATALOG[0]!;
    this.currentTrackId = prev.id;
    this.stepIdx = 0;
    this.barLoopsDone = 0;
    this.restartLoopIfPlaying();
    this.notify();
    return prev.id;
  }

  public getCurrentTrack(): MusicTrackSpec {
    return findMusicTrack(this.currentTrackId);
  }

  public getPlaybackState(): {
    audioMode: AudioPlaybackMode;
    loopMode: JukeboxLoopMode;
    mood: MusicMood;
    trackId: string;
  } {
    return {
      audioMode: this.audioMode,
      loopMode: this.loopMode,
      mood: this.currentMood,
      trackId: this.currentTrackId,
    };
  }

  private restartLoopIfPlaying(): void {
    if (this.timerId !== null) {
      this.stopLoop();
      this.startLoopIfNeeded();
    }
  }

  private stopLoop(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private startLoopIfNeeded(): void {
    if (typeof window === 'undefined') return;
    if (this.settings.bgmMuted || this.settings.bgmVolume <= 0) return;
    if (this.timerId !== null) return;
    const track = this.getCurrentTrack();
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);
    this.timerId = window.setInterval(() => {
      this.tickBgm();
    }, stepMs);
  }

  private tickBgm(): void {
    if (this.settings.bgmMuted || this.settings.bgmVolume <= 0) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const track = this.getCurrentTrack();
      const len = track.lead.length;
      const idx = this.stepIdx % len;
      const leadNote = track.lead[idx] ?? 0;
      const harmNote = track.harmony[idx % track.harmony.length] ?? 0;
      const bassNote = track.bass[idx % track.bass.length] ?? 0;
      const drumChar = track.drums[idx % track.drums.length] ?? '.';

      this.stepIdx = (this.stepIdx + 1) % len;
      if (this.stepIdx === 0) {
        this.barLoopsDone += 1;
        if (this.loopMode === 'playlist' && this.barLoopsDone >= 4) {
          this.barLoopsDone = 0;
          this.nextTrack();
          return;
        }
      }

      const now = ctx.currentTime;
      const masterVol = Math.max(0.001, this.settings.bgmVolume * 0.075);

      // Channel 1: Lead Synth
      if (leadNote > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.leadWave;
        osc.frequency.setValueAtTime(midiToFreq(leadNote), now);
        gain.gain.setValueAtTime(masterVol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      // Channel 2: Harmony / Arpeggio
      if (harmNote > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.harmonyWave;
        osc.frequency.setValueAtTime(midiToFreq(harmNote), now);
        gain.gain.setValueAtTime(masterVol * 0.45, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      }

      // Channel 3: Bassline
      if (bassNote > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.bassWave;
        osc.frequency.setValueAtTime(midiToFreq(bassNote), now);
        gain.gain.setValueAtTime(masterVol * 1.1, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      }

      // Channel 4: 16-bit Chiptune Percussion
      if (drumChar === 'K') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.075);
        gain.gain.setValueAtTime(masterVol * 1.25, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.085);
      } else if (drumChar === 'S') {
        const src = ctx.createBufferSource();
        src.buffer = this.getOrCreateNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1950, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(masterVol * 0.65, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.07);
      } else if (drumChar === 'H') {
        const src = ctx.createBufferSource();
        src.buffer = this.getOrCreateNoiseBuffer(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(5200, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(masterVol * 0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
        src.stop(now + 0.032);
      }
    } catch {
      /* ignore audio playback interruption */
    }
  }

  public playSfx(kind: SfxKind): void {
    if (this.settings.sfxMuted || this.settings.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const vol = Math.max(0.001, this.settings.sfxVolume * 0.18);

      const tone = (
        type: OscillatorType,
        freqStart: number,
        freqEnd: number,
        duration: number,
        delay = 0,
        gainScale = 1,
      ) => {
        if (!Number.isFinite(freqStart) || !Number.isFinite(freqEnd) || !Number.isFinite(duration) || duration <= 0) {
          return;
        }
        const safeStart = Math.max(20, freqStart);
        const safeEnd = Math.max(30, freqEnd);
        const safeDur = Math.max(0.01, duration);
        const safeDelay = Math.max(0, delay);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(safeStart, now + safeDelay);
        osc.frequency.exponentialRampToValueAtTime(safeEnd, now + safeDelay + safeDur);
        gain.gain.setValueAtTime(Math.max(0.001, vol * gainScale), now + safeDelay);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + safeDelay + safeDur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + safeDelay);
        osc.stop(now + safeDelay + safeDur + 0.01);
      };

      const noiseBurst = (duration: number, filterFreq: number, gainScale = 0.7) => {
        const safeDur = Math.max(0.01, Number.isFinite(duration) ? duration : 0.05);
        const safeFreq = Math.max(40, Number.isFinite(filterFreq) ? filterFreq : 800);
        const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * safeDur));
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(safeFreq, now);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(Math.max(0.001, vol * gainScale), now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + safeDur);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start(now);
        source.stop(now + safeDur + 0.01);
      };

      switch (kind) {
      case 'click':
        tone('square', 680, 920, 0.045, 0, 0.65);
        break;
      case 'reroll':
        tone('square', 440, 660, 0.06, 0, 0.7);
        tone('square', 660, 880, 0.06, 0.06, 0.7);
        tone('square', 880, 1175, 0.09, 0.12, 0.8);
        break;
      case 'whistle':
        tone('square', 2650, 2900, 0.11, 0, 0.55);
        tone('square', 2850, 2550, 0.14, 0.12, 0.55);
        break;
      case 'kick':
        tone('triangle', 190, 55, 0.11, 0, 1.2);
        noiseBurst(0.04, 800, 0.4);
        break;
      case 'post':
        tone('square', 1120, 960, 0.28, 0, 0.9);
        tone('triangle', 560, 480, 0.3, 0, 0.7);
        break;
      case 'goal':
        tone('square', 523, 523, 0.1, 0, 0.9);
        tone('square', 659, 659, 0.1, 0.1, 0.9);
        tone('square', 784, 784, 0.12, 0.2, 0.95);
        tone('square', 1046, 1046, 0.28, 0.32, 1.0);
        noiseBurst(0.5, 1100, 0.8);
        break;
      case 'roar':
        noiseBurst(0.45, 900, 0.75);
        break;
      case 'groan':
        tone('sawtooth', 260, 130, 0.32, 0, 0.65);
        noiseBurst(0.28, 420, 0.45);
        break;
      case 'camera':
        noiseBurst(0.05, 3200, 0.8);
        tone('square', 1400, 700, 0.04, 0, 0.4);
        break;
      case 'stamp':
        tone('triangle', 160, 65, 0.12, 0, 1.1);
        tone('square', 520, 780, 0.08, 0.08, 0.7);
        break;
      case 'injury':
        tone('sawtooth', 380, 140, 0.24, 0, 0.9);
        tone('square', 220, 110, 0.24, 0.12, 0.8);
        break;
      case 'hover':
        tone('triangle', 540, 620, 0.025, 0, 0.22);
        break;
      case 'swoosh':
        noiseBurst(0.08, 1600, 0.45);
        tone('triangle', 320, 640, 0.08, 0, 0.35);
        break;
      case 'coin':
        tone('square', 988, 988, 0.055, 0, 0.55);
        tone('square', 1319, 1319, 0.14, 0.055, 0.65);
        break;
      case 'celebrate':
        tone('square', 523, 523, 0.08, 0, 0.7);
        tone('square', 659, 659, 0.08, 0.08, 0.75);
        tone('square', 784, 784, 0.08, 0.16, 0.8);
        tone('square', 1046, 1046, 0.24, 0.24, 0.9);
        break;
      case 'cutin_goal':
        tone('square', 523.25, 523.25, 0.09, 0, 0.9);
        tone('square', 659.25, 659.25, 0.09, 0.08, 0.95);
        tone('square', 783.99, 783.99, 0.11, 0.16, 1.0);
        tone('square', 1046.5, 1046.5, 0.42, 0.26, 1.05);
        tone('sawtooth', 261.63, 261.63, 0.45, 0.26, 0.55);
        noiseBurst(0.85, 1150, 0.95);
        break;
      case 'cutin_assist':
        tone('triangle', 587.33, 587.33, 0.08, 0, 0.85);
        tone('square', 739.99, 739.99, 0.09, 0.07, 0.9);
        tone('square', 880, 880, 0.12, 0.15, 0.95);
        tone('square', 1174.66, 1174.66, 0.36, 0.25, 1.0);
        noiseBurst(0.68, 1250, 0.8);
        break;
      case 'cutin_save':
        tone('triangle', 220, 90, 0.14, 0, 1.0);
        tone('square', 493.88, 493.88, 0.09, 0.06, 0.85);
        tone('square', 659.25, 659.25, 0.11, 0.14, 0.9);
        tone('square', 987.77, 987.77, 0.38, 0.24, 1.0);
        noiseBurst(0.75, 980, 0.88);
        break;
      case 'sig_flame':
        // Whoosh + roaring fire crackle + blazing D-major chiptune power-chord
        noiseBurst(0.22, 950, 0.88);
        tone('sawtooth', 146.83, 146.83, 0.45, 0.12, 0.72);
        tone('square', 293.66, 293.66, 0.42, 0.12, 0.82);
        tone('square', 440, 440, 0.4, 0.14, 0.85);
        tone('square', 587.33, 1174.66, 0.34, 0.2, 0.95);
        noiseBurst(0.58, 1650, 0.92);
        break;
      case 'sig_lightning':
        // Rapid cyan arc zaps + high-voltage A-fifth power-chord
        tone('square', 1760, 440, 0.06, 0, 0.9);
        tone('square', 1975.5, 659.25, 0.06, 0.06, 0.92);
        noiseBurst(0.18, 3200, 0.82);
        tone('sawtooth', 220, 220, 0.38, 0.12, 0.65);
        tone('square', 440, 440, 0.36, 0.12, 0.88);
        tone('square', 659.25, 1318.5, 0.3, 0.15, 0.95);
        break;
      case 'sig_thread':
        // Radiant compass shimmer + golden C-major 9th arpeggio power-chord
        noiseBurst(0.16, 1800, 0.48);
        tone('triangle', 523.25, 1046.5, 0.12, 0, 0.85);
        tone('square', 783.99, 783.99, 0.38, 0.08, 0.8);
        tone('square', 1046.5, 1046.5, 0.38, 0.11, 0.88);
        tone('triangle', 1318.5, 1318.5, 0.4, 0.15, 0.92);
        break;
      case 'sig_wall':
        // Heavy iron shield seismic slam + metallic clang + G-fifth brass chord
        tone('triangle', 130, 45, 0.26, 0, 1.2);
        noiseBurst(0.28, 520, 0.98);
        tone('square', 196, 196, 0.42, 0.08, 0.85);
        tone('square', 293.66, 293.66, 0.42, 0.08, 0.85);
        tone('square', 392, 587.33, 0.34, 0.14, 0.9);
        tone('triangle', 987.77, 783.99, 0.22, 0.04, 0.6);
        break;
      case 'sig_meteor':
        // Sonic meteor turbine sweep + shockwave boom + triumphant F-power-chord
        noiseBurst(0.22, 1900, 0.78);
        tone('triangle', 260, 1040, 0.16, 0, 0.95);
        tone('sawtooth', 174.61, 174.61, 0.44, 0.14, 0.7);
        tone('square', 349.23, 349.23, 0.42, 0.14, 0.88);
        tone('square', 523.25, 1046.5, 0.36, 0.18, 0.95);
        noiseBurst(0.45, 1350, 0.86);
        break;
      }
    } catch {
      /* ignore audio context exceptions */
    }
  }
}

export const pixelAudio = new PixelAudioEngine();
