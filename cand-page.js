// Jimoto Japan：旅の候補リスト・日程のたたき台（cand.html）の動き。scripts/trip_cand.py がページに CAND_UI（言葉）・CAND_CFG（読むファイル）を入れる。
// 手で直すのはこのファイル（build で data/sites/hotel-total/cand-page.js に写す）。状態の読み書き・まとめ方・リンクの形は cand.js（window.JJC）。
// 同時に編集するのではなく、LINE などでリンクを交代で送り合う。画面のいちばん上に3つの手順、変更があれば「送り返す」を目立たせる。
// 事実はサイトの公開データだけ：finder/<言語>.json・finder/biz-<言語>.json・finder/cand-<言語>.json。
// 送るのは匿名の件数だけ：cand_compare（くらべる表が画面に入った。候補の数 2/3/4+）・cand_share・cand_open_shared・cand_merge・cand_comment（item/plan）・cand_plan_edit（種類）。ひとこと・呼び名・日程の中身は送らない。
(() => {
  "use strict";
  const U = typeof CAND_UI !== "undefined" ? CAND_UI : null, C = typeof CAND_CFG !== "undefined" ? CAND_CFG : null, J = window.JJC;
  const START = /[?&]start=1\b/.test(location.search);   // 入口の「旅の計画を始める」から来た
  const $ = id => document.getElementById(id);
  if (!U || !C || !J || !$("cand")) return;
  const L = C.lang;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (s, o) => String(s || "").replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  const sig = (k, v) => { try { if (typeof signal === "function") signal(k, v); } catch (e) {} };
  const norm = s => String(s).toLowerCase().replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s\-・･'’.,()（）ー]/g, "")
    .replace(/([おこそとのほもよろごぞどぼぽょ])[うお]|([うくすつぬふむゆるぐずづぶぷゅ])う|([えけせてねへめれげぜでべぺ])い/g, (m, a, b, c) => a || b || c);
  const km = (a, o, b, p) => { const k = Math.cos((a + b) / 2 * Math.PI / 180); return Math.hypot((a - b) * 111.32, (o - p) * 111.32 * k); };
  const yen = n => L === "ja" ? Number(n).toLocaleString("ja-JP") + "円" : "¥" + Number(n).toLocaleString("en-US");
  const hhmm = m => m >= 0 ? String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0") : "";
  const SYM = { 3: "◎", 2: "○", 1: "△" };
  const VIEW = { ja: "このリストを日本語で見る", en: "View this list in English", ko: "이 리스트를 한국어로 보기", "zh-Hant": "用繁體中文看這份清單", "zh-Hans": "用简体中文查看这份清单" };
  const KS = "jj_cand_sent", KC = "jj_cand_conf";   // 送った版（「送り返す」の帯を出すか）・まだ選んでいない食い違い（言語を変えても残す）
  let planOpen = false, TS = null;   // TS：旅のメモに入っている id（日程の決まっている旅のときだけ。「日程に入れる」）   // 「決まった日程」を開いたか（描き直しても保つ）
  let D = null, BZ = null, X = null, X2 = null, x2Req = false, A = {}, V = {}, pending = null, CONF = [], meAsk = "", picking = false, loaded = false, failed = false, propOpen = "", lastUrl = "", renderN = 0;

  // ---------- 表示用の情報 ----------
  const areaHref = i => (C.ah && !C.ah.includes(i) ? C.areaEn : C.area) + i + ".html";
  function info(k) {
    const p = k.split("."), t = p[0];
    if (t === "a") { const a = A[p[1]]; return a ? { t, n: a.n, la: a.la, lo: a.lo, a } : null; }
    if (t === "v") { const v = V[p[1]]; return v ? { t, n: v.n, la: v.la, lo: v.lo, v } : null; }
    if (t === "o" || t === "n" || t === "t") {   // 店・周辺・テーマのスポット（finder/candx-<言語>.json。あるときだけ読む）
      const y = X2 && X2[t] && X2[t][p[1]] && X2[t][p[1]][p[2]];
      if (!y) return null;
      return t === "t" ? { t, n: y[0], la: y[1], lo: y[2], area: y[3] || "", th: p[1], id: p[2] } : { t, n: y[0], la: y[1], lo: y[2], area: p[1], id: p[2] };
    }
    const x = X && X[t] && X[t][p[1]] && X[t][p[1]][p[2]];
    return x ? { t, n: x[0], la: x[1], lo: x[2], area: p[1], id: p[2] } : null;
  }
  const needX2 = st => st.items.some(it => /^[ont]\./.test(it.k));
  // 候補のページへ：エリア → エリアのページ・見どころ → その見どころ・店 / 周辺 → エリアのページのその所（韓国語・中国語は英語のページ）・テーマのスポット → テーマのページ・会場 → なし
  function hrefOf(I) {
    if (!I || I.t === "v") return "";
    if (I.t === "a") return areaHref(I.a.i);
    if (I.t === "t") return (C.theme || "theme/") + I.th + ".html#sp-" + I.id;
    const base = (I.t === "o" || I.t === "n") && C.areaEn ? C.areaEn + I.area + ".html" : areaHref(I.area);
    return base + (I.t === "h" ? "#hl-" + I.id : I.t === "o" ? "#sh-" + I.id : I.t === "n" ? "#nb-" + I.id : "");
  }
  const nameOf = k => { const I = info(k); return I ? I.n : (loaded ? fmt(U.unknown, { id: k }) : k); };
  const areaName = i => (A[i] ? A[i].n : i);
  const mins = n => fmt(U.mn, { n });
  const who = (st, l) => st.nk[l] ? st.nk[l] + (L === "en" || L === "ko" ? " (" + l + ")" : "（" + l + "）") : l;   // 名前（記号）。名前がなければ記号だけ
  const whoN = x => (x.nk ? x.nk + "・" : "") + x.by;   // 食い違い：それぞれの版の呼び名（同じ文字の2人でも分かるように）
  const dayTxt = d => d ? fmt(U.dayn, { n: d }) : U.undec_s;
  function facts(I, st) {
    const out = [];
    if (I.t === "a") {
      const a = I.a, x = (X && X.a && X.a[a.i]) || [];
      if (a.st && !(L === "ko" && /^[A-Za-z]/.test(a.st))) out.push(fmt(U.f_st, { st: a.st }));   // 韓国語の版は駅名がローマ字のことがある（ハングルと混ぜない）
      if (x[2] != null && x[3]) out.push(x[2] ? fmt(U.f_ms, { st: x[3], min: x[2] }) : fmt(U.f_ms0, { st: x[3] }));
      if (x[0] != null && x[1]) out.push(fmt(U.f_ap, { ap: x[1], min: x[0] }));
      if (a.hb && a.hb[2]) out.push(fmt(U.f_hb, { lo: yen(a.hb[0]), hi: yen(a.hb[1]), d: String(a.hb[3] || "").slice(0, 10) }));
      else if (a.p) out.push(fmt(U.f_px, { px: "¥".repeat(a.p) }));
      return out;
    }
    if (I.t === "v") {
      const ac = (I.v.acc || [])[0];
      if (ac) out.push(fmt(U.v_acc, { st: ac[0], wm: ac[1] === ac[2] ? mins(ac[1]) : mins(ac[1] + "–" + ac[2]) }));
      st.items.forEach(it => { if (it.k[0] !== "a") return; const ai = it.k.slice(2), r = BZ && BZ.t && BZ.t[I.v.i] && BZ.t[I.v.i][ai]; if (r && A[ai]) out.push(fmt(U.v_from, { a: A[ai].n, min: r[1] })); });
      return out;
    }
    if (I.t === "t" && X2 && X2.tn && X2.tn[I.th]) out.push(fmt(U.th_in, { t: X2.tn[I.th] }));
    if (I.area) out.push(fmt(U.s_in, { a: areaName(I.area) }));
    if (I.la == null) return out;
    st.items.forEach(it => { if (it.k[0] !== "a") return; const a = A[it.k.slice(2)]; if (a && a.i !== I.area && km(a.la, a.lo, I.la, I.lo) <= 60) out.push(fmt(U.s_km, { a: a.n, km: km(a.la, a.lo, I.la, I.lo).toFixed(1) })); });
    return out;
  }
  // 宿探しへの道（泊まるエリアは宿探しの結果、会場は会場の近くの宿）。名所などは null
  const stayHref = I => I && I.t === "a" ? `${C.stay}?d=a:${I.a.i}&step=2` : I && I.t === "v" ? `${C.stay}?pu=biz&v=${I.v.i}&step=r` : null;
  // 候補の一覧の下の「宿を決める」：泊まるエリアの候補ごとの宿探しと、2軒の宿をくらべる画面（compare.html）
  function stayBox(st) {
    const as = st.items.map(it => info(it.k)).filter(I => I && I.t === "a");
    if (!as.length) return "";
    return `<ul class="cd-stayl">` + as.slice(0, 6).map(I => `<li><a href="${esc(stayHref(I))}">${esc(fmt(U.stay_in, { n: I.n }))} →</a></li>`).join("") + "</ul>"
      + (C.cmp ? `<p><a class="chip" href="${esc(C.cmp)}?area=${esc(as[0].a.i)}">${esc(U.stay_cmp)} →</a></p>` : "");
  }
  // 候補のカードの写真（finder/cand-<言語>.json の p。エリアは a、見どころは h の "<エリア>/<id>"。名所・会場は写真なし）
  const photoOf = k => { const p = k.split("."), P = X && X.p; if (!P) return null; return p[0] === "a" ? (P.a || {})[p[1]] : p[0] === "h" ? (P.h || {})[p[1] + "/" + p[2]] : null; };
  // 写真のクレジット（docs/DEVELOPMENT.md「写真のクレジット」）：大きなカードは写真の角の「i」、小さな写真（日の決まった行）は印なしで、ページの下の「写真について」の一覧に
  const PCT = (C && C.pc) || { btn: "Photo credit", h: "Photo credits", note: "", link: "Photo credits" };
  const crBadge = h => `<div class="ph-cr-w"><details class="ph-cr"><summary aria-label="${esc(PCT.btn)}" title="${esc(PCT.btn)}">i</summary><span class="ph-cr-t">${h}</span></details></div>`;
  function credits(st) {
    const seen = new Set(), li = [];
    st.items.forEach(it => { const ph = photoOf(it.k); if (ph && !seen.has(ph[1])) { seen.add(ph[1]); li.push(`<li>${ph[1]}</li>`); } });
    return li.length ? `<section class="ph-credits" aria-labelledby="phcr-h"><h2 id="phcr-h">${esc(PCT.h)}</h2><p>${esc(PCT.note)}</p><ol>${li.join("")}</ol></section>` : "";
  }
  const tally = it => { const c = { 3: 0, 2: 0, 1: 0 }; it.r.forEach(x => { if (x[1]) c[x[1]]++; }); return c; };

  // ---------- 描く ----------
  function msg(html, cls) { $("cd-msg").innerHTML = html ? `<div class="cd-msg ${cls || ""}">${html}</div>` : ""; }
  function dayOpts(sel, max) { let o = `<option value="0"${sel === 0 ? " selected" : ""}>${esc(U.undec_s)}</option>`; for (let d = 1; d <= max; d++) o += `<option value="${d}"${sel === d ? " selected" : ""}>${esc(fmt(U.dayn, { n: d }))}</option>`; return o; }
  function comments(st, k) {
    const ms = st.m.filter(x => x.k === k);
    return ms.map(x => `<li><b>${esc(who(st, x.id[0]))}</b> ${esc(x.t)}${x.id[0] === st.me ? ` <button type="button" class="sf-link cd-cmx" data-cmx="${esc(x.id)}" aria-label="${esc(U.cm_del)}">${esc(U.cm_del)}</button>` : ""}</li>`).join("");
  }
  function cmBox(st, k) {
    const id = "cm-" + (k || "plan").replace(/\./g, "_");
    return `<ul class="cd-cms">${comments(st, k)}</ul><div class="cd-cmrow cd-noprint"><input type="text" id="${id}" maxlength="${J.TLEN}" placeholder="${esc(U.cm_ph)}" aria-label="${esc(U.cm_h)}" data-cmk="${esc(k)}">`
      + `<button type="button" class="chip" data-cm="${esc(k)}" data-cmi="${id}">${esc(U.cm_btn)}</button></div>`;
  }
  // 候補のカード：ふだんは名前・日・必ず／行けたら・ひとことの数だけ（スマホの画面の約1/4）。時刻・順番・◎○△・くわしい事実・提案は「くわしく・ひとこと」の中
  function card(it, st, pos, n) {
    const I = info(it.k), mine = (it.r.find(x => x[0] === st.me) || [])[1] || 0;
    const nm = I ? I.n : fmt(U.unknown, { id: it.k });
    const rxs = it.r.filter(x => x[1]).map(x => `<span class="cd-rx r${x[1]}" title="${esc(U.rx[x[1]])}">${esc(who(st, x[0]))}${SYM[x[1]]}</span>`).join("");
    const by = it.r.length ? it.r[0][0] : "", ncm = st.m.filter(x => x.k === it.k).length, c = tally(it);
    const tl = [3, 2, 1].filter(v => c[v]).map(v => SYM[v] + c[v]).join(" ");
    const ph = photoOf(it.k), href0 = hrefOf(I);
    // 日の決まった候補は小さな写真と名前の1行（cd-mini。計画中にページが長くならないように）。まだ決まっていない候補は大きな写真のカード
    let o = `<article class="cd-card${I ? " cd-" + I.t : " cd-unk"}${it.d ? " cd-in cd-mini" : ""}${ph ? " cd-hasph" : ""}" data-k="${esc(it.k)}">`
      + (ph ? `<div class="cd-phw"><a class="cd-ph" href="${esc(href0)}" tabindex="-1" aria-hidden="true"><img src="${esc(ph[0])}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="640" height="360"></a>${it.d ? "" : crBadge(ph[1])}</div>` : "")
      + `<p class="cd-kind">${esc(I ? [U.k[I.t], I.t !== "a" && I.t !== "v" && I.area ? areaName(I.area) : ""].filter(Boolean).join(" · ") : "—")}</p>`
      + `<h3>${href0 ? `<a href="${esc(href0)}">${esc(nm)}</a>` : esc(nm)}${it.d && it.c ? ` <span class="cd-must">${esc(U.must)}${it.tm >= 0 ? " " + hhmm(it.tm) : ""}</span>` : ""}</h3>`;
    // ◎○△と宿へ進む道は、たたみの外（2027-01-01 利用確認の観察：「くわしく・ひとこと」を開かないと見えなかった。D-20270101-01）
    o += `<div class="cd-my cd-noprint" role="group" aria-label="${esc(U.rx_h)}">` + [3, 2, 1].map(v => `<button type="button" class="cd-rb r${v}" data-rx="${v}" data-k="${esc(it.k)}" aria-pressed="${mine === v}">${SYM[v]} ${esc(U.rx[v])}</button>`).join("") + "</div>";
    o += `<div class="cd-pl cd-noprint"><span class="cd-dlab" aria-hidden="true">${esc(U.day_l)}</span><select data-day="${esc(it.k)}" aria-label="${esc(U.day_l + "：" + nm)}">${dayOpts(it.d, st.days)}</select>`;
    if (it.d) o += `<span class="cd-seg" role="group" aria-label="${esc(U.must + " / " + U.maybe)}"><button type="button" data-cls="1" data-k="${esc(it.k)}" aria-pressed="${it.c === 1}">${esc(U.must)}</button><button type="button" data-cls="0" data-k="${esc(it.k)}" aria-pressed="${it.c !== 1}">${esc(U.maybe)}</button></span>`;
    o += "</div>";
    const stayA = stayHref(I), td = I ? toDayBtn(it, TS) : "";
    if (stayA || td) o += `<p class="cd-stay cd-noprint">${stayA ? `<a href="${esc(stayA)}">${esc(I.t === "v" ? U.stay_v : U.stay)} →</a>` : ""}${td}</p>`;
    o += `<details class="cd-more"><summary>${esc(fmt(U.more, { n: ncm }))}${tl ? ` <span class="cd-tl0">${esc(tl)}</span>` : ""}</summary>`;
    if (it.d && (it.c || n > 1)) {
      o += `<div class="cd-pl2 cd-noprint">`;
      if (it.c) o += `<label class="cd-tl">${esc(U.time_l)} <input type="time" data-tm="${esc(it.k)}" value="${hhmm(it.tm)}"></label>`;
      if (n > 1) o += `<span class="cd-ord"><button type="button" data-mv="-1" data-k="${esc(it.k)}" aria-label="${esc(fmt(U.up_l, { n: nm }))}"${pos === 0 ? " disabled" : ""}>▲</button><button type="button" data-mv="1" data-k="${esc(it.k)}" aria-label="${esc(fmt(U.down_l, { n: nm }))}"${pos === n - 1 ? " disabled" : ""}>▼</button></span>`;
      o += "</div>";
    }
    o += `<p class="cd-rxs"><b>${esc(U.rx_by)}</b> ${rxs || `<span class="fine">${esc(U.rx_none)}</span>`}</p>`;
    o += `<h4>${esc(U.cm_h)}</h4>` + cmBox(st, it.k);
    const fx = I ? facts(I, st) : [];
    if (by) fx.unshift(fmt(U.added_by, { x: who(st, by) }));
    if (fx.length) o += `<ul class="cd-f">${fx.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
    if (I && I.t === "a") {
      const si = (I.a.si || [])[0], sx = (I.a.sx || [])[0];
      if (si) o += `<p class="cd-si"><b>${esc(U.f_si)}</b> ${esc(si)}</p>`;
      if (sx) o += `<p class="cd-sx"><b>${esc(U.f_sx)}</b> ${esc(sx)}</p>`;
    }
    const own = by === st.me || !by;
    o += `<p class="cd-acts cd-noprint">`
      + (I && I.t !== "a" && I.t !== "v" && I.area ? `<a href="${esc(areaHref(I.area))}">${esc(U.guide)} →</a>` : "<span></span>")
      + `<span class="cd-actb"><button type="button" class="chip ghost" data-prop="${esc(it.k)}" aria-expanded="${propOpen === it.k}">${esc(U.pr_btn)}</button>`
      + `<button type="button" class="chip ghost" data-rm="${esc(it.k)}" aria-label="${esc(fmt(own ? U.rm_l : U.rm_prop_l, { n: nm }))}">${esc(own ? U.rm : U.rm_prop)}</button></span></p>`;
    if (propOpen === it.k) o += `<div class="cd-propf cd-noprint"><label>${esc(U.pr_move_l)} <select id="cd-prd">${dayOpts(it.d === 1 ? 2 : 1, st.days)}</select></label> <button type="button" class="chip" data-prsend="move" data-k="${esc(it.k)}">${esc(U.pr_send)}</button> <button type="button" class="chip" data-prsend="rm" data-k="${esc(it.k)}">${esc(U.pr_rm_btn)}</button></div>`;
    return o + "</details></article>";
  }
  function freeRow(x) {
    return `<div class="cd-free"><label>☕ ${esc(fmt(U.free, { len: "" }).replace(/[（(]\s*[）)]/, ""))} <select data-frlen="${esc(x.id)}" class="cd-noprint">${U.lens.map((l, i) => `<option value="${i}"${i === x.len ? " selected" : ""}>${esc(l)}</option>`).join("")}</select><span class="cd-pt">${esc(U.lens[x.len])}</span></label><button type="button" class="sf-link cd-noprint" data-frx="${esc(x.id)}">${esc(U.free_rm)}</button></div>`;
  }
  function plan(st) {
    let o = `<div class="cd-days cd-noprint"><span class="pl">${esc(U.days_l)}</span><button type="button" class="sf-pm" data-days="-1" aria-label="${esc(U.days_minus)}">−</button><output>${st.days}</output><button type="button" class="sf-pm" data-days="1" aria-label="${esc(U.days_plus)}">＋</button></div>`;
    // まだどの候補にも日が無いとき（相談のはじめ・受け取ったとき）は、候補の写真のカードを先に。日程は1行だけ
    const un = st.items.filter(it => !it.d), anyDay = st.items.some(it => it.d) || st.f.some(x => !x.x);
    const unSec = un.length ? `<section class="cd-day cd-und"><h3>${esc(anyDay ? U.undec : U.cands)}</h3><div class="cd-grid">${un.map(it => card(it, st, 0, 1)).join("")}</div></section>` : "";
    const slot = `<div id="cd-addslot"></div>`;   // 「＋ 候補を足す」（#cd-add）を、決まっていない候補のすぐ下に置く所（render が移す）
    if (!anyDay) return unSec + slot + o.replace('<div class="cd-days', `<p class="cd-dnone fine">${esc(U.days_none)}</p><div class="cd-days`) + cmAll(st);
    // 決まっていない候補を上に、日の決まった分は「決まった日程」にまとめて畳む（docs/UX_PRINCIPLES.md 5-2「相談・投票」）。全部決まったら開いて見せる
    const nDec = st.items.filter(it => it.d).length;
    o = unSec + (un.length ? slot : "") + `<details class="cd-plan" id="cd-plan"${!un.length || planOpen ? " open" : ""}><summary>${esc(fmt(U.plan_h, { n: nDec, d: st.days }))}</summary>` + o;
    for (let d = 1; d <= st.days; d++) {
      const its = st.items.filter(it => it.d === d).sort((a, b) => a.o - b.o || a.k.localeCompare(b.k));
      const frs = st.f.filter(x => x.d === d && !x.x);
      if (!its.length && !frs.length) {   // 空いている日は1行（「＋ 自由時間」だけ）
        o += `<section class="cd-day cd-day0" data-d="${d}"><h3>${esc(fmt(U.dayn, { n: d }))} <small>${esc(U.free_day)}</small></h3><p class="cd-noprint cd-fradd"><button type="button" class="chip ghost" data-fradd="${d}">${esc(U.free_add)}</button></p></section>`;
        continue;
      }
      o += `<section class="cd-day" data-d="${d}"><h3>${esc(fmt(U.dayn, { n: d }))}</h3>`
        + `<div class="cd-grid">${its.map((it, i) => card(it, st, i, its.length)).join("")}</div>${frs.map(freeRow).join("")}`
        + `<p class="cd-noprint cd-fradd"><button type="button" class="chip ghost" data-fradd="${d}">${esc(U.free_add)}</button></p></section>`;
    }
    const miniPh = st.items.some(it => it.d && photoOf(it.k));
    return o + (miniPh ? `<p class="ph-cr-l"><a href="#phcr-h">${esc(PCT.link)}</a></p>` : "") + "</details>" + (un.length ? "" : slot) + cmAll(st);
  }
  const cmAll = st => `<section class="cd-allcm${st.m.some(x => !x.k) ? "" : " cd-noprint"}"><h3>${esc(U.cm_all)}</h3>${cmBox(st, "")}</section>`;
  // くらべる表が実際に画面に入ったら1回だけ数える（少人数の利用確認の「くらべた」の段。D-20270101-01）。数えるのは候補の数の区分だけ
  let cmpIO = null;
  function watchCmp(st) {
    if (cmpIO || !("IntersectionObserver" in window)) return;
    const n = st.items.filter(it => info(it.k)).length;
    cmpIO = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { sig("cand_compare", n >= 4 ? "4plus" : String(n)); cmpIO.disconnect(); } }, { threshold: 0.5 });
    cmpIO.observe($("cd-cmp"));
  }
  function compare(st) {
    const its = st.items.filter(it => info(it.k));
    if (its.length < 2) return "";
    const areas = its.filter(it => it.k[0] === "a"), cols = areas.length ? its.filter(it => it.k[0] !== "a") : [];
    let o = `<div class="tbl"><table class="cd-t"><thead><tr><th scope="col">${esc(U.c_item)}</th><th scope="col">${esc(U.day_l)}</th><th scope="col">${esc(U.c_votes)}</th>`;
    if (areas.length) o += `<th scope="col">${esc(U.c_ms)}</th><th scope="col">${esc(U.c_ap)}</th><th scope="col">${esc(U.c_px)}</th>`;
    cols.forEach(c => { o += `<th scope="col">${esc(fmt(U.c_from, { n: info(c.k).n }))}</th>`; });
    o += "</tr></thead><tbody>";
    its.forEach(it => {
      const I = info(it.k), c = tally(it), x = I.t === "a" ? ((X && X.a && X.a[I.a.i]) || []) : [];
      o += `<tr><th scope="row">${esc(I.n)}</th><td>${esc(dayTxt(it.d))}</td><td class="n">${c[3] ? "◎" + c[3] + " " : ""}${c[2] ? "○" + c[2] + " " : ""}${c[1] ? "△" + c[1] : ""}${c[3] + c[2] + c[1] ? "" : "—"}</td>`;
      if (areas.length) o += I.t === "a" ? `<td>${x[2] != null && x[3] ? esc(fmt(U.f_st, { st: x[3] }) + " " + mins(x[2])) : "—"}</td><td>${x[0] != null && x[1] ? esc(x[1] + " " + mins(x[0])) : "—"}</td><td>${I.a.p ? "¥".repeat(I.a.p) : "—"}</td>` : `<td>—</td><td>—</td><td>—</td>`;
      cols.forEach(cc => {
        const J2 = info(cc.k);
        let v = "—";
        if (I.t === "a") {
          if (J2.t === "v") { const r = BZ && BZ.t && BZ.t[J2.v.i] && BZ.t[J2.v.i][I.a.i]; v = r ? mins(r[1]) : km(I.la, I.lo, J2.la, J2.lo).toFixed(1) + " km"; }
          else { const d = km(I.la, I.lo, J2.la, J2.lo); v = d <= 60 ? d.toFixed(1) + " km" : "—"; }   // 遠すぎる組み合わせ（別の都市）は出さない
        }
        o += `<td class="n">${esc(v)}</td>`;
      });
      o += "</tr>";
    });
    return o + "</tbody></table></div>";
  }
  // あなたの名前（呼び名）：同行者に見える名前。記号（A〜Z）は名前の横の小さな印だけ（同じ名前の人と区別するため。めったに変えない）
  function meRow(st) {
    const used = J.lettersAll(st); used.delete(st.me);
    const nk = st.nk[st.me] || "";
    let o = `<div class="cd-mep${nk ? "" : " cd-first"}"><label for="cd-nick">${esc(U.nick_l)}</label><span class="cd-nrow"><input type="text" id="cd-nick" maxlength="${J.NLEN}" value="${esc(nk)}" placeholder="${esc(U.nick_ph)}" autocomplete="nickname">`
      + `<span class="cd-badge" title="${esc(U.me_badge_t)}">${esc(st.me || "—")}</span></span>`
      + (nk ? "" : `<p class="fine">${esc(U.nick_hint)}</p>`)
      + `<button type="button" class="sf-link cd-mec" id="cd-mec" aria-expanded="${picking}">${esc(U.me_change)}</button></div>`;
    if (meAsk) {
      const y = J.freeLetter(st);
      o += `<div class="cd-msg warn"><p>${esc(fmt(U.me_taken, { x: st.me, y }))}</p><p><button type="button" class="chip" data-me="${y}">${esc(fmt(U.me_use, { y }))}</button> <button type="button" class="chip ghost" id="cd-mekeep">${esc(fmt(U.me_same, { x: st.me }))}</button></p></div>`;
    }
    if (picking) {
      const free = [...J.LETTERS].filter(l => !used.has(l)).slice(0, 12);
      o += `<p class="fine">${esc(U.me_h)}</p><div class="cd-letters">` + free.map(l => `<button type="button" class="chip${l === st.me ? " on" : ""}" data-me="${l}" aria-pressed="${l === st.me}">${l}</button>`).join("") + "</div>";
    }
    return o;
  }
  function props(st) {
    const ps = st.pr.filter(p => !p.st && st.items.some(it => it.k === p.k));
    const done = st.pr.filter(p => p.st).slice(-3);
    if (!ps.length && !done.length) return "";
    let o = `<h2>${esc(ps.length ? U.pr_h : U.pr_done_h)}</h2>`;
    o += ps.map(p => `<div class="cd-prop"><p>${esc(p.a ? fmt(U.pr_rm, { who: who(st, p.id[0]), n: nameOf(p.k) }) : fmt(U.pr_move, { who: who(st, p.id[0]), n: nameOf(p.k), d: dayTxt(p.d) }))}</p>`
      + (p.id[0] === st.me ? `<p class="fine">${esc(U.pr_wait)}</p>` : `<p><button type="button" class="sf-next" data-pok="${esc(p.id)}">${esc(U.pr_ok)}</button> <button type="button" class="chip ghost" data-pno="${esc(p.id)}">${esc(U.pr_no)}</button></p>`) + "</div>").join("");
    o += done.map(p => `<p class="fine">${esc((p.a ? fmt(U.pr_rm, { who: who(st, p.id[0]), n: nameOf(p.k) }) : fmt(U.pr_move, { who: who(st, p.id[0]), n: nameOf(p.k), d: dayTxt(p.d) })) + " → " + fmt(p.st === 1 ? U.pr_done_ok : U.pr_done_no, { by: who(st, p.by) }))}</p>`).join("");
    return o;
  }
  const saveConf = () => { try { if (CONF.length) localStorage.setItem(KC, JSON.stringify(CONF)); else localStorage.removeItem(KC); } catch (e) {} };
  try { const v = JSON.parse(localStorage.getItem(KC) || "[]"); if (Array.isArray(v)) CONF = v.filter(c => c && J.RE_KEY.test(c.k || "") && c.mine && c.theirs).slice(0, 30); } catch (e) {}
  function confBox(st) {
    const n0 = CONF.length;
    CONF = CONF.filter(c => st.items.some(it => it.k === c.k));
    if (CONF.length !== n0) saveConf();
    if (!CONF.length) return "";
    const desc = (x) => [dayTxt(x.d), x.d ? (x.c ? U.must + (x.tm >= 0 ? " " + hhmm(x.tm) : "") : U.maybe) : ""].filter(Boolean).join("・");
    return `<h2>${esc(U.cf_h)}</h2>` + CONF.map((c, i) => `<div class="cd-conf"><p class="cd-cfn"><b>${esc(nameOf(c.k))}</b></p>`
      + `<p class="cd-cfw">${esc(fmt(U.cf_both, { a: whoN(c.mine), b: whoN(c.theirs) }))}</p>`
      + `<div class="cd-cfb"><button type="button" class="cd-cfp" data-cf="${i}" data-pick="mine">${esc(fmt(U.cf_pick, { x: desc(c.mine), who: whoN(c.mine) }))}</button>`
      + `<button type="button" class="cd-cfp" data-cf="${i}" data-pick="theirs">${esc(fmt(U.cf_pick, { x: desc(c.theirs), who: whoN(c.theirs) }))}</button></div></div>`).join("");
  }
  function hist(st) {
    const hs = st.h.slice(-15).reverse();
    if (!hs.length) return "";
    return `<ol class="cd-hist">` + hs.map(x => `<li>${esc(fmt(U.h[x.t] || "{who}", { who: who(st, x.id[0]), n: x.k ? nameOf(x.k) : "", d: dayTxt(x.d), x: x.t === 11 ? hhmm(+x.x) || "—" : x.x, c: x.d ? U.must : U.maybe }))}</li>`).join("") + "</ol>";
  }
  const sentKey = () => { try { return localStorage.getItem(KS) || ""; } catch (e) { return ""; } };
  const markSent = st => { try { localStorage.setItem(KS, JSON.stringify(J.pack(st))); } catch (e) {} };
  function loadX2() {
    if (x2Req || !C.candx) return;
    x2Req = true;
    fetch(C.candx).then(r => (r.ok ? r.json() : null)).catch(() => null).then(x => { X2 = x || { o: {}, n: {}, t: {}, tn: {} }; render(); });
  }
  function render() {
    const st = J.load(), my = ++renderN;
    if (loaded && !X2 && needX2(st)) loadX2();
    TS = loaded ? tripState() : null;
    if ((st.items.length || st.m.length) && !st.me) { J.ensureMe(st); J.save(st); }
    $("cd-count").textContent = st.items.length ? fmt(U.count, { n: st.items.length }) : "";
    $("cd-me").innerHTML = st.items.length || picking ? meRow(st) : "";
    $("cd-pd").textContent = new Date().toISOString().slice(0, 10);
    $("cd-conf").innerHTML = confBox(st);
    $("cd-prop").innerHTML = props(st);
    const list = $("cd-list"), addBox = $("cd-add");
    if (addBox.parentNode !== list.parentNode) list.after(addBox);   // 描き直す前に、候補の一覧の外へ戻す（一覧の中身を入れ替えると消えるため）
    if (!loaded) { if (failed) list.innerHTML = `<p class="cd-msg warn">${esc(U.in_bad)}</p>`; }
    else if (!st.items.length) list.innerHTML = `<p class="cd-empty">${esc(U.empty)}</p>`;
    else {
      let top = null, tv = [0, 0];
      st.items.forEach(it => { const c = tally(it); if (info(it.k) && (c[3] > tv[0] || (c[3] === tv[0] && c[2] > tv[1]))) { top = it; tv = [c[3], c[2]]; } });
      list.innerHTML = (top && tv[0] + tv[1] ? `<p class="cd-top">${esc(fmt(U.top, { n: info(top.k).n, a: tv[0], b: tv[1] }))}</p>` : "") + plan(st);
      const sl = $("cd-addslot"); if (sl) sl.replaceWith(addBox);
    }
    $("cd-phcr").innerHTML = loaded ? credits(st) : "";
    // 入口の「旅の計画を始める」（?start=1）・まだ候補が無いとき：よく選ばれる行き先を、押すだけで入るチップで
    const popK = loaded && (START || !st.items.length) ? (C.pop || []).map(i => "a." + i).filter(k => info(k) && !st.items.some(it => it.k === k)) : [];
    $("cd-pop").innerHTML = popK.length ? `<p class="cd-poph">${esc(U.pop_h)}</p><p class="cd-popl">${popK.map(k => `<button type="button" class="chip" data-add="${esc(k)}">＋ ${esc(info(k).n)}</button>`).join("")}</p>` : "";
    const sb = loaded ? stayBox(st) : "";
    $("cd-stay").hidden = !sb; $("cd-stayb").innerHTML = sb;
    const cmp = loaded ? compare(st) : "";
    $("cd-cmp").hidden = !cmp; $("cd-cmpt").innerHTML = cmp;
    if (cmp) watchCmp(st);
    const hh = hist(st); $("cd-hist").hidden = !hh; $("cd-histl").innerHTML = hh;
    $("cd-est").textContent = loaded && st.items.length ? U.est : "";
    document.querySelector(".cd-tools").hidden = !st.items.length;
    const sh = $("cd-share");
    sh.hidden = !st.items.length;
    calPanel(st);
    const mt = mtLink(st);
    $("cd-mt").hidden = !mt.u && !(window.JJTrip && st.items.some(it => info(it.k)));
    if (mt.u) { $("cd-mta").setAttribute("href", mt.u); $("cd-mts").textContent = ""; }
    const unsent = st.items.length && sentKey() !== JSON.stringify(J.pack(st));
    // 状態ごとに目立つ操作は1つ：相談中は「送る」、全部の候補に日が決まって送り終えたら「旅のメモに入れる」
    const decided = loaded && st.items.length > 0 && !unsent && st.items.every(it => it.d || !info(it.k));
    $("cand").classList.toggle("has-items", !!st.items.length);
    $("cand").classList.toggle("is-decided", decided);
    $("cd-bar").hidden = !(unsent || decided);
    requestAnimationFrame(barCheck);
    $("cd-sendst").textContent = st.items.length ? (unsent ? U.unsent : U.sent_ok) : "";
    $("cd-sendst").className = "cd-sendst " + (unsent ? "warn" : "ok");
    J.encode(st).then(h => {
      if (my !== renderN) return;
      const base = location.href.split("#")[0].split("?")[0];
      const u = st.items.length ? base + "#" + h : "";
      lastUrl = u;
      if (st.items.length) {
        $("cd-url").value = u;
        // 言語ごとの送り方（trip_cand.py の SHARE_ORDER）：端末の共有があれば先頭（WhatsApp・カカオトーク・微信・iMessage などを含む）。日本語・繁体字は LINE、英語は WhatsApp、簡体字は微信の QR
        const txt = fmt(U.sh_text, { n: st.items.length });
        const B = {
          dev: c => navigator.share ? `<button type="button" class="${c}" data-sh="dev">${esc(U.sh_dev)}</button>` : "",
          line: c => `<a class="cd-line ${c}" data-sh="line" href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(u)}" target="_blank" rel="noopener">${esc(U.sh_line)}</a>`,
          wa: c => `<a class="cd-wa ${c}" data-sh="wa" href="https://wa.me/?text=${encodeURIComponent(txt + " " + u)}" target="_blank" rel="noopener">${esc(U.sh_wa)}</a>`,
          copy: c => `<button type="button" class="${c}" data-sh="copy">${esc(U.sh_copy)}</button>`,
          qr: c => `<button type="button" class="${c}" data-sh="qr">${esc(U.sh_qr)}</button>`,
        };
        let first = true;
        const dec = $("cand").classList.contains("is-decided");   // 決まったあとは、送るボタンを控えめに（目立つのは「旅のメモに入れる」）
        $("cd-shb").innerHTML = (U.sh_order || ["dev", "copy", "qr"]).map(k => { const h = B[k](first && !dec ? "sf-next cd-sh1" : "chip"); if (h) first = false; return h; }).join("");
        $("cd-long").textContent = u.length > 2000 ? fmt(U.long, { n: u.length }) : "";
        // 下の帯（親指の届く所）：相談中は、押すとそのまま送る（前は送る欄へ移るだけで、もう1回押す必要があった）。決まったら「旅のメモに入れる」
        const k1 = (U.sh_order || ["dev", "copy"]).find(k => B[k]("x")), bar = $("cd-bar");
        if (dec) bar.innerHTML = `<span>${esc(U.mt_bar)}</span><a href="${esc(C.mytrip)}" id="cd-barb" class="sf-next" data-mtgo="1">${esc(U.mt_short)} →</a>`;
        else if (k1) bar.innerHTML = `<span>${esc(U.bar)}</span>` + B[k1]("sf-next").replace(/^<(a|button) /, '<$1 id="cd-barb" ');
        try { if (location.hash.slice(1) !== h) history.replaceState(null, "", "#" + h); } catch (e) {}
      } else { try { if (location.hash && !pending) history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
      const hs = st.items.length ? "#" + h : "";
      document.querySelectorAll("header a[hreflang], .langs a[hreflang]").forEach(a => { const x = a.getAttribute("href") || ""; if (/cand\.html(#.*)?$/.test(x)) a.setAttribute("href", x.replace(/#.*$/, "") + hs); });
      const bl = browserLang();
      $("cd-lang").innerHTML = bl && bl !== L && C.langs[bl] ? `<p class="cd-lv"><a href="${esc(C.langs[bl] + hs)}" lang="${esc(bl)}" hreflang="${esc(bl)}">${esc(VIEW[bl])} →</a></p>` : "";
    });
  }
  // カレンダーに入れる（cal.js の JJCal）：日程のたたき台を、旅の1日目からの日付で。日付・通知はこの端末だけ（リンクには入れない）
  function calPanel(st) {
    const Cl = window.JJCal, el = $("cd-cal");
    if (!Cl || !el) return;
    el.hidden = !loaded || !st.items.some(it => it.d);
    const cd = $("cd-cald"); if (cd) cd.hidden = el.hidden;   // カレンダーは「くわしく」の中（目立つ操作は送る・旅のメモ）
    if (el.hidden) return;
    Cl.panel(el, { sig: "cand", more: Cl.readyUrl(), file: "jimoto-plan", name: document.title.split("|")[0].trim(), toggles: ["maybe", "flights"], events: (start, o) => {
      const t = Cl.T(), evs = [];
      for (let d = 1; d <= st.days; d++) {
        const date = Cl.addDays(start, d - 1), its = st.items.filter(it => it.d === d).sort((a, b) => a.o - b.o), I = it => info(it.k);
        its.filter(it => it.c && I(it)).forEach(it => { const x = I(it); evs.push({ id: it.k, title: x.n, date, time: it.tm >= 0 ? hhmm(it.tm) : "", loc: x.n, ll: x.la != null ? [x.la, x.lo] : null, desc: t.booked }); });
        const my = its.filter(it => !it.c && I(it)), frs = st.f.filter(x => x.d === d && !x.x);
        if (o.maybe && (my.length || frs.length)) evs.push({ id: "cand-day" + d, title: fmt(t.maybe_t, { d: fmt(t.day, { n: d }), n: my.length + frs.length }), date,
          desc: [t.maybe_d + ":", ...my.map(it => "・" + I(it).n), ...frs.map(x => "・" + fmt(t.free, { l: U.lens[x.len] }))].join("\n") });
      }
      return evs;
    } });
  }
  // 旅のメモ（mytrip.html）の「余白のある計画」へ：mytrip の共有リンク #p=（{v:1,d,i:[[id,日,順,必ず,分]],f:[[日,長さ]]}）を作って開く（取り込むかは開いた先で選ぶ）。
  // id は旅のメモの書き方（エリア <id>_a・見どころ <エリア>_h-<id>）。名所（s.）・会場（v.）は旅のメモにない種類なので写さない
  function mtLink(st) {
    const rows = [];
    let skip = 0;
    st.items.forEach(it => {
      const p = it.k.split(".");
      const k = p[0] === "a" ? p[1] + "_a" : p[0] === "h" ? p[1] + "_h-" + p[2] : "";
      if (!k) { skip++; return; }
      rows.push([k, it.d, it.o, it.d && it.c ? 1 : 0, it.d && it.c ? it.tm : -1]);
    });
    if (!rows.length || !C.mytrip) return { u: "", skip };
    const fr = st.f.filter(x => !x.x).map(x => [x.d, x.len]);
    const json = new TextEncoder().encode(JSON.stringify({ v: 1, d: st.days, i: rows, f: fr }));
    let b = ""; json.forEach(c => { b += String.fromCharCode(c); });
    return { u: C.mytrip + "#p=" + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), skip };
  }
  // 候補リストの日程を、この端末の旅のメモ（jj_trip_v1・余白のある計画 jj_trip_flex_v1）にそのまま入れる（リンクを通さない。名前・位置は候補リストが読んだ公開のデータから）。
  // 同じ所は、候補リストで決めた日・順・必ず／行けたら・時刻にそろえる（メモはそのまま）。自由時間は候補リストの番号ごとに1つ（入れ直しても増えない）。
  // id は旅のメモの書き方：エリア <エリア>_a・見どころ <エリア>_h-<id>・名所 <エリア>_l-<番号>・会場 v-<id>（名所・会場は種類 x）
  // 店 <エリア>_s-<id>（種類 s）・周辺 <エリア>_n-<id>（n）・テーマのスポット t-<テーマ>_p-<id>（p。2027-01-01 から。前に save.js が旅のメモへ直接入れていたのと同じ id）
  function tripItem(it) {
    const I = info(it.k); if (!I) return null;
    const p = it.k.split("."), t = p[0];
    const k = t === "a" ? p[1] + "_a" : t === "h" ? p[1] + "_h-" + p[2] : t === "s" ? p[1] + "_l-" + p[2] : t === "v" ? "v-" + p[1]
      : t === "o" ? p[1] + "_s-" + p[2] : t === "n" ? p[1] + "_n-" + p[2] : t === "t" ? "t-" + p[1] + "_p-" + p[2] : "";
    if (!k) return null;
    const area = t === "v" ? "" : t === "t" ? I.area : p[1];
    return { k, n: I.n, a: area, an: area ? areaName(area) : "", ll: I.la != null ? [I.la, I.lo] : null, u: t === "v" ? "biz.html" : t === "t" ? "theme/" + p[1] + ".html" : "area/" + area + ".html",
      t: t === "a" ? "a" : t === "h" ? "h" : t === "o" ? "s" : t === "n" ? "n" : t === "t" ? "p" : "x", d: it.d || 0, o: it.o || 0, c: it.d && it.c ? "m" : "y", tm: it.d && it.c && it.tm >= 0 ? it.tm : -1 };
  }
  function toTrip(st, only) {
    const T0 = window.JJTrip; if (!T0) return -1;
    const tr = T0.load(), its = [];
    st.items.forEach(it => { if (only && it.k !== only) return; const x = tripItem(it); if (x) its.push(x); });
    if (!its.length) return 0;
    let fx = {}; try { fx = JSON.parse(localStorage.getItem("jj_trip_flex_v1")) || {}; } catch (e) {}
    fx = { c: fx.c || {}, tm: fx.tm || {}, fr: Array.isArray(fx.fr) ? fx.fr : [] };
    let added = 0;
    for (const x of its) {
      const cur = tr.items[T0.keyOf(x.k)];
      if (cur) { if (x.d) { cur.d = x.d; cur.o = x.o; } }
      else if (T0.merge(tr, [x])) added++;
      const kk = T0.keyOf(x.k);
      if (x.d) { fx.c[kk] = x.c; if (x.tm >= 0) fx.tm[kk] = String(Math.floor(x.tm / 60)).padStart(2, "0") + ":" + String(x.tm % 60).padStart(2, "0"); else delete fx.tm[kk]; }
    }
    tr.days = Math.max(tr.days, Math.min(14, st.days || 1));
    const LN = ["1h", "2h", "half", "open"];
    st.f.forEach(x => { const id = ("c" + x.id).replace(/[^a-z0-9]/gi, "").slice(0, 12), o = fx.fr.find(y => y.i === id);
      if (x.x) { if (o) fx.fr = fx.fr.filter(y => y !== o); return; }
      if (x.d >= 1 && x.d <= 14) { if (o) { o.d = x.d; o.len = LN[x.len] || "2h"; } else fx.fr.push({ i: id, d: x.d, len: LN[x.len] || "2h" }); } });
    T0.store(tr);
    try { localStorage.setItem("jj_trip_flex_v1", JSON.stringify(fx)); if (!only) { localStorage.setItem("jj_trip_view", "day"); sessionStorage.setItem("jj_from_cand", JSON.stringify({ n: its.length, a: added })); } } catch (e) {}
    return its.length;
  }
  // 日程の決まっている旅（旅のメモに日付か、日を入れた所がある）：候補のカードから1つずつ、1回で旅のメモへ（候補リストにも残す）
  function tripState() {
    const T0 = window.JJTrip; if (!T0) return null;
    let dt = null; try { dt = JSON.parse(localStorage.getItem("jj_trip_dates_v1") || "null"); } catch (e) {}
    const tr = T0.load(), its = Object.values(tr.items);
    if (!(dt && /^\d{4}-\d{2}-\d{2}$/.test(dt.s || "")) && !its.some(x => x.d)) return null;
    return new Set(its.map(x => x.k));
  }
  function toDayBtn(it, TS) {
    if (!TS) return "";
    const x = tripItem(it); if (!x) return "";
    return TS.has(window.JJTrip.keyOf(x.k)) ? `<a class="cd-today on" href="${esc(C.mytrip)}">${esc(U.to_day_on)}</a>`
      : `<button type="button" class="chip cd-today" data-today="${esc(it.k)}">${esc(U.to_day)}</button>`;
  }
  function browserLang() {
    const ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).map(x => String(x).toLowerCase());
    const x = ls[0] || "";
    if (!x) return "";
    if (x.startsWith("ja")) return "ja";
    if (x.startsWith("ko")) return "ko";
    if (x.startsWith("zh")) return /hant|tw|hk|mo/.test(x) ? "zh-Hant" : "zh-Hans";
    return "en";
  }

  // ---------- 届いたリンク ----------
  // 届いたリストに自分の印があり、それが自分の書いたものではない → 同じ文字の別の人かもしれない
  const clash = (st, inc) => !!st.me && st.items.length + st.m.length > 0 && J.lettersAll(inc).has(st.me) && !J.lettersAll(st).has(st.me);
  const clashNew = (st, inc) => !!st.me && !(st.items.length + st.m.length) && J.lettersAll(inc).has(st.me);
  function applyMerge(m, how) {
    if (!m.nItems && !m.nRx && !m.nM && !m.nPlan && !m.conflicts.length && !m.dups.length && J.same(J.load(), m.st)) { sig("cand_merge", how + "-same"); return esc(U.in_same); }
    J.save(m.st); CONF = CONF.filter(c => !m.conflicts.some(x => x.k === c.k)).concat(m.conflicts); saveConf(); sig("cand_merge", how);
    if (m.conflicts.length) sig("cand_plan_edit", "conflict");
    return esc(fmt(U.in_merged, { a: m.nItems, b: m.nRx, c: m.nM, e: m.nPlan })) + (m.conflicts.length ? "<br>" + esc(fmt(U.in_conf, { n: m.conflicts.length })) : "")
      + m.dups.map(x => "<br>" + esc(fmt(U.me_dup, x))).join("");
  }
  async function incoming() {
    const h = location.hash;
    if (!h || h.length < 2) return;
    const P = await J.decode(h), st = J.load();
    if (!P.ok) { if (P.err) { msg(esc({ old: U.in_old, nozip: U.in_nozip, big: U.in_toobig }[P.err] || U.in_bad), "warn"); sig("cand_open_shared", P.err); } return; }
    if (J.same(st, P.st)) return;   // 自分のリスト（作り直し・再読み込み）
    sig("cand_open_shared", P.big ? "big" : "ok");
    const notes = [];
    if (P.big) notes.push(fmt(U.in_big, { n: J.MAXN }));
    if (P.skip) notes.push(fmt(U.in_skip, { n: P.skip }));
    const nt = notes.map(x => "<br>" + esc(x)).join("");
    if (clash(st, P.st) || clashNew(st, P.st)) meAsk = st.me;
    if (!st.items.length && !st.m.length) {
      const me = st.me, nk = st.nk[me];
      const ns = P.st; ns.me = me && !J.lettersAll(ns).has(me) ? me : (me || J.freeLetter(ns)); if (meAsk) ns.me = me;
      if (nk && !ns.nk[ns.me]) ns.nk[ns.me] = nk;
      J.save(ns); markSent(ns);
      const hs0 = P.st.h || [], by0 = hs0.length ? hs0[hs0.length - 1].id[0] : ((P.st.items[0] && P.st.items[0].r[0]) || [])[0];
      msg(esc(by0 && U.in_from ? fmt(U.in_from, { who: P.st.nk[by0] || by0, n: ns.items.length }) : fmt(U.in_opened, { n: ns.items.length })) + nt, "ok");
    } else if (st.items.every(it => P.st.items.some(x => x.k === it.k)) || P.st.h.some(x => st.h.some(y => y.id === x.id))) {   // 送ったものに足して返ってきた（同じ記録を持っている）
      const m = J.merge(st, P.st);
      msg(applyMerge(m, "auto") + nt, m.conflicts.length ? "warn" : "ok");
      markSent(P.st);
    } else {
      pending = P.st;
      msg(`<p>${esc(fmt(U.in_ask, { n: P.st.items.length, m: st.items.length }))}</p>` + notes.map(x => `<p class="fine">${esc(x)}</p>`).join("")
        + `<p class="cd-ask"><button type="button" class="sf-next" id="cd-in-m">${esc(U.in_merge)}</button><button type="button" class="chip" id="cd-in-r">${esc(U.in_replace)}</button><button type="button" class="chip ghost" id="cd-in-k">${esc(U.in_keep)}</button></p>`, "ask");
    }
  }

  // ---------- 操作 ----------
  async function share(kind) {
    const st = J.load(), u = lastUrl || $("cd-url").value, m = $("cd-shmsg");
    if (!u) return;
    sig("cand_share", kind); markSent(st);
    if (kind === "dev") { try { await navigator.share({ url: u, title: document.title, text: fmt(U.sh_text, { n: st.items.length }) }); } catch (e) {} render(); return; }
    if (kind === "line" || kind === "wa") { setTimeout(render, 300); return; }
    if (kind === "copy") {
      try { await navigator.clipboard.writeText(u); m.textContent = U.sh_copied; }
      catch (e) { const i = $("cd-url"); i.focus(); i.select(); try { document.execCommand("copy"); m.textContent = U.sh_copied; } catch (x) { m.textContent = ""; } }
      render(); return;
    }
    if (kind === "qr") {
      const box = $("cd-qr");
      const show = () => {
        const svg = window.QR && window.QR.svg(u, 220);
        box.innerHTML = (svg ? svg + `<p>${esc(U.sh_qrh)}</p>` : `<p>${esc(U.sh_qrlong)}</p>`) + `<button type="button" class="chip" id="cd-qrx">${esc(U.close)}</button>`;
        box.hidden = false;
      };
      render();
      if (window.QR) return show();
      const s = document.createElement("script"); s.src = C.qr; s.onload = show; s.onerror = () => { box.innerHTML = `<p>${esc(U.sh_qrlong)}</p>`; box.hidden = false; }; document.head.appendChild(s);
    }
  }
  function setMe(l) {
    const st = J.load(), old = st.me;
    if (!/^[A-Z]$/.test(l)) return;
    if (old && old !== l) {
      st.items.forEach(it => { const y = it.r.find(x => x[0] === old); if (y && !it.r.some(x => x[0] === l)) y[0] = l; });
      if (st.nk[old] && !st.nk[l]) { st.nk[l] = st.nk[old]; }
      delete st.nk[old];
    }
    st.me = l; J.save(st); picking = false; meAsk = "";
  }
  const edit = (kind, fn) => { const st = J.load(); J.ensureMe(st); fn(st); J.save(st); sig("cand_plan_edit", kind); render(); };
  function nextO(st, d) { return st.items.filter(x => x.d === d).reduce((m, x) => Math.max(m, x.o + 1), 0); }
  function writeCm(k, inp) {
    const st = J.load(); J.ensureMe(st);
    const c = J.comment(st, k, inp.value);
    if (!c.t) return;
    J.save(st); sig("cand_comment", k ? "item" : "plan");
    const key = k; render();
    const ni = document.querySelector(`input[data-cmk="${key}"]`);
    if (c.hit) { const p = document.createElement("p"); p.className = "fine warn"; p.textContent = U.cm_warn; (ni ? ni.parentElement : $("cd-list")).insertAdjacentElement("afterend", p); }
  }
  function openState() { return [...document.querySelectorAll("details.cd-more[open]")].map(d => d.closest("[data-k]").dataset.k); }
  const reopen = ks => ks.forEach(k => { const el = document.querySelector(`.cd-card[data-k="${k}"] details.cd-more`); if (el) el.open = true; });
  const keepOpen = fn => { const ks = openState(); fn(); reopen(ks); };
  document.addEventListener("click", e => {
    const t = e.target;
    const rx = t.closest("[data-rx]"); if (rx) { keepOpen(() => { J.react(rx.dataset.k, +rx.dataset.rx); render(); }); return; }
    const cls = t.closest("[data-cls]"); if (cls) { keepOpen(() => edit("must", st => J.setPlan(st, cls.dataset.k, { c: +cls.dataset.cls }, true))); return; }
    const mv = t.closest("[data-mv]");
    if (mv) {
      keepOpen(() => edit("order", st => {
        const it = st.items.find(x => x.k === mv.dataset.k); if (!it) return;
        const day = st.items.filter(x => x.d === it.d).sort((a, b) => a.o - b.o || a.k.localeCompare(b.k));
        day.forEach((x, i) => { x.o = i; });
        const i = day.indexOf(it), j = i + +mv.dataset.mv; if (j < 0 || j >= day.length) return;
        const o1 = day[i].o, o2 = day[j].o;
        J.setPlan(st, day[i].k, { o: o2 }); J.setPlan(st, day[j].k, { o: o1 }); J.log(st, 4, it.k, it.d);
      }));
      return;
    }
    const dd = t.closest("[data-days]");
    if (dd) {
      const st = J.load(), nd = st.days + +dd.dataset.days, used = Math.max(0, ...st.items.map(x => x.d), ...st.f.filter(x => !x.x).map(x => x.d));
      if (nd < 1 || nd > J.MAXD) return;
      if (nd < used) { msg(esc(U.days_used), "warn"); return; }
      edit("days", s => { s.days = nd; J.log(s, 10, "", 0, String(nd)); });
      return;
    }
    const fa = t.closest("[data-fradd]"); if (fa) { edit("free", st => { const id = J.stamp(st); st.f.push({ id, d: +fa.dataset.fradd, len: 1, x: 0 }); J.log(st, 9, "", +fa.dataset.fradd); }); return; }
    const fx = t.closest("[data-frx]"); if (fx) { edit("free", st => { const y = st.f.find(z => z.id === fx.dataset.frx); if (y) y.x = 1; }); return; }
    const cm = t.closest("[data-cm]"); if (cm) { const inp = $(cm.dataset.cmi); if (inp) keepOpen(() => writeCm(cm.dataset.cm, inp)); return; }
    const cmx = t.closest("[data-cmx]"); if (cmx) { keepOpen(() => edit("comment_del", st => { st.m = st.m.filter(x => x.id !== cmx.dataset.cmx); st.xm.push(cmx.dataset.cmx); })); return; }
    const pr = t.closest("[data-prop]"); if (pr) { propOpen = propOpen === pr.dataset.prop ? "" : pr.dataset.prop; keepOpen(render); return; }
    const ps = t.closest("[data-prsend]");
    if (ps) {
      const k = ps.dataset.k, a = ps.dataset.prsend === "rm" ? 1 : 0, d = a ? 0 : +(($("cd-prd") || {}).value || 0);
      propOpen = "";
      edit("propose", st => { const id = J.stamp(st); st.pr.push({ id, a, k, d, st: 0, by: "" }); J.log(st, a ? 12 : 6, k, d); });
      return;
    }
    const pok = t.closest("[data-pok]"), pno = t.closest("[data-pno]");
    if (pok || pno) {
      const id = (pok || pno).dataset[pok ? "pok" : "pno"];
      edit(pok ? "accept" : "reject", st => {
        const p = st.pr.find(x => x.id === id); if (!p || p.st) return;
        p.st = pok ? 1 : 2; p.by = st.me;
        if (pok) {
          if (p.a) { st.items = st.items.filter(x => x.k !== p.k); st.g[p.k] = J.tick(st); J.log(st, 13, p.k); }
          else { J.setPlan(st, p.k, { d: p.d, o: nextO(st, p.d) }); J.log(st, 7, p.k, p.d); }
        } else J.log(st, p.a ? 14 : 8, p.k, p.d);
      });
      return;
    }
    const cf = t.closest("[data-cf]");
    if (cf) {
      const c = CONF[+cf.dataset.cf]; if (!c) return;
      edit("conflict_pick", st => {
        const it = st.items.find(x => x.k === c.k); if (!it) return;
        const v = cf.dataset.pick === "mine" ? c.mine : c.theirs;
        Object.assign(it, { d: v.d, c: v.c, tm: v.tm }); if (v.o != null) it.o = v.o;
        it.p = J.pJoin([it.s, c.theirs.s, ...J.pList(it.p), ...(c.theirs.p || [])]); it.s = J.stamp(st);   // 両方の変更を「前」にして、どちらの版より新しいと分かるように
        J.log(st, 2, c.k, v.d);
      });
      CONF.splice(+cf.dataset.cf, 1); saveConf(); render(); return;
    }
    const rm = t.closest("[data-rm]");
    if (rm) {
      const st = J.load(), it = st.items.find(x => x.k === rm.dataset.rm), by = it && it.r.length ? it.r[0][0] : "";
      if (!it) return;
      if (!by || by === st.me) { J.remove(rm.dataset.rm); render(); }
      else edit("propose", s => { const id = J.stamp(s); s.pr.push({ id, a: 1, k: it.k, d: 0, st: 0, by: "" }); J.log(s, 12, it.k); });
      return;
    }
    const sh = t.closest("[data-sh]"); if (sh) { if (!/^(line|wa)$/.test(sh.dataset.sh)) e.preventDefault(); share(sh.dataset.sh); return; }
    const td = t.closest("[data-today]");
    if (td) { const st = J.load(), it = st.items.find(x => x.k === td.dataset.today); if (it && toTrip(st, it.k) > 0) { sig("cand_plan_edit", "to_day"); msg(`${esc(fmt(U.to_day_ok, { n: nameOf(it.k) }))} <a href="${esc(C.mytrip)}">${esc(U.mt_see)} →</a>`, "ok"); keepOpen(render); } return; }
    if (t.closest("#cd-mta, [data-mtgo]")) { sig("cand_plan_edit", "to_mytrip"); if (toTrip(J.load()) > 0) { e.preventDefault(); location.href = C.mytrip; } return; }   // 入れられなければ、前からのリンク（#p=。開いた先で選ぶ）
    if (t.closest("#cd-barb")) { e.preventDefault(); $("cd-share").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (t.closest("#cd-qrx")) { $("cd-qr").hidden = true; return; }
    const me = t.closest("[data-me]"); if (me) { setMe(me.dataset.me); render(); return; }
    if (t.closest("#cd-mec")) { picking = !picking; render(); return; }
    if (t.closest("#cd-mekeep")) { meAsk = ""; render(); return; }
    if (t.closest("#cd-in-m") && pending) { const m = J.merge(J.load(), pending); markSent(pending); pending = null; msg(applyMerge(m, "choice"), m.conflicts.length ? "warn" : "ok"); render(); return; }
    if (t.closest("#cd-in-r") && pending) { const st = J.load(), ns = pending; ns.me = st.me || J.freeLetter(ns); J.save(ns); markSent(ns); pending = null; CONF = []; saveConf(); msg(""); render(); return; }
    if (t.closest("#cd-in-k")) { pending = null; msg(""); render(); return; }
    const ad = t.closest("[data-add]"); if (ad) { addKey(ad.dataset.add); return; }
    if (t.closest("#cd-mb")) {
      J.decode($("cd-mu").value).then(P => {
        if (!P.ok) { $("cd-mmsg").textContent = P.err === "nozip" ? U.in_nozip : U.mg_bad; return; }
        const st = J.load();
        if (clash(st, P.st)) meAsk = st.me;
        const m = J.merge(st, P.st);
        $("cd-mmsg").innerHTML = applyMerge(m, "paste") + (P.big ? " " + esc(fmt(U.in_big, { n: J.MAXN })) : ""); $("cd-mu").value = ""; render();
      });
      return;
    }
    if (t.closest("#cd-print")) { window.print(); return; }
    if (t.closest("#cd-clear")) { if (confirm(U.clear_q)) { const st = J.blank(); st.me = J.load().me; J.save(st); pending = null; CONF = []; saveConf(); msg(esc(U.cleared), "ok"); render(); } return; }
  });
  document.addEventListener("change", e => {
    const t = e.target;
    if (t.matches("select[data-day]")) { const d = +t.value; keepOpen(() => edit("day", st => J.setPlan(st, t.dataset.day, { d, o: nextO(st, d) }, true)));
      const pl = $("cd-plan"); if (d && pl && !pl.open) { const sm = pl.querySelector("summary"); sm.classList.remove("cd-flash"); void sm.offsetWidth; sm.classList.add("cd-flash"); }   // 畳んだ「決まった日程」に入ったことを見せる
      return; }
    if (t.matches("input[data-tm]")) { const v = /^(\d\d):(\d\d)$/.exec(t.value); keepOpen(() => edit("time", st => J.setPlan(st, t.dataset.tm, { tm: v ? +v[1] * 60 + +v[2] : -1 }, true))); return; }
    if (t.matches("select[data-frlen]")) { edit("free", st => { const y = st.f.find(z => z.id === t.dataset.frlen); if (y) y.len = +t.value; }); return; }
    if (t.id === "cd-nick") { const st = J.load(); J.ensureMe(st); const c = J.cleanText(t.value, J.NLEN); if (c.t) st.nk[st.me] = c.t; else delete st.nk[st.me]; J.save(st); render(); }
  });
  document.addEventListener("keydown", e => {
    const t = e.target;
    if (e.key === "Enter" && t.matches && t.matches("input[data-cmk]")) { e.preventDefault(); keepOpen(() => writeCm(t.dataset.cmk, t)); }
  });

  // ---------- ここで足す（行き先の候補から） ----------
  let IDX = [];
  function buildIdx() {
    IDX = [];
    (D.dests || []).forEach(x => {
      const p = x.d.split(":");
      let k = "";
      if (p[0] === "a") k = "a." + p[1];
      else if (p[0] === "s") k = "s." + p[1] + "." + p[2];
      else if (p[0] === "h" && x.hi) k = "h." + p[1] + "." + x.hi;
      if (k && info(k)) IDX.push({ k, n: x.n, s: x.s || "", ks: (x.k || "").split("|").concat(norm(x.n)) });
    });
    ((BZ && BZ.v) || []).forEach(v => IDX.push({ k: "v." + v.i, n: v.n, s: U.k.v, ks: [norm(v.n), v.i] }));
  }
  function suggest() {
    const q = norm($("cd-q").value.trim()), box = $("cd-sug");
    $("cd-addmsg").textContent = "";
    if (!q) { box.innerHTML = ""; return; }
    const hits = IDX.map(x => [x.ks.some(k => k && k.startsWith(q)) ? 2 : x.ks.some(k => k && k.includes(q)) ? 1 : 0, x]).filter(h => h[0]).sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).slice(0, 8);
    box.innerHTML = hits.length ? hits.map(([, x]) => `<li><button type="button" data-add="${esc(x.k)}"><b>${esc(x.n)}</b> <small>${esc([U.k[x.k[0]], x.s].filter(Boolean).join(" · "))}</small></button></li>`).join("") : "";
    if (!hits.length) $("cd-addmsg").textContent = U.add_none;
  }
  function addKey(k) {
    const I = info(k), r = J.add(k, "list"), box = $("cd-add");
    $("cd-addmsg").textContent = r.max ? fmt(U.max, { n: J.MAXN }) : r.had ? fmt(U.add_have, { n: I ? I.n : k }) : r.ok ? fmt(U.add_ok, { n: I ? I.n : k }) : "";
    $("cd-q").value = ""; $("cd-sug").innerHTML = "";
    // 入口から来たとき（?start=1）：1つ選んだら「どこへ行きますか？」を畳んで、入った候補と「＋ もう1つ足す」を見せる（次にすること＝送る・旅のメモが見えるように）
    const fold = START && r.ok && !r.had && box.classList.contains("cd-start");
    if (fold) {
      box.classList.remove("open", "cd-start"); $("cd-addb").setAttribute("aria-expanded", "false"); $("cd-addb").textContent = U.more1;
      msg(esc(fmt(U.added1, { n: I ? I.n : k })), "ok");
    }
    render();
    if (fold) { const c = document.querySelector(`.cd-card[data-k="${k}"]`); if (c) c.scrollIntoView({ block: "center" }); }
  }
  $("cd-q").addEventListener("input", () => { if (loaded) suggest(); });
  // 入口の「旅の計画を始める」から来たとき（cand.html?start=1）：行き先を選ぶ欄を開いて、見出しを「どこへ行きますか？」に
  if (START) {
    const box = $("cd-add"); box.classList.add("open", "cd-start"); $("cd-addb").setAttribute("aria-expanded", "true");
    const h2 = box.querySelector(".cd-addf>h2"); if (h2) h2.textContent = U.start_h;
    setTimeout(() => { box.scrollIntoView({ block: "start" }); try { $("cd-q").focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  // 「＋ 候補を足す」：押すと検索が開いて、そのまま文字を入れられる（もう一度押すと閉じる）
  $("cd-addb").addEventListener("click", () => {
    const box = $("cd-add"), open = !box.classList.contains("open");
    box.classList.toggle("open", open); $("cd-addb").setAttribute("aria-expanded", String(open));
    if (open) $("cd-q").focus();
  });
  $("cd-q").addEventListener("keydown", e => { if (e.key === "Enter") { const b = $("cd-sug").querySelector("button"); if (b) { e.preventDefault(); addKey(b.dataset.add); } } });
  addEventListener("storage", e => { if (e.key === "jj_cand_v1") render(); });
  document.addEventListener("toggle", e => { if (e.target && e.target.id === "cd-plan") planOpen = e.target.open; }, true);
  addEventListener("hashchange", () => { msg(""); incoming().then(render); });

  addEventListener("beforeprint", () => document.querySelectorAll("details.cd-more, #cd-other, #cd-plan").forEach(d => { d.open = true; }));   // 印刷：ひとことも紙に出す
  // 「送る」の欄が画面に見えているあいだは、下の帯を出さない（重ならないように）
  // 送る欄・食い違い・提案（押すものがあるとき）が画面に見えているあいだは、下の帯を出さない（押すものに重ならないように）
  function barCheck() {
    const vh = innerHeight;
    const busy = ["cd-share", "cd-mt", "cd-conf", "cd-prop"].some(id => { const el = $(id); if (!el || el.hidden || !el.querySelector("button, a, input")) return false; const r = el.getBoundingClientRect(); return r.height > 0 && r.top < vh && r.bottom > 0; });
    document.body.classList.toggle("cd-shv", busy);
  }
  let bcT = 0;
  addEventListener("scroll", () => { if (!bcT) bcT = requestAnimationFrame(() => { bcT = 0; barCheck(); }); }, { passive: true });
  addEventListener("resize", barCheck);
  // ---------- 始める ----------
  const inc = incoming();
  inc.then(render);
  const get = u => (u ? fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null));
  // 店・周辺・テーマのスポットの名前（candx）は、候補にあるときだけ一緒に読む（ないときは読まない。あとから届いたら render が読む）
  Promise.all([get(C.finder), get(C.biz), get(C.cand), inc.catch(() => null).then(() => (needX2(J.load()) ? (x2Req = true, get(C.candx)) : null))]).then(([d, b, x, x2]) => {
    if (!d) { failed = true; render(); return; }
    D = d; BZ = b; X = x || { a: {}, h: {}, s: {} };
    if (x2Req) X2 = x2 || { o: {}, n: {}, t: {}, tn: {} };
    (D.areas || []).forEach(a => { A[a.i] = a; });
    ((BZ && BZ.v) || []).forEach(v => { V[v.i] = v; });
    loaded = true; buildIdx(); render();
    if ($("cd-q").value) suggest();
  });
})();
