window.JJ_AUD={"apps":{"ja":["google","apple"],"en":["google","apple"],"ko":["google","apple"],"zh-Hant":["google","apple"],"zh-Hans":["google","apple","amap","baidu"]},"maps":{"naver":{"url":"https://search.naver.com/search.naver?query={q}","needs":"name","label":{"ko":"NAVER","en":"NAVER","ja":"NAVER","zh-Hant":"NAVER","zh-Hans":"NAVER"}},"amap":{"url":"https://uri.amap.com/marker?position={lon},{lat}&name={name}&coordinate=gaode&callnative=1&src=jimotojapan","needs":"ll","label":{"zh-Hans":"高德地图","zh-Hant":"高德地圖","en":"Amap","ja":"高徳地図","ko":"가오더 지도"}},"baidu":{"url":"https://api.map.baidu.com/marker?location={lat},{lon}&title={name}&content={name}&output=html&coord_type=wgs84&src=webapp.jimotojapan.web","needs":"ll","label":{"zh-Hans":"百度地图","zh-Hant":"百度地圖","en":"Baidu Maps","ja":"百度地図","ko":"바이두 지도"}},"apple":{"url":"https://maps.apple.com/?ll={lat},{lon}&q={name}","needs":"ll","label":{"en":"Apple Maps","ja":"Apple マップ","ko":"Apple 지도","zh-Hant":"Apple 地圖","zh-Hans":"Apple 地图"}}}};
/* Jimoto Japan：どの国の人にも使えるようにする小さな仕組み（scripts/china_ready.py が全ページに入れる。外部への送信なし）
   1. 地図アプリを選ぶ：Google マップのリンクを、Apple マップ・高徳地図（簡体字の利用者・座標のある場所）でも開ける。
      中国本土では Google マップが開けないため。選んだアプリはこの端末だけに覚える（localStorage jj_map）。
   2. 言語の案内：ブラウザの言語のページがあれば上に1行で案内する（勝手に移動しない）。選んだ言語を覚える（jj_lang）。
   3. 訳のないページ：選んだ言語の版がなければ、英語（または日本語）で表示していることを1行で知らせる。 */
