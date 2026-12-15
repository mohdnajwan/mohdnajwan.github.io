import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  SRGBColorSpace,
} from "three";

// One unit box and cylinder, scaled per mesh. Keeps memory flat for many props.
const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_CYL = new CylinderGeometry(0.5, 0.5, 1, 8);
const materials = new Map();

/** Flat-shaded material, cached by colour so identical props share one. */
export function mat(color, opts = {}) {
  const key = `${color}|${JSON.stringify(opts)}`;
  if (!materials.has(key)) {
    materials.set(key, new MeshLambertMaterial({ color, flatShading: true, ...opts }));
  }
  return materials.get(key);
}

/** Box whose base sits on y (not centred), which is how buildings are measured. */
export function box(material, [w, h, d], [x = 0, y = 0, z = 0] = []) {
  const m = new Mesh(UNIT_BOX, material);
  m.scale.set(w, h, d);
  m.position.set(x, y + h / 2, z);
  return m;
}

/** Upright cylinder with its base on y. */
export function cyl(material, [r, h], [x = 0, y = 0, z = 0] = []) {
  const m = new Mesh(UNIT_CYL, material);
  m.scale.set(r * 2, h, r * 2);
  m.position.set(x, y + h / 2, z);
  return m;
}

export function group(...children) {
  const g = new Group();
  children.forEach((c) => g.add(c));
  return g;
}

/**
 * Static props never move: skip their per-frame matrix work.
 * Anything marked with animated() keeps updating, along with everything inside it.
 */
export function freeze(root) {
  root.updateMatrixWorld(true);
  const visit = (o) => {
    if (o.userData.animated) return;
    o.matrixAutoUpdate = false;
    o.children.forEach(visit);
  };
  visit(root);
  return root;
}

/** Mark an object that moves every frame, so freeze() leaves it alone. */
export function animated(object) {
  object.userData.animated = true;
  return object;
}

/** Small seeded random generator so the town looks the same on every visit. */
export function seeded(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw onto a canvas and wrap it as a texture (signs, glows). */
export function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Soft round dot used for lamp halos, stars and the blob shadow. */
export function softDot(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  return canvasTexture(64, 64, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, inner);
    r.addColorStop(1, outer);
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
}

/** Text sign texture. lines: [{ text, size, color, weight }] drawn top to bottom. */
export function signTexture(w, h, bg, lines) {
  return canvasTexture(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    let y = 0;
    for (const l of lines) {
      y += l.gap ?? l.size * 1.25;
      g.font = `${l.weight ?? 700} ${l.size}px Geist, "Segoe UI", system-ui, sans-serif`;
      g.fillStyle = l.color;
      g.textAlign = l.align ?? "left";
      g.fillText(l.text, l.x ?? 40, y);
    }
  });
}
