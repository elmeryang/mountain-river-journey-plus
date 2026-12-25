import { burst, prepareEffect } from './particles';
import { prepareLine } from './encounter';
import { rollSound } from './RollSound';
import type { CityId } from '../game/types';

let flip: Promise<AudioBuffer | null> | undefined;

export function preparePostcard(city: CityId) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData) return;
  void prepareEffect(ctx, 'spark');
  flip ??= fetch(import.meta.env.BASE_URL + 'collect.wav')
    .then(response => response.arrayBuffer())
    .then(bytes => ctx.decodeAudioData(bytes))
    .catch(() => { flip = undefined; return null; });
  return prepareLine('card-' + city);
}

// The flip and the voice load independently so a missing clip can't silence both.
export function readPostcard(city: CityId, volume: number, ended: () => void, earned = false) {
  const ctx = rollSound.output;
  if (!volume || !ctx?.decodeAudioData) return;
  const voice = preparePostcard(city);
  const sources: AudioBufferSourceNode[] = [];
  let active = true;
  const bus = ctx.createGain();
  bus.gain.value = volume * 1.35;
  bus.connect(ctx.destination);
  const stopBurst = earned ? burst(ctx, bus, 'spark', .54) : undefined;
  const start = ctx.currentTime;
  const play = async (pending: typeof voice, speech: boolean) => {
    const buffer = await pending;
    if (!buffer || !active) return;
    if (ctx.state !== 'running') await ctx.resume();
    if (!active) return;
    const source = ctx.createBufferSource();
    sources.push(source);
    source.buffer = buffer;
    source.connect(bus);
    if (speech) source.onended = () => { if (active) ended(); };
    source.start(Math.max(ctx.currentTime, start + (speech ? .63 : .08)));
  };
  void play(flip, false).catch(() => {});
  void play(voice, true).catch(() => {});
  return () => {
    active = false;
    stopBurst?.();
    for (const source of sources) source.stop();
    bus.disconnect();
  };
}
