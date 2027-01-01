(() => {
  if (window.__jjEv) return; window.__jjEv = 1;
  const T = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), ok = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
  let D = {}; try { D = JSON.parse(localStorage.getItem("jj_trip_dates_v1")) || {}; } catch (e) {}
  const ts = ok(D.s) ? D.s : "", te = ok(D.e) ? D.e : ts;
  const add = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  window.jjEvState = { T, ts, te };
  const run = () => document.querySelectorAll(".evl").forEach(L => {
    const lim = +L.dataset.days || 0, hz = lim ? add(T, lim) : "9999-12-31"; let n = 0;
    L.querySelectorAll(".ev").forEach(li => {
      const s = li.dataset.s, e = li.dataset.e, gone = e < T || s > hz;
      li.classList.toggle("ev-gone", gone); if (lim) li.hidden = gone;
      const tr = !!ts && s <= te && e >= ts; li.classList.toggle("in-trip", tr);
      const b = li.querySelector(".ev-trip"); if (b) b.hidden = !tr;
      if (!gone) n++;
    });
    const box = L.closest(".evb"); if (box) box.hidden = !n;
  });
  run(); window.jjEvRun = run;
  const loadCal = src => new Promise((res, rej) => { if (window.JJCal) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  // 押したら必ず反応を見せる（2027-01-01 の見直し：保存されるだけで画面に何も出なかった）。長い会期の展覧会は、行く日をその場で選ぶ（今日に決めつけない）
  const say = (li, t) => { let m = li.querySelector(".ev-msg"); if (!m) { m = document.createElement("p"); m.className = "ev-msg"; m.setAttribute("role", "status"); (li.querySelector(".ev-pick") || li.querySelector(".ev-a")).after(m); } m.textContent = t; };
  const save = (L, li, x, d) => {
    const long = x.days > 3, e = { id: x.id, title: x.title + (long ? x.long : ""), date: d, days: long ? 1 : x.days, loc: x.loc, url: x.url, desc: x.desc };
    JJCal.download(JJCal.ics([e], { name: x.title, alarm: JJCal.getAlarm() }), "jimoto-event-" + d + ".ics");
    say(li, (L.dataset.ok || "{d}").replace("{d}", JJCal.fmtDate(d) + (long || x.days <= 1 ? "" : " – " + JJCal.fmtDate(JJCal.addDays(d, x.days - 1)))));
    try { if (typeof signal === "function") signal("cal_export", "event-ics"); } catch (er) {}
  };
  document.addEventListener("click", ev => {
    const b = ev.target.closest(".ev-cal, .ev-pgo"); if (!b) return;
    const L = b.closest(".evl"), li = b.closest(".ev"), x = JSON.parse(li.querySelector(".ev-cal").dataset.ev);
    loadCal(L.dataset.cal || "cal.js").then(() => {
      if (b.classList.contains("ev-pgo")) { const v = li.querySelector(".ev-pd").value; if (ok(v) && v >= x.date && v <= x.end) save(L, li, x, v); else li.querySelector(".ev-pd").focus(); return; }
      if (x.days <= 3) return save(L, li, x, x.date);
      // 長い会期：旅の日程に重なる最初の日（なければ今日か初日）を入れておき、その場で選んでもらう
      const lo = T > x.date ? T : x.date, d0 = ts && ts <= x.end && te >= x.date ? (ts > lo ? ts : lo) : lo;
      let pk = li.querySelector(".ev-pick");
      if (!pk) {
        pk = document.createElement("div"); pk.className = "ev-pick";
        const lab = (L.dataset.pick || "").replace("{s}", JJCal.fmtDate(x.date)).replace("{e}", JJCal.fmtDate(x.end));
        pk.innerHTML = `<label>${JJCal.esc(lab)} <input type="date" class="ev-pd" min="${lo}" max="${x.end}" value="${d0}"></label> <button type="button" class="btn ev-pgo">${JJCal.esc(L.dataset.go || "OK")}</button>`;
        li.querySelector(".ev-a").after(pk);
      }
      const inp = pk.querySelector(".ev-pd"); inp.focus();
    }).catch(() => { location.href = x.url; });
  });
})();
