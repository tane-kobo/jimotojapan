document.addEventListener("click", e => { const a = e.target.closest("main a.out, main a.mini"); if (!a || typeof signal !== "function") return;
  const m = document.querySelector("[data-area-id]"), ar = m && m.dataset.areaId; if (!ar) return;
  const lm = a.closest("[data-lm]"); if (lm) { signal("lm", ar + "_" + lm.dataset.lm); return; }
  const k = (a.dataset.goatcounterClick || "").split("/").pop(); if (k) signal("aout", ar + "_" + k); }, true);
// 下の固定バー：本文の最初のボタン（.ctas.desk の位置）を過ぎてから出し、フッターに入ったら隠す（見出し・地図に重ねない）
{ const bar = document.querySelector(".sbar"), top = document.querySelector(".ahead"), ft = document.querySelector("footer.ft");
  if (bar && top) { let past = false, foot = false; const upd = () => bar.classList.toggle("show", past && !foot);
    new IntersectionObserver(es => { past = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; upd(); }).observe(top);
    if (ft) new IntersectionObserver(es => { foot = es[0].isIntersecting; upd(); }).observe(ft); } }
