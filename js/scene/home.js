// A lived-in kampung house: verandah, shutters, laundry on the line, chickens in the yard,
// a cat on the steps, a kapcai under the house and pelita lamps along the fence at night.
// Same contract as the other landmarks: local +z faces the viewer.
import { animated, box, cyl, group, mat, seeded } from "./helpers.js";
import { palm, pitchedRoof, windowRow } from "./props.js";

const STYLES = {
  wood: { wall: "#a8703f", trim: "#6e4526", roof: "#8e3a2c", shutter: "#4f7a5a" },
  painted: { wall: "#7fb7b0", trim: "#f2ede2", roof: "#7d8790", shutter: "#d0663f" },
};
const CLOTHES = ["#d62839", "#f2c14e", "#2f6fb5", "#ffffff", "#2f9e6e", "#f28cb8"];
const FLOWERS = ["#f28cb8", "#ffd84d", "#ff8a5c", "#ffffff", "#c45ad6"];
// The front fence, in metres in front of the house. Keep it well short of the road.
const FENCE_Z = 9.4;

function house(style, windows) {
  const wall = mat(style.wall);
  const trim = mat(style.trim);
  const g = group();
  [-4, 0, 4].forEach((x) => [-2.6, 2.6, 4.4].forEach((z) => g.add(cyl(trim, [0.2, 2.4], [x, 0, z]))));
  g.add(box(trim, [10, 0.4, 9], [0, 2.4, 0.9]));
  g.add(box(wall, [9, 3.4, 6], [0, 2.8, 0]));
  g.add(pitchedRoof(mat(style.roof), { width: 9, depth: 6, rise: 2.6, y: 6.2 }));
  // Verandah: a lower roof over the front deck and a railing.
  const porch = box(mat(style.roof), [10, 0.2, 2.6], [0, 5.9, 4.2]);
  porch.rotation.x = 0.18;
  g.add(porch);
  [-4.6, 4.6].forEach((x) => g.add(cyl(trim, [0.12, 3.4], [x, 2.8, 5.2])));
  g.add(box(trim, [9.4, 0.12, 0.12], [-0.5, 3.7, 5.3]));
  for (let x = -4.4; x < 2.2; x += 0.55) g.add(box(trim, [0.08, 0.9, 0.08], [x, 2.8, 5.3]));

  // Windows stop short of the door (x 2.4 to 3.6): pieces on the same wall plane must never overlap, or they flicker.
  g.add(windowRow(windows, { count: 3, w: 1.3, h: 1.4, gap: 0.9, y: 3.8, z: 3.02, x0: -3.4 }));
  [-3.4, -1.2, 1].forEach((x) => {
    [-1, 1].forEach((side) => {
      const s = box(mat(style.shutter), [0.65, 1.4, 0.08], [x + side * 0.98, 3.8, 3.2]);
      s.rotation.y = side * 0.5;
      g.add(s);
    });
  });
  g.add(box(trim, [1.2, 2.4, 0.12], [3, 2.8, 3.02]));
  [0, 1, 2, 3].forEach((i) => g.add(box(trim, [1.6, 0.25, 0.7], [3, i * 0.6, 7.6 - i * 0.55])));
  return g;
}

/** Picket fence with a gap for the path, pelita lamps on every other post, flowers behind it. */
function fence(windows, rand) {
  const wood = mat("#e8dcc4");
  const g = group();
  for (let x = -11; x <= 11; x += 1) {
    if (x >= 2 && x <= 4) continue;
    g.add(box(wood, [0.12, 1 + (x % 2 ? 0 : 0.15), 0.12], [x, 0, FENCE_Z]));
    if (x % 2 === 0) g.add(cyl(windows, [0.09, 0.22], [x, 1.15, FENCE_Z]));
  }
  g.add(box(wood, [9, 0.1, 0.06], [-6.5, 0.7, FENCE_Z]), box(wood, [7, 0.1, 0.06], [7.5, 0.7, FENCE_Z]));
  for (let i = 0; i < 46; i += 1) {
    const x = -10.5 + rand() * 21;
    if (x > 1.5 && x < 4.5) continue;
    g.add(box(mat(FLOWERS[i % FLOWERS.length]), [0.28, 0.28, 0.28], [x, 0.25 + rand() * 0.3, FENCE_Z - 0.8 + rand() * 0.5]));
    g.add(box(mat("#5f8a36"), [0.08, 0.45, 0.08], [x, 0, FENCE_Z - 0.7]));
  }
  return g;
}

/** Washing on a line between two poles; each piece swings on its peg. */
function laundry() {
  const pole = mat("#8a6a48");
  const g = group(cyl(pole, [0.07, 2.6], [-10, 0, 3]), cyl(pole, [0.07, 2.6], [-10, 0, 8.5]));
  g.add(box(mat("#d9d9d9"), [0.03, 0.03, 5.5], [-10, 2.5, 5.75]));
  const pieces = CLOTHES.map((c, i) => {
    const piece = animated(group(box(mat(c), [0.06, i % 2 ? 1.1 : 0.75, 0.7], [0, -(i % 2 ? 1.1 : 0.75), 0])));
    piece.position.set(-10, 2.5, 3.5 + i * 0.85);
    g.add(piece);
    return piece;
  });
  const tick = (time) => {
    pieces.forEach((p, i) => {
      p.rotation.z = Math.sin(time * 1.6 + i) * 0.22 + 0.12;
    });
  };
  return { object: g, tick };
}

