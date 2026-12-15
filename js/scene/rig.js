// Camera that follows the car and turns toward the nearest landmark.
import { Vector3 } from "three";
import { frameAt } from "./road.js";

export const LANE = 2.2;
/** Camera sits this far right of the car on landscape screens (negative = left). */
export const CAMERA_SIDE = -5.5;
const DRIVE_VIEW = { back: 19, height: 7.5, lookY: 2.5 };
const STOP_WIDTH = 0.03; // how far (in t) a stop pulls on the camera
const UP = new Vector3(0, 1, 0);

const lerp = (a, b, k) => a + (b - a) * k;

/** Closest stop and how strongly it pulls (1 at the stop, falling to 0 between stops). */
function nearestPull(frames, t) {
  let best = frames[0];
  for (const f of frames) if (Math.abs(f.t - t) < Math.abs(best.t - t)) best = f;
  const d = (t - best.t) / STOP_WIDTH;
  return { frame: best, pull: Math.exp(-d * d) };
}

/**
 * Work out where the car sits and where the camera should be at progress t.
 * Returns plain vectors; the caller applies them.
 */
export function rigAt(curve, frames, t, pointer, aspect) {
  const { p, tangent, right } = frameAt(curve, t);
  const car = p.clone().addScaledVector(right, LANE);
  const { frame, pull } = nearestPull(frames, t);
  const v = frame.view;
  // Tall screens see less sideways: step back and keep the camera closer behind the car.
  const portrait = aspect < 1;
  const zoom = portrait ? 1.25 : 1;
  const side = portrait ? -1.5 : CAMERA_SIDE;
  const back = lerp(DRIVE_VIEW.back, v.back, pull) * zoom;
  const height = lerp(DRIVE_VIEW.height, v.height, pull) * (portrait ? 1.2 : 1);

  const eye = car
    .clone()
    .addScaledVector(tangent, -back)
    .addScaledVector(UP, height + pointer.y * 1.2)
    .addScaledVector(right, side + pointer.x * 2);

  const ahead = car.clone().addScaledVector(tangent, 16).setY(DRIVE_VIEW.lookY);
  const focus = frame.focus.clone().setY(v.lookY);
  // Look between the car and the landmark so both stay in frame.
  const look = ahead.lerp(focus.lerp(car, portrait ? 0.6 : 0.35), pull);

  return { car, tangent, eye, look };
}
