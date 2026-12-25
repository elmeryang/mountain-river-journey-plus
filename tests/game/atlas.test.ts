import { adjustAtlas, whole, extent } from '../../src/components/atlas';
import { overview } from '../../src/components/camera';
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