(() => {
  "use strict";
  const LS = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const S = {
    ja: { map: "地図アプリ", pick: "どの地図アプリで開きますか？", keep: "次からはこのアプリで開く", g: "Google マップ", a: "Apple マップ", m: "高徳地図",
          aNote: "iPhone・中国本土でも使えます", mNote: "中国のアプリ（座標のある場所だけ）", gNote: "中国本土の SIM では開けないことがあります", close: "閉じる",
          sug: "このページは日本語でも読めます。", sugGo: "日本語で見る", none: "", home: "", dismiss: "閉じる" },
    en: { map: "Map app", pick: "Open this place in which map app?", keep: "Always use this app", g: "Google Maps", a: "Apple Maps", m: "Amap (高德地图)",
          aNote: "Works on iPhone, also in mainland China", mNote: "Chinese app; places with coordinates only", gNote: "May not open on a mainland China SIM", close: "Close",
          sug: "This page is also available in English.", sugGo: "Read in English", none: "", home: "", dismiss: "Close" },
    "zh-Hant": { map: "地圖 App", pick: "要用哪個地圖 App 開啟？", keep: "之後都用這個 App 開啟", g: "Google 地圖", a: "Apple 地圖", m: "高德地圖",
          aNote: "iPhone 可用，中國大陸也能開啟", mNote: "中國的 App（僅限有座標的地點）", gNote: "使用中國大陸手機卡時可能無法開啟", close: "關閉",
          sug: "本頁有繁體中文版。", sugGo: "改用繁體中文", sugHome: "東京、大阪、京都的主要地區與緊急求助等頁面提供繁體中文版。", sugHomeGo: "前往繁體中文首頁",
          none: "本頁尚未提供繁體中文版，以下為英文內容。", noneJa: "本頁尚未提供繁體中文版。", home: "繁體中文首頁", en: "英文版", dismiss: "關閉" },
    "zh-Hans": { map: "地图 App", pick: "用哪个地图 App 打开？", keep: "以后都用这个 App 打开", g: "Google 地图", a: "Apple 地图", m: "高德地图",
          aNote: "iPhone 可用，在中国大陆也能打开", mNote: "中国常用（仅限有坐标的地点）", gNote: "使用中国大陆手机卡时可能打不开", close: "关闭",
          sug: "本页有简体中文版。", sugGo: "切换到简体中文", sugHome: "东京、大阪、京都的主要区域和紧急求助等页面有简体中文版。", sugHomeGo: "前往简体中文首页",
          none: "本页暂无简体中文版，以下为英文内容。", noneJa: "本页暂无简体中文版。", home: "简体中文首页", en: "英文版", dismiss: "关闭" },
    ko: { map: "지도 앱", pick: "어느 지도 앱으로 열까요?", keep: "다음부터 이 앱으로 열기", g: "Google 지도", a: "Apple 지도", m: "가오더 지도(高德地图)",
          aNote: "iPhone에서 사용, 중국 본토에서도 열림", mNote: "중국 앱(좌표가 있는 장소만)", gNote: "중국 본토 유심으로는 열리지 않을 수 있음", close: "닫기",
          sug: "이 페이지는 한국어로도 볼 수 있습니다.", sugGo: "한국어로 보기", sugHome: "도쿄·오사카·교토의 주요 지역과 긴급 상황 안내 등은 한국어로 볼 수 있습니다.", sugHomeGo: "한국어 홈으로",
          none: "이 페이지는 아직 한국어판이 없어 영어로 보여 드립니다.", noneJa: "이 페이지는 아직 한국어판이 없습니다.", home: "한국어 홈", en: "영어판", dismiss: "닫기" },
  };
  const DIRS = { ja: "", en: "en/", "zh-Hant": "zh-hant/", "zh-Hans": "zh-hans/", ko: "ko/" };
  const CORE = ["zh-Hant", "zh-Hans", "ko"];
  const pageLang = (document.documentElement.lang || "en").replace(/^zh-hant$/i, "zh-Hant").replace(/^zh-hans$/i, "zh-Hans");
  const T = S[pageLang] || S.en;
  const me = document.currentScript && document.currentScript.src;
  const root = me ? me.replace(/world\.js(\?.*)?$/, "") : "/";

  // ---------- 1. 地図アプリ ----------
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);
  const navLangs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).map(x => String(x));
  const zhHans = pageLang === "zh-Hans" || /^zh(-(cn|sg|hans))?$/i.test(navLangs[0] || "") || /^zh-hans/i.test(navLangs[0] || "");
  const LL = /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/;

  // WGS-84 → GCJ-02（中国の地図の座標）。中国本土の外（日本を含む）では変換しない決まりなので、日本の座標はそのまま。
  const outOfChina = (lat, lon) => lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271
    || lon > 128.5 || (lon > 122.9 && lat < 31)                      // 日本（九州・沖縄・八重山を含む）。四角の範囲だけだと大阪や九州まで変換されてしまう
    || (lat > 21.8 && lat < 25.4 && lon > 119.3 && lon < 122.1);     // 台湾も変換しない
  const gcj = (lat, lon) => {
    if (outOfChina(lat, lon)) return [lat, lon];
    const a = 6378245.0, ee = 0.00669342162296594323, x = lon - 105.0, y = lat - 35.0;
    let dLat = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    dLat += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3 + (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3 + (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
    let dLon = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    dLon += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3 + (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3 + (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
    const rad = lat / 180 * Math.PI; let m = Math.sin(rad); m = 1 - ee * m * m; const sm = Math.sqrt(m);
    return [lat + (dLat * 180) / ((a * (1 - ee)) / (m * sm) * Math.PI), lon + (dLon * 180) / (a / sm * Math.cos(rad) * Math.PI)];
  };

  const parseG = href => {
    let u; try { u = new URL(href); } catch (e) { return null; }
    if (!/(^|\.)google\.[a-z.]+$/.test(u.hostname) || !u.pathname.startsWith("/maps")) return null;
    const p = u.searchParams;
    if (p.get("map_action")) return null;   // ストリートビューなどは Google だけ
    if (u.pathname.startsWith("/maps/search") && p.get("query")) return { kind: "q", q: p.get("query") };
    if (u.pathname.startsWith("/maps/dir") && p.get("destination")) {
      return { kind: "dir", from: p.get("origin") || "", to: p.get("destination"), mode: p.get("travelmode") || "transit" };
    }
    return null;
  };
  const appleUrl = g => {
    if (g.kind === "q") {
      const m = g.q.match(LL);
      return m ? `https://maps.apple.com/?ll=${m[1]},${m[2]}&q=${encodeURIComponent(m[1] + "," + m[2])}` : `https://maps.apple.com/?q=${encodeURIComponent(g.q)}`;
    }
    const flg = { driving: "d", walking: "w", transit: "r" }[g.mode] || "r";
    return `https://maps.apple.com/?${g.from ? "saddr=" + encodeURIComponent(g.from) + "&" : ""}daddr=${encodeURIComponent(g.to)}&dirflg=${flg}`;
  };
  const amapPt = s => { const m = String(s || "").match(LL); if (!m) return null; const [la, lo] = gcj(+m[1], +m[2]); return `${lo.toFixed(6)},${la.toFixed(6)}`; };
  const amapUrl = g => {   // 高徳地図の URI（座標は 経度,緯度 の順。coordinate=gaode＝GCJ-02。日本では WGS-84 と同じ値）
    if (g.kind === "q") { const p = amapPt(g.q); return p ? `https://uri.amap.com/marker?position=${p}${CUR_NAME ? "&name=" + encodeURIComponent(CUR_NAME) : ""}&coordinate=gaode&callnative=1&src=jimotojapan` : null; }
    const t = amapPt(g.to); if (!t) return null; const f = amapPt(g.from);
    const mode = { driving: "car", walking: "walk", transit: "bus" }[g.mode] || "bus";
    return `https://uri.amap.com/navigation?${f ? "from=" + f + "&" : ""}to=${t}&mode=${mode}&coordinate=gaode&callnative=1&src=jimotojapan`;
  };
  // 言語ごとに出すアプリ（window.JJ_AUD：scripts/china_ready.py が data/design/audience_services.json から先頭に入れる）。
  // 无ければ今までどおり Google・Apple（简体の人は高徳も）。座標のない場所で開けないアプリは出さない。
  const AUD = window.JJ_AUD || null;
  let CUR_NAME = "";   // 押したリンクの近くの名前（店・見どころの行の太字・見出し。無ければページの見出し）
  const nameNear = a => { const box = a.closest("li,article,tr,.card,details"); const b = box && box.querySelector("b,h3,h4,strong");
    return ((b && b.textContent) || (document.querySelector("h1") || {}).textContent || "").replace(/\s+/g, " ").trim().slice(0, 60); };
  const ptName = g => g && g.kind === "q" && !LL.test(g.q) ? g.q : "";
  const extraUrl = (k, g) => {   // 百度など：座標が要るもの（audience_services.json の maps.<k>.url の形）
    const M = AUD && AUD.maps[k]; if (!M || !g) return "";
    const m = String(g.kind === "q" ? g.q : g.to).match(LL); if (M.needs === "ll" && !m) return "";
    return M.url.replace("{lat}", m ? m[1] : "").replace("{lon}", m ? m[2] : "").replace("{q}", encodeURIComponent(ptName(g)))
      .replace("{name}", encodeURIComponent(ptName(g) || CUR_NAME));
  };
  const labelOf = k => { const M = AUD && AUD.maps[k]; return M ? (M.label[pageLang] || M.label.en || k) : k; };
  const NOTE = { baidu: { "zh-Hans": "中国常用（仅限有坐标的地点）", "zh-Hant": "中國的 App（僅限有座標的地點）" } };
  const apps = g => {
    let list = AUD && AUD.apps[pageLang] ? AUD.apps[pageLang].slice() : ["google", "apple"];
    if ((zhHans || LS.get("jj_map") === "amap") && !list.includes("amap")) list.push("amap");
    if (!list.includes("google")) list.unshift("google");
    return list.map(k => k === "google" ? ["google", T.g, T.gNote, null] : k === "apple" ? ["apple", T.a, T.aNote, g ? appleUrl(g) : ""]
      : k === "amap" ? ["amap", T.m, T.mNote, g ? amapUrl(g) : ""]
      : [k, labelOf(k), (NOTE[k] || {})[pageLang] || T.mNote, g ? extraUrl(k, g) : ""]).filter(x => !g || x[0] === "google" || x[3]);
  };

  const css = `.jw-sheet{position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.35)}
.jw-box{background:#fff;color:#1b1f1d;width:100%;max-width:480px;border-radius:16px 16px 0 0;padding:16px 16px 20px;box-shadow:0 -4px 20px rgba(0,0,0,.2);font-size:16px}
.jw-box h2{font-size:17px;margin:0 0 12px}.jw-box a.jw-app,.jw-box button.jw-app{display:flex;flex-direction:column;align-items:flex-start;width:100%;min-height:52px;margin:0 0 8px;padding:10px 14px;border:1px solid #cfd8d4;border-radius:12px;background:#f6f8f7;color:inherit;text-decoration:none;font:inherit;text-align:left;cursor:pointer}
.jw-app b{font-size:16px}.jw-app small{color:#53605a;font-size:13px}.jw-app[aria-current=true]{border-color:#0e7c86;background:#e8f4f5}
.jw-keep{display:flex;gap:8px;align-items:center;min-height:44px;font-size:14px}.jw-keep input{width:20px;height:20px}
.jw-x{width:100%;min-height:44px;border:0;background:none;color:#0e7c86;font:inherit;cursor:pointer}
.jw-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;padding:8px 12px;background:#fff7e0;border-bottom:1px solid #ecd9a0;font-size:15px;line-height:1.5}
.jw-bar a.jw-go{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:#0e5f68;color:#fff;font-weight:700;text-decoration:none}
.jw-bar a.jw-l{display:inline-flex;align-items:center;min-height:44px;color:#0e5f68;font-weight:700}
.jw-bar button{min-width:44px;min-height:44px;border:0;background:none;font-size:20px;color:#53605a;cursor:pointer}
.jw-mapset{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-left:8px;padding:0 10px;border:1px solid currentColor;border-radius:999px;background:none;color:inherit;font:inherit;font-size:14px;cursor:pointer;opacity:.9}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sheet = (g, href) => {
    const cur = LS.get("jj_map") || "google";
    const d = document.createElement("div");
    d.className = "jw-sheet"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", T.pick);
    d.innerHTML = `<div class="jw-box"><h2>${esc(g ? T.pick : T.map)}</h2>` + apps(g).map(([k, n, note, url]) => g
      ? `<a class="jw-app" data-app="${k}" href="${esc(k === "google" ? href : url)}" target="_blank" rel="noopener nofollow"${k === cur ? ' aria-current="true"' : ""}><b>${esc(n)}</b><small>${esc(note)}</small></a>`
      : `<button type="button" class="jw-app" data-app="${k}"${k === cur ? ' aria-current="true"' : ""}><b>${esc(n)}</b><small>${esc(note)}</small></button>`).join("")
      + (g ? `<label class="jw-keep"><input type="checkbox" checked> ${esc(T.keep)}</label>` : "") + `<button type="button" class="jw-x">${esc(T.close)}</button></div>`;
    const close = () => { d.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    d.addEventListener("click", e => {
      if (e.target === d || e.target.closest(".jw-x")) { close(); return; }
      const b = e.target.closest(".jw-app"); if (!b) return;
      const keep = d.querySelector(".jw-keep input");
      if (!g || (keep && keep.checked)) { LS.set("jj_map", b.dataset.app); updateSet(); }
      if (window.goatcounter && goatcounter.count) goatcounter.count({ path: "/hotel-total/ev/mapapp/" + b.dataset.app, event: true });
      setTimeout(close, 50);
    });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(d);
    const f = d.querySelector(".jw-app"); f && f.focus();
  };

  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href*="google."]');
    if (!a || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || a.closest(".jw-sheet")) return;
    const g = parseG(a.href); if (!g) return;
    CUR_NAME = nameNear(a);
    const pref = LS.get("jj_map");
    if (pref && pref !== "google") {
      const url = pref === "amap" ? amapUrl(g) : pref === "apple" ? appleUrl(g) : extraUrl(pref, g);
      if (url) { e.preventDefault(); window.open(url, "_blank", "noopener"); return; }
      e.preventDefault(); sheet(g, a.href); return;   // 高徳地図で開けない（座標がない）場所は、もう一度選んでもらう
    }
    if (!pref && (isApple || zhHans)) { e.preventDefault(); sheet(g, a.href); }
  }, true);

  // フッターに「地図アプリ：Google マップ」のボタン（いつでも変えられる）
  let setBtn = null;
  const updateSet = () => { if (!setBtn) return; const k = LS.get("jj_map") || "google"; setBtn.textContent = `${T.map}: ${({ google: T.g, apple: T.a, amap: T.m })[k] || (AUD && AUD.maps[k] ? labelOf(k) : T.g)}`; };
  const fl = document.querySelector(".ft .flang");
  if (fl && document.querySelector('a[href*="google.com/maps"]') !== undefined) {
    setBtn = document.createElement("button"); setBtn.type = "button"; setBtn.className = "jw-mapset";
    setBtn.addEventListener("click", () => sheet(null, "")); fl.appendChild(setBtn); updateSet();
  }

  // ---------- 2・3. 言語 ----------
  const langOf = x => /^zh-(tw|hk|mo|hant)/i.test(x) ? "zh-Hant" : /^zh/i.test(x) ? "zh-Hans" : /^ko/i.test(x) ? "ko" : /^ja/i.test(x) ? "ja" : /^en/i.test(x) ? "en" : "";
  // 言語のメニューのリンク（同じページの各言語版。版がなければ data-fb＝その言語の入口）
  const links = {};
  document.querySelectorAll("details.lang a[hreflang]").forEach(a => { links[a.getAttribute("hreflang")] = { href: a.getAttribute("href"), fb: !!a.dataset.fb }; });
  document.querySelectorAll("details.lang a[hreflang], .flang a[hreflang]").forEach(a => a.addEventListener("click", () => {
    LS.set("jj_lang", a.getAttribute("hreflang"));
    // 同じページの別の言語版へ行くときは、入れた条件（?d=…&step=r など。エリアの番号は言語に依存しない）を引き継ぐ。
    // 2026-12-31 利用者の役の点検：宿探しの結果から言語を変えると、質問1からやり直しになっていた
    if (!a.dataset.fb && location.search && !/[?#]/.test(a.getAttribute("href") || "")) a.setAttribute("href", a.getAttribute("href") + location.search);
  }));
  const has = L => links[L] && !links[L].fb;
  const home = L => (links[L] && links[L].href) || root + (DIRS[L] || "") + "index.html";
  if (CORE.includes(pageLang) && !LS.get("jj_lang")) LS.set("jj_lang", pageLang);   // 中国語・韓国語のページを開いた人は、その言語を選んだものとして覚える
  const chosen = LS.get("jj_lang");
  const bar = html => {
    const b = document.createElement("div"); b.className = "jw-bar"; b.setAttribute("role", "note"); b.innerHTML = html;
    const hdr = document.querySelector("header.bar"); (hdr && hdr.parentNode ? hdr.parentNode.insertBefore(b, hdr.nextSibling) : document.body.prepend(b));
    b.querySelectorAll("a").forEach(a => a.addEventListener("click", () => a.dataset.l && LS.set("jj_lang", a.dataset.l)));
    const x = b.querySelector("button"); x && x.addEventListener("click", () => { b.remove(); LS.set("jj_lang_x", "1"); });
  };
  if (chosen && chosen !== pageLang && CORE.includes(chosen) && !has(chosen)) {
    // 選んだ言語の版がないページ：1行で知らせる（英語のページ → 英語で表示中、日本語のページ → 英語版へのリンクも）
    const C = S[chosen];
    const enLink = pageLang === "ja" && has("en") ? ` <a class="jw-l" href="${esc(links.en.href)}" data-l="">${esc(C.en)} →</a>` : "";
    bar(`<span lang="${chosen}">${esc(pageLang === "en" ? C.none : C.noneJa)}</span>${enLink} <a class="jw-l" lang="${chosen}" href="${esc(home(chosen))}" data-l="${chosen}">${esc(C.home)} →</a>`);
  } else if (!chosen && !LS.get("jj_lang_x")) {
    const want = navLangs.map(langOf).find(Boolean);
    if (want && want !== pageLang && links[want]) {
      const C = S[want], same = has(want);
      if (same || CORE.includes(want)) {
        bar(`<span lang="${want}">${esc(same ? C.sug : C.sugHome)}</span><a class="jw-go" lang="${want}" href="${esc(links[want].href)}" data-l="${want}">${esc(same ? C.sugGo : C.sugHomeGo)}</a>`
          + `<button type="button" aria-label="${esc(C.dismiss)}">×</button>`);
      }
    }
  }
})();
