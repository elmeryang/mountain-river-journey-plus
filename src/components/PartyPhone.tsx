import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import { scoringCard } from '../data/scoringCards';
import { WIN_SCORE } from '../game/settlement';
import type { CityId,GameAction } from '../game/types';
import { rollSound } from '../audio/RollSound';
import { usePartyPhone } from './useParty';
import { PhoneLobby, type Phone } from './PartyLobby';
import { useJourney, useSettled } from './useJourney';
import { useGameScreen } from './useGameScreen';
import { useRoll, DiceRoller } from './DiceRoller';
import { Dialog, VictoryRule } from './Guide';
import { PlayerHud } from './PlayerHud';
import { CameraToggle } from './CameraToggle';
import { PieceIcon } from './PieceIcon';
import { MapBoard } from './MapBoard';
import { PrivateCards } from './PrivateCards';
import { PublicCards } from './PublicCards';
import { ScoringOverlay } from './ScoringOverlay';
import { QuizPanel } from './QuizPanel';
import { TicketTray } from './TicketTray';
import { EventModals } from './EventModals';
import { RouteControls } from './RouteControls';
import { Finale } from './Finale';

export function PartyPhone({invite}:{invite:string}) {
  const phone=usePartyPhone(invite);
  // Only deal on the lobby → play transition. A reconnect must not expose a card.
  const [inLobby,setInLobby]=useState(false);
  const playing=phone.packet?.play;
  useEffect(()=>{ if (playing!==undefined) setInLobby(playing===null); },[playing]);
  if (phone.error || !phone.packet) return <main className="party-wait"><section className="pick-seat">
    {phone.code ? <>
      <h2>请主持人核对数字</h2>
      <strong className="pair-digits">{phone.code}</strong>
      <p>请在大屏上为你选回原角色，90 秒内有效。</p>
      <button onClick={phone.retry}>重新连接</button>
    </> : <>
      <h2 role="status">{phone.error || '正在连接大屏…'}</h2>
      {phone.error && phone.error!=='本桌已满' && !phone.error.includes('另一个页面') && <p>请保留大屏对局。需要重新扫码时，在大屏点「手机重连」。</p>}
      {phone.error && <button onClick={phone.retry}>{phone.error.includes('另一个页面')?'在此页继续':'重新连接'}</button>}
    </>}
  </section></main>;
  return phone.packet.play ? <Controller phone={phone} deal={inLobby}/> : <PhoneLobby phone={phone}/>;
}

