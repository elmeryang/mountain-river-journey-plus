import { PerspectiveCamera } from 'three';
import { follow, overview, interpolate, positionCamera } from '../../src/components/camera';
import { tumble,drop,impactMs,waitingFaces,faceOrder } from '../../src/components/diceScene';
import { ground } from '../../src/components/terrain';
import { cityById } from '../../src/data/cities';
import { startGame } from '../../src/game/setup';

it('centers the hero, then frames affordable stops and returns to a new player', () => {
  const table = startGame(() => 0);
  table.players[1]!.cityId = 'kunming';
  const camera = new PerspectiveCamera();
  for (const aspect of [.63, 16/9]) {
    const close = follow(table,aspect);
    const wide = follow({ ...table, overview:true },aspect);
    const midway = interpolate(close,wide,.5);
    expect(wide).toEqual(overview(aspect));
    expect(midway.height).toBeGreaterThan(close.height);
    expect(midway.height).toBeLessThan(wide.height);
    expect(follow({ ...table,currentPlayerIndex:1 },aspect).center.distanceTo(close.center)).toBeGreaterThan(100);
    const stops = ['xian','harbin','shenyang'] as const;
    const view = follow({ ...table,aim:[...stops] },aspect);
    expect(follow({...table, aim:[...stops], preview:['beijing','shenyang']},aspect)).toEqual(view);
    positionCamera(camera,view,aspect);
    for (const id of ['beijing',...stops] as const) {
      const c = cityById(id);
      const p = ground(c.x,c.y).project(camera);
      expect(Math.max(Math.abs(p.x),Math.abs(p.y))).toBeLessThan(1);
    }
  }
});

it('drops both colour dice together, then launches both from their resting pose', () => {
  for (const side of [-1,1]) {
    expect(drop(0,side).falling).toBe(1);
    expect(drop(impactMs,side)).toMatchObject({falling:0,hop:0});
    expect(drop(impactMs+70,side).hop).toBeGreaterThan(0);
    const rest=drop(760,side);
    expect(tumble(0,side).height).toBe(0);
    for(const axis of ['pitch','yaw','bank'] as const) {
      expect(Math.cos(tumble(0,side)[axis])).toBeCloseTo(Math.cos(rest[axis]));
      expect(tumble(45,side)[axis]).not.toBe(tumble(0,side)[axis]);
    }
    expect(tumble(45,side).height).toBeGreaterThan(0);
  }
  expect(waitingFaces.map(order=>order[4])).toEqual(['red','blue']);
  for(const face of new Set(waitingFaces.flat())) {
    const order=faceOrder(face);
    expect(order[4]).toBe(face);
    expect(new Set(order).size).toBe(6);
  }
});

it('bounces the dice above the surface with staggered contacts, then rests face up', () => {
  for (const side of [-1,1]) {
    for (let ms=0; ms<1300; ms+=10) expect(tumble(ms,side).height).toBeGreaterThanOrEqual(0);
    expect(tumble(1150,side)).toMatchObject({height:0, pitch:-Math.PI/2, scale:1});
    expect(tumble(2000,side).scale).toBe(0);
  }
  expect(tumble(305,-1).height).toBeLessThan(tumble(305,1).height);
});
