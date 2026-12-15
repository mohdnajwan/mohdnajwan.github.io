import {
  AdditiveBlending,
  ConeGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SpotLight,
} from "three";
import { box, cyl, group, mat, softDot } from "./helpers.js";

const WHEEL_RADIUS = 0.42;

/**
 * Small hatchback. Front is +z. Returns { object, roll(distance), setNight(n) }.
 * options.paint: body colour. options.headlights: real light beams (only the hero car has them).
 * options.stripes: twin racing stripes over the bonnet and roof.
 */
export function buildCar(themer, { paint: paintColour = "#d62839", headlights: hasBeams = true, stripes = false } = {}) {
  const paint = mat(paintColour);
  const glass = mat("#1d2430");
  const body = group(
    box(paint, [2, 0.75, 4.3], [0, 0.42, 0]),
    box(paint, [1.86, 0.7, 2.3], [0, 1.15, -0.35]),
    box(glass, [1.9, 0.5, 2.1], [0, 1.22, -0.35]),
    box(mat("#25282c"), [2.04, 0.22, 4.36], [0, 0.32, 0]),
  );

  const lampMat = new MeshLambertMaterial({ color: "#fff6dc", emissive: "#fff1c4" });
  themer.add(lampMat, "emissiveIntensity", [0.3, 2]);
  const tailMat = new MeshLambertMaterial({ color: "#7a0e16", emissive: "#ff2a3a" });
  themer.add(tailMat, "emissiveIntensity", [0.2, 1.6]);
  [-0.7, 0.7].forEach((x) => {
    body.add(box(lampMat, [0.45, 0.2, 0.08], [x, 0.66, 2.16]));
    body.add(box(tailMat, [0.45, 0.18, 0.08], [x, 0.7, -2.16]));
  });

  const wheels = [];
  [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]].forEach(([x, z]) => {
    const tyre = cyl(mat("#1a1b1e"), [WHEEL_RADIUS, 0.36]);
    tyre.position.set(0, 0, 0);
    tyre.rotation.z = Math.PI / 2;
    const hub = group(tyre, box(mat("#b9bdc3"), [0.38, 0.2, 0.2], [0, -0.1, 0]));
    hub.position.set(x, WHEEL_RADIUS, z);
    wheels.push(hub);
    body.add(hub);
  });

  if (stripes) {
    [-0.28, 0.28].forEach((x) => {
      body.add(box(mat("#f4f1ea"), [0.22, 0.02, 1.95], [x, 1.17, 1.12]), box(mat("#f4f1ea"), [0.22, 0.02, 2.32], [x, 1.85, -0.35]));
    });
  }

  const beams = hasBeams ? headlights(themer) : [];
  const car = group(body, ...beams, blobShadow());
  // A light at zero intensity still costs every pixel; remove it from the scene by day.
  const setNight = (n) => {
    beams.forEach((b) => {
      b.visible = n > 0.05;
    });
  };
  let spin = 0;
  const roll = (distance) => {
    spin += distance / WHEEL_RADIUS;
    wheels.forEach((w) => {
      w.rotation.x = spin;
    });
  };
  return { object: car, roll, setNight };
}

function headlights(themer) {
  const spot = new SpotLight("#ffe7b3", 0, 60, 0.5, 0.6, 1.4);
  spot.position.set(0, 0.8, 2.2);
  spot.target.position.set(0, 0, 22);
  themer.add(spot, "intensity", [0, 160]);

  const beamMat = new MeshBasicMaterial({ color: "#ffe2a8", transparent: true, depthWrite: false, blending: AdditiveBlending });
  themer.add(beamMat, "opacity", [0, 0.09]);
  const beam = new Mesh(new ConeGeometry(4, 18, 20, 1, true), beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.7, 11);
  return [spot, spot.target, beam];
}

function blobShadow() {
  const m = new MeshBasicMaterial({
    map: softDot("rgba(0,0,0,.7)", "rgba(0,0,0,0)"), transparent: true, opacity: 0.75, depthWrite: false,
  });
  const s = new Mesh(new PlaneGeometry(3.4, 6.2), m);
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.14;
  return s;
}
