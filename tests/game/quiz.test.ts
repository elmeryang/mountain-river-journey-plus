import { SCORING_CARDS } from '../../src/data/scoringCards';
import { isPublicBoardState, publicBoard } from '../../src/game/publicBoard';
import { PIECE_IDS } from '../../src/data/pieces';
import { countdownMs, openQuiz, questions, quizTime, validQuiz, visibleQuiz } from '../../src/game/quiz';
import { reduceGame, startGame } from '../../src/game/reducer';
import { scorePlayer, WIN_SCORE } from '../../src/game/settlement';
import type { GameState } from '../../src/game/types';

const rng = () => .1;
const play = () => {
  let g = startGame(rng,['panda','lion']);
  g = reduceGame(g,{type:'ROLL_DICE'},rng);
  g = reduceGame(g,{type:'SELECT_CITY',cityId:'shenyang'},rng);
  g = reduceGame(g,{type:'CONFIRM'},rng);
  g=reduceGame(g,{type:'BEGIN_QUIZ',now:500},rng);
  return reduceGame(g,{type:'END_READING',id:g.quiz!.id,now:g.quiz!.readAt+9000},rng);
};
function answer(g:GameState,playerId:number,choice:number,now=g.quiz!.startAt+10) {
  return reduceGame(g,{type:'ANSWER',id:g.quiz!.id,playerId,choice,now},rng);
}

it('has 20 original prompts and three distinct choices per collectible city',()=>{
  expect(Object.keys(questions).sort()).toEqual(SCORING_CARDS.map(c=>c.cityId).sort());
  const prompts = new Set<string>();
  for (const bank of Object.values(questions)) {
    expect(bank).toHaveLength(20);
    for (const row of bank!) {
      const [q,...options] = row.split('|');
      expect(q.trim()).toBeTruthy();
      expect(options.map(o=>o.trim()).filter(Boolean)).toHaveLength(3);
      expect(new Set(options).size).toBe(3);
      prompts.add(q);
    }
  }
  expect(prompts.size).toBe(420);
});

it('uses all 20 before repeating, without exposing the key or bank in snapshots',()=>{
  const first=play();
  expect(first.quiz!.readAt).toBe(500+countdownMs);
  expect(first.quiz!.deadline).toBe(first.quiz!.startAt+quizTime);
  expect(first.quiz!.options[first.quiz!.correct]).toBe(questions.shenyang![2].split('|')[1]);
  expect(openQuiz(first,rng,500)).toBe(first);
  const wire=publicBoard(first);
  expect(isPublicBoardState(wire)).toBe(true);
  expect(wire.quiz).not.toHaveProperty('correct');
  expect(wire.quiz?.answer).toBeNull();
  expect(wire).not.toHaveProperty('asked');
  expect(isPublicBoardState({...wire,quiz:first.quiz})).toBe(false);
  expect(validQuiz({...visibleQuiz(first.quiz!),attempted:[2]},2)).toBe(false);
  let g=first;
  const seen=new Set([g.quiz!.question]);
  for(let i=1;i<20;i++) {
    g=openQuiz({...g,quiz:undefined},rng,500+i);
    seen.add(g.quiz!.question);
  }
  expect(seen.size).toBe(20);
  expect(openQuiz({...g,quiz:undefined},rng,521).quiz!.question).toBe(first.quiz!.question);
});

it('gives two points once, including to a player outside their turn',()=>{
  const g=play(), k=g.quiz!.correct;
  expect(reduceGame(g,{type:'DISMISS_SCORING'},rng)).toBe(g);
  expect(answer(g,2,k)).toBe(g);
  expect(answer(g,0,3)).toBe(g);
  const missed=answer(g,0,(k+1)%3);
  expect(missed.quiz!.answer).toBeNull();
  expect(answer(missed,0,k)).toBe(missed);
  const won=answer(missed,1,k);
  expect(answer(won,1,k)).toBe(won);
  expect(won.quiz?.awards).toEqual([{playerId:1,points:2}]);
  expect(scorePlayer(won.players[1])).toMatchObject({total:2,quizPoints:2,scoringPoints:0});
  expect(publicBoard(won).scores).toEqual([2,2]);
  expect(reduceGame(won,{type:'DISMISS_SCORING'},rng).quiz).toBeUndefined();
});

it('closes on deadline or after everyone misses and ignores late or stale answers',()=>{
  const g=play(), q=g.quiz!, miss=(q.correct+1)%3;
  const timeout={type:'TIMEOUT',id:q.id,now:q.deadline} as const;
  expect(reduceGame(g,{...timeout,now:q.deadline-1},rng)).toBe(g);
  expect(reduceGame(g,{...timeout,id:'old'},rng)).toBe(g);
  for(const state of [answer(g,0,q.correct,q.deadline),reduceGame(g,timeout,rng),answer(answer(g,1,miss),0,miss)]) {
    expect(state.quiz).toMatchObject({awards:[],answer:q.correct});
    expect(answer(state,1,q.correct)).toBe(state);
    expect(publicBoard(state).scores).toEqual([2,0]);
  }
});

