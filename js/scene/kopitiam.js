// Life around the kopitiam: customers at the tables, a waiter with a tray, a teh tarik man
// pulling tea, a satay grill with smoke, swinging lanterns, string lights, a striped awning,
// a bicycle and a sleeping cat. Local space matches shophouses(): shop fronts face +z at z = 6.
import { AdditiveBlending, DoubleSide, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from "three";
import { animated, box, canvasTexture, cyl, group, mat, seeded, softDot } from "./helpers.js";
import { tableSet } from "./props.js";

const SHIRTS = ["#2f6fb5", "#f2c14e", "#e9ecef", "#2f9e6e", "#d0663f", "#7a4cc2", "#d62839"];
const SKIN = ["#c68642", "#8d5524", "#e0ac69", "#a8754a"];
const TABLES = [[-3, 9.5], [3.5, 10], [0, 12.5], [-6.5, 12]];
const STOOL_RADIUS = 1.25;
const SEAT_HEIGHT = 0.65;

/** A low-poly person. Arms and legs hang from joints so they can swing. */
function person(rand, { seated = false, shirt } = {}) {
  const top = mat(shirt ?? SHIRTS[Math.floor(rand() * SHIRTS.length)]);
  const skin = mat(SKIN[Math.floor(rand() * SKIN.length)]);
  const trousers = mat(rand() < 0.5 ? "#2b2f38" : "#5a4a3a");
  const limb = (m, len, x, y) => {
    const joint = animated(group(box(m, [0.16, len, 0.16], [0, -len, 0])));
    joint.position.set(x, y, 0);
    return joint;
  };
  const hip = seated ? SEAT_HEIGHT : 0.85;
  const legL = limb(trousers, seated ? 0.45 : 0.85, -0.12, hip);
  const legR = limb(trousers, seated ? 0.45 : 0.85, 0.12, hip);
  if (seated) {
    legL.rotation.x = -1.45;
    legR.rotation.x = -1.45;
  }
  const armL = limb(top, 0.6, -0.3, hip + 0.68);
  const armR = limb(top, 0.6, 0.3, hip + 0.68);
  const head = animated(group(box(skin, [0.3, 0.32, 0.3], [0, 0, 0]), box(mat("#1a1612"), [0.32, 0.1, 0.32], [0, 0.28, 0])));
  head.position.set(0, hip + 0.75, 0);
  const g = animated(group(box(top, [0.5, 0.72, 0.3], [0, hip, 0]), legL, legR, armL, armR, head));
  return { object: g, armL, armR, legL, legR, head };
}

/** Two or three customers round each table, sipping and chatting at their own pace. */
function customers(rand) {
  const tables = TABLES.map(([x, z]) => tableSet([x, z]));
  const people = [];
  TABLES.forEach(([x, z], ti) => {
    const seats = 2 + (ti % 2);
    for (let s = 0; s < seats; s += 1) {
      const a = (s / 4) * Math.PI * 2 + 0.4;
      const p = person(rand, { seated: true });
      p.object.position.set(x + Math.cos(a) * STOOL_RADIUS, 0, z + Math.sin(a) * STOOL_RADIUS);
      p.object.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
      p.phase = rand() * 10;
      people.push(p);
    }
  });
  const tick = (time) => {
    people.forEach((p) => {
      const sip = Math.max(0, Math.sin(time * 0.6 + p.phase)) ** 6;
      p.armR.rotation.x = -0.4 - sip * 1.9;
      p.armL.rotation.x = -0.5;
      p.head.rotation.y = Math.sin(time * 0.9 + p.phase) * 0.35;
      p.head.rotation.x = -sip * 0.3;
    });
  };
  return { object: group(...tables, ...people.map((p) => p.object)), tick };
}

/** Waiter walking up and down the five-foot way with a tray. */
function waiter(rand) {
  const w = person(rand, { shirt: "#f4f1ea" });
  const tray = group(cyl(mat("#c9ccd1"), [0.32, 0.04]), cyl(mat("#c58a4a"), [0.07, 0.14], [0.1, 0.04, 0]), cyl(mat("#3a2a1e"), [0.07, 0.14], [-0.12, 0.04, 0.05]));
  tray.position.set(0.45, 1.75, 0.25);
  w.object.add(tray);
  w.armR.rotation.x = -1.6;
  const PATH = 13;
  const tick = (time) => {
    const u = (time * 0.09) % 2;
    const along = u < 1 ? u : 2 - u;
    w.object.position.set(-PATH / 2 + along * PATH, 0, 8.2);
    w.object.rotation.y = u < 1 ? Math.PI / 2 : -Math.PI / 2;
    const step = Math.sin(time * 6);
    w.legL.rotation.x = step * 0.5;
    w.legR.rotation.x = -step * 0.5;
    w.armL.rotation.x = -step * 0.4;
  };
  return { object: w.object, tick };
}

/** Teh tarik: tea poured from mug to mug in a long stream, arms going up and down. */
function tehTarik(rand) {
  const man = person(rand, { shirt: "#e9ecef" });
  const counter = box(mat("#8a5a34"), [2, 1, 0.9], [0, 0, 0.6]);
  const streamMat = new MeshLambertMaterial({ color: "#c58a4a", emissive: "#5a3410", emissiveIntensity: 0.3 });
  const stream = animated(new Mesh(new PlaneGeometry(0.06, 1), streamMat));
  const highMug = cyl(mat("#f4f1ea"), [0.1, 0.18], [0, -0.1, 0]);
  const lowMug = cyl(mat("#f4f1ea"), [0.11, 0.2], [0, -0.1, 0]);
  man.armR.add(highMug);
  man.armL.add(lowMug);
  highMug.position.y = -0.65;
  lowMug.position.y = -0.65;
  const g = group(counter, man.object, stream);
  g.position.set(5.6, 0, 7.4);
  g.rotation.y = -0.4;
  const tick = (time) => {
    const pull = (Math.sin(time * 1.8) + 1) / 2;
    man.armR.rotation.x = -2.2 - pull * 0.6;
    man.armL.rotation.x = -0.9;
    const top = 2.2 + pull * 0.55;
    const bottom = 1.25;
    stream.scale.y = top - bottom;
    stream.position.set(0.32, (top + bottom) / 2, 0.45);
  };
  return { object: g, tick };
}

/** Satay grill: glowing coals, someone fanning them, smoke curling up. */
function satay(rand) {
  const coals = new MeshLambertMaterial({ color: "#3a1a0a", emissive: "#ff6a1a", emissiveIntensity: 0.9 });
  const grill = group(box(mat("#3a3d42"), [2.2, 0.9, 0.7], [0, 0, 0]), box(coals, [2, 0.08, 0.55], [0, 0.9, 0]));
  for (let i = 0; i < 8; i += 1) grill.add(box(mat("#a5642c"), [0.06, 0.06, 0.9], [-0.85 + i * 0.24, 1.0, 0]));
  const cook = person(rand, { shirt: "#d62839" });
  cook.object.position.set(0, 0, -0.9);
  const smokeMat = new MeshBasicMaterial({ map: softDot("rgba(230,230,230,1)", "rgba(230,230,230,0)"), transparent: true, depthWrite: false, opacity: 0.35 });
  const puffs = Array.from({ length: 6 }, (_, i) => {
    const puff = new Mesh(new PlaneGeometry(1, 1), smokeMat);
    puff.userData.offset = i / 6;
    return puff;
  });
  const smoke = animated(group(...puffs));
  const g = group(grill, cook.object, smoke);
  g.position.set(-9.5, 0, 9.5);
  const tick = (time, night) => {
    coals.emissiveIntensity = 0.7 + Math.sin(time * 9) * 0.15 + night * 0.6;
    cook.armR.rotation.x = -1.2 + Math.sin(time * 8) * 0.5;
    puffs.forEach((p) => {
      const u = (time * 0.25 + p.userData.offset) % 1;
      p.position.set(Math.sin(u * 6 + p.userData.offset * 9) * 0.4, 1.3 + u * 4, 0);
      p.scale.setScalar(0.6 + u * 1.8);
    });
  };
  return { object: g, tick };
}

/** Red lanterns along the canopy edge, swinging a little out of step. */
function lanterns() {
  const red = new MeshLambertMaterial({ color: "#d62839", emissive: "#ff3a2a", emissiveIntensity: 0.3 });
  const gold = mat("#f2c14e");
  const list = [-14, -7, -2.5, 2.5, 7, 14].map((x) => {
    const lantern = animated(group(box(gold, [0.03, 0.5, 0.03], [0, -0.5, 0]), box(red, [0.55, 0.6, 0.55], [0, -1.1, 0]), box(gold, [0.12, 0.18, 0.12], [0, -1.3, 0])));
    lantern.position.set(x, 3.6, 8.1);
    return lantern;
  });
  const tick = (time, night) => {
    red.emissiveIntensity = 0.3 + night * 1.2;
    list.forEach((l, i) => {
      l.rotation.z = Math.sin(time * 1.3 + i * 1.7) * 0.12;
      l.rotation.x = Math.sin(time * 0.9 + i) * 0.06;
    });
  };
  return { object: group(...list), tick };
}

function stringLights(windows) {
  const g = group();
  for (let x = -17; x <= 17; x += 0.9) {
    const sag = Math.cos(((x % 7) / 7) * Math.PI) * 0.15;
    g.add(box(windows, [0.12, 0.12, 0.12], [x, 3.35 - Math.abs(sag), 8.2]));
  }
  return g;
}

function awning() {
  const tex = canvasTexture(256, 64, (c, w, h) => {
    for (let i = 0; i < 8; i += 1) {
      c.fillStyle = i % 2 ? "#f4f1ea" : "#2f9e6e";
      c.fillRect((i * w) / 8, 0, w / 8 + 1, h);
    }
    c.fillStyle = "#f4f1ea";
    for (let i = 0; i < 16; i += 1) {
      c.beginPath();
      c.arc((i + 0.5) * (w / 16), h, w / 32, Math.PI, 0);
      c.fill();
    }
  });
  const m = new Mesh(new PlaneGeometry(6.6, 1.6), new MeshLambertMaterial({ map: tex, side: DoubleSide }));
  m.position.set(0, 3.1, 7.2);
  m.rotation.x = -0.9;
  return m;
}

function bicycle() {
  const frame = mat("#2f6fb5");
  const wheel = (x) => {
    const w = cyl(mat("#1a1b1e"), [0.36, 0.06]);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.36, 0);
    return w;
  };
  const g = group(wheel(-0.55), wheel(0.55), box(frame, [1.1, 0.06, 0.06], [0, 0.62, 0]), box(frame, [0.06, 0.45, 0.06], [-0.2, 0.36, 0]), box(mat("#202226"), [0.3, 0.06, 0.14], [-0.25, 0.85, 0]), box(frame, [0.06, 0.5, 0.06], [0.5, 0.62, 0]));
  g.position.set(12, 0, 8.6);
  g.rotation.y = 0.3;
  return g;
}

