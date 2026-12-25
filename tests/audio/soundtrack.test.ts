import { act, renderHook, waitFor } from '@testing-library/react';
import { rollSound } from '../../src/audio/RollSound';
import { useSoundtrack } from '../../src/audio/soundtrack';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function audio() {
  const volume = vi.fn();
  const ctx = {
    createBufferSource: () => ({
      connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), loop: false,
    }),
    createGain: () => ({
      connect: vi.fn(), disconnect: vi.fn(), context: { currentTime: 10 },
      gain: { setTargetAtTime: volume, cancelScheduledValues: vi.fn() },
    }),
    decodeAudioData: vi.fn(async () => ({})),
  };
  vi.spyOn(rollSound, 'output', 'get').mockReturnValue(ctx as unknown as AudioContext);
  const sources = vi.spyOn(ctx, 'createBufferSource');
  const fetchTrack = vi.fn(async () => ({arrayBuffer: async () => new ArrayBuffer(12)}));
  vi.stubGlobal('fetch', fetchTrack);
  return { fetchTrack, sources, volume };
}

it('starts only after unlocking the TV, ducks without restarting and honors both mute switches', async () => {
  const { fetchTrack, sources, volume } = audio();
  const { result, rerender } = renderHook(([on, voice]) => useSoundtrack(on, voice), {
    initialProps: [false, false],
  });
  expect(fetchTrack).not.toHaveBeenCalled();
  rerender([true, false]);
  const first = sources.mock.results[0].value;
  await waitFor(() => expect(first.start).toHaveBeenCalledOnce());
  expect(first.loop).toBe(true);
  rerender([true, true]);
  expect(volume.mock.calls[1][0]).toBeLessThan(volume.mock.calls[0][0]);
  rerender([true, false]);
  expect(volume.mock.calls[2][0]).toEqual(volume.mock.calls[0][0]);
  expect(sources).toHaveBeenCalledOnce();
  act(() => result.current.toggleMusic());
  expect(first.stop).toHaveBeenCalledOnce();
  act(() => result.current.toggleMusic());
  const second = sources.mock.results[1].value;
  expect(second.start).toHaveBeenCalledOnce();
  expect(fetchTrack).toHaveBeenCalledOnce();
  rerender([false, false]);
  expect(second.stop).toHaveBeenCalledOnce();
});

it('allows retry after a failed music request and ignores a late response after unmount', async () => {
  const { fetchTrack, sources } = audio();
  fetchTrack.mockRejectedValueOnce(new Error('offline'));
  const { result, unmount } = renderHook(() => useSoundtrack(true, false));
  await waitFor(() => expect(result.current.failed).toBe(true));
  act(() => result.current.toggleMusic());
  expect(result.current.music).toBe(true);
  unmount();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(sources.mock.results[1].value.start).not.toHaveBeenCalled();
});
