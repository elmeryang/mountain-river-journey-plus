import { useEffect, useState, useId, useRef, type RefObject } from 'react';
import { rollSound } from '../audio/RollSound';
import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import { scoringPoints } from '../game/scoring';
import './privateCards.css';
import { WIN_SCORE, pointsAtDestination } from '../game/settlement';
import type { PlayerState } from '../game/types';
import { Dialog } from './Guide';
import { TicketTray } from './TicketTray';

function GiltFrame() {
  return <svg className="gilt-frame" viewBox="0 0 200 280" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M33 10H167Q167 33 190 33V247Q167 247 167 270H33Q33 247 10 247V33Q33 33 33 10Z"/>
    {[1,-1].map(y => <g key={y} transform={y === 1 ? '' : 'translate(200 280) rotate(180)'}>
      <path d="M58 16H88l5-5h14l5 5h30M78 19h10l5-2h14l5 2h10"/>
      <path fill="currentColor" d="M95 11l5-4 5 4-5 4Z"/>
      {[1,-1].map(x => <g key={x} transform={x === 1 ? '' : 'translate(200 0) scale(-1 1)'}>
        <path strokeWidth="1.5" d="M10 27V10H27V21H15V15H21M27 10Q27 27 10 27M15 39V63"/>
        <path d="M10 132l5 8-5 8-5-8Z" fill="currentColor"/>
        <path d="M13 73V126M13 154V207M34 33l-9 3 5-9"/>
      </g>)}
    </g>)}
  </svg>;
}

function DestinationCard({player,dealt}: {player:PlayerState;dealt:boolean}) {
  const cityId = player.destinationId;
  const value = pointsAtDestination(player);
  const remaining = WIN_SCORE - scoringPoints(player) - value;
  const [revealed, reveal] = useState(dealt);
  const description = useId();
  return <button type="button" className="destination-card" aria-pressed={revealed}
    aria-label={revealed ? '翻回牌背' : '翻开目的地'} aria-describedby={revealed ? description : undefined}
    onClick={() => reveal(!revealed)}>
    <span className="card-stock">
      <span className="card-side card-reverse" aria-hidden="true">
        <GiltFrame />
        <span className="card-heading">目的地牌</span>
        <span className="card-moon">
          <svg viewBox="0 0 120 120" fill="none" stroke="#593325" strokeLinecap="round">
            <circle cx="73" cy="31" r="12" fill="#c93f20" stroke="none" />
            <path d="M31 29q4 0 6 3 2-4 7-5m-4 11q3 0 5 2 2-4 5-4m-24 5q2 0 4 2 1-3 4-3"/>
          </svg>
        </span>
        <svg className="card-clouds" viewBox="0 0 200 120" fill="none" stroke="currentColor" strokeWidth="1.4">
          <path d="M14 42h38a5 5 0 1 0-4-8q-1-9-9-7t-7 8q-3-5-8 0M13 38h22m5 0h3M26 46h14"/>
          <path d="M187 85h-41a5 5 0 1 1 4-8q1-9 9-7t7 8q3-5 8 0M187 81h-24m-5 0h-3M181 89h-21"/>
        </svg>
        <span className="card-brush">山河之旅</span>
        <span className="card-caption">轻触翻牌</span>
      </span>
      <span className="card-side card-obverse" aria-hidden={!revealed} id={description}>
        <GiltFrame />
        {revealed && <>
          <span className="card-heading">秘密目的地</span>
          <img className="destination-model" alt="" src={import.meta.env.BASE_URL+'art/cities/'+cityId+'.webp'} />
          <strong>{cityById(cityId).name}</strong>
          <span className="card-caption">到站 ＋{value} 分</span>
          <span className="personal-goal">{remaining > 0
            ? '还需收集 ' + remaining + ' 分' : '分数已够，抵达即胜'}</span>
        </>}
      </span>
    </span>
  </button>;
}

export function PrivateCards({ player, close, dealt=false, handButton }: {
  player: PlayerState; close: () => void; dealt?: boolean; handButton?: RefObject<HTMLButtonElement|null>;
}) {
  const body=useRef<HTMLDivElement>(null);
  function stow(event?:{preventDefault():void}) {
    event?.preventDefault();
    if (dealt) void rollSound.arm();
    const card=body.current?.querySelector<HTMLElement>('.destination-card');
    const target=handButton?.current;
    if (!card?.animate || !target || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      close();
      return;
    }
    if (body.current?.classList.contains('stowing')) return;
    const a=card.getBoundingClientRect(), b=target.getBoundingClientRect();
    const dx=b.left+b.width/2-a.left-a.width/2;
    const dy=b.top+b.height/2-a.top-a.height/2;
    body.current?.classList.add('stowing');
    const flight=card.animate([
      {transform:'none'},
      {transform:'translateY(-8px) rotate(4deg) scale(1.02)',offset:.16},
      {transform:`translate(${dx}px,${dy}px) rotate(-12deg) scale(.08)`},
    ],{duration:520,easing:'cubic-bezier(.38,0,.22,1)',fill:'forwards'});
    flight.onfinish=()=>{
      if (!body.current) return;
      target.animate?.([{scale:'1.2',boxShadow:'0 0 18px 7px #ffe291'},{scale:'1'}],{duration:430});
      close();
    };
    flight.oncancel=()=>{ if(body.current) close(); };
  }
  useEffect(() => {
    const timeout = window.setTimeout(stow, 20000);
    window.addEventListener('blur', close);
    window.addEventListener('pagehide', close);
    document.addEventListener('visibilitychange', close);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('blur', close);
      window.removeEventListener('pagehide', close);
      document.removeEventListener('visibilitychange', close);
    };
  }, [close]);

  return (
    <Dialog title={player.name + ' · ' + pieceById(player.pieceId).name} close={stow}>
      <div ref={body} className="private-cards">
        <DestinationCard key={player.id} player={player} dealt={dealt} />
        <div className="travel-wallet">
          {dealt ? <div className="deal-message">
            <h3>记住你的目的地</h3>
            <p>只有你能看到这张牌。<br/>随时点左下角的「手牌」再翻看。</p>
          </div> : <>
            <TicketTray hand={player.hand} />
            <h3>我的城市卡 <small>{scoringPoints(player) - player.eventPoints - (player.quizPoints ?? 0)} 分</small></h3>
            {!!player.quizPoints && <p>城市抢答另加 {player.quizPoints} 分</p>}
            {player.eventPoints > 0 && <p>城市奇遇另加 {player.eventPoints} 分</p>}
            <p>{player.scoringCards.map(id => cityById(id).name).join(' · ') || '尚未收集'}</p>
          </>}
          <button className="primary" onClick={stow}>收起卡牌</button>
          <small>20 秒后自动收起 · 请勿镜像手机</small>
        </div>
      </div>
    </Dialog>
  );
}
