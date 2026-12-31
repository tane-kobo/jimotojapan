{
  const S = document.getElementById("prio"), city = S.dataset.city, K = "jtt_prio_v2";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const W = {
    party: { solo: { few: 1, cheap: 1 }, couple: { walk: .5, food: .5, quiet: .5 }, friends: { food: 1, lively: .5, cheap: 1 },
             family: { kids: 1.5, few: 1, quiet: 1 }, seniors: { kids: 1.5, few: 1, walk: .5 } },
    style: { sight: { walk: 1.5, shin: .5, trad: .5 }, shop: { shop: 1.5, few: .5 }, food: { food: 1.5 }, night: { lively: 1.5, food: .5 },
             comfort: { quiet: 1.5, hotels: 1, food: .5 }, nature: { nat: 2 }, biz: { few: 1.5, shin: 1, air: .5 } },
    must: { air: { air: 2 }, shin: { shin: 2 }, quiet: { quiet: 2 }, cheap: { cheap: 2 }, few: { few: 2 }, kids: { kids: 2 }, walk: { walk: 2 }, trad: { trad: 2 } } };
  const MAX = { party: 1, style: 2, must: 3 }, LBL = { party: "pp_", style: "ps_", must: "pr_" };
  const INT = { food: "food", nightlife: "night", shopping: "shop", history: "sight", nature: "nature", onsen: "nature" };
  let sel = { party: [], style: [], must: [] }, pre = false;
  const avail = g => new Set([...S.querySelectorAll(`.prc[data-g="${g}"] .chip`)].map(b => b.dataset.v));
  try { const v = JSON.parse(localStorage.getItem(K)); if (v) { sel.style = v.style || []; sel.must = v.must || []; } } catch (e) {}
  // 宿探し（stay.html）の答えがあれば、それで並べる（条件を答える所は宿探し1つ）
  let FD = null; try { FD = JSON.parse(localStorage.getItem("jtt_finder_v1")); } catch (e) {}
  if (FD && (FD.w || (FD.s || []).length || (FD.p || []).length)) {
    const ST = { sight: "sight", food: "food", night: "night", onsen: "nature" }, MU = { quiet: "quiet", cheap: "cheap", station: "few" };
    sel.style = [...new Set((FD.s || []).map(k => ST[k]).filter(Boolean))];
    sel.must = [...new Set([...(FD.p || []).map(k => MU[k]), (FD.s || []).includes("early") ? "shin" : "", (FD.x || []).includes("wheel") || FD.w === "family" ? "kids" : ""].filter(Boolean))];
  }
  const P = typeof PROFILE !== "undefined" ? PROFILE.get() : null;
  if (FD && FD.w) sel.party = [FD.w];
  else if (P && P.party) sel.party = P.party === "business" ? [] : [P.party];
  if (P && P.party === "business" && !sel.style.length) sel.style = ["biz"];
  if (!sel.style.length && P) {
    let ints = P.interests || [];
    if (!ints.length && P.region && typeof VP !== "undefined" && VP[P.region]) ints = VP[P.region].int || [];
    sel.style = [...new Set(ints.map(i => INT[i]).filter(Boolean))].slice(0, 2); pre = sel.style.length > 0;
  }
  for (const g in sel) { const a = avail(g); sel[g] = sel[g].filter(k => a.has(k)).slice(0, MAX[g]); }
  const any = () => sel.party.length + sel.style.length + sel.must.length > 0;
  function weights() {
    const w = {}, src = {};
    for (const g of ["party", "style", "must"]) for (const k of sel[g]) for (const [f, v] of Object.entries(W[g][k] || {})) {
      w[f] = (w[f] || 0) + v; if (!src[f] || v > src[f][1]) src[f] = [PRT[LBL[g] + k], v]; }
    return [w, src];
  }
  let sent = false, timer = 0, all = false;
  const SHORT = !!document.getElementById("rk"), TOP = 8;
  function tell(rows, w) { window.PRANK = { rows, w, any: any() }; S.dispatchEvent(new CustomEvent("ranked", { detail: window.PRANK })); }
  function render() {
    S.querySelectorAll(".prc .chip").forEach(b => b.classList.toggle("on", sel[b.parentNode.dataset.g].includes(b.dataset.v)));
    const sum = ["party", "style", "must"].flatMap(g => sel[g].map(k => PRT[LBL[g] + k]));
    S.querySelector(".prsum span").textContent = sum.length ? sum.join(" · ") : PRT.pr_sum0;
    S.querySelector(".prx").hidden = !sum.length;
    S.querySelector(".prpre").hidden = !(pre && sel.style.length);
    document.getElementById("common").open = !any();
    const L = document.getElementById("prlist");
    if (!any() && !SHORT) { L.innerHTML = ""; tell([], {}); return; }
    const [w, src] = weights(), tot = Object.values(w).reduce((a, b) => a + b, 0) || 1;
    const order = Object.keys(w).sort((a, b) => w[b] - w[a]);
    const rows = PRD.map(d => ({ d, m: any() ? Object.entries(w).reduce((t, [f, v]) => t + v * (d.s[f] || 0), 0) / tot : null }));
    if (any()) rows.sort((a, b) => b.m - a.m);
    // 結論を先に：選んだ条件でいちばん合うエリアを1つ、質問のすぐ下に出す
    const B = document.getElementById("prbest");
    if (B) { const t = any() && rows[0];
      B.hidden = !t;
      if (t) { const d = t.d, gl = order.filter(f => d.g[f]).slice(0, 2).map(f => esc(d.g[f])), alt = rows[1] && rows[1].m >= t.m - 0.05 ? rows[1].d : null;
        B.innerHTML = `<p class="pl">${esc(PRT.pr_best)}</p><a class="prb-a" href="../area/${d.i}.html"><b>${esc(d.n)}</b>` + (d.e ? `<span class="expl">${esc(d.e)}</span>` : "") +
          (gl.length ? `<ul class="pro">${gl.map(x => `<li>${x}</li>`).join("")}</ul>` : "") + `<span class="prb-go">${esc(PRT.pr_best_go)} →</span></a>` +
          (alt ? `<p class="fine">${esc(PRT.pr_best_alt)} <a href="../area/${alt.i}.html">${esc(alt.n)}</a></p>` : ""); } }
    const tag = f => "";   // 理由の前に「家族連れ：」などを毎行つけない（読みにくいため）
    const shown = all || rows.length <= TOP + 2 ? rows : rows.slice(0, TOP);
    // 何も選ばずに「すべて」を開いたら、長い一覧にせず地区（中心・北・東・南・西・離れた所）ごとにまとめる
    const zoned = all && !any() && PRT.zones && rows.length > 12 && rows.every(r => r.d.z);
    const item = ({ d, m }) => {
      const g = order.filter(f => d.g[f]).slice(0, 3).map(f => tag(f) + esc(d.g[f]));
      let b = order.filter(f => d.b[f]).slice(0, 2).map(f => tag(f) + esc(d.b[f]));
      if (!b.length && d.w) b = [esc(d.w)];
      const px = d.hp ? `<span class="hp">${esc(d.hp)}</span>` : d.px ? `<span class="px" title="${esc(PRT["px_" + d.px] || "")}">${"¥".repeat(d.px)}${d.px < 3 ? `<span class="dim" data-y="${"¥".repeat(3 - d.px)}" aria-hidden="true"></span>` : ""}</span>` : "";
      if (m === null) return `<li data-i="${d.i}"><a href="../area/${d.i}.html"><div class="prt"><b>${esc(d.n)}</b>${px}</div>` + (d.e ? `<p class="expl">${esc(d.e)}</p>` : "") + `</a></li>`;
      const pct = Math.round(m * 100);
      return `<li data-i="${d.i}"><a href="../area/${d.i}.html"><div class="prt"><b>${esc(d.n)}</b>${px}<span class="prm">${pct}% ${esc(PRT.pr_match)}</span></div>` +
        (d.e ? `<p class="expl">${esc(d.e)}</p>` : "") +
        `<div class="prbar"><i style="width:${pct}%"></i></div>` + (g.length ? `<ul class="pro">${g.map(x => `<li>${x}</li>`).join("")}</ul>` : "") +
        (b.length ? `<ul class="con">${b.map(x => `<li>${x}</li>`).join("")}</ul>` : "") + `</a></li>`;
    };
    const body = zoned ? PRT.zones.map(([z, lbl]) => { const zr = shown.filter(r => r.d.z === z);
        return zr.length ? `<h4 class="prz">${esc(lbl)} <small>${zr.length}</small></h4><ol class="prl">${zr.map(item).join("")}</ol>` : ""; }).join("")
      : `<ol class="prl">${shown.map(item).join("")}</ol>`;
    L.innerHTML = `<h3>${esc(any() ? PRT.pr_rank : PRT.sl_browse)}</h3>` + body + (PRD.some(d => d.px) ? `<p class="fine px-lg">${esc(PRT.px_legend || "")}</p>` : "") + (PRD.some(d => d.hp) ? `<p class="fine px-lg">${esc(PRT.hp_legend || "")} · <a href="https://developers.rakuten.com/" target="_blank" rel="nofollow noopener">Supported by Rakuten Developers</a></p>` : "") + (shown.length < rows.length ? `<p class="prmore"><button type="button" class="btn ghost prall">${esc((PRT.sl_all || "").replace("{n}", rows.length))}</button></p>` : "");
    const pa = L.querySelector(".prall"); if (pa) pa.addEventListener("click", () => { all = true; render(); });
    tell(rows.map(r => ({ i: r.d.i, m: r.m })), w);
  }
  function changed(g) {
    if (g === "style") pre = false;
    try { localStorage.setItem(K, JSON.stringify({ style: sel.style, must: sel.must })); localStorage.setItem("jtt_prio_v1", JSON.stringify(sel.must)); } catch (e) {}
    if (g === "party" && typeof PROFILE !== "undefined") { const p = PROFILE.get() || {}; PROFILE.set({ ...p, party: sel.party[0] || "" }); }
    clearTimeout(timer);
    timer = setTimeout(() => { if (!sent && any() && typeof signal === "function") { sent = true;
      signal("prio", [city, sel.party[0] || "na", sel.style.slice().sort().join("-") || "na", sel.must.slice().sort().join("-") || "na"].join("_")); } }, 1500);
    render();
  }
  S.querySelectorAll(".prc").forEach(box => box.addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return; const g = box.dataset.g, k = b.dataset.v;
    sel[g] = sel[g].includes(k) ? sel[g].filter(x => x !== k) : [...sel[g], k].slice(-MAX[g]); changed(g);
  }));
  S.querySelector(".prx").addEventListener("click", () => { sel = { party: [], style: [], must: [] }; try { localStorage.removeItem(K); } catch (e) {} changed("party"); });
  render();
}
