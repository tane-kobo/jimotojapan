// Jimoto Japan：横にスクロールする帯（地方・種類のチップ、エリアのページの目次など）の右端をぼかし、「続き」の矢印を出す。
// scripts/build_trip.py が data/sites/hotel-total/ui.js に写す。手で直すのはこのファイル。
(() => {
  const SEL = ".anav,.xp-f,.xp-jump>div,.cn-tabs,[data-hs]";
  const ARROW = '<span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  function hs(el) {
    if (el.dataset.hsOn) return;
    el.dataset.hsOn = "1";
    el.classList.add("hs");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hs-go";
    b.tabIndex = -1;
    b.setAttribute("aria-hidden", "true");
    b.innerHTML = ARROW;
    b.addEventListener("click", (e) => { e.preventDefault(); el.scrollBy({ left: el.clientWidth * 0.7, behavior: "smooth" }); });
    el.appendChild(b);
    const up = () => {
      el.classList.toggle("hs-l", el.scrollLeft > 4);
      el.classList.toggle("hs-r", el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    el.addEventListener("scroll", up, { passive: true });
    addEventListener("resize", up);
    up();
  }
  // 目次（.anav・.otp）：いま読んでいる節に印
  function toc() {
    const links = [...document.querySelectorAll(".anav a[href^='#'],.otp a[href^='#']")];
    const ids = [...new Set(links.map(a => a.getAttribute("href").slice(1)))];
    const secs = ids.map(id => document.getElementById(id)).filter(Boolean);
    if (!secs.length) return;
    const set = () => {
      const y = innerHeight * 0.45;
      let cur = secs[0].id;
      for (const s of secs) if (s.getBoundingClientRect().top < y) cur = s.id;
      links.forEach(a => {
        const on = a.getAttribute("href") === "#" + cur;
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        if (on && a.parentElement.classList.contains("anav") && a.parentElement.scrollWidth > a.parentElement.clientWidth) {
          const p = a.parentElement, l = a.offsetLeft - p.offsetLeft;
          if (l < p.scrollLeft || l + a.offsetWidth > p.scrollLeft + p.clientWidth - 40) p.scrollTo({ left: l - 16, behavior: "smooth" });
        }
      });
    };
    let t = 0;
    addEventListener("scroll", () => { if (!t) t = requestAnimationFrame(() => { t = 0; set(); }); }, { passive: true });
    set();
  }
  // スマホの横に流れるカード（.hl-grid）：何枚目か分かる点と、押すとその1枚へ
  function dots(g) {
    const cards = [...g.children].filter(x => x.matches("article"));
    if (cards.length < 2 || g.nextElementSibling?.classList.contains("hl-dots")) return;
    const d = document.createElement("div");
    d.className = "hl-dots";
    const ja = document.documentElement.lang === "ja";
    cards.forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", ja ? `${i + 1}枚目` : `Card ${i + 1} of ${cards.length}`);
      b.addEventListener("click", () => g.scrollTo({ left: c.offsetLeft - g.offsetLeft - parseFloat(getComputedStyle(g).paddingLeft), behavior: "smooth" }));
      d.appendChild(b);
    });
    g.after(d);
    const up = () => {
      d.hidden = g.scrollWidth <= g.clientWidth + 4;
      const x = g.scrollLeft + 8;
      let cur = 0;
      cards.forEach((c, i) => { if (c.offsetLeft - g.offsetLeft - 16 <= x) cur = i; });
      if (g.scrollLeft + g.clientWidth >= g.scrollWidth - 4) cur = cards.length - 1;
      [...d.children].forEach((b, i) => b.classList.toggle("on", i === cur));
    };
    g.addEventListener("scroll", up, { passive: true });
    addEventListener("resize", up);
    up();
  }
  const run = () => { document.querySelectorAll(SEL).forEach(hs); document.querySelectorAll(".hl-grid").forEach(dots); toc(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
// エリアのページを見たら、そのエリアを「最近見たエリア」としてこの端末にだけ残す（くらべる・滞在中の欄の初めの値に使う。外へは送らない）
(() => {
  const m = location.pathname.match(/\/area\/([a-z0-9-]+)\.html$/);
  if (m) try { localStorage.setItem("jtt_last_area", JSON.stringify({ id: m[1], at: Date.now() })); } catch (e) {}
})();
// スマホ：下へ読み進める間は上のメニューと下のボタンを隠し、少し上に戻すとすぐ出す（html.hb-off。見た目は hotel-total.css）。
// ページの中へのリンク（目次・#emg）で動いたときと、開いた直後は隠さない（移った先の見出しの上にメニューが残る）
(() => {
  const bar = document.querySelector("header.bar"); if (!bar) return;
  const mq = matchMedia("(max-width:760px)"), H = document.documentElement, now = () => performance.now();
  let y0 = scrollY, acc = 0, off = false, quiet = now() + 1000;
  const set = v => { if (v !== off) { off = v; H.classList.toggle("hb-off", v); } };
  const hush = ms => { quiet = now() + ms; set(false); acc = 0; };
  addEventListener("load", () => { quiet = Math.max(quiet, now() + 700); });
  addEventListener("hashchange", () => hush(900));
  document.addEventListener("click", e => { if (e.target.closest('a[href^="#"]')) hush(1200); }, true);
  bar.addEventListener("focusin", () => set(false));
  addEventListener("scroll", () => {
    const y = scrollY, d = y - y0; y0 = y;
    if (!mq.matches || y < bar.offsetHeight + 40 || bar.querySelector("details[open],[aria-expanded=true]")) { acc = 0; set(false); return; }
    if (now() < quiet) return;
    acc = (d > 0) === (acc > 0) ? acc + d : d;
    if (acc > 30) set(true); else if (acc < -10) set(false);
  }, { passive: true });
  mq.addEventListener?.("change", () => { if (!mq.matches) set(false); });
})();
