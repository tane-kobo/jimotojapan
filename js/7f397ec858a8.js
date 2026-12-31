(() => {
  const s = document.getElementById("for-you"); if (!s) return;
  const K = "jj_ptype_v1", JA = document.documentElement.lang === "ja";
  const show = (k, say) => {
    const b = s.querySelector(`.pt-c[data-k="${k}"]`); if (!b) return false;
    s.querySelectorAll(".pt-t").forEach(p => { p.hidden = p.dataset.k !== k; });
    s.querySelectorAll(".pt-c").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    if (say) { const st = s.querySelector(".pt-st"); st.textContent = st.dataset.t.replace("{t}", b.textContent.trim()); }
    return true;
  };
  // 1) この端末で前に選んだ型 2) 旅の条件（住んでいる国・地域・同行者）3) ページの言語（作った時の既定のまま）
  let k = null; try { k = localStorage.getItem(K); } catch (e) {}
  if (!k) { try { const p = JSON.parse(localStorage.getItem("jtt_profile_v1") || "null");
    if (p) k = PT_REGION[p.region] || (JA ? ({ family: "jp_family_1night", seniors: "jp_parents", solo: "jp_solo" })[p.party] : null) || (p.age === "65+" && JA ? "jp_parents" : null); } catch (e) {} }
  if (k) show(k, false);
  s.addEventListener("click", e => { const b = e.target.closest(".pt-c"); if (!b) return; show(b.dataset.k, true); try { localStorage.setItem(K, b.dataset.k); } catch (e) {}
    if (typeof signal === "function") try { signal("ptype", b.dataset.k); } catch (e) {} });
})();
