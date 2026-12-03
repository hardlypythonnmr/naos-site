/* experimentos.js · the Experiments pages and the almanac cards in Upcoming (3-dic-2026).
 * Silent card loops (video[data-bucle]) play only while on screen, and never on their own under prefers-reduced-motion:
 * then they wait with their poster and native controls. A video with sound pauses every other video when it starts.
 * No libraries. Exposes window.NAOS_BUCLES(root) so agenda.js can wire the cards it paints. */
(function () {
  "use strict";
  const quieto = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  let io = null;
  function observar(v) {
    if (!("IntersectionObserver" in window)) return;
    io = io || new IntersectionObserver((xs) => {
      for (const x of xs) {
        const el = x.target;
        if (quieto.matches || el.dataset.parado === "1") continue;
        if (x.isIntersecting && x.intersectionRatio >= 0.5) { el.play().catch(() => {}); } else if (!el.paused) { el.dataset.auto = "1"; el.pause(); }
      }
    }, { threshold: [0, 0.5] });
    io.observe(v);
  }
  function bucles(raiz) {
    (raiz || document).querySelectorAll("video[data-bucle]").forEach((v) => {
      if (v.dataset.listo) return; v.dataset.listo = "1";
      v.muted = true; v.loop = true; v.playsInline = true;
      // a pause from the user wins over the observer until they press play again
      v.addEventListener("pause", () => { if (v.dataset.auto === "1") { v.dataset.auto = ""; return; } if (document.visibilityState === "visible") v.dataset.parado = "1"; });
      v.addEventListener("play", () => { v.dataset.parado = ""; });
      if (!quieto.matches) { v.preload = "metadata"; observar(v); }
    });
  }
  // one sound at a time
  document.addEventListener("play", (e) => {
    const v = e.target; if (!(v instanceof HTMLMediaElement) || v.muted) return;
    document.querySelectorAll("video").forEach((o) => { if (o !== v && !o.paused) o.pause(); });
  }, true);
  window.NAOS_BUCLES = bucles;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => bucles()); else bucles();
})();
