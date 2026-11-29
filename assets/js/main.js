document.documentElement.classList.add("is-ready");

const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Menu do topo: esconde ao descer, mostra ao subir ---------- */
(function () {
  const bar = document.querySelector(".topbar");
  if (!bar) return;
  let lastY = window.scrollY, ticking = false;
  const update = () => {
    const y = window.scrollY;
    if (y > lastY + 4 && y > 120) bar.classList.add("is-hidden");
    else if (y < lastY - 4 || y <= 120) bar.classList.remove("is-hidden");
    lastY = y;
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  // ao clicar num link do menu (que rola para baixo), o menu volta a aparecer depois
  bar.addEventListener("focusin", () => bar.classList.remove("is-hidden"));
})();

/* ---------- Partículas do fundo (base: Aura Electric) ---------- */
(function () {
  const box = document.getElementById("auraParticles");
  if (!box || reduceMotion) return;
  for (let i = 0; i < 25; i++) {
    const p = document.createElement("span");
    p.className = "particle";
    const size = (Math.random() * 4 + 2).toFixed(1) + "px";
    p.style.width = size;
    p.style.height = size;
    p.style.left = (Math.random() * 100).toFixed(1) + "%";
    p.style.animationDuration = (Math.random() * 4 + 4).toFixed(1) + "s";
    p.style.animationDelay = (Math.random() * 6).toFixed(1) + "s";
    box.appendChild(p);
  }
})();

/* ---------- Dores: o visitante marca o que reconhece ---------- */
(function () {
  const pains = document.querySelectorAll(".pain");
  const countEl = document.getElementById("painCount");
  const textEl = document.getElementById("painText");
  if (!pains.length || !countEl || !textEl) return;
  const messages = [
    "Marque acima o que acontece com você.",
    "Uma já basta para roubar horas da sua semana.",
    "Duas dores que se repetem todo dia. Dá para resolver as duas.",
    "Três ou mais: você está pagando com o seu tempo o que uma automação faria.",
    "Você está carregando a empresa nas costas. Não precisa ser assim.",
  ];
  const update = () => {
    const n = document.querySelectorAll('.pain[aria-pressed="true"]').length;
    countEl.textContent = n;
    textEl.textContent = messages[Math.min(n, 4)];
  };
  pains.forEach((btn) => btn.addEventListener("click", () => {
    btn.setAttribute("aria-pressed", btn.getAttribute("aria-pressed") === "true" ? "false" : "true");
    update();
  }));
})();

/* ---------- Calculadora do custo do trabalho manual ---------- */
(function () {
  const h = document.getElementById("calcHours");
  const r = document.getElementById("calcRate");
  if (!h || !r) return;
  const fmt = (v) => v.toLocaleString("pt-BR");
  const update = () => {
    const hours = +h.value, rate = +r.value, yearHours = hours * 48;
    document.getElementById("calcHoursOut").textContent = hours + " h";
    document.getElementById("calcRateOut").textContent = "R$ " + fmt(rate);
    document.getElementById("calcYearHours").textContent = fmt(yearHours);
    document.getElementById("calcYearMoney").textContent = fmt(yearHours * rate);
  };
  h.addEventListener("input", update);
  r.addEventListener("input", update);
  update();
})();

/* ---------- Texto que se escreve palavra por palavra (base: Página 20) ---------- */
function splitRevealNode(node, state) {
  if (node.nodeType === Node.TEXT_NODE) {
    const fragment = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { fragment.appendChild(document.createTextNode(part)); return; }
      const span = document.createElement("span");
      span.className = "reveal-word";
      span.style.setProperty("--word-index", state.index++);
      span.textContent = part;
      fragment.appendChild(span);
    });
    return fragment;
  }
  if (node.nodeType === Node.ELEMENT_NODE) {
    const clone = node.cloneNode(false);
    node.childNodes.forEach((child) => {
      const processed = splitRevealNode(child, state);
      if (processed) clone.appendChild(processed);
    });
    return clone;
  }
  return null;
}

document.querySelectorAll(".reveal-write").forEach((item) => {
  const state = { index: 0 };
  const fragment = document.createDocumentFragment();
  item.childNodes.forEach((child) => {
    const processed = splitRevealNode(child, state);
    if (processed) fragment.appendChild(processed);
  });
  item.replaceChildren(fragment);
});

