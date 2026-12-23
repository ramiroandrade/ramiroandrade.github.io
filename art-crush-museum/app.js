(() => {
  const works = window.WORKS;
  const $ = (id) => document.getElementById(id);

  const screens = { welcome: $("welcome"), gallery: $("gallery"), end: $("end") };
  const img = $("art-img");
  const prevBtn = $("prev");
  const nextBtn = $("next");

  let order = [];
  let index = 0;

  // Fisher–Yates shuffle: a fresh random order on every visit.
  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function show(name) {
    for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
    const focusTarget = { welcome: $("start"), end: $("restart") }[name];
    if (name === "gallery") document.activeElement?.blur();
    focusTarget?.focus({ preventScroll: true });
  }

  function startVisit() {
    order = shuffle(works);
    index = 0;
    show("gallery");
    render();
  }

  function render() {
    const w = order[index];
    const total = order.length;
    img.classList.remove("is-loaded");
    img.onload = () => img.classList.add("is-loaded");
    img.src = w.image;
    img.alt = `${w.title}, ${w.artist}`;
    if (img.complete) img.classList.add("is-loaded");

    $("art-technique").textContent = w.technique;
    $("art-title").textContent = w.title;
    $("art-artist").textContent = w.artist;
    $("art-date").textContent = w.date;
    $("slide").setAttribute("aria-label", w.title);

    prevBtn.disabled = index === 0;
    nextBtn.setAttribute("aria-label", index === total - 1 ? "Finish the visit" : "Next work");

    // Preload the neighbours so swiping feels instant.
    [index + 1, index - 1].forEach((i) => {
      if (order[i]) new Image().src = order[i].image;
    });
  }

  function go(step) {
    const next = index + step;
    if (next < 0) return;
    if (next >= order.length) { show("end"); return; }
    index = next;
    render();
  }

  // Buttons
  $("start").addEventListener("click", startVisit);
  $("restart").addEventListener("click", startVisit);
  $("back-home").addEventListener("click", () => show("welcome"));
  $("exit").addEventListener("click", () => show("welcome"));
  prevBtn.addEventListener("click", () => go(-1));
  nextBtn.addEventListener("click", () => go(1));

  // Full screen (hides the browser chrome so the screen looks more like a wall)
  const fsBtn = $("fullscreen");
  if (!document.documentElement.requestFullscreen) fsBtn.hidden = true;
  fsBtn.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  });

  // Keyboard
  document.addEventListener("keydown", (e) => {
    if (screens.gallery.hidden || $("credits").open) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); go(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    else if (e.key === "Escape" && !document.fullscreenElement) show("welcome");
  });

  // Swipe
  let touch = null;
  const slide = $("slide");
  slide.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    touch = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  slide.addEventListener("touchend", (e) => {
    if (!touch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, { passive: true });

  // Credits
  const credits = $("credits");
  const list = $("credits-list");
  works.forEach((w) => {
    const li = document.createElement("li");
    const a = document.createElement(w.source ? "a" : "strong");
    if (w.source) {
      a.href = w.source;
      a.target = "_blank";
      a.rel = "noopener";
    }
    a.textContent = w.title;
    const meta = document.createElement("span");
    meta.textContent = ` — ${w.artist}, ${w.date}`;
    li.append(a, meta);
    list.append(li);
  });
  $("open-credits").addEventListener("click", () => credits.showModal());
  $("close-credits").addEventListener("click", () => credits.close());
  credits.addEventListener("click", (e) => { if (e.target === credits) credits.close(); });
})();
