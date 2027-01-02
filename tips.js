/* Jimoto Japan：気の利く一言（scripts/trip_tips.py が tips.js として配る。手で直すのはこのファイル）。docs/TRIP_TIPS.md
   使い方（どのページからでも）：
     JimotoTips.get(ctx, {max: 3}).then(list => …)      … [{id, text, why, source, checked, action:{href,label}|null, kind, lang}]
     JimotoTips.for(ctx, {max: 3})                       … 読み込み済みなら同じものをすぐ返す（まだなら []）
     JimotoTips.render(el, ctx, {max: 3})                … 「ここも気をつけて」の箱を el に描く（一言が無ければ el を空にして隠す）
     JimotoTips.fromPage(extra)                          … この端末の旅の条件（PROFILE）と旅の日程（jj_trip_dates_v1）と言語から ctx を作る
   ctx（分かる所だけでよい。分からない所は一言を出さないだけで、聞き返さない）：
     {lang, areas:[エリアの id], stations:["北上"], dates:{from:"2027-01-20", to:"2027-01-21"},
      party:"solo|couple|friends|family|seniors|business", kids:[3] または ["u6"], purpose:"business|leisure|onsen|anniversary",
      car:true, foreign:true, home:"CN", from:"東京", meet:"09:00", arrive:"21:30", budget:9800,
      spots:[{name, closed:[1] (0=日…6=土), last:"16:30", src, checked}]}
   外への通信はしない（同じサイトの tips.json だけ）。条件は送らない。 */
