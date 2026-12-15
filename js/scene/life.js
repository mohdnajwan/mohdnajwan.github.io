// Things that move on their own: drifting clouds, fireflies at night
// and a wau bulan kite flying over the kampung.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, IcosahedronGeometry, Line,
  LineBasicMaterial, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Points, PointsMaterial, Vector3,
} from "three";
import { canvasTexture, group, seeded, softDot } from "./helpers.js";
import { PALETTE } from "./palette.js";
import { frameAt } from "./road.js";

const CLOUD_SPAN = 900; // clouds drift across this width, then wrap around
const FIREFLY_COUNT = 260;

function cloud(material, rand) {
  const g = group();
  const puffs = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < puffs; i += 1) {
    const puff = new Mesh(new IcosahedronGeometry(1, 0), material);
    const s = 6 + rand() * 7;
    puff.scale.set(s * 1.4, s * 0.8, s);
    puff.position.set(i * 9 - puffs * 4, rand() * 3, (rand() - 0.5) * 6);
    g.add(puff);
  }
  return g;
}

/** Low-poly clouds high over the route, drifting slowly sideways. */
export function buildClouds(themer, centre) {
  const material = new MeshLambertMaterial({ flatShading: true, fog: false, emissive: "#ffffff" });
  themer.add(material, "color", ["#ffffff", "#2a2e58"]);
  themer.add(material, "emissiveIntensity", [0.25, 0.02]);
  const rand = seeded(77);
  const clouds = Array.from({ length: 16 }, () => {
    const c = cloud(material, rand);
    c.traverse((o) => {
      o.userData.noCast = true;
    });
    c.userData.home = new Vector3(centre.x + (rand() - 0.5) * CLOUD_SPAN, 70 + rand() * 50, centre.z + (rand() - 0.5) * 1400);
    c.userData.speed = 1.5 + rand() * 2.5;
    return c;
  });
  const update = (seconds) => {
    clouds.forEach((c) => {
      const { home, speed } = c.userData;
      const x = ((home.x - centre.x + seconds * speed + CLOUD_SPAN * 1.5) % CLOUD_SPAN) - CLOUD_SPAN / 2;
      c.position.set(centre.x + x, home.y, home.z);
    });
  };
  update(0);
  return { objects: clouds, update };
}

/** Fireflies hovering over the verges after dark. */
export function buildFireflies(curve, themer) {
  const rand = seeded(13);
  const base = [];
  const pos = new Float32Array(FIREFLY_COUNT * 3);
  for (let i = 0; i < FIREFLY_COUNT; i += 1) {
    const { p, right } = frameAt(curve, rand());
    const side = rand() < 0.5 ? -1 : 1;
    p.addScaledVector(right, side * (7 + rand() * 25));
    base.push([p.x, 0.6 + rand() * 2.2, p.z, rand() * 10]);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  const material = new PointsMaterial({
    map: softDot("rgba(220,255,140,1)", "rgba(180,255,90,0)"),
    size: 0.9, transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  themer.add(material, "opacity", PALETTE.glow);
  const points = new Points(geo, material);
  const update = (seconds, night) => {
    points.visible = night > 0.05;
    if (!points.visible) return;
    base.forEach(([x, y, z, ph], i) => {
      pos[i * 3] = x + Math.sin(seconds * 0.6 + ph) * 0.8;
      pos[i * 3 + 1] = y + Math.sin(seconds * 1.3 + ph) * 0.4;
      pos[i * 3 + 2] = z + Math.cos(seconds * 0.5 + ph) * 0.8;
    });
    geo.attributes.position.needsUpdate = true;
  };
  update(0, 0);
  return { object: points, update };
}

function wauTexture() {
  return canvasTexture(256, 320, (g, w, h) => {
    const cx = w / 2;
    g.fillStyle = "#d62839";
    g.beginPath();
    g.ellipse(cx, h * 0.34, w * 0.46, h * 0.16, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "#ffd84d";
    g.beginPath();
    g.moveTo(cx, h * 0.12);
    g.lineTo(cx + 28, h * 0.62);
    g.lineTo(cx - 28, h * 0.62);
    g.fill();
    g.fillStyle = "#1f4f8f";
    g.beginPath();
    g.arc(cx, h * 0.82, w * 0.3, Math.PI * 1.05, Math.PI * 1.95, false);
    g.arc(cx, h * 0.72, w * 0.26, Math.PI * 1.9, Math.PI * 1.1, true);
    g.fill();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 3;
    g.strokeRect(cx - 2, h * 0.1, 4, h * 0.8);
  });
}

/** Wau bulan (moon kite) flying on a long string above the kampung house. */
export function buildKite(curve, t) {
  const { p, right, tangent } = frameAt(curve, t);
  const anchor = p.clone().addScaledVector(right, 22);
  const kite = new Mesh(new PlaneGeometry(4, 5), new MeshBasicMaterial({ map: wauTexture(), transparent: true, side: DoubleSide }));
  const home = anchor.clone().addScaledVector(tangent, 14).addScaledVector(right, 8).setY(24);
  const lineGeo = new BufferGeometry().setFromPoints([anchor, home]);
  const string = new Line(lineGeo, new LineBasicMaterial({ color: "#f4f1ea", transparent: true, opacity: 0.7 }));
  const update = (seconds) => {
    kite.position.set(home.x + Math.sin(seconds * 0.7) * 1.6, home.y + Math.sin(seconds * 1.1) * 0.8, home.z);
    kite.rotation.set(0, Math.atan2(-tangent.x, -tangent.z), Math.sin(seconds * 1.3) * 0.25);
    lineGeo.attributes.position.setXYZ(1, kite.position.x, kite.position.y - 2.4, kite.position.z);
    lineGeo.attributes.position.needsUpdate = true;
  };
  update(0);
  return { objects: [kite, string], update };
}
