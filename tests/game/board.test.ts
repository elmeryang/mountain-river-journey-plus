import { settleGame } from '../../src/game/settlement';
import { faceOrder } from '../../src/components/diceScene';
import { DIE_FACES } from '../../src/game/dice';
import { makePlate, relief } from '../../src/components/terrain';
import { publicBoard, isPublicBoardState } from '../../src/game/publicBoard';
import { startGame, reduceGame } from '../../src/game/reducer';
import { mulberry32 } from '../../src/game/rng';

it('sends only the public table, even while viewing cards or choosing a route', () => {
  const state = startGame(mulberry32(19));
  const board = publicBoard(state);
  expect(isPublicBoardState(board)).toBe(true);
  expect(Object.keys(board).sort()).toEqual([
    'aim', 'currentPlayerIndex', 'dice', 'encounter', 'introStep', 'journey', 'overview', 'players', 'preview', 'prize', 'scores', 'scoringFaceUp', 'stage', 'tickets', 'turnSerial', 'winnerIds',
  ]);
  for (const player of board.players) {
    expect(Object.keys(player).sort()).toEqual(['cityId', 'id', 'pieceId']);
  }
  expect(isPublicBoardState(state)).toBe(false);
  expect(isPublicBoardState({ ...board, players: state.players })).toBe(false);
  expect(isPublicBoardState({ ...board, scoringFaceUp: ['unknown'] })).toBe(false);
  expect(isPublicBoardState({ ...board, currentPlayerIndex: 6 })).toBe(false);
  const roll = reduceGame(state, { type: 'ROLL_DICE' }, () => 0);
  const rolled = publicBoard(roll);
  expect(isPublicBoardState(rolled)).toBe(true);
  expect(rolled.dice).toEqual(roll.dice);
  expect(rolled.tickets).toEqual(roll.players[0]?.hand);
  expect(isPublicBoardState({ ...rolled, tickets: ['unknown'] })).toBe(false);
  expect(isPublicBoardState({ ...rolled, dice: { ...rolled.dice, destinationId: 'xian' } })).toBe(false);
  const aiming = publicBoard(reduceGame(roll, { type: 'SELECT_CITY', cityId: 'shenyang' }, () => 0));
  expect(aiming).toEqual({ ...rolled, preview:['beijing','shenyang'] });
  expect(isPublicBoardState(aiming)).toBe(true);
  expect(isPublicBoardState({ ...aiming, preview:['beijing','unknown'] })).toBe(false);
  expect(JSON.stringify(aiming)).not.toContain('destinationId');
});

it('keeps the scoring card on screen through a turn change until collected', () => {
  const rng = mulberry32(7);
  const state = startGame(rng);
  state.players[0]!.destinationId = 'haikou';
  state.players[0]!.hand = ['blue', 'red'];
  state.scoringFaceUp = ['zhengzhou', 'urumqi', 'lhasa'];
  state.scoringDeck = ['xian'];
  const landed = reduceGame({ ...state, phase: 'awaitMove', selectedPath: ['beijing', 'zhengzhou'] },
    { type: 'CONFIRM' }, () => .99);
  expect(landed.journey).toEqual({ serial: 1, playerId: 0, path: ['beijing','zhengzhou'] });
  expect(isPublicBoardState(publicBoard(landed))).toBe(true);
  expect(landed.currentPlayerIndex).toBe(1);
  expect(landed.scoringOverlay?.cityId).toBe('zhengzhou');
  expect(publicBoard(landed).scores[0]).toBe(landed.scoringOverlay?.points);
  expect(landed.scoringFaceUp).toContain('xian');
  expect(reduceGame(landed, { type: 'DISMISS_SCORING' }, rng).scoringOverlay).toBeNull();
});

it('models western peaks and a low eastern coast in the board mesh', () => {
  const board = makePlate();
  board.computeBoundingBox();
  expect(board.boundingBox!.max.z).toBeGreaterThan(30);
  expect(relief(100, 400)).toBeGreaterThan(relief(900, 400));
  expect(board.boundingBox!.min.x).toBeLessThan(-1000);
  expect(board.boundingBox!.max.y).toBeGreaterThan(850);
  board.dispose();
});

it('continues after an early arrival and replenishes public cards without exposing private cards', () => {
  const rng = mulberry32(6);
  const state = startGame(rng, ['panda','lion']);
  const p = state.players[0]!;
  Object.assign(p, { destinationId: 'zhengzhou', hand:['blue','yellow'] });
  state.players[1]!.destinationId = 'haikou';
  const early = reduceGame({...state, phase:'awaitMove', selectedPath:['beijing','zhengzhou']},
    {type:'CONFIRM'},()=>.99);
  expect(early.phase).toBe('awaitRoll');
  expect(early.winnerIds).toEqual([]);
  expect(early.currentPlayerIndex).toBe(1);
  const refill = reduceGame({...state, phase:'awaitMove', selectedPath:['beijing','xian'],
    scoringFaceUp:['xian','wuhan','harbin'],scoringDeck:[]}, {type:'CONFIRM'}, rng);
  const pool = [...refill.scoringFaceUp, ...refill.scoringDeck];
  expect(refill.scoringFaceUp).toHaveLength(3);
  expect(refill.scoringDeck.length).toBeGreaterThan(0);
  expect(new Set(pool).size).toBe(pool.length);
  expect(pool).not.toContain('zhengzhou');
  expect(pool).not.toContain('haikou');
  expect(publicBoard(refill).scores).toEqual([2,0]);
});

it('sets each possible roll on the front with distinct surrounding faces', () => {
  for (const face of DIE_FACES) {
    const faces = faceOrder(face);
    expect(faces[4]).toBe(face);
    expect(new Set(faces).size).toBe(6);
  }
});

it('shows only public points until settlement, then maps final scores back into seat order', () => {
  const state = startGame(mulberry32(9), ['lion','koi']);
  state.players[1]!.scoringCards = ['lhasa','urumqi'];
  const start = publicBoard(state, false, 0);
  expect(start.scores[0]).toBe(0);
  expect(start.scores[1]).toBeGreaterThan(0);
  expect(isPublicBoardState(start)).toBe(true);
  expect(isPublicBoardState({...start, scores: [0]})).toBe(false);
  expect(isPublicBoardState({...start, scores: [0,-1]})).toBe(false);
  expect(isPublicBoardState({...start, introStep: 3})).toBe(false);
  const result = settleGame(state.players);
  const final = publicBoard({...state, ...result, phase:'settlement'});
  for (const row of result.settlement) {
    expect(final.scores[row.playerId]).toBe(row.total);
    expect(start.scores[row.playerId]).toBe(row.scoringPoints);
  }
  expect(JSON.stringify(final)).not.toMatch(/destinationId|scoringCards|destinationBonus/);
});
