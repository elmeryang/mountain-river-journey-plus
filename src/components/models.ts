import {
  BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Mesh, MeshStandardMaterial,
  Object3D, SphereGeometry, Vector3, type BufferGeometry,
} from 'three';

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
