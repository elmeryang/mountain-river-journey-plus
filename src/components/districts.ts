import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh,
  Matrix4, MeshStandardMaterial, Vector3 } from 'three';
import { Carving } from './models';
import { CITIES } from '../data/cities';
import { ground } from './terrain';

const gold = 0xfbb836, scarlet = 0xb52e16, ecru = 0xffedc4, timber = 0x522418;
const jade = 0x14665f, slate = 0x264767, stone = 0xb9ad8e;

// A swept ridge and four curved skirts. Strips of lighter tiles follow
// the slope, with a dark fascia below the upturned corners.
function tiledRoof() {
  const vertices: number[] = [], shades: number[] = [];
  const corners = [[-1,1],[1,1],[1,-1],[-1,-1]];
  for (let face = 0; face < 4; face++) {
    const [x0,z0] = corners[face]!, [x1,z1] = corners[(face+1)%4]!;
    const point = (u: number, t: number) => {
      const v = Math.min(t, 1);
      const x = x0 + u*(x1-x0), z = z0 + u*(z1-z0);
      const y = (1-v)**2 + .34*(x*z)**4*v*v + .09*x**4 - (t > 1 ? .17 : 0);
      return [x*(.46 + .54*v)*.5, y, z*v*.5];
    };
    const tiles = face%2 ? 8 : 16;
    for (let i = 0; i < tiles; i++) {
      for (let j = 0; j <= 4; j++) {
        const light = j === 4 ? .31 : i%2 ? 1 : .81;
        for (const k of [0,2,1,1,2,3]) {
          vertices.push(...point((i+k%2)/tiles, (j+Math.floor(k/2))/4));
          shades.push(light, light, light);
        }
      }
    }
  }
  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  mesh.setAttribute('color', new Float32BufferAttribute(shades, 3));
  mesh.computeVertexNormals();
  return mesh;
}

export class Towns extends Carving {
  private roofs: { matrix: Matrix4; tile: Color }[] = [];

  roof(x: number, y: number, z: number, w: number, d: number, h: number, color: number) {
    const rotation = new Matrix4().makeRotationY(this.heading);
    const center = new Vector3(x, y, z).applyMatrix4(rotation).add(this.base);
    const matrix = rotation.scale(new Vector3(w,h,d)).setPosition(center);
    this.roofs.push({ matrix,tile:new Color(color) });
    this.add('block',gold,x,y+h,z,w*.54,.9,1.3);
    for (const side of [-1,1]) {
      this.add('block',gold,x+side*w*.27,y+h+.32,z,1.6,.85,1.2,side*.64);
    }
  }

  override build() {
    const group = super.build();
    const roof = new InstancedMesh(tiledRoof(),
      new MeshStandardMaterial({side:DoubleSide, roughness:.55, vertexColors:true}), this.roofs.length);
    this.roofs.forEach(({matrix,tile}, i) => {
      roof.setMatrixAt(i,matrix);
      roof.setColorAt(i,tile);
    });
    roof.castShadow = roof.receiveShadow = true;
    group.add(roof);
    return group;
  }

  hall(x: number, y: number, z: number, w: number, tile: number, wall = scarlet) {
    const h = Math.min(10,w*.52), d = w*.52;
    this.add('block',wall,x,y+h*.5,z,w,h,d);
    this.add('block',ecru,x,y+.9,z,w*1.09,1.8,d+2);
    this.add('block',timber,x,y+h,z,w*1.22,1.4,d+2);
    this.add('block',tile === gold ? jade : scarlet,x,y+h-.9,z,w*1.08,1.4,d+1.6);
    for (const i of [-1,0,1]) {
      this.add('block',timber,x+i*w*.28,y+h*.45,z+d*.51,w*.18,h*.68,.6);
      this.add('block',gold,x+i*w*.28,y+h*.59,z+d*.54,w*.125,h*.28,.65);
    }
    for (const i of [-1.5,-.5,.5,1.5]) {
      this.add('block',wall === scarlet ? 0xf45624 : scarlet,x+i*w*.28,y+h*.52,z+d*.59,1,h,1);
    }
    this.roof(x,y+h+1,z,w*1.56,d*1.68,Math.min(7,w*.32),tile);
  }
}

