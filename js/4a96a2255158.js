(() => {
  const box = document.getElementById("find"); if (!box) return;
  const show = (p, scroll) => { let hit = false;
    box.querySelectorAll(".fd-c").forEach(b => { const on = b.dataset.p === p && b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on ? "true" : "false"); });
    box.querySelectorAll(".fd-p").forEach(d => { const b = box.querySelector(`.fd-c[data-p="${d.dataset.p}"]`); d.hidden = !(b && b.getAttribute("aria-pressed") === "true"); if (!d.hidden) hit = d; });
    if (hit && scroll) requestAnimationFrame(() => box.querySelector(`.fd-c[data-p="${p}"]`).scrollIntoView({ block: "start" })); };
  box.addEventListener("click", e => { const b = e.target.closest(".fd-c"); if (b) show(b.dataset.p, false); });
  const fromHash = (h) => { const m = /^#find-(\w+)$/.exec(h || ""); if (!m) return false; const b = box.querySelector(`.fd-c[data-p="${m[1]}"]`); if (!b) return false;
    b.setAttribute("aria-pressed", "false"); show(m[1], true); return true; };
  document.addEventListener("click", e => { const a = e.target.closest('a[href^="#find-"]'); if (a && fromHash(a.getAttribute("href"))) { e.preventDefault(); e.stopPropagation(); history.replaceState(null, "", a.getAttribute("href")); } }, true);
  addEventListener("hashchange", () => fromHash(location.hash));
  if (location.hash.startsWith("#find-")) { fromHash(location.hash); addEventListener("load", () => { const b = box.querySelector(`.fd-c[aria-pressed="true"]`); if (b) b.scrollIntoView({ block: "start" }); }, { once: true }); }
})();
