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
  const ivory = c.createLinearGradient(0,0,62,256);
  ivory.addColorStop(0,'#fffef7');
  ivory.addColorStop(.72,'#fff0cd');
  ivory.addColorStop(1,'#edbc78');
  c.fillStyle = ivory;
  c.fillRect(0, 0, 256, 256);
  const disc = (radius: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(128, 128, radius, 0, Math.PI * 2);
    c.fill();
  };
  disc(102, '#8b5424');
  disc(98, '#f6c46a');
  disc(92, '#fff3ac');
  disc(88, face === 'go' ? '#15534b' : TICKETS[face].hex);
  const shine = c.createLinearGradient(0,38,0,218);
  shine.addColorStop(0,'#ffffff48');
  shine.addColorStop(.4,'#ffffff00');
  shine.addColorStop(1,'#260c0044');
  c.fillStyle = shine;
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = face === 'go' ? '#ffe6aa' : TICKETS[face].ink;
  c.font = face === 'go' ? 'bold 86px Georgia' : 'bold 108px serif';
  c.shadowColor = '#35150555';
  c.shadowOffsetY = 4;
  c.fillText(face === 'go' ? 'GO' : TICKETS[face].label, 128, 136);
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map, roughness: 0.35 });
}

// The resting pair shows the ticket colours and GO. Once the fronts turn
// away, put the drawn faces on +Z, ready to land facing up.
export const waitingFaces: DieFace[][] = [
  ['go','black','green','yellow','red','blue'],
  ['red','purple','yellow','black','blue','go'],
];

export function faceOrder(front: DieFace): DieFace[] {
  const other = TICKET_COLORS.filter(c => c !== front);
  return [other[0]!, other[1]!, other[2]!, other[3]!, front, other[4]!];
}

const tau = Math.PI * 2;
const restPitch = -.47;
export const impactMs = 380;

export function drop(ms: number, side: number) {
  const t = Math.max(0, ms / impactMs);
  const falling = Math.max(0,1-t*t);
  const hop = t<1 ? 0 : t<1.5 ? (t-1)*(1.5-t)*3 : t<1.82 ? (t-1.5)*(1.82-t)*1.8 : 0;
  return { falling, hop, pitch:restPitch + falling*2.7 + hop, yaw:side*(.58+falling*2.5-hop),
    bank:side*(.085-falling*.85+hop*.5) };
}

// Both leave the table on the first frame. Slightly different flight
// times give the clacks two separate impacts without delaying either die.
export function tumble(ms: number, side: number) {
  const t = Math.min(1, Math.max(0,ms/(side > 0 ? 1140 : 1090)));
  const times = [0,.29,.52,.7,.84,.94,1];
  const i = Math.max(1,times.findIndex(end => t <= end));
  const a = times[i-1]!, b = times[i]!;
  const height = (t-a)*(b-t)*(i===1 ? 4050 : 1750);
  const drag = (1-t)**2;
  return { height, progress:1-drag, spread: Math.sin(Math.PI*Math.min(1,t*1.5)),
    pitch: -Math.PI/2 + (restPitch+Math.PI/2 + 2*tau)*drag,
    yaw: side*(.23 + (.35+tau)*drag), bank: side*drag*(tau+.085),
    scale: Math.max(0, Math.min(1,(1950-ms)/220)) };
}

type Launch = { x:number; y:number; size:number };

