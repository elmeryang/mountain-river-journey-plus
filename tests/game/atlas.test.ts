import { adjustAtlas, whole, extent } from '../../src/components/atlas';
import { follow, inspectMap, overview, positionCamera } from '../../src/components/camera';
import { PerspectiveCamera } from 'three';
import { startGame } from '../../src/game/setup';
import { pitch } from '../../src/components/terrain';

it('keeps a pinch anchor stable and pans in board units', () => {
  const point = {x:300,y:270};
  const zoomed = adjustAtlas(whole,400,640,2,point);
  const units = extent(400/640)/640;
  expect(zoomed.zoom).toBe(2);
  expect(zoomed.x).toBeCloseTo(50*units);
  expect(zoomed.y).toBeCloseTo(-25*units);
  const shot = overview(400/640, zoomed);
  expect(shot.height).toBeCloseTo(overview(400/640).height/2);
  expect(shot.center.z * pitch).toBeCloseTo(zoomed.y);
  const dragged = adjustAtlas(zoomed,400,640,1,point,{x:340,y:260});
  expect(dragged.x).toBeCloseTo(30*units);
  expect(dragged.y).toBeCloseTo(-20*units);
});

it('bounds zoom and pan, resets exactly and ignores a hidden viewport', () => {
  const far = {x:30000,y:30000};
  const view = adjustAtlas(whole,390,600,7,far);
  expect(view.zoom).toBe(4);
  expect(view.x).toBeLessThan(450);
  expect(view.y).toBeLessThan(330);
  expect(adjustAtlas(view,390,600,.2,far)).toEqual(whole);
  expect(adjustAtlas(whole,0,0,2,far)).toBe(whole);
});

it('uses the wider horizontal field for the phone ticket tray without clipping either pole', () => {
  const aspect = 844/328;
  const shot = overview(aspect);
  expect(shot.height).toBeLessThan(extent(aspect));
  expect(shot.height / Math.sin(shot.angle)).toBeCloseTo(710 / Math.sin(.69));
  const drag = adjustAtlas({...whole, zoom:2},844,328,1,{x:220,y:156},{x:230,y:166});
  expect(drag.x).toBeCloseTo(-5*shot.height/328);
  expect(drag.y).toBeCloseTo(-5*extent(aspect)/328);
});

it('drags an unzoomed overview within bounds and supports a full reset', () => {
  const start = {x:300,y:180};
  const offset = adjustAtlas(whole,800,400,1,start,{x:260,y:205});
  expect(offset.x).toBeGreaterThan(0);
  expect(offset.y).toBeLessThan(0);
  expect(adjustAtlas(offset,800,400,.8,start)).toEqual(whole);
});

it('keeps a point under the fingers on the tilted follow camera and can zoom out to the entire map', () => {
  const base = follow(startGame(() => 0),2);
  const camera = new PerspectiveCamera();
  const project = () => {
    const p = base.center.clone().project(camera);
    return {x:400*(1+p.x),y:200*(1-p.y)};
  };
  positionCamera(camera,base,2);
  const from = project();
  const to = {x:360, y:215};
  const moved = inspectMap(base,base,800,400,1.4,from,to);
  expect(moved.height).toBeCloseTo(base.height/1.4);
  positionCamera(camera,moved,2);
  expect(project().x).toBeCloseTo(to.x);
  expect(project().y).toBeCloseTo(to.y);
  expect(inspectMap(base,moved,800,400,.1,to,to)).toEqual(overview(2));
  expect(inspectMap(base,moved,0,0,1,from,to)).toBe(moved);
});
