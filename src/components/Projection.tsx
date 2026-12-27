import { PartyLobby, RecoveryDialog, type Host } from './PartyLobby';
import { usePartyHost } from './useParty';
import { useGameScreen } from './useGameScreen';
import { QuizPanel } from './QuizPanel';
import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { readInvite, useLink } from './useLink';
import { useFootsteps, useJourney, useSettled } from './useJourney';
import { TicketTray } from './TicketTray';
import { CameraToggle } from './CameraToggle';
import { cityById } from '../data/cities';
import { Finale } from './Finale';
import { useSoundtrack } from '../audio/soundtrack';
import { rollSound } from '../audio/RollSound';
import { DiceRoller, useRoll } from './DiceRoller';
import { pieceById } from '../data/pieces';
import { isPublicBoardState, type PublicBoardState } from '../game/publicBoard';
import { Dialog } from './Guide';
import { MapBoard } from './MapBoard';
import { usePairScreen } from './PairScreen';
import { WIN_SCORE } from '../game/settlement';
import { EncounterCard } from './EncounterCard';
import { JourneyIntro } from './JourneyIntro';
import { PlayerHud } from './PlayerHud';
import { ScoringOverlay } from './ScoringOverlay';
import { scoringCard } from '../data/scoringCards';
import { pendingGoIndex } from '../game/dice';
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
        <>正在自动重连，请保留电视和手机上的原页面。<button onClick={link.reconnect}>重新连接</button></>}</p>}
      <p>多人各用一部手机，请先在 iPad 打开<a href="?screen=public" target="_blank" rel="noopener">多人大厅</a>，再各自扫码。</p>
      <p>传机模式用一台手机扫大屏二维码，轮流选角。大屏公开当前车票、骰子、位置与城市卡。秘密目的地只在手机查看，请勿镜像手机。</p>
      {'BroadcastChannel' in window && (
        <button onClick={() => {
          const id = room || crypto.randomUUID();
          setRoom(id);
          window.open(displayURL.href + '#' + id, '_blank', 'noopener');
        }}>在本机新窗口打开</button>
      )}
      <h3>连接另一台设备</h3>
      <p>在电视浏览器打开下方链接，或在电脑打开后投到电视。已开局请使用手动配对，刷新手机会丢失对局。</p>
      <a href={displayURL.href + '&pass=1'} target="_blank" rel="noopener">用作公共大屏 ↗</a>
      {pairing.panel}
    </>
  );
  return { panel, label };
}

export function PartyScreen() {
  const host = usePartyHost();
  return <PublicScreen host={host}/>;
}

