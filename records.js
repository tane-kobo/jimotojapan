// Jimoto Japan：旅の記録（record.html で作る・r.html で見る・records.html で探す）。scripts/trip_records.py が data/sites/hotel-total/records.js に写す。手で直すのはこのファイル。
// 一文の目的：旅を終えた人が、実際に回った旅程とコツを残し、これから行く人がそれを参考に自分の旅を組める（docs/TRIP_RECORDS.md）。
// すべてこの端末の中で動く。記録はリンクの # の後ろ（どのサーバーにも送られない）。作りかけは localStorage の jj_rec_draft_v1 だけ。
// 記録の形（v1・キーの順もこのとおり。scripts/ugc_records.py と同じ）：{"v":1,"d":日数,"m":月,"g":だれと,"n":"ニックネーム","i":[[id,日,行った1/0]…],"t":["日ごとのコツ"…],"a":"全体のコツ"}
// 文の決まり（scrub）は scripts/ugc_records.py の STRIP と同じ：電話・メール・URL・@の名前・郵便番号・番地の形を「…」にする。
// 数えるのは匿名の件数だけ（save.js の JJTrip.track → signal.js。Do Not Track・GPC では送らない）：
//   rec_made/<いちばん多いエリア>・rec_image/<sq|pt>・rec_shared/<copy|app|img_app|img_dl>・rec_helpful/<記録の id>・rec_import/<記録の id>・rec_submit/<mail|copy>
(() => {
  "use strict";
  const CE = document.getElementById("rec-cfg"), APP = document.getElementById("rc-app");
  if (!CE) return;
  const C = JSON.parse(CE.textContent), U = C.ui, LANG = C.lang;
  const SCRIPT = document.currentScript;
  const ROOT = SCRIPT ? new URL(".", SCRIPT.src).href : new URL("./", location.href).href;
  const LDIR = { ja: "", en: "en/", ko: "ko/", "zh-Hant": "zh-hant/", "zh-Hans": "zh-hans/" }[LANG] || "en/";
  const J = window.JJTrip || { load: () => ({ v: 1, days: 3, items: {} }), store() {}, merge: () => 0, track() {}, LROOT: ROOT + (LANG === "ja" ? "" : "en/") };
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LIM = { n: 20, t: 120, a: 200 }, MAXI = 60, MAXD = 14;
  const track = (k, v) => { try { J.track(k, v); } catch (e) {} };
  const monthL = m => (U.months ? U.months[m - 1] : f(U.month, { n: m }));

  // ---------- 文を整える（ugc_records.py の scrub と同じ） ----------
  const STRIP = [/(?:https?:\/\/|www\.)\S+/gi, /[^\s@]+@[^\s@]+\.[A-Za-z]{2,}/g, /@[A-Za-z0-9_.]{2,}/g,
    /\b[a-z0-9-]+\.(?:com|net|org|jp|io|co|me|ly|info|biz|xyz|cn|kr|tw|link|page|site|shop)\b(?:\/\S*)?/gi,
    /\+?\d(?:[\s\-()‐‑–—−ー.]*\d){8,}/g, /〒?\s?\d{3}[-‐−ー]\d{4}/g, /\d+\s?丁目|\d+番地?\d*号?|\d+-\d+-\d+/g];
  const NAME_RE = /[一-龥々ぁ-んァ-ヶー]{1,6}(?:さん|ちゃん|くん|君|様|氏)|\b(?:Mr|Mrs|Ms|Miss)\.?\s+[A-Z][a-z]+|[가-힣]{2,4}\s?(?:씨|님)/;
  function scrub(s, n) {
    s = String(s ?? "").normalize("NFKC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, " ").replace(/<[^<>]{0,200}>/g, " ").replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();
    for (const rx of STRIP) s = s.replace(rx, "…");
    return s.replace(/(?:…\s*){2,}/g, "…").trim().slice(0, n);
  }

  // ---------- リンクの形：JSON → deflate-raw → base64url（#1z…）。圧縮できないブラウザは #1j… ----------
  const b64e = u => { let b = ""; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const b64d = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  async function pipe(bytes, Stream) {
    const s = new Blob([bytes]).stream().pipeThrough(new Stream("deflate-raw"));
    const out = new Uint8Array(await new Response(s).arrayBuffer());
    return out;
  }
  async function hashId(bytes) {
    try { const h = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)); return [...h.slice(0, 6)].map(x => x.toString(16).padStart(2, "0")).join(""); } catch (e) { return ""; }
  }
  async function encode(rec) {
    const raw = new TextEncoder().encode(JSON.stringify(rec));
    let payload = "";
    if (typeof CompressionStream === "function") { try { payload = "1z" + b64e(await pipe(raw, CompressionStream)); } catch (e) { payload = ""; } }
    if (!payload) payload = "1j" + b64e(raw);
    return { payload, id: await hashId(raw) };
  }
  async function decode(h) {
    const m = String(h || "").match(/^#?(1[zj])([A-Za-z0-9_-]{4,8000})$/);
    if (!m) throw new Error("bad");
    let raw = b64d(m[2]);
    if (m[1] === "1z") {
      if (typeof DecompressionStream !== "function") throw new Error("old");
      raw = await pipe(raw, DecompressionStream);
    }
    if (raw.length > 12000) throw new Error("big");
    return { rec: JSON.parse(new TextDecoder().decode(raw)), id: await hashId(raw) };
  }

  // ---------- 索引（項目の名前をこの言語で） ----------
  let IDX = null;
  async function index() {
    if (IDX) return IDX;
    try { IDX = await (await fetch(ROOT + "rec/n-" + LANG + ".json")).json(); } catch (e) { IDX = { i: {}, a: {}, c: {} }; }
    return IDX;
  }
  const nameOf = k => ((IDX.i[k] || [k])[0]);
  const areaOf = k => ((IDX.i[k] || ["", ""])[1]);
  const typeOf = k => (/^t-[a-z0-9_-]+_p-/.test(k) ? "p" : /_h-/.test(k) ? "h" : /_n-/.test(k) ? "n" : /_a$/.test(k) ? "a" : "x");
  function pageOf(k) {
    const t = typeOf(k);
    if (t === "p") return "theme/" + k.slice(2).split("_p-")[0] + ".html";
    return "area/" + areaOf(k) + ".html";
  }
  function hrefOf(k) {
    const a = IDX.a[areaOf(k)] || [], t = typeOf(k), here = t !== "p" && a[2] ? LDIR : (LANG === "ja" ? "" : "en/");
    return ROOT + here + pageOf(k) + (t === "a" ? "" : t === "p" ? "#sp-" + (k.split("_p-")[1] || "") : "#sv=" + k);
  }

  // ---------- 記録の形を確かめる（受け取ったリンクも、作るときも） ----------
  function norm(v) {
    if (!v || v.v !== 1) return null;
    const d = Number.isInteger(v.d) && v.d >= 1 && v.d <= MAXD ? v.d : 0, m = Number.isInteger(v.m) && v.m >= 1 && v.m <= 12 ? v.m : 0, g = [1, 2, 3, 4, 5, 6, 7].includes(v.g) ? v.g : 0;
    if (!d || !m || !g || !Array.isArray(v.i)) return null;
    const seen = new Set(), i = [];
    for (const x of v.i.slice(0, MAXI)) {
      if (!Array.isArray(x) || x.length !== 3 || typeof x[0] !== "string" || !/^[a-z0-9_-]{1,60}$/.test(x[0]) || seen.has(x[0]) || !IDX.i[x[0]]) continue;
      seen.add(x[0]); i.push([x[0], Math.max(0, Math.min(d, parseInt(x[1], 10) || 0)), x[2] === 1 ? 1 : 0]);
    }
    if (!i.some(x => x[2])) return null;
    const t = (Array.isArray(v.t) ? v.t : []).slice(0, d).map(s => scrub(typeof s === "string" ? s : "", LIM.t));
    while (t.length && !t[t.length - 1]) t.pop();
    return { v: 1, d, m, g, n: scrub(v.n, LIM.n), i, t, a: scrub(v.a, LIM.a) };
  }
  function topAreas(rec) {
    const c = {};
    for (const [k, , w] of rec.i) if (w) { const a = areaOf(k); if (a) c[a] = (c[a] || 0) + 1; }
    return Object.keys(c).sort((x, y) => c[y] - c[x]);
  }
  function title(rec) {
    const top = topAreas(rec);
    let a = top.slice(0, 2).map(x => (IDX.a[x] || [x])[0]).join(U.sep);
    if (top.length > 2) a = f(U.title_more, { a });
    return f(U.title, { areas: a, d: rec.d });
  }
  const meta = rec => [U.groups[rec.g - 1], monthL(rec.m), f(U.days, { n: rec.d })];

  // ---------- 記録を描く（見る画面と、作ったあとの見本） ----------
  function render(rec, opt) {
    opt = opt || {};
    let h = `<p class="rc-badges"><span class="rc-exp">${esc(f(U.exp, { m: monthL(rec.m) }))}</span>${opt.listed ? `<span class="rc-listed">${esc(U.listed)}</span>` : ""}</p>`
      + `<h${opt.h || 1} class="rc-title">${esc(title(rec))}</h${opt.h || 1}>`
      + `<p class="rc-meta">${esc(meta(rec).join(" · "))}<span class="rc-by">${esc(rec.n ? f(U.by, { n: rec.n }) : U.anon)}</span></p>`;
    if (opt.actions) h += opt.actions;
    for (let d = 0; d <= rec.d; d++) {
      const its = rec.i.filter(x => x[1] === d), go = its.filter(x => x[2]), no = its.filter(x => !x[2]), tip = d ? rec.t[d - 1] : "";
      if (!its.length && !tip) continue;
      h += `<section class="rc-day"><h${(opt.h || 1) + 1}>${esc(d ? f(U.day, { n: d }) : U.undated)}</h${(opt.h || 1) + 1}>`;
      if (go.length) h += `<ol class="rc-ol">` + go.map(x => `<li><a href="${esc(hrefOf(x[0]))}">${esc(nameOf(x[0]))}</a> <small>${esc((IDX.a[areaOf(x[0])] || [""])[0])}</small></li>`).join("") + "</ol>";
      if (tip) h += `<p class="rc-tipbox"><b>${esc(U.tip)}</b>${esc(tip)}</p>`;
      if (no.length) h += `<p class="rc-skip"><span>${esc(U.skipped_h)}：</span>${no.map(x => esc(nameOf(x[0]))).join(U.sep)}</p>`;
      h += "</section>";
    }
    if (rec.a) h += `<p class="rc-tipbox rc-all"><b>${esc(U.tip_all)}</b>${esc(rec.a)}</p>`;
    h += `<p class="fine rc-unv">${esc(U.unverified)}</p>`;
    return h;
  }

  // 自分の旅のメモに取り込む（行った所だけ。日と順はそのまま。勝手に取り込まない：押したときだけ）
  function importRec(rec, cid) {
    const st = J.load(), order = {};
    const items = rec.i.filter(x => x[2]).map(([k, d]) => {
      const x = IDX.i[k] || [k, "", 0, 0], a = x[1];
      order[d] = (order[d] || 0) + 1;
      return { k, n: x[0], a, an: (IDX.a[a] || [""])[0], ll: x[2] && x[3] ? [x[2], x[3]] : null, u: pageOf(k), t: typeOf(k), d, o: order[d], m: "", at: Date.now() };
    });
    const n = J.merge(st, items, rec.d); J.store(st);
    track("rec_import", cid);
    return n;
  }

  // ---------- 画像（この端末の canvas で。日付・同行者の名前・位置の情報は入れない。PNG に撮影情報は付かない） ----------
  const FONT = 'system-ui,-apple-system,"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Noto Sans JP","Yu Gothic","Malgun Gothic","Apple SD Gothic Neo","Microsoft YaHei","PingFang SC",sans-serif';
  function wrap(cx, text, w, max) {
    const out = []; let line = "";
    const toks = String(text).match(/[A-Za-z0-9À-ɏ'’.,!?()&-]+\s*|\s+|./gu) || [];
    for (const tk of toks) {
      if (cx.measureText(line + tk).width <= w || !line) { line += tk; continue; }
      out.push(line.trimEnd()); line = tk.trimStart();
      if (out.length >= max) break;
    }
    if (out.length < max && line) out.push(line.trimEnd());
    if (out.length > max) out.length = max;
    const joined = out.join("");
    if (joined.replace(/\s/g, "").length < String(text).replace(/\s/g, "").length && out.length) {
      let last = out[out.length - 1];
      while (last && cx.measureText(last + "…").width > w) last = last.slice(0, -1);
      out[out.length - 1] = last + "…";
    }
    return out;
  }
  function draw(rec, shape, withNick) {
    const W = 1080, H = shape === "pt" ? 1350 : 1080, P = 72, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const cx = cv.getContext("2d");
    cx.fillStyle = "#f7f3ec"; cx.fillRect(0, 0, W, H);
    cx.fillStyle = "#16424f"; cx.fillRect(0, 0, W, 112);
    cx.fillStyle = "#fff"; cx.font = `700 40px ${FONT}`; cx.textBaseline = "middle"; cx.fillText("Jimoto Japan", P, 56);
    cx.font = `500 30px ${FONT}`; cx.textAlign = "right"; cx.fillText(U.img_tag, W - P, 56); cx.textAlign = "left";
    cx.textBaseline = "alphabetic";
    let y = 112 + 96;
    cx.fillStyle = "#1b1b1b"; cx.font = `800 64px ${FONT}`;
    for (const l of wrap(cx, title(rec), W - 2 * P, 2)) { cx.fillText(l, P, y); y += 80; }
    cx.fillStyle = "#5b5b5b"; cx.font = `500 34px ${FONT}`; cx.fillText(meta(rec).join(" · "), P, y); y += 70;
    const tip = rec.a || rec.t.find(Boolean) || "";
    const foot = H - 90, tipH = tip ? (shape === "pt" ? 250 : 190) : 0, lim = foot - tipH - 30;
    const days = [];
    for (let d = 1; d <= rec.d; d++) { const ns = rec.i.filter(x => x[1] === d && x[2]).map(x => nameOf(x[0])); if (ns.length) days.push([d, ns]); }
    for (const [d, ns] of days) {
      if (y + 90 > lim) break;
      cx.fillStyle = "#c2410c"; cx.font = `800 32px ${FONT}`; cx.fillText(f(U.day, { n: d }), P, y);
      cx.fillStyle = "#1b1b1b"; cx.font = `600 38px ${FONT}`;
      const maxL = Math.max(1, Math.min(3, Math.floor((lim - y) / 52)));
      const text = ns.join(" → ");
      const ls = wrap(cx, text, W - 2 * P - 150, maxL);
      ls.forEach((l, i) => cx.fillText(l, P + 150, y + i * 52));
      y += ls.length * 52 + 26;
    }
    if (tip) {
      const ty = foot - tipH;
      cx.fillStyle = "#fff"; cx.strokeStyle = "#e4dccf"; cx.lineWidth = 3;
      if (cx.roundRect) { cx.beginPath(); cx.roundRect(P - 12, ty, W - 2 * P + 24, tipH - 20, 24); cx.fill(); cx.stroke(); } else { cx.fillRect(P - 12, ty, W - 2 * P + 24, tipH - 20); }
      cx.fillStyle = "#16424f"; cx.font = `800 30px ${FONT}`; cx.fillText(U.img_tip, P + 18, ty + 50);
      cx.fillStyle = "#1b1b1b"; cx.font = `500 34px ${FONT}`;
      wrap(cx, tip, W - 2 * P - 36, shape === "pt" ? 3 : 2).forEach((l, i) => cx.fillText(l, P + 18, ty + 100 + i * 46));
    }
    cx.fillStyle = "#5b5b5b"; cx.font = `500 30px ${FONT}`;
    cx.fillText(location.host.replace(/^www\./, "") || "jimotojapan.jp", P, H - 44);
    if (withNick && rec.n) { cx.textAlign = "right"; cx.fillText(f(U.by, { n: rec.n }), W - P, H - 44); cx.textAlign = "left"; }
    return cv;
  }

  // ---------- 作る（record.html） ----------
  const DK = "jj_rec_draft_v1";
  async function maker() {
    await index();
    const st = J.load(), all = Object.values(st.items).sort((a, b) => (a.d || 99) - (b.d || 99) || a.o - b.o || a.at - b.at);
    let dr = {}; try { dr = JSON.parse(localStorage.getItem(DK) || "{}") || {}; } catch (e) {}
    const known = all.filter(x => IDX.i[x.k]), unknown = all.length - known.length;
    if (!known.length) {
      APP.innerHTML = `<div class="rc-emptybox"><p>${esc(U.mk_empty)}</p><a class="btn" href="${esc(J.LROOT + "mytrip.html")}">${esc(U.mk_empty_go)} →</a></div>`;
      return;
    }
    const now = new Date();
    const S = {
      w: dr.w || {}, d: dr.d || {}, t: Array.isArray(dr.t) ? dr.t : [], a: dr.a || "",
      days: Math.max(1, Math.min(MAXD, parseInt(dr.days, 10) || st.days || 3)),
      m: Math.max(1, Math.min(12, parseInt(dr.m, 10) || now.getMonth() + 1)), g: [1, 2, 3, 4, 5, 6, 7].includes(dr.g) ? dr.g : 0, n: dr.n || "", nick: dr.nick !== false,
    };
    const dayOf = x => (x.k in S.d ? S.d[x.k] : Math.min(x.d || 0, S.days));
    const went = x => (x.k in S.w ? S.w[x.k] : 1);   // 初めは全部「行った」（行かなかった所だけ押して外す）
    const save = () => { try { localStorage.setItem(DK, JSON.stringify(S)); } catch (e) {} };
    function opts(sel) { let o = `<option value="0"${sel === 0 ? " selected" : ""}>${esc(U.undated)}</option>`; for (let d = 1; d <= S.days; d++) o += `<option value="${d}"${sel === d ? " selected" : ""}>${esc(f(U.day, { n: d }))}</option>`; return o; }
    function row(x) {
      const w = went(x);
      return `<li class="rc-it${w ? "" : " off"}" data-k="${esc(x.k)}"><span class="rc-nm">${esc(nameOf(x.k))}<small>${esc((IDX.a[areaOf(x.k)] || [""])[0])}</small></span>`
        + `<span class="rc-ctl"><select data-day aria-label="${esc(U.f_days)}">${opts(dayOf(x))}</select>`
        + `<span class="rc-seg" role="group"><button type="button" data-w="1" aria-pressed="${w === 1}">✓ ${esc(U.went)}</button><button type="button" data-w="0" aria-pressed="${w === 0}">${esc(U.skipped)}</button></span></span></li>`;
    }
    function draw1() {
      let h = `<p class="rc-from">${esc(f(U.mk_from, { n: known.length }))}${unknown ? " " + esc(f(U.unknown, { n: unknown })) : ""}</p>`;
      h += `<section class="rc-step"><h2>${esc(U.s1)}</h2><p class="fine">${esc(U.s1_p)}</p>`;
      for (let d = 0; d <= S.days; d++) {
        const xs = known.filter(x => dayOf(x) === d);
        if (!xs.length) continue;
        h += `<h3 class="rc-dh">${esc(d ? f(U.day, { n: d }) : U.undated)}</h3><ul class="rc-items">${xs.map(row).join("")}</ul>`;
      }
      h += `</section><section class="rc-step"><h2>${esc(U.s2)}</h2>`;
      for (let d = 1; d <= S.days; d++) h += `<label class="rc-tl"><b>${esc(f(U.day, { n: d }))}</b><textarea data-t="${d - 1}" rows="2" maxlength="${LIM.t}" placeholder="${esc(U.s2_ph)}">${esc(S.t[d - 1] || "")}</textarea></label>`;
      h += `<label class="rc-tl"><b>${esc(U.s2_all)}</b><textarea data-a rows="2" maxlength="${LIM.a}" placeholder="${esc(U.s2_all_ph)}">${esc(S.a)}</textarea></label>`
        + `<p class="rc-warn fine">${esc(U.warn)}</p><p class="rc-namewarn" id="rc-nw" role="status" hidden>${esc(U.warn_name)}</p></section>`;
      h += `<section class="rc-step"><h2>${esc(U.s3)}</h2><div class="rc-grid">`
        + `<label>${esc(U.f_days)} <select data-days>${Array.from({ length: MAXD }, (_, i) => `<option value="${i + 1}"${S.days === i + 1 ? " selected" : ""}>${esc(f(U.days, { n: i + 1 }))}</option>`).join("")}</select></label>`
        + `<label>${esc(U.f_month)} <select data-m>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${S.m === i + 1 ? " selected" : ""}>${esc(monthL(i + 1))}</option>`).join("")}</select></label></div>`
        + `<fieldset class="rc-groups"><legend>${esc(U.f_group)}</legend>${U.groups.map((g, i) => `<button type="button" class="chip${S.g === i + 1 ? " on" : ""}" data-g="${i + 1}" aria-pressed="${S.g === i + 1}">${esc(g)}</button>`).join("")}</fieldset>`
        + `<label class="rc-nick">${esc(U.f_nick)} <input type="text" data-n maxlength="${LIM.n}" value="${esc(S.n)}" placeholder="${esc(U.f_nick_ph)}" autocomplete="off"></label></section>`
        + `<p class="rc-make"><button type="button" class="btn" id="rc-go">${esc(out ? U.remake : U.make)}</button></p><p class="rc-msg" id="rc-msg" role="status"></p><p class="fine">${esc(U.draft)}</p>`
        + `<div id="rc-out"></div>`;
      const keepOut = out ? APP.querySelector("#rc-out") : null;
      APP.innerHTML = h;
      if (keepOut) APP.querySelector("#rc-out").replaceWith(keepOut);
      nameWarn();
    }
    function nameWarn() { const nw = APP.querySelector("#rc-nw"); if (nw) nw.hidden = !NAME_RE.test(S.t.join(" ") + " " + S.a); }
    let out = null;
    APP.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      const li = b.closest(".rc-it");
      if (li && b.dataset.w) { S.w[li.dataset.k] = +b.dataset.w; save(); li.classList.toggle("off", b.dataset.w === "0"); li.querySelectorAll("[data-w]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return; }
      if (b.dataset.g) { S.g = +b.dataset.g; save(); APP.querySelectorAll("[data-g]").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); }); return; }
      if (b.id === "rc-go") { await make(); }
    });
    APP.addEventListener("change", e => {
      const t = e.target;
      if (t.matches("select[data-day]")) { S.d[t.closest(".rc-it").dataset.k] = +t.value; save(); draw1(); const el = APP.querySelector(`.rc-it[data-k="${CSS.escape(t.closest(".rc-it").dataset.k)}"] select`); if (el) el.focus(); return; }
      if (t.matches("select[data-days]")) { S.days = +t.value; save(); draw1(); APP.querySelector("select[data-days]").focus(); return; }
      if (t.matches("select[data-m]")) { S.m = +t.value; save(); }
    });
    APP.addEventListener("input", e => {
      const t = e.target;
      if (t.matches("textarea[data-t]")) { S.t[+t.dataset.t] = t.value.slice(0, LIM.t); save(); nameWarn(); }
      else if (t.matches("textarea[data-a]")) { S.a = t.value.slice(0, LIM.a); save(); nameWarn(); }
      else if (t.matches("input[data-n]")) { S.n = t.value.slice(0, LIM.n); save(); }
    });
    async function make() {
      const msg = APP.querySelector("#rc-msg");
      const order = known.slice().sort((a, b) => dayOf(a) - dayOf(b) || a.o - b.o || a.at - b.at);
      const rec0 = { v: 1, d: S.days, m: S.m, g: S.g || 7, n: S.n, i: order.map(x => [x.k, dayOf(x), went(x)]), t: Array.from({ length: S.days }, (_, i) => S.t[i] || ""), a: S.a };
      const rec = norm(rec0);
      if (!rec) { msg.textContent = U.need; msg.className = "rc-msg warn"; return; }
      msg.textContent = ""; msg.className = "rc-msg";
      const { payload, id } = await encode(rec);
      const url = new URL("r.html", location.href).href + "#" + payload;
      track("rec_made", topAreas(rec)[0] || "x");
      out = { rec, url, id };
      APP.querySelector("#rc-go").textContent = U.remake;
      showOut();
    }
    function showOut() {
      const { rec, url } = out, box = APP.querySelector("#rc-out");
      const mail = `mailto:${C.mail}?subject=${encodeURIComponent(U.subj)}&body=${encodeURIComponent(f(U.body, { url }))}`;
      box.innerHTML = `<section class="rc-done"><h2>${esc(U.out_h)}</h2><p>${esc(U.out_p)}</p>`
        + `<div class="rc-preview">${render(rec, { h: 3 })}</div>`
        + `<div class="rc-use"><h3>${esc(U.o_link)}</h3><p class="fine">${esc(U.o_link_p)}</p><div class="rc-row"><input type="text" readonly id="rc-url" value="${esc(url)}" aria-label="URL"><button type="button" class="chip" id="rc-copy">${esc(U.copy)}</button></div>`
        + `<p class="rc-row">${navigator.share ? `<button type="button" class="chip" id="rc-app2">${esc(U.app)}</button>` : ""}<a class="chip" href="${esc(url)}" target="_blank" rel="noopener">${esc(U.view)} →</a></p></div>`
        + `<div class="rc-use"><h3>${esc(U.o_img)}</h3><p class="fine">${esc(U.o_img_p)}</p><p class="rc-row"><button type="button" class="chip" data-img="sq">${esc(U.sq)}</button><button type="button" class="chip" data-img="pt">${esc(U.pt)}</button>`
        + (rec.n ? `<label class="rc-chk"><input type="checkbox" id="rc-nick"${S.nick ? " checked" : ""}> ${esc(U.img_nick)}</label>` : "") + `</p><div id="rc-img"></div></div>`
        + `<div class="rc-use rc-pub"><h3>${esc(U.o_pub)}</h3><p class="fine">${esc(f(U.o_pub_p, { mail: C.mail }))}</p>`
        + `<label class="rc-chk rc-consent"><input type="checkbox" id="rc-ok"> ${esc(U.consent)}</label>`
        + `<p class="rc-row"><a class="btn" id="rc-send" href="${esc(mail)}">${esc(U.send)}</a></p><p class="rc-msg" id="rc-pmsg" role="status"></p>`
        + (mail.length > 1800 ? `<p class="fine">${esc(U.long)}</p>` : "")
        + `<p class="fine">${esc(f(U.send_alt, { mail: C.mail }))}</p></div></section>`;
      box.scrollIntoView({ behavior: "smooth", block: "start" });
      box.querySelector("#rc-copy").addEventListener("click", () => copy(box.querySelector("#rc-url"), box.querySelector("#rc-copy"), "copy"));
      const ap = box.querySelector("#rc-app2");
      if (ap) ap.addEventListener("click", () => { navigator.share({ title: title(rec), url }).then(() => track("rec_shared", "app"), () => {}); });
      box.querySelectorAll("[data-img]").forEach(b => b.addEventListener("click", () => image(b.dataset.img)));
      const nk = box.querySelector("#rc-nick"); if (nk) nk.addEventListener("change", () => { S.nick = nk.checked; save(); });
      box.querySelector("#rc-send").addEventListener("click", e => {
        const ok = box.querySelector("#rc-ok"), pm = box.querySelector("#rc-pmsg");
        if (!ok.checked) { e.preventDefault(); pm.textContent = U.need_consent; pm.className = "rc-msg warn"; ok.focus(); return; }
        pm.textContent = ""; track("rec_submit", "mail");
      });
    }
    function image(shape) {
      const box = APP.querySelector("#rc-img"), cv = draw(out.rec, shape, !!(out.rec.n && S.nick));
      track("rec_image", shape);
      cv.toBlob(blob => {
        if (!blob) return;
        const u = URL.createObjectURL(blob), name = `jimoto-trip-${shape}.png`, file = typeof File === "function" ? new File([blob], name, { type: "image/png" }) : null;
        const canShare = file && navigator.canShare && navigator.canShare({ files: [file] });
        box.innerHTML = `<img class="rc-imgp" src="${u}" alt="${esc(title(out.rec))}" width="${cv.width}" height="${cv.height}">`
          + `<p class="rc-row"><a class="btn ghost" href="${u}" download="${name}" id="rc-dl">${esc(U.img_save)}</a>${canShare ? `<button type="button" class="chip" id="rc-ish">${esc(U.img_share)}</button>` : ""}</p>`;
        box.querySelector("#rc-dl").addEventListener("click", () => track("rec_shared", "img_dl"));
        const sh = box.querySelector("#rc-ish");
        if (sh) sh.addEventListener("click", () => navigator.share({ files: [file], title: title(out.rec) }).then(() => track("rec_shared", "img_app"), () => {}));
      }, "image/png");
    }
    draw1();
  }
  function copy(input, btn, why) {
    input.select();
    const done = () => { const o = btn.textContent; btn.textContent = U.copied; setTimeout(() => { btn.textContent = o; }, 1500); track("rec_shared", why); };
    if (navigator.clipboard) navigator.clipboard.writeText(input.value).then(done, () => { document.execCommand("copy"); done(); }); else { document.execCommand("copy"); done(); }
  }

  // ---------- 見る（r.html） ----------
  const HK = "jj_rec_helpful_v1";
  async function viewer() {
    await index();
    let ok = {}; try { ok = await (await fetch(ROOT + "rec/ok.json")).json(); } catch (e) {}
    let h = location.hash.slice(1);
    const qid = (new URLSearchParams(location.search).get("id") || "").replace(/[^0-9a-f]/g, "");
    if (!h && qid) { const e = Object.values(ok).find(x => x[0] === qid); if (e) h = e[2] || ""; }   // 広場から：r.html?id=<記録の id>
    if (!h) { APP.innerHTML = `<p class="rc-emptybox">${esc(U.none)}</p>`; return; }
    let got; try { got = await decode(h); } catch (e) { got = null; }
    const rec = got && norm(got.rec);
    if (!rec) { APP.innerHTML = `<p class="rc-emptybox warn">${esc(U.bad)}</p>`; return; }
    const listed = ok[got.id], cid = (listed && listed[0]) || got.id || "x", cnt = listed ? listed[1] : 0;
    let done = {}; try { done = JSON.parse(localStorage.getItem(HK) || "{}") || {}; } catch (e) {}
    const acts = `<div class="rc-acts"><button type="button" class="btn" id="rc-imp">${esc(U.import)}</button>`
      + `<button type="button" class="chip rc-help" id="rc-help"${done[cid] ? " disabled" : ""}>👍 ${esc(done[cid] ? U.helpful_done : U.helpful)}</button>`
      + (cnt >= 10 ? `<span class="rc-cnt">${esc(f(U.helpful_n, { n: cnt }))}</span>` : "") + `</div><p class="rc-msg" id="rc-msg" role="status"></p>`;
    APP.innerHTML = render(rec, { actions: acts, listed: !!listed });
    document.title = title(rec) + " | Jimoto Japan";
    APP.querySelector("#rc-imp").addEventListener("click", () => {
      const n = importRec(rec, cid), m = APP.querySelector("#rc-msg");
      m.innerHTML = esc(f(U.imported, { n })) + ` <a href="${esc(J.LROOT + "mytrip.html")}">${esc(U.open_mytrip)} →</a>`;
    });
    APP.querySelector("#rc-help").addEventListener("click", e => {
      const b = e.currentTarget; if (done[cid]) return;
      done[cid] = 1; try { localStorage.setItem(HK, JSON.stringify(done)); } catch (er) {}
      track("rec_helpful", cid);
      b.textContent = "👍 " + U.helpful_done; b.disabled = true;
    });
  }
  addEventListener("hashchange", () => { if (C.mode === "view") viewer(); });

  // ---------- 探す（records.html：絞り込みと並べ方。カードはページに書いてある） ----------
  function gallery() {
    const list = document.getElementById("rc-list"); if (!list) return;
    const sel = [...document.querySelectorAll(".rc-filters select")], cards = [...list.querySelectorAll(".rc-card")];
    const lenOf = d => (d <= 2 ? "0" : d <= 4 ? "1" : "2");
    function apply() {
      const v = {}; sel.forEach(s => { v[s.dataset.f || "sort"] = s.value; });
      let n = 0;
      for (const c of cards) {
        const show = (!v.city || c.dataset.city.split(",").includes(v.city)) && (!v.len || lenOf(+c.dataset.days) === v.len) && (!v.season || c.dataset.season === v.season) && (!v.g || c.dataset.g === v.g);
        c.hidden = !show; if (show) n++;
      }
      const key = v.sort === "n" ? "rn" : "rh";
      cards.slice().sort((a, b) => +a.dataset[key] - +b.dataset[key]).forEach(c => list.appendChild(c));
      document.getElementById("rc-count").textContent = f(U.count, { n });
      document.getElementById("rc-none").hidden = n > 0;
    }
    sel.forEach(s => s.addEventListener("change", apply));
    apply();
  }

  if (C.mode === "make") maker();
  else if (C.mode === "view") viewer();
  else if (C.mode === "gallery") gallery();
})();
