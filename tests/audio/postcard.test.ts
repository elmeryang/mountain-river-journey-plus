import { rollSound } from '../../src/audio/RollSound';
import { readPostcard, preparePostcard } from '../../src/audio/postcard';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('preloads the illustration sound and name-specific narration and stops both on skip', async () => {
  const source = () => ({
    start:vi.fn(), stop:vi.fn(), connect:vi.fn(), onended: undefined as (() => void) | undefined,
  });
  const sources: ReturnType<typeof source>[] = [];
  const ctx = {
    state:'running', currentTime:0, decodeAudioData:vi.fn(async () => ({})),
    createBufferSource:() => { const s = source(); sources.push(s); return s; },
    createGain:() => ({gain:{value:0}, connect:vi.fn(), disconnect:vi.fn()}),
  };
  vi.spyOn(rollSound, 'output', 'get').mockReturnValue(ctx as unknown as AudioContext);
  const request = vi.fn(async () => ({arrayBuffer: async () => new ArrayBuffer(8)}));
  vi.stubGlobal('fetch', request);
  const ended = vi.fn();
  expect(readPostcard('harbin', 0, ended)).toBeUndefined();
  expect(request).not.toHaveBeenCalled();
  await preparePostcard('harbin');
  const stop = readPostcard('harbin', .8, ended);
  await vi.waitFor(() => expect(sources).toHaveLength(2));
  expect(request).toHaveBeenCalledTimes(3);
  expect(request).toHaveBeenCalledWith(expect.stringContaining('collect.wav'));
  expect(request).toHaveBeenCalledWith(expect.stringContaining('voice/card-harbin.mp3'));
  expect(sources[0]?.start).toHaveBeenCalledWith(.08);
  expect(sources[1]?.start).toHaveBeenCalledWith(.63);
  stop?.();
  for (const s of sources) {
    expect(s.stop).toHaveBeenCalledOnce();
    s.onended?.();
  }
  expect(ended).not.toHaveBeenCalled();
  const cleanup = readPostcard('harbin', .8, ended, true);
  await vi.waitFor(() => expect(sources).toHaveLength(5));
  expect(sources[2]?.start).toHaveBeenCalledWith(.54);
  sources[4]?.onended?.();
  expect(ended).toHaveBeenCalledOnce();
  cleanup?.();
});
