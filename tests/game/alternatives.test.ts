import { routeChoices, reachableCityIds, canTraversePath } from '../../src/game/movement';
import { reduceGame, startGame } from '../../src/game/reducer';
import { isPublicBoardState, publicBoard } from '../../src/game/publicBoard';
import { command, forPhone, run, type Room } from '../../src/game/party';
import type { CityId, GameState, TicketColor } from '../../src/game/types';

const rng=()=>.9;
function plan(hand:TicketColor[]):GameState {
  const state=startGame(rng,['panda','bronze','crane']);
  state.players[0].hand=hand;
  return {...state,phase:'awaitMove',reachableCityIds:reachableCityIds(state.players[0]),
    scoringFaceUp:['tianjin','zhengzhou','lhasa'],scoringDeck:['kunming','shenyang','wuhan','fuzhou']};
}
const viaTianjin:CityId[]=['beijing','tianjin','nanjing'];
const viaZhengzhou:CityId[]=['beijing','zhengzhou','nanjing'];
const select={type:'SELECT_CITY',cityId:'nanjing'} as const;
const switchTo={type:'SELECT_ROUTE',path:viaTianjin} as const;

it('offers alternative stops and detours, with the fewest tickets first and no repeated stops',()=>{
  const p=plan(['blue','green','purple','black','red']).players[0];
  expect(routeChoices(p,'nanjing',8)).toEqual([viaZhengzhou,viaTianjin]);
  expect(routeChoices(p,'shenyang',8)).toContainEqual(['beijing','harbin','changchun','shenyang']);
  expect(routeChoices(p,'shenyang',1)).toEqual([['beijing','shenyang']]);
  expect(routeChoices({...p,restriction:'short'},'nanjing',8)).toEqual([]);
  expect(routeChoices(p,'beijing',8)).toEqual([]);
  expect(routeChoices(p,'haikou',10)).toEqual([]);
  const full={...p,hand:[...p.hand,...p.hand,'yellow','yellow'] as TicketColor[]};
  const routes=routeChoices(full,'nanjing',9);
  expect(routes).toHaveLength(9);
  expect(new Set(routes.map(path=>path.join())).size).toBe(9);
  for (const path of routes) {
    expect(canTraversePath(full,path)).toBe(true);
    expect(new Set(path).size).toBe(path.length);
  }
});

it('pays for the chosen route and leaves intermediate cards on the table',()=>{
  const g=plan(['blue','purple','green']);
  const first=reduceGame(g,select,rng);
  expect(first.selectedPath).toEqual(viaZhengzhou);
  const chosen=reduceGame(first,switchTo,rng);
  expect(publicBoard(chosen).preview).toEqual(viaTianjin);
  expect(chosen.players[0].hand).toEqual(g.players[0].hand);
  expect(chosen.scoringFaceUp).toEqual(g.scoringFaceUp);
  const moved=reduceGame(chosen,{type:'CONFIRM'},rng);
  expect(moved.journey!.path).toEqual(viaTianjin);
  expect(moved.players[0]).toMatchObject({hand:['blue'],cityId:'nanjing',previousCityId:'tianjin',scoringCards:[]});
  expect(moved.scoringFaceUp).toEqual(g.scoringFaceUp);
});

function roomFor(game:GameState):Room {
  return {revision:0,game,members:game.players.map(p=>({piece:p.pieceId,key:p.pieceId,online:true}))};
}
it('authenticates remote route previews and rejects wrong endpoints, cycles, stale or unaffordable paths',()=>{
  const g=plan(['blue','green','purple','green','blue']);
  const r=roomFor(reduceGame(g,select,rng));
  const send=(path:unknown,who='panda',revision=0)=>command(r,who,{type:'SELECT_ROUTE',path,revision},0,rng);
  expect(send(viaTianjin,'bronze')).toBe(r);
  expect(send(viaTianjin,'panda',1)).toBe(r);
  for (const path of [null,[null],['beijing','tianjin'],['beijing','lhasa','nanjing'],
    ['beijing','xian','zhengzhou','nanjing'],['beijing','tianjin','beijing','zhengzhou','nanjing']]) {
    expect(send(path)).toBe(r);
  }
  const chosen=send(viaTianjin);
  expect(forPhone(chosen,'bronze',2)?.play?.board.preview).toEqual(viaTianjin);
  expect(command(chosen,'panda',{type:'CONFIRM',revision:1},0,rng).game!.journey?.path).toEqual(viaTianjin);
});

