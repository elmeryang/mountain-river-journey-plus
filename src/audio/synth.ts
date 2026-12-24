export type AudioContextLike = {
  currentTime: number;
  state: string;
  destination: AudioNodeLike;
  resume: () => Promise<void>;
  createOscillator: () => OscillatorLike;
  createGain: () => GainLike;
  createBiquadFilter?: () => BiquadLike;
};

export type AudioNodeLike = {
  connect: (node: AudioNodeLike) => AudioNodeLike;
};

export type OscillatorLike = AudioNodeLike & {
  type: string;
  frequency: { value: number; setValueAtTime?: (value: number, time: number) => void };
  start: (time?: number) => void;
  stop: (time?: number) => void;
};

export type GainLike = AudioNodeLike & {
  gain: {
    value: number;
    setValueAtTime: (value: number, time: number) => void;
    exponentialRampToValueAtTime: (value: number, time: number) => void;
    linearRampToValueAtTime?: (value: number, time: number) => void;
  };
};

export type BiquadLike = AudioNodeLike & {
  type: string;
  frequency: { value: number };
};

const PENTATONIC = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];

export function pentatonicNote(step: number): number {
  return PENTATONIC[Math.abs(step) % PENTATONIC.length] as number;
}

export function playTone(
  ctx: AudioContextLike,
  frequency: number,
  duration: number,
  volume: number,
  type: OscillatorLike['type'] = 'sine',
  when = ctx.currentTime,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(Math.max(volume, 0.0001), when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}

export function playFootstep(ctx: AudioContextLike, volume: number): void {
  playTone(ctx, 140, 0.08, volume * 0.35, 'triangle');
  playTone(ctx, 90, 0.1, volume * 0.25, 'sine', ctx.currentTime + 0.04);
}

export function playDice(ctx: AudioContextLike, volume: number): void {
  playTone(ctx, 520, 0.08, volume * 0.3, 'square');
  playTone(ctx, 680, 0.1, volume * 0.25, 'square', ctx.currentTime + 0.07);
}

export function playEvent(ctx: AudioContextLike, volume: number): void {
  playTone(ctx, pentatonicNote(2), 0.18, volume * 0.35, 'sine');
  playTone(ctx, pentatonicNote(4), 0.22, volume * 0.3, 'sine', ctx.currentTime + 0.12);
}

export function playScore(ctx: AudioContextLike, volume: number): void {
  playTone(ctx, pentatonicNote(5), 0.16, volume * 0.35, 'triangle');
  playTone(ctx, pentatonicNote(7), 0.24, volume * 0.3, 'triangle', ctx.currentTime + 0.1);
}

export function playSteal(ctx: AudioContextLike, volume: number): void {
  playTone(ctx, 330, 0.12, volume * 0.3, 'sawtooth');
  playTone(ctx, 247, 0.16, volume * 0.25, 'sawtooth', ctx.currentTime + 0.08);
}

export function scheduleBgmLoop(
  ctx: AudioContextLike,
  volume: number,
  startAt: number,
): number {
  const phrase = [0, 2, 4, 2, 5, 4, 2, 0];
  phrase.forEach((step, index) => {
    playTone(
      ctx,
      pentatonicNote(step),
      0.42,
      volume * 0.08,
      'sine',
      startAt + index * 0.48,
    );
    playTone(
      ctx,
      pentatonicNote(step) / 2,
      0.5,
      volume * 0.04,
      'triangle',
      startAt + index * 0.48,
    );
  });
  return startAt + phrase.length * 0.48;
}
