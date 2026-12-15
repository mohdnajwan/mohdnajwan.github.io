import {
  BackSide,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from "three";
import { canvasTexture, seeded } from "./helpers.js";
import { PALETTE } from "./palette.js";
import { ROAD_WIDTH } from "./road.js";

// Light comes from behind the camera so building fronts are lit;
// the visible sun/moon disc sits ahead over the road, where people look.
export const LIGHT_DIR = new Vector3(-0.6, 0.85, 0.45).normalize();
const DISC_DIR = new Vector3(-0.45, 0.2, -1).normalize();

export function buildLightsAndFog(scene, themer) {
  scene.fog = new Fog("#000", 80, 560);
  themer.add(scene.fog, "color", PALETTE.fog);

  const hemi = new HemisphereLight();
  themer.add(hemi, "color", PALETTE.hemiSky);
  themer.add(hemi, "groundColor", PALETTE.hemiGround);
  themer.add(hemi, "intensity", PALETTE.hemiIntensity);

  const sun = new DirectionalLight();
  sun.position.copy(LIGHT_DIR).multiplyScalar(100);
  themer.add(sun, "color", PALETTE.sun);
  themer.add(sun, "intensity", PALETTE.sunIntensity);
  return [hemi, sun];
}

const SKY_VERT = `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAG = `
uniform vec3 top;
uniform vec3 bottom;
varying vec3 vDir;
void main() {
  float h = smoothstep(0.0, 0.5, vDir.y);
  gl_FragColor = vec4(mix(bottom, top, h), 1.0);
  #include <colorspace_fragment>
}`;

/** Sky dome, stars and sun/moon. The returned group should follow the camera. */
export function buildSky(themer) {
  const uniforms = { top: { value: new Color() }, bottom: { value: new Color() } };
  themer.add(uniforms.top, "value", PALETTE.skyTop);
  themer.add(uniforms.bottom, "value", PALETTE.skyBottom);
  const dome = new Mesh(
    new SphereGeometry(1500, 32, 16),
    new ShaderMaterial({ uniforms, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: BackSide, depthWrite: false, fog: false }),
  );

  const sky = new Group();
  sky.add(dome, stars(themer), sunDisc(themer));
  sky.renderOrder = -1;
  return sky;
}

function stars(themer) {
  const rand = seeded(42);
  const pts = [];
  for (let i = 0; i < 700; i += 1) {
    const a = rand() * Math.PI * 2;
    const y = 0.08 + rand() * 0.92;
    const r = Math.sqrt(1 - y * y);
    pts.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(1400));
  }
  const m = new PointsMaterial({ color: "#ffffff", size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false });
  themer.add(m, "opacity", PALETTE.glow);
  return new Points(new BufferGeometry().setFromPoints(pts), m);
}

function sunDisc(themer) {
  const m = new SpriteMaterial({ map: discTexture(), depthWrite: false, fog: false });
  themer.add(m, "color", PALETTE.sunDisc);
  const s = new Sprite(m);
  s.position.copy(DISC_DIR).multiplyScalar(1300);
  s.scale.setScalar(120);
  return s;
}

/** Crisp disc with a short soft halo, for the sun and moon. */
function discTexture() {
  return canvasTexture(128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.32, "rgba(255,255,255,1)");
    r.addColorStop(0.38, "rgba(255,255,255,0.35)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
}

/** Ground plane and a ring of hazy hills on the horizon. */
export function buildLand(themer, centre) {
  const groundMat = new MeshLambertMaterial();
  themer.add(groundMat, "color", PALETTE.ground);
  const ground = new Mesh(new PlaneGeometry(4000, 4000), groundMat);
  ground.userData.noCast = true;
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(centre.x, 0, centre.z);

  const hillMat = new MeshBasicMaterial({ fog: false });
  themer.add(hillMat, "color", PALETTE.hills);
  const rand = seeded(9);
  const hills = new InstancedMesh(new ConeGeometry(1, 1, 6), hillMat, 34);
  const d = new Object3D();
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2 + rand() * 0.1;
    const r = 1050 + rand() * 200;
    d.position.set(centre.x + Math.cos(a) * r, 0, centre.z + Math.sin(a) * r);
    d.scale.set(140 + rand() * 160, 70 + rand() * 150, 140 + rand() * 160);
    d.position.y = d.scale.y / 2 - 10;
    d.updateMatrix();
    hills.setMatrixAt(i, d.matrix);
  }
  return [ground, hills];
}

const TREE_GREENS = ["#4f8a3c", "#5f9a46", "#3f7a3a", "#6aa14d", "#7aa652"];

/**
 * Scatter trees across the land, away from the road and from landmark footprints.
 * avoid: [{ x, z, r }]
 */
export function buildTrees(curve, avoid, count = 520) {
  const rand = seeded(3);
  const roadPts = curve.getSpacedPoints(400);
  const clear = ROAD_WIDTH / 2 + 7;
  const isFree = (x, z) =>
    roadPts.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > clear * clear) &&
    avoid.every((a) => (a.x - x) ** 2 + (a.z - z) ** 2 > a.r * a.r);

  const spots = [];
  for (let tries = 0; spots.length < count && tries < count * 8; tries += 1) {
    const p = roadPts[Math.floor(rand() * roadPts.length)];
    const x = p.x + (rand() - 0.5) * 380;
    const z = p.z + (rand() - 0.5) * 120;
    if (isFree(x, z)) spots.push([x, z]);
  }

  const crowns = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshLambertMaterial({ flatShading: true }), spots.length);
  const trunks = new InstancedMesh(new CylinderGeometry(0.3, 0.42, 1, 5), new MeshLambertMaterial({ color: "#6d4c33", flatShading: true }), spots.length);
  const d = new Object3D();
  const c = new Color();
  spots.forEach(([x, z], i) => {
    const h = 2 + rand() * 2.5;
    const s = 2.4 + rand() * 2.4;
    d.position.set(x, h / 2, z);
    d.rotation.set(0, rand() * 6, 0);
    d.scale.set(1, h, 1);
    d.updateMatrix();
    trunks.setMatrixAt(i, d.matrix);
    d.position.y = h + s * 0.8;
    d.scale.set(s, s * (1.1 + rand() * 0.5), s);
    d.updateMatrix();
    crowns.setMatrixAt(i, d.matrix);
    crowns.setColorAt(i, c.set(TREE_GREENS[Math.floor(rand() * TREE_GREENS.length)]));
  });
  return [trunks, crowns];
}
