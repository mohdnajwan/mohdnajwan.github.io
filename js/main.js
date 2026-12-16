// Page wiring. Content works without this file; it adds the scroll journey, the theme switch
// and the 3D drive.
import { ROUTE_KM, STOPS } from "./stops.js";
import { createDrive } from "./ui/drive.js";
import { initGalleries } from "./ui/gallery.js";
import { initTheme } from "./ui/theme.js";

const root = document.documentElement;
const stops = STOPS;

/** Card labels like "03 · Sekolah Mayah", numbered in stop order. */
function labelCards() {
  stops.forEach((s, i) => {
    const label = document.querySelector(`#${s.id} .stopno`);
    if (label) label.textContent = `${String(i + 1).padStart(2, "0")} · ${s.place}`;
  });
}
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function initCopy() {
  const button = document.getElementById("cp");
  const email = document.getElementById("em");
  if (!button || !email) return;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      button.textContent = "Copied";
    } catch (err) {
      console.warn("Clipboard write failed", err);
      button.textContent = "Copy failed";
    }
    setTimeout(() => {
      button.textContent = "Copy";
    }, 1600);
  });
}

/** Mouse position in -1..1, used for a gentle camera sway. Touch is ignored. */
function trackPointer() {
  let pointer = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    pointer = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 };
  }, { passive: true });
  document.addEventListener("mouseleave", () => {
    pointer = { x: 0, y: 0 };
  });
  return () => pointer;
}

function wantsLightweight() {
  return Boolean(navigator.connection && navigator.connection.saveData);
}

// Every module the 3D scene needs. Without these hints the browser finds them one import level
// at a time (index → drive → town → landmarks-b → kopitiam → helpers), a round trip per level.
const SCENE_MODULES = [
  "../vendor/three/three.module.min.js",
  "./scene/index.js", "./scene/drive.js", "./scene/helpers.js", "./scene/palette.js", "./scene/props.js",
  "./scene/road.js", "./scene/rig.js", "./scene/nature.js", "./scene/life.js", "./scene/birds.js",
  "./scene/greenery.js", "./scene/car.js", "./scene/traffic.js", "./scene/town.js", "./scene/campus.js",
  "./scene/haunted.js", "./scene/home.js", "./scene/landmarks-a.js", "./scene/landmarks-b.js", "./scene/kopitiam.js",
];

function preloadSceneModules() {
  for (const path of SCENE_MODULES) {
    const link = document.createElement("link");
    link.rel = "modulepreload";
    link.href = new URL(path, import.meta.url).href;
    document.head.appendChild(link);
  }
}

async function start3d(drive, theme, getPointer) {
  const canvas = document.getElementById("scene");
  if (!canvas || wantsLightweight()) {
    root.classList.add("no-3d");
    return;
  }
  // Shows the loader; CSS hides it once the canvas is .ready (or the page falls back to .no-3d).
  root.classList.add("loading-3d");
  preloadSceneModules();
  try {
    const [{ startScene }, { buildDriveWorld }] = await Promise.all([import("./scene/index.js"), import("./scene/drive.js")]);
    startScene(canvas, stops, () => ({
      t: drive.t(),
      night: theme.isNight(),
      pointer: reducedMotion.matches ? { x: 0, y: 0 } : getPointer(),
      reduced: reducedMotion.matches,
    }), buildDriveWorld);
  } catch (err) {
    // No WebGL, or the module failed to load: the flat sky stays and the page still works.
    console.warn("3D scene unavailable, showing the flat background", err);
    root.classList.remove("loading-3d");
    root.classList.add("no-3d");
  }
}

/** Fade the bottom of the job list until it has been scrolled to the end. */
function initJobList() {
  const list = document.querySelector(".xp");
  if (!list) return;
  const update = () => list.parentElement.classList.toggle("at-end", list.scrollTop + list.clientHeight >= list.scrollHeight - 4);
  list.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();
}

/** Frost the top bar once the page has scrolled past the very top. */
function initBar() {
  const bar = document.querySelector(".bar");
  const update = () => bar.classList.toggle("solid", window.scrollY > window.innerHeight * 0.6);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

const theme = initTheme(document.getElementById("mode"));
initBar();
labelCards();
const drive = createDrive(stops, ROUTE_KM);
initGalleries();
initJobList();
initCopy();
document.getElementById("yr").textContent = String(new Date().getFullYear());
start3d(drive, theme, trackPointer());
