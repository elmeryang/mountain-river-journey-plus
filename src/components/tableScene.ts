import {
  DirectionalLight, Group, HemisphereLight, OrthographicCamera, PCFSoftShadowMap, Scene, WebGLRenderer,
} from 'three';
import { cityById } from '../data/cities';
import { ground, pitch, tilt } from './terrain';
import { continent, scenery } from './scenery';
import { Carving, release, traveler } from './models';
import { duration, frame, type Table } from './travel';

export function cast(table: Table) {
  const root = new Group();
  const pieces = table.players.map(player => traveler(player.pieceId));
  const ring = new Carving();
  ring.add('post', 0x9d2116, 0, 0,0,26,3);
  ring.add('post', 0xffca24, 0, 1.7,0,25,1.6);
  ring.add('post', 0xfff6b3, 0, 2.6,0,22,1);
  const spotlight = ring.build();
  root.add(spotlight, ...pieces.map(p => p.root));
  function place(state: Table, step?: ReturnType<typeof frame>) {
    const active = step && state.journey ? state.journey.playerId : state.currentPlayerIndex;
    const heroCity = step && state.journey ? state.journey.path[0] : state.players[active]!.cityId;
    state.players.forEach((player, i) => {
      const hero = i === active;
      const group = state.players.filter(p => p.cityId === player.cityId && p.id !== active);
      const city = cityById(player.cityId);
      const centered = group.indexOf(player) - (group.length-1)/2;
      const sharing = !hero && heroCity === player.cityId;
      const offset = sharing
        ? group.length > 2 ? centered * 34 : centered < 0 ? -48 : 48
        : centered * 34;
      const motion = hero ? step : undefined;
      const x = motion?.x ?? city.x + (hero ? 0 : offset);
      const y = motion?.y ?? city.y - (sharing ? group.length > 2 ? 61 - Math.abs(offset)*.45 : 17 : 0);
      const piece = pieces[i]!;
      piece.root.position.copy(ground(x, y));
      // Lift the figures over the landmark but keep feet at the station.
      piece.root.position.y += hero ? 48 : 45;
      piece.root.position.z += 37;
      piece.root.scale.setScalar(hero ? 1.52 : group.length > 1 ? .92 : 1.11);
      piece.pose(motion?.stride ?? 0, motion?.lift ?? 0, motion?.turn ?? 0);
      if (hero) spotlight.position.copy(piece.root.position);
    });
  }
  return { root, place };
}

export function tableScene(canvas: HTMLCanvasElement, image: HTMLImageElement, initial: Table) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const width = Math.min(2400, Math.max(1280, canvas.clientWidth * (devicePixelRatio || 1) * 1.4));
  renderer.setSize(width, width*.66, false);
  const camera = new OrthographicCamera(-500, 500, 330, -330, 1, 2500);
  camera.position.set(0, pitch * 1200, tilt * 1200);
  camera.lookAt(0, 0, 0);
  const scene = new Scene();
  const sun = new DirectionalLight(0xffefd3, 2.5);
  sun.position.set(-460, 1040, 310);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -750, right: 750, top: 750, bottom: -750, near: 10, far: 2200 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 1;
  sun.shadow.bias = -.00016;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const terrain = continent(image);
  const figures = cast(initial);
  scene.add(new HemisphereLight(0xfffaff, 0xffdba4, 1.62), sun, terrain.land, scenery(), figures.root);

  const world = canvas.parentElement!;
  const viewport = world.parentElement!.parentElement!;
  let serial = initial.journey?.serial;
  let animation = 0;
  let previous = '';
  function draw(state: Table, step?: ReturnType<typeof frame>) {
    figures.place(state, step);
    renderer.render(scene, camera);
    if (step) {
      const { x, y, zoom } = step;
      world.style.transformOrigin = x/10 + '% ' + y/6.6 + '%';
      world.style.transform = 'scale(' + zoom + ')';
      if (viewport.clientWidth < world.clientWidth) {
        viewport.scrollLeft = world.clientWidth*x/1000 - viewport.clientWidth/2;
      }
    } else {
      world.style.transform = '';
    }
  }
  function update(state: Table) {
    const move = state.journey;
    const key = [move?.serial, state.currentPlayerIndex, ...state.players.map(p => p.cityId)].join('/');
    if (previous === key) return;
    previous = key;
    cancelAnimationFrame(animation);
    if (!move || move.serial === serial || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(state);
      return;
    }
    serial = move.serial;
    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      if (elapsed < duration(move)) {
        draw(state, frame(move, elapsed));
        animation = requestAnimationFrame(tick);
      } else draw(state);
    };
    tick(start);
  }
  update(initial);
  return { update, dispose() {
    cancelAnimationFrame(animation);
    sun.shadow.dispose();
    terrain.dispose();
    release(scene);
    renderer.dispose();
  } };
}
