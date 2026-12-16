// Renderer and render loop shared by every world (drive, desk).
// Loaded only when WebGL is available. A world follows the contract described in drive.js.
import { ACESFilmicToneMapping, PerspectiveCamera, WebGLRenderer } from "three";

// At night a few things flicker; redraw them slowly when nothing else moves.
const DEFAULT_IDLE_FPS = 12;
// Real shadows only on big screens with a fine pointer (laptops and desktops).
const SHADOW_MIN_WIDTH = 900;
// Mobile browser bars change the height while scrolling; ignore changes smaller than this.
const MIN_HEIGHT_CHANGE = 150;
const LANDSCAPE_FOV = 42;
const PORTRAIT_FOV = 60;

/** Offset of the scene's subject from the centre of the screen, clear of the reading cards. */
function framing(w, h) {
  if (w >= 1024) return { x: -0.17 * w, y: 0.02 * h };
  if (h > w) return { x: 0, y: 0.16 * h };
  return { x: -0.08 * w, y: 0.06 * h };
}

function createRenderer(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
}

/**
 * Start rendering into canvas.
 * buildWorld(stops, invalidate): returns a world; call invalidate() when something changes on its own
 *   (e.g. a texture finished loading) so the next frame is drawn.
 * getState() is read every frame: { t: 0..1, night: boolean, pointer: {x, y} in -1..1, reduced: boolean }.
 * Returns stop(): call it to release the GPU context.
 */
export function startScene(canvas, stops, getState, buildWorld) {
  const renderer = createRenderer(canvas);
  const camera = new PerspectiveCamera(LANDSCAPE_FOV, 1, 0.1, 3000);
  const initial = getState();
  const view = { t: initial.t, night: initial.night ? 1 : 0, px: 0, py: 0, dirty: true };
  let world;
  try {
    world = buildWorld(stops, () => {
      view.dirty = true;
    });
  } catch (err) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw err;
  }
  world.setNight(view.night);
  if (world.enableShadows && wantsShadows()) world.enableShadows(renderer);
  const idleMs = 1000 / (world.idleFps ?? DEFAULT_IDLE_FPS);

  let size = { w: 0, h: 0 };
  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w === size.w && Math.abs(h - size.h) < MIN_HEIGHT_CHANGE) return;
    size = { w, h };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 1.25 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? PORTRAIT_FOV : LANDSCAPE_FOV;
    const f = framing(w, h);
    camera.setViewOffset(w, h, f.x, f.y, w, h);
    camera.updateProjectionMatrix();
    view.dirty = true;
  };
  resize();
  window.addEventListener("resize", resize);

  let raf = 0;
  let last = performance.now();
  let lastDraw = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const state = getState();
    const moving = step(world, view, state, dt);
    const animated = !state.reduced && (world.ambient || view.night > 0.02);
    if (!moving && !(animated && now - lastDraw >= idleMs)) return;
    lastDraw = now;
    // With reduced motion, time stands still: nothing moves unless the visitor scrolls.
    world.tick(state.reduced ? 0 : now / 1000, view.night);
    world.pose(view.t, { x: view.px, y: view.py }, camera.aspect, camera);
    view.dirty = false;
    renderer.render(world.scene, camera);
    canvas.classList.add("ready");
  };
  let stopped = false;
  // Compile every shader up front (in parallel where the GPU driver allows) so the first frame
  // does not stall the page. If that fails, the first render compiles them as before.
  world.tick(0, view.night);
  world.pose(view.t, { x: 0, y: 0 }, camera.aspect, camera);
  renderer.compileAsync(world.scene, camera)
    .catch((err) => console.warn("Shader precompile failed; compiling on first frame", err))
    .finally(() => {
      if (!stopped) raf = requestAnimationFrame(frame);
    });

  const onLost = (e) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    document.documentElement.classList.add("no-3d");
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    canvas.removeEventListener("webglcontextlost", onLost);
    renderer.dispose();
  };
}

function wantsShadows() {
  return window.innerWidth >= SHADOW_MIN_WIDTH && window.matchMedia("(pointer: fine)").matches;
}

const approach = (value, target, k, snap) => {
  const next = value + (target - value) * k;
  return Math.abs(target - next) < snap ? target : next;
};

/** Ease displayed values toward their targets. Returns true while anything still moves. */
function step(world, view, state, dt) {
  const before = { t: view.t, night: view.night, px: view.px, py: view.py };
  view.t = approach(view.t, state.t, state.reduced ? 1 : 1 - Math.exp(-dt * 3.2), 1e-5);
  world.move(before.t, view.t);

  view.night = approach(view.night, state.night ? 1 : 0, state.reduced ? 1 : 1 - Math.exp(-dt * 2.4), 1e-3);
  if (view.night !== before.night) world.setNight(view.night);

  const pk = 1 - Math.exp(-dt * 2);
  view.px = approach(view.px, state.pointer.x, pk, 1e-4);
  view.py = approach(view.py, state.pointer.y, pk, 1e-4);

  return (
    view.t !== before.t ||
    view.night !== before.night ||
    view.px !== before.px ||
    view.py !== before.py ||
    view.dirty
  );
}
