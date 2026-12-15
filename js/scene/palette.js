import { Color } from "three";

// Day is late afternoon, night is a sodium-lamp evening.
// Every themed value is listed here so the two moods stay in one place.
export const PALETTE = {
  skyTop: ["#4f94d4", "#03060f"],
  skyBottom: ["#f6d6a4", "#1c1d44"],
  fog: ["#efd3a8", "#171a3c"],
  hills: ["#a9b7c2", "#10143a"],
  ground: ["#a3bf66", "#22332c"],
  road: ["#4a4d53", "#24262c"],
  roadLine: ["#f3efe2", "#8c8a80"],
  hemiSky: ["#fff1d6", "#6a7cc4"],
  hemiGround: ["#6a7a45", "#1a1f2e"],
  sun: ["#fff0cf", "#9fb4ff"],
  sunDisc: ["#fff4d6", "#f2f0e6"],
  sunIntensity: [2.2, 0.9],
  hemiIntensity: [1.5, 1.1],
  glow: [0, 1],
  windowGlow: [0, 1],
};

/**
 * Collects every material, light or fog value that changes between day and night,
 * then sets them all for a night amount from 0 (day) to 1 (night).
 */
export function createThemer() {
  const entries = [];

  /**
   * @param {object} target  object that owns the value (material, light, fog)
   * @param {string} key     property name, e.g. "color" or "intensity"
   * @param {[string|number, string|number]} pair  [day, night] values
   */
  function add(target, key, pair) {
    const [day, night] = pair;
    const isColor = typeof day === "string";
    entries.push({
      target,
      key,
      isColor,
      day: isColor ? new Color(day) : day,
      night: isColor ? new Color(night) : night,
    });
  }

  function apply(n) {
    for (const e of entries) {
      if (e.isColor) e.target[e.key].copy(e.day).lerp(e.night, n);
      else e.target[e.key] = e.day + (e.night - e.day) * n;
    }
  }

  return { add, apply };
}