function ramparts(c: Towns) {
  const path = [[540,226],[553,231],[570,226],[600,220],[611,210],[621,210],
    [631,191],[652,197],[673,186],[692,190],[714,168],[736,162],[752,140]];
  for (let i = 0; i < path.length; i++) {
    const [x,y] = path[i]!;
    c.base = ground(x,y);
    const next = path[i+1];
    // Leave a pass through the wall for the Zhangjiakou–Shijiazhuang track.
    if (next && i !== 2) {
      const span = ground(next[0],next[1]).sub(c.base);
      const length = Math.hypot(span.x,span.z);
      c.heading = Math.atan2(-span.z,span.x);
      c.add('block',0x887e61,length*.5,3,0,length+2,10,7);
      c.add('block',stone,length*.5,8,0,length+1,1,7.5);
      for (const side of [-1,1]) {
        c.add('block',0x8c8a78,length*.5,9,side*3,length+1,1.5,1.6);
        for (let j=1; j<length; j+=4.5) c.add('block',stone,j,10,side*3,2.4,2,1.6);
      }
    }
    if (i%3 === 0 || i === 2 || i === 7) {
      c.heading = -.27;
      c.add('block',stone,0,7,0,13,16,12);
      c.add('block',ecru,0,14,0,14,1.2,13);
      for (const j of [-1,0,1]) c.add('block',timber,4*j,11,6,1.8,3,1);
      c.roof(0,16,0,18,16,6,slate);
    }
  }
}

const crowded = (x: number, y: number, gap: number) =>
  CITIES.some(city => Math.hypot(city.x-x,city.y-y) < gap);

function court(c: Towns, x: number, y: number, tile: number, heading: number) {
  if (crowded(x,y,41)) return;
  c.base = ground(x,y);
  c.heading = heading;
  c.add('block',0x928464,0,.2,0,41,3,31);
  c.add('block',0xedd398,0,1.9,0,39,.7,30);
  c.add('block',0xffedc8,0,2.4,3,6,.5,26);
  c.hall(0,2,-7,17,tile);
  for (const side of [-1,1]) {
    c.add('block',scarlet,19*side,4,0,1.7,5,29);
    c.add('block',tile,19*side,7,0,2.6,1.6,30);
    c.add('block',scarlet,12*side,4,14,15,5,2);
    c.add('block',tile,12*side,7,14,15,1,3);
    c.hall(14*side,2,2,8,tile);
    c.add('post',scarlet,side*5,6.5,14,1,9);
    c.add('ball',0xff4b21,side*6.4,8.3,15,1.35,1.8,1.35);
    c.add('post',gold,side*6.4,6,15,.45,1.7);
  }
  c.roof(0,11,14,17,7,4,tile);
}

function maple(c: Towns,x:number,y:number,orange:boolean) {
  c.base = ground(x,y);
  c.add('post',timber,0,4,0,1,9);
  c.add('ball',orange ? 0xb63513 : 0x116655,0,9,0,6,5,5);
  c.add('ball',orange ? 0xe95616 : 0x41963a,-3,11,0,5,5,4);
  c.add('ball',orange ? 0xff9934 : 0x89bf42,1,14,-1,4.6,4,4.5);
}

function harbor(c: Towns,x:number,y:number,heading:number) {
  c.base = ground(x,y);
  c.heading = heading;
  for (let i=0; i<10; i++) {
    c.add('block',i%2 ? 0xa55327 : 0xb86830,i*3,1,0,2.8,2.3,9);
    if (i%3 === 0) {
      for (const side of [-1,1]) {
        c.add('post',timber,i*3,-10,4*side,.85,30);
        c.add('post',ecru,i*3,4.5,4*side,1,1);
      }
    }
  }
  c.add('block',gold,24,4,0,3.5,3.5,4);
  c.add('block',scarlet,19,4,-2,4,4,4);
}

export function districts(c: Towns) {
  ramparts(c);
  court(c,356,166,slate,-.37);
  court(c,403,317,jade,.28);
  court(c,264,150,0x2887a8,-.17);
  court(c,881,181,scarlet,.19);
  for (const [x,y,tile] of [
    [313,196,0xb34f29],[418,246,scarlet],[232,231,0x3e8d9f],[242,321,slate],
    [225,449,scarlet],[376,374,jade],[391,442,slate],[500,451,jade],
    [507,351,slate],[576,373,slate],[673,464,jade],
    [637,130,slate],[492,533,scarlet],[557,546,jade],[739,206,gold],
    [789,146,0x4a83a9],[828,74,0x3788aa],[577,502,jade],
  ]) {
    c.base = ground(x,y);
    if (crowded(x,y,32)) continue;
    c.heading = x%2 ? .42 : -.29;
    c.hall(-4,0,-3,10,tile,ecru);
    c.hall(6,0,5,7,tile,ecru);
    maple(c,x-9,y+5,x%3 === 0);
  }
  for (const [x,y] of [[581,250],[613,222],[757,316],[711,195],[841,204],[879,133],[653,161],
    [467,242],[413,423],[432,527],[512,384],[566,360],[679,435],[272,369],[169,235],[298,354]]) {
    if (crowded(x,y,25)) continue;
    maple(c,x,y,true);
    maple(c,x+8,y+5,false);
  }
  harbor(c,793,286,.22);
  harbor(c,761,410,-.32);
  harbor(c,716,507,.38);
  harbor(c,581,607,2.97);
  c.heading = 0;
}