function chicken(colour) {
  const body = mat(colour);
  const head = animated(group(
    box(body, [0.22, 0.26, 0.24], [0, 0, 0]),
    box(mat("#d62839"), [0.06, 0.12, 0.16], [0, 0.24, 0]),
    box(mat("#f2b632"), [0.08, 0.06, 0.12], [0, 0.1, 0.16]),
  ));
  head.position.set(0, 0.5, 0.24);
  const legs = mat("#f2b632");
  const g = animated(group(
    box(body, [0.36, 0.34, 0.5], [0, 0.22, 0]),
    box(body, [0.1, 0.3, 0.22], [0, 0.4, -0.26]),
    box(legs, [0.04, 0.22, 0.04], [-0.08, 0, 0]),
    box(legs, [0.04, 0.22, 0.04], [0.08, 0, 0]),
    head,
  ));
  return { object: g, head };
}

/** Chickens wander small loops in the yard and peck now and then. */
function chickens(rand) {
  const flock = ["#f4efe6", "#b5652e", "#f4efe6", "#6e3a1f", "#e0a858"].map((c, i) => ({
    ...chicken(c),
    cx: -3 + rand() * 9,
    cz: 6 + rand() * 1.8,
    r: 0.6 + rand() * 1.1,
    speed: (0.25 + rand() * 0.3) * (i % 2 ? 1 : -1),
    phase: rand() * 6,
  }));
  const tick = (time) => {
    flock.forEach((c) => {
      const a = time * c.speed + c.phase;
      c.object.position.set(c.cx + Math.cos(a) * c.r, 0, c.cz + Math.sin(a) * c.r * 0.6);
      c.object.rotation.y = -a + (c.speed > 0 ? 0 : Math.PI);
      const peck = Math.max(0, Math.sin(time * 2.3 + c.phase * 3));
      c.head.rotation.x = peck ** 4 * 1.2;
    });
  };
  tick(0);
  return { object: group(...flock.map((c) => c.object)), tick };
}

function cat() {
  const fur = mat("#e08a3c");
  const tail = animated(group(box(fur, [0.08, 0.08, 0.5], [0, 0, -0.25])));
  tail.position.set(0, 0.32, -0.25);
  const g = group(
    box(fur, [0.3, 0.3, 0.55], [0, 0.05, 0]),
    box(fur, [0.26, 0.24, 0.24], [0, 0.3, 0.32]),
    box(fur, [0.07, 0.1, 0.05], [-0.08, 0.54, 0.34]),
    box(fur, [0.07, 0.1, 0.05], [0.08, 0.54, 0.34]),
    tail,
  );
  g.position.set(3, 1.45, 6.5);
  g.rotation.y = 0.6;
  return { object: g, tick: (time) => { tail.rotation.y = Math.sin(time * 1.4) * 0.6; } };
}

/** Small kapcai motorbike parked under the house. */
function motorbike() {
  const tyre = mat("#1a1b1e");
  const wheel = (z) => {
    const w = cyl(tyre, [0.32, 0.12], [0, 0.32, z]);
    w.rotation.z = Math.PI / 2;
    w.position.y = 0.32;
    return w;
  };
  const g = group(
    wheel(0.65), wheel(-0.65),
    box(mat("#2f6fb5"), [0.34, 0.4, 1.1], [0, 0.45, 0.05]),
    box(mat("#202226"), [0.3, 0.12, 0.6], [0, 0.85, -0.2]),
    box(mat("#c9ccd1"), [0.7, 0.05, 0.05], [0, 1.1, 0.55]),
    box(mat("#c9ccd1"), [0.05, 0.5, 0.05], [0, 0.62, 0.55]),
  );
  g.position.set(-1.6, 0, 1);
  g.rotation.y = 0.9;
  return g;
}

function bananaTree([x, z]) {
  const leaf = mat("#6fa83a");
  const g = group(cyl(mat("#8fa05a"), [0.25, 3.2]));
  for (let i = 0; i < 6; i += 1) {
    const pivot = group(box(leaf, [0.7, 0.05, 2.4], [0, 0, 1.2]));
    pivot.rotation.x = 0.7 + (i % 2) * 0.3;
    const arm = group(pivot);
    arm.rotation.y = (i / 6) * Math.PI * 2;
    arm.position.y = 3.1;
    g.add(arm);
  }
  g.add(box(mat("#c9b23a"), [0.35, 0.6, 0.35], [0.3, 2.3, 0.2]));
  g.position.set(x, 0, z);
  return g;
}

/**
 * Kampung house with a busy yard.
 * @param {{ windows }} shared  day/night materials
 * @param {"wood" | "painted"} styleName
 */
export function homeWith(shared, styleName = "wood") {
  const rand = seeded(styleName === "wood" ? 3 : 9);
  const line = laundry();
  const hens = chickens(rand);
  const puss = cat();
  const g = group(
    house(STYLES[styleName], shared.windows),
    fence(shared.windows, rand),
    line.object,
    hens.object,
    puss.object,
    motorbike(),
    cyl(mat("#7a4a2a"), [0.5, 0.9], [4.6, 0, 7.8]),
    bananaTree([8.5, 6]),
    palm([-8, -2], 0.18, 10),
    palm([7.5, -4], -0.12, 8),
  );
  const tick = (time) => {
    line.tick(time);
    hens.tick(time);
    puss.tick(time);
  };
  return { object: g, focus: [0, 3.5, 3], radius: 13, tick };
}

/** The kampung house where the drive starts. */
export const kampungHouse = (shared) => homeWith(shared, "wood");
/** The family home at the About stop, painted like the houses along the coast. */
export const familyHome = (shared) => homeWith(shared, "painted");