export function createDice(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-160,160,160,-160,1,16000);
  camera.position.set(0,5000,3300);
  const vertical = camera.position.z / camera.position.length();
  const depth = camera.position.y / camera.position.length();
  let launch: Launch[] = [];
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
    show(faces: DieFace[], animate: boolean, button?: HTMLButtonElement) {
      cancelAnimationFrame(animation);
      const ready = !!button;
      const start = performance.now();
      let width=0, height=0, unit=1;
      const size = () => {
        const box = canvas.getBoundingClientRect();
        width = Math.max(1,box.width);
        height = Math.max(1,box.height);
        unit = Math.min(width,height)/320;
        const ratio = Math.min(2,devicePixelRatio,2000/Math.max(width,height));
        renderer.setSize(width*ratio,height*ratio,false);
        camera.left = -width/2;
        camera.right = width/2;
        camera.top = height/2;
        camera.bottom = -height/2;
        camera.updateProjectionMatrix();
        if (button) {
          launch = Array.from(button.querySelectorAll('.turn-die-body'), el => {
            const r = el.getBoundingClientRect();
            return {x:r.left-box.left+r.width/2, y:r.top-box.top+r.height/2, size:r.width};
          });
        }
      };
      size();
      const origins = launch;
      if (!ready) launch = [];
      dice.forEach(({die,shadow},i) => {
        die.visible = shadow.visible = i < faces.length;
        die.material = waitingFaces[i]!.map(face => materials.get(face)!);
      });
      let revealed = false;
      const draw = (now:number) => {
        const ms = animate ? Math.max(0,now-start) : ready ? 760 : 1200;
        const throwResult = !ready && ms >= 82;
        for (let i=0;i<faces.length;i++) {
          const {side,die,shadow} = dice[i]!;
          if (throwResult && !revealed) die.material = faceOrder(faces[i]!).map(face => materials.get(face)!);
          const offset = faces.length===1 ? 0 : side;
          const initial = (ready ? launch : origins)[i] ?? {
            x:width/2+offset*45*unit, y:height*.65, size:78*unit,
          };
          const entry = drop(ms,side);
          const roll = tumble(ms,side);
          const pose = ready ? entry : roll;
          const progress = ready ? 0 : roll.progress;
          const initialScale = initial.size/77;
          const scale = ready ? initialScale : roll.scale * (
            initialScale*(1-progress)+1.13*unit*progress+roll.height*.003*unit
          );
          const lift = ready ? entry.falling*(initial.y+initial.size) + entry.hop*initial.size : roll.height*unit;
          const centerX = initial.x + (width/2+offset*46*unit-initial.x)*progress
            + (ready ? 0 : offset*roll.spread*20*unit);
          const centerY = initial.y + (height*.61-initial.y)*progress;
          die.rotation.set(pose.pitch,pose.yaw,pose.bank,'ZXY');
          const m = die.matrix.makeRotationFromEuler(die.rotation).elements;
          const contact = 7 + 19.5*(Math.abs(m[1])+Math.abs(m[5])+Math.abs(m[9]));
          // Invert the orthographic projection so the idle meshes sit exactly
          // under their tap targets, even in portrait or full-map mode.
          const z = (centerY-height/2+29*scale*vertical)/depth;
          const x = centerX-width/2;
          die.position.set(x,contact*scale+lift/vertical,z);
          die.scale.setScalar(scale);
          shadow.position.set(x+4*scale,0,z);
          shadow.scale.setScalar(scale*(1+lift/(210*unit)));
          shadow.material.opacity = .76/(1+lift/(25*unit));
        }
        revealed = throwResult;
        renderer.render(scene,camera);
        if (animate && ms < (ready ? 760 : 1950)) animation = requestAnimationFrame(draw);
        else if (!ready && animate) renderer.setSize(1,1,false);
      };
      draw(start);
      const clear = !animate && !ready ? window.setTimeout(() => renderer.setSize(1,1,false),1400) : undefined;
      const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(()=>{
        if (!ready && performance.now()-start >= (animate ? 1950 : 1400)) return;
        if (!button && canvas.clientWidth===Math.round(width) && canvas.clientHeight===Math.round(height)) return;
        cancelAnimationFrame(animation);
        size();
        draw(performance.now());
      }) : undefined;
      observer?.observe(canvas);
      if (button) observer?.observe(button);
      return () => {
        clearTimeout(clear);
        observer?.disconnect();
        cancelAnimationFrame(animation);
      };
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
