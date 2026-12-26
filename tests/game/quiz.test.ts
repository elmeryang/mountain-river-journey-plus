import { SCORING_CARDS } from '../../src/data/scoringCards';
import { isPublicBoardState, publicBoard } from '../../src/game/publicBoard';
import { openQuiz, questions, quizTime, validQuiz, visibleQuiz } from '../../src/game/quiz';
import { reduceGame, startGame } from '../../src/game/reducer';
import { scorePlayer, WIN_SCORE } from '../../src/game/settlement';
import type { GameState } from '../../src/game/types';

const rng = () => .1;
const play = () => {
  let g = startGame(rng,['panda','lion']);
  g = reduceGame(g,{type:'ROLL_DICE'},rng);
  g = reduceGame(g,{type:'SELECT_CITY',cityId:'shenyang'},rng);
  g = reduceGame(g,{type:'CONFIRM'},rng);
  return reduceGame(g,{type:'BEGIN_QUIZ',now:500},rng);
};
function answer(g:GameState,playerId:number,choice:number,now=510) {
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
  expect(first.quiz!.deadline).toBe(500+quizTime);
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

it('gives one point once, including to a player outside their turn',()=>{
  const g=play(), k=g.quiz!.correct;
  expect(reduceGame(g,{type:'DISMISS_SCORING'},rng)).toBe(g);
  expect(answer(g,2,k)).toBe(g);
  expect(answer(g,0,3)).toBe(g);
  const missed=answer(g,0,(k+1)%3);
  expect(missed.quiz!.answer).toBeNull();
  expect(answer(missed,0,k)).toBe(missed);
  const won=answer(missed,1,k);
  expect(answer(won,1,k)).toBe(won);
  expect(won.quiz?.winner).toBe(1);
  expect(scorePlayer(won.players[1])).toMatchObject({total:1,quizPoints:1,scoringPoints:0});
  expect(publicBoard(won).scores).toEqual([2,1]);
  expect(reduceGame(won,{type:'DISMISS_SCORING'},rng).quiz).toBeUndefined();
});

it('closes on deadline or after everyone misses and ignores late or stale answers',()=>{
  const g=play(), q=g.quiz!, miss=(q.correct+1)%3;
  const timeout={type:'TIMEOUT',id:q.id,now:q.deadline} as const;
  expect(reduceGame(g,{...timeout,now:q.deadline-1},rng)).toBe(g);
  expect(reduceGame(g,{...timeout,id:'old'},rng)).toBe(g);
  for(const state of [answer(g,0,q.correct,q.deadline),reduceGame(g,timeout,rng),answer(answer(g,1,miss),0,miss)]) {
    expect(state.quiz).toMatchObject({winner:null,answer:q.correct});
    expect(answer(state,1,q.correct)).toBe(state);
    expect(publicBoard(state).scores).toEqual([2,0]);
  }
});

it('can finish on another player’s trip only at the secret city with 20 points',()=>{
  const g=play(), k=g.quiz!.correct;
  expect(WIN_SCORE).toBe(20);
  const other=g.players[1];
  other.eventPoints=19;
  expect(answer(g,1,k).phase).not.toBe('settlement');
  other.cityId=other.destinationId;
  other.eventPoints-=scorePlayer(other).destinationPoints;
  const won=answer(g,1,k);
  expect(won.phase).toBe('settlement');
  expect(publicBoard(won).stage).toBe('playing');
  const board=publicBoard(reduceGame(won,{type:'DISMISS_SCORING'},rng));
  expect(board.stage).toBe('settlement');
  expect(board.scores[1]).toBe(20);
  expect(board.winnerIds).toEqual([1]);
});
