import { Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from "three";
import { box, cyl, group, mat } from "./helpers.js";
import { PALETTE } from "./palette.js";

/**
 * Materials shared by every landmark that react to day and night:
 * lit windows and small signal lights.
 */
export function createSharedMats(themer) {
  const windows = new MeshLambertMaterial({ color: "#34404f", emissive: "#ffc56b", flatShading: true });
  themer.add(windows, "emissiveIntensity", PALETTE.windowGlow);

  const darkWindows = new MeshLambertMaterial({ color: "#2b3340", emissive: "#8fb4ff", flatShading: true });
  themer.add(darkWindows, "emissiveIntensity", [0, 0.12]);

  return { windows, darkWindows };
}

/** A row of window panes on the front face (+z) of a building. */
export function windowRow(material, { count, w, h, gap, y, z, x0 }) {
  const g = group();
  const start = x0 ?? -((count - 1) * (w + gap)) / 2;
  for (let i = 0; i < count; i += 1) {
    g.add(box(material, [w, h, 0.12], [start + i * (w + gap), y, z]));
  }
  return g;
}

/** Pitched roof from two sloped slabs meeting at a ridge along x. */
export function pitchedRoof(material, { width, depth, rise, y, overhang = 0.6 }) {
  const half = depth / 2 + overhang;
  const slope = Math.hypot(half, rise);
  const angle = Math.atan2(rise, half);
  const g = group();
  [-1, 1].forEach((side) => {
    const slab = box(material, [width + overhang * 2, 0.3, slope], [0, 0, 0]);
    slab.position.set(0, y + rise / 2, (side * half) / 2);
    slab.rotation.x = side * angle;
    g.add(slab);
  });
  return g;
}

/** Coconut palm: leaning trunk and a crown of drooping fronds. */
export function palm([x, z], lean = 0.15, height = 9) {
  const trunkMat = mat("#8a6a48");
  const leafMat = mat("#4f8a3c");
  const g = group();
  const trunk = cyl(trunkMat, [0.35, height]);
  trunk.rotation.z = lean;
  g.add(trunk);
  const top = group();
  // The trunk rotates about its middle, so its top sits half a length from there.
  top.position.set((-Math.sin(lean) * height) / 2, height / 2 + (Math.cos(lean) * height) / 2, 0);
  for (let i = 0; i < 7; i += 1) {
    const pivot = group(box(leafMat, [0.9, 0.12, 4.2], [0, 0, 2.1]));
    pivot.rotation.x = 0.45 + (i % 2) * 0.15;
    const arm = group(pivot);
    arm.rotation.y = (i / 7) * Math.PI * 2;
    top.add(arm);
  }
  g.add(top);
  g.position.set(x, 0, z);
  return g;
}

/** Flat textured panel facing +z, unaffected by light (reads as a lit sign). */
export function signPanel(texture, [w, h], [x, y, z]) {
  const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  m.position.set(x, y, z);
  return m;
}

/** Plastic stool and round kopitiam table set. */
export function tableSet([x, z]) {
  const top = mat("#f4f1ea");
  const stool = mat("#d8443a");
  const g = group(cyl(mat("#9aa0a6"), [0.08, 1.1]), cyl(top, [0.75, 0.08], [0, 1.1, 0]));
  [0, 1, 2, 3].forEach((i) => {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    g.add(cyl(stool, [0.28, 0.65], [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25]));
  });
  g.position.set(x, 0, z);
  return g;
}
