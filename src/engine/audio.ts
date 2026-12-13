import {
  MUSIC_CATALOG,
  type MusicTrackSpec,
  findMusicTrack,
  getAutoMoodPrimaryTrack,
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

const FADE_OUT_MS = 450;
const FADE_IN_MS = 650;
const SYNTH_SWITCH_FADE_OUT_MS = 220;
const FADE_TICK_MS = 25;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function isIosOrIpadOs(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua)) return true;
  // iPadOS 13+ desktop-mode Safari reports MacIntel with touch points > 1
  if (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1) return true;
  return false;
}

function resolveFetchUrl(src: string): string {
  if (typeof window === 'undefined') return src;
  try {
    return new URL(src, window.location.href).href;
  } catch {
    return src;
  }
}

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
  private bgmSynthGain: GainNode | null = null;
  private bgmRealGain: GainNode | null = null;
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
  private paused = false;
  private pendingPlayAfterUnlock = false;
  private listeners: Set<() => void> = new Set();

  // Hybrid HTML5 Audio + Web Audio Real Buffer + 16-Bit Chiptune Synth Crossfade State
  private activeBackend: 'none' | 'html5' | 'webaudio_buffer' | 'synth' = 'none';
  private activeAudio: HTMLAudioElement | null = null;
  private activeAudioTrackId: string | null = null;
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private activeBuffer: AudioBuffer | null = null;
  private activeBufferTrackId: string | null = null;
  private activeBufferStartTime = 0;
  private activeBufferPausedOffset = 0;

  private audioFadeEnvelope = 0;
  private realBufferFadeEnvelope = 0;
  private synthFadeEnvelope = 0;
  private realAudioLoading = false;

  private audioFadeTimerId: number | null = null;
  private realBufferFadeTimerId: number | null = null;
  private synthFadeTimerId: number | null = null;
  private transitionSeq = 0;

  private failedAudioSrcs: Set<string> = new Set();
  private rawArrayBufferCache: Map<string, ArrayBuffer> = new Map();
  private blobUrlCache: Map<string, string> = new Map();
  private decodedBufferCache: Map<string, AudioBuffer> = new Map();
  private pendingFetches: Map<string, Promise<ArrayBuffer>> = new Map();
  private cleanupOutgoingTasks: Set<() => void> = new Set();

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
      if (!this.bgmSynthGain && this.ctx) {
        this.bgmSynthGain = this.ctx.createGain();
        this.bgmSynthGain.gain.setValueAtTime(
          clamp01(this.getEffectiveBgmVolume() * this.synthFadeEnvelope),
          this.ctx.currentTime,
        );
        this.bgmSynthGain.connect(this.ctx.destination);
      }
      if (!this.bgmRealGain && this.ctx) {
        this.bgmRealGain = this.ctx.createGain();
        this.bgmRealGain.gain.setValueAtTime(
          clamp01(this.getEffectiveBgmVolume() * this.realBufferFadeEnvelope),
          this.ctx.currentTime,
        );
        this.bgmRealGain.connect(this.ctx.destination);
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

  private getEffectiveBgmVolume(): number {
    if (this.settings.bgmMuted || this.paused) return 0;
    return clamp01(this.settings.bgmVolume);
  }

  private canPlayRealAudio(track: MusicTrackSpec): boolean {
    if (typeof window === 'undefined') return false;
    if (!track.audioSrc) return false;
    return !this.failedAudioSrcs.has(track.audioSrc);
  }

  private syncSynthGainNode(): void {
    if (!this.ctx || !this.bgmSynthGain) return;
    try {
      const target = clamp01(this.getEffectiveBgmVolume() * this.synthFadeEnvelope);
      this.bgmSynthGain.gain.setValueAtTime(target, this.ctx.currentTime);
    } catch {
      /* ignore Web Audio parameter errors */
    }
  }

  private syncRealBufferGainNode(): void {
    if (!this.ctx || !this.bgmRealGain) return;
    try {
      const target = clamp01(this.getEffectiveBgmVolume() * this.realBufferFadeEnvelope);
      this.bgmRealGain.gain.setValueAtTime(target, this.ctx.currentTime);
    } catch {
      /* ignore Web Audio parameter errors */
    }
  }

  private syncHtml5AudioVolume(): void {
    if (!this.activeAudio) return;
    try {
      this.activeAudio.volume = clamp01(this.getEffectiveBgmVolume() * this.audioFadeEnvelope);
    } catch {
      /* ignore audio volume clamping errors */
    }
  }

  private clearAudioFadeTimer(): void {
    if (this.audioFadeTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.audioFadeTimerId);
      this.audioFadeTimerId = null;
    }
  }

  private clearRealBufferFadeTimer(): void {
    if (this.realBufferFadeTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.realBufferFadeTimerId);
      this.realBufferFadeTimerId = null;
    }
  }

  private clearSynthFadeTimer(): void {
    if (this.synthFadeTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.synthFadeTimerId);
      this.synthFadeTimerId = null;
    }
  }

  private async fetchAudioArrayBuffer(src: string): Promise<ArrayBuffer> {
    const cached = this.rawArrayBufferCache.get(src);
    if (cached) return cached;

    const inflight = this.pendingFetches.get(src);
    if (inflight) return inflight;

    const promise = (async () => {
      const url = resolveFetchUrl(src);
      const res = await fetch(url, { credentials: 'same-origin' });
      if (!res.ok) {
        throw new Error(`Audio HTTP ${res.status}`);
      }
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('text/html')) {
        throw new Error('Unexpected HTML response for audio file');
      }
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 1024) {
        throw new Error('Audio payload too small');
      }
      this.rawArrayBufferCache.set(src, buf);
      if (typeof URL !== 'undefined' && typeof Blob !== 'undefined' && !this.blobUrlCache.has(src)) {
        try {
          const mime = ctype && ctype.startsWith('audio/') ? ctype : 'audio/mpeg';
          const blobUrl = URL.createObjectURL(new Blob([buf], { type: mime }));
          this.blobUrlCache.set(src, blobUrl);
        } catch {
          /* ignore blob URL failure */
        }
      }
      return buf;
    })();

    this.pendingFetches.set(src, promise);
    try {
      return await promise;
    } finally {
      this.pendingFetches.delete(src);
    }
  }

  public prefetchMainTheme(): void {
    if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
    const primary = MUSIC_CATALOG.find((t) => Boolean(t.audioSrc));
    if (!primary?.audioSrc) return;
    void this.fetchAudioArrayBuffer(primary.audioSrc).catch(() => undefined);
  }

  private fadeOutAndDisposeAudio(audio: HTMLAudioElement, durationMs: number): void {
    audio.onended = null;
    audio.onerror = null;
    audio.onloadedmetadata = null;
    audio.onplay = null;
    audio.onpause = null;

    if (typeof window === 'undefined' || durationMs <= 0 || audio.paused || audio.volume <= 0.002) {
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.removeAttribute('src');
        audio.load();
      } catch {
        /* ignore audio teardown error */
      }
      return;
    }

    const startVol = clamp01(audio.volume);
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    let fadeOutTimer: number | null = null;

    const finish = () => {
      if (fadeOutTimer !== null) {
        window.clearInterval(fadeOutTimer);
        fadeOutTimer = null;
      }
      this.cleanupOutgoingTasks.delete(finish);
      try {
        audio.volume = 0;
        audio.pause();
        audio.currentTime = 0;
        audio.removeAttribute('src');
        audio.load();
      } catch {
        /* ignore audio teardown error */
      }
    };

    this.cleanupOutgoingTasks.add(finish);
    fadeOutTimer = window.setInterval(() => {
      step += 1;
      const ratio = Math.max(0, 1 - step / steps);
      try {
        audio.volume = clamp01(startVol * ratio);
      } catch {
        finish();
        return;
      }
      if (step >= steps) {
        finish();
      }
    }, FADE_TICK_MS);
  }

  private fadeOutAndStopBufferSource(durationMs: number, onDone?: () => void): void {
    this.clearRealBufferFadeTimer();
    const outgoingSrc = this.activeBufferSource;
    this.activeBufferSource = null;

    const stopOutgoing = () => {
      if (outgoingSrc) {
        outgoingSrc.onended = null;
        try {
          outgoingSrc.stop();
          outgoingSrc.disconnect();
        } catch {
          /* ignore already stopped source */
        }
      }
    };

    if (
      typeof window === 'undefined' ||
      !outgoingSrc ||
      durationMs <= 0 ||
      this.realBufferFadeEnvelope <= 0.002
    ) {
      stopOutgoing();
      this.realBufferFadeEnvelope = 0;
      this.syncRealBufferGainNode();
      onDone?.();
      return;
    }

    const startEnv = this.realBufferFadeEnvelope;
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    let timer: number | null = null;

    const finish = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
      this.cleanupOutgoingTasks.delete(finish);
      stopOutgoing();
      if (!this.activeBufferSource) {
        this.realBufferFadeEnvelope = 0;
        this.syncRealBufferGainNode();
      }
      onDone?.();
    };

    this.cleanupOutgoingTasks.add(finish);
    timer = window.setInterval(() => {
      // If a new buffer source started during fade-out, immediately stop the old one cleanly
      if (this.activeBufferSource && this.activeBufferSource !== outgoingSrc) {
        finish();
        return;
      }
      step += 1;
      const ratio = Math.max(0, 1 - step / steps);
      this.realBufferFadeEnvelope = startEnv * ratio;
      this.syncRealBufferGainNode();
      if (step >= steps) {
        finish();
      }
    }, FADE_TICK_MS);
  }

  private stopSynthTimer(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private fadeOutSynthAndStop(durationMs: number, onDone?: () => void): void {
    this.clearSynthFadeTimer();
    if (
      typeof window === 'undefined' ||
      this.timerId === null ||
      durationMs <= 0 ||
      this.synthFadeEnvelope <= 0.002
    ) {
      this.synthFadeEnvelope = 0;
      this.syncSynthGainNode();
      this.stopSynthTimer();
      onDone?.();
      return;
    }

    const startEnv = this.synthFadeEnvelope;
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    const seqAtStart = this.transitionSeq;

    this.synthFadeTimerId = window.setInterval(() => {
      if (seqAtStart !== this.transitionSeq && this.activeBackend === 'synth') {
        this.clearSynthFadeTimer();
        return;
      }
      step += 1;
      const ratio = Math.max(0, 1 - step / steps);
      this.synthFadeEnvelope = startEnv * ratio;
      this.syncSynthGainNode();
      if (step >= steps) {
        this.clearSynthFadeTimer();
        if (this.activeBackend !== 'synth' || seqAtStart === this.transitionSeq) {
          this.stopSynthTimer();
        }
        onDone?.();
      }
    }, FADE_TICK_MS);
  }

  private fadeInSynth(durationMs: number): void {
    this.clearSynthFadeTimer();
    if (typeof window === 'undefined' || durationMs <= 0) {
      this.synthFadeEnvelope = 1;
      this.syncSynthGainNode();
      return;
    }
    const startEnv = clamp01(this.synthFadeEnvelope);
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    const seqAtStart = this.transitionSeq;

    this.synthFadeTimerId = window.setInterval(() => {
      if (seqAtStart !== this.transitionSeq || this.activeBackend !== 'synth') {
        this.clearSynthFadeTimer();
        return;
      }
      step += 1;
      const t = Math.min(1, step / steps);
      this.synthFadeEnvelope = startEnv + (1 - startEnv) * t;
      this.syncSynthGainNode();
      if (step >= steps) {
        this.synthFadeEnvelope = 1;
        this.syncSynthGainNode();
        this.clearSynthFadeTimer();
      }
    }, FADE_TICK_MS);
  }

  private fadeInRealBuffer(src: AudioBufferSourceNode, durationMs: number): void {
    this.clearRealBufferFadeTimer();
    if (typeof window === 'undefined' || durationMs <= 0) {
      this.realBufferFadeEnvelope = 1;
      this.syncRealBufferGainNode();
      return;
    }
    const startEnv = clamp01(this.realBufferFadeEnvelope);
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    const seqAtStart = this.transitionSeq;

    this.realBufferFadeTimerId = window.setInterval(() => {
      if (seqAtStart !== this.transitionSeq || this.activeBufferSource !== src) {
        this.clearRealBufferFadeTimer();
        return;
      }
      step += 1;
      const t = Math.min(1, step / steps);
      this.realBufferFadeEnvelope = startEnv + (1 - startEnv) * t;
      this.syncRealBufferGainNode();
      if (step >= steps) {
        this.realBufferFadeEnvelope = 1;
        this.syncRealBufferGainNode();
        this.clearRealBufferFadeTimer();
      }
    }, FADE_TICK_MS);
  }

  private fadeInActiveAudio(audio: HTMLAudioElement, durationMs: number): void {
    this.clearAudioFadeTimer();
    if (typeof window === 'undefined' || durationMs <= 0) {
      this.audioFadeEnvelope = 1;
      this.syncHtml5AudioVolume();
      return;
    }
    const startEnv = clamp01(this.audioFadeEnvelope);
    const steps = Math.max(1, Math.round(durationMs / FADE_TICK_MS));
    let step = 0;
    const seqAtStart = this.transitionSeq;

    this.audioFadeTimerId = window.setInterval(() => {
      if (seqAtStart !== this.transitionSeq || this.activeAudio !== audio) {
        this.clearAudioFadeTimer();
        return;
      }
      step += 1;
      const t = Math.min(1, step / steps);
      this.audioFadeEnvelope = startEnv + (1 - startEnv) * t;
      this.syncHtml5AudioVolume();
      if (step >= steps) {
        this.audioFadeEnvelope = 1;
        this.syncHtml5AudioVolume();
        this.clearAudioFadeTimer();
      }
    }, FADE_TICK_MS);
  }

  private stopAllPlayback(smooth = false): void {
    this.transitionSeq += 1;
    this.clearAudioFadeTimer();
    this.clearRealBufferFadeTimer();
    this.clearSynthFadeTimer();
    this.realAudioLoading = false;

    if (this.activeAudio) {
      const outgoing = this.activeAudio;
      this.activeAudio = null;
      this.activeAudioTrackId = null;
      this.audioFadeEnvelope = 0;
      this.fadeOutAndDisposeAudio(outgoing, smooth ? FADE_OUT_MS : 0);
    }

    if (this.activeBufferSource) {
      this.fadeOutAndStopBufferSource(smooth ? FADE_OUT_MS : 0);
    }

    if (this.timerId !== null) {
      this.fadeOutSynthAndStop(smooth ? FADE_OUT_MS : 0);
    } else {
      this.synthFadeEnvelope = 0;
      this.syncSynthGainNode();
    }

    this.activeBackend = 'none';
  }

  private startSynthLoop(fadeIn: boolean): void {
    if (typeof window === 'undefined') return;
    if (this.getEffectiveBgmVolume() <= 0) return;

    this.ensureContext();
    this.realAudioLoading = false;
    const seq = this.transitionSeq;
    const track = this.getCurrentTrack();
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);

    const launchSynth = () => {
      if (seq !== this.transitionSeq || this.getEffectiveBgmVolume() <= 0) return;
      this.activeBackend = 'synth';
      this.stopSynthTimer();
      this.synthFadeEnvelope = fadeIn ? 0 : 1;
      this.syncSynthGainNode();
      this.timerId = window.setInterval(() => {
        this.tickBgm();
      }, stepMs);
      if (fadeIn) {
        this.fadeInSynth(FADE_IN_MS);
      }
      this.notify();
    };

    if (this.timerId !== null && fadeIn) {
      this.fadeOutSynthAndStop(SYNTH_SWITCH_FADE_OUT_MS, launchSynth);
    } else {
      launchSynth();
    }
  }

  private async startWebAudioBufferTrack(
    track: MusicTrackSpec,
    fadeIn: boolean,
    resumeOffset = 0,
  ): Promise<void> {
    if (typeof window === 'undefined' || !track.audioSrc) {
      this.startSynthLoop(fadeIn);
      return;
    }

    const seq = this.transitionSeq;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmRealGain) {
      this.startSynthLoop(fadeIn);
      return;
    }

    // Fade out any running synth or HTML5 track smoothly while transitioning
    if (this.timerId !== null) {
      this.fadeOutSynthAndStop(FADE_OUT_MS);
    }
    if (this.activeAudio) {
      const outgoing = this.activeAudio;
      this.activeAudio = null;
      this.activeAudioTrackId = null;
      this.fadeOutAndDisposeAudio(outgoing, fadeIn ? FADE_OUT_MS : 0);
    }

    // Check if the same buffer track is already playing
    if (
      this.activeBackend === 'webaudio_buffer' &&
      this.activeBufferSource &&
      this.activeBufferTrackId === track.id &&
      resumeOffset === 0
    ) {
      this.activeBufferSource.loop = this.loopMode === 'single';
      if (fadeIn) {
        this.fadeInRealBuffer(this.activeBufferSource, FADE_IN_MS);
      } else {
        this.realBufferFadeEnvelope = 1;
        this.syncRealBufferGainNode();
      }
      return;
    }

    if (this.activeBufferSource) {
      this.fadeOutAndStopBufferSource(fadeIn ? FADE_OUT_MS : 0);
    }

    const srcKey = track.audioSrc;
    let decoded = this.decodedBufferCache.get(srcKey);
    if (!decoded) {
      this.realAudioLoading = true;
      this.activeBackend = 'webaudio_buffer';
      this.activeBufferTrackId = track.id;
      this.notify();
      try {
        const rawBuf = await this.fetchAudioArrayBuffer(srcKey);
        if (seq !== this.transitionSeq) return;
        decoded = await ctx.decodeAudioData(rawBuf.slice(0));
        this.decodedBufferCache.set(srcKey, decoded);
      } catch {
        if (seq !== this.transitionSeq) return;
        this.realAudioLoading = false;
        this.failedAudioSrcs.add(srcKey);
        this.activeBufferTrackId = null;
        this.startSynthLoop(true);
        return;
      }
    }

    if (seq !== this.transitionSeq || this.getEffectiveBgmVolume() <= 0) {
      this.realAudioLoading = false;
      return;
    }

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => undefined);
      }
      if (seq !== this.transitionSeq) return;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.loop = this.loopMode === 'single';
      source.connect(this.bgmRealGain);

      const safeOffset =
        decoded.duration > 0 ? Math.max(0, resumeOffset) % decoded.duration : 0;

      this.realAudioLoading = false;
      this.activeBufferSource = source;
      this.activeBuffer = decoded;
      this.activeBufferTrackId = track.id;
      this.activeBufferStartTime = ctx.currentTime - safeOffset;
      this.activeBufferPausedOffset = safeOffset;
      this.activeBackend = 'webaudio_buffer';
      this.realBufferFadeEnvelope = fadeIn ? 0 : 1;
      this.syncRealBufferGainNode();

      source.onended = () => {
        if (this.activeBufferSource !== source) return;
        if (this.paused || this.activeBackend !== 'webaudio_buffer') return;
        if (this.loopMode === 'playlist') {
          this.nextTrack();
        }
      };

      source.start(0, safeOffset);
      this.pendingPlayAfterUnlock = false;
      if (fadeIn) {
        this.fadeInRealBuffer(source, FADE_IN_MS);
      }
      this.notify();
    } catch {
      this.realAudioLoading = false;
      this.failedAudioSrcs.add(srcKey);
      this.activeBufferSource = null;
      this.activeBufferTrackId = null;
      this.startSynthLoop(true);
    }
  }

  private startHtml5Track(track: MusicTrackSpec, fadeIn: boolean): void {
    if (typeof window === 'undefined' || !track.audioSrc) {
      this.startSynthLoop(fadeIn);
      return;
    }

    // On iOS / iPadOS Safari, HTMLAudioElement.volume is read-only (forced 1.0) and
    // cross-site iframe <audio> requests often fail cookie checks in AppleCoreMedia.
    // Use same-origin fetch + Web Audio AudioBufferSourceNode + GainNode so volume
    // sliders and Smooth Fade-in / Fade-out work 100% natively on iPad & iPhone.
    if (isIosOrIpadOs() || typeof Audio === 'undefined') {
      void this.startWebAudioBufferTrack(track, fadeIn, 0);
      return;
    }

    const seq = this.transitionSeq;

    // Fade out any running synth or buffer track smoothly while crossfading into HTML5 Audio
    if (this.timerId !== null) {
      this.fadeOutSynthAndStop(FADE_OUT_MS);
    }
    if (this.activeBufferSource) {
      this.fadeOutAndStopBufferSource(FADE_OUT_MS);
    }

    // If same real audio is already loaded & ready, just resume / fade back up seamlessly
    if (this.activeAudio && this.activeAudioTrackId === track.id) {
      this.activeBackend = 'html5';
      this.activeAudio.loop = this.loopMode === 'single';
      if (this.activeAudio.paused) {
        this.audioFadeEnvelope = fadeIn ? 0 : 1;
        this.syncHtml5AudioVolume();
        void this.activeAudio
          .play()
          .then(() => {
            if (seq !== this.transitionSeq || !this.activeAudio) return;
            this.pendingPlayAfterUnlock = false;
            if (fadeIn) {
              this.fadeInActiveAudio(this.activeAudio, FADE_IN_MS);
            } else {
              this.audioFadeEnvelope = 1;
              this.syncHtml5AudioVolume();
            }
            this.notify();
          })
          .catch((err: unknown) => {
            const errName =
              typeof err === 'object' && err !== null && 'name' in err
                ? String((err as { name?: string }).name)
                : '';
            if (errName === 'NotAllowedError') {
              this.pendingPlayAfterUnlock = true;
            }
          });
      } else if (fadeIn) {
        this.fadeInActiveAudio(this.activeAudio, FADE_IN_MS);
      } else {
        this.audioFadeEnvelope = 1;
        this.syncHtml5AudioVolume();
      }
      return;
    }

    // Crossfade out any previously playing HTML5 audio track
    if (this.activeAudio) {
      const outgoing = this.activeAudio;
      this.activeAudio = null;
      this.activeAudioTrackId = null;
      this.fadeOutAndDisposeAudio(outgoing, fadeIn ? FADE_OUT_MS : 0);
    }

    const srcUrl = this.blobUrlCache.get(track.audioSrc) ?? track.audioSrc;

    try {
      const audio = new Audio(srcUrl);
      audio.preload = 'auto';
      audio.loop = this.loopMode === 'single';
      audio.volume = 0;

      this.activeAudio = audio;
      this.activeAudioTrackId = track.id;
      this.activeBackend = 'html5';
      this.audioFadeEnvelope = fadeIn ? 0 : 1;
      this.realAudioLoading = false;

      audio.onloadedmetadata = () => {
        if (this.activeAudio === audio) this.notify();
      };
      audio.onplay = () => {
        if (this.activeAudio === audio) this.notify();
      };
      audio.onpause = () => {
        if (this.activeAudio === audio) this.notify();
      };
      audio.onended = () => {
        if (this.activeAudio !== audio) return;
        if (this.loopMode === 'playlist') {
          this.nextTrack();
        }
      };
      audio.onerror = () => {
        if (this.activeAudio !== audio) return;
        this.activeAudio = null;
        this.activeAudioTrackId = null;
        this.fadeOutAndDisposeAudio(audio, 0);
        // Try Web Audio decoded buffer fallback before dropping to 16-bit synth
        void this.startWebAudioBufferTrack(track, true, 0);
      };

      void audio
        .play()
        .then(() => {
          if (seq !== this.transitionSeq || this.activeAudio !== audio) return;
          this.pendingPlayAfterUnlock = false;
          if (this.getEffectiveBgmVolume() <= 0) {
            audio.volume = 0;
            audio.pause();
            return;
          }
          if (fadeIn) {
            this.fadeInActiveAudio(audio, FADE_IN_MS);
          } else {
            this.audioFadeEnvelope = 1;
            this.syncHtml5AudioVolume();
          }
          this.notify();
        })
        .catch((err: unknown) => {
          if (seq !== this.transitionSeq || this.activeAudio !== audio) return;
          const errName =
            typeof err === 'object' && err !== null && 'name' in err
              ? String((err as { name?: string }).name)
              : '';
          if (errName === 'AbortError') {
            return;
          }
          if (errName === 'NotAllowedError' || !this.unlocked) {
            this.pendingPlayAfterUnlock = true;
            return;
          }
          this.activeAudio = null;
          this.activeAudioTrackId = null;
          this.fadeOutAndDisposeAudio(audio, 0);
          // Fallback to same-origin fetch + Web Audio decoded buffer before synth
          void this.startWebAudioBufferTrack(track, true, 0);
        });
    } catch {
      void this.startWebAudioBufferTrack(track, true, 0);
    }
  }

  private transitionToCurrentTrack(smooth = true): void {
    this.transitionSeq += 1;
    this.clearAudioFadeTimer();
    this.clearRealBufferFadeTimer();

    if (typeof window === 'undefined') return;
    if (!this.unlocked || this.getEffectiveBgmVolume() <= 0) {
      if (this.activeAudio) {
        const outgoing = this.activeAudio;
        this.activeAudio = null;
        this.activeAudioTrackId = null;
        this.fadeOutAndDisposeAudio(outgoing, smooth ? 260 : 0);
      }
      if (this.activeBufferSource) {
        this.fadeOutAndStopBufferSource(smooth ? 260 : 0);
      }
      if (this.timerId !== null) {
        this.fadeOutSynthAndStop(smooth ? 260 : 0);
      }
      this.activeBackend = 'none';
      if (this.getEffectiveBgmVolume() > 0) {
        this.pendingPlayAfterUnlock = true;
      }
      return;
    }

    const track = this.getCurrentTrack();
    if (this.canPlayRealAudio(track)) {
      this.startHtml5Track(track, smooth);
    } else {
      if (this.activeAudio) {
        const outgoing = this.activeAudio;
        this.activeAudio = null;
        this.activeAudioTrackId = null;
        this.fadeOutAndDisposeAudio(outgoing, smooth ? FADE_OUT_MS : 0);
      }
      if (this.activeBufferSource) {
        this.fadeOutAndStopBufferSource(smooth ? FADE_OUT_MS : 0);
      }
      this.startSynthLoop(smooth);
    }
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public hasPendingUnlockPlay(): boolean {
    return this.pendingPlayAfterUnlock;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public isRealAudioLoading(): boolean {
    return this.realAudioLoading;
  }

  public isRealAudioActive(): boolean {
    const track = this.getCurrentTrack();
    if (!this.canPlayRealAudio(track)) return false;
    if (
      this.activeBackend === 'html5' &&
      this.activeAudio &&
      this.activeAudioTrackId === track.id
    ) {
      return true;
    }
    if (
      this.activeBackend === 'webaudio_buffer' &&
      this.activeBufferTrackId === track.id
    ) {
      return true;
    }
    return false;
  }

  public getTrackProgress(): { currentTime: number; duration: number } {
    if (this.activeBackend === 'webaudio_buffer' && this.activeBufferTrackId === this.currentTrackId) {
      const duration =
        this.activeBuffer && Number.isFinite(this.activeBuffer.duration)
          ? Math.max(0, this.activeBuffer.duration)
          : 0;
      if (this.paused || !this.ctx || !this.activeBufferSource) {
        return {
          currentTime: Math.max(0, this.activeBufferPausedOffset),
          duration,
        };
      }
      const elapsed = Math.max(0, this.ctx.currentTime - this.activeBufferStartTime);
      return {
        currentTime: duration > 0 ? elapsed % duration : elapsed,
        duration,
      };
    }

    if (!this.activeAudio || this.activeAudioTrackId !== this.currentTrackId) {
      return { currentTime: 0, duration: 0 };
    }
    const currentTime = Number.isFinite(this.activeAudio.currentTime)
      ? Math.max(0, this.activeAudio.currentTime)
      : 0;
    const duration = Number.isFinite(this.activeAudio.duration)
      ? Math.max(0, this.activeAudio.duration)
      : 0;
    return { currentTime, duration };
  }

  public togglePause(): boolean {
    this.unlocked = true;
    this.ensureContext();
    this.paused = !this.paused;
    if (this.paused) {
      if (this.activeBackend === 'webaudio_buffer' && this.activeBufferSource) {
        if (this.ctx) {
          const elapsed = Math.max(0, this.ctx.currentTime - this.activeBufferStartTime);
          this.activeBufferPausedOffset =
            this.activeBuffer && this.activeBuffer.duration > 0
              ? elapsed % this.activeBuffer.duration
              : elapsed;
        }
        this.fadeOutAndStopBufferSource(200);
      } else if (this.activeBackend === 'html5' && this.activeAudio) {
        const audio = this.activeAudio;
        this.clearAudioFadeTimer();
        if (typeof window !== 'undefined' && !audio.paused) {
          const startVol = clamp01(audio.volume);
          const steps = Math.max(1, Math.round(200 / FADE_TICK_MS));
          let step = 0;
          const seq = ++this.transitionSeq;
          this.audioFadeTimerId = window.setInterval(() => {
            if (seq !== this.transitionSeq || !this.paused || this.activeAudio !== audio) {
              this.clearAudioFadeTimer();
              return;
            }
            step += 1;
            const ratio = Math.max(0, 1 - step / steps);
            audio.volume = clamp01(startVol * ratio);
            if (step >= steps) {
              this.clearAudioFadeTimer();
              audio.pause();
            }
          }, FADE_TICK_MS);
        }
      } else if (this.timerId !== null) {
        this.fadeOutSynthAndStop(200);
      }
    } else {
      const track = this.getCurrentTrack();
      if (
        this.activeBackend === 'webaudio_buffer' &&
        track.audioSrc &&
        this.canPlayRealAudio(track)
      ) {
        this.transitionSeq += 1;
        void this.startWebAudioBufferTrack(track, true, this.activeBufferPausedOffset);
      } else {
        this.transitionToCurrentTrack(true);
      }
    }
    this.notify();
    return this.paused;
  }

  public unlock(): void {
    const wasUnlocked = this.unlocked;
    this.unlocked = true;
    this.ensureContext();
    if (this.getEffectiveBgmVolume() <= 0) return;

    if (
      this.pendingPlayAfterUnlock ||
      !wasUnlocked ||
      (this.activeBackend === 'none' && !this.paused && !this.realAudioLoading)
    ) {
      this.pendingPlayAfterUnlock = false;
      this.transitionToCurrentTrack(true);
    } else if (
      this.activeBackend === 'html5' &&
      this.activeAudio &&
      this.activeAudio.paused &&
      !this.paused
    ) {
      const audio = this.activeAudio;
      this.audioFadeEnvelope = 0;
      this.syncHtml5AudioVolume();
      void audio
        .play()
        .then(() => {
          this.pendingPlayAfterUnlock = false;
          this.fadeInActiveAudio(audio, FADE_IN_MS);
          this.notify();
        })
        .catch(() => {
          this.pendingPlayAfterUnlock = true;
        });
    }
  }

  public updateSettings(next: SettingsState): void {
    const prevTrackId = this.currentTrackId;
    const prevMode = this.audioMode;
    const prevEffectiveVol = this.getEffectiveBgmVolume();

    this.settings = next;
    this.audioMode = next.audioMode === 'manual' ? 'manual' : 'auto';
    this.loopMode = next.jukeboxLoop === 'single' ? 'single' : 'playlist';

    if (this.activeAudio) {
      this.activeAudio.loop = this.loopMode === 'single';
    }
    if (this.activeBufferSource) {
      this.activeBufferSource.loop = this.loopMode === 'single';
    }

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
        const primary = getAutoMoodPrimaryTrack(this.currentMood);
        this.currentTrackId = primary.id;
        this.stepIdx = 0;
        this.barLoopsDone = 0;
      }
    }

    const nextEffectiveVol = this.getEffectiveBgmVolume();
    const trackChanged = prevTrackId !== this.currentTrackId;

    if (nextEffectiveVol <= 0) {
      this.stopAllPlayback(prevEffectiveVol > 0);
      return;
    }

    if (!this.unlocked) {
      this.pendingPlayAfterUnlock = true;
      return;
    }

    if (trackChanged || prevEffectiveVol <= 0 || this.activeBackend === 'none') {
      this.transitionToCurrentTrack(true);
    } else {
      // Live slider update without interrupting playback
      this.syncHtml5AudioVolume();
      this.syncRealBufferGainNode();
      this.syncSynthGainNode();
    }
  }

  public setAudioMode(mode: AudioPlaybackMode): void {
    if (this.audioMode === mode) return;
    this.audioMode = mode;
    if (mode === 'auto') {
      const target = getAutoMoodPrimaryTrack(this.currentMood);
      if (target.id !== this.currentTrackId) {
        this.currentTrackId = target.id;
        this.stepIdx = 0;
        this.barLoopsDone = 0;
        this.paused = false;
        this.transitionToCurrentTrack(true);
      }
    }
    this.notify();
  }

  public setLoopMode(mode: JukeboxLoopMode): void {
    this.loopMode = mode;
    if (this.activeAudio) {
      this.activeAudio.loop = mode === 'single';
    }
    if (this.activeBufferSource) {
      this.activeBufferSource.loop = mode === 'single';
    }
    this.notify();
  }

  public setMood(mood: MusicMood): void {
    this.currentMood = mood;
    if (this.audioMode === 'manual') {
      return;
    }
    const pool = getTracksByMood(mood);
    if (pool.length === 0) return;

    const preferredTrack = getAutoMoodPrimaryTrack(mood);
    const currentTrack = this.getCurrentTrack();
    const alreadyInMood = pool.some((t) => t.id === this.currentTrackId);

    // Prefer switching to a real-audio main theme when entering a scene mood that has one
    const shouldUpgradeToReal = Boolean(preferredTrack.audioSrc && !currentTrack.audioSrc);
    if (!alreadyInMood || shouldUpgradeToReal) {
      if (this.currentTrackId !== preferredTrack.id) {
        this.currentTrackId = preferredTrack.id;
        this.stepIdx = 0;
        this.barLoopsDone = 0;
        this.transitionToCurrentTrack(true);
        this.notify();
      }
    }
  }

  public setTrack(track: BgmTrack): void {
    this.setMood(legacyTrackToMood(track));
  }

  public selectTrack(trackId: string): void {
    this.unlocked = true;
    this.ensureContext();
    const resolved = findMusicTrack(trackId);
    // Allow user-initiated retry even if an earlier automatic attempt failed
    if (resolved.audioSrc) {
      this.failedAudioSrcs.delete(resolved.audioSrc);
    }
    const changed = resolved.id !== this.currentTrackId;
    this.currentTrackId = resolved.id;
    this.paused = false;
    if (changed) {
      this.stepIdx = 0;
      this.barLoopsDone = 0;
      this.activeBufferPausedOffset = 0;
    }
    this.transitionToCurrentTrack(true);
    this.notify();
  }

  public nextTrack(): string {
    this.unlocked = true;
    this.ensureContext();
    const pool =
      this.audioMode === 'auto' ? getTracksByMood(this.currentMood) : MUSIC_CATALOG;
    const idx = pool.findIndex((t) => t.id === this.currentTrackId);
    const nextIdx = idx >= 0 ? (idx + 1) % pool.length : 0;
    const next = pool[nextIdx] ?? MUSIC_CATALOG[0]!;
    if (next.audioSrc) {
      this.failedAudioSrcs.delete(next.audioSrc);
    }
    this.currentTrackId = next.id;
    this.stepIdx = 0;
    this.barLoopsDone = 0;
    this.activeBufferPausedOffset = 0;
    this.paused = false;
    this.transitionToCurrentTrack(true);
    this.notify();
    return next.id;
  }

  public prevTrack(): string {
    this.unlocked = true;
    this.ensureContext();
    const pool =
      this.audioMode === 'auto' ? getTracksByMood(this.currentMood) : MUSIC_CATALOG;
    const idx = pool.findIndex((t) => t.id === this.currentTrackId);
    const prevIdx = idx >= 0 ? (idx - 1 + pool.length) % pool.length : 0;
    const prev = pool[prevIdx] ?? MUSIC_CATALOG[0]!;
    if (prev.audioSrc) {
      this.failedAudioSrcs.delete(prev.audioSrc);
    }
    this.currentTrackId = prev.id;
    this.stepIdx = 0;
    this.barLoopsDone = 0;
    this.activeBufferPausedOffset = 0;
    this.paused = false;
    this.transitionToCurrentTrack(true);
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
    paused: boolean;
    usingRealAudio: boolean;
    loadingRealAudio: boolean;
  } {
    return {
      audioMode: this.audioMode,
      loopMode: this.loopMode,
      mood: this.currentMood,
      trackId: this.currentTrackId,
      paused: this.paused,
      usingRealAudio: this.isRealAudioActive(),
      loadingRealAudio: this.realAudioLoading,
    };
  }

  private tickBgm(): void {
    if (this.getEffectiveBgmVolume() <= 0) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const destNode: AudioNode = this.bgmSynthGain ?? ctx.destination;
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
      const masterVol = 0.075;

      // Channel 1: Lead Synth
      if (leadNote > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = track.leadWave;
        osc.frequency.setValueAtTime(midiToFreq(leadNote), now);
        gain.gain.setValueAtTime(masterVol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(gain);
        gain.connect(destNode);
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
        gain.connect(destNode);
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
        gain.connect(destNode);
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
        gain.connect(destNode);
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
        gain.connect(destNode);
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
        gain.connect(destNode);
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
