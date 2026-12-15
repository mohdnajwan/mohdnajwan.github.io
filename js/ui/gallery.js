// Swipeable screenshot strips with previous/next buttons and arrow keys.

function nearestIndex(strip) {
  let best = 0;
  let bestDist = Infinity;
  [...strip.children].forEach((child, i) => {
    const d = Math.abs(child.offsetLeft - strip.scrollLeft);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

function initGallery(root) {
  const strip = root.querySelector(".strip");
  const counter = root.querySelector(".gnav span");
  const count = strip.children.length;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const go = (delta) => {
    const i = Math.max(0, Math.min(count - 1, nearestIndex(strip) + delta));
    strip.scrollTo({ left: strip.children[i].offsetLeft, behavior: smooth ? "smooth" : "auto" });
  };

  root.querySelector(".gnav").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) go(Number(b.dataset.d));
  });
  strip.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  let shown = 0;
  strip.addEventListener("scroll", () => {
    const i = nearestIndex(strip);
    if (i === shown) return;
    shown = i;
    counter.textContent = `${i + 1} / ${count}`;
  }, { passive: true });
}

export function initGalleries() {
  document.querySelectorAll("[data-gal]").forEach(initGallery);
}
