// Jimoto Japan：サイト内検索（ヘッダーの検索ボタン → その場で結果。Enter で search.html?q=）。docs/TRIP_UGC.md
// scripts/trip_search.py が data/sites/hotel-total/search.js に写す。手で直すのはこのファイル。
// 索引は search/<lang>-core.json（開いたときに読む）と search/<lang>-deep.json（打ち始めたときに読む）。
// 送るもの（匿名）：検索の言葉（40字まで）と件数の区分（0・1〜3・4以上）、押した結果の種類だけ。
// メールアドレス・URL・6桁以上の数字・電話番号の形を含む言葉は送らない。Do Not Track・GPC の端末からは何も送らない。
(() => {
  "use strict";
  const SCRIPT = document.currentScript;
  const ROOT = SCRIPT ? new URL(".", SCRIPT.src).href : new URL("./", location.href).href;
  const JA = document.documentElement.lang === "ja", LANG = JA ? "ja" : "en", LROOT = ROOT + (JA ? "" : "en/");
  const TX = {
    ja: { btn: "検索", ph: "地名・見どころ・店・名物で検索", close: "閉じる", all: "すべての結果を見る", none: "見つかりませんでした。", next: "行き先の一覧から探す", next2: "宿探し（質問に答える）",
      logged: "この言葉を記録しました。今後のページづくりの参考にします。", related: "近い言葉の候補", hint: "地名・駅名・見どころ・店・名物で探せます。ひらがな・ローマ字でも探せます。",
      loading: "読み込み中…", n: "{n}件",
      ty: { c: "都市", a: "エリア", w: "地元の色が濃い街", l: "宿の近くの名所", h: "見どころ", s: "店", n: "周辺・日帰り", f: "名物", e: "行事", t: "テーマ", p: "テーマのスポット", m: "季節の特集" } },
    en: { btn: "Search", ph: "Search places, sights, shops, food", close: "Close", all: "See all results", none: "No results.", next: "Browse all destinations", next2: "Find where to stay (answer a few questions)",
      logged: "We've noted this search and will use it when deciding what to add next.", related: "Did you mean", hint: "Search by place, station, sight, shop or dish. Japanese and romaji both work.",
      loading: "Loading…", n: "{n} results", n1: "1 result",
      ty: { c: "Cities", a: "Areas", w: "Characterful neighbourhoods", l: "Landmarks near stays", h: "Sights", s: "Shops", n: "Nearby & day trips", f: "Local food", e: "Events", t: "Themes", p: "Theme spots", m: "Seasons" } },
  };
  const T = TX[LANG], ORDER = ["x", "c", "a", "w", "l", "h", "s", "n", "f", "e", "t", "p", "m"];
  TX.ja.ty.x = "困ったとき"; TX.en.ty.x = "Help";
  // 困ったときの言葉（落とし物・病気・アレルギー・荷物など）は、地名の索引に無くても助けになるページへ案内する
  const P = JA ? "" : "en/";
  const HELP = [
    [/財布|さいふ|なくし|無くし|失くし|紛失|落とし物|おとしもの|忘れ物|わすれもの|盗|スリ|ひったくり|警察|交番|lost|wallet|stolen|theft|thief|pickpocket|forgot|left (it|my)|police|koban/i,
      JA ? ["落とし物・盗難・警察", "警察110・近くの交番を地図で・訪日外国人向けの相談窓口（24時間）"] : ["Lost or stolen items, police", "Police 110, nearest police box (koban) on a map, 24-hour visitor hotline"], P + "now.html#emg"],
    [/パスポート|大使館|領事館|passport|embassy|consulate/i,
      JA ? ["パスポートをなくした・困ったときの相談", "警察110・訪日外国人向けの相談窓口（24時間・英語など）"] : ["Lost passport and other trouble", "Police 110 and the 24-hour visitor hotline (English and more)"], P + "now.html#emg"],
    [/病院|医者|医師|けが|怪我|ケガ|発熱|熱が|痛|薬|救急|具合|hospital|doctor|clinic|sick|\bill\b|injur|hurt|pain|fever|pharmacy|ambulance|medicine/i,
      JA ? ["病気・けが（医療カード・救急119）", "症状を医師に見せて伝えるカード"] : ["Sick or injured (medical card, ambulance 119)", "Show your symptoms to a doctor in Japanese"], "talk/medical.html"],
    [/アレルギー|ベジ|ヴィーガン|ビーガン|ハラール|グルテン|食べられない|allerg|vegan|vegetarian|halal|gluten|kosher/i,
      JA ? ["食事・アレルギーのカード", "食べられない物を店員に見せて伝える"] : ["Food restrictions and allergy card", "Show staff what you can't eat"], "talk/food.html"],
    [/荷物|ロッカー|預け|手荷物|スーツケース|luggage|locker|baggage|suitcase/i,
      JA ? ["荷物を預けたい", "近くのロッカー・駅の窓口・宿や空港へ送る"] : ["Store or send luggage", "Lockers, station counters, delivery to hotel or airport"], P + "luggage.html"],
    [/ATM|お金|現金|両替|トイレ|コンビニ|money|cash|exchange|toilet|restroom|bathroom|convenience/i,
      JA ? ["いまいる所の近く（ATM・トイレ・コンビニ・交番）", "Google マップで近くを探す"] : ["Near me: ATM, toilets, convenience stores, police box", "Find the nearest on Google Maps"], P + "now.html"],
    [/地震|台風|津波|災害|避難|earthquake|typhoon|tsunami|disaster|evacuat/i,
      JA ? ["災害・緊急のとき", "救急119・警察110・訪日外国人向けの相談窓口（24時間）"] : ["Disasters and emergencies", "Ambulance 119, police 110, 24-hour visitor hotline"], P + "now.html#emg"],
    [/掲示|看板|表示|読めない|\bsigns?\b|notice|what does .* mean/i,
      JA ? ["掲示・表示の意味", "駅や店の掲示を日英で"] : ["What does this sign mean?", "Common signs in stations and shops"], JA ? "signs/ja.html" : "signs/index.html"],
  ];
  const helpHits = q => { const t = String(q || "").normalize("NFKC"); const out = []; for (const [re, [n, s2], u] of HELP) if (re.test(t) && !out.some(x => x.u === u && x.n === n)) out.push({ t: "x", n, s: s2, u }); return out; };
  const TYN = { x: "help", c: "city", a: "area", w: "town", l: "landmark", h: "sight", s: "shop", n: "nearby", f: "food", e: "event", t: "theme", p: "themespot", m: "season" };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f = (s, o) => String(s === T.n && o.n === 1 && T.n1 ? T.n1 : s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  // build_trip.norm と同じ正規化
  const LONG = /([おこそとのほもよろごぞどぼぽょ])[うお]|([うくすつぬふむゆるぐずづぶぷゅ])う|([えけせてねへめれげぜでべぺ])い/g;
  const norm = s => String(s || "").normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s\-・･'’.,()（）ー]/g, "").replace(LONG, (m, a, b, c) => a || b || c).replace(LONG, (m, a, b, c) => a || b || c);

  // ---------- 索引（必要になったときに読む） ----------
  const IDX = { core: null, deep: null }, wait = {};
  function load(part) {
    if (IDX[part]) return Promise.resolve(IDX[part]);
    if (!wait[part]) wait[part] = fetch(ROOT + "search/" + LANG + "-" + part + ".json").then(r => r.ok ? r.json() : []).catch(() => []).then(xs => (IDX[part] = (xs || []).map(x => ({ t: x[0], n: x[1], s: x[2], u: x[3], k: String(x[4] || "").split("|") }))));
    return wait[part];
  }
  const score1 = (x, v) => { let s = 0; for (const k of x.k) { if (!k) continue; if (k === v) return 4; if (k.startsWith(v)) s = Math.max(s, 3); else if (k.includes(v)) s = Math.max(s, v.length >= 2 ? 2 : 1); } return s; };
  // 2語以上：どの言葉も、名前・読み・場所（補足の欄）のどれかに含むもの
  const scoreAll = (x, vs) => { let m = 9; for (const v of vs) { let s = score1(x, v); if (!s && (norm(x.n).includes(v) || norm(x.s).includes(v))) s = 1; if (!s) return 0; m = Math.min(m, s); } return m; };
  function find(q, per) {
    const v = norm(q); if (!v) return { v, groups: [], total: 0 };
    const all = (IDX.core || []).concat(IDX.deep || []);
    let hit = [];
    for (const x of all) { const s = score1(x, v); if (s) hit.push([s, x]); }
    let vs = String(q).normalize("NFKC").trim().split(/\s+/).map(norm).filter(Boolean);
    if (vs.length < 2 && !hit.length) vs = String(q).normalize("NFKC").trim().split(/[のでにへ](?=[^のでにへ]{2})/).map(norm).filter(w => w.length >= 2);
    if (vs.length >= 2) for (const x of all) { const s = scoreAll(x, vs); if (s) hit.push([s, x]); }
    for (const h of helpHits(q)) hit.push([5, h]);
    hit.sort((a, b) => b[0] - a[0] || ORDER.indexOf(a[1].t) - ORDER.indexOf(b[1].t) || a[1].n.length - b[1].n.length);
    const seen = new Set(), by = {};
    for (const [, x] of hit) { const id = x.t + x.u; if (seen.has(id)) continue; seen.add(id); (by[x.t] = by[x.t] || []).push(x); }
    const groups = ORDER.filter(t => by[t]).map(t => ({ t, xs: by[t].slice(0, per), n: by[t].length }));
    return { v, groups, total: seen.size };
  }
  // 見つからないとき：文字の2つ組の重なりで近い名前
  function related(q) {
    const v = norm(q); if (v.length < 2) return [];
    const bg = s => { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
    const a = bg(v), out = [];
    for (const x of (IDX.core || []).concat(IDX.deep || [])) {
      let best = 0;
      for (const k of x.k) { if (!k || Math.abs(k.length - v.length) > 6) continue; const b = bg(k); let n = 0; a.forEach(g => { if (b.has(g)) n++; }); best = Math.max(best, (2 * n) / (a.size + b.size || 1)); }
      if (best >= 0.4) out.push([best, x]);
    }
    const seen = new Set();
    return out.sort((p, q2) => q2[0] - p[0]).map(p => p[1]).filter(x => !seen.has(x.n) && seen.add(x.n)).slice(0, 5);
  }

  // ---------- 匿名の記録 ----------
  const dnt = () => navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  const clean = q => String(q || "").normalize("NFKC").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 40);
  const unsafe = q => /@|https?:|www\.|\.(com|net|org|jp|io)\b|\d{6,}|\d{2,4}[-\s()]\d{2,4}[-\s]\d{3,4}|\+\d{6,}/.test(q.replace(/(\d)[\s-](?=\d)/g, "$1-"));
  const sent = new Set();
  function logQuery(q, total) {
    const t = clean(q);
    if (!t || (t.length < 2 && /^[\x00-\x7f]*$/.test(t)) || unsafe(t) || dnt() || sent.has(t)) return false;
    if (!(window.goatcounter && window.goatcounter.count)) return false;
    sent.add(t);
    const b = total === 0 ? "0" : total <= 3 ? "1" : "4";
    window.goatcounter.count({ path: "/hotel-total/req/s" + b + "/" + encodeURIComponent(t), event: true });
    return true;
  }
  const pick = t => { if (!dnt() && typeof signal === "function") signal("search_pick", TYN[t] || "x"); };

  // ---------- 描く ----------
  const href = u => (/^(en\/|talk\/|signs\/)/.test(u) ? ROOT : LROOT) + u;
  function groupsHtml(r, more) {
    return r.groups.map(g => `<section class="js-g"><h3>${esc(T.ty[g.t] || g.t)}${more && g.n > g.xs.length ? ` <small>${esc(f(T.n, { n: g.n }))}</small>` : ""}</h3><ul>`
      + g.xs.map(x => `<li><a href="${esc(href(x.u))}" data-t="${esc(x.t)}"><b>${esc(x.n)}</b>${x.s ? `<span>${esc(x.s)}</span>` : ""}</a></li>`).join("") + "</ul></section>").join("");
  }
  function noneHtml(q, logged) {
    const rel = related(q);
    return `<div class="js-none"><p><b>${esc(T.none)}</b>${logged ? " " + esc(T.logged) : ""}</p>`
      + (rel.length ? `<p class="js-rel">${esc(T.related)}${JA ? "：" : ": "}` + rel.map(x => `<a href="${esc(href(x.u))}" data-t="${esc(x.t)}">${esc(x.n)}</a>`).join(JA ? "、" : ", ") + "</p>" : "")
      // 候補もないときの次の一歩（2026-12-31 利用者の役の点検：「見つかりませんでした。」だけで行き止まりだった）
      + `<p class="js-rel"><a href="${esc(LROOT)}cities.html">${esc(T.next)} →</a>　<a href="${esc(LROOT)}stay.html">${esc(T.next2)} →</a></p>` + "</div>";
  }

  // ---------- ヘッダーの検索 ----------
  const SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const nav = document.querySelector("header.bar nav.mainnav");
  let panel = null, inp = null, out = null, tm = 0, logT = 0, last = { q: "", total: -1 };
  function openPanel() {
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "jjs"; panel.className = "jjs"; panel.hidden = true;
      panel.innerHTML = `<form class="jjs-f" role="search" action="${esc(LROOT + "search.html")}" method="get">${SVG}<input type="search" name="q" id="jjs-q" placeholder="${esc(T.ph)}" aria-label="${esc(T.btn)}" autocomplete="off" enterkeyhint="search">`
        + `<button type="button" class="jjs-x" aria-label="${esc(T.close)}">×</button></form><div class="jjs-r" aria-live="polite"><p class="fine">${esc(T.hint)}</p></div>`;
      document.body.appendChild(panel);
      inp = panel.querySelector("input"); out = panel.querySelector(".jjs-r");
      inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(run, 120); });
      panel.querySelector(".jjs-f").addEventListener("submit", e => { if (!inp.value.trim()) { e.preventDefault(); return; } clearTimeout(logT); last = { q: "", total: -1 }; });   // 記録は結果のページで1回だけ
      panel.querySelector(".jjs-x").addEventListener("click", closePanel);
      panel.addEventListener("click", e => { const a = e.target.closest("a[data-t]"); if (a) { flush(); pick(a.dataset.t); } });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && panel && !panel.hidden) closePanel(); });
      document.addEventListener("click", e => { if (panel && !panel.hidden && !panel.contains(e.target) && !e.target.closest(".jjs-b")) closePanel(); });
    }
    panel.hidden = false; btn.setAttribute("aria-expanded", "true");
    load("core"); inp.focus();
  }
  function closePanel() { if (!panel) return; flush(); panel.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  async function run() {
    const q = inp.value;
    if (!norm(q)) { out.innerHTML = `<p class="fine">${esc(T.hint)}</p>`; return; }
    if (!IDX.core || !IDX.deep) { out.innerHTML = `<p class="fine">${esc(T.loading)}</p>`; await Promise.all([load("core"), load("deep")]); if (q !== inp.value) return; }
    const r = find(q, 4);
    last = { q, total: r.total };
    out.innerHTML = r.total ? groupsHtml(r, false) + `<p class="jjs-all"><a href="${esc(LROOT + "search.html?q=" + encodeURIComponent(q))}">${esc(T.all)}（${esc(f(T.n, { n: r.total }))}）→</a></p>` : noneHtml(q, false);
    clearTimeout(logT); logT = setTimeout(() => flush(), 1500);   // 打ち終わってから記録する（途中の文字は送らない）
  }
  function flush() {
    clearTimeout(logT);
    if (!last.q || last.total < 0) return;
    const ok = logQuery(last.q, last.total);
    if (ok && last.total === 0 && out && panel && !panel.hidden) out.innerHTML = noneHtml(last.q, true);
    last = { q: "", total: -1 };
  }
  let btn = null;
  if (nav && !document.getElementById("srp")) {
    btn = document.createElement("button");
    btn.type = "button"; btn.className = "jjs-b"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "jjs");
    btn.innerHTML = SVG + `<span class="jjs-bl">${esc(T.btn)}</span>`;
    btn.setAttribute("aria-label", T.btn);
    nav.appendChild(btn);
    btn.addEventListener("click", () => (panel && !panel.hidden ? closePanel() : openPanel()));
    btn.addEventListener("pointerenter", () => load("core"), { once: true });
    addEventListener("pagehide", flush);
  }

  // ---------- 結果のページ（search.html?q=） ----------
  const srp = document.getElementById("srp");
  if (srp) {
    const q0 = new URLSearchParams(location.search).get("q") || "", sq = document.getElementById("srp-q"), box = document.getElementById("srp-r");
    sq.value = q0;
    const show = async (q, final) => {
      if (!norm(q)) { box.innerHTML = `<p class="fine">${esc(T.hint)}</p>`; return; }
      box.innerHTML = `<p class="fine">${esc(T.loading)}</p>`;
      await Promise.all([load("core"), load("deep")]);
      const r = find(q, 30);
      const logged = final ? logQuery(q, r.total) : false;
      box.innerHTML = r.total ? `<p class="srp-n">${esc(f(T.n, { n: r.total }))}</p>` + groupsHtml(r, true) : noneHtml(q, logged);
    };
    show(q0, true);
    let t2 = 0;
    sq.addEventListener("input", () => { clearTimeout(t2); t2 = setTimeout(() => show(sq.value, false), 150); });
    box.addEventListener("click", e => { const a = e.target.closest("a[data-t]"); if (a) pick(a.dataset.t); });
  }
})();
