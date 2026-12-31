{
  const d = new Date(Date.now() + 9 * 3600e3), ym = d.toISOString().slice(0, 7), day = d.toISOString().slice(0, 10);
  const cs = [...document.querySelectorAll("#season-now .sn-nc")];
  if (cs.length > 2 && cs[0].dataset.ym < ym) {
    const labs = cs.slice(0, 2).map(a => a.querySelector(".sn-nl").textContent), v = cs.filter(a => a.dataset.ym >= ym).slice(0, 2);
    cs.forEach(a => { a.hidden = !v.includes(a); }); v.forEach((a, i) => { a.querySelector(".sn-nl").textContent = labs[i]; });
  }
  document.querySelectorAll("#season-now .sn-fc").forEach(a => { if (a.dataset.until < day || a.dataset.from > day) a.hidden = true; });
}
