// Pure maths that turns page scroll into a position along the drive.
// No DOM here, so it can be tested with `node --test`.

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Smootherstep: zero speed at both ends, so the car settles at each stop. */
export function ease(u) {
  const x = clamp01(u);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Map a scroll position to route progress (0..1).
 * anchors: ascending scroll offsets where each stop is reached.
 * stops:   route progress for each anchor, same length.
 */
export function routeT(scrollY, anchors, stops) {
  const n = Math.min(anchors.length, stops.length);
  if (n === 0) return 0;
  if (n === 1 || scrollY <= anchors[0]) return stops[0];
  if (scrollY >= anchors[n - 1]) return stops[n - 1];

  const i = activeStop(scrollY, anchors);
  const span = anchors[i + 1] - anchors[i];
  if (span <= 0) return stops[i + 1];
  const u = ease((scrollY - anchors[i]) / span);
  return stops[i] + (stops[i + 1] - stops[i]) * u;
}

/** Index of the last anchor at or before scrollY (0 if none reached yet). */
export function activeStop(scrollY, anchors) {
  let found = 0;
  for (let i = 0; i < anchors.length; i += 1) {
    if (scrollY >= anchors[i]) found = i;
  }
  return found;
}

/** Odometer text, e.g. 4.25 -> "04.3". */
export function formatKm(km) {
  const v = Math.max(0, km);
  const [whole, tenth] = v.toFixed(1).split(".");
  return `${whole.padStart(2, "0")}.${tenth}`;
}

/**
 * Find the two neighbouring stops around progress t, and how far (0..1) t is between them.
 * items: objects with ascending .t. Before the first or after the last item, a === b and u = 0.
 */
export function segmentAt(items, t) {
  if (items.length === 0) throw new Error("segmentAt needs at least one item");
  if (t <= items[0].t) return { a: items[0], b: items[0], u: 0 };
  for (let i = 0; i < items.length - 1; i += 1) {
    const a = items[i];
    const b = items[i + 1];
    if (t <= b.t) return { a, b, u: b.t === a.t ? 1 : (t - a.t) / (b.t - a.t) };
  }
  const last = items[items.length - 1];
  return { a: last, b: last, u: 0 };
}
