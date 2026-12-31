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
  document.addEventListener("click", ev => {
    const b = ev.target.closest(".ev-cal"); if (!b) return;
    const L = b.closest(".evl"), x = JSON.parse(b.dataset.ev);
    loadCal(L.dataset.cal || "cal.js").then(() => {
      let d = x.date, title = x.title;
      if (x.days > 3) {   // 長い会期：旅の日程に重なる最初の日、なければ今日か初日の1日だけ
        d = ts && ts <= x.end && te >= x.date ? (ts > x.date ? ts : x.date) : (T > x.date ? T : x.date);
        title += x.long;
      }
      const e = { id: x.id, title, date: d, days: x.days > 3 ? 1 : x.days, loc: x.loc, url: x.url, desc: x.desc };
      JJCal.download(JJCal.ics([e], { name: x.title, alarm: JJCal.getAlarm() }), "jimoto-event-" + d + ".ics");
      try { if (typeof signal === "function") signal("cal_export", "event-ics"); } catch (er) {}
    }).catch(() => { location.href = x.url; });
  });
})();
