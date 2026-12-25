import {
  BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial,
  Object3D, SphereGeometry, Vector3, type BufferGeometry,
} from 'three';
import type { PieceId } from '../game/types';

const primitives = {
  ball: () => new SphereGeometry(1, 20, 14),
  block: () => new BoxGeometry(),
  post: () => new CylinderGeometry(1, 1, 1, 32),
  peak: () => new CylinderGeometry(.025, 1, 1, 7),
  roof: () => new CylinderGeometry(.35, 1, 1, 4).rotateY(Math.PI / 4),
};

// Batch the pieces of a carving by primitive so a forest or a town costs
// only a handful of draw calls. Positions and dimensions are local to base.
export class Carving {
  base = new Vector3();
  heading = 0;
  private batches = new Map<keyof typeof primitives, { color: number | string; object: Object3D }[]>();

  add(shape: keyof typeof primitives, color: number | string, x: number, y: number, z: number,
    w: number, h = w, d = w, roll = 0, yaw = 0) {
    const object = new Object3D();
    const sin = Math.sin(this.heading), cos = Math.cos(this.heading);
    object.position.set(x*cos + z*sin, y, z*cos - x*sin).add(this.base);
    object.scale.set(w, h, d);
    object.rotation.set(0, yaw + this.heading, roll);
    object.updateMatrix();
    const batch = this.batches.get(shape) ?? [];
    batch.push({ color, object });
    this.batches.set(shape, batch);
  }

