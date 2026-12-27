import {
  DirectionalLight, Group, HemisphereLight, Fog, Mesh, MeshStandardMaterial, PerspectiveCamera, PCFSoftShadowMap, PlaneGeometry, Scene, WebGLRenderer,
} from 'three';
import { CanvasTexture, InstancedMesh, Matrix4, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TorusGeometry } from 'three';
import type { CityId } from '../game/types';
import { follow, interpolate, overview, positionCamera, type Shot, type View } from './camera';
import { CITIES, cityById } from '../data/cities';
import { spaceLabels } from './mapLabels';
import { ground } from './terrain';
import { continent, scenery } from './scenery';
import { Carving, release } from './models';
import { traveler, sculptures, type Sculptures } from './figurines';
import { ridges } from './ridges';
import { duration, frame, track, type Table } from './travel';

function seaTile() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const fade = ctx.createLinearGradient(0,0,0,512);
  fade.addColorStop(0,'#70b8b1');
  fade.addColorStop(.5,'#7cbeb0');
  fade.addColorStop(1,'#70b8b1');
  ctx.fillStyle = fade;
  ctx.fillRect(0,0,512,512);
  ctx.strokeStyle = '#beffed48';
  ctx.lineWidth = 1.8;
  for (let i=0; i<64; i++) {
    const x = 26+(i*953)%450, y = 13+(i*1237)%476;
    ctx.beginPath();
    ctx.moveTo(x-12,y);
    ctx.quadraticCurveTo(x,y+7,x+12,y-2);
    ctx.stroke();
    if (i%3) continue;
    ctx.beginPath();
    ctx.moveTo(x-3,y+8);
    ctx.lineTo(x+16,y+7);
    ctx.stroke();
  }
  const tile = new CanvasTexture(canvas);
  tile.colorSpace = SRGBColorSpace;
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.repeat.set(18,18);
  return tile;
}

// Each chosen step gets a raised golden rim. The same depth test as the
// rest of the scene keeps the route behind figurines and buildings.
export function trail(path: CityId[]) {
  const steps = [];
  for (let i = 1; i < path.length; i++) {
    const { point, count } = track(path[i-1]!, path[i]!);
    for (let j = 1; j < count; j++) {
      const { x, y } = point(j/count);
      const p = ground(x,y);
      p.y += 5.35;
      steps.push(p);
    }
  }
  const rings = new InstancedMesh(new TorusGeometry(5.7,1.65,8,28).rotateX(-Math.PI/2),
    new MeshBasicMaterial({color: 0xffef56}), steps.length);
  const matrix = new Matrix4();
  steps.forEach((p,i) => rings.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z)));
  return rings;
}

