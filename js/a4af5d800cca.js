(() => {
  const f = document.querySelector(".nbmap"); if (!f) return;
  const b = f.querySelector(".nbmap-go");
  b && b.addEventListener("click", () => {
    const up = f.dataset.up, d = JSON.parse(f.dataset.pts), box = f.querySelector(".nbmap-l");
    const go = () => {
      const L = window.L; if (!L) return;
      f.querySelector("svg").style.display = "none"; box.hidden = false; b.hidden = true;
      const m = L.map(box, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 17,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(m);
      const all = [];
      if (d.base) { L.circleMarker([d.base[0], d.base[1]], { radius: 9, color: "#fff", weight: 3, fillColor: "#0e7c86", fillOpacity: 1 }).addTo(m).bindTooltip(d.base[2], { permanent: true, direction: "right" }); all.push([d.base[0], d.base[1]]); }
      d.pts.forEach((p, i) => { L.marker([p[0], p[1]], { icon: L.divIcon({ className: "nbpin", html: String(i + 1), iconSize: [24, 24] }) }).addTo(m).bindTooltip(p[2]); all.push([p[0], p[1]]); });
      m.fitBounds(all, { padding: [24, 24] });
    };
    if (window.L) return go();
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = up + "vendor/leaflet/leaflet.css"; document.head.appendChild(css);
    const s = document.createElement("script"); s.src = up + "vendor/leaflet/leaflet.js"; s.onload = go; document.head.appendChild(s);
  });
  document.querySelectorAll(".nbn").forEach(n => n.addEventListener("click", e => e.stopPropagation()));
})();