  build() {
    const group = new Group();
    const material = new MeshStandardMaterial({ roughness: .67 });
    for (const [key, entries] of this.batches) {
      const mesh = new InstancedMesh(primitives[key](), material, entries.length);
      entries.forEach(({ color, object }, i) => {
        mesh.setColorAt(i, new Color(color));
        mesh.setMatrixAt(i, object.matrix);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

export function release(root: Object3D) {
  const geometry = new Set<BufferGeometry>();
  const materials = new Set<MeshStandardMaterial>();
  root.traverse(node => {
    if (node instanceof InstancedMesh) node.dispose();
    if (node instanceof Mesh) {
      geometry.add(node.geometry);
      materials.add(node.material);
    }
  });
  geometry.forEach(item => item.dispose());
  materials.forEach(item => item.dispose());
}

const ink = 0x23192b, cream = 0xfff6dc, red = 0xdf2919, gold = 0xffbb24, jade = 0x117367;
const colors = { panda: ink, terracotta: 0x8b3920, bronze: jade, lion: red, koi: 0xf04b18, crane: cream };

export function traveler(id: PieceId) {
  const root = new Group(), torso = new Group();
  const head = new Carving();
  const body = new Carving();
  const base = new Carving();
  const tint = colors[id];
  const panda = id === 'panda', lion = id === 'lion', fish = id === 'koi';
  const crane = id === 'crane', bronze = id === 'bronze', soldier = id === 'terracotta';
  const sides = [-1, 1];
  const ball = head.add.bind(head, 'ball');
  base.add('post', 0x723414, 0, 1, 0, 14, 2);
  base.add('post', gold, 0, 2.5, 0, 14, 1.2);
  base.add('post', tint, 0, 3.3, 0, 12.7, 1);
  body.add('ball', tint, 0, 14, 0, 11, 12, 9);
  body.add('ball', panda || fish || crane ? cream : gold, 0, 12, 4, 8, 8, 6);
  body.add('post', red, 0, 19, 0, 11.5, 3);
  body.add('ball', gold, 0, 18, 11, 2.6);

  if (bronze) {
    head.add('block', jade, 0, 0, 0, 29, 21, 19);
    head.add('block', gold, 0, 10, 0, 33, 3, 21);
    head.add('roof', jade, 0, 15, 0, 21, 9, 14);
    head.add('post', gold, 0, 20, 0, 4, 3);
    head.add('block', gold, 0, -1, 10, 3, 10, 3);
  } else {
    ball(soldier ? 0xec9153 : lion ? red : cream, 0, 0, 0, crane ? 13 : 16, 13, 13);
  }
  if (panda || lion) {
    ball(cream, 0, -5, 11, 8, 5, 4);
    ball(ink, 0, -3.7, 15, 2.8, 1.9, 1.4);
    ball(ink, 0, -7, 14.8, 1.6, 1, .5);
    if (lion) {
      ball(gold, 0, 10, 9, 5);
      ball(0x22bfac, 0, 10, 12, 3);
      head.add('peak', gold, 0, 16, -1, 4, 11);
    }
  } else if (soldier) {
    ball(ink, 0, 7, -2, 16.5, 8.5, 13);
    ball(ink, 0, 15, -2, 6, 5, 6);
    head.add('post', gold, 0, 13, -2, 6, 2);
    ball(ink, 0, -10, 7, 5, 4, 4);
  } else if (fish) {
    ball(red, 0, 7, 4, 10, 7, 9);
    ball(0xff7133, 0, -4, 13, 4.3, 3.3, 1.8);
    ball(ink, 0, -4, 14.4, 2, 1.2, .5);
    ball(gold, 0, 13, -3, 2, 5, 8);
  } else if (crane) {
    ball(red, 0, 9, 0, 8, 5, 8);
    ball(gold, 0, -4, 14, 3.5, 2.6, 9);
    ball(ink, 0, -5, 20, 1.6, 1.4, 4);
  }
  for (const s of sides) {
    const x = s * (lion || fish ? 9 : 6.4);
    if (panda || lion) {
      ball(tint, 12*s, 9, -1, 6, 6, 5);
      ball(lion ? gold : 0x86515b, 12*s, 9, 2, 3.6);
      ball(lion ? gold : ink, x, .6, 11, 5.4, 6.5, 3.4, s*.38);
      if (lion) {
        ball(cream, x, 1, 13.4, 5.1);
        for (let i = 0; i < 4; i++) ball(cream, s*(13-i*3), -6-i*2, 9, 4);
      }
    } else if (soldier) {
      ball(ink, x, 4, 11.6, 4.6, 1.2, 1, s*.23);
      ball(ink, s*3.8, -6, 12, 5, 1.7, 1, -s*.25);
    } else if (bronze) {
      ball(gold, 15*s, 0, 0, 4, 7, 3);
      ball(gold, x, 1, 10, 5.7, 3, 2, .22*s);
    } else if (fish) {
      ball(cream, x, 0, 10, 5.4);
      body.add('ball', gold, 6*s, 14, -10, 4, 10, 3, -.68*s);
    } else ball(ink, 11*s, -4, -1, 3.2, 7, 6);
    const z = lion ? 18 : panda || fish ? 14 : 12;
    ball(ink, x, 1, z, lion ? 3.6 : 2.3, lion ? 4 : 3, 1.8);
    ball(0xffffff, x-.6, 2, z+1.55, 1);
    if (crane || panda) ball(0xff9988, 10*s, -4, 10, 2.5, 1.2, 1);
  }
  // The cast shares a carved wooden base. Small inlaid stars and a raised
  // brass rim stay readable when the camera comes down to the tabletop.
  for (let i = 0; i < 20; i++) {
    const a = i*Math.PI/10;
    base.add('ball', 0xffdb65, 11.7*Math.sin(a), 3.75, 11.7*Math.cos(a), .42,.24,.42);
  }
  body.add('ball', 0xbf5813, 0,18,11.1,2.3,2.3,2.6);
  body.add('ball', gold, 0,18,11.6,2,2,2.4);
  body.add('block', 0x914415, 0,18,14,.91,.91,.32,Math.PI/4);
  if (soldier) {
    head.add('ball', 0xef8a50, 0,-2.7,12.6,2,2.35,1.4);
    head.add('post', red, 0,13,-2,6.3,1.6);
    head.add('block', gold, 0,13,4.6,2.4,2.4,.9, Math.PI/4);
    body.add('post', 0x342634, 0,11.5,0,11.2,3);
    for (let i=-2; i<=2; i++) {
      head.add('ball', 0x39243a,i*2.4,8,10.9-Math.abs(i)*.36,1.3,3.85,.72,.05*i);
      for (let j=0; j<3; j++) {
        const z = 9.8-i*i*.45;
        body.add('block', j%2 ? 0x923f29 : 0xb45c36,3.64*i,8+j*3.4,z,3.4,3.2,1.4,0,.22*i);
        body.add('ball', gold,3.64*i,9+j*3.4,z+.75,.47);
      }
    }
  }
  if (panda) {
    body.add('post', 0x3a8b41, -12,16,11,1,21,1,.43);
    for (const i of [0,1,2]) {
      body.add('ball', i===0 ? 0x6aab27 : 0x95c440,-15-i*2,24-i*2,11,1.6,4.9,.54,1.2-i*.85);
    }
    ball(0xff8891,0,-7.5,15,1.1,.56,.4);
  }
  if (bronze) {
    head.add('block',gold,0,12,10,6,6,2,Math.PI/4);
    head.add('block',jade,0,12,11.2,3,3,1,Math.PI/4);
    head.add('block',0x12382d,0,-7,9.6,8,1.2,.7);
  }
  for (const s of sides) {
    if (soldier || bronze) {
      body.add('ball',soldier ? 0x66352d : jade,11*s,18,2,6,3,6);
      body.add('ball',gold,11*s,17,7,1.2);
      ball(soldier ? 0xf19256 : 0x235241,15.5*s,-1,0,2,3.3,2);
    }
    if (lion) {
      for (let i=0; i<5; i++) ball(cream,s*(4+2.3*i),7.3+2*Math.sin(i*.8),11,2.55);
      ball(0xff7b12,14*s,-2,9,2.6);
      ball(jade,13*s,-1,11,1.6);
    }
    if (fish) ball(gold,14*s,0,-2,4,2,9,-s*.5);
    if (panda || crane || fish) ball(0xff9b86,10*s,-4,11.25,2.5,1.06,.6);
    ball(0xffebbb,s*(lion || fish ? 9:6.4)+.85,-.1,lion ? 19.5 : panda || fish ? 15.5 : 13.5,.41);
  }
  const face = head.build();
  face.position.y = 30;
  face.rotation.x = -.44;
  const limbs = sides.map(s => {
    const arm = new Carving(), foot = new Carving();
    arm.add('ball', crane ? ink : tint, 0, -4, 0, 4.4, 8, 5, .34*s);
    if (!panda) arm.add('ball', fish || bronze ? gold : cream, s*2, -9, 1, 3.5);
    foot.add('ball', crane || fish ? gold : tint, 0, -3, 2, 5.1, 4, 6.4);
    const hand = arm.build(), leg = foot.build();
    hand.position.set(s*11, 18, 1);
    leg.position.set(s*6, 10, 0);
    torso.add(hand, leg);
    return { hand, leg, s };
  });
  torso.add(body.build(), face);
  root.add(base.build(), torso);
  return { root, pose(stride: number, lift: number, turn: number, idle = 0) {
    torso.position.y = lift + .75*idle;
    face.rotation.y = idle*.084;
    torso.rotation.set(.12*turn*turn, turn * .96, -.09*stride);
    face.rotation.z = .09*stride + .042*idle;
    for (const { hand, leg, s } of limbs) {
      hand.rotation.x = -.38 + .83*stride*s;
      leg.rotation.x = -.68*stride*s;
    }
  } };
}
