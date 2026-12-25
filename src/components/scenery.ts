import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { CITIES, isStation } from '../data/cities';
import { shore, shorePath } from './shore';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import type { CityId } from '../game/types';
import { Towns, districts } from './districts';
import { ground, makePlate, page } from './terrain';
import { track } from './travel';

const ivory = 0xfff5d4, white = 0xfffdf4, gold = 0xffae23, red = 0xc5381c, jade = 0x166354;
const dark = 0x56250f, blue = 0x244d63;

export function cliffs() {
  const positions: number[] = [], colors: number[] = [];
  for (const loop of shore) {
    loop.forEach(([x,y], i) => {
      const a = ground(x, y), b = ground(...loop[(i+1) % loop.length]!);
      const stack = [[.4, 0xe7c785], [-1, 0xb09968], [-2, 0x98855c], [-4, 0x598878], [-7, 0x377264]];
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

export function continent(image: HTMLImageElement, greenery: HTMLImageElement, scale = 1.2) {
  const sheet = document.createElement('canvas');
  sheet.width = page.width*scale;
  sheet.height = page.height*scale;
  const ctx = sheet.getContext('2d')!;
  ctx.scale(scale,scale);
  ctx.translate(-page.x,-page.y);
  const waterline = new Path2D(shorePath);
  ctx.clip(waterline);
  // Mirror the margins of the scroll beyond the camera's usual range.
  for (const x of [-1,0,1]) for (const y of [-1,0,1]) {
    ctx.save();
    ctx.translate(-137 + Math.max(0,2*x)*1260, -68 + Math.max(0,2*y)*840);
    ctx.scale(x ? -1 : 1, y ? -1 : 1);
    ctx.drawImage(image,0,0,1260,840);
    ctx.globalAlpha = .19;
    ctx.drawImage(greenery,0,0,1260,840);
    ctx.restore();
  }
  // Fine ink outlines, mineral washes and glints along the two great rivers.
  const streams = [
    'M311 306 Q358 322 367 303 T405 294 Q447 304 445 276 T491 258 C515 255 478 208 537 209 S595 218 582 272 S608 320 631 305 S641 285 668 287 S699 268 721 286',
    'M264 343 C277 380 349 350 348 387 S369 453 383 417 Q390 397 408 416 T438 421 C482 388 485 406 509 391 S563 391 588 404 S605 381 637 393 S686 410 693 381 S743 378 762 389',
    'M630 123 C684 178 770 93 803 120 S867 160 893 135 S948 152 980 144',
  ];
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const d of streams) {
    for (const [w,color] of [[6.2,'#b79c647d'],[5,'#fff0c1'],[3.8,'#78b7ad'],[.7,'#c5e7d2']] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      ctx.stroke(new Path2D(d));
    }
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#edcf8a';
  ctx.stroke(waterline);
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const surface = makePlate();
  const points = surface.attributes.position!;
  for (let i = 0; i < points.count; i++) {
    const v = ground(points.getX(i) + 500, 330 - points.getY(i));
    points.setXYZ(i, v.x, v.y, v.z);
  }
  surface.computeVertexNormals();
  const land = new Group();
  const top = new Mesh(surface, new MeshStandardMaterial({ map: texture, color:0xf2eee4, alphaTest: .45 }));
  top.receiveShadow = true;
  land.add(top, cliffs());
  return { land, dispose() { texture.dispose(); } };
}

// Smaller, jade-rimmed plinths distinguish way stations from card cities.
function wayStation(c: Towns, id: CityId, x: number, y: number) {
  const add = c.add.bind(c);
  if (id === 'yantai' || id === 'xiamen') {
    add('post', blue, 0,1,0,11,2,10);
    add('post', white, 0,7,0,5,12);
    add('post', red, 0,7,0,5.2,3);
    add('post', dark, 0,14,0,6,2);
    add('post', gold, 0,17,0,3.7,5);
    add('peak', red, 0,21,0,6,5);
  } else if (x < 300 && y < 330) {
    // Caravan stop with a striped canopy.
    add('post', ivory, 0,4,0,9,8);
    add('post', red, 0,7,0,9.4,1.5);
    add('ball', white, 0,8,0,9,6,9);
    add('post', jade, 0,13,0,5,1.4);
    add('ball', gold, 0,15,0,2);
    add('block', dark, 0,3.5,9,5,7,1);
  } else if (x < 420 && y > 300) {
    add('block', white, 0,5,0,17,10,12);
    add('block', red, 0,10,0,19,3,14);
    add('block', ivory, 0,14,0,11,6,9);
    add('block', gold, 0,17,0,14,2,11);
    for (const i of [-1,0,1]) add('block', dark,i*5,6,6,2.5,4,1);
    add('block', red, 0,14,4.5,5,3,1);
  } else {
    c.hall(-2,0,0,12,y < 290 ? blue : y > 440 ? jade : red,ivory);
    add('post', dark, 9,10,4,.7,20);
    add('block', red, 6,17,4,6,5,.7);
    add('ball', gold, 9,20,4,1.1);
  }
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
    case 'tianjin': {
      // Haihe bridge deck, two A-frames, gold rims and suspended cabins.
      add('block', blue, 0, 2, 0, 37, 3, 12);
      add('block', gold, 0, 4, 0, 38, 1, 12);
      for (const side of [-1, 1]) {
        for (const z of [-4, 4]) add('block', ivory, 6*side, 14, z, 1.9, 24, 2, side*.51);
      }
      for (let i = 0; i < 24; i++) {
        const angle = Math.PI*i/12, x = Math.cos(angle), y = Math.sin(angle);
        for (const z of [-1.1, 1.1]) {
          add('block', gold, 16*x, 24+16*y, z, 1, 4.5, 1, angle);
          add('block', white, 8*x, 24+8*y, z, 16,.4,.4, angle);
        }
        if (i%2 === 0) {
          add('block', i%4 ? red : jade, 16*x, 23+16*y, 0, 3.6,3.5,4);
          add('block', ivory, 16*x, 24+16*y, 0, 3.9,1.4,4.2);
        }
      }
      add('ball', red, 0, 24, 0, 3, 3, 6);
      break;
    }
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
      edge.from === 'yantai' || edge.to === 'yantai';
    for (let i = 1; i < count; i++) {
      const { x,y } = point(i/count);
      c.base = ground(x, y);
      if (bridge) add('post', 0x864024, 0,-3,0,2.65,8);
      add('post', dark, 0,1,0,6.6,3.5);
      add('post', ivory, 0,3,0,6.5,2);
      add('post', TICKETS[edge.color].hex, 0,4.4,0,5.2,1);
      add('block', dark,0,4.94,0,2.7,.2,2.7,0,.785);
      add('block', ivory,0,5.08,0,1.85,.2,1.85,0,.785);
    }
  }
  for (const city of CITIES) {
    c.base = ground(city.x, city.y);
    const small = isStation(city.id);
    const r = small ? 15 : 23;
    add('post', 0x673015, 0, 2,0,r,6,r-3);
    add('post', small ? jade : gold, 0, 6,0,r,3,r-3);
    add('post', ivory, 0, 8,0,r-2,2,r-5);
    c.base.y += 9;
    c.heading = city.x > 690 ? -.31 : .28;
    if (small) wayStation(c, city.id, city.x, city.y);
    else landmark(c, city.id);
    c.heading = 0;
  }
  for (const [x,y] of [[895,436],[820,564],[725,607],[846,319]]) {
    c.base = ground(x,y-4);
    c.base.y = -5.8;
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
