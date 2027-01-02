// Jimoto Japan：旅の候補を持ち寄って、みんなで日程のたたき台を作るリンク（scripts/trip_cand.py）。手で直すのはこのファイル（build で data/sites/hotel-total/cand.js に写す）。
// サーバーなし・登録なし。同時に編集するのではなく、LINE などでリンクを交代で送り合う（受け取った人が直して、新しいリンクを送り返す）。
//
// 1. リストの読み書き（window.JJC）：この端末の localStorage（jj_cand_v1）と、リンクの # の後ろ。
//    版2（いまの形）：#2.<JSON を deflate して base64url>（圧縮できないブラウザは #2u.<JSON を base64url>）
//      { v:2, D: 日数, C: 時計（数字。変更の前後を比べるため）,
//        I: [[id, 反応 "A3B0", 日(0=未定), 順, 必ず(1)/行けたら(0), 予約の時刻(分。-1=なし), 変更の印 "A5", 前の変更の印 "B3.C2"（6つまで）, 足した時計]],
//        F: [[番号, 日, 長さ 0..3, 消した(1)]]（自由時間）, M: [[番号 "B4", id（""=計画全体）, ひとこと]], P: [[番号, 0=日を変える/1=外す, id, 日, 0=未定/1=OK/2=見送り, 決めた人]],
//        H: [[番号, 種類, id, 日, 文字]]（変更の記録）, G: {id: 外した時計}, N: {印: 呼び名}, X: [消したひとことの番号] }
//    版1（最初の形・読むだけ）：#1~a.shinjuku_A3B1~v.bigsight_B0
//    候補の id：a.<エリア>・v.<会場>・h.<エリア>.<見どころ>・s.<エリア>.<名所の番号>・o.<エリア>.<店>・n.<エリア>.<周辺>・t.<テーマ>.<スポット>（o・n・t は 2027-01-01 から）。印は A〜Z の1文字（本人が選ぶ）、呼び名は本人が入れる10字まで（任意）。
//    ひとことは80字まで。URL・メールアドレス・電話番号のような並びは、入れたときに［…］に置き換える。リンクの中身は受け取った人に全部見える（画面に書く）。
// 2. 「＋ 旅に足す」のボタン（2027-01-01 まで「＋ 旅の候補に足す」）：[data-cand="<id>"] の button に文字と状態を付け、エリア・見どころ・店・周辺（エリアのページ）とテーマのスポット（テーマのページ）にはここでボタンを足す。
//    足した所はいつも候補リストへ（オーナーの決定。前は店・周辺・テーマのスポットだけ旅のメモへ入っていた）。
// 送るのは匿名の件数だけ（signal.js）：cand_add（種類-場所）。ひとこと・呼び名・日程は送らない。
(() => {
  "use strict";
  const SCRIPT = document.currentScript;
  const ROOT = SCRIPT ? new URL(".", SCRIPT.src).href : new URL("./", location.href).href;
  const HL = document.documentElement.lang || "ja";
  const LANG = { ja: "ja", en: "en", ko: "ko", "zh-Hant": "zh-Hant", "zh-Hans": "zh-Hans" }[HL] || "en";
  const DIR = { ja: "", en: "en/", ko: "ko/", "zh-Hant": "zh-hant/", "zh-Hans": "zh-hans/" }[LANG];
  const LIST_URL = ROOT + DIR + "cand.html";
  const TX = {
    ja: { add: "＋ 旅に足す", added: "✓ 旅に入っています", add_s: "＋ 旅に足す", added_s: "✓ 旅に入っています", tip: "同行者とリンクで送り合って、日程のたたき台を作るリストに足します（端末の中だけ・登録なし）",
      toast: "旅の候補に足しました（{n}件）", rm: "旅の候補から外しました", see: "候補リストを見る", see_n: "旅の候補リスト（{n}）", max: "候補は{n}件までです" },
    en: { add: "+ Add to trip", added: "✓ In your trip", add_s: "+ Add to trip", added_s: "✓ In your trip", tip: "Adds to a list you pass back and forth by link with your companions to draft the trip (on this device, no sign-up)",
      toast: "Added to your trip shortlist ({n})", rm: "Removed from your trip shortlist", see: "See the shortlist", see_n: "Trip shortlist ({n})", max: "Up to {n} options" },
    ko: { add: "＋ 여행에 더하기", added: "✓ 여행에 들어 있음", add_s: "＋ 여행에 더하기", added_s: "✓ 여행에 들어 있음", tip: "일행과 링크를 주고받으며 일정 초안을 만드는 리스트에 더합니다(이 기기에만 저장, 가입 없음)",
      toast: "여행 후보에 더했습니다({n}개)", rm: "여행 후보에서 뺐습니다", see: "후보 리스트 보기", see_n: "여행 후보 리스트({n})", max: "후보는 {n}개까지입니다" },
    "zh-Hant": { add: "＋ 加入旅程", added: "✓ 已在旅程裡", add_s: "＋ 加入旅程", added_s: "✓ 已在旅程裡", tip: "加入和同行的人用連結輪流傳送、一起排行程草稿的清單（只存在這台裝置，不用註冊）",
      toast: "已加入旅行候選（{n} 個）", rm: "已從旅行候選移除", see: "看候選清單", see_n: "旅行候選清單（{n}）", max: "候選最多 {n} 個" },
    "zh-Hans": { add: "＋ 加入行程", added: "✓ 已在行程里", add_s: "＋ 加入行程", added_s: "✓ 已在行程里", tip: "加入和同行的人用链接轮流发送、一起排行程草稿的清单（只保存在这台设备，无需注册）",
      toast: "已加入旅行候选（{n} 个）", rm: "已从旅行候选移除", see: "看候选清单", see_n: "旅行候选清单（{n}）", max: "候选最多 {n} 个" },
  }[LANG];
  const K = "jj_cand_v1", MAXN = 30, MAXR = 8, MAXM = 60, MAXH = 40, MAXF = 20, MAXP = 20, MAXD = 14, MAXLEN = 6000, TLEN = 80, NLEN = 10;
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const RE_KEY = /^(a\.[a-z0-9-]{1,40}|v\.[a-z0-9-]{1,40}|h\.[a-z0-9-]{1,40}\.[a-z0-9-]{1,24}|s\.[a-z0-9-]{1,40}\.\d{1,3}|[ont]\.[a-z0-9-]{1,40}\.[a-z0-9-]{1,40})$/;
  const RE_RX = /^([A-Z][0-3]){1,8}$/, RE_ST = /^[A-Z]\d{1,7}$/, RE_ID = /^[A-Z]\d{1,7}$/;
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const sig = (k, v) => { try { if (typeof signal === "function") signal(k, v); } catch (e) {} };
  const int = (v, lo, hi, d) => { v = parseInt(v, 10); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };

  // ---------- 文の掃除（ひとこと・呼び名）：制御文字を除き、URL・メール・電話番号のような並びは［…］に ----------
  function cleanText(s, n) {
    let t = String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, " ").replace(/\s+/g, " ").trim();
    let hit = false;
    const rep = () => { hit = true; return "［…］"; };
    t = t.replace(/(https?:\/\/|www\.)\S+/gi, rep).replace(/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, rep).replace(/[a-z0-9-]+\.(com|net|org|jp|io|co|kr|cn|tw|me|ly)(\/\S*)?\b/gi, rep)
      .replace(/(?:\+|＋)?[0-9０-９](?:[0-9０-９\s\-‐－()（）]{8,})[0-9０-９]/g, rep);
    return { t: Array.from(t).slice(0, n).join(""), hit };
  }

  // ---------- 状態の形 ----------
  const blank = () => ({ me: "", days: 3, lc: 0, items: [], f: [], m: [], pr: [], h: [], g: {}, nk: {}, xm: [] });
  const stOk = s => typeof s === "string" && RE_ST.test(s);
  // p：この版より前の変更の印（"A5.B3"、新しい順に6つまで）。まとめるとき、相手の「いまの変更」が自分の p にあれば自分が新しい
  const pList = s => (typeof s === "string" ? s.split(".") : []).filter(stOk).slice(0, 6);
  const pJoin = a => [...new Set(a.filter(stOk))].slice(0, 6).join(".");
  function norm(v) {
    const o = blank();
    if (!v || typeof v !== "object") return o;
    o.me = /^[A-Z]$/.test(v.me || "") ? v.me : "";
    o.days = int(v.days, 1, MAXD, 3);
    o.lc = int(v.lc, 0, 9999999, 0);
    const seen = new Set();
    for (const it of Array.isArray(v.items) ? v.items : []) {
      if (!it || typeof it.k !== "string" || !RE_KEY.test(it.k) || seen.has(it.k) || o.items.length >= MAXN) continue;
      seen.add(it.k);
      const r = [];
      for (const x of Array.isArray(it.r) ? it.r : []) if (Array.isArray(x) && /^[A-Z]$/.test(x[0]) && [0, 1, 2, 3].includes(x[1]) && !r.some(y => y[0] === x[0]) && r.length < MAXR) r.push([x[0], x[1]]);
      o.items.push({ k: it.k, r, d: int(it.d, 0, MAXD, 0), o: int(it.o, 0, 999, 0), c: it.c === 1 ? 1 : 0, tm: int(it.tm, -1, 1439, -1),
        s: stOk(it.s) ? it.s : "", p: pJoin(pList(it.p)), a: int(it.a, 0, 9999999, 0) });
    }
    for (const x of Array.isArray(v.f) ? v.f : []) if (x && RE_ID.test(x.id || "") && !o.f.some(y => y.id === x.id) && o.f.length < MAXF) o.f.push({ id: x.id, d: int(x.d, 1, MAXD, 1), len: int(x.len, 0, 3, 1), x: x.x ? 1 : 0 });
    for (const x of Array.isArray(v.m) ? v.m : []) {
      if (!x || !RE_ID.test(x.id || "") || o.m.some(y => y.id === x.id) || (x.k && !RE_KEY.test(x.k))) continue;
      const t = cleanText(x.t, TLEN).t;
      if (t) o.m.push({ id: x.id, k: x.k || "", t });
    }
    for (const id of Array.isArray(v.xm) ? v.xm : []) if (RE_ID.test(id || "") && !o.xm.includes(id)) o.xm.push(id);
    o.xm = o.xm.slice(-200);
    o.m = o.m.filter(x => !o.xm.includes(x.id)).slice(-MAXM);
    for (const x of Array.isArray(v.pr) ? v.pr : []) if (x && RE_ID.test(x.id || "") && RE_KEY.test(x.k || "") && !o.pr.some(y => y.id === x.id)) o.pr.push({ id: x.id, a: x.a === 1 ? 1 : 0, k: x.k, d: int(x.d, 0, MAXD, 0), st: int(x.st, 0, 2, 0), by: /^[A-Z]$/.test(x.by || "") ? x.by : "" });
    o.pr = o.pr.slice(-MAXP);
    for (const x of Array.isArray(v.h) ? v.h : []) if (x && RE_ID.test(x.id || "") && !o.h.some(y => y.id === x.id)) o.h.push({ id: x.id, t: int(x.t, 1, 20, 1), k: RE_KEY.test(x.k || "") ? x.k : "", d: int(x.d, 0, MAXD, 0), x: cleanText(x.x, TLEN).t });
    o.h = o.h.sort((a, b) => num(a.id) - num(b.id)).slice(-MAXH);
    for (const [k, n] of Object.entries(v.g && typeof v.g === "object" ? v.g : {})) if (RE_KEY.test(k)) o.g[k] = int(n, 0, 9999999, 0);
    for (const [l, n] of Object.entries(v.nk && typeof v.nk === "object" ? v.nk : {})) if (/^[A-Z]$/.test(l)) { const t = cleanText(n, NLEN).t; if (t) o.nk[l] = t; }
    return o;
  }
  const num = id => parseInt(String(id).slice(1), 10) || 0;
  function load() { try { return norm(JSON.parse(localStorage.getItem(K) || "null")); } catch (e) { return blank(); } }
  function save(st) {
    try { localStorage.setItem(K, JSON.stringify(norm(st))); } catch (e) {}
    document.dispatchEvent(new CustomEvent("jjc-change"));
  }
  const tick = st => { st.lc = (st.lc || 0) + 1; return st.lc; };
  const stamp = st => ensureMe(st) + tick(st);
  function log(st, t, k, d, x) { st.h.push({ id: stamp(st), t, k: k || "", d: d || 0, x: x || "" }); if (st.h.length > MAXH) st.h = st.h.slice(-MAXH); }

  // ---------- 印 ----------
  function letters(items) { const s = new Set(); (items || []).forEach(it => (it.r || []).forEach(x => s.add(x[0]))); return s; }
  function lettersAll(st) {
    const s = letters(st.items);
    st.m.forEach(x => s.add(x.id[0])); st.h.forEach(x => s.add(x.id[0])); st.pr.forEach(x => s.add(x.id[0]));
    Object.keys(st.nk).forEach(l => s.add(l));
    return s;
  }
  function freeLetter(st, prefer) {
    const used = Array.isArray(st) ? letters(st) : lettersAll(st);
    if (prefer && !used.has(prefer)) return prefer;
    const free = [...LETTERS].filter(l => !used.has(l));   // 無作為（同じリンクを受け取った2人が、同じ「最初の空き」にならないように）
    return free.length ? free[Math.floor(Math.random() * free.length)] : "Z";
  }
  // 最初の印：まだ使われていない文字から無作為（別々に始めた2人・同じリンクを開いた2人が同じ文字になりにくいように）
  function ensureMe(st) { if (!st.me) st.me = freeLetter(st); return st.me; }

  // ---------- 操作（すべて記録に残す） ----------
  const has = k => load().items.some(it => it.k === k);
  function add(k, where) {
    const st = load();
    if (!RE_KEY.test(k)) return { ok: false };
    if (st.items.some(it => it.k === k)) return { ok: true, had: true, n: st.items.length };
    if (st.items.length >= MAXN) return { ok: false, max: true, n: st.items.length };
    const me = ensureMe(st), a = tick(st);
    st.items.push({ k, r: [[me, 0]], d: 0, o: 0, c: 0, tm: -1, s: "", p: "", a });
    delete st.g[k];
    log(st, 1, k);
    save(st);
    sig("cand_add", ({ a: "area", v: "venue", h: "sight", s: "sight", o: "shop", n: "nearby", t: "theme" }[k[0]] || "x") + "-" + (where || "page"));
    return { ok: true, n: st.items.length };
  }
  function remove(k) {
    const st = load();
    if (!st.items.some(it => it.k === k)) return st.items.length;
    st.items = st.items.filter(it => it.k !== k);
    st.g[k] = tick(st);
    log(st, 3, k);
    save(st);
    return st.items.length;
  }
  function react(k, v) {
    const st = load(), it = st.items.find(x => x.k === k);
    if (!it) return;
    const me = ensureMe(st), y = it.r.find(x => x[0] === me);
    if (y) y[1] = y[1] === v ? 0 : v; else if (it.r.length < MAXR) it.r.push([me, v]);
    save(st);
  }
  // 日・順・必ず／行けたら・時刻を変える（前の変更の印を残し、まとめるときに「どちらが新しいか」「両方が別々に変えたか」を見分ける）
  function setPlan(st, k, ch, logIt) {
    const it = st.items.find(x => x.k === k);
    if (!it) return null;
    const before = { d: it.d, c: it.c, tm: it.tm };
    Object.assign(it, ch);
    it.p = pJoin([it.s, ...pList(it.p)]); it.s = stamp(st);
    if (logIt) {
      if (ch.d != null && ch.d !== before.d) log(st, 2, k, ch.d);
      if (ch.c != null && ch.c !== before.c) log(st, 5, k, ch.c);
      if (ch.tm != null && ch.tm !== before.tm) log(st, 11, k, 0, ch.tm >= 0 ? String(ch.tm) : "");
    }
    return it;
  }
  function comment(st, k, text) {
    const c = cleanText(text, TLEN);
    if (!c.t) return c;
    st.m.push({ id: stamp(st), k: k || "", t: c.t });
    if (st.m.length > MAXM) st.m = st.m.slice(-MAXM);
    return c;
  }

  // ---------- まとめる（2人の版） ----------
  // 候補：同じものは1つ。反応は印ごと（自分の印は手元、ほかの人の印は届いた方）。
  // 日・順など：届いた版の「前の変更」が手元の「いまの変更」なら届いた方が新しい → 届いた方。逆なら手元。どちらでもなく別々に変えていたら「食い違い」として返し、本人に選んでもらう。
  // 外した候補（G）：外したあとに足し直したもの（足した時計が新しい）だけ残す。ひとこと・記録・自由時間・提案は番号でつなぐ（消えない）。
  function merge(localIn, incIn) {
    const L = norm(localIn), I = norm(incIn), me = L.me;
    const out = norm(L);
    let nItems = 0, nRx = 0, nM = 0, nPlan = 0;
    const conflicts = [];
    out.lc = Math.max(L.lc, I.lc);
    out.days = Math.max(L.days, I.days);
    for (const [k, n] of Object.entries(I.g)) out.g[k] = Math.max(out.g[k] || 0, n);
    for (const it of I.items) {
      let o = out.items.find(x => x.k === it.k);
      if (!o) {
        if ((out.g[it.k] || 0) >= it.a && out.g[it.k]) continue;   // こちらで外したあとの古い候補
        if (out.items.length >= MAXN) continue;
        out.items.push(JSON.parse(JSON.stringify(it))); nItems++; continue;
      }
      for (const [l, v] of it.r) {
        const y = o.r.find(x => x[0] === l);
        if (!y) { if (o.r.length < MAXR) { o.r.push([l, v]); if (v) nRx++; } }
        else if (l !== me && y[1] !== v) { y[1] = v; if (v) nRx++; }
      }
      o.a = Math.min(o.a || it.a, it.a || o.a);
      if (it.s === o.s) continue;
      const same = it.d === o.d && it.c === o.c && it.tm === o.tm && it.o === o.o;
      if (!it.s) continue;
      const ip = pList(it.p), op = pList(o.p);
      if (op.includes(it.s)) continue;   // 届いたのは、こちらがもう上書きした古い変更
      if (!o.s || ip.includes(o.s)) { Object.assign(o, { d: it.d, o: it.o, c: it.c, tm: it.tm, s: it.s, p: pJoin([...ip, ...op]) }); if (!same) nPlan++; continue; }
      if (same) { const w = num(it.s) > num(o.s); o.p = pJoin([w ? o.s : it.s, ...op, ...ip]); if (w) o.s = it.s; continue; }
      conflicts.push({ k: it.k, mine: { d: o.d, c: o.c, tm: o.tm, by: o.s[0], nk: L.nk[o.s[0]] || "" }, theirs: { d: it.d, o: it.o, c: it.c, tm: it.tm, by: it.s[0], nk: I.nk[it.s[0]] || "", s: it.s, p: ip } });
    }
    out.items = out.items.filter(it => !(out.g[it.k] && out.g[it.k] >= it.a));
    for (const x of I.f) { const y = out.f.find(z => z.id === x.id); if (!y) out.f.push(x); else { if (x.x) y.x = 1; if (y.len === 1 && x.len !== 1) y.len = x.len; } }   // 長さ：手元がまだ最初の「2時間」なら届いた方
    for (const id of I.xm) if (!out.xm.includes(id)) out.xm.push(id);
    out.m = out.m.filter(x => !out.xm.includes(x.id));
    for (const x of I.m) if (!out.m.some(y => y.id === x.id) && !out.xm.includes(x.id)) { out.m.push(x); nM++; }
    out.m.sort((a, b) => num(a.id) - num(b.id)); out.m = out.m.slice(-MAXM);
    for (const x of I.pr) { const y = out.pr.find(z => z.id === x.id); if (!y) out.pr.push(x); else if (!y.st && x.st) { y.st = x.st; y.by = x.by; } }
    for (const x of I.h) if (!out.h.some(y => y.id === x.id)) out.h.push(x);
    out.h.sort((a, b) => num(a.id) - num(b.id)); out.h = out.h.slice(-MAXH);
    const dups = [];   // 同じ印に別の呼び名＝別の2人が同じ文字を使っている。手元の呼び名を残して知らせる
    for (const [l, n] of Object.entries(I.nk)) { if (out.nk[l] && out.nk[l] !== n) dups.push({ l, a: out.nk[l], b: n }); else if (!out.nk[l]) out.nk[l] = n; }
    return { st: out, nItems, nRx, nM, nPlan, conflicts, dups };
  }

  // ---------- リンクの形 ----------
  const b64u = bytes => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64u = s => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function pipe(bytes, Stream, fmt) { const s = new Blob([bytes]).stream().pipeThrough(new Stream(fmt)); return new Uint8Array(await new Response(s).arrayBuffer()); }
  const tmEnc = s => s ? s : "";
  function pack(st) {
    st = norm(st);
    const o = { v: 2, D: st.days, C: st.lc, I: st.items.map(it => [it.k, it.r.map(x => x[0] + x[1]).join(""), it.d, it.o, it.c, it.tm, tmEnc(it.s), tmEnc(it.p), it.a]) };
    if (st.f.length) o.F = st.f.map(x => [x.id, x.d, x.len, x.x]);
    if (st.m.length) o.M = st.m.map(x => [x.id, x.k, x.t]);
    if (st.pr.length) o.P = st.pr.map(x => [x.id, x.a, x.k, x.d, x.st, x.by]);
    if (st.h.length) o.H = st.h.map(x => [x.id, x.t, x.k, x.d, x.x]);
    if (Object.keys(st.g).length) o.G = st.g;
    if (Object.keys(st.nk).length) o.N = st.nk;
    if (st.xm.length) o.X = st.xm;
    return o;
  }
  function unpack(o) {
    if (!o || o.v !== 2 || !Array.isArray(o.I)) throw new Error("bad");
    const rx = s => { const r = []; if (typeof s === "string" && RE_RX.test(s)) for (let i = 0; i < s.length; i += 2) r.push([s[i], +s[i + 1]]); return r; };
    let skip = 0;
    const items = [];
    for (const a of o.I) { if (!Array.isArray(a) || !RE_KEY.test(a[0])) { skip++; continue; } items.push({ k: a[0], r: rx(a[1]), d: a[2], o: a[3], c: a[4], tm: a[5], s: a[6], p: a[7], a: a[8] }); }
    const st = norm({ days: o.D, lc: o.C, items,
      f: (o.F || []).map(a => Array.isArray(a) ? { id: a[0], d: a[1], len: a[2], x: a[3] } : null),
      m: (o.M || []).map(a => Array.isArray(a) ? { id: a[0], k: a[1], t: a[2] } : null),
      pr: (o.P || []).map(a => Array.isArray(a) ? { id: a[0], a: a[1], k: a[2], d: a[3], st: a[4], by: a[5] } : null),
      h: (o.H || []).map(a => Array.isArray(a) ? { id: a[0], t: a[1], k: a[2], d: a[3], x: a[4] } : null), g: o.G, nk: o.N, xm: o.X });
    const big = o.I.length > MAXN;
    return { st, skip, big };
  }
  async function encode(st) {
    const json = new TextEncoder().encode(JSON.stringify(pack(st)));
    if (typeof CompressionStream === "function") { try { return "2." + b64u(await pipe(json, CompressionStream, "deflate-raw")); } catch (e) {} }
    return "2u." + b64u(json);
  }
  // 文字列（# の後ろ・貼られたリンク全体）→ { ok, err: ""|"bad"|"old"|"nozip", big, skip, st }
  async function decode(s) {
    s = String(s || "");
    const h = s.indexOf("#");
    if (h >= 0) s = s.slice(h + 1);
    s = s.trim();
    try { if (/%[0-9a-f]{2}/i.test(s)) s = decodeURIComponent(s); } catch (e) {}
    s = s.replace(/^\s+/, "").replace(/[^A-Za-z0-9.~_-]+$/, "");   // 文の終わりに付いた記号（。」) など）を落とす
    if (!s) return { ok: false, err: "" };
    let big = false;
    if (s.length > MAXLEN) { if (/^1~/.test(s)) { big = true; s = s.slice(0, MAXLEN); s = s.slice(0, Math.max(0, s.lastIndexOf("~"))); } else return { ok: false, err: "big" }; }
    const m = s.match(/^(\d{1,3})(u?)[.~]/);
    if (!m) return { ok: false, err: s.includes("~") || /^[a-z]\./.test(s) ? "bad" : "" };
    if (m[1] === "1") { const r = parseV1(s); if (r.ok) r.big = r.big || big; return r; }
    if (m[1] !== "2") return { ok: false, err: "old" };
    try {
      let bytes = unb64u(s.slice(m[0].length));
      if (!m[2]) {
        if (typeof DecompressionStream !== "function") return { ok: false, err: "nozip" };
        bytes = await pipe(bytes, DecompressionStream, "deflate-raw");
      }
      if (bytes.length > 200000) return { ok: false, err: "big" };
      const r = unpack(JSON.parse(new TextDecoder().decode(bytes)));
      if (!r.st.items.length && !r.st.m.length) return { ok: false, err: "bad" };
      return { ok: true, err: "", big: r.big, skip: r.skip, st: r.st };
    } catch (e) { return { ok: false, err: "bad" }; }
  }
  function parseV1(s) {
    const parts = s.split("~"), raw = [];
    let skip = 0;
    for (const p of parts.slice(1)) {
      if (!p) continue;
      const [k, rx, ...rest] = p.split("_");
      if (!RE_KEY.test(k || "") || rest.length || (rx !== undefined && !RE_RX.test(rx))) { skip++; continue; }
      const r = [];
      if (rx) for (let i = 0; i < rx.length; i += 2) r.push([rx[i], +rx[i + 1]]);
      raw.push({ k, r, a: 0 });
    }
    const big = new Set(raw.map(x => x.k)).size > MAXN;
    const st = norm({ items: raw });
    if (!st.items.length) return { ok: false, err: "bad", skip };
    return { ok: true, err: "", big, skip, st };
  }
  // 中身が同じか（ひとこと・日程・反応まで）。届いたリンクが自分のものかを見分ける
    const same = (a, b) => JSON.stringify(pack(a)) === JSON.stringify(pack(b));
  window.JJC = { load, save, norm, blank, pack, encode, decode, merge, same, letters, lettersAll, freeLetter, ensureMe, has, add, remove, react, setPlan, comment, log, tick, stamp, cleanText, pList, pJoin,
    MAXN, MAXD, TLEN, NLEN, LETTERS, LIST_URL, ROOT, LANG, TX, RE_KEY };

  // ---------- 「＋ 旅に足す」のボタン（2027-01-01 まで「＋ 旅の候補に足す」） ----------
  let toastT = 0;
  function toast(msg, withLink) {
    let el = document.getElementById("jjc-toast");
    if (!el) { el = document.createElement("div"); el.id = "jjc-toast"; el.className = "jjc-toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.innerHTML = "";
    const p = document.createElement("span"); p.textContent = msg; el.appendChild(p);
    if (withLink) { const a = document.createElement("a"); a.href = LIST_URL; a.textContent = TX.see + " →"; el.appendChild(a); }
    el.hidden = false; el.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => { el.classList.remove("on"); el.hidden = true; }, 6000);
  }
  function sync() {
    const st = load(), ks = new Set(st.items.map(it => it.k));
    document.querySelectorAll("button[data-cand]").forEach(b => {
      const on = ks.has(b.dataset.cand), sm = b.classList.contains("cand-s");
      const lab = on ? (sm ? TX.added_s : TX.added) : (sm ? TX.add_s : TX.add);
      if (b.textContent !== lab) b.textContent = lab;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      if (!b.title) b.title = TX.tip;
      b.classList.add("cand-add");
    });
    // 見どころの「回り方に入れる」（.pick）は、旅に足した見どころと同じにする（前は ☆保存 と同じにしていた。save.js）
    document.querySelectorAll("article.hl button[data-cand]").forEach(b => {
      const pk = b.closest("article.hl").querySelector(".pick input"), on = ks.has(b.dataset.cand);
      if (pk && pk.checked !== on) { pk.checked = on; pk.dispatchEvent(new Event("change", { bubbles: true })); }
    });
    document.querySelectorAll("a.cand-see").forEach(a => { a.hidden = !st.items.length; a.textContent = f(TX.see_n, { n: st.items.length }) + " →"; });
  }
  // 項目に「＋ 旅に足す」を1つ（「役に立った・情報が違う」〔save.js の .sv-act〕より前に）
  function addBtn(el, host, k, cw) {
    if (!host || el.querySelector("[data-cand]") || !RE_KEY.test(k)) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "cand-s";
    b.dataset.cand = k; b.dataset.cw = cw;
    const sv = host.querySelector(":scope > .sv-act");
    if (sv) host.insertBefore(b, sv); else host.appendChild(b);
  }
  function mount() {
    if (document.getElementById("cand")) return;   // 候補リストのページは cand-page.js が描く
    const main = document.querySelector("main[data-area-id]");
    if (main && /^[a-z0-9-]{1,40}$/.test(main.dataset.areaId)) {
      const head = main.querySelector(".ahead");
      if (head && !head.querySelector("[data-cand]")) {
        const p = document.createElement("p"); p.className = "cand-row";
        p.innerHTML = `<button type="button" data-cand="a.${main.dataset.areaId}" data-cw="area"></button> <a class="cand-see" href="${LIST_URL}" hidden></a>`;
        const go = head.querySelector(".ahead-go");   // 「〇〇の宿を探す」の行があれば、その横に（build_trip.py の ahead_go）
        const anchor = [".expl", ".intro", ".sub", "h1"].map(q => head.querySelector(q)).find(Boolean);
        if (go) { p.classList.add("cand-in"); go.appendChild(p); }
        else if (anchor) anchor.insertAdjacentElement("afterend", p); else head.appendChild(p);
      }
      const aid = main.dataset.areaId;
      // 見どころ（店の見どころも。2027-01-01 から）・店・周辺の場所
      document.querySelectorAll("article.hl[data-id]").forEach(el => { if (/^[a-z0-9-]{1,24}$/.test(el.dataset.id)) addBtn(el, el.querySelector(".hl-act") || el.querySelector(".hl-b"), `h.${aid}.${el.dataset.id}`, "hl"); });
      document.querySelectorAll("li.shop[data-id]").forEach(el => { if (/^[a-z0-9-]{1,40}$/.test(el.dataset.id)) addBtn(el, el, `o.${aid}.${el.dataset.id}`, "shop"); });
      document.querySelectorAll("#nearby details.nb[id^='nb-']").forEach(el => { const i = el.id.slice(3); if (/^[a-z0-9-]{1,40}$/.test(i)) addBtn(el, el.querySelector(".nb-b"), `n.${aid}.${i}`, "nearby"); });
    }
    const th = (location.pathname.match(/\/theme\/([a-z0-9-]{1,40})\.html$/) || [])[1];   // テーマのページのスポット
    if (th) document.querySelectorAll("details.th-sp[id^='sp-']").forEach(el => { const i = el.id.slice(3); if (/^[a-z0-9-]{1,40}$/.test(i)) addBtn(el, el.querySelector(".nb-b"), `t.${th}.${i}`, "theme"); });
    sync();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("button[data-cand]");
    if (!b || document.getElementById("cand")) return;
    e.preventDefault();
    const k = b.dataset.cand;
    if (has(k)) { remove(k); toast(TX.rm, load().items.length > 0); }
    else { const r = add(k, b.dataset.cw); if (r.max) toast(f(TX.max, { n: MAXN }), true); else if (r.ok) toast(f(TX.toast, { n: r.n }), true); }
    sync();
  });
  document.addEventListener("jjc-change", sync);
  addEventListener("storage", e => { if (e.key === K) sync(); });
  let pend = false;
  const mo = new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; sync(); }); });
  // 2027-01-01 オーナーの決定：「保存」と「＋ 旅の候補に足す」を「＋ 旅に足す」の1つに（足した所は候補リストへ）。
  // 前に ☆保存 した所（jj_trip_v1）を、1回だけ候補にも入れる（旅のメモからは消さない。なくならない）。
  // jj_cand_mig1：エリア・見どころ（その4）。jj_cand_mig2：店・周辺・テーマのスポット（その5。その4のあいだに旅のメモへ入ったものも）。
  // その4を済ませた端末では、エリア・見どころをもう一度入れない（候補から外したものが戻らないように）
  function candKeyOf(tk) {
    const m = String(tk || "").match(/^(?:([a-z0-9-]{1,40})_(?:(a)|h-([a-z0-9-]{1,24})|s-([a-z0-9-]{1,40})|n-([a-z0-9-]{1,40}))|t-([a-z0-9-]{1,40})_p-([a-z0-9-]{1,40}))$/);
    if (!m) return null;
    const k = m[2] ? `a.${m[1]}` : m[3] ? `h.${m[1]}.${m[3]}` : m[4] ? `o.${m[1]}.${m[4]}` : m[5] ? `n.${m[1]}.${m[5]}` : `t.${m[6]}.${m[7]}`;
    return RE_KEY.test(k) ? { k, old: !!(m[2] || m[3]) } : null;
  }
  function migrate() {
    try {
      const m1 = !!localStorage.getItem("jj_cand_mig1");
      if (m1 && localStorage.getItem("jj_cand_mig2")) return;
      const tv = JSON.parse(localStorage.getItem("jj_trip_v1") || "null");
      const xs = Object.values((tv && tv.items) || {}).sort((a, b) => (a.at || 0) - (b.at || 0));
      let st = null, n = 0;
      for (const x of xs) {
        const c = candKeyOf(x && x.k);
        if (!c || (m1 && c.old)) continue;
        st = st || load();
        if (st.items.some(it => it.k === c.k) || st.items.length >= MAXN) continue;
        const me = ensureMe(st);
        st.items.push({ k: c.k, r: [[me, 0]], d: 0, o: 0, c: 0, tm: -1, s: "", p: "", a: tick(st) });
        log(st, 1, c.k); n++;
      }
      if (n) save(st);
      localStorage.setItem("jj_cand_mig1", "1"); localStorage.setItem("jj_cand_mig2", "1");
    } catch (e) {}
  }
  migrate();
  const start = () => { mount(); mo.observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
