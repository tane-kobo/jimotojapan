(() => {
  const P = document.querySelector(".bk-pick"); if (!P) return;
  const lang = document.documentElement.lang || "en", tz = P.dataset.tz, loc = P.dataset.local || "ja";
  const d = P.querySelector(".bk-d"), t = P.querySelector(".bk-t"), n = P.querySelector(".bk-n");
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  try { const now = new Date(); const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    d.min = ymd; if (!d.value) { const x = new Date(ymd + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + 7); d.value = x.toISOString().slice(0, 10); } } catch (e) {}
  try { const z = new Intl.DateTimeFormat(lang, { timeZone: tz, timeZoneName: "long" }).formatToParts(new Date()).find(p => p.type === "timeZoneName");
    if (z) P.querySelector(".bk-tz").textContent = z.value; } catch (e) {}
  function upd() {
    if (!d.value || !t.value) return;
    const day = new Date(d.value + "T00:00:00Z"), [hh, mm] = t.value.split(":").map(Number);
    const df = (l, o) => new Intl.DateTimeFormat(l, { timeZone: "UTC", ...o }).format(day);
    const tm = new Intl.DateTimeFormat(lang, { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(new Date(Date.UTC(2000, 0, 1, hh, mm)));
    const tmL = new Intl.DateTimeFormat(loc, { timeZone: "UTC", hour: "numeric", minute: "2-digit" }).format(new Date(Date.UTC(2000, 0, 1, hh, mm)));
    const sel = [df(lang, { weekday: "short", month: "short", day: "numeric" }), tm, fill(P.dataset.ppl, { n: n.value })].join(" · ");
    const say = fill(P.dataset.say, { date: df(loc, { month: "long", day: "numeric", weekday: "short" }), time: tmL, n: n.value });
    document.querySelectorAll(".bk-sel").forEach(e => { e.textContent = fill(P.dataset.sel, { sel }); e.hidden = false; });
    document.querySelectorAll(".bk-ja").forEach(e => { e.textContent = say; e.closest(".bk-say").hidden = false; });
    const pv = { ymd: d.value.replace(/-/g, ""), ymd_: d.value, hhmm: t.value.replace(":", ""), hh_mm: t.value, n: n.value };   // 確かめたリンクの形だけ（data-pf）
    if (/^\d{8}$/.test(pv.ymd) && /^\d{4}$/.test(pv.hhmm) && /^\d+$/.test(pv.n)) document.querySelectorAll("a[data-pf]").forEach(a => { a.href = fill(a.dataset.pf, pv); });
  }
  [d, t, n].forEach(e => e.addEventListener("change", upd));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", upd); else upd();   // 店の箱は欄より後ろにある
})();
