import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Vector3,
} from "three";
import { box, cyl, mat, softDot } from "./helpers.js";
import { PALETTE } from "./palette.js";

export const ROAD_WIDTH = 9;
const UP = new Vector3(0, 1, 0);

// A gentle S-shaped road heading into the distance (-z).
const CONTROL = [
  [0, 40], [0, 0], [10, -80], [-30, -180], [-10, -290], [60, -380], [70, -480], [20, -580],
  [-50, -680], [-40, -790], [30, -880], [60, -980], [40, -1080], [0, -1180], [-20, -1300],
];

export function createRoute() {
  const curve = new CatmullRomCurve3(CONTROL.map(([x, z]) => new Vector3(x, 0, z)), false, "centripetal");
  curve.arcLengthDivisions = 2000;
  return curve;
}

/** Point and right-hand side vector at route progress t. */
export function frameAt(curve, t) {
  const p = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t);
  const right = new Vector3().crossVectors(tangent, UP).normalize();
  return { p, tangent, right };
}

/** Position and yaw for a landmark `dist` units right of the road centre, front facing the road. */
export function placeBeside(curve, t, dist) {
  const { p, right } = frameAt(curve, t);
  const position = p.clone().addScaledVector(right, dist);
  // Face the road from whichever side the landmark stands on.
  const side = dist < 0 ? -1 : 1;
  const yaw = Math.atan2(-right.x * side, -right.z * side);
  return { position, yaw };
}

/** Flat ribbon that follows the curve. */
function ribbon(curve, width, y, segments) {
  const pos = new Float32Array((segments + 1) * 6);
  const idx = [];
  for (let i = 0; i <= segments; i += 1) {
    const { p, right } = frameAt(curve, i / segments);
    const l = p.clone().addScaledVector(right, -width / 2);
    const r = p.clone().addScaledVector(right, width / 2);
    pos.set([l.x, y, l.z, r.x, y, r.z], i * 6);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Copies of a template mesh along the road at regular steps.
 * The template's scale is kept; place() sets position and rotation per copy.
 */
function along(curve, template, count, place, frameT = (i) => (i + 0.5) / count) {
  const inst = new InstancedMesh(template.geometry, template.material, count);
  const dummy = new Object3D();
  for (let i = 0; i < count; i += 1) {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.copy(template.scale);
    place(dummy, frameAt(curve, frameT(i)), i);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  return inst;
}

export function buildRoad(curve, themer, kerbRanges) {
  const length = curve.getLength();
  const roadMat = new MeshLambertMaterial();
  const shoulderMat = new MeshLambertMaterial();
  const lineMat = new MeshLambertMaterial();
  themer.add(roadMat, "color", PALETTE.road);
  themer.add(shoulderMat, "color", ["#c8b68f", "#24252a"]);
  themer.add(lineMat, "color", PALETTE.roadLine);

  const road = new Mesh(ribbon(curve, ROAD_WIDTH, 0.06, 900), roadMat);
  const shoulder = new Mesh(ribbon(curve, ROAD_WIDTH + 4, 0.03, 900), shoulderMat);
  road.userData.noCast = true;
  shoulder.userData.noCast = true;

  const dash = box(lineMat, [0.28, 0.04, 3.2]);
  const dashes = along(curve, dash, Math.floor(length / 10), (d, f) => {
    d.position.copy(f.p).setY(0.1);
    d.lookAt(f.p.clone().add(f.tangent).setY(0.1));
  });
  return [shoulder, road, dashes, ...kerbs(curve, kerbRanges)];
}

const KERB_LENGTH = 1.8;
const KERB_GAP = 0.02; // a hair of space so neighbouring blocks never overlap and flicker

/** Red and white kerbs at the race section, alternating block by block on both edges. */
function kerbs(curve, ranges) {
  const total = curve.getLength();
  const out = [];
  ranges.forEach(([t0, t1]) => {
    const blocks = Math.floor(((t1 - t0) * total) / (KERB_LENGTH + KERB_GAP));
    const tAt = (k) => t0 + ((k + 0.5) * (KERB_LENGTH + KERB_GAP)) / total;
    [mat("#d62839"), mat("#f2f2f2")].forEach((m, colour) => {
      // Copies 2j and 2j+1 are the left and right kerbs of block k = 2 * floor(j) + colour.
      const perSide = Math.ceil((blocks - colour) / 2);
      const piece = box(m, [0.9, 0.18, KERB_LENGTH]);
      out.push(along(curve, piece, perSide * 2, (d, f, i) => {
        const side = i % 2 ? 1 : -1;
        d.position.copy(f.p).addScaledVector(f.right, side * (ROAD_WIDTH / 2 + 0.45)).setY(0.08);
        d.lookAt(d.position.clone().add(f.tangent));
      }, (i) => tAt(Math.floor(i / 2) * 2 + colour)));
    });
  });
  return out;
}

/** Streetlights on the left side of the road, with halos and pools of light at night. */
export function buildLamps(curve, themer) {
  const count = Math.floor(curve.getLength() / 34);
  const headMat = new MeshLambertMaterial({ color: "#f5f1e6", emissive: "#ffcf7a" });
  themer.add(headMat, "emissiveIntensity", [0, 1.6]);

  const pole = cyl(mat("#4d5258"), [0.16, 7]);
  const head = box(headMat, [0.7, 0.25, 1.6]);
  const offset = -(ROAD_WIDTH / 2 + 2.2);
  const lampPos = [];
  const poles = along(curve, pole, count, (d, f) => {
    d.position.copy(f.p).addScaledVector(f.right, offset).setY(3.5);
    lampPos.push(f.p.clone().addScaledVector(f.right, offset + 1.2).setY(7));
  });
  const heads = along(curve, head, count, (d, f, i) => {
    d.position.copy(lampPos[i]);
    d.lookAt(lampPos[i].clone().add(f.right));
  });

  const haloGeo = new BufferGeometry().setFromPoints(lampPos);
  const haloMat = new PointsMaterial({
    map: softDot("rgba(255,214,140,1)", "rgba(255,180,90,0)"),
    size: 9, transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  themer.add(haloMat, "opacity", PALETTE.glow);

  const poolMat = new MeshBasicMaterial({
    map: softDot("rgba(255,200,120,1)", "rgba(255,160,80,0)"),
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  themer.add(poolMat, "opacity", [0, 0.7]);
  const pools = along(curve, new InstancedMesh(new PlaneGeometry(14, 14), poolMat, 1), count, (d, f, i) => {
    d.position.copy(lampPos[i]).setY(0.12);
    d.rotation.set(-Math.PI / 2, 0, 0);
  });
  return [poles, heads, new Points(haloGeo, haloMat), pools];
}
