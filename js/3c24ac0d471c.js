{
  const f = (s, o) => (s || "").replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // 条件に関係の深い節を、結論のすぐ下へ動かす（隠さない）
  const ORDER = { family: ["transfer", "vibe", "essentials", "tips"], seniors: ["transfer", "stay", "tips"], business: ["stay", "transfer", "plan"],
                  nightlife: ["vibe", "tips", "waits"], food: ["plan", "vibe", "waits"], shopping: ["vibe"], history: ["stay", "waits"], onsen: ["tax"] };
  function rules(p) {
    const g = [], w = [], F = FYF, vt = F.vt;
    const kids = p.party === "family", old = p.party === "seniors" || p.age === "65+";
    if (kids || old) {
      if (vt.includes("local") || vt.includes("quiet")) g.push(FYT.fy_quiet);
      if (kids && F.park >= 0.6) g.push(FYT.fy_park);
      if (vt.includes("night")) w.push(FYT.fy_night_c);
      if (F.long) w.push(f(F.long === 1 && FYT.fy_long_1 ? FYT.fy_long_1 : FYT.fy_long, { n: F.long }));
      if (F.gates) w.push(FYT.fy_gates);
      if (F.walk >= 2) g.push(f(FYT.fy_walkable, { n: F.walk }));
      if (F.lms && F.walk === 0) w.push(FYT.fy_far);
    }
    if (p.party === "business" || p.party === "solo") {
      if (F.w10 >= 4) g.push(f(FYT.fy_lines, { n: F.w10 }));
      if (F.tags.includes("shinkansen") || F.tags.includes("airport")) g.push(FYT.fy_fast);
    }
    if (F.same) w.push(f(FYT.fy_same, { n: F.same }));
    const I = { onsen: F.tags.includes("onsen"), history: vt.includes("culture") || F.tags.includes("heritage"), shopping: vt.includes("shop"),
                nightlife: vt.includes("night"), nature: F.tags.includes("nature"), theme: F.tags.includes("theme"), food: F.eat >= 0.8 };
    for (const i of p.interests || []) if (I[i] && FYT["fy_int_" + i]) g.push(FYT["fy_int_" + i]);
    if ((p.interests || []).includes("nightlife") && vt.includes("quiet")) w.push(FYT.fy_quiet);
    return [[...new Set(g)].slice(0, 4), [...new Set(w)].slice(0, 4)];
  }
  function apply(p) {
    const s = document.getElementById("foryou"); if (!s || typeof FYF === "undefined") return;
    s.hidden = !(p && p.party);
    const body = s.querySelector(".fy-body");
    const vi = document.getElementById("vpi"), v = null;   // 国ごとの調査の数字は出さない（統計は地元の人が話さない）
    if (vi) vi.innerHTML = v ? (() => { const L = document.documentElement.lang === "ja";
      const rows = [];
      if (v.party) rows.push(f(FYT.vp_party, { party: FYT["vpp_" + v.party[0]] || v.party[0], pct: Math.round(v.party[1]) }));
      if (v.did.length) rows.push(f(FYT.vp_did, { list: v.did.map(d => `${L ? d[3] : d[4]} ${d[1]}%`).join(L ? "、" : ", ") }));
      if (v.first != null) rows.push(f(FYT.vp_first, { pct: Math.round(v.first) }));
      return `<div class="vpi"><p class="pl">${esc(f(FYT.vp_h, { region: L ? v.ja : v.en }))}</p><ul>${rows.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` +
        `<p class="fine">${v.n < VP_SMALL ? esc(f(FYT.vp_small, { n: v.n })) + " " : ""}${esc(f(FYT.vp_src, { year: VP_YEAR, n: v.n }))}</p></div>`; })() : "";
    if (!p || !p.party) { body.innerHTML = `<p>${esc(FYT.fy_none)}</p>`; return; }
    const who = FYT["fy_w_" + (p.party === "family" ? "family" : p.age === "65+" && p.party !== "seniors" ? "seniors" : p.party)] || "";
    const [g, w] = rules(p);
    body.innerHTML = `<div class="pc2">` + (g.length ? `<div class="pcx w"><p class="pl">${esc(f(FYT.fy_good, { who }))}</p><ul class="pro">${g.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "") +
      (w.length ? `<div class="pcx"><p class="pl">${esc(f(FYT.fy_watch, { who }))}</p><ul class="con">${w.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "") + `</div>`;
    const keys = [p.party === "seniors" || p.age === "65+" ? "seniors" : p.party, ...(p.interests || [])];
    // 関係の深い節に印を付け、すぐ飛べるリンクを出す（並びは変えない・隠さない。たたんである節はひらく）
    const seen = new Set(), jumps = [];
    // 印は fy-mk で探す（.hl だけで探すと、見どころのカード article.hl の形まで外れ、「＋ 候補」も付かなくなる。2027-01-01 利用確認の観察で発見）
    document.querySelectorAll(".fy-mk").forEach(x => x.classList.remove("hl", "fy-mk"));
    for (const k of keys) for (const id of ORDER[k] || []) {
      const el = document.getElementById(id); if (!el || seen.has(id)) continue; seen.add(id);
      el.classList.add("hl", "fy-mk"); if (el.tagName === "DETAILS") el.open = true;
      const t = el.querySelector("h2"); if (t) jumps.push(`<a class="chip" href="#${id}">${esc(t.textContent)}</a>`);
    }
    if (jumps.length) body.insertAdjacentHTML("beforeend", `<p class="fy-jump">${jumps.slice(0, 5).join("")}</p>`);
  }
  apply(PROFILE.get());
  document.addEventListener("profilechange", e => apply(e.detail));
}
