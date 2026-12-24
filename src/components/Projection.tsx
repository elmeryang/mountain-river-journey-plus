import { useEffect, useRef, useState } from 'react';
import { pieceById } from '../data/pieces';
import { isPublicBoardState, type PublicBoardState } from '../game/publicBoard';
import { Dialog } from './Guide';
import { MapBoard } from './MapBoard';
import { usePairScreen } from './PairScreen';
import { PlayerHud } from './PlayerHud';
import { PublicCards } from './PublicCards';
import { Title } from './SetupScreen';
import './projection.css';

const displayURL = new URL('?screen=public', window.location.href);
const channelName = (room: string) => 'mountain-river-' + room;

export function useProjection(snapshot: PublicBoardState) {
  const pairing = usePairScreen({ role: 'host', snapshot });
  const [room, setRoom] = useState('');
  const current = useRef(snapshot);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    current.current = snapshot;
    channel.current?.postMessage(snapshot);
  }, [snapshot]);

  useEffect(() => {
    if (!room) return;
    const sender = new BroadcastChannel(channelName(room));
    channel.current = sender;
    sender.onmessage = event => {
      if (event.data === 'ready') sender.postMessage(current.current);
    };
    sender.postMessage(current.current);
    return () => {
      sender.close();
      channel.current = null;
    };
  }, [room]);

  return (
    <>
      <p>大屏只显示地图、棋子、风物卡和胜者。请勿直接镜像操作端。</p>
      {'BroadcastChannel' in window && (
        <button onClick={() => {
          const id = room || crypto.randomUUID();
          setRoom(id);
          window.open(displayURL.href + '#' + id, '_blank', 'noopener');
        }}>在本机新窗口打开</button>
      )}
      <h3>连接另一台设备</h3>
      <p>在同一 Wi-Fi 的电脑打开游戏，点「大屏」后选择「用作公共大屏」，将电脑画面投到电视。</p>
      <a href={displayURL.href} target="_blank" rel="noopener">用作公共大屏 ↗</a>
      {pairing.panel}
    </>
  );
}

export function PublicScreen() {
  const room = window.location.hash.slice(1);
  const [board, setBoard] = useState<PublicBoardState | null>(null);
  const [options, setOptions] = useState(false);
  const pairing = usePairScreen({ role: 'display', onReceive: setBoard });
  useEffect(() => {
    if (pairing.connected) setOptions(false);
  }, [pairing.connected]);
  useEffect(() => {
    if (!room || !window.BroadcastChannel) return;
    const receiver = new BroadcastChannel(channelName(room));
    receiver.onmessage = event => {
      if (isPublicBoardState(event.data)) setBoard(event.data);
    };
    receiver.postMessage('ready');
    return () => receiver.close();
  }, [room]);

  const waiting = !board || board.stage === 'setup' || (!room && !pairing.connected);
  return (
    <main className="app-shell display">
      {waiting ? (
        <div className="modal connect">
          <h2>山河之旅 · 公共大屏</h2>
          <p>{room || pairing.connected ? '等待操作端开始旅程…' : '请在 iPad 上打开游戏，点「大屏」开始配对。'}</p>
          {!room && pairing.panel}
        </div>
      ) : (
        <div className="projected-table">
          <div className="board-frame"><MapBoard state={board} /></div>
          <aside className="tray">
            <Title />
            <div className="turn">
              {board.stage === 'settlement'
                ? '胜者 · ' + board.winnerIds.map(id => pieceById(board.players[id]!.pieceId).name).join('、')
                : '第 ' + (board.turnSerial + 1) + ' 回合'}
            </div>
            <PlayerHud state={board} />
            <PublicCards cities={board.scoringFaceUp} />
            {!room && (
              <button className="tool" onClick={() => setOptions(true)}>
                大屏已连接
              </button>
            )}
          </aside>
          {options && <Dialog title="大屏配对" close={() => setOptions(false)}>{pairing.panel}</Dialog>}
        </div>
      )}
    </main>
  );
}
