import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  SRGBColorSpace, Texture,
} from 'three';
import { CITIES } from '../data/cities';
import { coast } from '../data/coast';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import type { CityId } from '../game/types';
import { Towns, districts } from './districts';
import { ground, makePlate } from './terrain';
import { track } from './travel';

const ivory = 0xfff5d4, white = 0xfffdf4, gold = 0xffae23, red = 0xc5381c, jade = 0x166354;
const dark = 0x56250f, blue = 0x244d63;

export function cliffs() {
  const positions: number[] = [], colors: number[] = [];
  for (const loop of coast) {
    loop.forEach(([x,y], i) => {
      const a = ground(x, y), b = ground(...loop[(i+1) % loop.length]!);
      const stack = [[1, 0xffde81], [-3, 0xa55523], [-12, 0xf7a945], [-15, 0x704326], [-21, 0x125358]];
      stack.slice(0, -1).forEach(([top, hex], j) => {
        const bottom = stack[j+1]![0];
        const color = new Color(hex);
        for (const k of [0,1,2,2,1,3]) {
          const point = k % 2 === 0 ? a : b;
          positions.push(point.x, point.y + (k < 2 ? top : bottom), point.z);
          colors.push(color.r, color.g, color.b);
        }
      });
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ side: DoubleSide, vertexColors: true }));
}

