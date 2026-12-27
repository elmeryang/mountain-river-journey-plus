import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import { CITIES, cityById, isStation } from '../data/cities';
import { shore, shorePath } from './shore';
import { EDGES } from '../data/edges';
import { TICKETS } from '../data/tickets';
import type { CityId } from '../game/types';
import { wayStation } from './stationModels';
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

function landmark(c: Towns, id: CityId) {
  const add = c.add.bind(c);
  const hall = c.hall.bind(c);
  const lake = () => add('post', 0x2ac4dc, 0,1,0,18,2,15);
  switch (id) {
    case 'urumqi':
      // Snow-capped Tianshan peaks and a stand of spruce.
      lake();
      for (const i of [-1,0,1]) {
        const h=i===0 ? 37 : 23, z=i===0 ? -5 : 0;
        add('peak',i===0 ? blue : 0x398880,11*i,h/2,z,11,h);
        add('peak',white,11*i,h*.77,z,6,h*.5);
        add('peak',jade,7*i,7,10,3.8,12-i*3);
      }
      break;
    case 'golmud':
      // Salt crystals rise from the brine beside a white causeway.
      add('post',0x55dfc5,0,1.5,0,19,3,16);
      add('block',ivory,0,3,7,34,1.7,5,0,.18);
      add('block',0x50898b,0,4,7,34,.6,2,0,.18);
      for (const [x,h,a,tint] of [[-11,14,.45,0xaae3e1],[-5,23,.26,white],[3,29,-.1,0x8ed5ef],[11,17,-.43,ivory]]) {
        add('block',tint,x,h/2,-4,7,h,7,a,.38);
        add('peak',white,x-h*.5*Math.sin(a),h*.5*(1+Math.cos(a))+2,-4,5,7,5,a);
      }
      break;
    case 'kunming':
      // Jagged limestone blades of the Stone Forest.
      add('post',0x65993e,0,1,0,19,2,15);
      for (const [x,z,h,a] of [[-14,-1,19,.2],[-7,-5,30,.09],[1,-6,23,-.02],[10,-3,34,-.14],[14,3,15,-.25],[-5,5,14,.13]]) {
        add('block',0x466065,x,h*.41,z,6,h*.82,6,a,.35);
        add('roof',0x99afb0,x-h*.4*a,h*.83,z,5,h*.36,5,a);
        add('block',0xc5d2c5,x-1,h*.54,z+2.9,1.4,h*.56,1,a);
      }
      hall(4,1,9,9,red,ivory);
      break;
    case 'lhasa':
      for (const s of [-1,1]) hall(s*12,0,1,13,red,white);
      add('block',ivory,0,7,-4,28,14,18);
      for (const x of [-6,0,6]) for (const y of [4,10]) add('block',dark,x,y,5,3,3,1);
      hall(0,14,-5,22,gold);
      break;
    case 'lanzhou':
      lake();
      add('block',dark,0,6,0,40,3,13);
      for (const side of [-1,1]) {
        add('block',ivory,14*side,3,0,5,6,14);
        add('block',gold,0,7,side*6,40,1.7,2);
        add('block',red,0,20,side*6,31,2,2);
        for (let i=-4;i<=4;i++) add('block',red,4*i,13.5,side*6,2,14,2,i%2 ? -.34 : .34);
      }
      for (const x of [-14,0,14]) add('block',red,x,20,0,2,2,13);
      break;
    case 'hangzhou':
      lake();
      hall(7,2,-7,13,jade,white);
      for (let i=-4;i<=4;i++) {
        const h=12-i*i/2;
        add('block',white,i*4,h,5,5,4,7);
        if (Math.abs(i)===3) add('block',ivory,i*4,h/2,5,4,h,8);
        add('post',ivory,i*4,h+3,8,1,4);
      }
      add('post',dark,-10,10,-6,1.5,19);
      for (const i of [-1,0,1]) add('ball',i===0 ? 0x82b332 : jade,-10+4*i,18-Math.abs(i)*4,-6,4,9,5);
      break;
    case 'shanghai':
      for (const s of [-1,1]) {
        const h=24+s*5;
        add('block',s===1 ? blue : 0x61bac8,12*s,h/2,-7,9,h,10);
        for (let y=3;y<h;y+=5) add('block',ivory,12*s,y,-1.7,7,1,1);
        add('post',ivory,s*5,8,3,1.7,18,1.7,s*.45);
      }
      add('post',white,0,23,3,2,46);
      for (const y of [13,31]) {
        const r=y===13 ? 8 : 6;
        add('ball',0xef2856,0,y,3,r);
        add('post',gold,0,y,3,r+.3,1.3);
      }
      add('post',red,0,48,3,1,9);
      break;
    case 'guangzhou':
      // The tower narrows to a waist where its diagonal ribs cross.
      add('post',blue,0,1,0,15,2,12);
      add('post',white,0,25,0,1.3,47);
      for (let i=-4;i<=4;i++) add('post',i<0 ? 0x239dd3 : 0xc94faf,0,20+i*4,0,4+i*i*.28,4);
      for (let i=0;i<10;i++) {
        const a=Math.PI*i/5;
        add('block',ivory,3.5*Math.sin(a),20,3.5*Math.cos(a),.9,39,.9,.43,a);
      }
      for (const h of [2,38]) add('post',gold,0,h,0,9.6,1.6);
      add('peak',red,0,49,0,1.4,6);
      break;
    case 'tianjin': {
      add('block',blue,0,2,0,37,3,12);
      add('block',gold,0,4,0,38,1,12);
      for (const side of [-1,1]) {
        for (const z of [-4,4]) add('block',ivory,6*side,14,z,1.9,24,2,side*.51);
      }
      for (let i=0;i<24;i++) {
        const angle=Math.PI*i/12,x=Math.cos(angle),y=Math.sin(angle);
        for (const z of [-1.1,1.1]) {
          add('block',gold,16*x,24+16*y,z,1,4.5,1,angle);
          add('block',white,8*x,24+8*y,z,16,.4,.4,angle);
        }
        if (i%2===0) {
          add('block',i%4 ? red : jade,16*x,23+16*y,0,3.6,3.5,4);
          add('block',ivory,16*x,24+16*y,0,3.9,1.4,4.2);
        }
      }
      add('ball',red,0,24,0,3,3,6);
      break;
    }
    case 'harbin':
      for (const i of [-1,1,0]) {
        const h=i===0 ? 26 : 13;
        add('post',0xb34822,i*13,h/2,0,8,h);
        for (const j of [-1,0,1]) add('block',ivory,i*13+j*4,h*.48,7,1.6,h*.37,1);
        add('ball',jade,i*13,h,0,9,11,9);
        add('post',gold,i*13,h-1,0,9.2,1.2);
        add('post',gold,i*13,h+10,0,1.6,9);
      }
      break;
    case 'chengdu':
      add('ball',white,0,14,0,16,14,13);
      for (const i of [-1,1]) {
        add('ball',0x201b29,12*i,23,-4,6);
        add('ball',0x201b29,6*i,20,10,5,6,4,.4*i);
        add('ball',white,6*i,22,13,1.4);
      }
      add('ball',0x201b29,0,15,13,3);
      break;
    case 'xian': {
      // Terracotta guard with a side knot, lamellar armour and a bronze spear.
      const clay=0xc67a40, bronze=0x754a2f;
      add('block',bronze,0,2,0,28,4,17);
      add('block',clay,0,10,0,20,15,12);
      add('block',bronze,0,11,6,16,11,1);
      for (const x of [-6,-2,2,6]) {
        for (const y of [7,11,15]) add('block',clay,x,y,7,3.6,3.5,1);
      }
      for (const s of [-1,1]) {
        add('block',clay,11*s,13,0,4,11,9,.2*s);
        add('block',bronze,11*s,17,0,6,4,11,.2*s);
      }
      add('post',clay,0,18,0,5,6);
      add('post',clay,0,25,0,8,13,7);
      add('post',bronze,0,31,0,8.4,4,7.6);
      add('post',gold,0,30,0,8.6,1,7.8);
      add('ball',bronze,-3,34,-2,4,4,4);
      for (const s of [-1,1]) {
        add('block',dark,3*s,26,6.6,3.5,1.3,1.4,.16*s);
        add('block',bronze,2*s,22,6.9,4,1.3,1,-.28*s);
      }
      add('post',dark,14,16,4,1,32);
      add('peak',jade,14,35,4,2.8,9);
      add('post',red,14,29,4,2,3);
      break;
    }
    case 'nanjing':
      add('block',0x8c7762,0,6,0,38,12,15);
      for (let i=-3;i<=3;i++) add('block',ivory,5*i,13,7,3,4,3);
      for (const x of [-11,0,11]) {
        add('block',dark,x,3,7.5,6,6,1);
        add('ball',dark,x,6,7.5,3,3,.5);
      }
      hall(0,12,-2,19,blue);
      for (const s of [-1,1]) {
        add('post',dark,16*s,19,1,.6,16);
        add('block',red,13*s,24,1,6,5,1);
      }
      break;
    case 'beijing':
      add('block',red,0,3,0,34,7,15);
      for (const x of [-12,-6,0,6,12]) {
        add('block',dark,x,2.5,7.5,3.8,5,1);
        add('ball',dark,x,5,7.5,1.9,1.6,.5);
      }
      hall(0,6,0,28,gold);
      c.roof(0,21,0,31,15,8,gold);
      for (const s of [-1,1]) {
        add('post',gold,13*s,12,10,.6,6);
        add('ball',red,13*s,14,10,1.8,2.2,1.8);
      }
      break;
    case 'shenyang':
      // The palace's Dazheng Hall with two concentric rows of eaves.
      add('post',ivory,0,2,0,18,4,15);
      add('post',red,0,11,0,11,15);
      for (let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        add('post',gold,13*Math.sin(a),10,13*Math.cos(a),1,13);
        add('block',dark,11*Math.sin(a),9,11*Math.cos(a),4,8,1,0,a);
      }
      for (const [h,r] of [[19,18],[26,14]]) {
        add('post',jade,0,h-3,0,r,2);
        add('peak',gold,0,h+2,0,r,10);
      }
      add('post',red,0,23,0,8,6);
      add('ball',gold,0,33,0,2);
      break;
    case 'dunhuang':
      // The red balconies of Mogao's Nine-Storey Building against ochre cliffs.
      for (const [x,h] of [[-14,25],[-7,35],[0,41],[8,37],[14,31]]) {
        add('roof',0xea9751,x,h/2,-5,9,h,14);
        add('block',0xb9602f,x,h*.24,-3,9,h*.48,13);
        for (const y of [6,14]) add('block',dark,x,y,3.5,3,4,1);
      }
      for (let i=0;i<9;i++) {
        const w=23-i*1.8,y=4*i,z=7-i*.85;
        add('block',red,0,y+2,z,w,4,7);
        add('block',dark,0,y+2,z+3.5,w*.66,2.8,1);
        add('block',gold,0,y+2,z+4,1,3,1);
        c.roof(0,y+4,z,w+6,12,2.7,0x714138);
      }
      break;
    case 'wuhan':
      for (let i=0;i<5;i++) {
        const w=24-i*2,y=i*8;
        add('block',red,0,y+4,0,w,8,w*.64);
        for (const s of [-1,0,1]) add('block',dark,s*w*.3,y+3,w*.32,w*.18,5,1);
        add('block',ivory,0,y+5,0,w+4,1.6,w*.7);
        c.roof(0,y+6,0,w*1.58,w,5,gold);
      }
      add('peak',gold,0,46,0,2,9);
      break;
    case 'zhengzhou':
      for (const [x,z,floors] of [[0,-6,6],[-12,2,4],[11,4,3]]) {
        add('block',dark,x,2,z,12,4,11);
        for (let i=0;i<floors;i++) {
          const w=10-i*.86,y=4+i*5;
          add('block',0xde9d56,x,y+2,z,w,4,w);
          add('block',dark,x,y+2,z+w/2,2,3,1);
          add('roof',blue,x,y+4.5,z,w+2,2.5,w+2);
        }
        add('peak',gold,x,6+floors*5,z,1.6,5);
      }
      break;
    case 'chongqing':
      lake();
      for (const [x,z,h] of [[-12,0,12],[0,-5,26],[12,0,19],[1,8,9]]) {
        for (const s of [-1,1]) add('block',dark,x+s*4,h/2,z+2,1.5,h,2);
        for (let y=h-3;y>5;y-=5) {
          add('block',red,x,y,z,12,5,7);
          for (const i of [-4,0,4]) add('block',gold,x+i,y,z+3.5,3,3,1);
          add('block',dark,x,y+2,z,13,1.3,10);
        }
        hall(x,h-1,z,11,blue,red);
        add('ball',0xff5520,x+5,h+3,z+4,1.6,2.5,1.6);
      }
      break;
    case 'changsha':
      hall(0,4,-6,21,jade,white);
      add('block',ivory,0,2,2,28,4,15);
      for (const s of [-1,1]) {
        add('post',dark,13*s,8,4,1.5,16);
        add('ball',s>0 ? 0xf2991f : 0xc7311e,13*s,17,4,7,8,7);
        add('ball',0xf45515,11*s,23,3,5,6,5);
        add('block',red,6*s,10,9,2,14,2);
      }
      c.roof(0,16,9,19,10,4,blue);
      add('block',dark,0,14,10,10,4,1);
      for (const x of [-3,-1,1,3]) add('block',gold,x,14,10.6,1,2,1);
      break;
    case 'fuzhou':
      // A lane between white houses with stepped firewalls.
      for (const s of [-1,1]) {
        const x=s*10;
        for (const z of [-6,6]) {
          const h=z<0 ? 15 : 9;
          add('block',white,x,h/2,z,12,h,11);
          add('block',dark,x,h*.35,z+5.5,4,h*.7,1);
          c.roof(x,h,z,14,13,4,blue);
          for (const dz of [-4,0,4]) {
            const wall=h+(dz===0 ? 7 : 3);
            add('block',ivory,x-s*6,wall/2,z+dz,2,wall,4);
            add('block',blue,x-s*6,wall,z+dz,3,1,4.4);
          }
        }
        for (const z of [-6,2,9]) add('ball',red,3*s,8,z,1.7,2.6,1.7);
      }
      break;
    case 'taiwan': {
      // Eight jade glass sections and a flared cornice on each tier.
      const glass=0x208684, light=0x8cddd0;
      add('block',jade,0,5,-2,13,10,12);
      for (let i=0;i<8;i++) {
        const y=11+i*4.2, w=11-i*.32;
        add('block',glass,0,y,-2,w,4.2,w);
        add('block',jade,0,y+1.55,-2,w+1.6,1,w+1.6);
        add('block',light,0,y+2,-2,w+2,.4,w+2);
        for (const s of [-1,1]) {
          add('block',light,s*w*.35,y,-2+w*.5,.48,3.2,.4);
          add('block',gold,s*(w*.5+.5),y+2.1,-2+w*.5,.8,1.2,.9,s*-.28);
        }
      }
      add('block',jade,0,44,-2,5,5,5);
      add('post',gold,0,49,-2,.72,7);
      add('ball',gold,0,52.8,-2,1.12);
      for (const s of [-1,1]) {
        add('block',blue,s*10,4,-3,6,8,9);
        add('block',gold,s*10,8,-3,6.5,1.4,9.5);
        add('block',dark,s*9,5,6,1.8,10,2,s*-.2);
        for (const [x,y,r] of [[8,10,4.5],[13,9,3.4],[11,13,3.3]]) {
          add('ball',y>10?0xffa7a3:0xe45066,s*x,y,6,r,r*.8,r);
        }
      }
      break;
    }
    case 'hongkong': {
      // Victoria Harbour. A red-sailed junk in front of the skyline.
      lake();
      for (const [x,h,w,color] of [[-12,19,5,0x448fa9],[-5,31,7,blue],[3,16,5,jade],[10,26,7,0x3e91ab]]) {
        add('block',color,x,h/2,-7,w,h,6);
        add('block',ivory,x,h,-7,w,.8,6);
        for (let y=4;y<h-1;y+=3) add('block',gold,x,y,-3.86,w-1,.65,.45);
      }
      for (const s of [-1,1]) {
        add('post',white,-5+s*2.5,33,-7,.38,6);
        for (const y of [9,19,27]) add('block',white,-5,y,-3.3,.72,10,1,s*.64);
      }
      add('ball',dark,0,4,6,15,3.8,4.6);
      add('block',gold,0,6,6,28,1,7);
      for (const [x,h,w] of [[-9,11,6],[0,19,10],[10,13,6]]) {
        add('post',dark,x,7+h*.5,6,.59,h+2);
        for(let i=0;i<4;i++) {
          const width=w*(1-i*.115), y=7+(i+.5)*h/4;
          add('block',i%2?red:0xeb4420,x-i*.25,y,7,width,h/4+.3,1.6,0,-.14);
          add('block',0x8d2518,x-i*.25,y+h/8,7,width+.6,.55,1.9,0,-.14);
        }
      }
      break;
    }
    case 'macau': {
      // The freestanding stone façade, with three archways and a stepped gable.
      const sandstone=0xe8b77d, trim=0xbc7944;
      for(let i=0;i<5;i++) add('block',i%2?0xe5c299:ivory,0,i+.5,5-i,32-i,1,18-i*2);
      for (const [level,w] of [30,29,21,12].entries()) {
        const y=5+level*7;
        add('block',sandstone,0,y+3,-3,w,7,4);
        add('block',trim,0,y+6,-3,w+1,1.5,5.5);
        add('block',ivory,0,y+7,-3,w+2,.94,6.5);
        for (const side of [-1,1]) {
          const x=side*(w/2-1);
          add('post',ivory,x,y+3,0,1.05,6);
          add('post',trim,x,y+6,0,1.3,.9);
          add('ball',gold,x,y+8,-3,1.05);
        }
        for (const x of level<2 ? [-9,0,9] : [0]) {
          add('block',dark,x,y+2,-.8,4,4,1);
          add('ball',dark,x,y+3.8,-.8,2,1.85,.6);
          for(const s of [-1,1]) add('post',ivory,x+2.9*s,y+2.9,0,.65,5.8);
        }
      }
      for (const s of [-1,1]) {
        add('block',trim,s*3.3,34,-3,8,1.5,6,-s*.43);
        add('ball',jade,13*s,6,7,4.2,4,4);
        for (let i=0;i<3;i++) add('ball',i===1?0xfb6d95:0xc51e58,s*(10+i*2.4),7+i%2*2,8,2.2);
      }
      add('block',dark,0,38,-3,.9,6,1);
      add('block',dark,0,39,-3,4,1,1);
      break;
    }
    case 'haikou':
      for (const [x,h,color] of [[-11,21,0xf68b4b],[0,26,0xffc747],[11,19,0x46b8aa]]) {
        add('block',color,x,h/2,-3,11,h,12);
        add('block',ivory,x,h-1,-3,11.5,2,15);
        add('block',white,x,10,4,11,2,9);
        for (const s of [-1,1]) {
          add('block',ivory,x+s*4.5,5,7,2,10,2);
          add('block',blue,x+s*2.4,14,3,2.8,5,1);
        }
      }
      add('post',dark,-10,13,11,1.2,26,1.2,-.13);
      for (let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        add('ball',i%2 ? jade : 0x69b633,-8+5*Math.cos(a),26,11-5*Math.sin(a),6.5,1.6,2.4,-.27,a);
      }
      break;
  }
}

// The game board, printed fallback and event catalogue share these sculptures.
export function carveTown(c:Towns,id:CityId,angle:number) {
  const small=isStation(id), r=small ? 15 : 23;
  c.add('post',0x673015,0,2,0,r,6,r-3);
  c.add('post',small ? jade : gold,0,6,0,r,3,r-3);
  c.add('post',ivory,0,8,0,r-2,2,r-5);
  c.base.y+=9;
  c.heading=angle;
  if (cityById(id).landmark === 'station') wayStation(c,id);
  else landmark(c,id);
  c.heading=0;
  c.base.y-=9;
}

export function scenery() {
  const c = new Towns();
  districts(c);
  const add = c.add.bind(c);
  for (const edge of EDGES) {
    const { point, count } = track(edge.from, edge.to);
    const bridge = edge.from === 'haikou' || edge.to === 'haikou' ||
      edge.from === 'yantai' || edge.to === 'yantai' ||
      edge.to === 'taiwan' || edge.to === 'hongkong' || edge.to === 'macau';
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
    carveTown(c,city.id,city.x > 690 ? -.31 : .28);
  }
  for (const [x,y] of [[895,436],[820,564],[824,640],[846,319]]) {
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
