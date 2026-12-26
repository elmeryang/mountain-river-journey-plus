import { useEffect, useState } from 'react';
import { quizPlaces, quizTime, type QuizView } from '../game/quiz';
import type { PublicBoardState } from '../game/publicBoard';
import type { GameAction } from '../game/types';
import { cityById } from '../data/cities';
import { pieceById } from '../data/pieces';
import { rollSound } from '../audio/RollSound';
import { burst } from '../audio/particles';
import { Showers } from './Showers';
import { PieceIcon } from './PieceIcon';
import { PostcardArt } from './PublicCards';
import './quiz.css';

// Only the owner of the game runs these timers. A phone's clock never
// determines a winner, even after a reconnect or a backgrounded tab.
export function useQuizClock(q:QuizView|undefined, dispatch:(action:GameAction)=>void, graceMs=0) {
  const id = q?.id, deadline = q?.deadline, done = q && q.answer !== null;
  useEffect(() => {
    if (!id || !deadline) return;
    const timer = window.setTimeout(() => dispatch(done ? {type:'DISMISS_SCORING'} :
      {type:'TIMEOUT', id, now:Date.now()}), done ? 3500 : Math.max(0,deadline+graceMs-Date.now())+20);
    return () => clearTimeout(timer);
  },[dispatch,id,deadline,done,graceMs]);
}

const letters = ['A','B','C'];

// Schedule ticks on the host's second boundaries, including the exact moment
// of reveal. A delayed render (or a resumed tab) skips any missed ticks.
function useRemaining(target:number, offset:number) {
  const [,refresh]=useState(0);
  useEffect(()=>{
    if (!target) return;
    let timer:number;
    const next=()=>{
      const left=target-Date.now()-offset;
      if (left<=0) return;
      timer=window.setTimeout(()=>{
        refresh(n=>n+1);
        next();
      },Math.ceil(left)%1000 || 1000);
    };
    next();
    const resume=()=>refresh(n=>n+1);
    document.addEventListener('visibilitychange',resume);
    return ()=>{
      clearTimeout(timer);
      document.removeEventListener('visibilitychange',resume);
    };
  },[target,offset]);
  return Math.max(0,Math.ceil((target-Date.now()-offset)/1000));
}

export function QuizPanel({board, seat, answer, volume, offset = 0}:{
  board:PublicBoardState; seat?:number; answer?:(player:number,choice:number)=>void; volume:number; offset?:number;
}) {
  const q = board.quiz!;
  const done = q.answer !== null;
  const seconds = useRemaining(done ? 0 : q.deadline,offset);
  const count = seconds - quizTime/1000;
  const phase = done ? 'result' : !q.startAt ? 'sync' : count>0 ? 'countdown' : 'open';
  const preparing = phase==='sync' || phase==='countdown';
  const places = quizPlaces(board.players.length);
  const [pending,setPending]=useState('');
  const tried = seat!==undefined && q.attempted.includes(seat);
  const sending = pending===q.id && !tried;
  useEffect(()=>{
    if (!sending || done) return;
    const timer=window.setTimeout(()=>setPending(''),1500);
    return ()=>clearTimeout(timer);
  },[sending,done]);
  const points=q.awards.find(a=>a.playerId===seat)?.points ?? 0;
  const sound=preparing ? null : !done ? 'spark' : q.awards.length ? 'cheer' : 'setback';
  useEffect(() => {
    const ctx = rollSound.output;
    if (!volume || !ctx?.decodeAudioData || !sound) return;
    const gain = ctx.createGain();
    gain.gain.value = volume * .85;
    gain.connect(ctx.destination);
    const cancel = burst(ctx,gain,sound,.04);
    return () => { cancel(); gain.disconnect(); };
  },[q.id,sound,volume]);
  const disabled = tried || sending || done || seconds === 0;
  const rules=places===1 ? '最快答对得 2 分' :
    '第 1 名 +2 分 · '+(places===2?'第 2 名 +1 分':'第 2、3 名各 +1 分');
  return <div className="quiz-curtain" role="dialog" aria-label="风物抢答">
    {done && q.awards.length>0 && <Showers kind="good" />}
    <section className="quiz-sheet" data-phase={phase}>
      <header>
        <PostcardArt id={board.prize!} />
        <div><b>{cityById(board.prize!).name} · 风物抢答</b>
          <small>{answer && seat===undefined && !preparing && !done ? '在自己角色旁点答案字母' : rules}</small>
        </div>
        <strong>{preparing ? board.players.length+' 人局' : done ? '揭晓' : seconds+' 秒'}</strong>
      </header>
      {preparing ? <div className="quiz-ready" role="status">
        <div className="quiz-dial">
          <b className="quiz-count" key={count}>{phase==='sync'?'…':count}</b>
        </div>
        <h2>{phase==='sync'?'正在同步题目':'准备抢答'}</h2>
        <p>同时亮题 · 15 秒内每人答一次</p>
      </div> : <>
      <h2>{q.question}</h2>
      <div className="quiz-choices">
        {q.options.map((option,i)=>{
          const face = <><i>{letters[i]}</i><span>{option}</span></>;
          const className = q.answer===i?'correct':'';
          return seat !== undefined && answer
            ? <button key={i} className={className} disabled={disabled} onClick={()=>{
              if (!disabled) {setPending(q.id);answer(seat,i);}
            }}>{face}</button>
            : <div key={i} className={className}>{face}</div>;
        })}
      </div>
      {done ? <div role="status" className="quiz-result">
        <p>{seat!==undefined ? (tried ? '本题 '+(points?'+'+points:'0')+' 分 · ' : '未作答 · ') :
          !q.awards.length && '无人答对 · '}正确答案 {letters[q.answer!]} · {q.options[q.answer!]}</p>
        {q.awards.length>0 && <ol className="quiz-podium">
          {q.awards.map(({playerId,points},i)=>{
            const piece=board.players[playerId].pieceId;
            return <li key={playerId}>
              <i>{i+1}</i><PieceIcon pieceId={piece} size="2em"/>
              <b>{pieceById(piece).name}</b><strong>＋{points} 分</strong>
            </li>;
          })}
        </ol>}
      </div> : answer && seat === undefined ? <div className="shared-buzzers">
          {board.players.map(p=><div key={p.id}>
            <PieceIcon pieceId={p.pieceId} size={36}/>
            {letters.map((letter,i)=><button key={i} disabled={q.attempted.includes(p.id) || !seconds}
              aria-label={pieceById(p.pieceId).name+'选'+letter} onClick={()=>answer(p.id,i)}>{letter}</button>)}
          </div>)}
        </div> : <p className="quiz-verdict" role="status">
          {tried ? '已提交 · 等待揭晓' : sending ? '提交中…' : !seconds ? '时间到' : seat === undefined ?
            '请在各自手机上作答' : '点选你的答案'}
          <b>{q.attempted.length} / {board.players.length}</b>
        </p>}
      </>}
    </section>
  </div>;
}
