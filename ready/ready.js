// scripts/build_ready.py が作る（手で直さない）。答えとチェックは localStorage にだけ保存する
(() => {
  const $ = id => document.getElementById(id), KEY = "ready.v1";
  let S = { p: { visa: "", ap: "", len: "", style: [], rail: "" }, done: {} };
  try { const s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && s.p && s.done) S = s; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const form = $("prof"), items = [...document.querySelectorAll("li.it")];
  // フォームへ復元
  form.querySelectorAll("input[name]").forEach(i => { i.checked = i.name === "style" ? S.p.style.includes(i.value) : S.p[i.name] === i.value; });
  items.forEach(li => { li.querySelector("input[type=checkbox]").checked = !!S.done[li.dataset.id]; });
  function visible(li) {
    const P = S.p, d = li.dataset;
    if (d.len && !(P.len && d.len.split(" ").includes(P.len))) return false;
    if (d.visa && !(P.visa && d.visa.split(" ").includes(P.visa))) return false;
    if (d.style && !P.style.some(s => d.style.split(" ").includes(s))) return false;
    if (d.rail && !(P.rail && d.rail.split(" ").includes(P.rail))) return false;
    return true;
  }
  let apply = function () {
    let n = 0, dn = 0;
    items.forEach(li => {
      const v = visible(li); li.hidden = !v;
      const c = li.querySelector("input[type=checkbox]").checked; li.classList.toggle("done", c);
      li.classList.toggle("hot", li.dataset.id === "visa" && (S.p.visa === "need" || S.p.visa === "unsure"));
      if (v) { n++; if (c) dn++; }
    });
    document.querySelectorAll("section.ph").forEach(sec => {
      const vis = [...sec.querySelectorAll("li.it")].filter(li => !li.hidden);
      sec.hidden = !vis.length;
      sec.querySelector(".pc").textContent = vis.length ? `${vis.filter(li => li.classList.contains("done")).length}/${vis.length}` : "";
    });
    $("pt").textContent = READY_UI.progress.replace("{d}", dn).replace("{n}", n);
    const pct = n ? Math.round(dn / n * 100) : 0;
    $("pf").style.width = pct + "%"; document.querySelector(".pg").setAttribute("aria-valuenow", pct);
    // 空港の欄
    const box = $("apbox");
    if (box) {
      const src = document.querySelector(`#apsrc .ap[data-ap="${S.p.ap}"]`);
      box.innerHTML = src ? src.outerHTML.replace(" hidden", "") : "";
      if (src) { const li = box.closest("li.it"); if (li && !li.dataset.auto) { li.querySelector("details").open = true; li.dataset.auto = "1"; } }
    }
  };
  form.addEventListener("change", e => {
    if (e.target.type === "date") return;
    const f = new FormData(form);
    S.p = { visa: f.get("visa") || "", ap: f.get("ap") || "", len: f.get("len") || "", style: f.getAll("style"), rail: f.get("rail") || "" };
    save(); apply();
    if (typeof signalLater === "function") signalLater(() => signal("ready", [S.p.visa || "x", S.p.ap || "x", S.p.len || "x", S.p.style.sort().join("_") || "x"].join("-")));
  });
  items.forEach(li => li.querySelector("input[type=checkbox]").addEventListener("change", e => {
    if (e.target.checked) S.done[li.dataset.id] = 1; else delete S.done[li.dataset.id];
    save(); apply();
  }));
  $("reset").addEventListener("click", () => { S.done = {}; items.forEach(li => li.querySelector("input[type=checkbox]").checked = false); save(); apply(); });
  // 文字でコピー
  function asText() {
    const out = [READY_UI.copy_head, ""];
    document.querySelectorAll("section.ph").forEach(sec => {
      if (sec.hidden) return;
      out.push("■ " + READY_UI.phases[sec.id.slice(3)]);
      sec.querySelectorAll("li.it").forEach(li => {
        if (li.hidden) return;
        const t = li.querySelector(".tt").textContent, how = li.querySelectorAll(".ib > p")[1];
        out.push(`${li.classList.contains("done") ? "[x]" : "[ ]"} ${t}`);
        if (how) out.push("    " + how.textContent.replace(/\s+/g, " ").trim());
        li.querySelectorAll(".srcs a").forEach(a => out.push("    " + a.href));
      });
      out.push("");
    });
    out.push(location.href.split("#")[0] + "  (" + READY_UI.checked + ")");
    return out.join("\n");
  }
  $("copy").addEventListener("click", async () => {
    const t = asText(); let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e2) {} ta.remove();
    }
    if (ok) { $("copy").textContent = READY_UI.copied; setTimeout(() => $("copy").textContent = READY_UI.copy, 1800); }
    if (typeof signal === "function") signal("ready_action", "copy");
  });
  // 印刷：閉じた項目も中身ごと印刷する
  let opened = [];
  addEventListener("beforeprint", () => { opened = [...document.querySelectorAll("li.it details:not([open])")]; opened.forEach(d => d.open = true); });
  addEventListener("afterprint", () => { opened.forEach(d => d.open = false); opened = []; });
  // 押したことが分かるように、ボタンの文字を変えてから印刷の画面を開く（閉じたら元に戻す）
  $("print").addEventListener("click", () => {
    const b = $("print"); b.textContent = READY_UI.printing; b.setAttribute("aria-busy", "true");
    if (typeof signal === "function") signal("ready_action", "print");
    setTimeout(() => { print(); setTimeout(() => { b.textContent = READY_UI.print; b.removeAttribute("aria-busy"); }, 1500); }, 60);
  });
  // ---------- 旅の日にち → 項目ごとの期限・カレンダー・飛行機（cal.js・flight.js。この端末だけ） ----------
  const C = window.JJCal, FLm = window.JJFlight, ds = $("rd-s"), de = $("rd-e");
  const dueOf = li => {
    const v = li.dataset.due, D = C ? C.getDates() : {};
    if (!v) return "";
    const [r, n] = v.split(":"), base = r === "a" ? D.s : D.e;
    return base ? C.addDays(base, +n) : "";
  };
  const fmtD = d => { try { return new Intl.DateTimeFormat(document.documentElement.lang, { month: "short", day: "numeric", weekday: "short", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z")); } catch (e) { return d; } };
  function dues() {
    if (!C) return;
    const D = C.getDates(), today = C.today();
    if (ds) ds.value = D.s; if (de) de.value = D.e;
    const ob = C.getFlights().legs.find(l => l.dir === "out");   // 行きの便の到着空港 → 「到着する空港」（まだ選んでいなければ）
    if (ob && ob.to && !S.p.ap) { const r = form.querySelector(`input[name="ap"][value="${ob.to.toLowerCase()}"]`); if (r) { r.checked = true; S.p.ap = r.value; save(); ap0(); } }
    items.forEach(li => {
      const sp = li.querySelector(".due"), d = dueOf(li);
      if (!sp) return;
      sp.hidden = !d;
      if (!d) return;
      const late = d < today && !li.classList.contains("done"), U = READY_UI.due;
      sp.textContent = d === today ? U.today : late ? U.late.replace("{d}", fmtD(d)) : (li.dataset.due.endsWith(":0") ? U.on : U.by).replace("{d}", fmtD(d));
      sp.classList.toggle("late", late);
    });
    if (C) C.panel($("rd-cal"), { sig: "ready", dateInput: false, file: "japan-trip-todo", name: READY_UI.cal_name, empty: READY_UI.cal_empty, toggles: ["flights"], events: () => {
      const out = [], today = C.today();
      items.forEach(li => {
        if (li.hidden || li.classList.contains("done")) return;
        const d = dueOf(li); if (!d) return;
        const how = li.querySelectorAll(".ib > p")[1], src = li.querySelector(".srcs a");
        out.push({ id: "todo-" + li.dataset.id, title: li.querySelector(".tt").textContent, date: d < today ? today : d,
          desc: (how ? how.textContent.replace(/\s+/g, " ").trim() : "") + (src ? "\n" + src.href : ""), url: location.href.split("#")[0] });
      });
      return out;
    } });
  }
  [ds, de].forEach(i => i && i.addEventListener("change", () => { if (C) C.setDates({ s: ds.value, e: de.value }); dues(); }));
  if (FLm && FLm.form) FLm.form($("rd-fl"), () => { dues(); });
  const ap0 = apply;
  apply = () => { ap0(); dues(); };
  apply();
})();
