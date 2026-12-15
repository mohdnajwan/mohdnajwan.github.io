// World 1: a drive through a low-poly town. Implements the world contract used by index.js.
import { PCFShadowMap, Scene } from "three";
import { buildCar } from "./car.js";
import { buildGreenery } from "./greenery.js";
import { buildBirds } from "./birds.js";
import { buildClouds, buildFireflies, buildKite } from "./life.js";
import { buildLightsAndFog, buildLand, buildSky, buildTrees, LIGHT_DIR } from "./nature.js";
import { createThemer } from "./palette.js";
import { createSharedMats } from "./props.js";
import { rigAt } from "./rig.js";
import { buildLamps, buildRoad, createRoute } from "./road.js";
import { buildTown } from "./town.js";
import { buildTraffic } from "./traffic.js";

const SHADOW_SIZE = 2048;
const SHADOW_SPAN = 75; // metres around the car covered by the shadow map

/** (x, z) is outside every footprint circle. */
const clearOf = (footprints) => (x, z) => footprints.every((f) => (f.x - x) ** 2 + (f.z - z) ** 2 > f.r * f.r);

/**
 * World contract:
 *   scene                       three.js Scene to render
 *   setNight(n)                 0 = day, 1 = night
 *   move(fromT, toT)            progress changed (for wheels and the like)
 *   tick(seconds, night)        ambient animations
 *   pose(t, pointer, aspect, camera)  place the camera (and anything that follows it)
 *   ambient                     optional: true if tick animates even when nothing else moves
 *   idleFps                     optional: frame rate for those ambient animations
 *   enableShadows(renderer)     optional: turn on real shadows (large screens only)
 */
export function buildDriveWorld(stops) {
  const scene = new Scene();
  const themer = createThemer();
  const curve = createRoute();
  const town = buildTown(curve, stops, createSharedMats(themer));
  const racing = stops.find((s) => s.id === "racing");
  const kerbRange = racing ? [[racing.t - 0.012, racing.t + 0.03]] : [];
  const car = buildCar(themer, { stripes: true });
  const sky = buildSky(themer);
  const length = curve.getLength();
  const centre = curve.getPointAt(0.5);
  const [hemi, sun] = buildLightsAndFog(scene, themer);
  const greenery = buildGreenery(curve, themer, clearOf(town.footprints));
  const traffic = buildTraffic(curve, themer);
  const clouds = buildClouds(themer, centre);
  const birds = buildBirds();
  const fireflies = buildFireflies(curve, themer);
  const kite = buildKite(curve, stops[0].t + 0.03);
  let lastCamera = null;

  scene.add(
    sky, hemi, sun, sun.target,
    ...buildLand(themer, centre),
    ...buildRoad(curve, themer, kerbRange),
    ...buildLamps(curve, themer),
    ...greenery.objects,
    ...buildTrees(curve, [...town.footprints, ...greenery.footprints]),
    ...town.objects,
    ...clouds.objects,
    ...kite.objects,
    traffic.object,
    birds.object,
    fireflies.object,
    car.object,
  );

  return {
    scene,
    ambient: true,
    idleFps: 30,
    setNight(n) {
      themer.apply(n);
      car.setNight(n);
      traffic.setNight(n);
    },
    move(fromT, toT) {
      car.roll((toT - fromT) * length);
    },
    tick(seconds, night) {
      town.ticks.forEach((tick) => tick(seconds, night));
      traffic.update(seconds);
      clouds.update(seconds);
      kite.update(seconds);
      birds.update(seconds, night, lastCamera);
      fireflies.update(seconds, night);
    },
    pose(t, pointer, aspect, camera) {
      const r = rigAt(curve, town.frames, t, pointer, aspect);
      car.object.position.copy(r.car);
      car.object.lookAt(r.car.clone().add(r.tangent));
      camera.position.copy(r.eye);
      camera.lookAt(r.look);
      sky.position.copy(camera.position);
      // The shadow map covers a box around the car, so the sun travels with it.
      sun.position.copy(r.car).addScaledVector(LIGHT_DIR, 150);
      sun.target.position.copy(r.car);
      lastCamera = camera;
    },
    enableShadows(renderer) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = PCFShadowMap;
      sun.castShadow = true;
      sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
      Object.assign(sun.shadow.camera, { left: -SHADOW_SPAN, right: SHADOW_SPAN, top: SHADOW_SPAN, bottom: -SHADOW_SPAN, near: 1, far: 320 });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.04;
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.receiveShadow = true;
        o.castShadow = Boolean(o.material && o.material.isMeshLambertMaterial) && !o.userData.noCast;
      });
    },
  };
}
