import { mulberry32 } from '../game/rng';
import type { Encounter } from '../data/encounters';
import { rollSound } from './RollSound';

// Start loading on departure. Keep only the current clip so that a long
// match doesn't leave 18 uncompressed tracks in memory on the phone.
let clip: { key: string; buffer: Promise<AudioBuffer | null> } | undefined;

export function prepareLine(key: string) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData) return;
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

function flourish(ctx: AudioContext, bus: GainNode, event: Encounter) {
  const now = ctx.currentTime;
  const good = event.outcome === 'good';
  const train = ['tianjin', 'chongqing', 'shanghai'].includes(event.cityId);
  // Glass overtones for discoveries, low wheel knocks or a gust for setbacks.
  for (const i of [0,1,2]) {
    const start = now + i * (train ? .082 : .053);
    const note = ctx.createOscillator();
    const env = ctx.createGain();
    const hz = good ? [1050, 2240, 3620][i]! : train ? 187 : 385;
    note.type = good ? 'sine' : 'triangle';
    note.frequency.setValueAtTime(hz, start);
    note.frequency.exponentialRampToValueAtTime(good ? hz * 1.02 : 65, start + .23);
    env.gain.setValueAtTime(.001, start);
    env.gain.linearRampToValueAtTime(good ? .075 : .13, start + .01);
    env.gain.exponentialRampToValueAtTime(.001, start + (good ? .58 : train ? .09 : .35));
    note.connect(env).connect(bus);
    note.start(start);
    note.stop(start + .6);
  }
  if (!good && !train) {
    const noise = ctx.createBuffer(1, Math.floor(.65 * ctx.sampleRate), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    const random = mulberry32(714);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (random() - .5) * .44 * Math.sin(Math.PI * i / samples.length);
    }
    const wind = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + .63);
    wind.buffer = noise;
    wind.connect(filter).connect(bus);
    wind.start();
  }
}

export function narrate(event: Encounter, volume: number, ended: () => void) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData || !volume) return;
  const bus = ctx.createGain();
  bus.gain.value = volume * 1.4;
  bus.connect(ctx.destination);
  let source: AudioBufferSourceNode | undefined;
  let active = true;
  const play = async () => {
    if (ctx.state !== 'running') await ctx.resume();
    if (!active) return;
    flourish(ctx, bus, event);
    const voice = await prepareLine(event.cityId + '-' + event.outcome);
    if (!active || !voice) return;
    source = ctx.createBufferSource();
    source.buffer = voice;
    source.connect(bus);
    source.onended = () => { if (active) ended(); };
    source.start(ctx.currentTime + .22);
  };
  void play().catch(() => { /* Subtitles and the independent timer remain available. */ });
  return () => {
    active = false;
    source?.stop();
    bus.disconnect();
  };
}
