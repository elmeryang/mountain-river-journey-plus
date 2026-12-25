import { act, fireEvent, render, screen } from '@testing-library/react';
import { MapBoard } from '../../src/components/MapBoard';
import { startGame } from '../../src/game/setup';
import { tableScene } from '../../src/components/tableScene';

vi.mock('../../src/components/tableScene', () => ({ tableScene: vi.fn() }));
const create = vi.mocked(tableScene);
const table = startGame(() => .1, ['panda','lion']);

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console,'warn').mockImplementation(() => {});
  vi.stubGlobal('WebGL2RenderingContext', class {});
  create.mockReset().mockImplementation(() => ({ dispose:vi.fn(), update:vi.fn() }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function simulateImages(blocked?: string) {
  const requests: string[] = [];
  vi.stubGlobal('Image', class {
    onload?: () => void;
    onerror?: () => void;
    set src(url: string) {
      requests.push(url);
      if (blocked && url.includes(blocked)) this.onerror?.();
      else this.onload?.();
    }
  });
  return requests;
}

const advance = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

it('rebuilds the lost context at a lower cost with the latest public turn', async () => {
  const requests = simulateImages();
  const view = render(<MapBoard state={table} />);
  await advance();
  const canvas = view.container.querySelector('.rendered canvas')!;
  const dispose = create.mock.results[0]!.value.dispose;
  const lost = new Event('webglcontextlost', { cancelable:true });
  fireEvent(canvas, lost);
  expect(lost.defaultPrevented).toBe(true);
  expect(dispose).toHaveBeenCalledOnce();
  expect(screen.getByRole('status')).toHaveTextContent('3D 画面中断');
  view.rerender(<MapBoard state={{...table, currentPlayerIndex:1}} />);
  await advance(1000);
  expect(create).toHaveBeenCalledTimes(2);
  expect(create.mock.calls[1]![4].currentPlayerIndex).toBe(1);
  expect(create.mock.calls[1]![5]).toBe(true);
  expect(requests).toHaveLength(3);
  expect(view.container.querySelector('.rendered canvas')).not.toBe(canvas);
  expect(screen.queryByRole('status')).toBeNull();
});

it('bounds automatic retries and permits manual repair of a failed texture without another match', async () => {
  const requests = simulateImages('land.webp');
  const view = render(<MapBoard state={table} />);
  await advance(1000);
  await advance(3000);
  await advance(10000);
  expect(requests.filter(url => url.includes('land.webp'))).toHaveLength(3);
  expect(screen.getByRole('status')).toHaveTextContent('地图贴图加载失败');
  expect(create).not.toHaveBeenCalled();
  expect(screen.getByLabelText('北京')).toBeInTheDocument();
  const retry = simulateImages();
  fireEvent.click(screen.getByRole('button',{name:'重试 3D'}));
  await advance();
  expect(retry).toHaveLength(1);
  expect(view.container.querySelector('.rendered')).toBeTruthy();
  expect(create).toHaveBeenCalledTimes(1);
});

it('responds to browser restoration, cancels the delayed retry and stops work after unmount', async () => {
  simulateImages();
  const view = render(<MapBoard state={table} />);
  await advance();
  const canvas = view.container.querySelector('.rendered canvas')!;
  fireEvent(canvas, new Event('webglcontextlost'));
  fireEvent(canvas, new Event('webglcontextrestored'));
  await advance(5000);
  expect(create).toHaveBeenCalledTimes(2);
  fireEvent(view.container.querySelector('.rendered canvas')!, new Event('webglcontextlost'));
  view.unmount();
  await advance(10000);
  expect(create).toHaveBeenCalledTimes(2);
});

it('retries failed GPU initialization with a smaller buffer and keeps the same route', async () => {
  simulateImages();
  create.mockImplementationOnce(() => { throw new Error('GPU unavailable'); });
  render(<MapBoard state={table} preview={['beijing','shenyang']} />);
  await advance();
  expect(screen.getByRole('status')).toHaveTextContent('无法启动');
  await advance(1000);
  expect(create.mock.calls[1]![4].preview).toEqual(['beijing','shenyang']);
  expect(create.mock.calls[1]![5]).toBe(true);
});
