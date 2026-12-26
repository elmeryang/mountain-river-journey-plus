import { command, type Room } from '../../src/game/party';
import { openQuiz, resolveQuiz } from '../../src/game/quiz';
import { QuizSync } from '../../src/game/quizSync';
import { startGame } from '../../src/game/setup';
import { scoringCard } from '../../src/data/scoringCards';
import { publicBoard } from '../../src/game/publicBoard';

it('calibrates phone clock skew from the fastest round trip and keeps the scheduled reveal stable',()=>{
  const clock=new QuizSync();
  expect(clock.receive({sent:200,clientTime:5000},220)).toBe(false);
  const probe=clock.ping(1000);
  expect(clock.receive({...probe,clientTime:4110},1220)).toBe(true);
  expect(clock.receive({...probe,clientTime:4110},1220)).toBe(false);
  clock.prepare('q',2000);
  const ack={id:'q',sent:2000,clientTime:5010};
  expect(clock.receive({...ack,id:'old'},2020)).toBe(false);
  expect(clock.receive({...ack,sent:1999},2020)).toBe(false);
  expect(clock.receive({...ack,clientTime:Infinity},2020)).toBe(false);
  expect(clock.receive(ack,2020)).toBe(true);
  expect(clock.ready).toBe('q');
  expect(clock.receive(ack,2020)).toBe(false);
  expect(clock.schedule('q',2020)).toBe(-3000);
  expect(clock.latency).toBe(10);
  const next=clock.ping(3000);
  expect(clock.receive({...next,clientTime:6010},3004)).toBe(true);
  expect(clock.schedule('q',3004)).toBe(-3000);
  expect(clock.latency).toBe(10);
  expect(clock.schedule('q2',3100)).toBe(-3008);
  expect(clock.schedule('q3',21000)).toBeUndefined();
});

const rng=()=>.3;
function round() {
  const game=startGame(rng,['panda','crane','bronze','lion']);
  const active=openQuiz({...game,scoringOverlay:{...scoringCard('tianjin')!,playerId:0}},rng,100);
  const readingDone=resolveQuiz(active,{type:'END_READING',id:active.quiz!.id,now:12100});
  return {game:readingDone,revision:1,members:game.players.map(p=>({key:p.pieceId,online:true,piece:p.pieceId}))};
}
it('corrects host receipt order using measured latency only, with a cap and no early answers',()=>{
  const room=round();
  const {id,correct,startAt}=room.game.quiz!;
  const answer=(r:Room,key:string,now:number,latency:number)=>command(r,key,
    {type:'answer',id,choice:correct,playerId:3,now:0,latency:999999,revision:1},startAt+now,rng,latency);
  expect(answer(room,'panda',-1,0)).toBe(room);
  const one=answer(room,'panda',1200,5);
  const two=answer(one,'bronze',1260,105);
  expect(answer(two,'bronze',1270,0)).toBe(two);
  const three=answer(two,'crane',1450,9000);
  expect(publicBoard(three.game!).scores).toEqual([0,0,0,0]);
  const done=answer(three,'lion',1500,20);
  expect(done.game!.quiz!.awards).toEqual([
    {playerId:2,points:2},{playerId:0,points:1},{playerId:1,points:1},
  ]);
  expect(publicBoard(done.game!).scores).toEqual([1,1,2,0]);
});

it('counts an in-flight answer at the buzzer without reopening for a late device',()=>{
  const room=round();
  const {id,correct,deadline}=room.game.quiz!;
  const pick={type:'answer',id,choice:correct,now:deadline-1,latency:10000};
  expect(command(room,'panda',pick,deadline,rng)).toBe(room);
  const inTime=command(room,'bronze',pick,deadline+119,rng,120);
  expect(inTime.game!.quiz!.attempted).toEqual([2]);
  expect(command(inTime,'panda',pick,deadline+250,rng,900)).toBe(inTime);
});
