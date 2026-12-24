import {
  AmbientLight, CanvasTexture, DirectionalLight, Mesh, MeshStandardMaterial,
  OrthographicCamera, Scene, SRGBColorSpace, WebGLRenderer,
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

export function createDice(canvas: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-80, 80, 42, -42, 1, 500);
  camera.position.z = 200;
  const light = new DirectionalLight(0xffefd4, 2.6);
  light.position.set(-3, 6, 5);
  scene.add(light, new AmbientLight(0xfffcf7, 1.82));
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(384, 202, false);
  const shape = new RoundedBoxGeometry(46, 46, 46, 4, 6);
  const materials = new Map([...TICKET_COLORS, 'go' as const].map(f => [f, enamel(f)]));
  const dice = [-1, 1].map(sign => {
    const die = new Mesh(shape, [] as MeshStandardMaterial[]);
    die.position.x = sign * 36;
    scene.add(die);
    return die;
  });
  let frame = 0;
  return {
    show(faces: [DieFace, DieFace], roll: boolean) {
      cancelAnimationFrame(frame);
      dice.forEach((die, i) => {
        die.material = faceOrder(faces[i]!).map(face => materials.get(face)!);
      });
      const start = performance.now();
      const draw = (now: number) => {
        const t = roll ? Math.min(1, Math.max(0, (now - start) / 570)) : 1;
        const spin = 2 * Math.PI * (1 - t) ** 2;
        dice.forEach((die, i) => {
          const sign = i ? 1 : -1;
          die.position.y = -3 + 11 * Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t);
          die.rotation.set(.36 + spin, sign * (.37 + spin), sign * (.11 + spin / 4), 'ZXY');
        });
        renderer.render(scene, camera);
        if (t < 1) frame = requestAnimationFrame(draw);
      };
      draw(start);
    },
    dispose() {
      cancelAnimationFrame(frame);
      materials.forEach(m => { m.map?.dispose(); m.dispose(); });
      shape.dispose();
      renderer.dispose();
    },
  };
}
