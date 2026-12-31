{
  const s = document.getElementById("waits"); const n = new Date(), H = n.getHours();
  let kind = (s.querySelector(".wk .on") || {}).dataset?.k || "restaurant";
  s.querySelectorAll(".wk button").forEach(b => b.addEventListener("click", () => { kind = b.dataset.k;
    s.querySelectorAll(".wk button").forEach(x => x.classList.toggle("on", x === b));
    s.querySelectorAll(".wb button").forEach(x => { x.disabled = false; x.classList.remove("on"); }); }));
  const sent = new Set();
  s.querySelectorAll(".wb button").forEach(b => b.addEventListener("click", () => {
    if (sent.has(kind)) return; sent.add(kind);
    s.querySelectorAll(".wb button").forEach(x => { x.disabled = true; x.classList.toggle("on", x === b); });
    const we = n.getDay() === 0 || n.getDay() === 6;
    signal("wait", s.dataset.area + "_" + kind + "_" + b.dataset.b + "_h" + H + "_" + (we ? "we" : "wd"));
    s.querySelector(".wt-thx").hidden = false;
  }));
}