function sleepingCat() {
  const fur = mat("#3a3a3a");
  const cat = group(box(fur, [0.5, 0.22, 0.3], [0, 0, 0]), box(fur, [0.2, 0.18, 0.2], [0.3, 0, 0.05]), box(mat("#f4f1ea"), [0.06, 0.06, 0.24], [-0.27, 0.05, 0.08]));
  cat.position.set(-4.6, 0, 7.4);
  cat.rotation.y = 0.5;
  return cat;
}

/** Everything that makes the kopitiam row feel open for business. */
export function kopitiamLife({ windows }) {
  const rand = seeded(42);
  const parts = [customers(rand), waiter(rand), tehTarik(rand), satay(rand), lanterns()];
  const glow = new Mesh(
    new PlaneGeometry(6, 6),
    new MeshBasicMaterial({ map: softDot("rgba(255,120,40,0.7)", "rgba(255,120,40,0)"), transparent: true, depthWrite: false, blending: AdditiveBlending }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(-9.5, 0.1, 9.5);
  const g = group(...parts.map((p) => p.object), stringLights(windows), awning(), bicycle(), sleepingCat(), glow);
  const tick = (time, night) => {
    parts.forEach((p) => p.tick(time, night));
    glow.material.opacity = 0.2 + night * 0.8;
  };
  return { object: g, tick };
}
