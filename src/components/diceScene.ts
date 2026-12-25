import {
  AmbientLight, CanvasTexture, DirectionalLight, Mesh, MeshStandardMaterial,
  OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderer, MeshBasicMaterial, PlaneGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TICKETS, TICKET_COLORS } from '../data/tickets';
import type { DieFace } from '../game/types';

function enamel(face: DieFace) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const c = tile.getContext('2d')!;
  c.fillStyle = '#fff4d7';
  c.fillRect(0, 0, 256, 256);
  const disc = (radius: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(128, 128, radius, 0, Math.PI * 2);
    c.fill();
  };
  disc(94, '#91602b');
  disc(89, '#f7c46a');
  disc(82, face === 'go' ? '#15534b' : TICKETS[face].hex);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = face === 'go' ? '#ffe6aa' : TICKETS[face].ink;
  c.font = face === 'go' ? 'bold 86px Georgia' : 'bold 108px serif';
  c.fillText(face === 'go' ? 'GO' : TICKETS[face].label, 128, 136);
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map, roughness: 0.35 });
}

// A shared set of enamel materials includes the wildcard. Assign the result
// to the +Z face before the roll, keeping a single draw at rest.
export function faceOrder(front: DieFace): DieFace[] {
  const other = TICKET_COLORS.filter(c => c !== front);
  return [other[0]!, other[1]!, other[2]!, other[3]!, front, other[4]!];
}

// The first impact and the subsequent hops are timed to the recorded clacks.
// Each arc uses constant downward acceleration between consecutive contacts.
export function tumble(ms: number, side: number) {
  const t = Math.min(1, Math.max(0,(ms - (side > 0 ? 55 : 0))/1090));
  const times = [0,.28,.5,.68,.82,.93,1];
  const i = Math.max(1,times.findIndex(end => t <= end));
  const a = times[i-1]!, b = times[i]!;
  const height = (t-a)*(b-t)*1530 + (i === 1 ? (b-t)*175 : 0);
  const drag = (1-t)**2;
  return { height, x: side*(39+76*drag) + 16*drag, z: 60 + drag*150 + side*7,
    pitch: -Math.PI/2 + Math.PI*3.5*drag,
    yaw: side*(.23 + Math.PI*2.6*drag), bank: side*drag*3.4,
    scale: Math.max(0,Math.min(1,(1950-ms)/220)) };
}

export function createDice(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-160,160,160,-160,1,1400);
  camera.position.set(0,500,330);
  camera.lookAt(0,0,0);
  const light = new DirectionalLight(0xffefd4, 2.65);
  light.position.set(-3,6,5);
  scene.add(light,new AmbientLight(0xfffcf7,1.66));
  const renderer = new WebGLRenderer({ canvas,alpha:true,antialias:true });
  const shape = new RoundedBoxGeometry(53,53,53,5,7);
  const materials = new Map([...TICKET_COLORS,'go' as const].map(f => [f,enamel(f)]));
  const shadowImage = document.createElement('canvas');
  shadowImage.width = shadowImage.height = 128;
  const ctx = shadowImage.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64,64,14,64,64,64);
  gradient.addColorStop(0,'#2c1109');
  gradient.addColorStop(1,'#2c110900');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  const map = new CanvasTexture(shadowImage);
  const plane = new PlaneGeometry(108,108);
  const dice = [-1,1].map(side => {
    const die = new Mesh(shape,[] as MeshStandardMaterial[]);
    const shadow = new Mesh(plane,new MeshBasicMaterial({map, transparent:true, depthWrite:false}));
    shadow.rotation.x = -Math.PI/2;
    scene.add(shadow,die);
    return {side,die,shadow};
  });
  let animation = 0;
  return {
    show(faces: [DieFace] | [DieFace,DieFace], roll: boolean) {
      cancelAnimationFrame(animation);
      const w = Math.max(canvas.clientWidth,1), h = Math.max(canvas.clientHeight,1);
      const scale = Math.min(2, devicePixelRatio, 2000/Math.max(w,h));
      renderer.setSize(w*scale,h*scale,false);
      camera.left = -160*w/h;
      camera.right = -camera.left;
      camera.updateProjectionMatrix();
      dice.forEach(({die,shadow},i) => {
        die.visible = shadow.visible = i < faces.length;
        if (!die.visible) return;
        die.material = faceOrder(faces[i]!).map(face => materials.get(face)!);
      });
      const start = performance.now();
      const draw = (now: number) => {
        const ms = Math.max(0, now-start);
        const elapsed = roll ? ms : ms < 1750 ? 1200 : 1950;
        for (const { side, die, shadow } of dice) {
          if (!die.visible) continue;
          const p = tumble(elapsed,side);
          if (faces.length === 1) p.x += 39;
          die.rotation.set(p.pitch,p.yaw,p.bank,'YXZ');
          const m = die.matrix.makeRotationFromEuler(die.rotation).elements;
          const contact = 7 + 19.5*(Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]));
          die.position.set(p.x,p.height+contact*p.scale,p.z);
          die.scale.setScalar(p.scale);
          shadow.position.set(p.x+5+p.height*.13,0,p.z-2);
          shadow.scale.setScalar(p.scale*(1+p.height/135));
          shadow.material.opacity = .66/(1+p.height/14);
        }
        renderer.render(scene,camera);
        if (elapsed<1950) animation = requestAnimationFrame(draw);
        else renderer.setSize(1, 1, false); // Release the full-screen drawing buffer between rolls.
      };
      draw(start);
    },
    dispose() {
      cancelAnimationFrame(animation);
      materials.forEach(m => { m.map?.dispose(); m.dispose(); });
      dice.forEach(({shadow}) => shadow.material.dispose());
      map.dispose();
      plane.dispose();
      shape.dispose();
      renderer.dispose();
    },
  };
}
