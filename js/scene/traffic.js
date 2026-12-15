// Other cars on the road, driving the opposite lane in a loop so the town never feels empty.
import { Vector3 } from "three";
import { buildCar } from "./car.js";
import { group } from "./helpers.js";
import { LANE } from "./rig.js";
import { frameAt } from "./road.js";

const PAINTS = ["#2f6fb5", "#f2c14e", "#e9ecef", "#2f9e6e", "#7a4cc2"];
const SPEED = 15; // metres per second
const ahead = new Vector3();

export function buildTraffic(curve, themer) {
  const length = curve.getLength();
  const cars = PAINTS.map((paint, i) => ({
    ...buildCar(themer, { paint, headlights: false }),
    phase: i / PAINTS.length + 0.07,
    lastT: null,
  }));
  const update = (seconds) => {
    cars.forEach((car) => {
      // Oncoming: t runs backwards, wrapping from the end of the road to the start.
      const t = (((car.phase - (seconds * SPEED) / length) % 1) + 1) % 1;
      const { p, tangent, right } = frameAt(curve, t);
      car.object.position.copy(p).addScaledVector(right, -LANE);
      car.object.lookAt(ahead.copy(car.object.position).sub(tangent));
      if (car.lastT !== null) car.roll(Math.abs(t - car.lastT) < 0.5 ? (car.lastT - t) * length : 0);
      car.lastT = t;
    });
  };
  update(0);
  return {
    object: group(...cars.map((c) => c.object)),
    update,
    setNight: (n) => cars.forEach((c) => c.setNight(n)),
  };
}
