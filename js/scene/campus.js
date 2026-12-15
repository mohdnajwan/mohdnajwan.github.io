// University campus at the About stop: a white faculty block with a columned entrance,
// a clock tower, flags, a lawn sign and a giant mortarboard. Local +z faces the viewer.
import { CylinderGeometry, DoubleSide, Mesh } from "three";
import { box, canvasTexture, cyl, group, mat, signTexture } from "./helpers.js";
import { signPanel, windowRow } from "./props.js";

const FLAG_COLOURS = [["#5b2a86", "#f2c14e"], ["#cc0001", "#ffffff"], ["#1f4f8f", "#f2c14e"]];

function clockFace() {
  return canvasTexture(256, 256, (c, w) => {
    c.fillStyle = "#f7f3ea";
    c.beginPath();
    c.arc(w / 2, w / 2, w * 0.46, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#2a2a2e";
    c.lineWidth = 8;
    c.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      c.fillStyle = "#2a2a2e";
      c.fillRect(w / 2 + Math.cos(a) * w * 0.36 - 5, w / 2 + Math.sin(a) * w * 0.36 - 5, 10, 10);
    }
    c.lineCap = "round";
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(w / 2, w / 2);
    c.lineTo(w / 2, w * 0.24);
    c.moveTo(w / 2, w / 2);
    c.lineTo(w * 0.68, w * 0.58);
    c.stroke();
  });
}

/** Triangular gable over the entrance, made from a three-sided prism. */
function pediment(material, width, y, z) {
  const prism = new Mesh(new CylinderGeometry(1, 1, 1, 3), material);
  prism.rotation.set(Math.PI / 2, 0, Math.PI);
  prism.scale.set(width / 1.73, 1.2, 1.4);
  prism.position.set(0, y + 0.5, z);
  return prism;
}

function facultyBlock(windows) {
  const white = mat("#eef0f2");
  const stone = mat("#d8d4ca");
  const roof = mat("#3f6fa8");
  const g = group(box(white, [36, 11, 14], [0, 0, 0]), box(roof, [37, 0.7, 15], [0, 11, 0]));
  [0, 1, 2].forEach((f) => g.add(windowRow(windows, { count: 9, w: 2.2, h: 1.8, gap: 1.6, y: 1.4 + f * 3.4, z: 7.02 })));
  // Entrance: steps, six columns, an entablature and a gable.
  [0, 1, 2].forEach((i) => g.add(box(stone, [16 - i, 0.3, 3 - i * 0.6], [0, i * 0.3, 9.2 - i * 0.3])));
  [-6, -3.6, -1.2, 1.2, 3.6, 6].forEach((x) => g.add(cyl(white, [0.45, 8], [x, 0.9, 9.4])));
  g.add(box(stone, [15, 1, 2.6], [0, 8.9, 9.1]), pediment(roof, 15, 9.9, 9.1));
  return g;
}

function clockTower() {
  const white = mat("#eef0f2");
  const roof = new Mesh(new CylinderGeometry(0, 3.4, 4.5, 4), mat("#3f6fa8"));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 24.2;
  const g = group(box(white, [4.6, 22, 4.6], [0, 0, 0]), box(mat("#d8d4ca"), [5.2, 0.6, 5.2], [0, 21.4, 0]), roof);
  g.add(signPanel(clockFace(), [3.4, 3.4], [0, 18.4, 2.32]));
  g.position.set(-12, 0, 2);
  return g;
}

function flags() {
  const g = group();
  FLAG_COLOURS.forEach(([a, b], i) => {
    const tex = canvasTexture(120, 80, (c, w, h) => {
      c.fillStyle = a;
      c.fillRect(0, 0, w, h);
      c.fillStyle = b;
      c.fillRect(0, h * 0.4, w, h * 0.2);
    });
    const cloth = signPanel(tex, [2.4, 1.6], [1.2, 9.6, 0]);
    cloth.material.side = DoubleSide;
    g.add(cyl(mat("#c9ccd1"), [0.08, 10.5], [i * 3, 0, 0]));
    cloth.position.x += i * 3;
    g.add(cloth);
  });
  g.position.set(10, 0, 17);
  return g;
}

/** A mortarboard sculpture on a plinth: graduation, made concrete. */
function mortarboard() {
  const black = mat("#1c1d22");
  const tassel = mat("#f2c14e");
  const board = box(black, [3.6, 0.2, 3.6], [0, 3.3, 0]);
  board.rotation.y = Math.PI / 4;
  return group(
    box(mat("#d8d4ca"), [2.4, 1.6, 2.4], [0, 0, 0]),
    cyl(black, [1.1, 1.7], [0, 1.6, 0]),
    board,
    box(tassel, [0.12, 0.12, 2.2], [0.8, 3.45, 0.4]),
    box(tassel, [0.16, 1.2, 0.16], [1.6, 2.3, 1.4]),
  );
}

function lawnSign() {
  const tex = signTexture(1024, 300, "#5b2a86", [
    { text: "UiTM", size: 190, color: "#f2c14e", gap: 215, x: 512, align: "center" },
  ]);
  return group(box(mat("#d8d4ca"), [11, 1.2, 1], [0, 0, 0]), signPanel(tex, [10, 2.9], [0, 2.6, 0.52]), box(mat("#d8d4ca"), [10.6, 3.4, 0.6], [0, 0.9, 0.1]));
}

export function university({ windows }) {
  const lawn = box(mat("#7fb04a"), [52, 0.08, 30], [0, 0, 8]);
  lawn.userData.noCast = true;
  const sign = lawnSign();
  sign.position.set(-7, 0, 19);
  const cap = mortarboard();
  cap.position.set(3, 0, 18);
  const path = box(mat("#d8d4ca"), [4, 0.1, 14], [0, 0, 16]);
  path.userData.noCast = true;
  const g = group(lawn, path, facultyBlock(windows), clockTower(), flags(), sign, cap);
  return { object: g, focus: [0, 8, 6], radius: 28 };
}
