/* Posada del Paraíso · v5 — un día en la posada */
(() => {
  let tabBar = () => {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const WA = 'https://wa.me/5493544304800?text=';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // completa las imágenes diferidas (data-srcset / data-src) dentro de un elemento
  const hydrate = el => {
    if (!el) return;
    $$('source[data-srcset]', el).forEach(s => { s.srcset = s.dataset.srcset; s.removeAttribute('data-srcset'); });
    $$('img[data-src]', el).forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  };

  /* ============ HERO: el paso del día ============ */
  const hero = $('.hero'), frames = $$('.frame', hero);
  const sun = $('#sun'), arc = $('#arcPath'), svg = $('.hero__arc');
  const moon = document.createElement('span'); moon.className = 'hero__moon'; moon.setAttribute('aria-hidden', 'true'); sun.after(moon);
  const SUN = { dawn: .07, morning: .24, noon: .5, golden: .72, sunset: .9, night: 1.04 };
  const DUR = [3.2, 2.9, 2.9, 2.9, 2.9, 3.4];   // segundos entre un momento y el siguiente (el fundido dura 2,2 s y se superpone)
  let cur = 0, arcLen = 0;
  const place = (el, t) => {
    if (!svg.getBoundingClientRect().width) return;
    const p = arc.getPointAtLength(clamp(t, 0, 1.06) * arcLen), r = svg.getBoundingClientRect(), h = hero.getBoundingClientRect();
    el.style.transform = `translate(${r.left - h.left + p.x / 1000 * r.width}px,${r.top - h.top + p.y / 260 * r.height}px)`;
  };
  const sky = () => {
    const tone = frames[cur].dataset.tone;
    hero.dataset.tone = tone; place(sun, SUN[tone]); place(moon, .3);
  };
  const go = i => {
    cur = (i + frames.length) % frames.length;
    hydrate(frames[cur]); hydrate(frames[(cur + 1) % frames.length]);
    const prev = frames.find(f => f.classList.contains('is-on'));
    frames.forEach((f, k) => f.classList.toggle('is-on', k === cur));
    frames[cur].classList.add('is-move');
    // la foto que se va sigue moviéndose mientras se funde, y vuelve a su punto de partida cuando ya no se ve
    if (prev && prev !== frames[cur]) setTimeout(() => prev.classList.remove('is-move'), 2400);
    sky();
  };
  hero.dataset.tone = frames[0].dataset.tone;
  // avanza solo; se detiene si el hero no se ve, si la pestaña está oculta o con movimiento reducido
  const tick = () => {
    setTimeout(() => {
      if (!calm.matches && !document.hidden && !hero.classList.contains('is-off')) go(cur + 1);
      tick();
    }, DUR[cur] * 1000);
  };
  // las fotos del resto del día se piden después de la carga, para no competir con la primera
  // el paso del día arranca cuando la persona interactúa o a los pocos segundos, para no competir con la carga
  let started = false;
  const start = () => {
    if (started) return; started = true;
    ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'].forEach(e => removeEventListener(e, start));
    hydrate(frames[1]); tick();
  };
  addEventListener('load', () => {
    arcLen = arc.getTotalLength();
    requestAnimationFrame(() => { sky(); requestAnimationFrame(() => hero.classList.add('is-ready')); });
    ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'].forEach(e => addEventListener(e, start, { passive: true }));
    setTimeout(start, 4000);
    if (!calm.matches) { const im = $('img', frames[0]); getComputedStyle(im).transform; requestAnimationFrame(() => requestAnimationFrame(() => frames[0].classList.add('is-move'))); }
  });
  addEventListener('resize', () => { if (arcLen) sky(); }, { passive: true });

  /* ============ menú: aparece al volver hacia arriba ============ */
  const nav = $('#nav'), fab = $('.fab'), toggle = $('.nav__toggle');
  let lastY = scrollY, heroH = 0;
  const closeMenu = () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', String(open));
  });
  $$('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); toggle.focus(); } });

  /* ============ parque: cinta que avanza sola, sin fin, con flechas ============ */
  const park = $('.park'), track = $('#parkTrack'), view = $('.park__view');
  [...track.children].forEach((li, i) => {
    const f = $('figure', li), im = $('img', li), src = $('source[type="image/webp"]', li);
    Object.assign(f.dataset, { lb: 'parque', i, srcset: src ? src.srcset : im.src, alt: im.alt, w: im.getAttribute('width'), h: im.getAttribute('height') });
    const z = document.createElement('button'); z.type = 'button'; z.className = 'stop__zoom'; z.setAttribute('aria-label', 'Ver la foto completa: ' + im.alt); f.prepend(z);
  });
  [...track.children].forEach(li => {
    const c = li.cloneNode(true), f = $('figure', c); c.setAttribute('aria-hidden', 'true');
    f.removeAttribute('data-lb'); $('.stop__zoom', f).tabIndex = -1; track.append(c);
  });
  const SPEED = 22;                       // px por segundo: lento, para mirar
  let pos = 0, loop = 0, last = 0, from = 0, to = 0, t0 = 0, visible = false, hover = false, drag = null;
  const measure = () => { const n = track.children.length / 2; loop = track.children[n].offsetLeft - track.children[0].offsetLeft; };
  const wrapPos = () => { if (loop) pos = ((pos % loop) + loop) % loop; };
  const step = () => { const a = track.children[0], b = track.children[1]; return b.offsetLeft - a.offsetLeft; };
  const frame = now => {
    const dt = Math.min(64, now - (last || now)); last = now;
    if (t0) {                                        // desplazamiento por flecha: suave, ~0,7 s
      const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      pos = from + (to - from) * e; if (k === 1) t0 = 0;
    } else if (!drag && !hover && !calm.matches && !document.hidden) pos += SPEED * dt / 1000;
    wrapPos(); track.style.transform = `translate3d(${-pos}px,0,0)`;
    if (visible) requestAnimationFrame(frame); else last = 0;
  };
  const nudge = dir => { measure(); from = pos; to = pos + dir * step(); t0 = performance.now(); };
  $('.park__prev').addEventListener('click', () => nudge(-1));
  $('.park__next').addEventListener('click', () => nudge(1));
  view.addEventListener('mouseenter', () => { hover = true; });
  view.addEventListener('mouseleave', () => { hover = false; });
  view.addEventListener('focusin', () => { hover = true; });
  view.addEventListener('focusout', () => { hover = false; });
  // arrastrar con el dedo o el mouse
  view.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, p: pos, moved: false }; t0 = 0; });
  addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 4) { drag.moved = true; view.classList.add('is-drag'); }
    pos = drag.p - dx;
  }, { passive: true });
  let dragged = false;
  addEventListener('pointerup', () => { if (drag) { dragged = drag.moved; drag = null; view.classList.remove('is-drag'); } });
  addEventListener('pointercancel', () => { drag = null; view.classList.remove('is-drag'); });
  new IntersectionObserver(([en]) => {
    const was = visible; visible = en.isIntersecting;
    if (visible && !was) { measure(); requestAnimationFrame(frame); }
  }, { rootMargin: '100px' }).observe(park);
  addEventListener('load', measure);

  /* ============ parallax suave ============ */
  const plx = $$('.parallax, .parallax-bg');
  const parallax = () => {
    if (calm.matches) return;
    plx.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height); // -0.5 … 0.5
      el.style.setProperty('--py', (p * (el.classList.contains('parallax-bg') ? -14 : -8)).toFixed(2) + '%');
    });
  };

  let ticking = false;
  const onScroll = () => {
    const y = scrollY; if (!heroH) heroH = hero.offsetHeight;
    const past = y > heroH * .85;
    nav.classList.toggle('is-on', past && (y < lastY || nav.classList.contains('is-open')));
    fab.classList.toggle('is-on', y > innerHeight * .6);
    lastY = y; parallax(); ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  let rz;
  addEventListener('resize', () => { heroH = 0; clearTimeout(rz); rz = setTimeout(() => { measure(); onScroll(); tabBar(); }, 150); }, { passive: true });
  addEventListener('load', onScroll);

  // lo que no se ve al cargar se arma cuando el navegador está libre
  const later = () => {
  /* ============ entradas al hacer scroll ============ */
  // títulos: palabra por palabra
  $$('.reveal-lines').forEach(h => {
    let i = 0;
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(' '); return; }
          const w = document.createElement('span'), s = document.createElement('span');
          w.className = 'w'; s.textContent = t; s.style.setProperty('--i', Math.min(i++, 18)); w.append(s); frag.append(w);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) walk(c);
    });
    walk(h);
  });
  // escalonado dentro de cada grupo
  $$('.facts, .exp__track, .book__more').forEach(g => [...g.children].forEach((c, k) => { c.classList.add('reveal'); c.style.setProperty('--i', k); }));
  const seen = $$('.reveal, .reveal-lines, .reveal-img');
  if ('IntersectionObserver' in window && !calm.matches) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    seen.forEach(el => io.observe(el));
    // el hero no anima si no se ve: ahorra batería
    new IntersectionObserver(([e]) => hero.classList.toggle('is-off', !e.isIntersecting)).observe(hero);
  } else seen.forEach(el => el.classList.add('is-in'));

  /* ============ lightbox ============ */
  const lb = $('#lb'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbCount = $('#lbCount');
  let group = [], idx = 0, opener = null;
  const NOCAP = new Set(['parque', 'salon-fotos']);
  const show = i => {
    idx = (i + group.length) % group.length;
    const b = group[idx];
    lbImg.removeAttribute('src');
    lbImg.srcset = b.dataset.srcset; lbImg.alt = b.dataset.alt; lbImg.width = b.dataset.w; lbImg.height = b.dataset.h;
    lbCap.textContent = NOCAP.has(b.dataset.lb) ? '' : b.dataset.alt; lbCap.hidden = !lbCap.textContent; lbCount.textContent = `${idx + 1} / ${group.length}`;
  };
  const openLb = (id, i, from) => { group = $$(`[data-lb="${id}"]`); opener = from; show(i); lb.showModal(); };
  $$('.gal__btn').forEach(b => b.addEventListener('click', () => openLb(b.dataset.lb, +b.dataset.i, b)));
  // parque: un toque (sin arrastrar) abre la foto entera
  view.addEventListener('click', e => {
    const f = e.target.closest('.stop figure'); if (!f || dragged) { dragged = false; return; }
    openLb('parque', +f.dataset.i, $('.stop__zoom', f) || f);
  });
  $$('.lb__nav', lb).forEach(n => n.addEventListener('click', () => show(idx + +n.dataset.dir)));
  $('.lb__close', lb).addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('close', () => opener && opener.focus());
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
  const swipe = (el, fn) => {
    let x = null;
    el.addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', e => { if (x === null) return; const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 45) fn(d < 0 ? 1 : -1); x = null; });
  };
  swipe(lb, d => show(idx + d));

  /* ============ habitaciones: pestañas + diapositivas ============ */
  const tabs = $$('[role=tab]'), bar = $('.tabs__bar');
  tabBar = function () {
    const t = tabs.find(x => x.getAttribute('aria-selected') === 'true');
    if (!t) return;
    bar.style.setProperty('--x', t.offsetLeft + 'px'); bar.style.setProperty('--w', t.offsetWidth + 'px');
  };

  $$('.room').forEach(room => {
    const slides = $$('.slide', room), count = $('.room__count', room);
    const bars = document.createElement('div'); bars.className = 'room__bars'; bars.setAttribute('aria-hidden', 'true');
    bars.innerHTML = slides.map(() => '<i></i>').join(''); $('.room__stage', room).append(bars);
    let n = 0;
    room.go = i => {
      n = (i + slides.length) % slides.length;
      hydrate(slides[n]); hydrate(slides[(n + 1) % slides.length]);
      slides.forEach((s, k) => s.classList.toggle('is-on', k === n));
      [...bars.children].forEach((b, k) => { b.classList.toggle('is-on', k === n); b.classList.toggle('is-past', k < n); });
      count.textContent = `${String(n + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    };
    $('.room__arrow--prev', room).addEventListener('click', () => room.go(n - 1));
    $('.room__arrow--next', room).addEventListener('click', () => room.go(n + 1));
    $('.room__zoom', room).addEventListener('click', e => openLb(slides[0].dataset.lb, n, e.currentTarget));
    swipe($('.room__stage', room), d => room.go(n + d));
    room.go(0);
  });
  const select = t => {
    tabs.forEach(x => {
      const on = x === t, panel = $('#' + x.getAttribute('aria-controls'));
      x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; panel.hidden = !on;
      if (on) panel.go(0);
    });
    tabBar();
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!m) return;
      e.preventDefault(); const nx = tabs[(k + m + tabs.length) % tabs.length]; select(nx); nx.focus();
    });
  });
  tabBar(); document.fonts && document.fonts.ready.then(tabBar);

  /* ============ carriles horizontales: flechas, arrastre y progreso ============ */
  const lane = (el, arrows, barEl, onMove) => {
    const items = [...el.children];
    const step = () => items[1] ? items[1].offsetLeft - items[0].offsetLeft : el.clientWidth;
    arrows.forEach(a => a.addEventListener('click', () => el.scrollBy({ left: step() * +a.dataset.dir, behavior: calm.matches ? 'auto' : 'smooth' })));
    const upd = () => {
      const m = el.scrollWidth - el.clientWidth;
      if (barEl) barEl.style.setProperty('--p', m ? clamp(.15 + .85 * el.scrollLeft / m, 0, 1) : 1);
      if (onMove) onMove(Math.round(el.scrollLeft / step()));
    };
    el.addEventListener('scroll', upd, { passive: true }); upd();
    // arrastre con mouse (en táctil ya es nativo)
    let sx = null, sl = 0, moved = false;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; sx = e.clientX; sl = el.scrollLeft; moved = false; });
    addEventListener('pointermove', e => {
      if (sx === null) return; const d = e.clientX - sx;
      if (Math.abs(d) > 4) { moved = true; el.classList.add('is-drag'); } el.scrollLeft = sl - d;
    });
    addEventListener('pointerup', () => { if (sx === null) return; sx = null; el.classList.remove('is-drag'); });
    el.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    el.addEventListener('dragstart', e => e.preventDefault());
  };
  lane($('#expTrack'), $$('.exp__nav .arrow'), $('#expBar'));
  // detalle de cada experiencia en una ventana
  const xd = $('#expDlg'), xdImg = $('#xdImg'), xdInfo = $('#xdInfo'), xdFig = $('.xd__fig', xd), xdSlides = $('#xdSlides');
  const xdDots = $('.xd__dots', xd), xdPrev = $('.xd__nav--prev', xd), xdNext = $('.xd__nav--next', xd);
  // varias fotos: se deslizan de a una (con el dedo, las flechas o los puntos)
  const xdN = () => xdSlides.children.length, xdAt = () => Math.round(xdSlides.scrollLeft / (xdSlides.clientWidth || 1));
  const xdGo = i => xdSlides.scrollTo({ left: clamp(i, 0, xdN() - 1) * xdSlides.clientWidth, behavior: calm.matches ? 'auto' : 'smooth' });
  const xdSync = () => { const i = xdAt(); [...xdDots.children].forEach((d, k) => d.setAttribute('aria-current', k === i)); xdPrev.disabled = i <= 0; xdNext.disabled = i >= xdN() - 1; };
  xdSlides.addEventListener('scroll', () => requestAnimationFrame(xdSync), { passive: true });
  xdPrev.addEventListener('click', () => xdGo(xdAt() - 1)); xdNext.addEventListener('click', () => xdGo(xdAt() + 1));
  let xdFrom = null;
  $$('.card__btn').forEach(b => b.addEventListener('click', () => {
    const card = b.closest('.card'), img = $('img', b);
    xdImg.src = img.currentSrc || img.src; xdImg.alt = img.alt;
    $('#xdNum').textContent = $('.card__n', b).textContent;
    $('#xdTitle').textContent = $('h3', b).textContent;
    xdInfo.replaceChildren(...[...$('.card__info', card).children].filter(n => !n.matches('.card__pics')).map(n => n.cloneNode(true)));
    // algunas experiencias suman una segunda foto
    $$('.xd__extra', xdSlides).forEach(n => n.remove());
    const extra = $$('.card__pics picture', card).map(p => { const c = p.cloneNode(true); c.classList.add('xd__extra'); return c; });
    xdSlides.append(...extra); xdSlides.scrollLeft = 0;
    const many = extra.length > 0; xdDots.hidden = xdPrev.hidden = xdNext.hidden = !many;
    xdDots.replaceChildren(...(many ? [...xdSlides.children].map((_, k) => { const d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', `Foto ${k + 1} de ${xdN()}`); d.addEventListener('click', () => xdGo(k)); return d; }) : []));
    xdSync();
    xdFrom = b; xd.showModal();
  }));
  $('.xd__close', xd).addEventListener('click', () => xd.close());
  xd.addEventListener('click', e => { if (e.target === xd) xd.close(); });
  xd.addEventListener('close', () => xdFrom && xdFrom.focus());
  const vNow = $('#vNow'), vTrack = $('#vTrack');
  lane(vTrack, $$('.voices__nav .arrow'), null, i => { vNow.textContent = clamp(i + 1, 1, vTrack.children.length); });

  };
  ('requestIdleCallback' in window ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200))(later);

  /* ============ armá tu consulta ============ */
  const fIn = $('#fIn'), fOut = $('#fOut'), fPax = $('#fPax'), fDog = $('#fDog'), warn = $('#fWarn'), bubble = $('#bubble'), send = $('#sendWa');
  const iso = d => d.toISOString().slice(0, 10);
  const today = new Date(); fIn.min = iso(today); fOut.min = iso(new Date(+today + 864e5));
  const fmt = v => v ? new Date(v + 'T12:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long' }) : '';
  let pax = 2;
  const [minus, plus] = $$('.stepper button');
  const say = m => { warn.textContent = m; warn.hidden = !m; };
  const build = (msg = '') => {
    const unit = $('input[name=unit]:checked'), max = +(unit.dataset.max || 4);
    const name = unit.nextElementSibling.textContent;
    // el contador nunca pasa la capacidad de la habitación elegida
    if (pax > max) { pax = max; fPax.textContent = pax; msg = `${name} es para hasta ${max} personas: bajamos el número a ${max}.`; }
    minus.setAttribute('aria-disabled', pax <= 1); plus.setAttribute('aria-disabled', pax >= max);
    // la salida no puede ser antes ni el mismo día que la llegada
    if (fIn.value) fOut.min = iso(new Date(+new Date(fIn.value + 'T12:00') + 864e5));
    if (fOut.value && fIn.value && fOut.value <= fIn.value) { fOut.value = ''; msg = 'La salida tiene que ser después de la llegada. Elegí otra fecha de salida.'; }
    say(msg);
    let t = 'Hola! Quiero consultar disponibilidad en Posada del Paraíso';
    if (fIn.value && fOut.value) {
      const n = Math.round((new Date(fOut.value) - new Date(fIn.value)) / 864e5);
      t += ` del ${fmt(fIn.value)} al ${fmt(fOut.value)} (${n} ${n === 1 ? 'noche' : 'noches'})`;
    } else if (fIn.value) t += ` desde el ${fmt(fIn.value)}`;
    t += `, para ${pax} ${pax === 1 ? 'persona' : 'personas'}`;
    if (unit.value) t += `, en ${unit.value}`;
    t += '.';
    if (fDog.checked) t += ' Vamos con nuestro perro.';
    bubble.textContent = t; send.href = WA + encodeURIComponent(t);
  };
  $$('.stepper button').forEach(b => b.addEventListener('click', () => {
    const unit = $('input[name=unit]:checked'), max = +(unit.dataset.max || 4), step = +b.dataset.step;
    if (step > 0 && pax >= max) { build(unit.value ? `${unit.nextElementSibling.textContent} es para hasta ${max} personas.` : `Las habitaciones son para hasta ${max} personas.`); return; }
    pax = clamp(pax + step, 1, max); fPax.textContent = pax; build();
  }));
  $('#planner').addEventListener('change', () => build());
  build();

  /* ============ mapa: se carga cuando hace falta ============ */
  const map = $('#map');
  const loadMap = () => {
    if (map.querySelector('iframe')) return;
    const f = document.createElement('iframe');
    f.src = map.dataset.src; f.title = 'Mapa de Las Rabonas, Traslasierra'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    map.append(f); const b = map.querySelector('.map__load'); b && b.remove();
  };
  $('.map__load', map).addEventListener('click', loadMap);
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { loadMap(); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(map);
  }

  $('#year').textContent = new Date().getFullYear();
})();
