type Accent = 'spark' | 'cheer' | 'setback' | 'victory';
const effects = new Map<Accent, Promise<AudioBuffer | null>>();

export function prepareEffect(ctx: AudioContext, name: Accent) {
  const loaded = effects.get(name);
  if (loaded) return loaded;
  const pending = fetch(import.meta.env.BASE_URL + name + '.mp3')
    .then(response => response.arrayBuffer())
    .then(bytes => ctx.decodeAudioData(bytes))
    .catch(() => {
      effects.delete(name);
      return null;
    });
  effects.set(name, pending);
  return pending;
}

// A late download shouldn't play over a different card, even after a skip.
export function burst(ctx: AudioContext, bus: GainNode, name: Accent, delay: number) {
  const beat = ctx.currentTime + delay;
  let source: AudioBufferSourceNode | undefined;
  let cancelled = false;
  void prepareEffect(ctx, name).then(buffer => {
    if (!buffer || cancelled || ctx.currentTime > beat + (name === 'victory' ? 1.5 : .75)) return;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(bus);
    source.start(Math.max(ctx.currentTime, beat));
  });
  return () => { cancelled = true; source?.stop(); };
}
