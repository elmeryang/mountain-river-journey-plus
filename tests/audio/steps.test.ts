import { renderHook } from '@testing-library/react';
import { rollSound } from '../../src/audio/RollSound';
import { playSteps } from '../../src/audio/steps';
import { footfalls } from '../../src/components/travel';
import { useFootsteps } from '../../src/components/useJourney';
import { publicBoard } from '../../src/game/publicBoard';
import { startGame } from '../../src/game/setup';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('uses the moving piece, schedules each contact just once and silences on mute', async () => {
  const start = vi.fn(), stop = vi.fn();
  const gain = {gain:{value:0},connect:vi.fn()};
  const ctx = {
    state:'running', currentTime:0, decodeAudioData:vi.fn(async () => ({})),
    createBufferSource:() => ({playbackRate:{value:1},start,stop,connect:() => gain,disconnect:vi.fn()}),
    createGain:() => gain,
  };
  vi.spyOn(rollSound,'output','get').mockReturnValue(ctx as unknown as AudioContext);
  const request = vi.fn(async () => ({arrayBuffer: async () => new ArrayBuffer(8)}));
  vi.stubGlobal('fetch',request);
  const table = publicBoard(startGame(() => 0,['koi','lion']));
  const {rerender} = renderHook(({board,volume}) => useFootsteps(board,volume,true),
    {initialProps:{board:table, volume:.8}});
  expect(start).not.toHaveBeenCalled();
  expect(request).toHaveBeenCalledWith(expect.stringContaining('steps/koi.wav'));
  table.currentPlayerIndex = 1;
  table.journey = {serial:1, playerId:0, path:['beijing','shenyang','harbin']};
  rerender({board:table,volume:.8});
  await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(8));
  expect(start.mock.calls[0]![0]).toBeCloseTo(.535-.016);
  expect(start.mock.calls[7]![0]).toBeCloseTo(1.83-.016/.97);
  rerender({board:structuredClone(table),volume:.8});
  expect(start).toHaveBeenCalledTimes(8);
  rerender({board:table,volume:0});
  expect(stop).toHaveBeenCalledTimes(8);
  expect(footfalls(1)).toEqual([.535,.72,.905,1.09]);
  expect(playSteps('lion',footfalls(1),0)).toBeUndefined();
});
