import type { SettingsState } from './types';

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
  | 'cutin_save';

type NoteStep = {
  lead: number; // MIDI note, 0 = rest
  bass: number; // MIDI note, 0 = rest
};

const TRACKS: Record<BgmTrack, { bpm: number; steps: NoteStep[] }> = {
  title: {
    bpm: 132,
    steps: [
      { lead: 64, bass: 40 },
      { lead: 67, bass: 0 },
      { lead: 71, bass: 40 },
      { lead: 76, bass: 47 },
      { lead: 74, bass: 43 },
      { lead: 71, bass: 0 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 43 },
      { lead: 64, bass: 40 },
      { lead: 67, bass: 0 },
      { lead: 71, bass: 47 },
      { lead: 74, bass: 50 },
      { lead: 72, bass: 48 },
      { lead: 71, bass: 47 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 43 },
    ],
  },
  menu: {
    bpm: 112,
    steps: [
      { lead: 60, bass: 36 },
      { lead: 64, bass: 0 },
      { lead: 67, bass: 43 },
      { lead: 64, bass: 0 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 0 },
      { lead: 64, bass: 40 },
      { lead: 62, bass: 43 },
      { lead: 60, bass: 36 },
      { lead: 64, bass: 0 },
      { lead: 67, bass: 43 },
      { lead: 72, bass: 48 },
      { lead: 71, bass: 47 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 43 },
      { lead: 62, bass: 38 },
    ],
  },
  match: {
    bpm: 148,
    steps: [
      { lead: 62, bass: 38 },
      { lead: 62, bass: 38 },
      { lead: 65, bass: 41 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 43 },
      { lead: 65, bass: 41 },
      { lead: 64, bass: 40 },
      { lead: 62, bass: 38 },
      { lead: 69, bass: 45 },
      { lead: 69, bass: 45 },
      { lead: 72, bass: 48 },
      { lead: 74, bass: 50 },
      { lead: 72, bass: 48 },
      { lead: 70, bass: 46 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 43 },
    ],
  },
  final: {
    bpm: 156,
    steps: [
      { lead: 64, bass: 40 },
      { lead: 69, bass: 45 },
      { lead: 71, bass: 47 },
      { lead: 76, bass: 52 },
      { lead: 74, bass: 50 },
      { lead: 72, bass: 48 },
      { lead: 71, bass: 47 },
      { lead: 69, bass: 45 },
      { lead: 67, bass: 43 },
      { lead: 71, bass: 47 },
      { lead: 74, bass: 50 },
      { lead: 79, bass: 55 },
      { lead: 76, bass: 52 },
      { lead: 74, bass: 50 },
      { lead: 72, bass: 48 },
      { lead: 71, bass: 47 },
    ],
  },
  legacy: {
    bpm: 92,
    steps: [
      { lead: 60, bass: 36 },
      { lead: 0, bass: 43 },
      { lead: 64, bass: 40 },
      { lead: 67, bass: 43 },
      { lead: 69, bass: 45 },
      { lead: 0, bass: 48 },
      { lead: 67, bass: 43 },
      { lead: 64, bass: 40 },
      { lead: 65, bass: 41 },
      { lead: 64, bass: 40 },
      { lead: 62, bass: 38 },
      { lead: 60, bass: 36 },
      { lead: 59, bass: 35 },
      { lead: 62, bass: 38 },
      { lead: 60, bass: 36 },
      { lead: 0, bass: 36 },
    ],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class PixelAudioEngine {
  private ctx: AudioContext | null = null;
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
  };
  private currentTrack: BgmTrack = 'title';
  private stepIdx = 0;
  private timerId: number | null = null;
  private unlocked = false;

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

  public unlock(): void {
    this.unlocked = true;
    this.ensureContext();
    this.startLoopIfNeeded();
  }

  public updateSettings(next: SettingsState): void {
    this.settings = next;
    if (this.settings.bgmMuted || this.settings.bgmVolume <= 0) {
      this.stopLoop();
    } else if (this.unlocked) {
      this.startLoopIfNeeded();
    }
  }

  public setTrack(track: BgmTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIdx = 0;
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
    const track = TRACKS[this.currentTrack];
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
      const track = TRACKS[this.currentTrack];
      const step = track.steps[this.stepIdx % track.steps.length]!;
      this.stepIdx = (this.stepIdx + 1) % track.steps.length;
      const now = ctx.currentTime;
      const masterVol = Math.max(0.001, this.settings.bgmVolume * 0.08);

      if (step.lead > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(midiToFreq(step.lead), now);
        gain.gain.setValueAtTime(masterVol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      if (step.bass > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(step.bass), now);
        gain.gain.setValueAtTime(masterVol * 1.15, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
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
        // Stadium horn chord + rapid heroic arpeggio + sustained crowd roar
        tone('square', 523.25, 523.25, 0.09, 0, 0.9);
        tone('square', 659.25, 659.25, 0.09, 0.08, 0.95);
        tone('square', 783.99, 783.99, 0.11, 0.16, 1.0);
        tone('square', 1046.5, 1046.5, 0.42, 0.26, 1.05);
        tone('sawtooth', 261.63, 261.63, 0.45, 0.26, 0.55);
        noiseBurst(0.85, 1150, 0.95);
        break;
      case 'cutin_assist':
        // Electric playmaker chime + rising pass chord + crowd cheer
        tone('triangle', 587.33, 587.33, 0.08, 0, 0.85);
        tone('square', 739.99, 739.99, 0.09, 0.07, 0.9);
        tone('square', 880, 880, 0.12, 0.15, 0.95);
        tone('square', 1174.66, 1174.66, 0.36, 0.25, 1.0);
        noiseBurst(0.68, 1250, 0.8);
        break;
      case 'cutin_save':
        // Impact block thud + triumphant emerald GK fanfare + stadium roar
        tone('triangle', 220, 90, 0.14, 0, 1.0);
        tone('square', 493.88, 493.88, 0.09, 0.06, 0.85);
        tone('square', 659.25, 659.25, 0.11, 0.14, 0.9);
        tone('square', 987.77, 987.77, 0.38, 0.24, 1.0);
        noiseBurst(0.75, 980, 0.88);
        break;
      }
    } catch {
      /* ignore audio context exceptions */
    }
  }
}

export const pixelAudio = new PixelAudioEngine();
