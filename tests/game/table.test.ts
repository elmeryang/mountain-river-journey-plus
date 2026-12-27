import { Box3, Matrix4, Texture } from 'three';
import type { Journey } from '../../src/game/types';
import { EDGES } from '../../src/data/edges';
import { cityById } from '../../src/data/cities';
import { release } from '../../src/components/models';
import { cliffs, scenery } from '../../src/components/scenery';
import { ridges } from '../../src/components/ridges';
import { shore } from '../../src/components/shore';
import { cast, trail } from '../../src/components/tableScene';
import { duration, frame, track } from '../../src/components/travel';
import { ground, pitch, tilt } from '../../src/components/terrain';
import { isPublicBoardState, publicBoard } from '../../src/game/publicBoard';
import { reduceGame, startGame } from '../../src/game/reducer';
import { mulberry32 } from '../../src/game/rng';
import { readInvite } from '../../src/components/useLink';

const sheet = { map:new Texture(), mask:new Uint8ClampedArray(384*256*4).fill(255) };

it('extends inland behind the Great Wall while retaining the coast and the river mouth', () => {
  expect(shore[0]).toContainEqual([831,242]);
  expect(shore[0]).toContainEqual([750,391]);
  expect(shore[0].some(([x,y]) => x < 0 && y < 0)).toBe(true);
});

it('keeps station touch targets aligned with the 3D track in both directions', () => {
  for (const { from, to } of EDGES) {
    const a = cityById(from);
    const v = ground(a.x, a.y);
    expect(330 + pitch*v.z - tilt*v.y).toBeCloseTo(a.y);
    const forward = track(from, to);
    expect(forward.point(0)).toEqual({ x:a.x, y:a.y });
    expect(forward.point(.25)).toEqual(track(to, from).point(.75));
  }
});

it('places the route in the scene on top of each ticket step, in either direction', () => {
  const path = trail(['shenyang', 'beijing', 'zhengzhou']);
  const first = track('beijing','shenyang');
  expect(path.count).toBe(first.count + track('beijing','zhengzhou').count - 2);
  expect(path.material.depthTest).toBe(true);
  const m = new Matrix4();
  path.getMatrixAt(0, m);
  const p = first.point(1 - 1/first.count);
  const step = ground(p.x,p.y);
  expect(m.elements[12]).toBeCloseTo(step.x);
  expect(m.elements[13]).toBeGreaterThan(step.y+5);
  expect(m.elements[14]).toBeCloseTo(step.z);
  release(path);
});

it('constructs and animates the six figures on the relief, including shared stations', () => {
  const initial = startGame(mulberry32(5));
  const figures = cast(initial, sheet);
  figures.place(initial);
  expect(figures.root.children).toHaveLength(7);
  const move = { serial: 1, playerId: 0, path: ['beijing','zhengzhou','wuhan'] } as const;
  const journey = { ...move, path: [...move.path] };
  const step = frame(journey, 450);
  expect(step.zoom).toBeGreaterThan(1);
  expect(step.lift).toBeGreaterThan(0);
  expect(frame(journey,duration(journey)/2).x).toBe(cityById('zhengzhou').x);
  expect(frame(journey,duration(journey)).zoom).toBe(1);
  figures.place({ ...initial, journey, currentPlayerIndex: 1 }, step);
  const body = new Box3().setFromObject(figures.root.children[1]!);
  expect(body.max.y-body.min.y).toBeLessThan(67);
  expect(body.max.z-body.min.z).toBeGreaterThan(15);
  const terrain = scenery();
  const cliff = cliffs();
  const peaks = ridges();
  const mountains = new Box3().setFromObject(peaks);
  expect(mountains.min.x).toBeLessThan(-500);
  expect(mountains.max.y).toBeGreaterThan(65);
  release(peaks);
  const extent = new Box3().setFromObject(terrain);
  expect(extent.max.x - extent.min.x).toBeGreaterThan(600);
  expect(cliff.geometry.attributes.position!.count).toBeGreaterThan(1000);
  for (const obj of [figures.root, terrain, cliff]) release(obj);
});

it('groups all six travellers tightly around a southern stop without shrinking the close-up hero', () => {
  const game=startGame(mulberry32(20), ['panda','lion','bronze','koi','terracotta','crane']);
  game.players.forEach(p=>{p.cityId='guangzhou';});
  const figures=cast(game,sheet);
  const hero=figures.place(game,undefined,0);
  const wide=hero.scale.x;
  for (const zoom of [0,1]) {
    figures.place(game,undefined,zoom);
    const companions=figures.root.children.slice(2);
    expect(companions).toHaveLength(5);
    expect(new Set(companions.map(p=>p.position.z)).size).toBeGreaterThan(1);
    for(const other of companions) {
      expect(Math.abs(other.position.x-hero.position.x)).toBeLessThan(33);
      expect(other.scale.x).toBeLessThan(hero.scale.x);
    }
  }
  expect(hero.scale.x).toBeGreaterThan(wide);
  release(figures.root);
});

it('keeps companions on the same side and walks over the middle of a long route', () => {
  const initial = startGame(mulberry32(20), ['panda','lion']);
  const figures = cast(initial, sheet);
  for (const zoom of [0, .44, .46, 1]) {
    figures.place(initial, undefined, zoom);
    expect(figures.root.children[2]!.position.x).toBeLessThan(figures.root.children[1]!.position.x);
  }
  const journey: Journey = { serial: 1, playerId: 0, path: ['beijing','shenyang'] };
  const step = frame(journey, duration(journey)/2);
  figures.place({ ...initial, journey }, step, 1);
  expect(figures.root.children[1]!.position.z).toBeCloseTo(ground(step.x,step.y).z);
  release(figures.root);
});

it('retains confirmed detours without revealing a tentative destination', () => {
  const rng = mulberry32(20);
  const state = startGame(rng, ['panda','lion']);
  expect(state.players.map(p => p.pieceId)).toEqual(['panda','lion']);
  expect(() => startGame(rng, ['crane'])).toThrow();
  expect(() => startGame(rng, ['lion','lion'])).toThrow();
  Object.assign(state.players[0]!, { cityId: 'golmud', hand: ['red'], destinationId: 'shanghai' });
  // Exercise the detour in isolation, without a pending scoring-card reveal.
  state.scoringFaceUp=['taiwan','hongkong','macau'];
  const result = reduceGame({ ...state, phase: 'awaitMove', selectedPath: ['golmud','dunhuang'] },
    { type: 'CONFIRM' }, () => .5);
  expect(result.journey?.path).toEqual(['golmud','dunhuang']);
  const board = publicBoard(reduceGame(result, { type: 'FINISH_ENCOUNTER', serial: 1 }, rng));
  expect(board.journey?.serial).toBe(2);
  expect(board.journey?.path).toEqual(['dunhuang','golmud']);
  expect(isPublicBoardState(board)).toBe(true);
  expect(isPublicBoardState({ ...board, journey: { ...board.journey, path: ['golmud', 'dunhuang'] } })).toBe(false);
  expect(JSON.stringify(board)).not.toContain('destinationId');
});

it('requires a complete QR invite and ignores local display fragments', () => {
  const id = crypto.randomUUID(), token = crypto.randomUUID();
  expect(readInvite('#join=' + id + '.' + token)).toBe(id + '.' + token);
  expect(readInvite('#' + id)).toBe('');
  expect(readInvite('#join=' + id)).toBe('');
});