(function () {
  "use strict";
  if (window.JimotoTips) return;
  const LANGS = ["ja", "en", "ko", "zh-Hant", "zh-Hans"];
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? me.replace(/[^/]*$/, "") : "";
  const LDIR = { ja: "", en: "en/", ko: "ko/", "zh-Hant": "zh-hant/", "zh-Hans": "zh-hans/" };
  let D = null, P = null, SN = null, SP = null;
  const langOf = s => { s = String(s || document.documentElement.lang || "en"); return s.startsWith("ja") ? "ja" : s.startsWith("ko") ? "ko" : /^zh-(hans|cn|sg)/i.test(s) ? "zh-Hans" : s.startsWith("zh") ? "zh-Hant" : "en"; };
  const fm = (s, o) => String(s || "").replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tx = (o, L) => (o ? (o[L] ? [o[L], ""] : (L.startsWith("zh") && o.ja && !o.en) ? [o.ja, "ja"] : o.en ? [o.en, L === "en" ? "" : "en"] : o.ja ? [o.ja, L === "ja" ? "" : "ja"] : ["", ""]) : ["", ""]);
  const t1 = (o, L) => tx(o, L)[0];
  const hm = s => { const m = /^(\d{1,2}):(\d{2})/.exec(String(s || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const hhmm = n => Math.floor(n / 60) + ":" + String(Math.round(n % 60)).padStart(2, "0");
  const isoOk = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
  const dparse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const diso = d => d.toISOString().slice(0, 10);

  function load() {
    if (D) return Promise.resolve(D);
    if (!P) P = fetch(ROOT + "tips.json").then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => { D = d; return d; });
    return P;
  }

  // 駅の名前の訳：finder/st.json（[日本語, 英語, 緯度, 経度, …, …, 韓国語]。駅探しと同じファイルなので、たいていはもう読んである）
  function loadSt() {
    if (!SP) SP = fetch(ROOT + "finder/st.json").then(r => (r.ok ? r.json() : null)).catch(() => null).then(d => {
      SN = {};
      for (const r of (d && d.s) || []) for (const k of [r[0], r[1], r[6]]) if (k && !SN[k]) SN[k] = r;
      return SN;
    });
    return SP;
  }
  const needSt = c => !!(c && (c.stations || []).length && langOf(c.lang) !== "ja");
  function stName(s, L) {   // 韓国語はハングルの駅名、中国語は漢字、英語はローマ字。訳が無ければ空（別の字の名前は混ぜない）
    if (!s) return "";
    const r = SN && SN[s];
    const v = r ? (L === "ja" || L.startsWith("zh") ? r[0] : L === "ko" ? r[6] || "" : r[1] || r[0]) : s;
    if (L === "ko") return /[\uac00-\ud7a3]/.test(v) ? v : "";
    if (L.startsWith("zh")) return latin(v) || /[\uac00-\ud7a3]/.test(v) ? "" : v;
    return v;
  }

  // ---------- 条件をそろえる ----------
  function norm(c0) {
    const c = Object.assign({}, c0 || {});
    const L = langOf(c.lang);
    const A = (D && D.areas) || {};
    const areas = [], stations = [];
    for (const a of c.areas || []) if (A[a] && !areas.includes(a)) areas.push(a);
    for (const s of c.stations || []) {
      const hit = Object.keys(A).find(k => A[k].st === s);
      if (hit && !areas.includes(hit)) areas.push(hit); else if (!hit) stations.push(s);
    }
    let party = c.party || "";
    let purpose = c.purpose || (party === "business" ? "business" : "");
    if (party === "business") party = "solo";
    const kids = (c.kids || []).map(k => (typeof k === "number" ? k : k === "baby" ? 0 : k === "u6" ? 3 : k === "6to12" ? 8 : parseInt(k, 10))).filter(n => n >= 0 && n < 18);
    if (kids.length && !party) party = "family";
    const home = String(c.home || (L === "zh-Hans" ? "CN" : L === "ko" ? "KR" : L === "ja" ? "JP" : "")).toUpperCase();
    const foreign = c.foreign != null ? !!c.foreign : (c.home ? home !== "JP" : L !== "ja");
    const days = [];
    if (c.dates && isoOk(c.dates.from)) {
      const a = dparse(c.dates.from), b = isoOk(c.dates.to) && c.dates.to >= c.dates.from ? dparse(c.dates.to) : a;
      for (let d = a; d <= b && days.length < 21; d = new Date(d.getTime() + 864e5)) days.push(diso(d));
    }
    const onsen = purpose === "onsen" || (c.interests || []).includes("onsen") || areas.some(a => A[a].on);
    const meet = hm(c.meet), arrive = hm(c.arrive);
    const kinds = areas.map(a => A[a].k || "");
    const rural = areas.length > 0 && kinds.some(k => ["onsen", "nature", "resort", "heritage"].includes(k)) && !kinds.includes("city_district");
    return { L, areas, stations, party, purpose, kids, home, foreign, days, months: [...new Set(days.map(d => +d.slice(5, 7)))], onsen, car: !!c.car,
      meet, arrive, rural, budget: +c.budget > 0 ? Math.round(+c.budget) : 0, from: c.from || "", spots: Array.isArray(c.spots) ? c.spots : [],
      regions: [...new Set(areas.map(a => A[a].r))], night: !!c.night };
  }

  function match(cond, x) {
    for (const [k, v] of Object.entries(cond || {})) {
      if (k === "purpose" && !v.includes(x.purpose)) return false;
      if (k === "party" && !v.includes(x.party)) return false;
      if (k === "foreign" && v !== x.foreign) return false;
      if (k === "lang" && !v.includes(x.L)) return false;
      if (k === "home" && !v.includes(x.home)) return false;
      if (k === "car" && v !== x.car) return false;
      if (k === "onsen" && v !== x.onsen) return false;
      if (k === "kids" && v !== x.kids.length > 0) return false;
      if (k === "kids_max" && !x.kids.some(n => n <= v)) return false;
      if (k === "early" && !(x.meet != null && x.meet <= 9 * 60 + 30)) return false;
      if (k === "late" && !(x.arrive != null && x.arrive >= 21 * 60)) return false;
      if (k === "arr_before" && !(x.arrive != null && x.arrive < hm(v))) return false;
      if (k === "months" && !x.months.some(m => v.includes(m))) return false;
      if (k === "regions" && !x.regions.some(r => v.includes(r))) return false;
      if (k === "areas" && !x.areas.some(a => v.includes(a))) return false;
      if (k === "rural" && v !== x.rural) return false;
      if (k === "dates" && v !== x.days.length > 0) return false;
    }
    return true;
  }

  const CJK = L => L === "ko" || L.startsWith("zh");
  const latin = v => /[A-Za-z]{2,}/.test(String(v || ""));
  function areaName(a, L) {   // その言語の名前（scripts/trip_tips.py の area_names）。韓国語・中国語で訳が無ければ空（英語の名前は混ぜない）
    const n = (D.areas[a] || {}).n || {};
    return n[L] || (CJK(L) ? "" : n.en || n.ja) || "";
  }
  const own = (o, L) => (o && o[L] ? [o[L], ""] : CJK(L) ? ["", ""] : tx(o, L));   // 韓国語・中国語：その言語の文だけ（英語に落とさない）

  function whyText(keys, x, extra) {
    const L = x.L, out = [];
    for (const k of keys) {
      const w = D.why[k]; if (!w) continue;
      const kid = x.kids.length ? Math.min(...x.kids) : "";
      const o = Object.assign({ t: x.meet != null && k === "early" ? hhmm(x.meet) : x.arrive != null ? hhmm(x.arrive) : "", n: kid, a: x.areas[0] ? areaName(x.areas[0], L) : stName(x.stations[0], L) }, extra || {});
      if (k === "area" && !o.a) continue;
      out.push(fm(w[L] || w.en, o));
    }
    return out.slice(0, 2).join(L === "ja" || L.startsWith("zh") ? "・" : " · ");
  }
  function yen(n, L) { return fm(D.tpl.yen[L] || D.tpl.yen.en, { n: Number(n).toLocaleString("en-US") }); }
  function dur(m, L) {
    const h = Math.floor(m / 60), mm = Math.round((m % 60) / 10) * 10;
    if (L === "ja") return (h ? h + "時間" : "") + (mm ? mm + "分" : "");
    if (L === "ko") return (h ? h + "시간" : "") + (mm ? " " + mm + "분" : "");
    if (L.startsWith("zh")) return (h ? h + (L === "zh-Hans" ? "小时" : "小時") : "") + (mm ? mm + "分" : "");
    return (h ? h + " h" : "") + (mm ? " " + mm + " min" : "");
  }
  function mdText(s, L) {
    const m = +s.slice(5, 7), d = +s.slice(8, 10);
    return L === "ja" || L.startsWith("zh") ? `${m}月${d}日` : L === "ko" ? `${m}월 ${d}일` : new Date(Date.UTC(2000, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  }
  function rangeText(a, b, L) { return a === b ? mdText(a, L) : mdText(a, L) + (L === "en" ? "–" : "〜") + mdText(b, L); }

  // ---------- 宿泊税（scripts/trip_tax.py・trip_biz.TAXF と同じ考え方） ----------
  function taxOf(r, p) {
    for (const [lo, hi, t] of r.b) if (p >= lo && (hi == null || p < hi + 1)) return t;
    if (r.r) { const t = Math.floor(p * r.r / 100); return r.c ? Math.min(t, r.c) : t; }
    return 0;
  }
  function taxParts(r, L) {
    const F = D.taxf[L] || D.taxf.en, y = n => fm(F.yen, { n: Number(n).toLocaleString("en-US") }), parts = [];
    r.b.forEach(([lo, hi, t], j) => {
      let nx = j + 1 < r.b.length ? r.b[j + 1][0] : null;
      if (nx == null && r.r && hi != null) nx = hi + 1;
      if (!lo && !t) parts.push(nx ? fm(F.under, { n: nx.toLocaleString("en-US") }) : F.none);
      else if (!lo) parts.push(y(t));
      else parts.push(fm(F.from, { n: lo.toLocaleString("en-US"), t: y(t) }));
    });
    if (r.r) parts.push(fm(F.rate, { r: r.r }) + (r.c ? fm(F.cap, { c: y(r.c) }) : ""));
    return parts.join(F.j);
  }
  function taxTips(x, day, out) {
    const seen = new Set();
    for (const a of x.areas.slice(0, 2)) for (const k of D.areas[a].tax || []) {
      if (seen.has(k)) continue; seen.add(k);
      const T = D.tax[k]; if (!T) continue;
      let cur = null, nxt = null;
      for (const [ef, r] of T.segs) { if (!ef || ef <= day) cur = [ef, r]; else if (!nxt) nxt = [ef, r]; }
      if (!cur) continue;
      const L = x.L, F = D.taxf[L] || D.taxf.en;
      let s = taxParts(cur[1], L);
      const lastDay = x.days.length ? x.days[x.days.length - 1] : day;
      if (nxt && nxt[0] <= diso(new Date(dparse(lastDay).getTime() + 120 * 864e5))) {   // 旅のあと4か月以内の改定は書く
        const d = L === "ja" ? `${nxt[0].slice(0, 4)}年${+nxt[0].slice(5, 7)}月${+nxt[0].slice(8, 10)}日` : nxt[0];
        s += fm(F.after, { d, s: taxParts(nxt[1], L) });
      }
      const nm = T.n[L] || (CJK(L) ? areaName(a, L) : t1(T.n, L));   // 市町村の訳が無い韓国語は、泊まるエリアの名前で
      if (!nm) continue;
      let text = fm(D.tpl.tax[L], { n: nm, s });
      let p = x.foreign ? 58 : 40;
      const w = ["area"];
      if (x.budget) {
        const v = taxOf(cur[1], x.budget);
        text += (L === "ja" || L.startsWith("zh") ? "。" : ". ") + fm(D.tpl.tax_b[L], { b: yen(x.budget, L), t: v ? fm(D.tpl.tax_amt[L], { y: yen(v, L) }) : D.tpl.tax_zero[L] });
        p = x.purpose === "business" ? 66 : 56; w.unshift("budget");
      }
      out.push({ id: "tax-" + k, g: "tax-" + k, p, text, why: whyText(w, x, { b: x.budget ? yen(x.budget, x.L) : "", a: areaName(a, L) }), source: T.s, checked: T.k, kind: "fact" });
    }
  }

  // ---------- 前泊が要るか（目安） ----------
  function originOf(s) {
    if (!s) return "";
    const v = String(s).trim().toLowerCase();
    if (D.origins[s]) return s;
    for (const [o, al] of Object.entries(D.alias)) if (al.includes(v) || al.includes(s)) return o;
    return "";
  }
  function prenight(x, out) {
    if (x.meet == null || x.car) return;
    const o = originOf(x.from); if (!o) return;
    const key = x.areas.find(a => D.travel[a] && D.travel[a][o] != null) || x.stations.find(s => D.travel[s] && D.travel[s][o] != null);
    if (!key) return;
    const T = D.travel[key][o]; if (T < 60) return;
    const dep = hm(D.depart), arr = dep + T, need = arr + D.buffer, L = x.L;
    const kind = need > x.meet ? "prenight" : need + 30 > x.meet ? "tight" : ""; if (!kind) return;
    const text = fm(D.tpl[kind][L], { o: t1(D.origins[o], L), h: dur(T, L), est: D.ui.est[L], dep: hhmm(dep), arr: hhmm(arr), meet: hhmm(x.meet) });
    out.push({ id: "prenight", g: "prenight", p: kind === "prenight" ? 92 : 74, text, why: whyText(["early", "from"], x, { o: t1(D.origins[o], L) }), source: D.rail_src, checked: D.built, kind: "estimate" });
  }

  // ---------- 日付の一言 ----------
  function dateTips(x, out) {
    if (!x.days.length) return;
    const L = x.L, first = x.days[0], last = x.days[x.days.length - 1];
    const H = D.hol || {};
    const hs = x.days.filter(d => (H.d || {})[d]);
    if (hs.length) out.push({ id: "holiday", g: "holiday", p: x.purpose === "business" ? 44 : 62, text: fm(D.tpl.hol[L], { d: hs.slice(0, 3).map(d => mdText(d, L) + (L === "ja" ? "・" + H.d[d] : "")).join(L === "en" ? ", " : "、") }), why: whyText(["dates"], x, { d: rangeText(first, last, L) }), source: H.s, checked: H.k, kind: "fact" });
    const ye = H.ye || {};
    if (ye.source && x.days.some(d => d.slice(5) >= "12-29" || d.slice(5) <= "01-03")) out.push({ id: "yearend", g: "yearend", p: 66, text: D.tpl.yearend[L], why: whyText(["dates"], x, { d: rangeText(first, last, L) }), source: ye.source, checked: H.k, kind: "fact" });
    for (const f of D.fest || []) {
      if (f.e < first || f.s > last || !f.a.some(a => x.areas.includes(a))) continue;
      const [nm, lg] = own(f.t, L); if (!nm) continue;
      const s = f.s < first ? first : f.s, e = f.e > last ? last : f.e;
      out.push({ id: "fest-" + f.s + "-" + f.a[0], g: "fest", p: 80, text: fm(D.tpl.fest[L], { d: rangeText(s, e, L), n: nm }), lang: lg, why: whyText(["dates"], x, { d: rangeText(first, last, L) }), source: f.u, checked: f.k, kind: "fact" });
    }
    const WD = { ja: "日月火水木金土", zh: "日一二三四五六", ko: "일월화수목금토" };
    const wdName = (i, L) => L === "ja" ? WD.ja[i] + "曜" : L.startsWith("zh") ? (L === "zh-Hans" ? "周" : "週") + WD.zh[i] : L === "ko" ? WD.ko[i] + "요일" : ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"][i];
    for (const sp of x.spots) {
      if (!sp || !sp.name || !sp.src) continue;
      const cl = (sp.closed || []).map(Number).filter(n => n >= 0 && n <= 6);
      const hit = x.days.filter(d => cl.includes(dparse(d).getUTCDay()));
      if (hit.length) out.push({ id: "spot-" + sp.name, g: "spot-" + sp.name, p: 90, text: fm(D.tpl.spot_closed[L], { n: sp.name, w: wdName(dparse(hit[0]).getUTCDay(), L), d: hit.slice(0, 2).map(d => mdText(d, L)).join(L === "en" ? ", " : "、") }), why: whyText(["spot"], x, { a: sp.name }), source: sp.src, checked: sp.checked || "", kind: "fact" });
    }
  }

  // ---------- エリアの一言 ----------
  function areaTips(x, out) {
    const L = x.L;
    for (const a of x.areas.slice(0, 2)) {
      const lt = D.late[a];
      if (lt) {
        const [s, lg] = own(lt, L);
        const p = x.purpose === "business" ? 56 : (x.arrive != null && x.arrive >= 20 * 60) || x.night || ["solo", "friends"].includes(x.party) ? 50 : 28;
        if (s) out.push({ id: "late-" + a, g: "late", p, text: fm(D.tpl.late[L], { s }), lang: lg, why: whyText(x.purpose === "business" ? ["biz", "area"] : ["area"], x, { a: areaName(a, L) }), source: lt.s, checked: D.built, kind: "fact" });
      }
      const cl = D.closed[a];
      if (cl && x.purpose !== "business") {
        const [s, lg] = own(cl, L);
        if (s) out.push({ id: "closed-" + a, g: "closed", p: x.days.length ? 60 : 42, text: fm(D.tpl.closed[L], { s }), lang: lg, why: whyText(["area"], x, { a: areaName(a, L) }), source: cl.s, checked: cl.k, kind: "fact" });
      }
      const st = D.areas[a].lug && D.lug[D.areas[a].lug];
      if (st && D.tpl.lug_st[L] && st.st[L] && st.n[L] && (x.foreign || x.party === "family" || x.party === "seniors")) {
        out.push({ id: "lug-" + a, g: "luggage", p: 58,   // その駅の預かり所（時刻つき）は、ふつうの「宅配で送れます」（57）より役に立つ
          text: fm(D.tpl.lug_st[L], { st: t1(st.st, L), n: t1(st.n, L), w: t1(st.w, L), h: st.h }), why: whyText([x.party === "family" ? "family" : x.party === "seniors" ? "seniors" : "foreign", "area"], x, { a: areaName(a, L) }), source: st.s, checked: st.k, kind: "fact",
          action: { h: "luggage.html", l: (D.rules.find(r => r.id === "delivery") || { a: { l: {} } }).a.l } });
      }
    }
  }

  function staticTips(x, out) {
    for (const r of D.rules) {
      if (!match(r.c, x)) continue;
      const L = x.L;
      let text;
      if (typeof r.t === "string") text = fm(D.tpl[r.t.slice(4)][L], { t: r.w.includes("early") && x.meet != null ? hhmm(x.meet) : x.arrive != null ? hhmm(x.arrive) : "" });
      else text = r.t[L] || r.t.en;
      let p = r.p;
      if (r.c.areas || r.c.regions) p += 5;
      out.push({ id: r.id, g: r.g || r.id, p, text, why: whyText(r.w, x), source: r.s || "", checked: r.k || "", kind: r.kind, action: r.a ? { h: r.a.hl ? r.a.hl[L] : r.a.h, l: r.a.l, abs: !r.a.hl } : null });
    }
  }

  function compute(ctx, opt) {
    if (!D) return [];
    const x = norm(ctx), out = [];
    const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
    staticTips(x, out); prenight(x, out); taxTips(x, x.days[0] || today, out); dateTips(x, out); areaTips(x, out);
    out.sort((a, b) => b.p - a.p || a.id.localeCompare(b.id));
    const seen = new Set(), res = [], skip = (opt && opt.skip) || (ctx && ctx.skip) || [];
    for (const t of out) {
      if (!t.text || seen.has(t.g) || skip.some(k => t.g === k || t.g.startsWith(k + "-"))) continue;
      if (t.kind === "fact" && !(t.source && t.checked)) continue;   // 出典と確認日の無い事実は出さない
      seen.add(t.g);
      const a = t.action;
      res.push({ id: t.id, text: t.text, why: t.why, source: t.source || null, checked: t.checked || null, kind: t.kind, lang: t.lang || "", score: t.p,
        action: a && a.h ? { href: a.abs || /^https?:/.test(a.h) ? a.h : ROOT + a.h, label: t1(a.l, x.L) } : null });
    }
    const max = opt && opt.max != null ? opt.max : 3;
    return max > 0 ? res.slice(0, max) : res;
  }

  function fromPage(extra) {
    const c = { lang: langOf() };
    try {
      const p = (window.PROFILE && PROFILE.get && PROFILE.get()) || JSON.parse(localStorage.getItem("jtt_profile_v1") || "null") || {};
      if (p.party) c.party = p.party;
      if (Array.isArray(p.kids)) c.kids = p.kids;
      if (p.region) c.home = /^[A-Za-z]{2}$/.test(p.region) ? p.region : "";
      if (Array.isArray(p.interests)) c.interests = p.interests;
      if (Array.isArray(p.needs) && p.needs.includes("car")) c.car = true;
    } catch (e) { /* 条件が無ければ空のまま */ }
    try { const d = JSON.parse(localStorage.getItem("jj_trip_dates_v1") || "null"); if (d && isoOk(d.s)) c.dates = { from: d.s, to: isoOk(d.e) ? d.e : d.s }; } catch (e) { /* 日程が無ければ日付の一言は出さない */ }
    return Object.assign(c, extra || {});
  }

  function render(el, ctx, opt) {
    if (!el) return Promise.resolve([]);
    return Promise.all([load(), needSt(ctx) ? loadSt() : null]).then(() => {
      const all = compute(ctx, { max: 0, skip: opt && opt.skip }), max = (opt && opt.max) || 3, L = langOf(ctx && ctx.lang);
      if (!D || !all.length) { el.innerHTML = ""; el.hidden = true; return []; }
      const U = D.ui, li = t => `<li class="jj-tip${t.kind === "check" ? " is-check" : ""}" data-tip="${esc(t.id)}"><p class="jj-tt"${t.lang ? ` lang="${esc(t.lang)}"` : ""}>${esc(t.text)}</p>`
        + `<p class="jj-tm">${t.why ? `<span class="jj-why">${esc(t.why)}</span>` : ""}${t.kind === "check" ? `<span class="jj-k">${esc(U.check[L])}</span>` : t.kind === "estimate" ? `<span class="jj-k">${esc(U.est[L])}</span>` : ""}`
        + (t.source ? `<a href="${esc(t.source)}" target="_blank" rel="noopener nofollow">${esc(U.src[L])}</a>` : "") + (t.checked && t.kind !== "check" ? `<span>${esc(fm(U.ck[L], { d: t.checked }))}</span>` : "") + "</p>"
        + (t.action ? `<p class="jj-ta"><a href="${esc(t.action.href)}">${esc(t.action.label)} →</a></p>` : "") + "</li>";
      const top = all.slice(0, max), rest = all.slice(max);
      el.innerHTML = `<section class="jj-tips" aria-labelledby="jj-tips-h"><h3 id="jj-tips-h">${esc(U.h[L])}</h3><ul>${top.map(li).join("")}</ul>`
        + (rest.length ? `<details class="jj-more"><summary>${esc(fm(U.more[L], { n: rest.length }))}</summary><ul>${rest.map(li).join("")}</ul></details>` : "") + "</section>";
      el.hidden = false;
      return top;
    });
  }

  // ---------- ページへの差し込み（ほかのページの JS を直さずに使えるように） ----------
  // 1) data-jj-tips='{"areas":["gion"],…}' の要素：中身の条件で「ここも気をつけて」を描く（値が変われば描き直す）。
  //    data-jj-tips-page="1" があれば、この端末の旅の条件・日程（fromPage）に要素の条件を重ねる。data-jj-tips-max（既定3）・data-jj-tips-skip="closed,fest"（出さない種類）
  function mountAll(root) {
    (root || document).querySelectorAll("[data-jj-tips]").forEach(el => {
      const raw = el.getAttribute("data-jj-tips") || "{}";
      if (el._jjTips === raw) return;
      el._jjTips = raw;
      let c = {}; try { c = JSON.parse(raw) || {}; } catch (e) { c = {}; }
      if (el.hasAttribute("data-jj-tips-page")) c = fromPage(c);
      render(el, c, { max: +el.getAttribute("data-jj-tips-max") || 3, skip: (el.getAttribute("data-jj-tips-skip") || "").split(",").filter(Boolean) });
    });
  }
  // 2) 旅のメモ（mytrip.html）：「今日」と「日程」の画面の下に出す。休みの日・祭りは tripcheck.js（本当に行けるか）が出すので、ここでは出さない。
  function mytripHook() {
    const list = document.getElementById("mt-list"), J = window.JJTrip;
    if (!document.getElementById("mytrip") || !list || !J) return;
    const run = () => {
      const td = list.querySelector(".td"), days = list.querySelector(".mt-dayg");
      const old = list.querySelector(".jj-tips-wrap");
      if (!td && !days) { if (old) old.remove(); return; }
      let box = old;
      if (!box) {
        box = document.createElement("div"); box.className = "jj-tips-wrap noprint";
        if (td) { const off = td.querySelector(":scope > .td-off"); if (off) off.before(box); else td.append(box); }
        else { const add = list.querySelector(":scope > .mt-days"); if (add) add.before(box); else list.append(box); }
      }
      const st = J.load(), d = td ? parseInt(td.dataset.day, 10) || 0 : 0;
      const its = Object.values(st.items || {}).filter(x => !d || x.d === d);
      const areas = [...new Set((its.length ? its : Object.values(st.items || {})).map(x => x.a).filter(Boolean))];
      const c = fromPage({ areas });
      if (d && c.dates) { const dd = diso(new Date(dparse(c.dates.from).getTime() + (d - 1) * 864e5)); c.dates = { from: dd, to: dd }; }
      const key = JSON.stringify(c);
      if (box._jjKey === key) return;
      box._jjKey = key;
      render(box, c, { max: 3, skip: ["fest", "closed", "spot"] });
    };
    let tm = 0;
    new MutationObserver(ms => {
      if (ms.every(m => [...m.addedNodes, ...m.removedNodes].every(n => n.classList && n.classList.contains("jj-tips-wrap")))) return;
      clearTimeout(tm); tm = setTimeout(run, 80);
    }).observe(list, { childList: true, subtree: false });
    run();
  }
  function boot() {
    mountAll();
    new MutationObserver(() => mountAll()).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-jj-tips"] });
    mytripHook();
  }
  if (typeof document.addEventListener === "function" && document.body !== undefined) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  }

  window.JimotoTips = { load, for: (ctx, opt) => compute(ctx, opt), get: (ctx, opt) => Promise.all([load(), needSt(ctx) ? loadSt() : null]).then(() => compute(ctx, opt)), loadSt, _stName: stName, render, fromPage, _norm: c => (D ? norm(c) : null) };
})();
