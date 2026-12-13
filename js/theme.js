(function () {
  const storageKey = "blog-theme";
  const root = document.documentElement;

  const sunIcon =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="7" y="1" width="2" height="2"/>' +
    '<rect x="7" y="13" width="2" height="2"/>' +
    '<rect x="1" y="7" width="2" height="2"/>' +
    '<rect x="13" y="7" width="2" height="2"/>' +
    '<rect x="3" y="3" width="2" height="2"/>' +
    '<rect x="11" y="3" width="2" height="2"/>' +
    '<rect x="3" y="11" width="2" height="2"/>' +
    '<rect x="11" y="11" width="2" height="2"/>' +
    '<rect x="6" y="5" width="4" height="6"/>' +
    '<rect x="5" y="6" width="6" height="4"/>' +
    "</svg>";

  const moonIcon =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="6" y="2" width="5" height="2"/>' +
    '<rect x="4" y="4" width="3" height="2"/>' +
    '<rect x="3" y="6" width="3" height="4"/>' +
    '<rect x="4" y="10" width="3" height="2"/>' +
    '<rect x="6" y="12" width="6" height="2"/>' +
    '<rect x="10" y="10" width="3" height="2"/>' +
    "</svg>";

  function getPreferredTheme() {
    const saved = localStorage.getItem(storageKey);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const isDark = theme === "dark";
      const label = isDark ? "Switch to light mode" : "Switch to dark mode";
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.innerHTML = isDark ? sunIcon : moonIcon;
    }
  }

  applyTheme(getPreferredTheme());

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(getPreferredTheme());
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;

    btn.addEventListener("click", function () {
      const current = root.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem(storageKey, next);
      applyTheme(next);
    });
  });
})();
