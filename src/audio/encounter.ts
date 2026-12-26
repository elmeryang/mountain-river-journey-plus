import { burst, prepareEffect } from './particles';
import type { Encounter } from '../data/encounters';
import { rollSound } from './RollSound';

// Start loading on departure. Keep only the current clip so that a long
// match doesn't leave all uncompressed tracks in memory on the phone.
let clip: { key: string; buffer: Promise<AudioBuffer | null> } | undefined;

export function prepareLine(key: string) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData) return;
  if (key.endsWith('-good')) void prepareEffect(ctx, 'cheer');
  if (key.endsWith('-bad')) void prepareEffect(ctx, 'setback');
  if (clip?.key !== key) {
    const buffer = fetch(import.meta.env.BASE_URL + 'voice/' + key + '.mp3')
      .then(response => response.arrayBuffer())
      .then(bytes => ctx.decodeAudioData(bytes))
      .catch(() => {
        if (clip?.key === key) clip = undefined;
        return null;
      });
    clip = { key, buffer };
  }
  return clip.buffer;
}

export function narrate(event: Encounter, volume: number, ended: () => void) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData || !volume) return;
  const bus = ctx.createGain();
  bus.gain.value = volume * 1.4;
  bus.connect(ctx.destination);
  let source: AudioBufferSourceNode | undefined;
  let active = true;
  let cancelBurst: (() => void) | undefined;
  const play = async () => {
    if (ctx.state !== 'running') await ctx.resume();
    if (!active) return;
    const narrationAt = ctx.currentTime + 1.2;
    cancelBurst = burst(ctx, bus, event.outcome === 'good' ? 'cheer' : 'setback', .12);
    const voice = await prepareLine(event.cityId + '-' + event.outcome);
    if (!active || !voice) return;
    source = ctx.createBufferSource();
    source.buffer = voice;
    source.connect(bus);
    source.onended = () => { if (active) ended(); };
    source.start(Math.max(ctx.currentTime, narrationAt));
  };
  void play().catch(() => { /* Subtitles and the independent timer remain available. */ });
  return () => {
    active = false;
    cancelBurst?.();
    source?.stop();
    bus.disconnect();
  };
}
