// Sekolah Mayah as it looks in the game: an abandoned school block, stained and overgrown,
// with boarded windows, a tilted gate sign, dead trees, crows, ground mist and something
// standing in a red-lit window. Local +z faces the viewer.
import { AdditiveBlending, DoubleSide, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from "three";
import { perchedBird } from "./birds.js";
import { animated, box, canvasTexture, cyl, group, mat, seeded, softDot } from "./helpers.js";
import { signPanel } from "./props.js";

const FLOORS = 3;
const FH = 3.6;
const WIDTH = 34;
const COLS = 8;
const WIN_W = 2.4;
const WIN_GAP = 1.6;
const GHOST_WINDOW = { col: 5, floor: 1 };

const colX = (i) => -((COLS - 1) * (WIN_W + WIN_GAP)) / 2 + i * (WIN_W + WIN_GAP);

function weatheredSign() {
  return canvasTexture(1024, 220, (c, w, h) => {
    c.fillStyle = "#3b4048";
    c.fillRect(0, 0, w, h);
    const rand = seeded(4);
    for (let i = 0; i < 26; i += 1) {
      c.fillStyle = `rgba(${90 + rand() * 60}, ${40 + rand() * 20}, 20, ${0.25 + rand() * 0.35})`;
      c.fillRect(rand() * w, rand() * h * 0.5, 6 + rand() * 18, h * (0.3 + rand() * 0.7));
    }
    c.font = '800 100px Geist, "Segoe UI", sans-serif';
    c.textAlign = "center";
    c.fillStyle = "#d9d4c4";
    c.fillText("SEKOLAH MAYAH", w / 2, h * 0.64);
    c.fillStyle = "#7a1010";
    c.fillRect(w * 0.31, h * 0.68, 7, 52);
    c.fillRect(w * 0.64, h * 0.7, 5, 38);
  });
}

/** One window: broken (dark), boarded up, or faintly lit. */
function windowAt(i, f, rand, mats) {
  const x = colX(i);
  const y = f * FH + 1;
  const g = group(box(mats.glass, [WIN_W, 1.6, 0.12], [x, y, 4.52]));
  const roll = rand();
  if (roll < 0.3) {
    const a = box(mats.plank, [WIN_W + 0.3, 0.28, 0.1], [x, y + 0.5, 4.62]);
    const b = box(mats.plank, [WIN_W + 0.3, 0.28, 0.1], [x, y + 0.95, 4.62]);
    a.rotation.z = 0.25;
    b.rotation.z = -0.2;
    g.add(a, b);
  } else if (roll < 0.42) {
    g.add(box(mats.sick, [WIN_W, 1.6, 0.14], [x, y, 4.55]));
  }
  // Rust streaks under every window.
  g.add(box(mats.stain, [0.3 + rand() * 0.5, 0.8 + rand() * 1.2, 0.05], [x + (rand() - 0.5), y - 1.3, 4.53]));
  return g;
}

function block(rand, mats) {
  const g = group(box(mats.wall, [WIDTH, FLOORS * FH, 9], [0, 0, 0]));
  for (let f = 0; f < FLOORS; f += 1) {
    const y = f * FH;
    g.add(box(mats.trim, [WIDTH + 0.4, 0.35, 11.6], [0, y + FH - 0.35, 1.3]));
    g.add(box(mats.trim, [WIDTH, 1, 0.15], [0, y + FH, 7]));
    for (let i = 0; i < COLS; i += 1) {
      if (i === GHOST_WINDOW.col && f === GHOST_WINDOW.floor) continue;
      g.add(windowAt(i, f, rand, mats));
    }
  }
  g.add(box(mats.roof, [WIDTH + 1, 0.6, 10], [0, FLOORS * FH, 0]));
  // Vines hanging from the roof edge and creeping up from the ground.
  for (let i = 0; i < 22; i += 1) {
    const x = -WIDTH / 2 + rand() * WIDTH;
    const len = 1 + rand() * 4;
    g.add(box(mats.vine, [0.5 + rand() * 1.2, len, 0.2], [x, FLOORS * FH - len + 0.4, 7.1]));
    if (i % 2) g.add(box(mats.vine, [0.8 + rand(), 0.6 + rand() * 2.2, 0.25], [x, 0, 4.6]));
  }
  return g;
}

/** The figure in the red window. It is there, then it is not. */
function ghostWindow() {
  const x = colX(GHOST_WINDOW.col);
  const y = GHOST_WINDOW.floor * FH + 1;
  const red = new MeshLambertMaterial({ color: "#3a0808", emissive: "#ff2a2a", emissiveIntensity: 0.6 });
  const dress = new MeshBasicMaterial({ color: "#e9ecef", transparent: true });
  const hair = new MeshBasicMaterial({ color: "#050505", transparent: true });
  const figure = animated(group(
    box(dress, [0.7, 1.1, 0.1], [0, 0, 0]),
    box(dress, [0.34, 0.36, 0.1], [0, 1.0, 0]),
    box(hair, [0.5, 1.2, 0.1], [0, 0.35, 0.03]),
    box(hair, [0.36, 0.2, 0.1], [0, 1.28, 0.03]),
  ));
  figure.position.set(x + 0.3, y, 4.6);
  const g = group(box(red, [WIN_W, 1.6, 0.12], [x, y, 4.52]), figure);
  const tick = (time, night) => {
    // Shows for about 3 seconds in every 9, drifting slightly sideways while it does.
    const cycle = time % 9;
    const shown = cycle > 5.5 && cycle < 8.5;
    dress.opacity = shown ? 0.9 : 0;
    hair.opacity = shown ? 1 : 0;
    figure.position.x = x + 0.3 - (shown ? (cycle - 5.5) * 0.15 : 0);
    const flicker = Math.sin(time * 19) * Math.sin(time * 5.1) > 0.4 ? 0.25 : 1;
    red.emissiveIntensity = (0.35 + night * 0.9) * flicker;
  };
  return { object: g, tick };
}

function deadTree([x, z], rand, bark) {
  const g = group(cyl(bark, [0.32, 6.5]));
  for (let i = 0; i < 6; i += 1) {
    const len = 1.8 + rand() * 2.4;
    const branch = box(bark, [0.16, len, 0.16], [0, 0, 0]);
    const arm = group(branch);
    arm.position.y = 3 + rand() * 3.2;
    arm.rotation.set((rand() - 0.5) * 1.6, rand() * Math.PI * 2, 0.5 + rand() * 0.6);
    g.add(arm);
  }
  g.position.set(x, 0, z);
  g.rotation.z = (rand() - 0.5) * 0.15;
  return g;
}

function gate(mats) {
  const g = group(box(mats.pillar, [1, 3.4, 1], [-6, 0, 0]), box(mats.pillar, [1, 3.2, 1], [6, 0, 0]));
  // Broken boundary wall with gaps.
  [-17, -11, 11, 17].forEach((x, i) => g.add(box(mats.pillar, [5 + (i % 2) * 2, 1.1 - (i % 3) * 0.25, 0.4], [x, 0, 0])));
  const sign = signPanel(weatheredSign(), [11, 2.36], [0, 4.4, 0.3]);
  sign.rotation.z = -0.07;
  g.add(sign, box(mats.plank, [11.4, 2.7, 0.2], [0, 3.05, 0.15]));
  const crowA = perchedBird("crow");
  crowA.position.set(-4.2, 5.75, 0.3);
  crowA.rotation.y = 0.5;
  const crowB = perchedBird("crow");
  crowB.position.set(5.9, 3.2, 0);
  crowB.rotation.y = -0.8;
  g.add(crowA, crowB);
  g.position.set(0, 0, 11);
  return g;
}

/** Low mist that drifts over the school grounds; thicker at night. */
function mist() {
  const material = new MeshBasicMaterial({
    map: softDot("rgba(200,205,215,1)", "rgba(200,205,215,0)"),
    transparent: true, depthWrite: false, side: DoubleSide, opacity: 0.4,
  });
  const rand = seeded(21);
  const puffs = Array.from({ length: 12 }, () => {
    const p = new Mesh(new PlaneGeometry(16, 5), material);
    p.position.set(-24 + rand() * 48, 1 + rand() * 1.5, 2 + rand() * 14);
    p.userData.base = p.position.x;
    p.userData.speed = 0.3 + rand() * 0.5;
    p.userData.noCast = true;
    return p;
  });
  const g = animated(group(...puffs));
  g.userData.overRoad = true;
  const tick = (time, night) => {
    material.opacity = 0.28 + night * 0.25;
    puffs.forEach((p, i) => {
      p.position.x = p.userData.base + Math.sin(time * 0.1 * p.userData.speed + i) * 4;
    });
  };
  return { object: g, tick };
}

/** Flickering lamp by the gate, the only light the school still has. */
function brokenLamp() {
  const bulb = new MeshBasicMaterial({ color: "#ffe9b0", transparent: true, blending: AdditiveBlending });
  const g = group(cyl(mat("#3a3d42"), [0.12, 6]), box(mat("#3a3d42"), [1.4, 0.12, 0.12], [0.6, 6, 0]));
  const lamp = new Mesh(new PlaneGeometry(0.6, 0.6), bulb);
  lamp.position.set(1.2, 5.8, 0.1);
  g.add(lamp);
  g.position.set(9, 0, 13);
  const tick = (time, night) => {
    const on = Math.sin(time * 13) + Math.sin(time * 3.7) > 0.3;
    bulb.opacity = on ? 0.4 + night * 0.6 : 0.05;
  };
  return { object: g, tick };
}

/** Dark storm clouds that hang low over the school even on a sunny day. */
function gloom(rand) {
  const cloud = new MeshLambertMaterial({ color: "#555a66", flatShading: true });
  const g = group();
  g.userData.overRoad = true;
  for (let i = 0; i < 9; i += 1) {
    const puff = new Mesh(new IcosahedronGeometry(1, 0), cloud);
    const s = 3 + rand() * 3;
    puff.scale.set(s * 1.6, s * 0.7, s);
    puff.position.set(-24 + i * 6, 30 + rand() * 5, -14 + rand() * 6);
    puff.userData.noCast = true;
    g.add(puff);
  }
  return g;
}

export function hauntedSchool() {
  const rand = seeded(13);
  const mats = {
    // A faint green glow keeps the block visible (and wrong) after dark.
    wall: new MeshLambertMaterial({ color: "#9a9482", emissive: "#3c5a48", emissiveIntensity: 0.35, flatShading: true }), trim: mat("#3c4a5c"), roof: mat("#2f3a40"), glass: mat("#111315"),
    plank: mat("#5a4632"), stain: mat("#5e5546"), vine: mat("#3f5a2c"), pillar: mat("#8c877a"),
    sick: new MeshLambertMaterial({ color: "#1b2a24", emissive: "#7fd8a8", emissiveIntensity: 0.2, flatShading: true }),
  };
  const bark = mat("#3b3028");
  const ghost = ghostWindow();
  const fog = mist();
  const lamp = brokenLamp();
  const ground = box(mat("#6f6a52"), [56, 0.06, 30], [0, 0, 2]);
  ground.userData.noCast = true;
  const roofCrow = perchedBird("crow");
  roofCrow.position.set(-9, FLOORS * FH + 0.6, 4.8);
  const g = group(
    ground, block(rand, mats), ghost.object, gate(mats), fog.object, lamp.object, gloom(rand), roofCrow,
    deadTree([-24, 8], rand, bark), deadTree([22, 10], rand, bark), deadTree([-13, 14], rand, bark),
  );
  const tick = (time, night) => {
    ghost.tick(time, night);
    fog.tick(time, night);
    lamp.tick(time, night);
    mats.sick.emissiveIntensity = night * (Math.sin(time * 23) * Math.sin(time * 7.3) > 0.35 ? 0.1 : 0.7) + 0.1;
  };
  return { object: g, focus: [0, 6, 4], radius: 30, tick };
}
