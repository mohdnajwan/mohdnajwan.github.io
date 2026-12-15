// Office tower, kopitiam row and the Penang sign. Same contract as the other landmarks.
import { Mesh, MeshBasicMaterial, SphereGeometry } from "three";
import { box, cyl, group, mat, signTexture } from "./helpers.js";
import { kopitiamLife } from "./kopitiam.js";
import { palm, signPanel, windowRow } from "./props.js";

/** Glass office tower on a podium, with a blinking aircraft light: where the day job happens. */
export function officeTower({ windows }) {
  const glass = mat("#7da3c2");
  const g = group(box(mat("#cfd3d8"), [26, 6, 20], [0, 0, 0]), box(glass, [15, 58, 15], [0, 6, -1]));
  for (let y = 9; y < 62; y += 3.4) {
    g.add(box(windows, [15.3, 1.1, 15.3], [0, y, -1]));
  }
  g.add(box(mat("#3f5568"), [10, 6, 10], [0, 64, -1]), cyl(mat("#c9ccd1"), [0.2, 10], [0, 70, -1]));

  const light = new MeshBasicMaterial({ color: "#ff3b3b", transparent: true });
  const beacon = new Mesh(new SphereGeometry(0.6, 8, 6), light);
  beacon.position.set(0, 80.2, -1);
  g.add(beacon);

  const tex = signTexture(1024, 200, "#14161a", [
    { text: "INFOPRO · SINCE 2020", size: 80, color: "#f3f1ea", gap: 130, x: 512, align: "center" },
  ]);
  g.add(signPanel(tex, [18, 3.5], [0, 3.4, 10.05]));
  const tick = (time, night) => {
    light.opacity = 0.25 + 0.75 * night * (Math.sin(time * 3) > 0.6 ? 1 : 0.15);
  };
  return { object: g, focus: [0, 18, 0], radius: 20, tick };
}

const SHOP_COLOURS = ["#9fd3c0", "#f0b7b0", "#f2d58a", "#a9c6e8", "#efe3c8"];

/** A row of five pre-war shophouses; the middle one is the kopitiam, open and busy. */
export function shophouses({ windows }) {
  const g = group();
  SHOP_COLOURS.forEach((colour, i) => {
    const x = (i - 2) * 7;
    g.add(shopfront(colour, windows, x, i === 2));
  });
  const life = kopitiamLife({ windows });
  g.add(life.object, palm([-21, 6], 0.1, 9));
  return { object: g, focus: [0, 4, 6], radius: 22, tick: life.tick };
}

function shopfront(colour, windows, x, isKopitiam) {
  const wall = mat(colour);
  const trim = mat("#f7f3ea");
  const g = group(box(wall, [7, 9, 12], [0, 0, 0]));
  g.add(box(mat("#3a3530"), [5.6, 3.4, 0.1], [0, 0, 6.02]));
  g.add(box(trim, [7.2, 0.4, 2.4], [0, 3.6, 7]));
  g.add(windowRow(windows, { count: 2, w: 1.6, h: 2.2, gap: 1.2, y: 5.6, z: 6.03 }));
  g.add(box(trim, [7.4, 0.8, 0.5], [0, 9, 5.8]));
  if (isKopitiam) {
    const tex = signTexture(512, 128, "#b3261e", [
      { text: "KOPITIAM", size: 76, color: "#ffd65a", gap: 92, x: 256, align: "center" },
    ]);
    g.add(signPanel(tex, [6.4, 1.6], [0, 4.6, 8.25]));
  }
  g.position.x = x;
  return g;
}

/** Green expressway sign at the end of the drive: next stop, Penang. */
export function penangSign() {
  const tex = signTexture(1024, 420, "#0f6b3d", [
    { text: "Pulau Pinang  ↑", size: 104, color: "#ffffff", gap: 150, x: 60 },
    { text: "Contact  →", size: 104, color: "#ffffff", gap: 150, x: 60 },
  ]);
  const steel = mat("#c9ccd1");
  const g = group(cyl(steel, [0.3, 9], [-4.5, 0, -0.8]), cyl(steel, [0.3, 9], [4.5, 0, -0.8]));
  g.add(box(mat("#e9ecef"), [12.4, 5.4, 0.3], [0, 4.6, -0.2]));
  g.add(signPanel(tex, [12, 5], [0, 7.3, 0]));
  return { object: g, focus: [0, 6, 0], radius: 8 };
}
