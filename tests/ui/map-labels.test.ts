import { labelScale, spaceLabels, tappedCity } from '../../src/components/mapLabels';

it('separates clustered atlas labels without pushing text outside the map', () => {
  const boxes = [{x:9,y:10,w:34,h:14}, {x:32,y:9,w:30,h:14}, {x:42,y:18,w:30,h:14}];
  spaceLabels(boxes, 150, 100);
  boxes.forEach((box,i) => {
    expect(box.x).toBeGreaterThanOrEqual(box.w/2);
    expect(box.y).toBeGreaterThanOrEqual(box.h/2);
    for (const b of boxes.slice(0,i)) {
      expect(Math.abs(box.x-b.x) >= (box.w+b.w)/2 || Math.abs(box.y-b.y) >= (box.h+b.h)/2).toBe(true);
    }
  });
});

it('resolves overlapping touch areas by name then distance and ignores disabled stops', () => {
  const viewport = document.createElement('div');
  ['beijing','tianjin'].forEach((id,i) => {
    const city = document.createElement('button');
    city.dataset.city = id;
    city.className = 'city';
    const label = document.createElement('span');
    label.className = 'place';
    city.getBoundingClientRect = () => new DOMRect(20*i,0,44,44);
    label.getBoundingClientRect = () => new DOMRect(6+32*i,28,32,14);
    city.append(label);
    viewport.append(city);
  });
  expect(tappedCity(viewport,'beijing',41,12)).toBe('tianjin');
  expect(tappedCity(viewport,'tianjin',36,34)).toBe('beijing');
  viewport.querySelector('button')!.disabled = true;
  expect(tappedCity(viewport,'tianjin',36,34)).toBe('tianjin');
});

it('enlarges labels more gently than the map without pulling distant stations into view',()=>{
  expect(labelScale(.7)).toBe(1);
  expect(labelScale(2)).toBeCloseTo(1.32);
  expect(labelScale(4)).toBeCloseTo(1.74);
  expect(labelScale(6)).toBe(labelScale(4));
  const boxes = [{x:-90,y:10,w:46,h:18}, {x:32,y:10,w:46,h:18}, {x:72,y:10,w:46,h:18}];
  spaceLabels(boxes, 150, 100, false);
  expect(boxes[0]!.x).toBe(-90);
  expect(boxes[2]!.x-boxes[1]!.x).toBeGreaterThanOrEqual(46);
});

it('moves nearby labels clear of the player and the star in a follow shot', () => {
  const hero={x:160,y:120,w:50,h:110};
  const boxes=[{x:179,y:97,w:34,h:14},{x:151,y:176,w:48,h:16},{x:86,y:100,w:34,h:14}];
  spaceLabels(boxes,320,240,false,hero);
  for (const b of boxes) {
    expect(Math.abs(b.x-hero.x)>=(b.w+hero.w)/2 || Math.abs(b.y-hero.y)>=(b.h+hero.h)/2).toBe(true);
  }
  expect(boxes[2].x).toBe(86);
});