export function PublicScreen({host}:{host?:Host} = {}) {
  const screen = useGameScreen(true);
  const room = window.location.hash.slice(1);
  const [invite] = useState(() => host || room || !crypto.randomUUID ? '' : crypto.randomUUID() + '.' + crypto.randomUUID());
  const url = new URL(window.location.pathname, location.origin);
  url.hash = 'join=' + invite;
  const [received, setBoard] = useState<PublicBoardState | null>(null);
  const board=host ? host.board : received;
  const [options, setOptions] = useState(false);
  const pairing = usePairScreen({ role: 'display', onReceive: setBoard });
  const link = useLink(pairing.connected ? '' : invite, { receive: setBoard });
  const linked = !!host || pairing.connected || link.status === 'linked';
  const [sound,setSound] = useState(false);
  const [unavailable,setUnavailable] = useState(false);
  const [override, setOverride] = useState<boolean | null>(null);
  useEffect(() => setOverride(null), [board?.turnSerial,board?.overview]);
  const rolling = useRoll(board?.dice ?? null, board?.turnSerial ?? 0);
  // Keep the dice close until they land. Both GO picks share one temporary
  // overview without overwriting the phone or TV's normal camera preference.
  const choosingGo = !rolling && !!board?.dice && pendingGoIndex(board.dice) !== null;
  const wide = choosingGo || (override ?? board?.overview ?? false);
  const moving = useJourney(board?.journey);
  useFootsteps(board, sound ? .88 : 0, moving);
  const { music, failed, toggleMusic } = useSoundtrack(sound && (moving || board?.stage !== 'settlement'), !!(board?.prize || board?.encounter) && !moving);
  const enableSound = async (preview=true) => {
    const ok = await rollSound.arm();
    setUnavailable(!ok);
    setSound(ok);
    if (ok && preview) void rollSound.play(.88);
  };
  const present = () => {
    if (!sound) void enableSound();
    void screen.enter();
  };
  const audioButton = <><button className="tool sound-switch" aria-pressed={sound} onClick={() => {
    if (sound) { rollSound.stop(); setSound(false); }
    else void enableSound();
  }}>{sound ? '大屏静音' : unavailable ? '重试声音' : '开启声音'}</button>
    {sound && <button className="tool music-switch" aria-pressed={music} onClick={toggleMusic}>
      {failed ? '重试音乐' : music ? '音乐开' : '音乐关'}
    </button>}</>;
  const hud = useSettled(board, moving || rolling) ?? board;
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
  const controls = <div className="lobby-sound">
    {!sound && !screen.installed && !screen.native && !unavailable && <button className="tool present" onClick={present}>全屏并开启声音</button>}
    {(!host || sound || screen.installed || screen.native || unavailable) && <>{audioButton}{screen.button}</>}
  </div>;
  const dropped = host && board && !moving && !board.prize && !board.encounter &&
    !host.room.members[board.currentPlayerIndex]?.online;
  return (
    <main className={waiting ? 'app-shell display' : 'app-shell display showing'}>
      {screen.hint}
      {waiting && host ? <div className="room-frame">
        <PartyLobby host={host} start={()=>{present();host.start();}}/>
        {controls}
      </div> : waiting ? (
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
          {controls}
          {!room && link.status !== 'linked' && <details open={pairing.connected}>
            <summary>手动配对</summary>{pairing.panel}
          </details>}
        </section>
      ) : !moving && board.stage === 'settlement' ? (
        <Finale board={board} volume={sound ? .88 : 0} onRestart={host?.restart}
          breakdown={host?.room.game?.settlement ?? undefined} />
      ) : (
        <div className="broadcast">
          <div className="board-surface" data-moving={moving}>
            <MapBoard state={board} moving={moving} overview={wide && !moving} choosingGo={choosingGo}
              aim={rolling || moving ? [] : board.aim} preview={moving ? [] : board.preview} />
            <DiceRoller dice={board.dice} turn={board.turnSerial} volume={sound ? .88 : 0} moving={moving} />
          </div>
          {board.quiz && <QuizPanel board={board} onRead={host?.finishReading} volume={sound ? .88 : 0}
            enableVoice={host && !sound ? ()=>void enableSound(false) : undefined}/>}
          {board.prize && !board.quiz && <ScoringOverlay board={board} onClose={host?.beginQuiz} key={board.prize} moving={moving}
            overlay={scoringCard(board.prize)!} volume={sound ? .88 : 0}
            traveler={pieceById(board.players[board.currentPlayerIndex]!.pieceId).name}
            score={board.scores[board.currentPlayerIndex]} />}
          {board.encounter && board.journey && <EncounterCard event={board.encounter}
            serial={board.journey.serial} moving={moving} finish={host?.finishStory} volume={sound ? .88 : 0} />}
          {board.introStep !== null && <JourneyIntro step={board.introStep} />}
          <div className="watch-tools">
            {host && <button className="tool" onClick={()=>host.recover(true)}>手机重连</button>}
            {pairing.connected && <button className="tool" onClick={() => setOptions(true)}>配对</button>}
            {audioButton}
            {!choosingGo && <CameraToggle wide={wide} toggle={() => setOverride(!wide)} />}
            {screen.button}
          </div>
          {dropped && <div className="offline-turn">
            {pieceById(board.players[board.currentPlayerIndex].pieceId).name} 已掉线 · 可在右上角点「手机重连」
            <button onClick={host.skip}>跳过本轮</button>
          </div>}
          {host?.online==='failed' && <button className="retry-room" onClick={host.retry}>恢复房间连接</button>}
          <section className="roster">
            <div className="turn">{moving ? '旅途中' : '第 ' + (hud.turnSerial + 1) + ' 回合'}</div>
            <PlayerHud state={hud} />
          </section>
          <TicketTray hand={hud.tickets} title={pieceById(hud.players[hud.currentPlayerIndex]!.pieceId).name + '的车票'} />
          <PublicCards cities={hud.scoringFaceUp} />
          {!moving && !rolling && board.stage === 'playing' && board.introStep === null &&
            !board.prize && !board.encounter && !board.preview.length && !wide && <div className="goal-note">抵达自己的目的地 · 含目的地牌满 {WIN_SCORE} 分获胜</div>}
          {(!moving && !rolling && board.preview.length > 1) &&
            <div className="destination-ribbon">
              {board.preview.map(id => cityById(id).name).join(' → ')}
            </div>}
          {host?.recovering && <RecoveryDialog host={host}/>}
          {options && <Dialog title="大屏配对" close={() => setOptions(false)}>{pairing.panel}</Dialog>}
        </div>
      )}
    </main>
  );
}
