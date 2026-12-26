import { burst, prepareEffect } from './particles';
import { rollSound } from './RollSound';

// Warm the three short cues during play so the first beat follows the visuals.
export function prepareCelebration() {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData) return;
  for (const name of ['cheer', 'setback', 'victory'] as const) void prepareEffect(ctx, name);
}

export function playCelebration(_kind: 'win', volume: number) {
  const ctx = rollSound.output;
  if (!volume || !ctx?.decodeAudioData) return () => {};
  const bus = ctx.createGain();
  bus.gain.value = volume;
  bus.connect(ctx.destination);
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  const stop = burst(ctx, bus, 'victory', .06);
  return () => { stop(); bus.disconnect(); };
}
