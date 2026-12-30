// Jimoto Japan：長いエリアの選択（<select>）を「打って選ぶ欄」に置きかえる（くらべる・滞在中・宿のカードで共通）。
// scripts/build_trip.py が data/sites/hotel-total/areapick.js に写す。手で直すのはこのファイル。
// ・かな／漢字／ローマ字／英語で打つと候補がしぼられる（あり・有馬・arima → 有馬温泉。補足に都市・都道府県）
// ・候補はページに入っているデータだけで作る（外へ送らない・通信しない）。サイト内検索と同じ正規化（build_trip.norm）
// ・キーボード（↑↓・Enter・Esc）とタップで選べる（WAI-ARIA の combobox）。下に「近くのエリア」のチップ
// 使い方：<select> の <option value="id" data-k="探す言葉|…" data-k2="都市・県の言葉" data-s="補足" data-ll="緯度,経度"> を用意して
//   AreaPick.enhance(select, { near: () => 基準のid, extra: [[id, ラベル]] })。<select> は残して値を持たせる（今までの処理はそのまま動く）。
(() => {
  "use strict";
  const LG = document.documentElement.lang || "en", JA = LG === "ja";
  // 韓国語・中国語の版（trip_cjk.py）は、その言語で
  const TXL = {
    ko: { ph: "지역·역 이름（예: 오사카, 난바）", none: "찾지 못했습니다. 다른 표기나 영어로도 찾아보세요", near: "가까운 지역:", clear: "지우기", found: "후보 {n}개", hint: "입력하면 후보가 나옵니다", open: "후보 열기" },
    "zh-Hant": { ph: "地區或車站（例如：大阪、難波）", none: "找不到。請試試其他寫法或英文", near: "附近地區：", clear: "清除", found: "{n} 個候選", hint: "輸入後會出現候選", open: "展開候選" },
    "zh-Hans": { ph: "区域或车站（例如：大阪、难波）", none: "没找到。请试试其他写法或英文", near: "附近区域：", clear: "清除", found: "{n} 个候选", hint: "输入后会出现候选", open: "展开候选" },
  };
  const TX = TXL[LG] ? TXL[LG] : JA
    ? { ph: "エリア名・駅名（例：有馬、ありま）", none: "見つかりません。ひらがな・ローマ字・駅名でもお試しください", near: "近くのエリア：", clear: "消す", found: "{n}件の候補", hint: "打つと候補が出ます", open: "候補を開く" }
    : { ph: "Area or station (e.g. Arima, Namba)", none: "No match. Try another spelling, or the station name", near: "Nearby:", clear: "Clear", found: "{n} suggestions", hint: "Start typing to see areas", open: "Show suggestions" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  // build_trip.norm と同じ正規化（search.js と同じ）
  const LONG = /([おこそとのほもよろごぞどぼぽょ])[うお]|([うくすつぬふむゆるぐずづぶぷゅ])う|([えけせてねへめれげぜでべぺ])い/g;
  const norm = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s\-・･'’.,()（）ー]/g, "").replace(LONG, (m, a, b, c) => a || b || c).replace(LONG, (m, a, b, c) => a || b || c);
  const dkm = (p, q) => { const k = Math.cos((p[0] + q[0]) / 2 * Math.PI / 180); return Math.hypot((p[0] - q[0]) * 111.32, (p[1] - q[1]) * 111.32 * k); };
  let uid = 0;

  function items(sel) {
    const out = [];
    for (const o of sel.options) {
      if (!o.value) continue;
      const g = o.parentElement && o.parentElement.tagName === "OPTGROUP" ? o.parentElement.label : "";
      const ll = (o.dataset.ll || "").split(",").map(Number);
      const n = o.textContent.trim();
      out.push({ id: o.value, n, s: o.dataset.s || g, g, ll: ll.length === 2 && ll.every(isFinite) ? ll : null,
                 k: [norm(n), ...String(o.dataset.k || "").split("|")].filter(Boolean), k2: [norm(g), ...String(o.dataset.k2 || "").split("|")].filter(Boolean) });
    }
    return out;
  }
  function score(x, v) {
    let s = 0;
    for (const k of x.k) { if (k === v) return 6; if (k.startsWith(v)) s = Math.max(s, 5); else if (v.length >= 2 && k.includes(v)) s = Math.max(s, 3); }
    if (s) return s;
    for (const k of x.k2) { if (k === v || k.startsWith(v)) s = Math.max(s, 2); else if (v.length >= 2 && k.includes(v)) s = Math.max(s, 1); }
    return s;
  }

  function enhance(sel, opt = {}) {
    if (!sel || sel.dataset.apOn) return sel && sel._ap;
    sel.dataset.apOn = "1";
    const L = items(sel), byId = Object.fromEntries(L.map(x => [x.id, x]));
    const id = "ap" + (++uid), allowEmpty = [...sel.options].some(o => !o.value);
    const wrap = document.createElement("div");
    wrap.className = "ap";
    wrap.innerHTML = `<div class="ap-f"><input type="text" id="${id}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-l" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${esc(opt.ph || TX.ph)}">`
      + `<button type="button" class="ap-x" aria-label="${esc(TX.clear)}" hidden>×</button>`
      + `<ul class="ap-l" id="${id}-l" role="listbox" hidden></ul></div><p class="ap-st" aria-live="polite"></p><div class="ap-near" hidden></div>`;
    sel.insertAdjacentElement("afterend", wrap);
    sel.hidden = true; sel.tabIndex = -1; sel.setAttribute("aria-hidden", "true");
    const inp = wrap.querySelector("input"), list = wrap.querySelector(".ap-l"), st = wrap.querySelector(".ap-st"), near = wrap.querySelector(".ap-near"), x = wrap.querySelector(".ap-x");
    const lab = sel.closest("label");
    if (lab) { lab.htmlFor = id; }
    else if (sel.getAttribute("aria-label")) inp.setAttribute("aria-label", sel.getAttribute("aria-label"));
    let shown = [], act = -1, moved = false;

    // <select> の value を直接変えたとき（ほかの処理・チップ・例）も、入力欄の文字を合わせる
    const P = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    Object.defineProperty(sel, "value", { configurable: true, get() { return P.get.call(this); }, set(v) { P.set.call(this, v); sync(); } });

    function fire() { sel.dispatchEvent(new Event("input", { bubbles: true })); sel.dispatchEvent(new Event("change", { bubbles: true })); }
    function pick(v, focus) {
      if (v === sel.value) { sync(); close(); return; }
      P.set.call(sel, v); sync(); close(); fire();
      if (focus) inp.focus();
    }
    function sync() {
      const it = byId[sel.value];
      inp.value = it ? it.n : "";
      x.hidden = !inp.value;
      wrap.classList.toggle("ap-has", !!it);
      chips();
    }
    function close() { list.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); act = -1; moved = false; }
    function setAct(i) {
      act = i;
      [...list.children].forEach((li, j) => li.setAttribute("aria-selected", String(j === i)));
      const li = list.children[i];
      if (li && li.id) { inp.setAttribute("aria-activedescendant", li.id); li.scrollIntoView({ block: "nearest" }); } else inp.removeAttribute("aria-activedescendant");
    }
    function nearIds(base, n) {
      const b = byId[base]; if (!b) return [];
      const same = L.filter(y => y.id !== base && y.g && y.g === b.g);
      const geo = b.ll ? L.filter(y => y.id !== base && y.ll && !same.includes(y)).map(y => [dkm(b.ll, y.ll), y]).filter(p => p[0] <= 30).sort((p, q) => p[0] - q[0]).map(p => p[1]) : [];
      if (b.ll) same.sort((p, q) => (p.ll ? dkm(b.ll, p.ll) : 99) - (q.ll ? dkm(b.ll, q.ll) : 99));
      return same.concat(geo).slice(0, n).map(y => y.id);
    }
    function render(q) {
      const v = norm(q);
      if (!v) {
        // 何も打っていないとき：基準のエリアと近くのエリア（あれば）
        const base = sel.value || (opt.near && opt.near()) || "";
        shown = [...new Set([...(opt.extra ? opt.extra().map(e => e[0]) : []), base, ...nearIds(base, 6)])].filter(i => byId[i]).slice(0, 8).map(i => byId[i]);
      } else {
        shown = L.map(y => [score(y, v), y]).filter(p => p[0]).sort((p, q2) => q2[0] - p[0] || p[1].n.length - q2[1].n.length).slice(0, 8).map(p => p[1]);
      }
      list.innerHTML = shown.map((y, i) => `<li role="option" id="${id}-o${i}" data-id="${esc(y.id)}" aria-selected="false"${y.id === sel.value ? ' class="cur"' : ""}><span>${esc(y.n)}</span>${y.s ? `<small>${esc(y.s)}</small>` : ""}</li>`).join("")
        || (v ? `<li class="ap-none" aria-disabled="true">${esc(TX.none)}</li>` : "");
      const open = !!list.innerHTML;
      list.hidden = !open; inp.setAttribute("aria-expanded", String(open && shown.length > 0));
      st.textContent = v ? (shown.length ? f(TX.found, { n: shown.length }) : TX.none) : "";
      act = -1; moved = false;
      if (v && shown.length) setAct(0);
    }
    function chips() {
      const base = sel.value || (opt.near && opt.near()) || "";
      const ex = opt.extra ? opt.extra().filter(e => byId[e[0]] && e[0] !== sel.value) : [];
      const ids = nearIds(base, 5).filter(i => i !== sel.value && !ex.some(e => e[0] === i));
      if (base && base !== sel.value && byId[base] && !ex.some(e => e[0] === base)) ids.unshift(base);
      const all = ex.map(e => [e[0], e[1]]).concat(ids.slice(0, 4).map(i => [i, byId[i].n]));
      near.hidden = !all.length || opt.chips === false;
      near.innerHTML = all.length ? `<span class="fine">${esc(TX.near)}</span>` + all.map(([i, n]) => `<button type="button" class="chip" data-id="${esc(i)}">${esc(n)}</button>`).join("") : "";
    }

    inp.addEventListener("focus", () => { inp.select(); render(""); });
    inp.addEventListener("click", () => { if (list.hidden) render(""); });
    inp.addEventListener("input", e => { e.stopPropagation(); x.hidden = !inp.value; render(inp.value); });
    inp.addEventListener("keydown", e => {
      const n = shown.length;
      if (e.key === "ArrowDown") { e.preventDefault(); if (list.hidden) render(inp.value === (byId[sel.value] || {}).n ? "" : inp.value); else if (n) { setAct((act + 1) % n); moved = true; } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (n) { setAct(act <= 0 ? n - 1 : act - 1); moved = true; } }
      else if (e.key === "Enter") { if (!list.hidden && act >= 0 && shown[act]) { e.preventDefault(); pick(shown[act].id); } }
      else if (e.key === "Escape") { if (!list.hidden) { e.preventDefault(); close(); sync(); } }
      else if (e.key === "Tab") { if (!list.hidden && moved && shown[act]) pick(shown[act].id); }
    });
    inp.addEventListener("blur", () => setTimeout(() => {
      if (wrap.contains(document.activeElement)) return;
      const v = norm(inp.value);
      if (!v && allowEmpty && sel.value) { pick(""); return; }
      // 打った文字が1件に決まるなら、それを選ぶ（例：「有馬温泉」と打って欄を離れた）
      if (v && v !== norm((byId[sel.value] || {}).n)) { const hit = L.filter(y => y.k.includes(v)); if (hit.length === 1) { pick(hit[0].id); return; } if (shown.length === 1) { pick(shown[0].id); return; } }
      close(); sync();
    }, 120));
    list.addEventListener("mousedown", e => e.preventDefault());   // 押している間に入力欄からフォーカスが外れないように
    list.addEventListener("click", e => { const li = e.target.closest("li[data-id]"); if (li) pick(li.dataset.id); });
    near.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) pick(b.dataset.id); });
    x.addEventListener("click", () => { if (allowEmpty) { P.set.call(sel, ""); fire(); } inp.value = ""; x.hidden = true; chips(); inp.focus(); });
    sync();
    const api = { input: inp, sync, refresh: chips, nearIds };
    sel._ap = api;
    return api;
  }
  window.AreaPick = { enhance, norm };
})();
