import { RollSound } from '../../src/audio/RollSound';

it('unlocks and decodes once, plays at the chosen gain and honors mute', async () => {
  const start = vi.fn(), stop = vi.fn(), decode = vi.fn(async () => ({}));
  const gain = {value:0};
  const connect = vi.fn(), disconnect = vi.fn();
  vi.stubGlobal('AudioContext', class {
    state = 'suspended';
    resume() { this.state='running'; }
    decodeAudioData = decode;
    createBufferSource() { return { start,stop,connect,disconnect }; }
    createGain() { return { gain,connect,disconnect }; }
  });
  vi.stubGlobal('fetch',vi.fn(async () => ({ arrayBuffer:async () => new ArrayBuffer(8) })));
  try {
    const sound = new RollSound();
    expect(await sound.arm()).toBe(true);
    await sound.arm();
    expect(decode).toHaveBeenCalledOnce();
    await sound.play(0);
    expect(start).not.toHaveBeenCalled();
    await sound.play(.8);
    expect(gain.value).toBeCloseTo(1.28);
    expect(start).toHaveBeenCalledOnce();
    sound.stop();
    expect(stop).toHaveBeenCalledOnce();
  } finally { vi.unstubAllGlobals(); }
});
