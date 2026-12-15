import { test } from "node:test";
import assert from "node:assert/strict";
import { STOPS } from "../js/stops.js";

test("every stop has an id, a rail label and a place name", () => {
  for (const stop of STOPS) {
    assert.match(stop.id, /^[a-z]+$/);
    assert.ok(stop.label, `${stop.id} has no label`);
    assert.ok(stop.place, `${stop.id} has no place`);
  }
});

test("stop ids are unique", () => {
  assert.equal(new Set(STOPS.map((s) => s.id)).size, STOPS.length);
});

test("stops move forward along the road and stay inside it", () => {
  STOPS.forEach((s, i) => {
    assert.ok(s.t > 0 && s.t < 1, `${s.id} is off the road`);
    if (i > 0) assert.ok(s.t > STOPS[i - 1].t, `${s.id} is not after ${STOPS[i - 1].id}`);
  });
});
