(() => {
  const openTo = el => { if (!el) return false; for (let d = el.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true; return true; };
  const target = () => { const h = decodeURIComponent(location.hash.slice(1)); if (!h) return null;
    if (h.startsWith("sv=")) return document.querySelector(`[data-svk="${CSS.escape(h.slice(3))}"]`);
    return document.getElementById(h); };
  const go = (scroll) => { const el = target(); if (openTo(el) && scroll) requestAnimationFrame(() => el.scrollIntoView({ block: "start" })); };
  go(true); addEventListener("load", () => go(!location.hash.startsWith("#sv=")), { once: true });
  addEventListener("hashchange", () => go(true));
  document.addEventListener("click", e => { const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); if (el && openTo(el)) { e.preventDefault(); history.replaceState(null, "", a.getAttribute("href")); el.scrollIntoView({ block: "start" }); } });
})();
