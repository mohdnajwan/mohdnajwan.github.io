// Ground cover that makes the land feel lived in: grass tufts and wildflowers along the verges,
// paddy fields and a pond near the kampung house.
import {
  Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, InstancedMesh,
  Mesh, MeshLambertMaterial, Object3D, PlaneGeometry,
} from "three";
import { perchedBird } from "./birds.js";
import { box, group, mat, seeded } from "./helpers.js";
import { frameAt, ROAD_WIDTH } from "./road.js";

const GRASS = ["#6f9a3e", "#7fae48", "#8fbb52", "#5f8a36", "#a3b955"];
const FLOWERS = ["#f28cb8", "#ffd84d", "#ffffff", "#b48cf2", "#ff8a5c"];
const WATER = ["#8fc0b8", "#14223a"];

/** Points beside the road, `near`..`far` metres from its centre, on either side. */
function verge(curve, rand, near, far) {
  const { p, right } = frameAt(curve, rand());
  const side = rand() < 0.5 ? -1 : 1;
  const d = ROAD_WIDTH / 2 + near + rand() * (far - near);
  return p.addScaledVector(right, side * d);
}

function scatter(curve, { count, near, far, seed, isFree, geometry, colours, size, lift }) {
  const rand = seeded(seed);
  const material = new MeshLambertMaterial({ flatShading: true });
  const inst = new InstancedMesh(geometry, material, count);
  const d = new Object3D();
  const c = new Color();
  let placed = 0;
  for (let tries = 0; placed < count && tries < count * 4; tries += 1) {
    const pos = verge(curve, rand, near, far);
    if (!isFree(pos.x, pos.z)) continue;
    const s = size[0] + rand() * (size[1] - size[0]);
    d.position.set(pos.x, lift * s, pos.z);
    d.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.3);
    d.scale.set(s, s * (0.8 + rand() * 0.6), s);
    d.updateMatrix();
    inst.setMatrixAt(placed, d.matrix);
    inst.setColorAt(placed, c.set(colours[Math.floor(rand() * colours.length)]));
    placed += 1;
  }
  inst.count = placed;
  inst.userData.noCast = true;
  return inst;
}

/** A rectangular paddy plot: flooded water, raised bunds and rows of young rice. */
function paddyPlot(themer, centre, yaw, [w, d]) {
  const waterMat = new MeshLambertMaterial();
  themer.add(waterMat, "color", WATER);
  const water = new Mesh(new PlaneGeometry(w, d), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.04;
  water.userData.noCast = true;
  const bund = mat("#8a7552");
  const g = group(
    water,
    box(bund, [w + 1, 0.25, 0.6], [0, 0, d / 2]),
    box(bund, [w + 1, 0.25, 0.6], [0, 0, -d / 2]),
    box(bund, [0.6, 0.25, d], [w / 2, 0, 0]),
    box(bund, [0.6, 0.25, d], [-w / 2, 0, 0]),
  );
  const cols = Math.floor(w / 0.9);
  const rows = Math.floor(d / 0.9);
  const rice = new InstancedMesh(new ConeGeometry(0.16, 0.7, 4), new MeshLambertMaterial({ color: "#7cc444", flatShading: true }), cols * rows);
  const dummy = new Object3D();
  let i = 0;
  for (let cx = 0; cx < cols; cx += 1) {
    for (let rz = 0; rz < rows; rz += 1) {
      dummy.position.set(-w / 2 + 0.6 + cx * 0.9, 0.35, -d / 2 + 0.6 + rz * 0.9);
      dummy.updateMatrix();
      rice.setMatrixAt(i, dummy.matrix);
      i += 1;
    }
  }
  rice.userData.noCast = true;
  g.add(rice);
  // A few egrets wading between the rows.
  [[-w * 0.2, d * 0.15, 0.4], [w * 0.25, -d * 0.2, 2.2], [w * 0.05, d * 0.35, 4]].forEach(([x, z, turn]) => {
    const egret = perchedBird("egret");
    egret.scale.setScalar(1.8);
    egret.position.set(x, 0, z);
    egret.rotation.y = turn;
    g.add(egret);
  });
  g.position.copy(centre);
  g.rotation.y = yaw;
  return g;
}

/** Round pond with reeds around the edge. */
function pond(themer, centre) {
  const waterMat = new MeshLambertMaterial();
  themer.add(waterMat, "color", WATER);
  const water = new Mesh(new CylinderGeometry(8, 8, 0.1, 20), waterMat);
  water.position.y = 0.02;
  water.userData.noCast = true;
  const rand = seeded(17);
  const reeds = mat("#5f8a36");
  const g = group(water, new Mesh(new CylinderGeometry(8.6, 8.8, 0.08, 20), mat("#9c8a62")));
  for (let i = 0; i < 26; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 7.6 + rand() * 1.2;
    g.add(box(reeds, [0.08, 0.8 + rand() * 1.2, 0.08], [Math.cos(a) * r, 0, Math.sin(a) * r]));
  }
  const lily = new Mesh(new IcosahedronGeometry(0.5, 0), mat("#4f8a3c"));
  lily.scale.set(1, 0.15, 1);
  lily.position.set(2, 0.08, -1.5);
  g.add(lily);
  g.position.copy(centre);
  return g;
}

/**
 * Build the ground cover. isFree(x, z) says whether a spot is clear of landmarks.
 * Returns objects to add and footprints that trees must avoid.
 */
export function buildGreenery(curve, themer, isFree) {
  const fields = [0.02, 0.055, 0.09].map((t, i) => {
    const { p, tangent, right } = frameAt(curve, t);
    const centre = p.addScaledVector(right, -(ROAD_WIDTH / 2 + 16 + i * 4));
    return { centre, yaw: Math.atan2(tangent.x, tangent.z), size: [18, 26] };
  });
  const pondSpot = frameAt(curve, 0.075);
  const pondCentre = pondSpot.p.addScaledVector(pondSpot.right, 30);

  const footprints = [
    ...fields.map((f) => ({ x: f.centre.x, z: f.centre.z, r: 17 })),
    { x: pondCentre.x, z: pondCentre.z, r: 11 },
  ];
  const clear = (x, z) => isFree(x, z) && footprints.every((f) => (f.x - x) ** 2 + (f.z - z) ** 2 > f.r * f.r);

  const objects = [
    ...fields.map((f) => paddyPlot(themer, f.centre, f.yaw, f.size)),
    pond(themer, pondCentre),
    scatter(curve, { count: 3200, near: 2.5, far: 40, seed: 31, isFree: clear, geometry: new ConeGeometry(0.22, 0.9, 4), colours: GRASS, size: [0.6, 1.4], lift: 0.4 }),
    scatter(curve, { count: 900, near: 2.5, far: 16, seed: 47, isFree: clear, geometry: new IcosahedronGeometry(0.16, 0), colours: FLOWERS, size: [0.8, 1.3], lift: 0.25 }),
  ];
  return { objects, footprints };
}
