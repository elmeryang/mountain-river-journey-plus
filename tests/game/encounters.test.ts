import { WIN_SCORE } from '../../src/game/settlement';
import { CITY_IDS } from '../../src/data/cities';
import { drawEncounter, ENCOUNTERS } from '../../src/data/encounters';
import { pathEdges } from '../../src/game/graph';
import { isPublicBoardState, publicBoard } from '../../src/game/publicBoard';
import { reduceGame, startGame } from '../../src/game/reducer';
import { mulberry32 } from '../../src/game/rng';
import type { CityId, GameAction, GameState, PlayerState } from '../../src/game/types';

function act(state: GameState, action: GameAction, n = .1) {
  return reduceGame(state, action, () => n);
}

function land(path: CityId[], n: number, player: Partial<PlayerState> = {}) {
  const state = startGame(mulberry32(3), ['panda','koi']);
  Object.assign(state.players[0]!, { cityId: path[0], destinationId: 'urumqi',
    hand: [...pathEdges(path).map(edge => edge.color), 'red','green'], ...player });
  return act({...state, phase:'awaitMove', selectedPath:path,
    scoringFaceUp:['golmud','kunming','fuzhou']}, {type:'CONFIRM'}, n);
}

const finish = (state: GameState) => act(state, {type:'FINISH_ENCOUNTER',serial:1});

it('draws at paid stops only with predictable boundary values', () => {
  expect(Object.keys(ENCOUNTERS).sort()).toEqual([...CITY_IDS].sort());
  for (const id of CITY_IDS) {
    expect(drawEncounter(id,()=>.349)).toEqual({cityId:id,outcome:'good'});
    expect(drawEncounter(id,()=>.35)).toEqual({cityId:id,outcome:'bad'});
    expect(drawEncounter(id,()=>.60)).toBeNull();
  }
  const bonuses = Object.values(ENCOUNTERS).map(c => c.good.effect);
  expect(bonuses.filter(x => x === 'one').length).toBeGreaterThan(4 * bonuses.filter(x=>x==='two').length);
  expect(bonuses.filter(x => x === 'two')).toHaveLength(4);
  expect(finish(land(['golmud','dunhuang'],0)).players[0].eventPoints).toBe(2);
  expect(drawEncounter('xian', () => .349)?.outcome).toBe('good');
  expect(drawEncounter('xian', () => .35)?.outcome).toBe('bad');
  expect(drawEncounter('xian', () => .60)).toBeNull();
  expect(land(['beijing','tianjin','nanjing'],0).encounter).toEqual({cityId:'nanjing',outcome:'good'});
  expect(land(['beijing','tianjin'],.8).phase).toBe('awaitRoll');
  const state = land(['beijing','tianjin'],0);
  const board = publicBoard(state);
  expect(board.encounter).toEqual({cityId:'tianjin',outcome:'good'});
  expect(isPublicBoardState(board)).toBe(true);
  expect(isPublicBoardState({...board, encounter:{...board.encounter, destinationId:'xian'}})).toBe(false);
  expect(isPublicBoardState({...board, encounter:{cityId:'xian',outcome:'good'}})).toBe(false);
  expect(act(state,{type:'FINISH_ENCOUNTER',serial:2})).toBe(state);
  const next = finish(state);
  expect(finish(next)).toBe(next);
  expect(publicBoard(next).scores).toEqual([1,0]);
});

it.each([0, .5])('draws independently at the same city on the next paid trip (%s)', n => {
  const first = land(['beijing','tianjin'], n);
  const second = finish(first);
  expect(second.currentPlayerIndex).toBe(1);
  const again = act({
    ...second, phase: 'awaitMove', selectedPath: ['beijing','tianjin'],
    players: second.players.map(p => p.id === 1 ? { ...p, hand: ['green','blue'] } : p),
  }, {type:'CONFIRM'}, n === 0 ? .5 : 0);
  expect(again.encounter).toEqual({cityId:'tianjin',outcome:n===0?'bad':'good'});
  expect(again.players[1]).toMatchObject({cityId:'tianjin',eventPoints:0});
  expect(finish(again)).toBe(again); // A late callback from the first arrival is ignored.
  const resolved=act(again,{type:'FINISH_ENCOUNTER',serial:again.journey!.serial});
  expect(resolved.players[1].cityId).toBe(n===0?'beijing':'tianjin');
  expect(resolved.players[1].eventPoints).toBe(n===0?0:1);
});

it('uses the intended distribution for every city including ordinary stations',()=>{
  for (const id of CITY_IDS) {
    const tally={good:0,bad:0,quiet:0};
    for(let i=0;i<100;i++) tally[drawEncounter(id,()=>i/100)?.outcome??'quiet']++;
    expect(tally).toEqual({good:35,bad:25,quiet:40});
  }
  expect(land(['beijing','tianjin'],.9).encounter).toBeNull();
  expect(land(['beijing','tianjin','nanjing'],0).encounter?.cityId).toBe('nanjing');
});

