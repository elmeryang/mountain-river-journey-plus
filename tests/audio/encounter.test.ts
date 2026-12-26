import { narrate, prepareLine } from '../../src/audio/encounter';
import { rollSound } from '../../src/audio/RollSound';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('preloads once, plays an effect and the matching voice, and cancels stale narration', async () => {
  const param = {setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()};
  const node = () => ({
    connect:vi.fn().mockReturnThis(), disconnect:vi.fn(), start:vi.fn(), stop:vi.fn(),
    gain:{...param}, frequency:param, onended: undefined as undefined | (() => void),
  });
  const sources: ReturnType<typeof node>[] = [];
  const ctx = {
    currentTime:0, sampleRate:24000, state:'running', createGain:node,
    createOscillator:vi.fn(node), createBiquadFilter:node,
    createBuffer:() => ({ getChannelData:() => new Float32Array(25) }),
    createBufferSource:() => { const source = node(); sources.push(source); return source; },
    decodeAudioData:vi.fn(async () => ({})),
  };
  vi.spyOn(rollSound,'output','get').mockReturnValue(ctx as unknown as AudioContext);
  const fetchLine = vi.fn(async () => ({arrayBuffer: async () => new ArrayBuffer(2)}));
  vi.stubGlobal('fetch',fetchLine);
  const ended = vi.fn();
  await prepareLine('tianjin-good');
  const stop = narrate({cityId:'tianjin',outcome:'good'}, .8, ended);
  await Promise.resolve();
  expect(fetchLine).toHaveBeenCalledTimes(2);
  expect(fetchLine).toHaveBeenCalledWith(expect.stringContaining('cheer.mp3'));
  expect(fetchLine).toHaveBeenCalledWith(expect.stringContaining('voice/tianjin-good.mp3'));
  expect(sources[0]?.start).toHaveBeenCalledWith(.12);
  expect(sources[1]?.start).toHaveBeenCalledWith(1.2);
  sources[1]?.onended?.();
  expect(ended).toHaveBeenCalledOnce();
  stop?.();
  expect(sources[0]?.stop).toHaveBeenCalledOnce();
  const cancel = narrate({cityId:'harbin',outcome:'bad'},1,ended);
  cancel?.();
  await prepareLine('harbin-bad');
  expect(sources).toHaveLength(2);
  expect(fetchLine).toHaveBeenCalledWith(expect.stringContaining('setback.mp3'));
  const finish = narrate({cityId:'harbin',outcome:'bad'},1,ended);
  await vi.waitFor(() => expect(sources).toHaveLength(4));
  finish?.();
  for (const source of sources) expect(source.stop).toHaveBeenCalledOnce();
  expect(narrate({cityId:'tianjin',outcome:'bad'},0,ended)).toBeUndefined();
});
