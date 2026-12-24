import {
  playDice,
  playEvent,
  playFootstep,
  playScore,
  playSteal,
  scheduleBgmLoop,
  type AudioContextLike,
} from './synth';

export type AudioContextFactory = () => AudioContextLike;

export class AudioManager {
  private ctx: AudioContextLike | null = null;
  private unlocked = false;
  private muted = false;
  private volume = 0.7;
  private bgmTimer: ReturnType<typeof setTimeout> | null = null;
  private nextBgmTime = 0;
  private readonly factory: AudioContextFactory;

  constructor(factory?: AudioContextFactory) {
    this.factory =
      factory ??
      (() => {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        return new Ctor() as unknown as AudioContextLike;
      });
  }

  isMuted(): boolean {
    return this.muted;
  }

  getVolume(): number {
    return this.volume;
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    } else if (this.unlocked) {
      this.startBgm();
    }
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
  }

  async unlock(): Promise<void> {
    if (!this.ctx) {
      this.ctx = this.factory();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.unlocked = true;
    if (!this.muted) {
      this.startBgm();
    }
  }

  playFootstep(): void {
    this.withContext((ctx) => playFootstep(ctx, this.effectiveVolume()));
  }

  playDice(): void {
    this.withContext((ctx) => playDice(ctx, this.effectiveVolume()));
  }

  playEvent(): void {
    this.withContext((ctx) => playEvent(ctx, this.effectiveVolume()));
  }

  playScore(): void {
    this.withContext((ctx) => playScore(ctx, this.effectiveVolume()));
  }

  playSteal(): void {
    this.withContext((ctx) => playSteal(ctx, this.effectiveVolume()));
  }

  startBgm(): void {
    if (this.muted || !this.ctx || this.bgmTimer) {
      return;
    }
    this.nextBgmTime = this.ctx.currentTime + 0.05;
    this.pumpBgm();
  }

  stopBgm(): void {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  dispose(): void {
    this.stopBgm();
    this.ctx = null;
    this.unlocked = false;
  }

  private effectiveVolume(): number {
    return this.muted ? 0 : this.volume;
  }

  private withContext(play: (ctx: AudioContextLike) => void): void {
    if (!this.unlocked || !this.ctx || this.muted) {
      return;
    }
    play(this.ctx);
  }

  private pumpBgm(): void {
    if (!this.ctx || this.muted) {
      this.bgmTimer = null;
      return;
    }
    this.nextBgmTime = scheduleBgmLoop(
      this.ctx,
      this.effectiveVolume(),
      Math.max(this.nextBgmTime, this.ctx.currentTime),
    );
    const waitMs = Math.max(200, (this.nextBgmTime - this.ctx.currentTime - 0.2) * 1000);
    this.bgmTimer = setTimeout(() => {
      this.bgmTimer = null;
      this.pumpBgm();
    }, waitMs);
  }
}

export const sharedAudio = new AudioManager();
