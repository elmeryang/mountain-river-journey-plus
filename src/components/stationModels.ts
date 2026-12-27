import type { CityId } from '../game/types';
import type { Towns } from './districts';

const gold = 0xffb632, red = 0xc43920, jade = 0x116858, blue = 0x265270;
const white = 0xfffdf2, cream = 0xffe6ad, wood = 0x743322, ink = 0x2e2123;
const water = 0x29bace, grass = 0x7eb643, sand = 0xe39243, slate = 0x657576;

// Each little relief fits on a 15-unit plinth. Use the existing instanced
// shapes throughout so the entire collection shares the town draw calls.
export function wayStation(c: Towns, id: CityId) {
  const add = c.add.bind(c);
  const pool = (color = water) => add('post',color,0,.8,0,12,1.6,9);
  const snow = (x:number,z:number,r:number,h:number) => {
    add('peak',blue,x,h/2,z,r,h);
    add('peak',white,x,h*.8,z,r*.45,h*.42);
  };
  const hoop = (x:number,y:number,z:number,r:number,width:number,color:number) => {
    for (let i=0; i<16; i++) {
      const a=i*Math.PI/8;
      add('block',color,x+r*Math.cos(a),y+r*Math.sin(a),z,width,.43*(r+width/2),2.6,a);
    }
  };

  switch (id) {
    case 'shijiazhuang': // Zhaozhou Bridge with open spandrels.
      pool();
      for (let i=-6;i<=6;i++) {
        const x=i*1.85, y=9-.05*x*x;
        add('block',cream,x,y,0,2.6,2.4,8,-Math.atan(.1*x));
        add('block',slate,x,11-.012*x*x,0,2,1.8,8.4,-.024*x);
        if (i%2===0) for (const z of [-3.6,3.6]) {
          add('post',cream,x,12.8-.012*x*x,z,.65,3);
          add('ball',white,x,14.3-.012*x*x,z,.85);
        }
      }
      for (const s of [-1,1]) {
        add('block',slate,s*10.8,3,0,3.3,6,9);
        add('block',cream,s*8,8,0,1.6,4,8);
        for (const z of [-3.6,3.6]) add('block',cream,s*5.7,13,z,12,1,1,-s*.14);
      }
      break;
    case 'taiyuan': // Twin pagodas.
      add('block',slate,0,1,0,22,2,11);
      for (const s of [-1,1]) {
        const x=5.8*s, z=-2*s;
        for (let i=0;i<6;i++) {
          const y=3.4+i*3.2, r=4.1-i*.39;
          add('post',sand,x,y,z,r,3.2);
          add('post',wood,x,y+1.3,z,r+1,.9);
          add('block',ink,x,y-.2,z+r,1.3,1.9,.4);
        }
        add('peak',jade,x,22,z,3.4,4);
        add('ball',gold,x,24,z,1.1);
      }
      break;
    case 'jinan': // Three bubbling springs below a pavilion.
      pool(0x158f98);
      c.hall(-3,2,-5,12,jade,white);
      for (const [x,z,h] of [[-7,4,7],[0,5,11],[7,3,8]]) {
        add('ball',water,x,3,z,4.5,2.4,3.8);
        add('ball',0x80ebff,x,2+h*.4,z,2.7,h*.57,2.6);
        add('ball',white,x,h+1,z,2.2,1.5,2);
        add('ball',white,x+1,h+4,z,1.1);
      }
      add('block',wood,9,8,-4,2,15,2);
      for (const x of [5,9,12]) add('ball',grass,x,15,-4,2.4,5,3);
      break;
    case 'hefei': // A model atom on Science Island.
      pool();
      add('post',jade,0,2,0,9,3,7);
      add('post',gold,0,4,0,6,1);
      add('post',slate,0,8,0,1.5,8);
      add('ball',0xff6426,0,14,0,4.6);
      for (const tilt of [-.95,0,.95]) {
        for (let i=0;i<24;i++) {
          const a=i*Math.PI/12, u=11*Math.cos(a), v=4*Math.sin(a);
          const x=u*Math.cos(tilt)-v*Math.sin(tilt);
          const y=u*Math.sin(tilt)+v*Math.cos(tilt);
          const r=tilt+Math.atan2(4*Math.cos(a),-11*Math.sin(a));
          add('block',blue,x,14+y,3*tilt,3.1,1,1,r);
          if (i===(tilt<0 ? 12 : 0)) add('ball',gold,x,14+y,3*tilt,2);
        }
      }
      break;
    case 'xining': // White stupas with gold finials.
      add('block',red,0,2,0,22,4,11);
      add('block',gold,0,4,0,23,1,12);
      for (const x of [-7,0,7]) {
        const s=x===0 ? 1 : .7, z=x===0 ? -2 : 2;
        add('block',white,x,4+2*s,z,8*s,4*s,8*s);
        add('post',red,x,4+4*s,z,4.5*s,1.5*s);
        add('ball',white,x,4+8*s,z,4.6*s,5*s,4.6*s);
        add('block',blue,x,4+8*s,z+4.4*s,2.5*s,3*s,.7);
        add('peak',gold,x,4+15*s,z,3*s,9*s);
        add('post',red,x,4+18*s,z,2.5*s,1);
        add('ball',gold,x,4+20*s,z,1.4*s);
      }
      break;
    case 'hami': // A striped melon and a honey-coloured cut face.
      add('ball',0xecab32,-3,9,-2,9,9.5,7.5);
      for (const s of [-1,1]) {
        add('ball',grass,-3+s*4,9,-2,3,9.4,6.7,s*.12);
      }
      add('block',wood,-3,19,-2,1.6,4,1.6,-.35);
      add('ball',jade,1,20,-2,4,1,2,.3);
      for (const [z,r,color] of [[4,7,jade],[5,6.4,cream],[5.8,5.6,0xff8832],[6.6,2.6,cream]]) {
        add('post',color,5,7,z,r,1.6,r,Math.PI/2,Math.PI/2);
      }
      for (const x of [4,6]) add('block',wood,x,7,7.55,.7,2,.5,.4);
      break;
    case 'korla':
      add('ball',0xe8be2a,-1,7,0,8.5,7.5,7);
      add('ball',0xf7cf38,-1,12,0,5,6.5,5);
      add('block',wood,0,19,0,1.6,6,1.6,-.45);
      add('ball',jade,5,20,0,5.8,1.6,3.2,.42);
      add('ball',0xe3762d,-5,8,4.3,3.6,3,1.7);
      break;
    case 'zhangye': // Bands follow the tilted layers of the Danxia hills.
      for (const [x,z,h,r] of [[-6,-3,17,.3],[3,-3,23,-.26],[2,4,12,.19]]) {
        [red,sand,cream,0xc34938,gold,0x933a3a].forEach((color,i)=>{
          const y=(i+.5)*h/6;
          const w=12-i*1.35;
          add('block',color,x-(y-h/2)*Math.sin(r),y,z,w,h/6+.8,w*.72,r);
        });
      }
      break;
    case 'chamdo': // Twin valleys and a suspension footbridge.
      pool();
      for (const s of [-1,1]) {
        add('peak',jade,s*7,6,-4,6,14);
        add('block',red,s*8,10,2,2.8,19,3);
        add('block',gold,s*8,20,2,4,2,4);
        add('block',cream,s*4,14,2,12,1,1,s*.8);
        add('block',cream,s*4,11,2,.8,6,1);
      }
      add('block',wood,0,7,2,25,2,6);
      add('block',gold,0,7,5,25,1,1);
      break;
    case 'nyingchi':
      snow(5,-3,7,21);
      add('block',wood,-4,7,1,3,14,3,-.18);
      add('block',wood,-5,11,1,13,2,2,-.5);
      for (const [x,y,z,r] of [[-8,14,0,5],[-3,17,1,5],[1,13,3,5],[-5,13,5,4]]) {
        add('ball',y>13 ? 0xffa8bc : 0xe74e83,x,y,z,r,r*.8,r);
      }
      break;
    case 'lijiang':
      pool();
      c.hall(5,1,-4,10,blue,white);
      hoop(-3,10,3,8.6,2,wood);
      for (let i=0; i<6; i++) add('block',sand,-3,10,3,17,1.2,1.5,i*Math.PI/6);
      add('post',gold,-3,10,4,2.2,3,2.2,Math.PI/2,Math.PI/2);
      break;
    case 'xichang':
      add('block',slate,0,1,0,19,2,10);
      add('post',white,0,10,0,3.8,18);
      add('post',red,0,15,0,4,3);
      add('peak',red,0,22,0,4,7);
      for (const s of [-1,1]) {
        add('post',blue,s*5,7,0,2,12);
        add('peak',cream,s*5,15,0,2.2,5);
        add('block',red,s*7,5,0,3,7,2,s*.36);
      }
      break;
    case 'guiyang': // Jiaxiu Tower above the water.
      pool();
      for (const x of [-8,-3,3,8]) add('block',slate,x,3.5,1,2.1,6,7);
      add('block',cream,0,6,1,24,2,9);
      add('post',red,0,11,0,5,10);
      for (const y of [11,16]) c.roof(0,y,0,24-y*.5,14,4,jade);
      add('post',gold,0,21,0,1.2,4);
      break;
    case 'nanning': // Bronze drum and red kapok.
      for (const [y,h,r,color] of [[2,4,9,jade],[6,6,7,0x944826],[10,4,9,jade],[12,2,10,gold]]) {
        add('post',color,0,y,0,r,h);
      }
      for (let i=0;i<10;i++) {
        const a=i*Math.PI/5;
        add('block',gold,7*Math.sin(a),6,7*Math.cos(a),2,2,1,.8,a);
      }
      for (let i=0;i<5;i++) {
        const a=i*2*Math.PI/5;
        add('ball',0xe6431d,5*Math.sin(a),15,5*Math.cos(a),3.8,3,6,0,a);
      }
      add('ball',gold,0,17,0,3.6,3,3.6);
      break;
    case 'nanchang':
      add('block',cream,0,2,0,19,4,12);
      for (const i of [0,1,2]) {
        add('block',red,0,6+i*6,0,16-i*3,6,9-i);
        for (const s of [-1,0,1]) add('block',gold,s*(5-i),6+i*6,4.6-i*.5,2,3,.8);
        c.roof(0,8+i*6,0,25-i*4,14-i,4,blue);
      }
      break;
    case 'yantai':
      pool();
      add('post',white,0,8,0,5,13);
      add('post',red,0,8,0,5.2,4);
      add('post',ink,0,15,0,6.5,2);
      add('post',gold,0,18,0,4,5);
      add('peak',red,0,23,0,6,6);
      for (const x of [-3,3]) add('block',ink,x,18,2.8,1,5,1);
      break;
    case 'yining': // Blue-painted courtyard doorway framed by lavender.
      add('block',0x2886ca,0,9,-2,18,18,6);
      add('block',0x134883,0,7,1,9,14,1);
      add('post',0x134883,0,14,1,4.5,1,4.5,Math.PI/2,Math.PI/2);
      add('block',cream,0,19,-2,21,2,8);
      for (const s of [-1,1]) {
        add('block',cream,s*6,10,1,1,16,1);
        add('block',gold,s*1.5,7,2,1,2,.8);
        add('post',red,s*8,2,5,3,4);
        for (const i of [-1,0,1]) add('peak',0x8746c8,s*8+i*1.6,7,5,1.5,9,1.5,-i*.23);
      }
      break;
    case 'kashgar':
      add('block',0xf7b842,0,7,0,16,14,11);
      add('ball',jade,0,14,0,6,5,5);
      add('peak',gold,0,20,0,1.4,5);
      add('block',wood,0,5,5.5,7,10,1);
      add('post',wood,0,10,5.5,3.5,1,3.5,Math.PI/2,Math.PI/2);
      for (const s of [-1,1]) {
        add('post',sand,s*9,9,2,2.8,18);
        add('post',cream,s*9,16,2,3.3,2);
        add('peak',jade,s*9,20,2,3.4,6);
      }
      break;
    case 'hotan': // A pierced jade disc on a lacquered stand.
      add('block',wood,0,1,0,18,2,8);
      add('block',gold,0,2.3,0,16,.8,7);
      for (const s of [-1,1]) add('block',red,s*5.5,5,0,3,6,5,-s*.4);
      hoop(0,14,0,7.6,6,0x20ae86);
      hoop(0,14,1,5,.9,gold);
      for (const s of [-1,1]) {
        add('block',cream,s*8,14,1.4,2,2,.5,.785);
        add('block',cream,0,14+s*8,1.4,2,2,.5,.785);
      }
      break;
    case 'shigatse':
      add('block',white,0,6,0,18,12,11);
      add('block',red,0,11,0,18,3,11);
      add('block',cream,-2,15,-1,10,6,8);
      add('roof',gold,-2,19,-1,11,4,9);
      for (const i of [-2,-1,0,1,2]) {
        add('block',ink,i*3.5,5,5.5,2.2,3.4,.9);
        if (Math.abs(i)<2) add('block',red,-2+i*3.5,15,3,1.8,3,1);
      }
      break;
    case 'xiamen': // Gulangyu villa and piano keys.
      add('block',0xeeb267,0,7,-3,18,14,9);
      add('roof',red,0,16,-3,17,7,11);
      add('block',cream,-5,15,-4,5,11,5);
      add('roof',red,-5,21,-4,5.5,5,5.5);
      for (const x of [-6,-2,2,6]) add('block',jade,x,10,1.7,2.5,5,.8);
      add('block',ink,0,2,5,21,4,7);
      for (let i=-3;i<=3;i++) {
        add('block',white,i*2.8,4.5,5,2.5,1.2,6);
        if (i!==-1 && i!==3) add('block',ink,i*2.8+1.4,5.5,4,1.5,1.4,3.8);
      }
      break;
    case 'zhangjiakou': // A ski jump with the circular observation deck at its lip.
      add('peak',jade,2,7,-3,9,16);
      add('post',blue,-7,10,0,3,20);
      add('post',red,-7,21,0,6,3,5);
      add('post',white,-7,23,0,6.2,1,5.2);
      for (const [x,y,w,a] of [[-2,13,19,-1],[6.5,5.8,8,.18]]) {
        add('block',water,x,y,2,w,3,6,a);
        add('block',white,x,y+1.6,2,w,1.5,6.4,a);
      }
      break;
    case 'hohhot':
      add('block',0x966443,0,2,0,17,4,13);
      for (let i=0;i<5;i++) {
        add('post',white,0,5+i*3,0,7-i*.77,3);
        add('post',i===4 ? gold : blue,0,6+i*3,0,8-i*.77,1);
        add('block',ink,0,5+i*3,7-i*.77,1.4,1.4,.5);
      }
      add('peak',gold,0,22,0,4,7);
      break;
    case 'yinchuan': // Stepped earthen mounds beneath the Helan Mountains.
      pool(grass);
      for (const [x,z,h] of [[-4,-2,22],[6,3,13]]) {
        for (let i=0;i<5;i++) {
          const r=8-i*1.23;
          add('post',i%2 ? sand : 0xe5b56e,x,h*(i+.5)/5,z,r,h/5,r*.83);
        }
      }
      break;
    case 'qiqihar': // Red-crowned crane among reeds.
      pool();
      for (const x of [-6,-1]) add('block',ink,x,6,0,1,11,1);
      add('ball',white,-3,12,0,8,4,4);
      add('ball',ink,-6,12,3,6,2.7,1.8,.2);
      add('post',ink,4,17,0,1.7,11,1.7,-.21);
      add('ball',white,5,22,0,3,2.6,2.5);
      add('post',red,5,24,0,2,.95);
      add('peak',gold,10,22,0,1.4,6,1.4,-Math.PI/2);
      for (const i of [-1,0,1]) add('peak',grass,-8+i*2,5,5,1.6,11+i*2,1.6,i*.24);
      break;
    case 'hulunbuir':
      pool(grass);
      add('post',cream,0,6,0,10,9);
      add('post',red,0,9,0,10.2,1.5);
      add('ball',white,0,10,0,10,6,10);
      add('post',blue,0,15,0,5,2);
      add('ball',gold,0,17,0,2);
      add('block',red,0,5,9.7,6,8,1);
      add('block',wood,0,5,10.2,4,7,1);
      break;
    case 'changchun':
      for (const s of [-1,1]) {
        add('block',slate,0,1,3*s,23,2,1.7);
        add('post',ink,6*s,3,0,2.4,9,2.4,Math.PI/2,Math.PI/2);
        add('block',ink,3*s,18,0,1.1,9,1.2,s*.83);
      }
      add('block',jade,0,8,0,21,10,10);
      add('block',cream,0,12,0,21.4,6,10.4);
      add('block',red,0,8,0,21.6,1.2,10.6);
      add('block',blue,0,15,0,22,1.8,11);
      add('block',gold,0,21,0,10,1,1);
      for (let i=-2;i<=2;i++) add('block',blue,i*4,12,5.3,3,4,.8);
      add('block',blue,10.8,12,0,.6,4,8);
      add('block',gold,10.8,7,0,.6,2.7,2.7);
      break;
    case 'hanzhong':
      c.hall(-3,4,-4,12,slate,white);
      add('block',jade,-3,2,-4,15,4,9);
      for (let i=0;i<3;i++) {
        add('block',grass,0,3-i,i*3.2+1,20,5-i,4,0,.12);
        add('block',i===1 ? gold : 0xffe230,0,5-i*1.4,i*3.2+1,20,2,3.4,0,.12);
      }
      add('peak',jade,8,9,-3,4,19);
      break;
    case 'yichang':
      pool();
      for (const x of [-10,-6,-2,2,6,10]) {
        add('block',slate,x,9,0,3.8,16,6);
        add('block',cream,x,12,3,1.4,13,2);
        add('block',white,x,5.5,3.2,2.6,8,1.2);
        add('block',water,x,1.8,5,3,1.2,6);
      }
      add('block',red,0,18,0,24,2,6.5);
      add('block',gold,-4,20,0,9,2,4);
      break;
  }
}