/* ---------- Contadores dos números (base: Blue Apresentation) ---------- */
function runCounter(el) {
  const target = parseFloat(el.dataset.target) || 0;
  const decimals = parseInt(el.dataset.decimals || "0", 10);
  const duration = 1600;
  const start = performance.now();
  const fmt = (v) => v.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = fmt(target * eased);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Revelar ao rolar (base: Página 20) ---------- */
const revealSelector = ".reveal-media, .reveal-side, .reveal-up, .reveal-mark, .reveal-write, .counter";
const revealItems = document.querySelectorAll(revealSelector);

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      if (entry.target.classList.contains("counter")) runCounter(entry.target);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.22, rootMargin: "0px 0px -8% 0px" });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => {
    item.classList.add("is-visible");
    if (item.classList.contains("counter")) item.textContent = item.dataset.target.replace(".", ",");
  });
}

/* ---------- Antes e depois: arrastar (base: Revelando Resultado) ---------- */
document.querySelectorAll(".ba-card").forEach((card) => {
  const range = card.querySelector(".sr-range-input");
  const setPos = (pct) => {
    const v = Math.round(Math.min(100, Math.max(0, pct)) * 10) / 10;
    card.style.setProperty("--position", v + "%");
    if (range) { range.value = v; range.setAttribute("aria-valuenow", v); }
  };
  setPos(parseFloat(card.dataset.initialPosition) || 50);

  let dragging = false;
  const fromEvent = (x) => {
    const r = card.getBoundingClientRect();
    return ((x - r.left) / r.width) * 100;
  };
  card.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    card.classList.add("is-dragging");
    card.setPointerCapture(e.pointerId);
    setPos(fromEvent(e.clientX));
  });
  card.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    requestAnimationFrame(() => dragging && setPos(fromEvent(e.clientX)));
  });
  const end = (e) => {
    if (!dragging) return;
    dragging = false;
    card.classList.remove("is-dragging");
    if (card.hasPointerCapture(e.pointerId)) card.releasePointerCapture(e.pointerId);
  };
  card.addEventListener("pointerup", end);
  card.addEventListener("pointercancel", end);
  if (range) {
    range.style.pointerEvents = "none";
    range.addEventListener("input", (e) => setPos(parseFloat(e.target.value)));
  }
});

/* ---------- Catálogo: arrastar com inércia, setas, teclado, um cartão aberto (base: andon-nova-home666) ---------- */
(function () {
  const root = document.getElementById("servicos");
  if (!root) return;
  const rail = root.querySelector(".cat-rail");
  const track = root.querySelector(".cat-track");
  const items = [].slice.call(root.querySelectorAll(".cat-item"));
  if (!rail || !track || !items.length) return;
  root.classList.add("is-on");
  let x = 0, v = 0, target = null, drag = null, raf = 0, lastT = 0, touched = false, timer = 0, visible = false, cur = 0;

  const minX = () => Math.min(0, rail.clientWidth - track.scrollWidth);
  function open(i, follow) {
    cur = (i + items.length) % items.length;
    items.forEach((it, k) => {
      const on = k === cur;
      it.classList.toggle("is-open", on);
      it.querySelector(".cat-poster").setAttribute("aria-expanded", on ? "true" : "false");
    });
    if (follow) setTimeout(() => {
      const it = items[cur];
      const w = parseFloat(getComputedStyle(it).getPropertyValue("--w")) || it.offsetWidth;
      target = Math.max(minX(), Math.min(0, rail.clientWidth / 2 - (it.offsetLeft + w / 2)));
      kick();
    }, 40);
  }
  function frame(t) {
    raf = 0;
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 1 / 60;
    lastT = t;
    let moving = false;
    if (!drag) {
      if (target !== null) {
        x += (target - x) * Math.min(1, dt * 6);
        if (Math.abs(target - x) < 0.5) { x = target; target = null; } else moving = true;
      } else if (Math.abs(v) > 5) { x += v * dt; v *= Math.exp(-dt * 4); moving = true; }
      const mn = minX();
      if (x > 0) { x += (0 - x) * Math.min(1, dt * 10); moving = true; }
      else if (x < mn) { x += (mn - x) * Math.min(1, dt * 10); moving = true; }
    }
    track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
    if (moving || drag) raf = requestAnimationFrame(frame); else lastT = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const stopAuto = () => { touched = true; clearTimeout(timer); };

  rail.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, x0: x, t: performance.now(), moved: 0, v: 0, id: e.pointerId };
    target = null; v = 0;
  });
  rail.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 6) return;
      drag.on = true;
      rail.classList.add("is-drag");
      try { rail.setPointerCapture(drag.id); } catch (_) {}
      stopAuto(); kick();
    }
    const now = performance.now(), mn = minX();
    let nx = drag.x0 + dx;
    if (nx > 0) nx = nx * 0.35; else if (nx < mn) nx = mn + (nx - mn) * 0.35;
    drag.v = (nx - x) / Math.max(0.008, (now - drag.t) / 1000) * 0.6 + drag.v * 0.4;
    drag.t = now;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    x = nx;
  });
  function release(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    rail.classList.remove("is-drag");
    if (d.on) { v = Math.max(-2600, Math.min(2600, d.v)); kick(); }
    else if (e && e.type === "pointerup") {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const it = el && el.closest(".cat-item");
      if (it) { stopAuto(); open(items.indexOf(it), true); }
    }
  }
  rail.addEventListener("pointerup", release);
  rail.addEventListener("pointercancel", release);

  items.forEach((it, i) => {
    // Abre ao passar o mouse (qualquer ponteiro que não seja toque)
    it.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch" && !drag) { stopAuto(); open(i, false); } });
    it.addEventListener("mouseenter", () => { if (!drag) { stopAuto(); open(i, false); } });
    const b = it.querySelector(".cat-poster");
    b.addEventListener("click", (e) => { e.preventDefault(); stopAuto(); open(i, true); });
    b.addEventListener("focus", () => { stopAuto(); open(i, true); });
    b.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      items[(i + d + items.length) % items.length].querySelector(".cat-poster").focus();
    });
  });
  root.querySelectorAll(".cat-arrow").forEach((a) => a.addEventListener("click", () => { stopAuto(); open(cur + (+a.dataset.dir || 1), true); }));

  // Sem passar sozinho: o cartão só muda quando a pessoa passa o mouse, toca, arrasta ou usa as setas.
  if (window.ResizeObserver) new ResizeObserver(() => { target = Math.max(minX(), Math.min(0, x)); kick(); }).observe(rail);
})();