it('wins immediately before a setback or after a bonus, never on points alone', () => {
  const path: CityId[] = ['beijing','harbin'];
  expect(land(path,.5,{destinationId:'harbin',eventPoints:WIN_SCORE-3}).phase).toBe('settlement');
  const state = land(path,0,{destinationId:'harbin',eventPoints:WIN_SCORE-4});
  expect(publicBoard(state).scores[0]).toBe(WIN_SCORE-4);
  const result = finish(state);
  expect(result.winnerIds).toEqual([0]);
  expect(result.settlement?.[0]).toMatchObject({eventPoints:WIN_SCORE-3,destinationPoints:3,total:WIN_SCORE});
  expect(finish(land(path,0,{eventPoints:WIN_SCORE-1})).winnerIds).toEqual([]);
});

it('uses an additional free journey for detours, no event chain or penalty ticket', () => {
  const storm = finish(land(['shenyang','beijing','harbin'],.5));
  expect(storm.journey).toMatchObject({serial:2,path:['harbin','beijing']});
  expect(storm.players[0]?.hand).toEqual(['red','green']);
  const rail = finish(land(['nanjing','tianjin'],.5));
  expect(rail.journey?.path).toEqual(['tianjin','beijing']);
  expect(rail.players[0]?.hand).toEqual(['red','green']);
  const tram = finish(land(['chengdu','chongqing'],0));
  expect(tram.reachableCityIds).toContain('xian');
  expect(act(tram,{type:'FREE_MOVE',cityId:'lhasa'})).toBe(tram);
  const selected = act(tram,{type:'SELECT_CITY',cityId:'xian'});
  const display = publicBoard(selected);
  expect(display.aim).toContain('xian');
  expect(display.preview).toEqual(['chongqing','xian']);
  expect(isPublicBoardState(display)).toBe(true);
  const ride = act(selected,{type:'CONFIRM'});
  expect(ride.players[0]?.hand).toEqual(['red','green']);
  expect(ride.encounter).toBeNull();
  expect(ride.currentPlayerIndex).toBe(1);
  const ferry = finish(land(['changsha','guangzhou'],0));
  expect(ferry.reachableCityIds).toEqual(['haikou']);
  expect(act(ferry,{type:'SKIP_FREE_MOVE'}).currentPlayerIndex).toBe(1);
});

it('discards without compensation and gives two Shanghai picks', () => {
  const lost = finish(land(['beijing','xian'],.5,{hand:['yellow','red']}));
  expect(lost.players[0]?.hand).toEqual([]);
  const bonus = finish(land(['nanjing','shanghai'],0));
  expect(bonus.bonusRemaining).toBe(2);
  expect(bonus.phase).toBe('shanghaiBonus');
});

function nextRound(state: GameState) {
  return act(act(state, {type:'ROLL_DICE'}), {type:'STAY'});
}

it('consumes single-die GO, storm and altitude limits only on the affected turn', () => {
  const spicy = nextRound(finish(land(['chongqing','chengdu'],.5)));
  const rolled = act(spicy, {type:'ROLL_DICE'}, .99);
  expect(rolled.dice?.faces).toEqual(['go']);
  expect(isPublicBoardState(publicBoard(rolled))).toBe(true);
  const chosen = act(rolled, {type:'CHOOSE_GO_COLOR',color:'blue'});
  expect(chosen.phase).toBe('awaitMove');
  expect(chosen.players[0]?.hand).toEqual(['red','green','blue']);
  const ordinary = nextRound(act(chosen, {type:'STAY'}));
  expect(act(ordinary,{type:'ROLL_DICE'}).dice?.faces).toHaveLength(2);
  const typhoon = nextRound(finish(land(['changsha','guangzhou'],.5)));
  expect(typhoon.players[0]?.restriction).toBe('short');
  expect(nextRound(typhoon).players[0]?.restriction).toBeUndefined();
  const rest = nextRound(finish(land(['chengdu','chamdo','lhasa'],.5)));
  expect(rest.currentPlayerIndex).toBe(1);
  expect(rest.players[0]?.skipNextTurn).toBe(false);
  expect(nextRound(rest).currentPlayerIndex).toBe(0);
});

it('gives a choice of just one bonus ticket at an ordinary station',()=>{
  const ride=land(['shenyang','changchun'],.2);
  expect(ride.scoringOverlay).toBeNull();
  expect(isPublicBoardState(publicBoard(ride))).toBe(true);
  const reward=finish(ride);
  expect(reward.bonusRemaining).toBe(1);
  const next=act(reward,{type:'CHOOSE_BONUS_COLOR',color:'purple'});
  expect(next.currentPlayerIndex).toBe(1);
  expect(next.players[0].hand).toEqual(['red','green','purple']);
  expect(finish(land(['shenyang','changchun'],.51)).players[0].cityId).toBe('shenyang');
});