export function continent(image: HTMLImageElement) {
  const mask = document.createElement('canvas');
  mask.width = 2500;
  mask.height = 1650;
  const ctx = mask.getContext('2d')!;
  ctx.scale(2.5, 2.5);
  ctx.fillStyle = 'white';
  for (const loop of coast) {
    ctx.beginPath();
    loop.forEach(([x,y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.stroke();
  }
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  const alphaMap = new CanvasTexture(mask);
  const surface = makePlate();
  const points = surface.attributes.position!;
  for (let i = 0; i < points.count; i++) {
    const v = ground(points.getX(i) + 500, 330 - points.getY(i));
    points.setXYZ(i, v.x, v.y, v.z);
  }
  surface.computeVertexNormals();
  const land = new Group();
  const top = new Mesh(surface, new MeshStandardMaterial({ map: texture, alphaMap, alphaTest: .45 }));
  top.receiveShadow = true;
  land.add(top, cliffs());
  return { land, dispose() { texture.dispose(); alphaMap.dispose(); } };
}

function landmark(c: Towns, id: CityId) {
  const add = c.add.bind(c);
  const hall = c.hall.bind(c);
  const lake = () => add('post', 0x2ac4dc, 0, 1, 0, 18, 2, 15);
  switch (id) {
    case 'urumqi': case 'golmud': case 'kunming':
      lake();
      for (let i = -1; i <= 1; i++) {
        const h = i === 0 ? 37 : 23, r = id === 'kunming' ? 6 : 11;
        add('peak', i === 0 ? blue : 0x398880, 11*i, h/2, -5+5*Math.abs(i), r,h);
        if (id !== 'kunming') add('peak', white, 11*i, h*.77, -5+5*Math.abs(i), r*.55, h*.5);
      }
      break;
    case 'lhasa':
      for (const s of [-1,1]) hall(s*12, 0, 1, 13, red, white);
      add('block', ivory, 0, 7, -4, 28, 14, 18);
      for (const x of [-6,0,6]) {
        for (const y of [4,10]) add('block', dark,x,y,5,3,3,1);
      }
      hall(0,14,-5,22,gold);
      break;
    case 'lanzhou': case 'hangzhou':
      lake();
      for (let i = -4; i <= 4; i++) {
        const h = 12 - i*i/2;
        add('block', id === 'lanzhou' ? red : white, i*4,h,4,5,4,8);
        if (i%3 === 0) add('block', dark, i*4,h/2,4,3,h,8);
      }
      if (id === 'hangzhou') hall(7, 2, -10, 11, jade);
      else {
        add('block', red, 0, 19, 5, 35, 2, 2);
        for (let i = -4; i <= 4; i++) add('block', red,i*4,13,5,1,12,1,i%2 ? -.43 : .43);
      }
      break;
    case 'guangzhou': case 'shanghai':
      for (const s of [-1,1]) {
        const h = 24 + s*5;
        add('block', s === 1 ? blue : 0x61bac8, 12*s, h/2, -7, 9,h,10);
        for (let y = 3; y < h; y += 5) add('block', ivory, 12*s,y,-1,7,1,1);
      }
      add('post', white, 0, 23, 3, 2, 46);
      if (id === 'shanghai') {
        for (const side of [-1,1]) add('post', ivory,side*5,8,3,1.7,18,1.7,side*.45);
        for (const y of [13,31]) {
          const r = y === 13 ? 8 : 6;
          add('ball', 0xef2856, 0,y,3,r);
          add('post', gold,0,y,3,r+.3,1.3);
        }
        add('post', red,0,48,3,1,9);
      } else {
        for (let i = -4; i <= 4; i++) add('post', i < 0 ? 0x239dd3 : 0xc94faf, 0,19+i*4,3,4+i*i*.28,3.8);
      }
      break;
    case 'harbin':
      for (const i of [-1,1,0]) {
        const h = i === 0 ? 26 : 13;
        add('post', 0xb34822, i*13,h/2,0,8,h);
        for (const j of [-1,0,1]) add('block', ivory, i*13+j*4,h*.48,7,1.6,h*.37,1);
        add('ball', jade, i*13,h,0,9,11,9);
        add('post', gold, i*13,h-1,0,9.2,1.2);
        add('post', gold, i*13,h+10,0,1.6,9);
      }
      break;
    case 'chengdu':
      add('ball', white, 0,14,0,16,14,13);
      for (const i of [-1,1]) {
        add('ball', 0x201b29, 12*i,23,-4,6);
        add('ball', 0x201b29, 6*i,20,10,5,6,4,.4*i);
        add('ball', white, 6*i,22,13,1.4);
      }
      add('ball', 0x201b29, 0,15,13,3);
      break;
    case 'xian': case 'nanjing':
      add('block', 0x8c7762, 0, 6, 0, 38, 12, 15);
      for (let i = -3; i <= 3; i++) add('block', ivory, 5*i,13,7,3,4,3);
      add('block', dark,0,5,8,8,10,2);
      hall(0, 12, -2, 19, id === 'xian' ? jade : blue);
      break;
    case 'beijing': case 'shenyang':
      if (id === 'beijing') {
        add('block', red,0,3,0,34,7,15);
        for (const x of [-12,-6,0,6,12]) {
          add('block', dark,x,2.5,7.5,3.8,5,1);
          add('ball', dark,x,5,7.5,1.9,1.6,.5);
        }
        hall(0,6,0,28,gold);
        c.roof(0,21,0,31,15,8,gold);
        for (const s of [-1,1]) {
          add('post', gold,13*s,12,10,.6,6);
          add('ball', red,13*s,14,10,1.8,2.2,1.8);
        }
      } else {
        hall(0,0,0,27,red);
        hall(0,14,-4,17,gold);
      }
      break;
    case 'dunhuang': case 'wuhan': case 'zhengzhou':
      for (let i = 0; i < 3; i++) {
        hall(0,i*13,-i,24-i*5,id === 'wuhan' ? gold : id === 'dunhuang' ? 0x913217 : jade,
          id === 'dunhuang' ? 0xf09c44 : red);
      }
      add('peak', gold, 0,46,-2,2.5,10);
      break;
    default:
      for (let i = -1; i <= 1; i++) {
        const h = i === 0 ? id === 'chongqing' ? 18 : 8 : 0;
        if (h) add('block', red, 0,h/2,-4,15,h,12);
        hall(i*13,h,i === 0 ? -5 : 2,15,id === 'haikou' ? red : jade,id === 'chongqing' ? gold : ivory);
      }
  }
}

export function scenery() {
  const c = new Towns();
  districts(c);
  const add = c.add.bind(c);
  for (const edge of EDGES) {
    const { point, count } = track(edge.from, edge.to);
    const bridge = edge.from === 'haikou' || edge.to === 'haikou' ||
      (edge.from === 'shenyang' && edge.to === 'shanghai');
    for (let i = 1; i < count; i++) {
      const { x,y } = point(i/count);
      c.base = ground(x, y);
      if (bridge) add('post', 0x864024, 0,-12,0,2.65,26);
      add('post', dark, 0,1,0,6.6,3.5);
      add('post', ivory, 0,3,0,6.5,2);
      add('post', TICKETS[edge.color].hex, 0,4.4,0,5.2,1);
      add('block', dark,0,4.94,0,2.7,.2,2.7,0,.785);
      add('block', ivory,0,5.08,0,1.85,.2,1.85,0,.785);
    }
  }
  for (const city of CITIES) {
    c.base = ground(city.x, city.y);
    add('post', 0x673015, 0, 2,0,23,6,20);
    add('post', gold, 0, 6,0,23,3,20);
    add('post', ivory, 0, 8,0,21,2,18);
    c.base.y += 9;
    c.heading = city.x > 690 ? -.31 : .28;
    landmark(c, city.id);
    c.heading = 0;
  }
  // Small groups of pines, snow caps and junks break up the open parts of the board.
  for (const [x,y] of [[112,280],[184,337],[243,384],[844,103],[791,123]]) {
    for (let i = -1; i <= 1; i++) {
      const h = i === 0 ? 32 : 20;
      c.base = ground(x+i*20,y+i*5);
      add('peak', i === 0 ? 0x3c8792 : 0x7caca2, 0,h*.44,0,h*.68,h);
      add('peak', white, 0,h*.755,0,h*.28,h*.4);
      for (const side of [-1,1]) {
        add('peak', 0x477d86, side*h*.22,h*.34,6,h*.4,h*.76,h*.3,side*.16);
        add('peak', ivory, side*h*.17,h*.61,6,h*.16,h*.26,h*.12,side*.16);
      }
    }
  }
  for (const [x,y] of [[372,380],[405,415],[431,446],[507,456],[571,349],[595,296],
    [633,199],[534,244],[768,184],[895,152],[835,182],[739,252],[284,285],[221,350],[473,237],[510,376]]) {
    for (let i = 0; i < 7; i++) {
      c.base = ground(x+Math.sin(i*4)*i*3, y+Math.cos(i*4)*i*2);
      add('post', dark, 0,4,0,1.4,9);
      add('peak', i%2 ? 0x0a6854 : 0x509f49, 0,9,0,6,14);
      add('peak', i%2 ? 0x41a052 : 0x9bbb45, 0,15,0,4,10);
    }
  }
  for (const [x,y] of [[895,436],[820,564],[725,607],[846,319]]) {
    c.base = ground(x,y-15);
    c.base.y = -23.8;
    c.heading = y > 440 ? -.24 : .32;
    add('ball', 0xb9f5eb, 0,0,0,23,1,6);
    add('ball', 0x85371e, 0,4,0,19,5,6);
    add('block', gold, 0,7,3,30,1.8,4);
    for (const i of [-1,1]) {
      const h = 22+i*5;
      add('post', dark,i*7,h*.5+7,0,1,h);
      add('roof', i === 1 ? red : gold,i*7,h*.5+7,0,9,h*.82,3,0,.2);
      for (const f of [.2,.47,.7]) add('block', dark, i*7,h*f+7,1,12-7*f,.7,1);
    }
  }
  return c.build();
}
