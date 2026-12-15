// Birds that read as birds: a body, head, beak, tail and two-part wings that flap and glide.
// Front is +z. Species: white egrets (bangau) flying in a small V, brahminy kites (lang),
// egrets standing in the paddy, and crows perched on the old school.
import {
  BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Mesh,
  MeshLambertMaterial, SphereGeometry, Vector3,
} from "three";
import { animated, group } from "./helpers.js";

const SPECIES = {
  egret: { body: "#f4f4f0", wing: "#ffffff", tip: "#e6e6e0", head: "#ffffff", beak: "#f2b632", span: 1.15 },
  kite: { body: "#8a4a22", wing: "#9a5528", tip: "#2c1a10", head: "#f2efe8", beak: "#e8c040", span: 1.4 },
  crow: { body: "#17171a", wing: "#1f1f24", tip: "#0c0c0e", head: "#17171a", beak: "#2a2a2e", span: 0.9 },
};

const lambert = (color) => new MeshLambertMaterial({ color, flatShading: true, side: DoubleSide });

/** Flat tapered wing panel lying along +x, root chord `root`, tip chord `tip`. */
function panel(length, root, tip, sweep = 0) {
  const g = new BufferGeometry();
  const v = new Float32Array([
    0, 0, root / 2, 0, 0, -root / 2, length, 0, -tip / 2 - sweep,
    0, 0, root / 2, length, 0, -tip / 2 - sweep, length, 0, tip / 2 - sweep,
  ]);
  g.setAttribute("position", new BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** One wing: a shoulder joint with an inner panel, and an elbow joint with the tip. */
function wing(side, spec, mats) {
  const s = spec.span;
  const tip = new Mesh(panel(s * 0.55, s * 0.32, s * 0.06, s * 0.12), mats.tip);
  const elbow = group(tip);
  elbow.position.x = s * 0.5;
  const shoulder = group(new Mesh(panel(s * 0.5, s * 0.42, s * 0.32), mats.wing), elbow);
  shoulder.scale.x = side;
  shoulder.position.set(side * 0.08, 0.05, 0.05);
  return { shoulder, elbow };
}

function bodyParts(spec, mats, { neck = 0, legs = false } = {}) {
  const body = new Mesh(new SphereGeometry(0.2, 8, 6), mats.body);
  body.scale.set(0.9, 0.85, 2.2);
  const head = new Mesh(new SphereGeometry(0.12, 8, 6), mats.head);
  head.position.set(0, 0.06 + neck * 0.6, 0.5 + neck * 0.2);
  const beak = new Mesh(new ConeGeometry(0.035, neck ? 0.3 : 0.16, 5), mats.beak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, head.position.y - 0.01, head.position.z + (neck ? 0.24 : 0.15));
  const tail = new Mesh(panel(0.32, 0.12, 0.3), mats.body);
  tail.rotation.y = Math.PI / 2;
  tail.position.set(0, 0.02, -0.36);
  const parts = [body, head, beak, tail];
  if (neck) {
    const n = new Mesh(new CylinderGeometry(0.05, 0.07, neck, 5), mats.head);
    n.position.set(0, neck * 0.3, 0.42);
    n.rotation.x = 0.5;
    parts.push(n);
  }
  if (legs) {
    const legMat = mats.beak;
    [-0.05, 0.05].forEach((x) => {
      const leg = new Mesh(new CylinderGeometry(0.015, 0.015, 0.5, 4), legMat);
      leg.rotation.x = Math.PI / 2;
      leg.position.set(x, -0.05, -0.55);
      parts.push(leg);
    });
  }
  return parts;
}

function materialsFor(species) {
  const spec = SPECIES[species];
  return { spec, mats: { body: lambert(spec.body), wing: lambert(spec.wing), tip: lambert(spec.tip), head: lambert(spec.head), beak: lambert(spec.beak) } };
}

/**
 * A flying bird. flap(seconds) beats the wings; glide holds them out flat.
 * @returns {{ object, flap(seconds: number, gliding: number): void }}
 */
export function flyingBird(species, seed = 0) {
  const { spec, mats } = materialsFor(species);
  const isEgret = species === "egret";
  const left = wing(-1, spec, mats);
  const right = wing(1, spec, mats);
  const object = group(...bodyParts(spec, mats, { neck: isEgret ? 0.12 : 0, legs: isEgret }), left.shoulder, right.shoulder);
  const rate = isEgret ? 4.2 : 6;
  const flap = (seconds, gliding = 0) => {
    const phase = seconds * rate + seed;
    const beat = (1 - gliding) * Math.sin(phase);
    const shoulder = 0.08 + beat * 0.55;
    const elbow = (1 - gliding) * Math.sin(phase - 0.9) * 0.45 + 0.05;
    [left, right].forEach((w) => {
      w.shoulder.rotation.z = shoulder * w.shoulder.scale.x;
      w.elbow.rotation.z = elbow;
    });
    object.position.y += beat * 0.04;
  };
  return { object: animated(object), flap };
}

/** A bird standing still, wings folded. Egrets stand tall in the paddy; crows hunch on ledges. */
export function perchedBird(species) {
  const { spec, mats } = materialsFor(species);
  const isEgret = species === "egret";
  const folded = (side) => {
    const w = new Mesh(panel(0.16, 0.6, 0.3), mats.wing);
    w.rotation.set(0, Math.PI / 2, side * 1.35);
    w.position.set(side * 0.13, 0.04, -0.1);
    return w;
  };
  const bird = group(...bodyParts(spec, mats, { neck: isEgret ? 0.45 : 0 }), folded(-1), folded(1));
  bird.rotation.x = isEgret ? -0.55 : -0.25;
  const legH = isEgret ? 0.7 : 0.14;
  bird.position.y = legH + 0.12;
  const legs = [-0.06, 0.06].map((x) => {
    const l = new Mesh(new CylinderGeometry(0.018, 0.018, legH, 4), mats.beak);
    l.position.set(x, legH / 2, 0);
    return l;
  });
  return group(bird, ...legs);
}

/**
 * Birds in the sky by day: three egrets crossing ahead of the camera in a small V.
 * They roost at night.
 */
const FLOCK_SIZE = 3;
const BIRD_SCALE = 0.9;

export function buildBirds() {
  const egrets = Array.from({ length: FLOCK_SIZE }, (_, i) => {
    const b = flyingBird("egret", i * 0.7);
    const rank = Math.ceil(i / 2);
    b.offset = new Vector3((i % 2 ? -1 : 1) * rank * 2.2, rank * 0.3, -rank * 2.4);
    b.object.scale.setScalar(BIRD_SCALE);
    return b;
  });
  const root = group(...egrets.map((b) => b.object));
  const forward = new Vector3();
  const side = new Vector3();
  const centre = new Vector3();
  const up = new Vector3(0, 1, 0);

  const update = (seconds, night, camera) => {
    root.visible = night < 0.5;
    if (!root.visible || !camera) return;
    camera.getWorldDirection(forward);
    forward.setY(0).normalize();
    side.crossVectors(forward, up);
    centre.copy(camera.position).addScaledVector(forward, 38).setY(camera.position.y + 9);

    // The V crosses from left to right every 26 seconds, heading slightly away from the camera.
    const cross = ((seconds / 26) % 1) * 2 - 1;
    const heading = Math.atan2(side.x, side.z);
    egrets.forEach((b) => {
      const o = b.offset;
      b.object.position.copy(centre)
        .addScaledVector(side, cross * 70 + o.z)
        .addScaledVector(forward, o.x + 6)
        .setY(centre.y + o.y + Math.sin(seconds * 0.8 + o.x) * 0.3);
      b.object.rotation.set(0, heading, 0);
      b.flap(seconds, 0);
    });
  };
  return { object: root, update };
}
