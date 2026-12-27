import { rollSound } from '../../src/audio/RollSound';
import { SCORING_CARDS } from '../../src/data/scoringCards';
import { readPostcard, preparePostcard, previewSeconds } from '../../src/audio/postcard';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('marks a preview boundary for every recorded card',()=>{
  for (const card of SCORING_CARDS) expect(previewSeconds[card.cityId]).toBeGreaterThan(0);
});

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
  await vi.waitFor(() => expect(sources).toHaveLength(1));
  expect(request).toHaveBeenCalledTimes(3);
  expect(request).toHaveBeenCalledWith(expect.stringContaining('collect.wav'));
  expect(request).toHaveBeenCalledWith(expect.stringContaining('voice/card-harbin.mp3'));
  expect(sources[0]?.start).toHaveBeenCalledWith(0,0,3.49);
  stop?.();
  for (const s of sources) {
    expect(s.stop).toHaveBeenCalledOnce();
    s.onended?.();
  }
  expect(ended).not.toHaveBeenCalled();
  const cleanup = readPostcard('harbin', .8, ended, true);
  await vi.waitFor(() => expect(sources).toHaveLength(4));
  expect(sources[1]?.start).toHaveBeenCalledWith(.54);
  expect(sources[2]?.start).toHaveBeenCalledWith(.08);
  expect(sources[3]?.start).toHaveBeenCalledWith(.63);
  sources[3]?.onended?.();
  expect(ended).toHaveBeenCalledOnce();
  cleanup?.();
});
