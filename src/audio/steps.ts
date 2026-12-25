import type { PieceId } from '../game/types';
import { rollSound } from './RollSound';

const samples = new Map<PieceId, Promise<AudioBuffer | null>>();

export function prepareStep(piece: PieceId) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData) return;
  const cached = samples.get(piece);
  if (cached) return cached;
  const buffer = fetch(import.meta.env.BASE_URL + 'steps/' + piece + '.wav')
    .then(response => response.arrayBuffer())
    .then(bytes => ctx.decodeAudioData(bytes))
    .catch(() => {
      samples.delete(piece);
      return null;
    });
  samples.set(piece, buffer);
  return buffer;
}

// Offset the lead-in of each trimmed sample so the impact hits the board
// on the animation's contact frame, not one frame after it.
const lead: Record<PieceId, number> = {
  terracotta: .015, panda: .032, bronze: .025, koi: .016, crane: .071, lion: .033,
};

export function playSteps(piece: PieceId, beats: number[], volume: number) {
  const ctx = rollSound.output;
  if (!ctx?.decodeAudioData || !volume) return;
  const start = ctx.currentTime;
  const sources: AudioBufferSourceNode[] = [];
  let active = true;
  const schedule = async () => {
    if (ctx.state !== 'running') await ctx.resume();
    const sample = await prepareStep(piece);
    if (!sample || !active) return;
    beats.forEach((beat, i) => {
      const rate = [1, .93, 1.06, .97][i % 4]!;
      const time = start + beat - lead[piece] / rate;
      if (time < ctx.currentTime - .05) return;
      const step = ctx.createBufferSource();
      const gain = ctx.createGain();
      step.buffer = sample;
      step.playbackRate.value = rate;
      gain.gain.value = volume * (i === beats.length - 1 ? 1.22 : i % 2 ? .84 : 1);
      step.connect(gain).connect(ctx.destination);
      step.start(Math.max(ctx.currentTime, time));
      sources.push(step);
    });
  };
  void schedule().catch(() => { /* A suspended device must not stall the game. */ });
  return () => {
    active = false;
    for (const step of sources) {
      step.stop();
      step.disconnect();
    }
  };
}
