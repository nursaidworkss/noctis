/* =========================================================
   NOCTIS — Cyber Club · main.js
   Без сторонних библиотек.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(hover: none)").matches;

  /* ---------- Прелоадер ---------- */
  const preloader = $("#preloader");
  const hidePreloader = () => preloader && preloader.classList.add("is-hidden");
  // не ждём карту и прочие тяжёлые ресурсы: достаточно шрифтов и DOM
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 900))]).then(() => setTimeout(hidePreloader, 250));

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Шапка ---------- */
  const header = $("#header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 30);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Мобильное меню ---------- */
  const burger = $("#burger");
  const nav = $("#nav");
  const setMenu = (open) => {
    burger.classList.toggle("is-open", open);
    nav.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    document.body.classList.toggle("is-locked", open);
  };
  burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$(".nav__link, .nav__cta", nav).forEach((el) => el.addEventListener("click", () => setMenu(false)));
  window.addEventListener("resize", () => { if (window.innerWidth > 960 && nav.classList.contains("is-open")) setMenu(false); });

  /* ---------- Активный пункт меню ---------- */
  const links = $$(".nav__link");
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((l) => { const s = $(l.getAttribute("href")); if (s) sectionObserver.observe(s); });

  /* ---------- Появление при скролле ---------- */
  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-visible");
      obs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  const registerReveal = (root = document) => {
    // лёгкая «лесенка» для соседних элементов
    $$(".reveal:not(.is-visible)", root).forEach((el) => {
      const siblings = Array.from(el.parentElement.children).filter((c) => c.classList.contains("reveal"));
      const i = siblings.indexOf(el);
      if (siblings.length > 1) el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
      revealObserver.observe(el);
    });
  };
  registerReveal();

  /* ---------- Счётчики ---------- */
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    const duration = 1800;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = (target * eased).toFixed(decimals).replace(".", ",") + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    if (reduceMotion) el.textContent = target.toFixed(decimals).replace(".", ",") + suffix;
    else requestAnimationFrame(step);
  };
  const countObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { animateCount(e.target); obs.unobserve(e.target); } });
  }, { threshold: 0.6 });
  $$("[data-count]").forEach((el) => countObserver.observe(el));

  /* ---------- Подсветка за курсором ---------- */
  const glow = $(".cursor-glow");
  if (!isTouch && glow) {
    // цикл работает только пока подсветка «догоняет» курсор, затем засыпает — не тратит ресурсы впустую
    let gx = 0, gy = 0, tx = 0, ty = 0, rafId = 0;
    const loop = () => {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.transform = `translate(${gx - 260}px, ${gy - 260}px)`;
      rafId = Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    window.addEventListener("pointermove", (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(loop);
    }, { passive: true });
  }

  /* ---------- 3D-наклон карточек ---------- */
  if (!isTouch && !reduceMotion) {
    $$(".tilt").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 10}deg) translateY(-6px)`;
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  }

  /* ---------- Тарифы: день / ночь ---------- */
  const switchEl = $(".switch");
  const pill = $(".switch__pill");
  const switchBtns = $$(".switch__btn");
  const movePill = (btn) => {
    pill.style.width = btn.offsetWidth + "px";
    pill.style.transform = `translateX(${btn.offsetLeft - 6}px)`;
  };
  switchBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("is-active")) return;
      switchBtns.forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-selected", String(b === btn)); });
      movePill(btn);
      const period = btn.dataset.period;
      $$("#prices [data-day]").forEach((el) => {
        el.classList.remove("is-changing");
        void el.offsetWidth; // перезапуск анимации
        el.textContent = el.dataset[period];
        el.classList.add("is-changing");
      });
    });
  });
  const syncPill = () => movePill($(".switch__btn.is-active"));
  // показываем тариф, который действует прямо сейчас (ночь: 22:00–08:00)
  const hourNow = new Date().getHours();
  if (hourNow >= 22 || hourNow < 8) $('.switch__btn[data-period="night"]').click();
  syncPill();
  window.addEventListener("resize", syncPill);
  document.fonts && document.fonts.ready.then(syncPill);
  switchEl.addEventListener("transitionend", syncPill, { once: true });

  /* =========================================================
     Галерея
     Иллюстративные фото с Pexels (бесплатная лицензия), лежат
     локально в assets/img. Авторы — в CREDITS.md.
     w/h — реальные пропорции файла: браузер заранее резервирует
     место, и страница не «прыгает» при загрузке.
     ========================================================= */
  const galleryItems = [
    { file: "hall-arena",    w: 1600, h: 1067, cat: "hall",     catName: "Залы",    title: "Pro-арена",        alt: "Ряд игровых мест с мониторами и креслами в тёмном зале с неоновой подсветкой" },
    { file: "desk-night",    w: 1600, h: 2400, cat: "hall",     catName: "Залы",    title: "Ночное место",     alt: "Игровой стол с монитором и системным блоком в тёмной комнате" },
    { file: "gamepad",       w: 1600, h: 900,  cat: "console",  catName: "Консоли", title: "Геймпад",          alt: "Чёрный геймпад на чёрном фоне" },
    { file: "pc-build",      w: 1600, h: 1193, cat: "hardware", catName: "Железо",  title: "Сборка Pro",       alt: "Системный блок со стеклянной стенкой и фиолетовой подсветкой вентиляторов" },
    { file: "stage",         w: 1600, h: 1067, cat: "events",   catName: "Турниры", title: "Турнирная сцена",  alt: "Сцена киберспортивной арены: ряд мониторов, кресла и большой экран" },
    { file: "keyboard",      w: 1600, h: 2000, cat: "hardware", catName: "Железо",  title: "Периферия",        alt: "Клавиатура с фиолетовой подсветкой и мышь на тёмном столе" },
    { file: "hall-row",      w: 1600, h: 1067, cat: "hall",     catName: "Залы",    title: "Общий зал",        alt: "Ряд компьютеров с включёнными мониторами и креслами вдоль стены" },
    { file: "gamepads-glow", w: 1600, h: 1067, cat: "console",  catName: "Консоли", title: "PS5-лаунж",        alt: "Два геймпада со светящейся подсветкой на тёмной поверхности" },
  ];

  const grid = $("#galleryGrid");
  galleryItems.forEach((it, i) => {
    it.full = `assets/img/${it.file}-1600.webp`;
    const fig = document.createElement("figure");
    fig.className = "g-item reveal";
    fig.dataset.cat = it.cat;
    fig.dataset.index = i;
    fig.tabIndex = 0;
    fig.setAttribute("role", "button");
    fig.setAttribute("aria-label", `Открыть фото: ${it.title}`);
    fig.innerHTML = `
      <div class="g-item__frame">
        <img src="assets/img/${it.file}-800.webp"
             srcset="assets/img/${it.file}-800.webp 800w, ${it.full} 1600w"
             sizes="(max-width: 359px) 100vw, (max-width: 960px) 50vw, 400px"
             width="${it.w}" height="${it.h}" alt="${it.alt}" loading="lazy" decoding="async">
      </div>
      <figcaption class="g-item__cap">
        <span class="g-item__num">${String(i + 1).padStart(2, "0")}</span>
        <b>${it.title}</b><small>${it.catName}</small>
      </figcaption>`;
    grid.appendChild(fig);
  });
  registerReveal(grid);

  // фильтр
  $$(".filter").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".filter").forEach((b) => { b.classList.toggle("is-active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
      const f = btn.dataset.filter;
      $$(".g-item", grid).forEach((el) => {
        const show = f === "all" || el.dataset.cat === f;
        el.classList.toggle("is-hidden", !show);
        el.classList.remove("is-entering");
        if (show) { void el.offsetWidth; el.classList.add("is-entering", "is-visible"); }
      });
    });
  });

  // лайтбокс
  const lb = $("#lightbox"), lbImg = $("#lightboxImg"), lbCap = $("#lightboxCaption");
  let lbIndex = 0, lastFocus = null;
  const visibleIdx = () => $$(".g-item:not(.is-hidden)", grid).map((el) => +el.dataset.index);
  const showLb = (i) => {
    lbIndex = i;
    const it = galleryItems[i];
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
    lbImg.src = it.full; lbImg.alt = it.alt;
    lbCap.textContent = `${it.title} · ${it.catName} · иллюстративное фото, Pexels`;
  };
  const openLb = (i) => { lastFocus = document.activeElement; showLb(i); lb.hidden = false; document.body.classList.add("is-locked"); $(".lightbox__close").focus(); };
  const closeLb = () => { lb.hidden = true; document.body.classList.remove("is-locked"); lastFocus && lastFocus.focus(); };
  const stepLb = (dir) => { const v = visibleIdx(); const pos = v.indexOf(lbIndex); showLb(v[(pos + dir + v.length) % v.length]); };

  grid.addEventListener("click", (e) => { const f = e.target.closest(".g-item"); if (f) openLb(+f.dataset.index); });
  grid.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("g-item")) { e.preventDefault(); openLb(+e.target.dataset.index); } });
  $(".lightbox__close").addEventListener("click", closeLb);
  $(".lightbox__nav--prev").addEventListener("click", () => stepLb(-1));
  $(".lightbox__nav--next").addEventListener("click", () => stepLb(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) stepLb(dx < 0 ? 1 : -1);
    touchX = null;
  });

  /* =========================================================
     Бронирование
     ========================================================= */
  const modal = $("#booking");
  const form = $("#bookingForm");
  form.querySelector('[type="submit"]').disabled = false; // скрипт работает — форму можно отправлять
  const success = $("#bookingSuccess");
  const totalEl = $("#bookingTotal");

  // [день, ночь]; 9 = ночной пакет (цена фиксированная)
  const PRICES = {
    standard: { 1: [150, 120], 3: [390, 320], 5: [590, 490], 9: [690, 690] },
    pro:      { 1: [220, 180], 3: [590, 480], 5: [890, 740], 9: [990, 990] },
    vip:      { 1: [350, 290], 3: [950, 790], 5: [1490, 1240], 9: [1590, 1590] },
    ps5:      { 1: [400, 320], 3: [1090, 870], 5: [1690, 1350], 9: [2190, 2190] },
  };
  const PACKAGE_HOURS = { "1 час": "1", "3 часа": "3", "5 часов": "5", "Ночь": "9" };

  const pad = (n) => String(n).padStart(2, "0");
  const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const isNight = (time) => {
    if (!time) return false;
    const hh = parseInt(time.split(":")[0], 10);
    return hh >= 22 || hh < 8;
  };

  const calcTotal = () => {
    const zone = form.zone.value;
    const hours = form.hours.value;
    const seats = parseInt(form.seats.value, 10) || 1;
    const idx = isNight(form.time.value) ? 1 : 0;
    const table = PRICES[zone];
    const base = table[hours] ? table[hours][idx] : table[1][idx] * parseInt(hours, 10);
    const total = base * seats;
    totalEl.textContent = total.toLocaleString("ru-RU") + " ₽";
    totalEl.classList.remove("is-changing"); void totalEl.offsetWidth; totalEl.classList.add("is-changing");
    return total;
  };
  totalEl.style.display = "inline-block";
  totalEl.addEventListener("animationend", () => totalEl.classList.remove("is-changing"));
  // используем ту же анимацию, что и у цен
  const styleFlip = document.createElement("style");
  styleFlip.textContent = "#bookingTotal.is-changing{animation:num-flip .45s cubic-bezier(.22,1,.36,1)}";
  document.head.appendChild(styleFlip);

  const resetDefaults = () => {
    const now = new Date();
    form.date.min = toDateStr(now);
    const max = new Date(now); max.setDate(max.getDate() + 60);
    form.date.max = toDateStr(max);
    if (!form.date.value) form.date.value = toDateStr(now);
    if (!form.time.value) {
      const next = new Date(now.getTime() + 60 * 60 * 1000);
      form.time.value = `${pad(next.getHours())}:00`;
    }
  };

  let modalLastFocus = null;
  const openBooking = (trigger) => {
    modalLastFocus = document.activeElement;
    form.hidden = false; success.hidden = true;
    resetDefaults();
    if (trigger && trigger.dataset.zone) { const r = form.querySelector(`input[name="zone"][value="${trigger.dataset.zone}"]`); if (r) r.checked = true; }
    if (trigger && trigger.dataset.package) form.hours.value = PACKAGE_HOURS[trigger.dataset.package] || "2";
    if (trigger && trigger.dataset.package === "Ночь") form.time.value = "22:00";
    applySeatRules();
    calcTotal();
    modal.hidden = false; modal.classList.remove("is-closing");
    document.body.classList.add("is-locked");
    setTimeout(() => form.name.focus({ preventScroll: true }), 60);
  };
  const closeBooking = () => {
    if (modal.hidden) return;
    modal.classList.add("is-closing");
    setTimeout(() => {
      modal.hidden = true; modal.classList.remove("is-closing");
      if (!nav.classList.contains("is-open")) document.body.classList.remove("is-locked");
      modalLastFocus && modalLastFocus.focus({ preventScroll: true });
    }, 280);
  };

  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-open-booking]");
    if (opener) { e.preventDefault(); setMenu(false); openBooking(opener); return; }
    if (e.target.closest("[data-close-booking]")) closeBooking();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!lb.hidden) closeLb();
      else if (!modal.hidden) closeBooking();
      else if (nav.classList.contains("is-open")) setMenu(false);
    }
    if (!lb.hidden && e.key === "ArrowRight") stepLb(1);
    if (!lb.hidden && e.key === "ArrowLeft") stepLb(-1);
    // удержание фокуса внутри модалки
    if (e.key === "Tab" && !modal.hidden) {
      const f = $$("button, input, select, a[href]", $(".modal__dialog")).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // счётчик мест: лимит и подпись зависят от зоны (VIP-комната — 4 места, PS5 — считаем консоли)
  const SEAT_RULES = {
    standard: { max: 8, label: "Количество мест" },
    pro:      { max: 8, label: "Количество мест" },
    vip:      { max: 4, label: "Мест в комнате" },
    ps5:      { max: 2, label: "Количество консолей" },
  };
  const seatsLabel = $("#seatsLabel");
  const applySeatRules = () => {
    const rule = SEAT_RULES[form.zone.value];
    form.seats.max = rule.max;
    if (+form.seats.value > rule.max) form.seats.value = rule.max;
    seatsLabel.innerHTML = `${rule.label} <small>(до ${rule.max})</small>`;
  };
  $$(".stepper button").forEach((b) => b.addEventListener("click", () => {
    const inp = form.seats;
    const max = SEAT_RULES[form.zone.value].max;
    inp.value = Math.max(1, Math.min(max, (parseInt(inp.value, 10) || 1) + parseInt(b.dataset.step, 10)));
    calcTotal();
  }));
  form.addEventListener("change", (e) => {
    if (e.target.name === "zone") applySeatRules();
    if (e.target.name === "hours" && e.target.value === "9") form.time.value = "22:00";
    calcTotal();
  });
  form.time.addEventListener("input", calcTotal);

  // маска телефона
  const phone = form.phone;
  const formatPhone = (val) => {
    let d = val.replace(/\D/g, "");
    if (!d) return "";
    if (d[0] === "8") d = "7" + d.slice(1);
    if (d[0] !== "7") d = "7" + d;
    d = d.slice(0, 11);
    let out = "+7";
    if (d.length > 1) out += " (" + d.slice(1, 4);
    if (d.length >= 4) out += ")";
    if (d.length > 4) out += " " + d.slice(4, 7);
    if (d.length > 7) out += "-" + d.slice(7, 9);
    if (d.length > 9) out += "-" + d.slice(9, 11);
    return out;
  };
  phone.addEventListener("input", () => { phone.value = formatPhone(phone.value); });
  phone.addEventListener("focus", () => { if (!phone.value) phone.value = "+7 ("; });
  phone.addEventListener("blur", () => { if (phone.value.replace(/\D/g, "").length <= 1) phone.value = ""; });

  // валидация
  const setError = (input, msg) => {
    const field = input.closest(".field");
    const err = field ? $(".field__error", field) : $(`.field__error[data-for="${input.name}"]`);
    if (field) field.classList.toggle("has-error", !!msg);
    if (err) err.textContent = msg || "";
    return !msg;
  };
  const validators = {
    name: (v) => v.trim().length < 2 ? "Введите имя (минимум 2 символа)" : /[^a-zа-яё\s-]/i.test(v.trim()) ? "Имя может содержать только буквы" : "",
    phone: (v) => v.replace(/\D/g, "").length !== 11 ? "Введите номер полностью" : "",
    date: (v) => {
      if (!v) return "Выберите дату";
      if (v < form.date.min) return "Дата уже прошла";
      if (v > form.date.max) return "Бронь доступна на 60 дней вперёд";
      return "";
    },
    time: (v) => {
      if (!v) return "Укажите время";
      if (form.date.value === toDateStr(new Date())) {
        const [hh, mm] = v.split(":").map(Number);
        const t = new Date(); t.setHours(hh, mm, 0, 0);
        if (t < new Date(Date.now() - 5 * 60 * 1000)) return "Это время уже прошло";
      }
      return "";
    },
  };
  ["name", "phone", "date", "time"].forEach((n) => {
    form[n].addEventListener("blur", () => setError(form[n], validators[n](form[n].value)));
    form[n].addEventListener("input", () => { if (form[n].closest(".field").classList.contains("has-error")) setError(form[n], validators[n](form[n].value)); });
  });
  form.agree.addEventListener("change", () => setError(form.agree, form.agree.checked ? "" : "Необходимо согласие"));

  const zoneNames = { standard: "Standard", pro: "Pro", vip: "VIP Bootcamp", ps5: "PS5" };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    let firstBad = null;
    ["name", "phone", "date", "time"].forEach((n) => {
      const valid = setError(form[n], validators[n](form[n].value));
      if (!valid && !firstBad) firstBad = form[n];
      ok = valid && ok;
    });
    const agreed = setError(form.agree, form.agree.checked ? "" : "Необходимо согласие");
    if (!agreed && !firstBad) firstBad = form.agree;
    ok = ok && agreed;
    if (!ok) { firstBad.focus(); return; }

    const data = {
      id: Date.now().toString(36).toUpperCase(),
      zone: form.zone.value,
      name: form.name.value.trim(),
      phone: form.phone.value,
      date: form.date.value,
      time: form.time.value,
      hours: form.hours.value,
      seats: form.seats.value,
      total: calcTotal(),
      createdAt: new Date().toISOString(),
    };

    // Демонстрация: заявка сохраняется в localStorage.
    // Для реального сайта отправьте data на свой сервер / в Telegram-бота через fetch().
    try {
      const all = JSON.parse(localStorage.getItem("noctis_bookings") || "[]");
      all.push(data);
      localStorage.setItem("noctis_bookings", JSON.stringify(all));
    } catch (_) { /* приватный режим — просто пропускаем */ }

    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true; btn.textContent = "Отправляем…";
    setTimeout(() => {
      btn.disabled = false; btn.textContent = "Отправить заявку";
      const [y, m, d] = data.date.split("-");
      const hoursText = data.hours === "9" ? "ночной пакет" : `${data.hours} ч.`;
      const unit = data.zone === "ps5" ? "консолей" : "мест";
      $("#successText").textContent = `${data.name}, демо-бронь №${data.id}: ${zoneNames[data.zone]}, ${d}.${m}.${y} в ${data.time}, ${hoursText}, ${unit}: ${data.seats}, ≈ ${data.total.toLocaleString("ru-RU")} ₽.`;
      form.hidden = true; success.hidden = false;
      form.reset();
      form.date.value = ""; form.time.value = "";
      $$(".field", form).forEach((f) => f.classList.remove("has-error"));
      toast("✓ Демо-заявка сохранена в браузере");
    }, 900);
  });

  /* =========================================================
     Нижняя панель брони (телефоны и планшеты, ≤960px)
     Показывается, когда главный экран прокручен, и прячется:
     у блока контактов (там своя кнопка), поверх модалки,
     лайтбокса и открытого меню.
     ========================================================= */
  const bar = $("#bookBar");
  const barBtn = $(".book-bar__btn", bar);
  const barMq = window.matchMedia("(max-width: 960px)");
  const barState = { pastHero: false, nearEnd: false };

  // актуальная минимальная цена: Standard, 1 час, по текущему времени суток
  const updateBarPrice = () => {
    const night = isNight(`${new Date().getHours()}:00`);
    $("#bookBarPrice").textContent = PRICES.standard[1][night ? 1 : 0];
    $("#bookBarPeriod").textContent = night ? "Сейчас · ночь" : "Сейчас · день";
  };
  updateBarPrice();
  setInterval(updateBarPrice, 60 * 1000);

  const updateBar = () => {
    const show = barMq.matches && barState.pastHero && !barState.nearEnd &&
      modal.hidden && lb.hidden && !nav.classList.contains("is-open");
    bar.classList.toggle("is-shown", show);
    bar.setAttribute("aria-hidden", String(!show));
    barBtn.tabIndex = show ? 0 : -1;
    document.body.classList.toggle("has-book-bar", show);
  };

  new IntersectionObserver(([e]) => {
    // «прокрутил главный экран» = нижний край баннера ушёл выше середины экрана
    barState.pastHero = !e.isIntersecting && e.boundingClientRect.top < 0;
    updateBar();
  }, { rootMargin: "0px 0px -50% 0px" }).observe($("#hero"));

  new IntersectionObserver(([e]) => { barState.nearEnd = e.isIntersecting; updateBar(); })
    .observe($("#contacts"));

  // следим за модалкой, лайтбоксом и меню, не трогая их код
  const barWatch = new MutationObserver(updateBar);
  barWatch.observe(modal, { attributes: true, attributeFilter: ["hidden"] });
  barWatch.observe(lb, { attributes: true, attributeFilter: ["hidden"] });
  barWatch.observe(nav, { attributes: true, attributeFilter: ["class"] });
  barMq.addEventListener("change", updateBar);

  /* ---------- Тост ---------- */
  const toastEl = $("#toast");
  let toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-shown");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("is-shown"), 3000);
  }
})();
