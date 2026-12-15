// Day / night switch. The inline script in <head> sets the first value before paint.

const KEY = "theme";

function saveTheme(value) {
  try {
    localStorage.setItem(KEY, value);
  } catch (err) {
    // Private mode or blocked storage: the choice just won't survive a reload.
    console.warn("Could not save theme preference", err);
  }
}

function hasSavedTheme() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** @param {HTMLButtonElement} button */
export function initTheme(button) {
  const root = document.documentElement;
  const label = button.querySelector(".mode-label");
  const isNight = () => root.dataset.theme === "dark";

  const render = () => {
    const night = isNight();
    label.textContent = night ? "Day" : "Night";
    button.setAttribute("aria-label", night ? "Switch to day" : "Switch to night");
  };

  const set = (value) => {
    root.dataset.theme = value;
    render();
  };

  button.addEventListener("click", () => {
    const next = isNight() ? "light" : "dark";
    set(next);
    saveTheme(next);
  });

  // Follow the system setting until the visitor picks one themselves.
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!hasSavedTheme()) set(e.matches ? "dark" : "light");
  });

  render();
  return { isNight };
}
