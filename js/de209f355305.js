{
  const f = document.querySelector(".sn-f"); if (f) f.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    f.querySelectorAll("button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    const r = b.dataset.f;
    document.querySelectorAll(".sn-i").forEach(li => { li.hidden = !!r && li.dataset.r !== r && li.dataset.r !== "all"; });
    document.querySelectorAll(".sn-sec").forEach(sec => { sec.hidden = !sec.querySelector(".sn-i:not([hidden])"); const d = sec.querySelector(".sn-rest"); if (d && r) d.open = true; });
    const st = document.querySelector(".sn-st");
    if (st) st.textContent = st.dataset.t.replace("{r}", b.textContent.trim()).replace("{n}", document.querySelectorAll(".sn-i:not([hidden])").length);
  });
}
