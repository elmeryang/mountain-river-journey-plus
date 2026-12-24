import { fireEvent, render, screen, act } from '@testing-library/react';
import { readCode, usePairScreen } from '../../src/components/PairScreen';
import { publicBoard } from '../../src/game/publicBoard';
import { createInitialState } from '../../src/game/setup';

const snapshot = publicBoard(createInitialState());
function Panel({ display = false }) {
  return usePairScreen({ role: display ? 'display' : 'host', snapshot }).panel;
}
afterEach(() => vi.unstubAllGlobals());

it('rejects malformed offers before opening a peer', () => {
  render(<Panel display />);
  fireEvent.change(screen.getByLabelText('粘贴配对信息'), { target: { value: 'oops' } });
  fireEvent.click(screen.getByText('生成回复码'));
  expect(screen.getByRole('status')).toHaveTextContent('完整');
  expect(() => readCode('offer-' + btoa('v=0 m=audio '), 'offer')).toThrow();
});

it('waits for candidates, sends the public state and closes the connection', async () => {
  const data = { label: 'public-board', close: vi.fn(), send: vi.fn(), onopen: vi.fn() };
  const sdp = 'v=0\r\nm=application 9\r\na=candidate:1';
  const peer = {
    close: vi.fn(), createDataChannel: () => data, createOffer: vi.fn(),
    setLocalDescription: vi.fn(), setRemoteDescription: vi.fn(), iceGatheringState: 'gathering',
    localDescription: { type: 'offer', sdp }, onicegatheringstatechange: vi.fn(),
  };
  vi.stubGlobal('RTCPeerConnection', vi.fn(() => peer));
  render(<Panel />);
  await act(async () => { fireEvent.click(screen.getByText('创建配对码')); });
  expect(screen.queryByText('复制配对码')).toBeNull();
  peer.iceGatheringState = 'complete';
  act(() => { peer.onicegatheringstatechange(); });
  expect(screen.getByLabelText('配对码')).toHaveValue('offer-' + btoa(sdp));
  fireEvent.change(screen.getByLabelText('粘贴配对信息'), { target: { value: 'answer-' + btoa(sdp) } });
  await act(async () => { fireEvent.click(screen.getByText('完成配对')); });
  expect(peer.setRemoteDescription).toHaveBeenCalledWith({ type: 'answer', sdp });
  act(() => { data.onopen(); });
  expect(data.send).toHaveBeenCalledWith(JSON.stringify(snapshot));
  fireEvent.click(screen.getByText('断开连接'));
  expect(peer.close).toHaveBeenCalled();
  expect(data.close).toHaveBeenCalled();
});
