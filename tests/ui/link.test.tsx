import { act, renderHook, waitFor } from '@testing-library/react';
import { useLink } from '../../src/components/useLink';
import { publicBoard } from '../../src/game/publicBoard';
import { startGame } from '../../src/game/reducer';

class Signals {
  events = new Map<string, (data?: unknown) => void>();
  on(name: string, action: (data?: unknown) => void) { this.events.set(name, action); }
  emit(name: string, value?: unknown) { act(() => this.events.get(name)?.(value)); }
}

class Channel extends Signals {
  metadata = { token: 'token' };
  send = vi.fn();
  close = vi.fn();
}
const channels: Channel[] = [];
const peers: Signals[] = [];
vi.mock('peerjs', () => ({
  Peer: class extends Signals {
    constructor() { super(); peers.push(this); }
    destroy() {}
    connect() {
      const link = new Channel();
      channels.push(link);
      return link;
    }
  },
}));

beforeEach(() => { peers.length = 0; channels.length = 0; });

it('binds exactly one handset and can resume after the first one disconnects', async () => {
  const receive = vi.fn();
  const { result } = renderHook(() => useLink('display.token', { receive }));
  await waitFor(() => expect(peers).toHaveLength(1));
  const tv = peers[0]!;
  tv.emit('open');
  const rejected = new Channel();
  rejected.metadata.token = 'wrong';
  tv.emit('connection', rejected);
  expect(rejected.close).toHaveBeenCalled();
  const phone = new Channel();
  tv.emit('connection', phone);
  phone.emit('open');
  expect(phone.send).toHaveBeenCalledWith('ready');
  const game = startGame(() => 0, ['crane', 'koi']);
  phone.emit('data', game);
  expect(receive).not.toHaveBeenCalled();
  phone.emit('data', publicBoard(game));
  expect(result.current.status).toBe('linked');
  const extra = new Channel();
  tv.emit('connection', extra);
  expect(extra.close).toHaveBeenCalled();
  phone.emit('close');
  expect(result.current.status).toBe('waiting');
  const replacement = new Channel();
  tv.emit('connection', replacement);
  replacement.emit('data', publicBoard(game));
  expect(receive).toHaveBeenCalledTimes(2);
  expect(result.current.status).toBe('linked');
});

it('releases the screen if the handset vanishes without a close event', async () => {
  const receive = vi.fn();
  const { result } = renderHook(() => useLink('display.token', { receive }));
  await waitFor(() => expect(peers).toHaveLength(1));
  vi.useFakeTimers();
  try {
    const tv = peers[0]!;
    tv.emit('open');
    const phone = new Channel();
    tv.emit('connection', phone);
    phone.emit('open');
    phone.emit('data', publicBoard(startGame(() => 0)));
    act(() => { vi.advanceTimersByTime(9000); });
    phone.emit('data', 'alive');
    act(() => { vi.advanceTimersByTime(9000); });
    expect(result.current.status).toBe('linked');
    expect(receive).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(3000); });
    expect(result.current.status).toBe('waiting');
    expect(phone.close).toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});

it('sends only the public snapshot after the display is ready', async () => {
  const snapshot = publicBoard(startGame(() => 0));
  const { result } = renderHook(() => useLink('display.token', { snapshot }));
  await waitFor(() => expect(result.current.status).toBe('connecting'));
  await waitFor(() => expect(peers.at(-1)?.events.has('open')).toBe(true));
  peers.at(-1)!.emit('open');
  const link = channels.at(-1)!;
  link.emit('data', { type: 'ROLL_DICE' });
  expect(link.send).not.toHaveBeenCalled();
  link.emit('data', 'ready');
  expect(link.send).toHaveBeenCalledWith(snapshot);
  link.emit('close');
  expect(result.current.status).toBe('failed');
});

it('restores the current pass-and-play board automatically after losing the display',async()=>{
  const snapshot=publicBoard(startGame(()=>0));
  const {result}=renderHook(()=>useLink('display.token',{snapshot}));
  await waitFor(()=>expect(peers.length).toBe(1));
  peers[0].emit('open');
  channels[0].emit('data','ready');
  channels[0].emit('close');
  expect(result.current.status).toBe('failed');
  await waitFor(()=>expect(peers.length).toBe(2),{timeout:2000});
  peers[1].emit('open');
  channels[1].emit('data','ready');
  expect(channels[1].send).toHaveBeenCalledWith(snapshot);
  expect(result.current.status).toBe('linked');
});
