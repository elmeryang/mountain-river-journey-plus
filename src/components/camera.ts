import { PerspectiveCamera, Vector3 } from 'three';
import { cityById } from '../data/cities';
import type { CityId } from '../game/types';
import { ground, pitch } from './terrain';
import { extent, panorama, whole, type Atlas, type Point } from './atlas';
import type { Table } from './travel';

export type Shot = { center: Vector3; height: number; angle: number; yaw: number; fov: number };
export type View = Table & {
  turnSerial?: number;
  preview?: CityId[];
  overview?: boolean;
  atlas?: Atlas;
  aim?: CityId[];
  inspection?: Shot;
};

export function overview(aspect: number, atlas = whole): Shot {
  // Keep the whole board visible between the two rows of corner controls.
  const ratio = panorama(aspect);
  return { center: new Vector3(atlas.x, 18, atlas.y / pitch), height: extent(aspect) / (atlas.zoom * ratio),
    angle: Math.asin(Math.sin(.69) / ratio), yaw: 0, fov: 4 };
}

export function follow(view: View, aspect: number, walk?: {x:number; y:number; onTrack:number}): Shot {
  if (view.overview) return overview(aspect, view.atlas);
  if (!walk && view.inspection) return view.inspection;
  const current = view.players[view.currentPlayerIndex]!;
  const here = cityById(current.cityId);
  const spot = walk ?? here;
  const sign = current.id % 2 ? -1 : 1;
  // Look at the chest of the current traveler, leaving room near their feet
  // for the station plaque. The field of view broadens as the camera descends.
  const close: Shot = {
    center: ground(spot.x, spot.y).add(new Vector3(0, 30, 39 - 27*(walk?.onTrack ?? 0))),
    height: Math.max(walk ? 262 : 241, 150/aspect),
    angle: walk ? .64 : .56, yaw: walk ? 0 : .105*sign, fov: 32,
  };
  if (walk || !view.aim?.length) return close;
  // A first tap is only a preview. Keep farther destinations in frame until confirmation.
  const ids = [here.id, ...view.aim];
  const points = ids.map(cityById);
  const left = Math.min(...points.map(c => c.x)), right = Math.max(...points.map(c => c.x));
  const top = Math.min(...points.map(c => c.y)), bottom = Math.max(...points.map(c => c.y));
  return {
    center: ground((left+right)/2, (top+bottom)/2).add(new Vector3(0,36,0)),
    height: Math.max(270, (right-left+115)/(.86*aspect), (bottom-top + 107)*1.49),
    angle: .71, yaw: 0, fov: 15,
  };
}

export function interpolate(a: Shot, b: Shot, progress: number): Shot {
  const t = progress*progress*(3-2*progress);
  const mix = (start: number, end: number) => start+(end-start)*t;
  return { center: a.center.clone().lerp(b.center, t), angle: mix(a.angle,b.angle),
    height: mix(a.height,b.height), fov: mix(a.fov,b.fov), yaw: mix(a.yaw,b.yaw) };
}

export function positionCamera(camera: PerspectiveCamera, shot: Shot, aspect: number) {
  const distance = shot.height / (2*Math.tan(shot.fov*Math.PI/360));
  const radius = distance * Math.cos(shot.angle);
  camera.position.copy(shot.center).add(new Vector3(radius*Math.sin(shot.yaw),
    distance*Math.sin(shot.angle), radius*Math.cos(shot.yaw)));
  camera.near = Math.max(2, distance - 1450);
  camera.far = distance + 1950;
  camera.fov = shot.fov;
  camera.aspect = aspect;
  camera.lookAt(shot.center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return distance;
}

// Intersect the finger's ray with a horizontal plane through the camera's
// target. Working in world space keeps a pinch centred even on a tilted map.
function onTable(shot: Shot, width: number, height: number, finger: Point) {
  const camera = new PerspectiveCamera();
  positionCamera(camera, shot, width/height);
  const ray = new Vector3(2*finger.x/width-1, 1-2*finger.y/height, 0)
    .unproject(camera).sub(camera.position);
  return camera.position.clone().addScaledVector(ray, (shot.center.y-camera.position.y)/ray.y);
}

export function inspectMap(base: Shot, current: Shot, width: number, height: number,
  ratio: number, from: Point, to: Point) {
  if (!width || !height || !Number.isFinite(ratio) || ratio <= 0) return current;
  const far = overview(width/height);
  const span = Math.min(far.height, Math.max(145, current.height / ratio));
  if (span === far.height && ratio < 1) return far;
  // Start at the existing follow shot, gradually flattening the view as
  // fingers close. Pan and zoom never move a player's actual piece.
  const t = Math.min(1, Math.max(0, (span-base.height) / Math.max(1,far.height-base.height)));
  const next = interpolate(base, far, t);
  next.height = span;
  const before = onTable(current,width,height,from);
  const after = onTable(next,width,height,to);
  const room = Math.min(1, Math.max(0,(far.height-span) / Math.max(1,far.height-base.height)));
  const bound = (n:number, limit:number) => Math.max(-limit, Math.min(limit,n));
  next.center.x = bound(next.center.x + before.x - after.x, 100 + 360*room);
  next.center.z = bound(next.center.z + before.z - after.z, (70 + 250*room)/pitch);
  return next;
}
