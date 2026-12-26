import { WIN_SCORE } from '../../src/game/settlement';
import { reduceGame, startGame } from '../../src/game/reducer';
import { publicBoard, isPublicBoardState } from '../../src/game/publicBoard';
import { mulberry32 } from '../../src/game/rng';
import { reachableCityIds } from '../../src/game/movement';
import type { CityId, GameState, TicketColor } from '../../src/game/types';

function planning(hand: TicketColor[]): GameState {
  const state = startGame(mulberry32(4), ['panda', 'lion']);
  const p = state.players[0]!;
  p.hand = hand;
  p.destinationId = 'haikou';
  return { ...state, phase: 'awaitMove', routeHints: false, reachableCityIds: reachableCityIds(p),
    scoringFaceUp: ['tianjin', 'lhasa', 'kunming'], scoringDeck: ['harbin','xian'] };
}

const rng = () => .5;
const stop = (state: GameState, cityId: CityId) => reduceGame(state, { type: 'PLAN_STOP', cityId }, rng);
const collect = (state: GameState) => reduceGame(state, { type: 'DISMISS_SCORING' }, rng);

it('lets a traveler preview intermediate stations and undo without spending', () => {
  const state = planning(['blue', 'purple', 'green']);
  expect(publicBoard(state).aim).toEqual([]);
  expect(stop(state, 'nanjing')).toBe(state);
  expect(stop(state, 'shenyang').routeMessage).toContain('红票');
  const a = stop(stop(state, 'zhengzhou'), 'nanjing');
  expect(reduceGame(a, {type:'CYCLE_OPTION', direction:-1}, rng).selectedPath).toEqual(['beijing','zhengzhou','wuhan']);
  expect(a.selectedPath).toEqual(['beijing','zhengzhou','nanjing']);
  const undo = reduceGame(a, { type: 'UNDO_STOP' }, rng);
  expect(undo.selectedPath).toEqual(['beijing','zhengzhou']);
  const cleared = reduceGame(undo, { type: 'UNDO_STOP' }, rng);
  expect(cleared.selectedPath).toBeNull();
  const b = stop(stop(cleared, 'tianjin'), 'nanjing');
  expect(publicBoard(b).preview).toEqual(['beijing','tianjin','nanjing']);
  expect(b.players[0]!.hand).toEqual(['blue','purple','green']);
  const result = reduceGame(b, {type:'CONFIRM'}, () => .98);
  expect(result.players[0]!.hand).toEqual(['blue']);
  expect(publicBoard(result)).toMatchObject({prize:null, currentPlayerIndex:1, scores:[0,0]});
  expect(result.scoringFaceUp).toEqual(state.scoringFaceUp);
  expect(result.scoringDeck).toEqual(state.scoringDeck);
  expect(reduceGame(result,{type:'BEGIN_QUIZ',now:0},rng).quiz).toBeUndefined();
  const hints = reduceGame(state, {type:'TOGGLE_HINTS'}, rng);
  expect(publicBoard(hints).aim).toContain('nanjing');
  expect(publicBoard(reduceGame(hints, {type:'TOGGLE_HINTS'}, rng)).aim).toEqual([]);
  state.players[0]!.restriction = 'short';
  expect(stop(stop(state, 'tianjin'), 'nanjing').selectedPath).toEqual(['beijing','tianjin']);
});

it('awards only the chosen city before the return journey, never an intermediate stop', () => {
  const state = planning(['red','purple','blue','green']);
  state.scoringFaceUp = ['shenyang','harbin','kunming'];
  state.scoringDeck=['xian'];
  const route = stop(stop(stop(state,'shenyang'),'changchun'),'harbin');
  const landed = reduceGame(route, {type:'CONFIRM'}, rng);
  const first = publicBoard(landed);
  expect(first).toMatchObject({prize:'harbin', scores:[3,0], encounter:null});
  expect(isPublicBoardState(first)).toBe(true);
  expect(isPublicBoardState({...first,prize:'shenyang'})).toBe(false);
  const storm = {type:'FINISH_ENCOUNTER', serial:1} as const;
  expect(reduceGame(landed, storm, rng)).toBe(landed);
  expect(landed.scoringFaceUp).toContain('shenyang');
  const finished = collect(landed);
  expect(publicBoard(finished)).toMatchObject({prize:null, encounter:{cityId:'harbin',outcome:'bad'}});
  const back = reduceGame(finished, storm, rng);
  expect(back.journey?.path).toEqual(['harbin','changchun']);
  expect(back.players[0]!.hand).toEqual(['green']);
  expect(back.players[0]!.scoringCards).toEqual(['harbin']);
  expect(publicBoard(back)).toMatchObject({prize:null, scores:[3,0]});
});

it('does not use a passed card to meet the win threshold and keeps the goal secret', () => {
  const state = planning(['green','purple','red']);
  state.players[0]!.destinationId = 'nanjing';
  state.players[0]!.eventPoints = WIN_SCORE-2;
  const route = stop(stop(state,'tianjin'),'nanjing');
  const landed = reduceGame(route, {type:'CONFIRM'}, ()=>.9);
  expect(landed.players[0].scoringCards).toEqual([]);
  expect(publicBoard(landed)).toMatchObject({stage:'playing',prize:null,scores:[WIN_SCORE-2,0],winnerIds:[]});
  const players=route.players.map(p=>p.id===0 ? {...p,eventPoints:WIN_SCORE-1} : p);
  const won=reduceGame({...route,players},{type:'CONFIRM'},rng);
  expect(publicBoard(won)).toMatchObject({stage:'settlement',prize:null,scores:[WIN_SCORE,0],winnerIds:[0]});
});

it('defaults to a three-leg trip using saved tickets, leaves both en-route cards and hands off once', () => {
  const state = startGame(mulberry32(4), ['panda','lion']);
  state.scoringFaceUp = ['tianjin','nanjing','lhasa'];
  state.scoringDeck = ['xian','fuzhou'];
  state.players[0]!.hand = ['green','black'];
  state.players[0]!.destinationId = 'haikou';
  const rolls = [.62, 0]; // purple and red
  const ready = reduceGame(state, {type:'ROLL_DICE'}, () => rolls.shift()!);
  expect(publicBoard(ready).aim).toContain('shanghai');
  const route = reduceGame(ready, {type:'SELECT_CITY', cityId:'shanghai'}, rng);
  const trip = ['beijing','tianjin','nanjing','shanghai'];
  expect(publicBoard(route).preview).toEqual(trip);
  expect(route.players[0]!.hand).toEqual(['green','black','purple','red']);
  const landed = reduceGame(route, {type:'CONFIRM'}, () => .95);
  expect(landed.journey?.path).toEqual(trip);
  expect(landed.players[0]).toMatchObject({cityId:'shanghai', previousCityId:'nanjing',
    hand:['black'], scoringCards:[]});
  expect(landed.scoringFaceUp).toEqual(state.scoringFaceUp);
  expect(landed.scoringDeck).toEqual(state.scoringDeck);
  expect(publicBoard(landed)).toMatchObject({prize:null,currentPlayerIndex:1, turnSerial:1, scores:[0,0]});
});
