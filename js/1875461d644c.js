document.addEventListener("click", e => {
  const b = e.target.closest(".yt-go"); if (!b) return;
  const f = b.closest(".yt"), id = f && f.dataset.yt; if (!id || !/^[\w-]{11}$/.test(id)) return;
  const i = document.createElement("iframe");
  i.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
  i.title = b.getAttribute("aria-label") || "YouTube"; i.allow = "autoplay; encrypted-media; picture-in-picture"; i.allowFullscreen = true;
  i.loading = "lazy"; i.referrerPolicy = "strict-origin-when-cross-origin"; i.className = "yt-if";
  b.replaceWith(i);
  if (window.goatcounter && goatcounter.count) goatcounter.count({ path: "/hotel-total/ev/yt-play", event: true });
});
