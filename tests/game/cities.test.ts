import { Box3, InstancedMesh } from 'three';
import { CITY_IDS } from '../../src/data/cities';
import { carveTown } from '../../src/components/scenery';
import { Towns } from '../../src/components/districts';
import { release } from '../../src/components/models';

it('gives every stop its own sculpted silhouette within the tabletop scale',()=>{
  const shapes=new Set<string>();
  for(const id of CITY_IDS) {
    const carving=new Towns();
    carveTown(carving,id,0);
    const town=carving.build();
    const bounds=new Box3().setFromObject(town);
    expect(bounds.max.y,id).toBeGreaterThan(20);
    expect(bounds.max.y,id).toBeLessThan(68);
    expect(Math.max(-bounds.min.x,bounds.max.x),id).toBeLessThan(28);
    const parts=town.children.filter((m):m is InstancedMesh=>m instanceof InstancedMesh && m.count>0);
    const signature=JSON.stringify(parts.map(m=>[m.geometry.type,Array.from(m.instanceMatrix.array)]));
    expect(shapes.has(signature),id).toBe(false);
    shapes.add(signature);
    release(town);
  }
  expect(shapes.size).toBe(CITY_IDS.length);
});