function Controller({phone,deal}:{phone:Phone;deal:boolean}) {
  const {me,play,now,clockOffset}=phone.packet!;
  const {board,own,phase,pendingGoIndex,bonusRemaining}=play!;
  const screen=useGameScreen();
  const handButton=useRef<HTMLButtonElement>(null);
  const [panel,setPanel]=useState<'hand'|'destination'|'scores'|null>(
    deal && board.turnSerial===0 && !document.hidden ? 'destination' : null);
  const [inspect,show]=useState<CityId>();
  const close=useCallback(()=>setPanel(null),[]);
  const [wideTurn,setWideTurn]=useState<number|null>(null);
  const moving=useJourney(board.journey);
  const rolling=useRoll(board.dice,board.turnSerial);
  const hand=useSettled(own.hand,rolling);
  const mine=me===board.currentPlayerIndex;
  const wide=wideTurn===board.turnSerial;
  const active=mine && !moving && !board.prize && !board.encounter;
  const picking=active && !rolling && (phase==='chooseGo'||phase==='shanghaiBonus');
  const aiming=(phase==='awaitMove'||phase==='freeMove') && !moving && !rolling;
  const name=pieceById(own.pieceId).name;
  const turn=pieceById(board.players[board.currentPlayerIndex].pieceId).name;
  const offset=useMemo(()=>clockOffset ?? now-Date.now(),[clockOffset,now]);
  const send=(action:GameAction)=>{
    if (action.type==='CONFIRM') setWideTurn(null);
    phone.send(action);
  };
  useEffect(()=>{ if(board.quiz||board.prize||board.stage==='settlement') {setPanel(null);show(undefined);} },
    [board.quiz?.id,board.prize,board.stage]);
  useEffect(()=>show(undefined),[board.journey?.serial,board.turnSerial]);
  if(board.stage==='settlement'&&!moving) return <Finale board={board} volume={0}/>;
  const chooseGo=!!board.dice && pendingGoIndex!==null && !rolling;
  const overview = !moving && (wide || picking || chooseGo || phase==='shanghaiBonus');
  return <div className={'app-shell handset remote'+(screen.compact?' compact':'')}>
    {board.quiz && <QuizPanel board={board} offset={offset} volume={0} seat={me}
      answer={(_,choice)=>phone.send({type:'answer',id:board.quiz!.id,choice})}/>}
    <header className="top-bar" inert={!!board.quiz}>
      <button className="badge" aria-label="我的积分" onClick={()=>setPanel('scores')}>
        <PieceIcon pieceId={own.pieceId} size={56}/>
        <span className="badge-name"><strong>{name}</strong><small>{cityById(own.cityId).name} · 第 {board.turnSerial+1} 回合</small></span>
        <span className="score-medal"><span>积分</span><b>{board.scores[me]} 分</b><span> / {WIN_SCORE}</span></span>
      </button>
      <span className={'turn-beacon'+(active?' up':'')}>{moving?'旅途中':board.prize?'即将抢答':board.encounter?'城市奇遇':mine?'轮到你了':turn+' 行动中'}</span>
    </header>
    <main inert={!!board.quiz} className={'tabletop'+(picking?' picking':'')+(aiming?' aiming':'')}>
      <div className="board-surface" data-moving={moving}>
        <MapBoard state={board} moving={moving} overview={overview}
          choosingGo={picking||chooseGo} aim={active&&aiming?board.aim:[]} preview={board.preview}
          onSelectCity={cityId=>send({type:'SELECT_CITY',cityId})}/>
        <DiceRoller dice={board.dice} turn={board.turnSerial} moving={moving} volume={0}
          ready={active && phase==='awaitRoll' && panel!=='destination' ? {
            onRoll:()=>send({type:'ROLL_DICE'}), volume:.65, single:own.restriction==='single',
          } : undefined}/>
      </div>
      <PublicCards cities={board.scoringFaceUp} onInspect={moving || board.encounter || board.prize ? undefined : id=>{ void rollSound.arm();show(id); }}/>
      {!picking && <TicketTray hand={hand} title="我的车票"/>}
      <aside className="control-deck">
        {screen.button}
        {!picking && <>
          {mine && own.restriction && <p className="turn-limit">{own.restriction==='single'?'本轮单骰':'本轮限走一站'}</p>}
          {!chooseGo && phase!=='shanghaiBonus' && <CameraToggle wide={wide} toggle={()=>setWideTurn(wide?null:board.turnSerial)}/>}
          <button ref={handButton} className="tool my-card" aria-label="查看我的卡牌" onClick={()=>setPanel('hand')}>
            <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 8l6-2m-6 2 5 17 5-1M12 3l13 3-4 19-13-3zM17 10l2 4-4 3-2-4z"/></svg>手牌
          </button>
          {active && <RouteControls player={own} state={{phase,selectedPath:board.preview.length?board.preview:null,reachableCityIds:board.aim}} dispatch={send} rolling={rolling}/>}
        </>}
      </aside>
      {picking && <EventModals state={{phase,dice:board.dice,players:[own],currentPlayerIndex:0,bonusRemaining,pendingGoIndex}}
        onGoColor={color=>send({type:'CHOOSE_GO_COLOR',color})} onBonusColor={color=>send({type:'CHOOSE_BONUS_COLOR',color})}/>}
      {screen.hint}
    </main>
    {(panel==='destination'||panel==='hand') && <PrivateCards player={own} close={close}
      dealt={panel==='destination'} handButton={handButton}/>}
    {panel==='scores' && <Dialog title="当前积分" close={close}>
      <div className="score-sheet"><PlayerHud state={board}/></div><VictoryRule/>
    </Dialog>}
    {board.prize&&!moving&&!board.quiz && <ScoringOverlay board={board} overlay={scoringCard(board.prize)!} traveler={turn} score={board.scores[board.currentPlayerIndex]}/>}
    {inspect && !board.prize && <ScoringOverlay inspect overlay={scoringCard(inspect)!} volume={.65} onClose={()=>show(undefined)}/>}
  </div>;
}