/* ---------- Carrossel de depoimentos ---------- */
(function () {
  const car = document.querySelector(".tcar");
  if (!car) return;
  const vp = car.querySelector(".tcar__viewport");
  const cards = [].slice.call(car.querySelectorAll(".testimonial"));
  const dotsBox = car.querySelector(".tcar__dots");
  let auto = 0, paused = false;

  const step = () => cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : vp.clientWidth;
  const perView = () => Math.max(1, Math.round(vp.clientWidth / step()));
  const pages = () => Math.max(1, cards.length - perView() + 1);
  const current = () => Math.round(vp.scrollLeft / step());
  const go = (i) => {
    const n = pages();
    const idx = ((i % n) + n) % n;
    vp.scrollTo({ left: idx * step(), behavior: reduceMotion ? "auto" : "smooth" });
  };

  function buildDots() {
    dotsBox.innerHTML = "";
    for (let i = 0; i < pages(); i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-label", "Depoimento " + (i + 1));
      b.addEventListener("click", () => { go(i); restart(); });
      dotsBox.appendChild(b);
    }
    syncDots();
  }
  function syncDots() {
    const c = Math.min(current(), pages() - 1);
    [].forEach.call(dotsBox.children, (b, i) => b.setAttribute("aria-selected", i === c ? "true" : "false"));
  }
  function restart() {
    clearInterval(auto);
    if (reduceMotion) return;
    auto = setInterval(() => { if (!paused) go(current() + 1); }, 5000);
  }

  car.querySelectorAll(".tcar__btn").forEach((b) => b.addEventListener("click", () => { go(current() + (+b.dataset.dir)); restart(); }));
  vp.addEventListener("scroll", () => requestAnimationFrame(syncDots), { passive: true });
  car.addEventListener("mouseenter", () => { paused = true; });
  car.addEventListener("mouseleave", () => { paused = false; });
  car.addEventListener("focusin", () => { paused = true; });
  car.addEventListener("focusout", () => { paused = false; });
  vp.addEventListener("touchstart", () => { paused = true; }, { passive: true });
  window.addEventListener("resize", buildDots);
  buildDots();
  restart();
})();

/* ---------- Perguntas frequentes (base: Página 20) ---------- */
const faqItems = document.querySelectorAll(".faq-item");
faqItems.forEach((item) => {
  const trigger = item.querySelector(".faq-item__trigger");
  const answer = item.querySelector(".faq-item__answer");
  if (!trigger || !answer) return;
  trigger.addEventListener("click", () => {
    const isOpen = item.classList.contains("is-open");
    faqItems.forEach((other) => {
      other.classList.remove("is-open");
      const t = other.querySelector(".faq-item__trigger");
      const a = other.querySelector(".faq-item__answer");
      if (t) t.setAttribute("aria-expanded", "false");
      if (a) a.hidden = true;
    });
    if (!isOpen) {
      item.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      answer.hidden = false;
    }
  });
});
