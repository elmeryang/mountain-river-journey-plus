import {
  AmbientLight, DirectionalLight, Mesh, MeshStandardMaterial, OrthographicCamera,
  PlaneGeometry, Scene, SRGBColorSpace, Texture, WebGLRenderer,
} from 'three';

// Landscape coordinates match the 1000 × 660 printed board. The ridges follow
// the snowy west, northern wall and southern karst in the painted texture.
export function relief(x: number, y: number) {
  const west = Math.max(0, 1 - x / 545);
  const north = Math.max(0, 1 - y / 156);
  const ridge = Math.sin(x / 16 + Math.sin(y / 20)) + 0.6 * Math.cos((x + y) / 9);
  return 28 * west + 9 * north + (west ** 2 * 8 + north * 4) * ridge;
}

export function makePlate() {
  const plate = new PlaneGeometry(1000, 660, 160, 110);
  const points = plate.attributes.position!;
  for (let i = 0; i < points.count; i++) {
    points.setZ(i, relief(points.getX(i) + 500, 330 - points.getY(i)));
  }
  plate.computeVertexNormals();
  return plate;
}

// Bake a single WebGL frame into the display canvas. The board has no render
// loop or persistent GPU resources. City controls stay native at every scale.
export function paintRelief(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const view = canvas.getContext('2d');
  if (!view) return;
  const renderer = new WebGLRenderer({ antialias: true });
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  const plate = makePlate();
  const paper = new MeshStandardMaterial({ map: texture, roughness: 0.96 });
  try {
    renderer.setSize(canvas.width, canvas.height, false);
    const camera = new OrthographicCamera(-500, 500, 330, -330, 1, 1000);
    camera.position.z = 500;
    const scene = new Scene();
    const sun = new DirectionalLight(0xfff6df, 2.2);
    sun.position.set(-1.5, 1.1, 1.35);
    scene.add(new Mesh(plate, paper), sun, new AmbientLight(0xf7fcff, 1.95));
    renderer.render(scene, camera);
    view.drawImage(renderer.domElement, 0, 0);
  } finally {
    texture.dispose();
    paper.dispose();
    plate.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