export function cast(table: Table, sheet: Sculptures) {
  const root = new Group();
  const pieces = table.players.map(player => traveler(player.pieceId, sheet));
  const ring = new Carving();
  ring.add('post', 0x75180e, 0, 0,0,21,2);
  ring.add('post', 0xffea90, 0, .75,0,20.5,1.4);
  ring.add('post', 0xe93714, 0, 1.1,0,19,1.3);
  ring.add('post', 0xffca24, 0, 1,0,17,1.5);
  ring.add('post', 0xfff6b3, 0, 1.7,0,15.8,.7);
  const spotlight = ring.build();
  root.add(spotlight, ...pieces.map(p => p.root));
  function place(state: Table, step?: ReturnType<typeof frame>, zoom = 0, idle = 0, time = 0) {
    const active = step && state.journey ? state.journey.playerId : state.currentPlayerIndex;
    const heroCity = step && state.journey ? state.journey.path[0] : state.players[active]!.cityId;
    state.players.forEach((player, i) => {
      const hero = i === active;
      const group = state.players.filter(p => p.cityId === player.cityId && p.id !== active);
      const city = cityById(player.cityId);
      const sharing = !hero && heroCity === player.cityId;
      // Keep each companion on its side of the active traveler while zooming.
      const slot = group.indexOf(player);
      const columns = sharing ? 2 : Math.max(1,Math.min(3,group.length));
      const row = Math.floor(slot/columns);
      const offset = hero ? 0 : sharing ? (slot%2 ? 1 : -1) * (25 + 7*zoom - 3*row)
        : (slot%columns - (columns-1)/2) * 20;
      const back = hero ? 0 : (sharing ? 6 : 0) + row*(13 + 5*zoom);
      const motion = hero ? step : undefined;
      const x = motion?.x ?? city.x + offset;
      const y = motion?.y ?? city.y - back;
      const piece = pieces[i]!;
      piece.emphasize(hero);
      piece.root.position.copy(ground(x, y));
      // In close-up the front row stands on the ground beside the town.
      // Higher overview shots lift the pieces so the roofs never occlude them.
      piece.root.position.y += (hero ? 48 : 45)*(1-zoom) + (hero ? 5.6 : 4)*zoom;
      piece.root.position.z += (37 + zoom*(hero ? 6 : 2)) * (1 - (motion?.onTrack ?? 0));
      piece.root.scale.setScalar(hero ? .84 + .27*zoom : group.length > 1 ? .55 + .08*zoom : .69 + .09*zoom);
      piece.root.rotation.z = 0;
      piece.root.rotation.y = hero ? 0 : offset * -.001;
      piece.pose(motion?.stride ?? 0, motion?.lift ?? 0, motion?.turn ?? 0, hero ? idle : 0);
      if (hero) {
        spotlight.scale.setScalar(.82 + .18*zoom);
        spotlight.position.copy(piece.root.position);
        spotlight.position.y -= (motion?.lift ?? 0)*.75;
        piece.root.position.y += 1.95;
        if (state.encounter && !step && time) {
          if (state.encounter.outcome === 'good') {
            const hop = Math.max(0, Math.sin(time * .008));
            piece.root.position.y += 11 * hop;
            piece.root.rotation.z = hop * Math.sin(time * .004) * .18;
          } else {
            piece.root.rotation.z = .06 * Math.sin(time * .031);
            piece.root.position.x += 1.4 * Math.sin(time * .044);
          }
        }
      }
    });
    return pieces[active]!.root;
  }
  return { root, place };
}

