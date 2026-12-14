(function () {
  const themeKey = "blog-theme";
  const fontKey = "blog-font";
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
    const saved = localStorage.getItem(themeKey);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function getPreferredFont() {
    const saved = localStorage.getItem(fontKey);
    return saved === "readable" ? "readable" : "pixel";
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
      btn.innerHTML =
        '<img src="' +
        (isDark ? lightIconSrc : darkIconSrc) +
        '" alt="' +
        label +
        '">';
    }
  }

  function applyFont(font) {
    root.setAttribute("data-font", font);
    const isReadable = font === "readable";
    document.querySelectorAll("[data-font-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(isReadable));
      if (btn.id === "font-toggle") {
        btn.setAttribute(
          "title",
          isReadable ? "Switch to pixel font" : "Switch to readable font"
        );
      } else {
        btn.textContent = isReadable ? "Use pixel font" : "Change font";
      }
    });
  }

  const themeScript = document.querySelector('script[src*="theme.js"]');
  const closeIconSrc = themeScript
    ? new URL("../assets/elements/close-x.png", themeScript.src).href
    : "assets/elements/close-x.png";
  const topArrowSrc = themeScript
    ? new URL("../assets/elements/top-arrow.png", themeScript.src).href
    : "assets/elements/top-arrow.png";
  const lightIconSrc = themeScript
    ? new URL("../assets/elements/theme-light.png", themeScript.src).href
    : "assets/elements/theme-light.png";
  const darkIconSrc = themeScript
    ? new URL("../assets/elements/theme-dark.png", themeScript.src).href
    : "assets/elements/theme-dark.png";

  let lightboxEl = null;
  let lightboxImg = null;

  function ensureLightbox() {
    if (lightboxEl) return;
    lightboxEl = document.createElement("div");
    lightboxEl.className = "lightbox-backdrop";
    lightboxEl.setAttribute("role", "dialog");
    lightboxEl.setAttribute("aria-modal", "true");
    lightboxEl.setAttribute("aria-label", "Zoomed image");

    const dialog = document.createElement("div");
    dialog.className = "lightbox-dialog";

    const closeBtn = document.createElement("button");
    closeBtn.className = "lightbox-close";
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close zoomed image");

    const closeImg = document.createElement("img");
    closeImg.src = closeIconSrc;
    closeImg.alt = "Close";
    closeBtn.appendChild(closeImg);

    lightboxImg = document.createElement("img");
    lightboxImg.alt = "";

    dialog.appendChild(lightboxImg);
    dialog.appendChild(closeBtn);
    lightboxEl.appendChild(dialog);
    document.body.appendChild(lightboxEl);

    closeBtn.addEventListener("click", closeLightbox);
    lightboxEl.addEventListener("click", function (e) {
      if (e.target === lightboxEl) closeLightbox();
    });
  }

  function openLightbox(src, alt) {
    ensureLightbox();
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightboxEl.classList.add("is-open");
  }

  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.classList.remove("is-open");
    lightboxImg.src = "";
  }

  applyTheme(getPreferredTheme());
  applyFont(getPreferredFont());

  document.addEventListener("DOMContentLoaded", function () {
    applyTheme(getPreferredTheme());
    applyFont(getPreferredFont());

    const topBtn = document.createElement("button");
    topBtn.className = "back-to-top";
    topBtn.type = "button";
    topBtn.setAttribute("aria-label", "Back to top");
    topBtn.setAttribute("title", "Back to top");

    const topImg = document.createElement("img");
    topImg.src = topArrowSrc;
    topImg.alt = "Back to top";
    topBtn.appendChild(topImg);
    document.body.appendChild(topBtn);

    function toggleTopBtn() {
      topBtn.classList.toggle("is-visible", window.scrollY > 250);
    }

    window.addEventListener("scroll", toggleTopBtn, { passive: true });
    toggleTopBtn();

    topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeLightbox();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.closest("[data-audio-src]")) {
      e.preventDefault();
      e.target.closest("[data-audio-src]").click();
    }
  });

  let activeAudio = null;
  let activeAudioSrc = null;

  document.addEventListener("click", function (e) {
    if (e.target.closest("#theme-toggle")) {
      const current = root.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem(themeKey, next);
      applyTheme(next);
      return;
    }

    if (e.target.closest("[data-font-toggle]")) {
      const current = root.getAttribute("data-font") || "pixel";
      const next = current === "readable" ? "pixel" : "readable";
      localStorage.setItem(fontKey, next);
      applyFont(next);
      return;
    }

    const audioTarget = e.target.closest("[data-audio-src]");
    if (audioTarget) {
      const src = audioTarget.getAttribute("data-audio-src");
      if (src) {
        if (!activeAudio || activeAudioSrc !== src) {
          if (activeAudio) activeAudio.pause();
          activeAudio = new Audio(src);
          activeAudioSrc = src;
          activeAudio.addEventListener("ended", function () {
            audioTarget.classList.remove("is-playing");
          });
        }
        if (activeAudio.paused) {
          activeAudio.currentTime = 0;
          activeAudio.play();
          audioTarget.classList.add("is-playing");
        } else {
          activeAudio.pause();
          audioTarget.classList.remove("is-playing");
        }
      }
      return;
    }

    const zoomTarget = e.target.closest(".post-sticker, .side-sticker, .margin-sticker, .scrapbook-item");
    if (zoomTarget) {
      const img = zoomTarget.querySelector("img");
      if (img && img.src) {
        openLightbox(img.src, img.alt);
      }
    }
  });
})();