it('awards newly dealt cards immediately to all waiting players, once per card, in reveal order',()=>{
  const g=plan(['blue','red']);
  g.players[1].cityId='kunming';
  g.players[2].cityId='kunming';
  const moved=reduceGame({...g,selectedPath:['beijing','zhengzhou']},{type:'CONFIRM'},rng);
  expect(moved.scoringFaceUp).toEqual(['tianjin','lhasa','shenyang']);
  expect(moved.remainingScores).toHaveLength(1);
  expect(publicBoard(moved).scores).toEqual([1,0,0]);
  const n=reduceGame(moved,{type:'DISMISS_SCORING'},rng);
  const board=publicBoard(n);
  expect(board).toMatchObject({scores:[1,4,4],currentPlayerIndex:1,prize:'kunming',waiting:[1,2]});
  expect(isPublicBoardState(board)).toBe(true);
  expect(isPublicBoardState({...board,waiting:[1,0]})).toBe(false);
  expect(n.players[1].hand).toEqual([]);
  expect(n.journey?.playerId).toBe(0);
  expect(n.journey?.path).toEqual(['beijing','zhengzhou']);
  const reading=run(roomFor(n),{type:'BEGIN_QUIZ',now:1},rng);
  const room=run(reading,{type:'END_READING',id:reading.game!.quiz!.id,now:12000},rng);
  const quiz=room.game!.quiz!;
  expect(isPublicBoardState(forPhone(room,'bronze',2)!.play!.board)).toBe(true);
  const submitted=command(room,'bronze',{type:'answer',id:quiz.id,choice:quiz.correct},quiz.startAt,rng);
  const right=run(submitted,{type:'TIMEOUT',id:quiz.id,now:quiz.deadline},rng);
  expect(right.game!.quiz!.awards).toEqual([{playerId:1,points:2}]);
  const next=run(right,{type:'DISMISS_SCORING'},rng).game!;
  expect(publicBoard(next)).toMatchObject({scores:[1,6,4],prize:null,currentPlayerIndex:1});
  expect(next.players[1].scoringCards).toEqual(['kunming']);
});

it('allows multiple waiting awards, and a stay does not mint more points',()=>{
  const g=plan(['blue','red']);
  g.players[1].cityId='kunming';
  g.players[2].cityId='shenyang';
  const moved=reduceGame({...g,selectedPath:['beijing','zhengzhou']},{type:'CONFIRM'},rng);
  expect(moved.remainingScores!.map(c=>c.cityId)).toEqual(['kunming','shenyang']);
  expect(moved.scoringFaceUp).toEqual(['tianjin','lhasa','wuhan']);
  let state=moved;
  while(state.scoringOverlay) state=reduceGame(state,{type:'DISMISS_SCORING'},rng);
  const stayed=reduceGame({...state,phase:'awaitMove'},{type:'STAY'},rng);
  expect(publicBoard(stayed).scores).toEqual([1,4,2]);
  expect(stayed.scoringOverlay).toBeNull();
  const onCard=plan(['blue']);
  onCard.players[0].cityId='tianjin';
  const scored=reduceGame(onCard,{type:'STAY'},rng);
  expect(scored.players[0]).toMatchObject({hand:['blue'],scoringCards:['tianjin']});
  expect(isPublicBoardState(publicBoard(scored))).toBe(true);
  expect(scored.journey).toBeUndefined();
});

it('bronze can win a quiz on another player’s turn before or after a wrong answer',()=>{
  const g=plan(['blue','red']);
  const moved=reduceGame({...g,selectedPath:['beijing','zhengzhou']},{type:'CONFIRM'},rng);
  const reading=run(roomFor(moved),{type:'BEGIN_QUIZ',now:1},rng);
  const room=run(reading,{type:'END_READING',id:reading.game!.quiz!.id,now:12000},rng);
  const {id,correct,startAt,deadline}=room.game!.quiz!;
  const miss=command(room,'panda',{type:'answer',id,choice:(correct+1)%3},startAt,rng);
  for(const r of [room,miss]){
    const answered=command(r,'bronze',{type:'answer',id,choice:correct},startAt+20,rng);
    const end=run(answered,{type:'TIMEOUT',id,now:deadline},rng);
    expect(end.game!.quiz!.awards).toEqual([{playerId:1,points:2}]);
    expect(publicBoard(end.game!).scores).toEqual([1,2,0]);
  }
});
