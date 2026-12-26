import { useEffect, useState } from 'react';
import { quizTime, type QuizView } from '../game/quiz';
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
export function useQuizClock(q:QuizView|undefined, dispatch:(action:GameAction)=>void) {
  const id = q?.id, deadline = q?.deadline, done = q && q.answer !== null;
  useEffect(() => {
    if (!id || !deadline) return;
    const timer = window.setTimeout(() => dispatch(done ? {type:'DISMISS_SCORING'} :
      {type:'TIMEOUT', id, now:Date.now()}), done ? 3500 : Math.max(0,deadline-Date.now())+20);
    return () => clearTimeout(timer);
  },[dispatch,id,deadline,done]);
}

const letters = ['A','B','C'];

export function QuizPanel({board, seat, answer, volume, offset = 0}:{
  board:PublicBoardState; seat?:number; answer?:(player:number,choice:number)=>void; volume:number; offset?:number;
}) {
  const q = board.quiz!;
  const done = q.answer !== null;
  const [now,setNow] = useState(Date.now);
  const winner = q.winner === null ? null : board.players[q.winner];
  const seconds = Math.max(0,Math.min(quizTime/1000,Math.ceil((q.deadline-now-offset)/1000)));
  const tried = seat !== undefined && q.attempted.includes(seat);
  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(()=>setNow(Date.now()),200);
    return () => clearInterval(timer);
  },[done]);
  useEffect(() => {
    const ctx = rollSound.output;
    if (!volume || !ctx?.decodeAudioData) return;
    const gain = ctx.createGain();
    gain.gain.value = volume * .85;
    gain.connect(ctx.destination);
    const cancel = burst(ctx,gain,!done?'spark':winner?'cheer':'setback',.04);
    return () => { cancel(); gain.disconnect(); };
  },[q.id,done,volume,!!winner]);
  const disabled = tried || done || seconds === 0;
  return <div className="quiz-curtain" role="dialog" aria-label="风物抢答">
    {winner && <Showers kind="good" />}
    <section className="quiz-sheet">
      <header>
        <PostcardArt id={board.prize!} />
        <div><b>{cityById(board.prize!).name} · 风物抢答</b>
          <small>{seat === undefined && answer ? '在自己角色旁点答案字母' : '每人一次 · 最先答对加 1 分'}</small>
        </div>
        <strong>{done ? '揭晓' : seconds+' 秒'}</strong>
      </header>
      <h2>{q.question}</h2>
      <div className="quiz-choices">
        {q.options.map((option,i)=>{
          const face = <><i>{letters[i]}</i><span>{option}</span></>;
          const className = q.answer===i?'correct':'';
          return seat !== undefined && answer
            ? <button key={i} className={className} disabled={disabled} onClick={()=>answer(seat,i)}>{face}</button>
            : <div key={i} className={className}>{face}</div>;
        })}
      </div>
      {done ? <p role="status" className="quiz-verdict">
        {winner ? <><PieceIcon pieceId={winner.pieceId} size={40}/>{pieceById(winner.pieceId).name} 抢答成功　＋1 分</> :
          '无人答对 · 答案是'+q.options[q.answer!]}</p>
        : answer && seat === undefined ? <div className="shared-buzzers">
          {board.players.map(p=><div key={p.id}>
            <PieceIcon pieceId={p.pieceId} size={36}/>
            {letters.map((letter,i)=><button key={i} disabled={q.attempted.includes(p.id) || !seconds}
              aria-label={pieceById(p.pieceId).name+'选'+letter} onClick={()=>answer(p.id,i)}>{letter}</button>)}
          </div>)}
        </div> : <p className="quiz-verdict" role="status">
          {tried ? '没有答对 · 等待其他旅人' : !seconds ? '时间到' : seat === undefined ?
            '请在各自手机上作答　'+q.attempted.length+' / '+board.players.length : '点选你的答案'}
        </p>}
    </section>
  </div>;
}
