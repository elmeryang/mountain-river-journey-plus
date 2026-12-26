import {
  BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial,
  BackSide, MeshBasicMaterial, SRGBColorSpace, Texture,
} from 'three';
import type { PieceId } from '../game/types';
import { Carving } from './models';

// Coordinates on the original 1536 × 1024 sheet. Stop above its photographed
// plinth so that the feet sit on the turned jade pedestal in the world.
type Form = [x:number, y:number, rx:number, ry:number, depth:number];
const forms: Record<PieceId, { center:number; top:number; floor:number; volumes:Form[] }> = {
  terracotta: { center:288, top:0, floor:411, volumes:[
    [2,121,91,84,9], [-14,46,53,47,4], [-1,274,105,119,9], [32,130,49,45,11],
    [-60,276,34,70,10], [90,262,31,63,10], [-43,383,39,35,7], [72,381,36,32,6],
  ] },
  panda: { center:765, top:0, floor:414, volumes:[
    [-9,145,135,107,11],[8,308,166,120,10],[42,144,60,49,14],
    [-68,363,67,60,12],[113,354,59,58,11],[-54,262,95,55,12],[104,262,50,53,12],
  ] },
  bronze: { center:1249, top:0, floor:407, volumes:[
    [0,107,120,116,8],[0,286,71,117,7],[-104,238,58,52,11],[108,237,57,52,11],
    [5,163,29,67,11],[0,304,42,105,8],
  ] },
  koi: { center:289, top:506, floor:404, volumes:[
    [51,61,67,63,6],[-6,99,91,68,7],[-60,164,55,87,6],
    [-58,227,37,74,4],[-54,317,74,71,5],[-1,368,92,49,7],
  ] },
  crane: { center:757, top:506, floor:400, volumes:[
    [35,31,48,30,3],[-14,176,110,72,8],[-45,194,114,77,9],[-78,257,51,64,5],
    [63,134,34,50,4],
  ] },
  lion: { center:1240, top:506, floor:410, volumes:[
    [36,139,153,125,11],[-15,299,149,100,10],[-10,116,59,60,14],
    [116,110,44,50,12],[71,178,93,49,14],[1,359,57,51,10],[116,369,40,44,9],
  ] },
};

export type Sculptures = { map: Texture; mask: Uint8ClampedArray };
export function sculptures(image: HTMLImageElement): Sculptures {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image,0,0,384,256);
  const map = new Texture(image);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return { map, mask:ctx.getImageData(0,0,384,256).data };
}

// Model two curved surfaces, joined at the contour. The distance to the
// silhouette rounds the profile of thin parts (feathers, leaves, antlers).
// Intersecting ellipsoids shape each face and body under its enamel artwork.
export function reliefMesh(id: PieceId, mask: Uint8ClampedArray) {
  const {center,top,floor,volumes} = forms[id];
  const cols = 111, rows = 106;
  const count = cols*rows;
  const rim = new Float32Array(count);
  for (let i=0; i<count; i++) {
    const x = i%cols - 55, y = Math.floor(i/cols);
    const a = Math.floor(center/4)+x, b = Math.floor(top/4)+y;
    const sole = floor - Math.max(0, Math.abs(x)-12)*.73;
    if (y*4 <= sole && mask[(b*384+a)*4+3]! > 105) {
      rim[i] = Math.min(24, (rim[i-1] ?? 0)+1, (rim[i-cols] ?? 0)+1);
    }
  }
  for (let i=count-1; i>=0; i--) {
    rim[i] = Math.min(rim[i], (rim[i+1] ?? 0)+1, (rim[i+cols] ?? 0)+1);
  }

  const positions = new Float32Array(6*count);
  const uv = new Float32Array(4*count);
  const indices:number[] = [];
  for (let i=0; i<count; i++) {
    const x = (i%cols-55)*4, y = Math.floor(i/cols)*4;
    let depth = 0;
    if (rim[i]) {
      let shell = 0;
      for (const [cx,cy,rx,ry,d] of volumes) {
        const r2 = ((x-cx)/rx)**2 + ((y-cy)/ry)**2;
        shell = Math.max(shell, d * Math.sqrt(Math.max(0,1-r2)));
      }
      depth = Math.min(2.6 + .84*shell, 2.55*Math.sqrt(Math.max(0,rim[i]-1)));
    }
    for (const back of [false,true]) {
      const n = back ? i+count : i;
      const z = back ? -depth*.84 : depth;
      // Compensate for the camera elevation of the painted reference.
      const h = (floor-y)*.109 + 5.5 + z*.55;
      positions.set([x*.093, Math.max(4,h), z],3*n);
      uv.set([(center+x)/1536,1-(top+y)/1024],2*n);
    }
    if (!rim[i] || i%cols === cols-1 || i+cols >= count) continue;
    const j = i+cols;
    if (rim[j] && rim[i+1]) indices.push(i,j,i+1, count+i+1,count+j,count+i);
    if (rim[j] && rim[j+1] && rim[i+1]) indices.push(i+1,j,j+1, count+j+1,count+j,count+i+1);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position',new Float32BufferAttribute(positions,3));
  shape.setAttribute('uv',new Float32BufferAttribute(uv,2));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

function pedestal() {
  const c = new Carving();
  c.add('post',0x6e4124,0,.55,0,13.65,1.1);
  c.add('post',0xf1c875,0,1.3,0,13.9,.9);
  c.add('post',0x236353,0,3.25,0,13.25,3.3);
  c.add('post',0xe3b358,0,5,0,13.3,.85);
  c.add('post',0x688572,0,5.5,0,12.2,.35);
  for (let j=0; j<8; j++) {
    c.heading = (j+.5)*Math.PI/4;
    c.add('ball',0xe7bb6b,0,3.45,13.25,1.16,.96,.32);
    c.add('ball',0x9a652d,0,3.45,13.5,.5,.5,.13);
    for (const sign of [-1,1]) c.add('ball',0xe4b160,sign*1.49,3.06,13.16,1,.51,.25,sign*.32);
  }
  return c.build();
}

export function traveler(id:PieceId, sheet:Sculptures) {
  const root = new Group();
  const body = new Mesh(reliefMesh(id,sheet.mask), new MeshStandardMaterial({
    map:sheet.map, emissiveMap:sheet.map, emissive:0xffffff, emissiveIntensity:.64,
    color:0x9e968e, roughness:.5, alphaTest:.38,
  }));
  // A cream rim on the far side of the active relief remains legible
  // against both dark roofs and pale terrain, even when pieces share a city.
  const rim = new Mesh(body.geometry,new MeshBasicMaterial({color:0xfff5bf,side:BackSide}));
  rim.scale.set(1.14,1.09,1.08);
  rim.position.y=-2.25;
  rim.visible=false;
  body.add(rim);
  body.castShadow = true;
  body.position.z = 4;
  root.add(pedestal(),body);
  return { root, emphasize(active:boolean) {
    rim.visible=active;
    body.material.emissiveIntensity=active ? .78 : .40;
  }, pose(stride:number, lift:number, turn:number, idle=0) {
    root.rotation.z = -.052*stride;
    body.rotation.y = .18*turn + .032*idle;
    body.rotation.z = -.024*stride + .012*idle;
    body.position.y = .22*idle;
    root.position.y += lift*.75;
  } };
}