it('waits for a schedule before starting the countdown, disallows early taps and duplicate schedules',()=>{
  const g=openQuiz({...play(),quiz:undefined},rng,20,true);
  const {id,correct}=g.quiz!;
  expect(isPublicBoardState(publicBoard(g))).toBe(true);
  expect(answer(g,0,correct,6000)).toBe(g);
  const action={type:'SCHEDULE_QUIZ',id,now:1900} as const;
  expect(reduceGame(g,{...action,id:'stale'},rng)).toBe(g);
  const ready=reduceGame(g,action,rng);
  expect(ready.quiz).toMatchObject({readAt:4900,startAt:0,deadline:0});
  expect(reduceGame(ready,{...action,now:2200},rng)).toBe(ready);
  const finish={type:'END_READING',id,now:13500} as const;
  expect(reduceGame(g,finish,rng)).toBe(g);
  expect(reduceGame(ready,{...finish,now:4899},rng)).toBe(ready);
  expect(reduceGame(ready,{...finish,id:'stale'},rng)).toBe(ready);
  expect(answer(ready,0,correct,13000)).toBe(ready);
  expect(reduceGame(ready,{type:'TIMEOUT',id,now:99000},rng)).toBe(ready);
  const scheduled=reduceGame(ready,finish,rng);
  expect(scheduled.quiz).toMatchObject({startAt:13900,deadline:28900});
  expect(reduceGame(scheduled,{...finish,now:15000},rng)).toBe(scheduled);
  expect(answer(scheduled,0,correct,13899)).toBe(scheduled);
  const attempted=answer(scheduled,0,correct,13900);
  expect(attempted.quiz?.answer).toBeNull();
  expect(visibleQuiz(attempted.quiz!)).not.toHaveProperty('hits');
  expect(publicBoard(attempted).scores).toEqual([2,0]);
  const end=reduceGame(attempted,{type:'TIMEOUT',id,now:28900},rng);
  expect(publicBoard(end).scores).toEqual([4,0]);
  expect(isPublicBoardState(publicBoard(end))).toBe(true);
  expect(answer(end,1,correct,28900)).toBe(end);
});

it.each([[2,1],[3,2],[4,3],[5,3],[6,3]])('keeps the round open for all %i players then pays %i places',(n,count)=>{
  const players=startGame(rng,PIECE_IDS.slice(0,n)).players;
  let g={...play(),players};
  const key=g.quiz!.correct;
  for (let i=n-1;i>=0;i--) {
    expect(publicBoard(g).quiz).toMatchObject({awards:[],answer:null});
    expect(g.players.every(p=>!p.quizPoints)).toBe(true);
    g=answer(g,i,key,g.quiz!.startAt+(n-i)*20);
  }
  expect(g.quiz!.awards).toEqual(Array.from({length:count},(_,i)=>({playerId:n-1-i,points:i===0?2:1})));
  expect(g.players.map(p=>p.quizPoints??0).reverse()).toEqual(Array.from({length:n},(_,i)=>i===0?2:i<count?1:0));
  const view=visibleQuiz(g.quiz!);
  expect(validQuiz(view,n)).toBe(true);
  expect(validQuiz({...view,answer:null},n)).toBe(false);
  expect(validQuiz({...view,awards:[...view.awards,view.awards[0]]},n)).toBe(false);
  expect(validQuiz({...view,attempted:[1,1]},n)).toBe(false);
});

it('can finish on another player’s trip only at the secret city; ranks simultaneous wins by quiz order',()=>{
  const g=play(), k=g.quiz!.correct;
  expect(WIN_SCORE).toBe(16);
  const other=g.players[1];
  other.eventPoints=WIN_SCORE-2;
  const both=()=>answer(answer(g,1,k),0,k);
  expect(both().phase).not.toBe('settlement');
  other.cityId=other.destinationId;
  other.eventPoints-=scorePlayer(other).destinationPoints;
  const won=both();
  expect(won.phase).toBe('settlement');
  expect(publicBoard(won).stage).toBe('playing');
  const board=publicBoard(reduceGame(won,{type:'DISMISS_SCORING'},rng));
  expect(board.stage).toBe('settlement');
  expect(board.scores[1]).toBe(WIN_SCORE);
  expect(board.winnerIds).toEqual([1]);
  const players=startGame(rng,['panda','crane','bronze']).players;
  for(const p of players) {
    p.cityId=p.destinationId;
    p.eventPoints=WIN_SCORE-1-scorePlayer(p).destinationPoints;
  }
  const three={...g,players};
  const finish=(s:GameState)=>answer(answer(answer(s,2,k),0,k),1,k);
  const result=finish(three);
  expect(result.winnerIds).toEqual([2]);
  expect(result.settlement?.map(p=>p.total)).toEqual([WIN_SCORE,WIN_SCORE-1,WIN_SCORE+1]);
  expect(finish({...three,phase:'settlement',winnerIds:[1]}).winnerIds).toEqual([1]);
});
