(() => {
  const b = document.querySelector(".lg-only"); if (!b) return;
  b.addEventListener("click", () => {
    const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on));
    document.querySelectorAll(".th-sp").forEach(x => { x.hidden = on && !(x.dataset.lg || "").split(" ").includes("en"); });
    document.querySelectorAll(".nb-band").forEach(h => { let n = h.nextElementSibling, any = false; while (n && !n.classList.contains("nb-band")) { if (!n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; });
  });
})();
