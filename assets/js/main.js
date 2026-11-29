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

/* ---------- Catálogo: faixa contínua que anda sozinha, sem setas (base: andon-nova-home666) ----------
   - anda devagar o tempo todo e emenda no fim (os cartões são duplicados)
   - mouse em cima: para e abre o cartão; mouse sai: fecha e volta a andar
   - toque no celular: abre o cartão tocado e para; volta a andar 6 s depois
   - dá para arrastar com o dedo ou o mouse */
(function () {
  const root = document.getElementById("servicos");
  if (!root) return;
  const rail = root.querySelector(".cat-rail");
  const track = root.querySelector(".cat-track");
  if (!rail || !track) return;
  const originals = [].slice.call(track.children);
  if (!originals.length) return;
  root.classList.add("is-on");

  // fecha todos para começar com larguras iguais e duplica a lista
  originals.forEach((it) => it.classList.remove("is-open"));
  originals.forEach((it) => {
    const c = it.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    c.querySelectorAll("button").forEach((b) => b.setAttribute("tabindex", "-1"));
    c.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    track.appendChild(c);
  });
  const items = [].slice.call(track.children);
  const SPEED = 38; // px por segundo
  let x = 0, hover = false, holdUntil = 0, drag = null, lastT = 0, visible = true;

  // largura de uma volta = distância do 1º cartão até a cópia dele
  const loopW = () => items[originals.length].offsetLeft - items[0].offsetLeft;
  const wrap = () => {
    const w = loopW();
    if (w <= 0) return;
    while (x <= -w) x += w;
    while (x > 0) x -= w;
  };
  function setOpen(el) {
    items.forEach((it) => {
      const on = it === el;
      it.classList.toggle("is-open", on);
      const b = it.querySelector(".cat-poster");
      if (b) b.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }
  function frame(t) {
    const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0;
    lastT = t;
    const paused = hover || drag || performance.now() < holdUntil || !visible || reduceMotion;
    if (!paused) { x -= SPEED * dt; wrap(); }
    track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // mouse: para e abre ao entrar num cartão; fecha e volta a andar ao sair da faixa
  items.forEach((it) => {
    it.addEventListener("mouseenter", () => { if (!drag) { hover = true; setOpen(it); } });
  });
  rail.addEventListener("mouseleave", () => { hover = false; setOpen(null); });

  // arrastar (mouse ou dedo) e tocar para abrir
  rail.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    drag = { x: e.clientX, y: e.clientY, x0: x, id: e.pointerId, on: false };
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
    }
    x = drag.x0 + dx;
    wrap();
  });
  function release(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    rail.classList.remove("is-drag");
    if (!d.on && e && e.type === "pointerup") {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const it = el && el.closest(".cat-item");
      if (it) {
        setOpen(it.classList.contains("is-open") && e.pointerType === "touch" ? null : it);
        if (e.pointerType === "touch") holdUntil = performance.now() + 6000;
      }
    } else if (e && e.pointerType === "touch") {
      holdUntil = performance.now() + 2500;
    }
  }
  rail.addEventListener("pointerup", release);
  rail.addEventListener("pointercancel", release);

  // teclado: focar um cartão abre e pausa
  originals.forEach((it) => {
    const b = it.querySelector(".cat-poster");
    if (!b) return;
    b.addEventListener("click", (e) => e.preventDefault());
    b.addEventListener("focus", () => { hover = true; setOpen(it); });
    b.addEventListener("blur", () => { hover = false; setOpen(null); });
  });

  // só anda quando a seção está na tela
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(rail);
  }
})();

/* ---------- Depoimentos: faixa contínua que anda sozinha, sem setas ---------- */
(function () {
  const track = document.querySelector(".tcar__track");
  if (!track) return;
  if (reduceMotion) {
    // sem animação: a faixa vira rolagem lateral normal
    track.style.animation = "none";
    track.parentElement.style.overflowX = "auto";
    return;
  }
  // duplica os cartões para a faixa emendar no fim e recomeçar sem pulo
  [].slice.call(track.children).forEach((card) => {
    const clone = card.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
  });
  // toque no celular pausa enquanto o dedo está em cima
  const vp = track.parentElement;
  vp.addEventListener("touchstart", () => { track.style.animationPlayState = "paused"; }, { passive: true });
  vp.addEventListener("touchend", () => { track.style.animationPlayState = ""; }, { passive: true });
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
