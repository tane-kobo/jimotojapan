(() => {
  const TYPES = {"seniors": {"party": ["seniors"], "age": ["65+"]}, "family": {"party": ["family"]}, "access": {"needs": ["step"]}, "young": {"party": ["solo", "friends"], "age": ["18-29"]}, "nightlife": {"interests": ["nightlife"], "party": ["friends", "solo", "couple"]}, "rentacar": {"needs": ["car"]}, "taxi": {}, "bus": {}, "cycle": {}};
  const fit = p => { if (!p) return []; const out = [];
    for (const [id, pr] of Object.entries(TYPES)) {
      if ((pr.party || []).includes(p.party) || (pr.age || []).includes(p.age) || (pr.interests || []).some(x => (p.interests || []).includes(x)) || (pr.needs || []).some(x => (p.needs || []).includes(x))) out.push(id); }
    return out; };
  const run = p => { const ids = fit(p);
    document.querySelectorAll("[data-sort] , .wb-rows, .wb-cs").forEach(box => {
      const els = [...box.children].filter(e => e.dataset && e.dataset.who);
      els.forEach(e => { const on = ids.includes(e.dataset.who); e.classList.toggle("wmatch", on); const m = e.querySelector(".wc-m"); if (m) m.hidden = !on; });
      els.filter(e => ids.includes(e.dataset.who)).reverse().forEach(e => box.prepend(e)); }); };
  const go = () => { if (typeof PROFILE !== "undefined") run(PROFILE.get()); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  document.addEventListener("profilechange", e => run(e.detail));
})();