export function tableScene(canvas: HTMLCanvasElement, image: HTMLImageElement, greenery: HTMLImageElement, pieces: HTMLImageElement, initial: View, light = false) {
  const renderer = new WebGLRenderer({ canvas, antialias: !light, alpha: true });
  const compact = light || renderer.capabilities.maxTextureSize < 3072;
  const camera = new PerspectiveCamera();
  const scene = new Scene();
  const mist = new Fog(0xfff2d1, 400, 1200);
  scene.fog = mist;
  const sun = new DirectionalLight(0xffefd3, 2.5);
  sun.position.set(-460, 1040, 310);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -750, right: 750, top: 750, bottom: -750, near: 10, far: 2200 });
  sun.shadow.camera.updateProjectionMatrix();
  const shadowSize = compact ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.normalBias = 1;
  sun.shadow.bias = -.00016;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const terrain = continent(image, greenery, compact ? .8 : 1.2);
  const sheet = sculptures(pieces);
  const figures = cast(initial, sheet);
  scene.add(new HemisphereLight(0xfffaff, 0xffdba4, 1.62), sun, terrain.land, ridges(), scenery(), figures.root);

  const waves = seaTile();
  const water = new Mesh(new PlaneGeometry(4800, 4800), new MeshStandardMaterial({
    map: waves, roughness: .73 }));
  water.rotation.x = -Math.PI/2;
  water.position.y = -6;
  water.receiveShadow = true;
  scene.add(water);
  const world = canvas.parentElement!;
  const locator=world.querySelector<HTMLElement>('.traveler-locator');
  const labels = Array.from(world.querySelectorAll<HTMLButtonElement>('.city'));
  const plates = labels.map(el => el.querySelector<HTMLElement>('.place')!);
  let pathLight: ReturnType<typeof trail> | undefined;
  let pathKey = '';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let serial = initial.journey?.serial;
  let animation = 0;
  let previous = '';
  let view = initial;
  let aspect = 1, width = 1, height = 1;
  let shot: Shot | undefined;
  let journeyStart = 0;
  let from: Shot | undefined;
  let tweenStart = 0;
  let tweenLength = 0;
  let transitionRise = 0;
  let breathe: ReturnType<typeof setTimeout> | undefined;

  function project(x: number,y: number) {
    const p = ground(x,y);
    p.project(camera);
    return { x: (1+p.x)*width/2, y: (1-p.y)*height/2, behind: Math.abs(p.z)>1 };
  }
  function draw(next: Shot, step?: ReturnType<typeof frame>) {
    shot = next;
    const distance = positionCamera(camera, shot, aspect);
    mist.near = distance + shot.height*.32;
    mist.far = distance + shot.height*2.35;
    const near = Math.min(1,Math.max(0,(465-shot.height)/183));
    const idle = !reduced.matches && !step ? Math.sin(performance.now()*.0028)*near : 0;
    const hero=figures.place(view, step, near, idle, reduced.matches ? 0 : performance.now());
    // Project the moving piece, not its eventual destination. Use screen
    // units for the marker so zooming out never makes it unreadably small.
    const head=hero.position.clone();
    head.y+=hero.scale.y*51;
    head.z+=4;
    head.project(camera);
    const x=(1+head.x)*width/2, y=(1-head.y)*height/2;
    if (locator) {
      locator.style.left=x+'px';
      locator.style.top=y+'px';
      locator.style.visibility=Math.abs(head.z)<=1 && x>=0 && x<=width && y>4 && y<height ? 'visible':'hidden';
    }
    if (pathLight) pathLight.visible = !step;
    renderer.render(scene, camera);
    const current = view.players[step && view.journey ? view.journey.playerId : view.currentPlayerIndex]!;
    // Batch measurements before writes. Avoid DOM reads in the walking loop.
    const centered = view.overview
      ? (view.atlas?.zoom ?? 1) === 1 && !view.atlas?.x && !view.atlas?.y
      : view.inspection && !next.center.x && !next.center.z;
    const anchors = CITIES.map(city => project(city.x,city.y));
    const layout = !step ? plates.map((plate,i) => {
      const p = anchors[i]!;
      const here = CITIES[i]!.id === current.cityId;
      const h = plate.offsetHeight;
      // In the close-up, project the name just in front of the player's feet.
      if (here && near) {
        const city = CITIES[i]!;
        const foot = ground(city.x,city.y);
        foot.z += 58*near;
        foot.project(camera);
        return { x:(1+foot.x)*width/2, y:(1-foot.y)*height/2 + h/2, w:plate.offsetWidth, h };
      }
      return { x:p.x, y:p.y + 3 + h/2, w:plate.offsetWidth, h };
    }) : null;
    if (layout) {
      const foot = hero.position.clone().project(camera);
      const marker = locator?.offsetWidth ?? 0;
      const bottom = (1-foot.y)*height/2 + 4;
      const top = y - marker;
      const w = Math.max(marker, 36*hero.scale.x*height/next.height);
      spaceLabels(layout, width, height, !!centered, {x,y:(top+bottom)/2,w,h:bottom-top});
    }
    labels.forEach((label,i) => {
      const city = CITIES[i]!;
      const here = city.id === current.cityId;
      const p = anchors[i]!;
      const important = here || view.aim?.includes(city.id) || view.preview?.includes(city.id);
      // The full atlas must show all names, including way stations.
      const visible = !p.behind && p.x > -20 && p.x < width+20 && p.y > 0 && p.y < height-10 &&
        (important || view.overview || !step || view.scoringFaceUp.includes(city.id));
      label.style.visibility = visible ? 'visible' : 'hidden';
      const box = layout?.[i];
      label.style.left = p.x + 'px';
      label.style.top = p.y + 'px';
      const inset = here && !view.overview ? -4 : 3;
      plates[i]!.style.translate = box ? (box.x-p.x)+'px '+(box.y-p.y-inset-box.h/2)+'px' : '';
    });
  }
  function tick(now: number) {
    const move = view.journey;
    if (move && journeyStart) {
      const elapsed = now - journeyStart;
      if (elapsed < duration(move)) {
        const step = frame(move, Math.max(elapsed,0));
        const target = follow(view, aspect, step);
        draw(from ? interpolate(from,target,Math.min(1, Math.max(elapsed/350,0))) : target, step);
        animation = requestAnimationFrame(tick);
        return;
      }
      journeyStart = 0;
      from = shot;
      tweenStart = now;
      tweenLength = 850;
    }
    const target = follow(view,aspect);
    const t = tweenLength ? Math.max(0,Math.min(1,(now-tweenStart)/tweenLength)) : 1;
    const next = from ? interpolate(from,target,t) : target;
    if (transitionRise && t<1) {
      const arc = Math.sin(t*Math.PI)**2;
      next.height += transitionRise*arc;
      next.angle += .1*arc;
    }
    draw(next);
    if (t < 1 || (view.encounter && !reduced.matches && !view.overview)) animation = requestAnimationFrame(tick);
    else if (!view.overview && !view.aim?.length && !reduced.matches) {
      breathe = setTimeout(() => { animation = requestAnimationFrame(tick); },85);
    }
  }
  function resize() {
    width = Math.max(canvas.clientWidth,1);
    height = Math.max(canvas.clientHeight,1);
    aspect = width / height;
    const scale = Math.min(devicePixelRatio || 1, 2, (compact ? 1500 : 2300)/Math.max(width,height));
    renderer.setSize(width*scale, height*scale, false);
    if (!journeyStart) draw(follow(view,aspect));
  }
  function update(state: View) {
    const newTurn = state.turnSerial !== view.turnSerial;
    const manual = !!state.inspection || (state.overview && view.overview && state.atlas !== view.atlas);
    view = state;
    const move = state.journey;
    const nextPath = state.preview?.join() ?? '';
    if (nextPath !== pathKey) {
      pathKey = nextPath;
      if (pathLight) {
        scene.remove(pathLight);
        release(pathLight);
      }
      pathLight = state.preview && state.preview.length > 1 ? trail(state.preview) : undefined;
      if (pathLight) scene.add(pathLight);
    }
    const key = [state.turnSerial, move?.serial, state.currentPlayerIndex, state.overview,
      state.inspection?.height, state.inspection?.center.x, state.inspection?.center.z,
      state.atlas?.zoom, state.atlas?.x, state.atlas?.y, nextPath, state.aim?.join(), state.scoringFaceUp.join(), ...state.players.map(p => p.cityId)].join('/');
    if (previous === key) return;
    const first = !previous;
    previous = key;
    clearTimeout(breathe);
    cancelAnimationFrame(animation);
    from = first ? overview(aspect) : shot;
    tweenStart = performance.now();
    transitionRise = newTurn && from && !state.overview ? Math.min(460, 84 + from.center.distanceTo(follow(state,aspect).center)*.48) : 0;
    tweenLength = reduced.matches || manual ? 0 : first ? 1080 : state.preview?.length ? 360 : newTurn ? 910 : 700;
    if (move && move.serial !== serial && !reduced.matches) journeyStart = tweenStart;
    serial = move?.serial;
    tick(tweenStart);
  }
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  function dispose() {
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    // A 2D board uses percentage coordinates, not the last camera projection.
    labels.forEach((label, i) => {
      label.style.visibility = '';
      plates[i]!.style.translate = '';
      label.style.left = CITIES[i]!.x / 10 + '%';
      label.style.top = CITIES[i]!.y / 6.6 + '%';
    });
    clearTimeout(breathe);
    waves.dispose();
    cancelAnimationFrame(animation);
    sun.shadow.dispose();
    sheet.map.dispose();
    terrain.dispose();
    release(scene);
    renderer.dispose();
  }
  try {
    resize();
    if (observer) observer.observe(canvas);
    else window.addEventListener('resize', resize);
    update(initial);
    if (renderer.getContext().isContextLost()) throw new Error('WebGL context lost on first frame');
    return { update, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
