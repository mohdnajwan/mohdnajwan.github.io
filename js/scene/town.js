// Places every landmark along the road and describes how the camera frames each stop.
import { Box3, Vector3 } from "three";
import { freeze } from "./helpers.js";
import { university } from "./campus.js";
import { hauntedSchool } from "./haunted.js";
import { familyHome, kampungHouse } from "./home.js";
import { pitGarage, raceGantry } from "./landmarks-a.js";
import { officeTower, penangSign, shophouses } from "./landmarks-b.js";
import { CAMERA_SIDE, LANE } from "./rig.js";
import { frameAt, placeBeside, ROAD_WIDTH } from "./road.js";

// Nothing a landmark is built from may come closer than this to the road centre line.
const CLEARANCE = ROAD_WIDTH / 2 + 3;

// Each build entry: [builder, ahead, dist, face]
//   ahead: how far past the stop (in t) the landmark stands
//   dist:  metres right of the road centre
//   face:  how far it turns from facing the road (0) to facing the camera at its stop (1).
//          Signs turn fully so they can be read; wide buildings turn part-way so they stay off the road.
// view: camera distance behind the car, height, and how high to look.
const LAYOUT = {
  top: { build: [[kampungHouse, 0.012, 20, 0.8]], view: { back: 24, height: 7, lookY: 4 } },
  experience: { build: [[officeTower, 0.024, 27, 0.9]], view: { back: 34, height: 9, lookY: 24 } },
  mayah: { build: [[hauntedSchool, 0.022, 36, 0.6]], view: { back: 30, height: 8, lookY: 7 } },
  kopitiam: { build: [[shophouses, 0.012, 24, 0.7]], view: { back: 12, height: 4.5, lookY: 3 } },
  racing: { build: [[raceGantry, 0.01, 0, 0], [pitGarage, 0.022, 16, 0.55]], view: { back: 16, height: 6, lookY: 4 } },
  // Campus further along the road, so on screen it sits to the left of the house.
  // The camera frames the point between them.
  about: { build: [[familyHome, 0.006, 19, 0.75], [university, 0.04, 30, 0.85]], view: { back: 28, height: 10, lookY: 7 }, frameAll: true },
  contact: { build: [[penangSign, 0.01, 10, 1]], view: { back: 15, height: 5, lookY: 5 } },
};

/** Roughly where the camera stands when the car is parked at progress t. */
function viewerAt(curve, t, view) {
  const { p, tangent, right } = frameAt(curve, t);
  return p.addScaledVector(right, LANE + CAMERA_SIDE).addScaledVector(tangent, -view.back);
}

/** Blend between two angles along the shorter way round. */
function blendAngle(from, to, k) {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + diff * k;
}

/** Circles between the viewer and a landmark, so no tree grows in the way of the shot. */
function sightline(curve, stop, layout, target) {
  const viewer = viewerAt(curve, stop.t, layout.view);
  return [0.25, 0.5, 0.75].map((k) => {
    const p = viewer.clone().lerp(target, k);
    return { x: p.x, z: p.z, r: 6 + k * 8 };
  });
}

/** True if o, or anything between it and root, may drift over the road (mist, clouds). */
function overRoad(o, root) {
  for (let n = o; n && n !== root; n = n.parent) if (n.userData.overRoad) return true;
  return false;
}

/** Footprint of a landmark in its own space (before it is moved and turned). */
function localBounds(object) {
  const position = object.position.clone();
  const yaw = object.rotation.y;
  object.position.set(0, 0, 0);
  object.rotation.y = 0;
  object.updateMatrixWorld(true);
  const bounds = new Box3();
  const part = new Box3();
  object.traverse((o) => {
    if (!o.isMesh || overRoad(o, object)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    bounds.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  object.position.copy(position);
  object.rotation.y = yaw;
  return bounds;
}

/** If any corner of the landmark reaches the road, move it straight back until it clears. */
function keepOffRoad(curve, t, object, dist) {
  const b = localBounds(object);
  const { p, right } = frameAt(curve, t);
  const side = Math.sign(dist);
  const corners = [[b.min.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.min.z], [b.max.x, b.max.z]];
  const nearest = Math.min(...corners.map(([x, z]) => {
    const world = new Vector3(x, 0, z).applyAxisAngle(new Vector3(0, 1, 0), object.rotation.y).add(object.position);
    return world.sub(p).dot(right) * side;
  }));
  if (nearest < CLEARANCE) object.position.addScaledVector(right, side * (CLEARANCE - nearest));
}

function placeLandmark(curve, stop, layout, [builder, ahead, dist, face], shared) {
  const lm = builder(shared);
  const { position, yaw } = placeBeside(curve, Math.min(1, stop.t + ahead), dist);
  const viewer = viewerAt(curve, stop.t, layout.view);
  const towardViewer = Math.atan2(viewer.x - position.x, viewer.z - position.z);
  lm.object.position.copy(position);
  lm.object.rotation.y = dist !== 0 ? blendAngle(yaw, towardViewer, face) : yaw;
  if (dist !== 0) keepOffRoad(curve, Math.min(1, stop.t + ahead), lm.object, dist);
  return lm;
}

/**
 * Build all landmarks. Returns objects to add, per-stop framing,
 * tree-free footprints and animation ticks.
 */
export function buildTown(curve, stops, shared) {
  const objects = [];
  const footprints = [];
  const ticks = [];
  const frames = stops.map((stop) => {
    const layout = LAYOUT[stop.id];
    const focusPoints = layout.build.map((entry) => {
      const lm = placeLandmark(curve, stop, layout, entry, shared);
      objects.push(freeze(lm.object));
      footprints.push({ x: lm.object.position.x, z: lm.object.position.z, r: lm.radius * 1.25 }, ...sightline(curve, stop, layout, lm.object.position));
      if (lm.tick) ticks.push(lm.tick);
      return lm.object.localToWorld(new Vector3(...lm.focus));
    });
    const focus = layout.frameAll
      ? focusPoints.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(focusPoints.length)
      : focusPoints[0];
    return { t: stop.t, focus, view: layout.view };
  });
  return { objects, frames, footprints, ticks };
}
