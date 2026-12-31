(() => {
  const T = window.AGT || {}, $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const area = document.querySelector("main[data-area-id]")?.dataset.areaId || "";
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const R = 6371000, rad = x => x * Math.PI / 180;
  const dist = (a, b) => { const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const wmin = m => Math.max(1, Math.round(m * 1.3 / 80));
  const ll = el => el.dataset.ll ? el.dataset.ll.split(",").map(Number) : null;
  // 1) 条件で並べ替え（何も隠さない）
  function prefer() {
    const p = typeof PROFILE !== "undefined" ? PROFILE.get() : null; if (!p) return;
    const it = new Set(p.interests || []), kids = p.party === "family", small = (p.kids || []).some(k => k === "baby" || k === "u6");
    const want = { food: ["dining"], shopping: ["shopping"], nightlife: ["nightlife"], history: ["culture"], nature: ["nature"] };
    $$(".hl-grid").forEach(gr => {
      const xs = $$(".hl", gr), sc = el => { const t = el.dataset.t.split(" "); let s = 0;
        for (const [k, v] of Object.entries(want)) if (it.has(k) && v.includes(el.dataset.k)) s += 2;
        if (kids && t.includes("kids_ok")) s += 2; if (small && t.includes("stroller_ok")) s += 1; if (p.party === "seniors" && t.includes("free")) s += 0; return s; };
      xs.map((el, i) => [sc(el), i, el]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([s, , el]) => { gr.appendChild(el); el.classList.toggle("you", s > 0); });
      xs.forEach(el => { const t = el.dataset.t.split(" "); $$(".flag", el).forEach(f => { const k = [...f.classList].find(x => x.startsWith("f-"))?.slice(2);
        f.hidden = !((k === "kids_ok" && kids) || (k === "stroller_ok" && small) || k === "rainy_day"); }); });
    });
  }
  prefer(); document.addEventListener("profilechange", prefer);
  // 2) あなたの宿から（緯度・経度だけをこの端末に保存）
  const KEY = "jj_hotel_v1";
  const parse = txt => { const t = String(txt || "").trim(); let m;
    for (const p of [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i, /^\s*\(?(-?\d{1,2}\.\d+)\s*[,，\s]\s*(-?\d{2,3}\.\d+)\)?\s*$/])
      if ((m = t.match(p))) { const a = +m[1], o = +m[2]; if (a > 20 && a < 46 && o > 122 && o < 154) return [a, o]; } return null; };
  function hotel() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function showHotel() {
    const h = hotel();
    $$(".hl").forEach(el => { const y = el.querySelector(".hl-you"), p = ll(el); if (!y) return;
      if (!h || !p) { y.hidden = true; return; } const d = dist(h, p);
      y.textContent = d <= 2500 ? fmt(T.ag_walk_hotel, { n: wmin(d) }) : fmt(T.ag_far_hotel, { km: (d / 1000).toFixed(1) }); y.hidden = false; });
  }
  const inp = document.getElementById("mh-in"), msg = document.querySelector(".mh-msg");
  document.getElementById("mh-ok")?.addEventListener("click", () => { const v = parse(inp.value);
    if (!v) { msg.textContent = T.ag_hotel_bad; return; } localStorage.setItem(KEY, JSON.stringify(v)); msg.textContent = T.ag_hotel_saved; inp.value = "";
    if (typeof signal === "function") signal("guide", "hotel_set"); showHotel(); planUpd(); });
  document.getElementById("mh-clear")?.addEventListener("click", () => { localStorage.removeItem(KEY); msg.textContent = ""; showHotel(); planUpd(); });
  showHotel();
  // 3) 選んだ見どころで回り方（近い順につなぐ）→ Google マップ
  function planUpd() {
    const box = document.querySelector(".myplan"); if (!box) return;
    const sel = $$(".pick input:checked").map(i => i.closest(".hl")).filter(el => ll(el));
    if (sel.length < 2) { box.hidden = true; return; }
    const h = hotel(); let cur = h || ll(sel[0]); const left = sel.slice(), order = [];
    while (left.length) { left.sort((a, b) => dist(cur, ll(a)) - dist(cur, ll(b))); const n = left.shift(); order.push(n); cur = ll(n); }
    let prev = h, li = "";
    for (const el of order) { const p = ll(el); li += `<li>${prev ? `<small>${fmt(T.ag_walk_n, { n: wmin(dist(prev, p)) })}</small>` : ""}<b></b></li>`; prev = p; }
    const ol = box.querySelector("ol"); ol.innerHTML = li; [...ol.querySelectorAll("b")].forEach((b, i) => b.textContent = order[i].dataset.n);
    const pts = order.map(el => el.dataset.ll), org = h ? h.join(",") : pts.shift();
    const u = new URL("https://www.google.com/maps/dir/"); u.searchParams.set("api", "1"); u.searchParams.set("origin", org); u.searchParams.set("destination", pts[pts.length - 1]);
    if (pts.length > 1) u.searchParams.set("waypoints", pts.slice(0, -1).join("|")); u.searchParams.set("travelmode", "walking");
    box.querySelector("a.go").href = u.toString(); box.hidden = false;
  }
  document.addEventListener("change", e => { if (e.target.closest(".pick")) { planUpd(); if (e.target.checked && typeof signal === "function") signal("guide", "plan_add"); } });
  // 4) ひとこと：今も正しい？／役に立った／報告（決まった選択肢だけ。1項目につき1回、この端末で）
  const FB = "jj_fb_v1"; let done = {}; try { done = JSON.parse(localStorage.getItem(FB) || "{}"); } catch (e) {}
  const mark = (el) => { el.classList.add("sent"); const th = el.querySelector(".fb-th"); if (th) th.hidden = false; };
  $$(".fb").forEach(el => { if (done[el.dataset.k]) mark(el); });
  document.addEventListener("change", e => {   // 節の「ご意見」：どの項目のことか
    const s = e.target.closest(".fb-sel"); if (!s) return; const el = s.closest(".fb");
    el.dataset.k = s.dataset.a + "_" + s.value; el.classList.remove("sent"); const th = el.querySelector(".fb-th"); if (th) th.hidden = true;
    if (done[el.dataset.k]) mark(el);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest(".fb button"); if (!b) return; const el = b.closest(".fb"), k = el.dataset.k;
    const v = b.dataset.v, r = b.dataset.r, id = k + "_" + (v || r);
    if (done[id] || (v && v !== "useful" && (done[k + "_yes"] || done[k + "_no"]))) { mark(el); return; }
    if (typeof signal === "function") signal(v ? "fb" : "rep", id);
    done[id] = 1; if (v === "yes" || v === "no") done[k] = 1; localStorage.setItem(FB, JSON.stringify(done)); mark(el);
    const d = b.closest("details.fbx"); if (d) setTimeout(() => { d.open = false; }, 1200);
  });
})();
