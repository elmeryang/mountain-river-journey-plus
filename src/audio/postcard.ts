import { burst, prepareEffect } from './particles';
import { prepareLine } from './encounter';
import { rollSound } from './RollSound';
import type { CityId } from '../game/types';

// Each card recording ends in a spoken points award. Preview playback stops
// in the pause before it. Never play an unmarked award track on inspection.
export const previewSeconds: Partial<Record<CityId,number>> = {
  changsha:3.40, chengdu:4.56, chongqing:4.94, dunhuang:3.97, fuzhou:4.06, golmud:4.06,
  guangzhou:3.72, haikou:4.69, hangzhou:4.59, harbin:3.49, kunming:3.26, lanzhou:5.11,
  lhasa:5.51, nanjing:6.00, shanghai:4.52, shenyang:4.27, tianjin:5.16, urumqi:3.19,
  wuhan:5.29, xian:5.17, zhengzhou:5.54, taiwan:4.52, hongkong:4.44, macau:6.23,
  kashgar:4.73, yining:6.24, hotan:5.28, shigatse:5.05,
};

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
  if (!earned && !previewSeconds[city]) return;
  const voice = earned ? preparePostcard(city) : prepareLine('card-' + city);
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
    if (!earned) source.start(ctx.currentTime, 0, previewSeconds[city]);
    else source.start(Math.max(ctx.currentTime, start + (speech ? .63 : .08)));
  };
  if (earned) void play(flip, false).catch(() => {});
  void play(voice, true).catch(() => {});
  return () => {
    active = false;
    stopBurst?.();
    for (const source of sources) source.stop();
    bus.disconnect();
  };
}
