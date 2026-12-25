// Each device needs its own local gesture to unlock Web Audio. Load the
// sample during setup and replay the decoded buffer on a new roll only.
export class RollSound {
  private context?: AudioContext;

  // Reuse the device's gesture-unlocked context for the city voice tracks.
  get output() {
    return this.context;
  }
  private sample?: Promise<AudioBuffer>;
  private source?: AudioBufferSourceNode;
  private gain?: GainNode;

  async arm() {
    try {
      const context = this.context ??= new AudioContext();
      if (context.state !== 'running') await context.resume();
      if (!context.decodeAudioData) return false;
      this.sample ??= fetch(import.meta.env.BASE_URL + 'dice.wav')
        .then(response => response.arrayBuffer())
        .then(bytes => context.decodeAudioData(bytes));
      await this.sample;
      return context.state === 'running';
    } catch {
      this.sample = undefined;
      return false;
    }
  }

  async play(volume: number) {
    const ctx = this.context;
    if (!ctx || !this.sample || !volume) return;
    try {
      if (ctx.state !== 'running') await ctx.resume();
      const buffer = await this.sample;
      this.stop();
      const source = this.source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = this.gain = ctx.createGain();
      gain.gain.value = Math.min(1.45, volume * 1.6);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch { /* Pairing and turns remain usable with audio disabled. */ }
  }

  stop() {
    this.source?.stop();
    this.source?.disconnect();
    this.gain?.disconnect();
    this.source = undefined;
    this.gain = undefined;
  }
}
export const rollSound = new RollSound();
