import { test } from "node:test";
import assert from "node:assert/strict";
import { ease, routeT, activeStop, formatKm } from "../js/route-math.js";

const anchors = [0, 1000, 3000];
const stops = [0, 0.5, 1];

test("ease holds still at both ends of a segment", () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(0.5), 0.5);
  assert.ok(ease(0.05) < 0.05, "starts slower than linear");
  assert.ok(ease(0.95) > 0.95, "ends slower than linear");
});

test("ease clamps values outside 0..1", () => {
  assert.equal(ease(-2), 0);
  assert.equal(ease(3), 1);
});

test("routeT returns the stop value exactly at each anchor", () => {
  assert.equal(routeT(0, anchors, stops), 0);
  assert.equal(routeT(1000, anchors, stops), 0.5);
  assert.equal(routeT(3000, anchors, stops), 1);
});

test("routeT is halfway between stops at the segment midpoint", () => {
  assert.equal(routeT(2000, anchors, stops), 0.75);
});

test("routeT clamps before the first and after the last anchor", () => {
  assert.equal(routeT(-500, anchors, stops), 0);
  assert.equal(routeT(9000, anchors, stops), 1);
});

test("routeT never moves backwards as scroll increases", () => {
  let last = -1;
  for (let y = -100; y <= 3100; y += 25) {
    const t = routeT(y, anchors, stops);
    assert.ok(t >= last, `t went backwards at y=${y}`);
    last = t;
  }
});

test("routeT survives two anchors at the same scroll position", () => {
  const t = routeT(1000, [0, 1000, 1000, 2000], [0, 0.3, 0.6, 1]);
  assert.ok(Number.isFinite(t));
});

test("routeT handles empty and single-stop input", () => {
  assert.equal(routeT(100, [], []), 0);
  assert.equal(routeT(100, [50], [0.4]), 0.4);
});

test("activeStop picks the last anchor already reached", () => {
  assert.equal(activeStop(-10, anchors), 0);
  assert.equal(activeStop(999, anchors), 0);
  assert.equal(activeStop(1000, anchors), 1);
  assert.equal(activeStop(5000, anchors), 2);
});

test("formatKm pads to one decimal and two integer digits", () => {
  assert.equal(formatKm(0), "00.0");
  assert.equal(formatKm(4.25), "04.3");
  assert.equal(formatKm(12.04), "12.0");
  assert.equal(formatKm(-1), "00.0");
});

import { segmentAt } from "../js/route-math.js";

const items = [{ t: 0.1 }, { t: 0.5 }, { t: 0.9 }];

test("segmentAt holds at the first item before the route starts", () => {
  const s = segmentAt(items, 0);
  assert.equal(s.a, items[0]);
  assert.equal(s.b, items[0]);
  assert.equal(s.u, 0);
});

test("segmentAt finds the pair around t and the fraction between them", () => {
  const s = segmentAt(items, 0.3);
  assert.equal(s.a, items[0]);
  assert.equal(s.b, items[1]);
  assert.ok(Math.abs(s.u - 0.5) < 1e-9);
});

test("segmentAt holds at the last item after the route ends", () => {
  const s = segmentAt(items, 1);
  assert.equal(s.a, items[2]);
  assert.equal(s.b, items[2]);
});

test("segmentAt rejects an empty list", () => {
  assert.throws(() => segmentAt([], 0.5));
});
