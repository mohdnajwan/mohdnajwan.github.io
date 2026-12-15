// Landmarks for the racing stop.
// Each builder returns { object, focus, radius, tick? }.
// Local +z faces the road; focus is what the camera looks at, in local space.
import { box, canvasTexture, group, mat } from "./helpers.js";
import { signPanel } from "./props.js";

/** Start/finish gantry spanning the road, plus a pit garage with a telemetry screen. */
export function raceGantry() {
  const tex = canvasTexture(1024, 160, (c, w, h) => {
    const s = h / 2;
    for (let x = 0; x < w; x += s) {
      for (let y = 0; y < h; y += s) {
        c.fillStyle = (x / s + y / s) % 2 ? "#111" : "#f2f2f2";
        c.fillRect(x, y, s, s);
      }
    }
    c.fillStyle = "#d62839";
    c.fillRect(w * 0.22, 0, w * 0.56, h);
    c.font = '800 70px Geist, "Segoe UI", sans-serif';
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.fillText("START · FINISH", w / 2, h * 0.7);
  });
  const steel = mat("#e9eaec");
  const g = group(box(steel, [1, 8, 1], [0, 0, -7.5]), box(steel, [1, 8, 1], [0, 0, 7.5]));
  g.add(box(mat("#24272c"), [1.2, 2, 16], [0, 7, 0]));
  const sign = signPanel(tex, [15, 1.9], [0.62, 8, 0]);
  sign.rotation.y = Math.PI / 2;
  g.add(sign);
  return { object: g, focus: [0, 5, 0], radius: 9 };
}

/** Pit garage on the roadside with a lap comparison screen. */
export function pitGarage({ windows }) {
  const g = group(box(mat("#d4d7db"), [22, 6, 10], [0, 0, 0]), box(mat("#25282d"), [23, 0.5, 11], [0, 6, 0.5]));
  [-7, 0, 7].forEach((x) => g.add(box(windows, [5.5, 4.2, 0.12], [x, 0, 5.02])));
  g.add(signPanel(telemetryScreen(), [10, 4], [0, 9, 0]), box(mat("#25282d"), [10.6, 4.6, 0.3], [0, 6.7, -0.2]));
  return { object: g, focus: [0, 5, 0], radius: 14 };
}

export function telemetryScreen() {
  return canvasTexture(640, 256, (c, w, h) => {
    c.fillStyle = "#0b0d10";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,.08)";
    for (let x = 0; x < w; x += 40) c.strokeRect(x, 0, 40, h);
    const trace = (color, phase) => {
      c.strokeStyle = color;
      c.lineWidth = 4;
      c.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = h * 0.62 - Math.abs(Math.sin(x / 70 + phase)) * 90 - Math.sin(x / 23) * 6;
        if (x === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    };
    trace("rgba(255,255,255,.55)", 0);
    trace("#ff5a67", 0.12);
    c.font = '600 30px "Geist Mono", Consolas, monospace';
    c.fillStyle = "#f2f2f2";
    c.fillText("LAP 12  1:47.320", 22, 42);
    c.fillStyle = "#4ade80";
    c.fillText("Δ -0.214", 470, 42);
  });
}
