// 旅の人の条件（だれと・年代・住んでいる地域・好きなこと）。scripts/build_pages.py が各サイトに配る。手で直すのは data/design/profile.js
// 保存するのはこの端末の localStorage だけ。送るのは「だれと_年代_地域」の大まかな組み合わせを、1回の訪問につき1回、匿名の件数として（signal）。
// 使い方：PROFILE.get() で読む。変わると document に "profilechange" が届く。ページは並べ替え・強調だけに使い、何も隠さない。
const PROFILE = (() => {
  const KEY = "jtt_profile_v1";
  const LG = document.documentElement.lang || "en";   // 韓国語・繁體・简体の版（trip_cjk.py の宿探し）もその言語で
  const L = LG.startsWith("ja") ? "ja" : LG.startsWith("ko") ? "ko" : /^zh-(hans|cn|sg)/i.test(LG) ? "zhs" : LG.startsWith("zh") ? "zht" : "en";
  const TX = {
    ja: { open: "旅の条件", title: "旅の条件", party: "同行者", kids: "子どもの年齢", age: "主な旅行者の年代", region: "住んでいる国・地域", interests: "興味のあること", needs: "移動で気をつけたいこと",
      save: "保存", clear: "消す", note: "この端末にだけ保存します。条件に合わせて表示の順番を変えます。", set: "条件：",
      p: { solo: "ひとり", couple: "ふたり", friends: "友人と", family: "家族（子ども連れ）", seniors: "高齢の家族と", business: "仕事で" },
      k: { baby: "赤ちゃん", u6: "6歳未満", "6to12": "6〜12歳" }, a: { "18-29": "18〜29歳", "30-49": "30〜49歳", "50-64": "50〜64歳", "65+": "65歳以上" },
      i: { food: "食べ歩き", shopping: "買い物", nightlife: "夜遊び", history: "歴史・文化", nature: "自然", onsen: "温泉", anime: "アニメ・ポップカルチャー", theme: "テーマパーク" }, n: { step: "段差を避けたい（車いす・ベビーカー）", car: "車で回りたい" } },
    en: { open: "Your trip", title: "Your trip", party: "Traveling as", kids: "Kids' ages", age: "Main traveler's age", region: "Home country / region", interests: "Interests", needs: "Getting around",
      save: "Save", clear: "Clear", note: "Saved on this device only. Used to put the most relevant information first.", set: "Trip: ",
      p: { solo: "Solo", couple: "Couple", friends: "Friends", family: "Family with kids", seniors: "With seniors", business: "Business" },
      k: { baby: "Baby", u6: "Under 6", "6to12": "6–12" }, a: { "18-29": "18–29", "30-49": "30–49", "50-64": "50–64", "65+": "65+" },
      i: { food: "Food", shopping: "Shopping", nightlife: "Nightlife", history: "History & culture", nature: "Nature", onsen: "Onsen", anime: "Anime & pop culture", theme: "Theme parks" }, n: { step: "Avoid steps (wheelchair / stroller)", car: "Prefer to drive" } },
    ko: { open: "여행 조건", title: "여행 조건", party: "누구와", kids: "아이 나이", age: "주 여행자의 나이대", region: "사는 나라·지역", interests: "관심사", needs: "이동할 때 신경 쓸 점",
      save: "저장", clear: "지우기", note: "이 기기에만 저장됩니다. 조건에 맞춰 보여 주는 순서를 바꿉니다.", set: "조건: ", sh: "조건",
      p: { solo: "혼자", couple: "둘이서", friends: "친구와", family: "가족（아이 동반）", seniors: "나이 든 가족과", business: "출장" },
      k: { baby: "아기", u6: "6세 미만", "6to12": "6〜12세" }, a: { "18-29": "18〜29세", "30-49": "30〜49세", "50-64": "50〜64세", "65+": "65세 이상" },
      i: { food: "먹거리", shopping: "쇼핑", nightlife: "밤 문화", history: "역사·문화", nature: "자연", onsen: "온천", anime: "애니메이션·대중문화", theme: "테마파크" }, n: { step: "계단을 피하고 싶음（휠체어·유모차）", car: "차로 다니고 싶음" } },
    zht: { open: "旅行條件", title: "旅行條件", party: "同行者", kids: "孩子年齡", age: "主要旅客的年齡層", region: "居住的國家／地區", interests: "感興趣的事", needs: "移動時要注意的事",
      save: "儲存", clear: "清除", note: "只儲存在這台裝置上。會依條件調整顯示順序。", set: "條件：", sh: "條件",
      p: { solo: "一個人", couple: "兩個人", friends: "和朋友", family: "家庭（帶孩子）", seniors: "和年長家人", business: "出差" },
      k: { baby: "嬰兒", u6: "未滿 6 歲", "6to12": "6〜12 歲" }, a: { "18-29": "18〜29 歲", "30-49": "30〜49 歲", "50-64": "50〜64 歲", "65+": "65 歲以上" },
      i: { food: "美食", shopping: "購物", nightlife: "夜生活", history: "歷史・文化", nature: "自然", onsen: "溫泉", anime: "動漫・流行文化", theme: "主題樂園" }, n: { step: "想避開階梯（輪椅・嬰兒車）", car: "想自駕" } },
    zhs: { open: "旅行条件", title: "旅行条件", party: "同行者", kids: "孩子年龄", age: "主要游客的年龄段", region: "居住的国家／地区", interests: "感兴趣的事", needs: "出行时要注意的事",
      save: "保存", clear: "清除", note: "只保存在这台设备上。会按条件调整显示顺序。", set: "条件：", sh: "条件",
      p: { solo: "一个人", couple: "两个人", friends: "和朋友", family: "家庭（带孩子）", seniors: "和年长家人", business: "出差" },
      k: { baby: "婴儿", u6: "未满 6 岁", "6to12": "6〜12 岁" }, a: { "18-29": "18〜29 岁", "30-49": "30〜49 岁", "50-64": "50〜64 岁", "65+": "65 岁以上" },
      i: { food: "美食", shopping: "购物", nightlife: "夜生活", history: "历史・文化", nature: "自然", onsen: "温泉", anime: "动漫・流行文化", theme: "主题乐园" }, n: { step: "想避开台阶（轮椅・婴儿车）", car: "想自驾" } } }[L];
  // 国・地域の名前（韓国語・繁體・简体）。観光庁の調査の分け方のまま（vp.js の PROFILE_REGIONS の slug）
  const RN = { ko: { "south-korea": "한국", taiwan: "대만", "hong-kong": "홍콩", china: "중국", thailand: "태국", singapore: "싱가포르", malaysia: "말레이시아", indonesia: "인도네시아", philippines: "필리핀", vietnam: "베트남", india: "인도", "united-kingdom": "영국", germany: "독일", france: "프랑스", italy: "이탈리아", spain: "스페인", russia: "러시아", "united-states": "미국", canada: "캐나다", australia: "호주", other: "기타" },
    zht: { "south-korea": "韓國", taiwan: "台灣", "hong-kong": "香港", china: "中國大陸", thailand: "泰國", singapore: "新加坡", malaysia: "馬來西亞", indonesia: "印尼", philippines: "菲律賓", vietnam: "越南", india: "印度", "united-kingdom": "英國", germany: "德國", france: "法國", italy: "義大利", spain: "西班牙", russia: "俄羅斯", "united-states": "美國", canada: "加拿大", australia: "澳洲", other: "其他" },
    zhs: { "south-korea": "韩国", taiwan: "台湾", "hong-kong": "香港", china: "中国大陆", thailand: "泰国", singapore: "新加坡", malaysia: "马来西亚", indonesia: "印度尼西亚", philippines: "菲律宾", vietnam: "越南", india: "印度", "united-kingdom": "英国", germany: "德国", france: "法国", italy: "意大利", spain: "西班牙", russia: "俄罗斯", "united-states": "美国", canada: "加拿大", australia: "澳大利亚", other: "其他" } }[L];
  // 地域の一覧（visitor_profiles.json の分類があればページが PROFILE_REGIONS で差し替える）
  const REG = (typeof PROFILE_REGIONS !== "undefined" && PROFILE_REGIONS) || [
    ["kr", "Korea"], ["tw", "Taiwan"], ["cn", "China"], ["hk", "Hong Kong"], ["us", "USA"], ["th", "Thailand"], ["au", "Australia"], ["ph", "Philippines"],
    ["sg", "Singapore"], ["vn", "Vietnam"], ["ca", "Canada"], ["id", "Indonesia"], ["my", "Malaysia"], ["uk", "UK"], ["fr", "France"], ["de", "Germany"], ["other", "Other"]];
  const regName = (k, v) => (RN && RN[k]) || v;
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const put = p => {
    try { p ? localStorage.setItem(KEY, JSON.stringify(p)) : localStorage.removeItem(KEY); } catch (e) {}
    document.dispatchEvent(new CustomEvent("profilechange", { detail: p }));
    if (p && typeof signal === "function") {
      try { if (!sessionStorage.getItem(KEY + "_sent")) { sessionStorage.setItem(KEY + "_sent", 1); signal("profile", [p.party || "na", p.age || "na", p.region || "na"].join("_")); } } catch (e) {}
    }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const chips = (name, obj, multi, cur) => `<div class="pf-g" data-n="${name}" data-m="${multi ? 1 : 0}">` +
    Object.entries(obj).map(([k, v]) => `<button type="button" data-v="${k}" class="chip${(multi ? (cur || []).includes(k) : cur === k) ? " on" : ""}">${esc(v)}</button>`).join("") + "</div>";
  function label(p) {
    if (!p || !p.party) return TX.open;
    return TX.p[p.party] + (p.age ? " · " + TX.a[p.age] : "");
  }
  function open() {
    const p = get() || {};
    let d = document.getElementById("pfdlg");
    if (!d) { d = document.createElement("dialog"); d.id = "pfdlg"; d.className = "pf"; document.body.appendChild(d); }
    d.innerHTML = `<form method="dialog"><h2>${esc(TX.title)}</h2>
<p class="pl">${esc(TX.party)}</p>${chips("party", TX.p, false, p.party)}
<div class="pf-kids"${p.party === "family" ? "" : " hidden"}><p class="pl">${esc(TX.kids)}</p>${chips("kids", TX.k, true, p.kids)}</div>
<p class="pl">${esc(TX.age)}</p>${chips("age", TX.a, false, p.age)}
<p class="pl">${esc(TX.region)}</p><select name="region"><option value="">—</option>${REG.map(([k, v]) => `<option value="${k}"${p.region === k ? " selected" : ""}>${esc(regName(k, v))}</option>`).join("")}</select>
<p class="pl">${esc(TX.interests)}</p>${chips("interests", TX.i, true, p.interests)}
<p class="pl">${esc(TX.needs)}</p>${chips("needs", TX.n, true, p.needs)}
<p class="fine">${esc(TX.note)}</p>
<div class="pf-act"><button class="btn" value="save">${esc(TX.save)}</button> <button class="btn ghost" value="clear">${esc(TX.clear)}</button></div></form>`;
    d.querySelectorAll(".pf-g").forEach(g => g.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (g.dataset.m === "1") b.classList.toggle("on"); else g.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b && !x.classList.contains("on")));
      if (g.dataset.n === "party") d.querySelector(".pf-kids").hidden = !g.querySelector('[data-v="family"].on');
    }));
    // 地域を選んで、好きなことがまだ空なら、その地域の旅行者がよくしたこと（観光庁の調査）を初期値にする（変えられる）
    d.querySelector("select").addEventListener("change", e => {
      const v = typeof VP !== "undefined" && VP[e.target.value], g = d.querySelector('.pf-g[data-n="interests"]');
      if (!v || g.querySelector(".on")) return;
      (v.int || []).forEach(k => { const b = g.querySelector(`[data-v="${k}"]`); if (b) b.classList.add("on"); });
    });
    d.onclose = () => {
      if (d.returnValue === "clear") { put(null); return; }
      if (d.returnValue !== "save") return;
      const one = n => (d.querySelector(`.pf-g[data-n="${n}"] .on`) || {}).dataset?.v || "";
      const many = n => [...d.querySelectorAll(`.pf-g[data-n="${n}"] .on`)].map(x => x.dataset.v);
      put({ party: one("party"), kids: one("party") === "family" ? many("kids") : [], age: one("age"), region: d.querySelector("select").value, interests: many("interests"), needs: many("needs") });
    };
    d.showModal();
  }
  function mount() {
    const bar = document.querySelector("header.bar .in"); if (!bar || document.getElementById("pfbtn")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "pfbtn"; b.className = "pfbtn";
    const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.8-3.6 3.8-5.6 7.5-5.6s6.7 2 7.5 5.6"/></svg>';
    const SH = TX.sh || (L === "ja" ? "旅の条件" : "Trip");   // 狭い画面での短い名前（アイコンだけにしない）
    const show = p => { b.innerHTML = ICON + "<span></span>" + `<em class="pfs">${SH}</em>`; b.querySelector("span").textContent = label(p); b.setAttribute("aria-label", label(p)); b.classList.toggle("set", !!(p && p.party)); };
    show(get());
    b.addEventListener("click", open);
    const slot = document.getElementById("pfslot");
    if (!slot) return;   // 2026-12-30：ヘッダーの「旅の条件」はやめ、条件は宿探し（stay.html）で答える。枠（#pfslot）を置いたページだけに出す
    slot.replaceWith(b);
    document.addEventListener("profilechange", e => show(e.detail));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  return { get, set: put, open, T: TX };
})();
