import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { readInvite, useLink } from './useLink';
import { useJourney, useSettled } from './useJourney';
import { TicketTray } from './TicketTray';
import { DiceRoller } from './DiceRoller';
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
  const invite = readInvite(location.hash);
  const link = useLink(invite, { snapshot });
  const label = link.status === 'linked' || pairing.connected ? '已连大屏'
    : link.status === 'failed' ? '连接中断' : invite ? '连接中' : '大屏';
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

  const panel = (
    <>
      {invite && <p role="status">{label} {link.status === 'failed' &&
        <>确认电视已显示原二维码，如提示重试请先在电视重试。<button onClick={link.reconnect}>重新连接</button></>}</p>}
      <p>用一台手机扫大屏二维码，轮流选角。大屏公开当前车票、骰子、位置与风物卡。秘密目的地只在手机查看，请勿镜像手机。</p>
      {'BroadcastChannel' in window && (
        <button onClick={() => {
          const id = room || crypto.randomUUID();
          setRoom(id);
          window.open(displayURL.href + '#' + id, '_blank', 'noopener');
        }}>在本机新窗口打开</button>
      )}
      <h3>连接另一台设备</h3>
      <p>在电视浏览器打开下方链接，或在电脑打开后投到电视。已开局请使用手动配对，刷新手机会丢失对局。</p>
      <a href={displayURL.href} target="_blank" rel="noopener">用作公共大屏 ↗</a>
      {pairing.panel}
    </>
  );
  return { panel, label };
}

export function PublicScreen() {
  const room = window.location.hash.slice(1);
  const [invite] = useState(() => room || !crypto.randomUUID ? '' : crypto.randomUUID() + '.' + crypto.randomUUID());
  const url = new URL(window.location.pathname, location.origin);
  url.hash = 'join=' + invite;
  const [board, setBoard] = useState<PublicBoardState | null>(null);
  const [options, setOptions] = useState(false);
  const pairing = usePairScreen({ role: 'display', onReceive: setBoard });
  const link = useLink(pairing.connected ? '' : invite, { receive: setBoard });
  const linked = pairing.connected || link.status === 'linked';
  const moving = useJourney(board?.journey);
  const hud = useSettled(board, moving) ?? board;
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

  const waiting = !hud || !board || board.stage === 'setup' || (!room && !linked);
  return (
    <main className="app-shell display">
      {waiting ? (
        <section className="connect">
          <Title />
          {room || linked ? <h2>已连接 · 请在手机上选角色并开始旅程</h2> : <>
            <h2>用一台手机扫码开局</h2>
            {link.status === 'waiting'
              ? <QRCodeSVG className="invite" value={url.href} size={360} marginSize={4} fgColor="#0c322f" />
              : !invite || link.status === 'failed'
                ? <p>扫码连接不可用，请手动配对。 <button onClick={link.reconnect}>重试</button></p>
                : <p>正在准备二维码…</p>}
            <p>2–6 人轮流传递手机 · 目的地仅自己可见</p>
          </>}
          {!room && link.status !== 'linked' && <details open={pairing.connected}>
            <summary>手动配对</summary>{pairing.panel}
          </details>}
        </section>
      ) : (
        <div className="projected-table">
          <div className="board-frame"><MapBoard state={board} moving={moving} />
            {board.dice && <div className="casting" hidden={moving} key={board.turnSerial}>
              <DiceRoller dice={board.dice} canRoll={false} onRoll={() => {}} />
            </div>}</div>
          <aside className="tray">
            <Title />
            <div className="turn">
              {moving && board.journey ? pieceById(board.players[board.journey.playerId]!.pieceId).name + ' · 旅途中'
                : board.stage === 'settlement'
                ? '胜者 · ' + board.winnerIds.map(id => pieceById(board.players[id]!.pieceId).name).join('、')
                : '第 ' + (board.turnSerial + 1) + ' 回合'}
            </div>
            <PlayerHud state={hud} />
            <TicketTray hand={hud.tickets} title={pieceById(hud.players[hud.currentPlayerIndex]!.pieceId).name + '的车票'} />
            <PublicCards cities={hud.scoringFaceUp} />
            {pairing.connected && (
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
