// Turns scrolling into a drive: progress along the road, the odometer and the route rail.
import { formatKm, routeT } from "../route-math.js";

const pad2 = (n) => String(n).padStart(2, "0");

function pageTop(el) {
  return el.getBoundingClientRect().top + window.scrollY;
}

/**
 * Scroll offsets where the car arrives at and leaves each stop.
 * The car waits while a card is read and drives through the gap between cards.
 */
function measure(sections, stops) {
  const half = window.innerHeight * 0.5;
  // An anchor past the end of the page could never be reached; pull it back.
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const anchors = [];
  const ts = [];
  sections.forEach((section, i) => {
    const card = section.querySelector(".card") ?? section;
    const top = pageTop(card);
    const arrive = i === 0 ? 0 : top - half;
    const depart = i === 0 ? 0 : top + card.offsetHeight - half;
    const floor = anchors.length ? anchors[anchors.length - 1] : 0;
    const a = Math.min(maxScroll, Math.max(floor, arrive));
    anchors.push(a, Math.min(maxScroll, Math.max(a, depart)));
    ts.push(stops[i].t, stops[i].t);
  });
  return { anchors, ts };
}

function nearestStop(stops, t) {
  let best = 0;
  stops.forEach((s, i) => {
    if (Math.abs(s.t - t) < Math.abs(stops[best].t - t)) best = i;
  });
  return best;
}

/**
 * @param {readonly {id: string, place: string, t: number}[]} stops
 * @param {number} routeKm
 * @returns {{ t: () => number }}
 */
export function createDrive(stops, routeKm) {
  const sections = stops.map((s) => document.getElementById(s.id));
  if (sections.some((s) => !s)) {
    throw new Error(`Missing section for stop: ${stops[sections.indexOf(null)].id}`);
  }
  const railLinks = [...document.querySelectorAll("#rail a")];
  const km = document.getElementById("km");
  const stopNo = document.getElementById("stopno");
  const stopName = document.getElementById("stopname");

  let layout = measure(sections, stops);
  let t = stops[0].t;
  let shown = -1;
  let queued = false;

  const render = () => {
    queued = false;
    t = routeT(window.scrollY, layout.anchors, layout.ts);
    km.textContent = formatKm(t * routeKm);
    const idx = nearestStop(stops, t);
    if (idx === shown) return;
    shown = idx;
    stopNo.textContent = pad2(idx + 1);
    stopName.textContent = stops[idx].place;
    railLinks.forEach((a, i) => {
      a.classList.toggle("on", i === idx);
      a.classList.toggle("past", i < idx);
      if (i === idx) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    });
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(render);
    }
  };
  const remeasure = () => {
    layout = measure(sections, stops);
    queue();
  };

  window.addEventListener("scroll", queue, { passive: true });
  // Phone browser bars resize the viewport while scrolling; only react to real changes.
  let lastSize = { w: window.innerWidth, h: window.innerHeight };
  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === lastSize.w && Math.abs(h - lastSize.h) < 150) return;
    lastSize = { w, h };
    remeasure();
  });
  window.addEventListener("load", remeasure);
  new ResizeObserver(remeasure).observe(document.querySelector("main"));
  render();

  return { t: () => t };
}
