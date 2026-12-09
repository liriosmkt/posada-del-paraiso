/* Posada del Paraíso — v9 */
(() => {
  "use strict";
  const PHONE = "5493544304800";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = () => innerWidth <= 900;
  const waUrl = t => `https://wa.me/${PHONE}?text=${encodeURIComponent(t)}`;

  /* ---------- WhatsApp ---------- */
  const MSG = {
    base: "¡Hola Pablo! Vi la web de Posada del Paraíso y quiero consultar disponibilidad.",
    recorrido: "¡Hola Pablo! Recorrí la posada en la web y me encantó. ¿Tenés lugar para estas fechas: ___?",
    ubicacion: "¡Hola Pablo! ¿Me pasás la ubicación exacta de la posada?",
    faq: "¡Hola Pablo! Tengo una consulta sobre la posada: ",
    cierre: "¡Hola Pablo! Quiero reservar en Posada del Paraíso. Fechas: ___. Somos ___ personas."
  };
  $$("[data-wa]").forEach(a => { a.href = waUrl(MSG[a.dataset.wa] || MSG.base); a.target = "_blank"; a.rel = "noopener"; });

  const toast = $("#toast");
  const showToast = t => { toast.textContent = t; toast.classList.add("show"); clearTimeout(showToast.t); showToast.t = setTimeout(() => toast.classList.remove("show"), 2400); };

  /* fechas */
  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const fmt = v => new Date(v + "T12:00:00").toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
  const nightsBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const linkDates = (fIn, fOut) => {
    fIn.min = iso(new Date());
    const sync = () => {
      const base = fIn.value ? new Date(fIn.value + "T12:00:00") : new Date();
      base.setDate(base.getDate() + 1); fOut.min = iso(base);
      if (fIn.value && fOut.value && fOut.value <= fIn.value) fOut.value = "";
    };
    fIn.addEventListener("change", sync); sync();
  };
  const dateLines = (a, b) => {
    if (a && b) { const k = nightsBetween(a, b); return [`📅 Llegada: ${fmt(a)}`, `📅 Salida: ${fmt(b)} (${k} ${k === 1 ? "noche" : "noches"})`]; }
    if (a) return [`📅 Llegada: ${fmt(a)} · salida a definir`];
    return [];
  };

  /* =========================================================
     Portada: fotos que respiran (WebGL + máscara R/G/B)
     modo 0: la hamaca se mece · modo 1: los pastos con el viento
     ========================================================= */
  function cinemagraph(cv, src, maskSrc, mode, focus) {
    const scene = cv.closest(".scene");
    const gl = cv.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl || reduce) return;
    const vs = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
    const fs = `precision highp float;varying vec2 v;
      uniform sampler2D uImg,uMask;uniform vec2 uRes,uImgRes,uFocus;uniform float uT,uMode;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){
        vec2 uv=vec2(v.x,1.-v.y);
        float sr=uRes.x/uRes.y, ir=uImgRes.x/uImgRes.y;
        vec2 sc=sr>ir?vec2(1.,ir/sr):vec2(sr/ir,1.);
        vec2 c=clamp(sc*.5+(1.-sc)*uFocus,sc*.5,1.-sc*.5);
        vec2 iuv=c+(uv-.5)*sc;
        vec4 m=texture2D(uMask,iuv);
        vec2 d=vec2(0.);
        vec3 col;
        if(uMode<.5){
          float s=sin(uT*.95)*.8+sin(uT*.41+1.3)*.2;
          d.x+=m.r*s*.0085; d.y-=m.r*s*s*.0024;
          d.x+=m.b*sin(uT*.95-.9)*.006;
          float gust=.5+.5*sin(uT*.33+iuv.x*2.5);
          vec2 q=iuv*vec2(40.,32.)+vec2(uT*.8,uT*.4);
          d+=m.g*(vec2(n(q),n(q+17.3))-.5)*.0034*gust;
          col=texture2D(uImg,iuv-d).rgb;
          float dist=length((iuv-vec2(.35,.415))*vec2(ir,1.));
          col+=vec3(1.,.6,.24)*exp(-dist*6.5)*.12*(.85+.15*sin(uT*1.1));
        }else{
          float wave=sin(uT*1.15-iuv.x*5.)*.65+sin(uT*.52-iuv.x*2.2+1.7)*.35;
          float gust=.55+.45*sin(uT*.27+iuv.x*1.6);
          vec2 q=iuv*vec2(26.,18.)+vec2(uT*1.1,uT*.3);
          d.x+=m.g*(wave*.0105*gust+(n(q)-.5)*.004);
          d.y+=m.g*(n(q+9.1)-.5)*.0025;
          col=texture2D(uImg,iuv-d).rgb;
        }
        gl_FragColor=vec4(col,1.);
      }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const tex = (unit, img) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    };
    const load = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    Promise.all([load(src), load(maskSrc)]).then(([img, mask]) => {
      tex(0, img); tex(1, mask);
      gl.uniform1i(U("uImg"), 0); gl.uniform1i(U("uMask"), 1); gl.uniform1f(U("uMode"), mode);
      gl.uniform2f(U("uImgRes"), img.width, img.height);
      let visible = true; const t0 = performance.now();
      const size = () => {
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(U("uRes"), cv.width, cv.height);
        const f = focus(); gl.uniform2f(U("uFocus"), f[0], f[1]);
      };
      size(); addEventListener("resize", size);
      const frame = now => {
        if (!visible || document.hidden) return;
        if (!scene.dataset.off && getComputedStyle(scene).visibility !== "hidden") {
          gl.uniform1f(U("uT"), (now - t0) / 1000);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        requestAnimationFrame(frame);
      };
      new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) requestAnimationFrame(frame); }).observe(cv);
      document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) requestAnimationFrame(frame); });
      requestAnimationFrame(frame);
      setTimeout(() => scene.classList.add("is-gl"), 400);
    }).catch(() => {});
  }
  function heroGL() {
    cinemagraph($("#pastosGL"), "img/pileta-sierras-pastos.webp", "img/pastos-mask.png", 1, () => [.5, narrow() ? .7 : .62]);
    cinemagraph($("#heroGL"), "img/hamaca-atardecer.webp", "img/hamaca-mask.png", 0, () => [narrow() ? .7 : .62, .55]);
  }

  /* =========================================================
     Primera visita: la línea de las sierras se dibuja
     ========================================================= */
  function intro() {
    const html = document.documentElement;
    if (!html.classList.contains("intro")) return;
    const lock = on => { const l = window.__lenis; if (l) on ? l.stop() : l.start(); };
    lock(true); scrollTo(0, 0);
    setTimeout(() => html.classList.add("intro-out"), 1900);
    setTimeout(() => { html.classList.remove("intro", "intro-out"); lock(false); }, 2900);
  }

  /* =========================================================
     Quién te recibe: el texto se "escribe" al bajar
     ========================================================= */
  function splitWords() {
    const el = $("[data-words]"), nodes = [...el.childNodes];
    el.textContent = "";
    nodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.append(document.createTextNode(" ")); return; }
        const s = document.createElement("span"); s.className = "w"; s.textContent = part; el.append(s);
      });
      else { n.classList.add("w"); el.append(n); }
    });
    return { el, words: $$(".w", el) };
  }

  /* =========================================================
     Habitaciones: fotos con flechas (y deslizando en el celular)
     ========================================================= */
  function rooms() {
    $$(".room").forEach(room => {
      const stage = $(".room__stage", room), imgs = $$(":scope > img", stage), bars = $(".room__bars", stage), cap = $(".room__caption", stage);
      bars.innerHTML = imgs.map(() => "<i></i>").join("");
      const is = $$("i", bars);
      let i = 0;
      const show = n => {
        i = (n + imgs.length) % imgs.length;
        imgs.forEach((im, j) => { im.classList.toggle("on", j === i); if (Math.abs(j - i) <= 1 || j === imgs.length - 1) im.loading = "eager"; });
        is.forEach((b, j) => b.classList.toggle("on", j === i));
        cap.textContent = imgs[i].alt;
      };
      $(".room__arrow--prev", stage).addEventListener("click", () => show(i - 1));
      $(".room__arrow--next", stage).addEventListener("click", () => show(i + 1));
      $(".room__zoom", stage).addEventListener("click", () => openLight(imgs.map(im => ({ src: im.src, alt: im.alt })), i));
      let x0 = null, y0 = 0;
      stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      stage.addEventListener("touchend", e => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
      }, { passive: true });
      stage.tabIndex = 0;
      stage.addEventListener("keydown", e => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
      show(0);
      /* fechas + WhatsApp */
      const unit = room.dataset.unit, fIn = $(".rIn", room), fOut = $(".rOut", room), wa = $(".room__wa", room), nights = $(".room__nights", room);
      linkDates(fIn, fOut);
      const upMsg = () => {
        const dl = dateLines(fIn.value, fOut.value);
        const lines = [`¡Hola Pablo! Quiero consultar disponibilidad en la ${unit}.`, ...(dl.length ? ["", ...dl] : [])];
        const k = fIn.value && fOut.value ? nightsBetween(fIn.value, fOut.value) : 0;
        nights.textContent = k ? `${k} ${k === 1 ? "noche" : "noches"} · ingreso 14 h, salida 10 h` : "Elegí las fechas y el mensaje sale con ellas.";
        wa.href = waUrl(lines.join("\n"));
      };
      [fIn, fOut].forEach(el => el.addEventListener("change", upMsg)); upMsg();
      const vb = $(".room__video", room);
      if (vb) vb.addEventListener("click", () => openVideo(vb.dataset.video, unit));
    });
  }

  /* =========================================================
     Cómo llegar: elegís tu ciudad en el mapa (aproximado)
     ========================================================= */
  const ROUTES = {
    cba: { name: "Córdoba", km: "165", time: "Unas 2 h 45 min", via: "RN 20 · Camino de las Altas Cumbres · Mina Clavero · Nono", note: "El cruce de las Altas Cumbres tiene miradores. En colectivo son unas 3 h 45 min desde la Terminal." },
    ros: { name: "Rosario", km: "550", time: "Unas 6 h", via: "Autopista a Córdoba · Altas Cumbres · Mina Clavero · Nono", note: "Una parada en Carlos Paz o en las Altas Cumbres corta bien el viaje." },
    bsas: { name: "Buenos Aires", km: "860", time: "Unas 10 h", via: "Rosario · Córdoba · Altas Cumbres · Mina Clavero", note: "También hay colectivos directos desde Retiro y Liniers." },
    mza: { name: "Mendoza", km: "500", time: "Unas 6 h", via: "RN 7 · San Luis · Villa Dolores · RP 14 al norte", note: "Entrás al valle por el sur, sin cruzar las Altas Cumbres." }
  };
  function trip() {
    const btns = $$(".trip__city"), paths = $$(".trip__route");
    if (!btns.length) return;
    const set = k => {
      const r = ROUTES[k];
      btns.forEach(b => b.setAttribute("aria-pressed", b.dataset.from === k));
      paths.forEach(pa => { pa.classList.remove("on"); if (pa.dataset.r === k) { void pa.getBoundingClientRect(); pa.classList.add("on"); } });
      $("#tFrom").textContent = `Desde ${r.name}`; $("#tKm").textContent = r.km; $("#tTime").textContent = r.time;
      $("#tVia").textContent = r.via; $("#tNote").textContent = r.note;
      const panel = $(".trip__panel"); panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
    };
    btns.forEach(b => b.addEventListener("click", () => set(b.dataset.from)));
    set("cba");
  }

  /* =========================================================
     Lo que recomienda Pablo: mapa alrededor de la posada
     ========================================================= */
  function voices() {
  const tr = document.getElementById('vTrack'); if (!tr) return;
  const cards = [...tr.querySelectorAll('.voice')], dots = [...document.querySelectorAll('.voices__dot')];
  const [prev, next] = document.querySelectorAll('.voices__arrow');
  let cur = 0;
  const go = i => { i = Math.max(0, Math.min(cards.length - 1, i)); const c = cards[i]; tr.scrollTo({ left: c.offsetLeft - (tr.clientWidth - c.offsetWidth) / 2 }); };
  const mark = () => {
    const mid = tr.scrollLeft + tr.clientWidth / 2;
    let best = 0, d = 1e9;
    cards.forEach((c, i) => { const dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (dd < d) { d = dd; best = i; } });
    cur = best;
    cards.forEach((c, i) => { c.classList.toggle('is-on', i === cur); c.setAttribute('aria-hidden', i === cur ? 'false' : 'true'); });
    dots.forEach((b, i) => b.setAttribute('aria-current', i === cur ? 'true' : 'false'));
    prev.disabled = cur === 0; next.disabled = cur === cards.length - 1;
  };
  let raf; tr.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }, { passive: true });
  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  dots.forEach((b, i) => b.addEventListener('click', () => go(i)));
  cards.forEach((c, i) => c.addEventListener('click', () => { if (i !== cur) go(i); }));
  tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  addEventListener('resize', () => { tr.style.scrollBehavior = 'auto'; go(cur); tr.style.scrollBehavior = ''; });
  mark();
}

function guide() {
    const pts = $$(".radar__pt");
    const set = b => {
      pts.forEach(o => o.setAttribute("aria-pressed", o === b));
      $("#gName").textContent = $("span", b).textContent; $("#gTime").textContent = b.dataset.time; $("#gTip").textContent = b.dataset.tip;
      const im = $("#gImg"), cr = $("#gCredit");
      im.classList.remove("on"); im.onload = () => im.classList.add("on");
      im.src = b.dataset.img; im.alt = b.dataset.alt; if (im.complete) im.classList.add("on");
      cr.textContent = b.dataset.credit; cr.href = b.dataset.page;
      const c = $(".guide__card"); c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap");
    };
    pts.forEach(b => b.addEventListener("click", () => set(b)));
    set(pts[0]);
    /* precarga las otras fotos cuando la sección se acerca */
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { pts.forEach(b => { const i = new Image(); i.referrerPolicy = "no-referrer"; i.src = b.dataset.img; }); o.disconnect(); } }, { rootMargin: "600px 0px" }).observe($(".guide"));
  }

  /* =========================================================
     Modales
     ========================================================= */
  const lb = $("#lightbox"), vm = $("#vmodal");
  let lastFocus = null, lbSet = [], lbI = 0, lenis = null;
  const openModal = m => { lastFocus = document.activeElement; m.hidden = false; lenis && lenis.stop(); document.body.style.overflow = "hidden"; $(".modal__close", m).focus(); };
  const closeModal = m => { m.hidden = true; lenis && lenis.start(); document.body.style.overflow = ""; if (m === vm) $(".modal__video", vm).replaceChildren(); lastFocus && lastFocus.focus(); };
  const lbShow = () => { const im = $("img", lb), it = lbSet[lbI]; im.src = it.src; im.alt = it.alt || ""; $(".modal__count", lb).textContent = lbSet.length > 1 ? `${lbI + 1} de ${lbSet.length}` : ""; $$(".modal__nav", lb).forEach(b => b.hidden = lbSet.length < 2); };
  function openLight(set, i) { lbSet = set; lbI = i; lbShow(); openModal(lb); }
  $$(".modal__nav", lb).forEach(b => b.addEventListener("click", e => { e.stopPropagation(); lbI = (lbI + +b.dataset.dir + lbSet.length) % lbSet.length; lbShow(); }));
  function openVideo(id, title) {
    if (!/^[\w-]{11}$/.test(id)) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = `Video de la ${title}`; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true;
    $(".modal__video", vm).replaceChildren(f); openModal(vm);
  }
  [lb, vm].forEach(m => { $(".modal__close", m).addEventListener("click", () => closeModal(m)); m.addEventListener("click", e => { if (e.target === m) closeModal(m); }); });
  addEventListener("keydown", e => {
    if (e.key === "Escape") [lb, vm].forEach(m => { if (!m.hidden) closeModal(m); });
    if (!lb.hidden && (e.key === "ArrowRight" || e.key === "ArrowLeft") && lbSet.length > 1) { lbI = (lbI + (e.key === "ArrowRight" ? 1 : -1) + lbSet.length) % lbSet.length; lbShow(); }
  });

  /* =========================================================
     Armador de consulta
     ========================================================= */
  function planner() {
    const fIn = $("#fIn"), fOut = $("#fOut"), pax = $("#fPax"), dog = $("#fDog"), warn = $("#fWarn"), bubble = $("#bubble"), send = $("#sendWa");
    let n = 2;
    linkDates(fIn, fOut);
    const update = () => {
      $$("#fUnit input").forEach(r => {
        const max = +r.dataset.max || 9; r.disabled = n > max;
        if (r.disabled && r.checked) $("#fUnit input[value='']").checked = true;
      });
      warn.hidden = n < 3;
      warn.textContent = n === 4 ? "Para 4 personas, la opción es la Suite X1." : "Para 3 personas: Suite X1 o Suite X2.";
      const unit = $("#fUnit input:checked").value;
      const lines = ["¡Hola Pablo! 👋 Quiero consultar disponibilidad en Posada del Paraíso.", ""];
      const dl = dateLines(fIn.value, fOut.value);
      lines.push(...(dl.length ? dl : ["📅 Fechas: a definir"]));
      lines.push(`👥 Somos ${n} ${n === 1 ? "persona" : "personas"}`);
      lines.push(`🏡 ${unit ? "Me interesa: " + unit : "Habitación: la que esté disponible"}`);
      if (dog.checked) lines.push("🐶 Voy con mi perro");
      const txt = lines.join("\n");
      bubble.textContent = txt;
      bubble.classList.remove("pop"); void bubble.offsetWidth; bubble.classList.add("pop");
      send.href = waUrl(txt);
    };
    $$(".stepper button").forEach(b => b.addEventListener("click", () => { n = clamp(n + +b.dataset.step, 1, 4); pax.textContent = n; update(); }));
    [fIn, fOut, dog].forEach(el => el.addEventListener("change", update));
    $$("#fUnit input").forEach(r => r.addEventListener("change", update));
    update();
  }
  /* curvas de nivel (ubicación) */
  function topo(cv, seed) {
    const ctx = cv.getContext("2d");
    const W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight;
    if (!W || !H) return;
    const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 91.7) * 43758.5453; return s - Math.floor(s); };
    const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(rnd(xi, yi), rnd(xi + 1, yi), u), lerp(rnd(xi, yi + 1), rnd(xi + 1, yi + 1), u), v); };
    const f = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .3 + noise(x * 4.3, y * 4.3) * .15;
    const S = 12, cols = Math.ceil(W / S) + 1, rows = Math.ceil(H / S) + 1, sc = 1 / 340, g = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) g[j * cols + i] = f(i * S * sc, j * S * sc);
    for (let k = 0, lv = .18; lv < .9; lv += .045, k++) {
      ctx.beginPath(); ctx.strokeStyle = k % 5 === 0 ? "rgba(120,72,40,.24)" : "rgba(120,72,40,.11)"; ctx.lineWidth = k % 5 === 0 ? 1.2 : .8;
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = g[j * cols + i], b = g[j * cols + i + 1], c = g[(j + 1) * cols + i + 1], d = g[(j + 1) * cols + i];
        const idx = (a > lv) * 8 + (b > lv) * 4 + (c > lv) * 2 + (d > lv);
        if (idx === 0 || idx === 15) continue;
        const x = i * S, y = j * S;
        const T = [x + S * (lv - a) / (b - a), y], R = [x + S, y + S * (lv - b) / (c - b)], B = [x + S * (lv - d) / (c - d), y + S], L = [x, y + S * (lv - a) / (d - a)];
        const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
        switch (idx) {
          case 1: case 14: seg(L, B); break; case 2: case 13: seg(B, R); break;
          case 3: case 12: seg(L, R); break; case 4: case 11: seg(T, R); break;
          case 5: seg(L, T); seg(B, R); break; case 6: case 9: seg(T, B); break;
          case 7: case 8: seg(L, T); break; case 10: seg(T, R); seg(L, B); break;
        }
      }
      ctx.stroke();
    }
  }
  const drawTopos = () => $$(".topo").forEach((c, i) => topo(c, i + 3));

  /* incluido: la foto acompaña a lo que estás leyendo */
  function amenities() {
    const rows = $$(".amen__row"), frames = $$(".amen__frame img");
    const set = k => { rows.forEach((r, j) => r.classList.toggle("on", j === k)); frames.forEach((f, j) => { f.classList.toggle("on", j === k); if (Math.abs(j - k) <= 1) f.loading = "eager"; }); };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(rows.indexOf(e.target)); }), { rootMargin: "-46% 0px -46% 0px" });
    rows.forEach(r => io.observe(r));
  }

  /* revelados suaves */
  function reveals() {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, sib = $$(":scope > .rv", el.parentElement);
      el.style.transitionDelay = `${Math.max(0, sib.indexOf(el)) % 4 * 90}ms`;
      el.classList.add("in"); io.unobserve(el);
    }), { rootMargin: "0px 0px -8% 0px" });
    $$(".rv").forEach(el => io.observe(el));
    const rio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
    $$(".ridge").forEach(el => rio.observe(el));
  }

  /* =========================================================
     Scroll: la ventana, el texto, el recorrido, el cierre
     ========================================================= */
  function scrollFx() {
    const gsap = window.gsap, ST = window.ScrollTrigger, nav = $("#nav"), fab = $(".fab"), hero = $(".hero");
    const { el: storyEl, words } = splitWords();
    let lastY = 0;
    const onScroll = y => {
      const past = hero.getBoundingClientRect().bottom < innerHeight - 6;
      nav.classList.toggle("is-solid", past);
      nav.classList.toggle("is-hidden", past && y > lastY + 2);
      if (y < lastY - 2) nav.classList.remove("is-hidden");
      fab.classList.toggle("show", past);
      lastY = y;
    };
    if (!gsap || !ST || reduce) {
      addEventListener("scroll", () => onScroll(scrollY), { passive: true });
      words.forEach(w => w.classList.add("on"));
      if (!gsap || !ST) { const tr = $("#tourTrack"); $(".tour__pin").style.height = "auto"; tr.style.position = "relative"; tr.style.overflowX = "auto"; tr.style.padding = "240px var(--pad) 80px"; return; }
    }
    gsap.registerPlugin(ST);
    if (window.Lenis && !reduce) {
      lenis = window.__lenis = new Lenis({ lerp: .1, smoothWheel: true });
      lenis.on("scroll", e => { ST.update(); onScroll(e.scroll); });
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      document.documentElement.classList.add("lenis");
      $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => { const h = a.getAttribute("href"); const t = h.length > 1 && $(h); if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: h === "#top" ? 0 : -96, duration: 1.4 }); } }));
    } else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

    /* --- portada: la cámara se zambulle en los pastos y aparece el lugar --- */
    if (!reduce) {
      const scenes = $$(".scene"), caps = $$(".hero__cap"), copy = $(".hero__copy"), cue = $(".hero__cue"), bar = $(".hero__progress i");
      const blur = narrow() ? 8 : 14;
      /* las fotos que ya quedaron tapadas no se dibujan */
      const offScreen = p => { scenes[0].dataset.off = p > .3 ? 1 : ""; scenes[1].dataset.off = p > .57 ? 1 : ""; };
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: hero, start: "top top", end: "+=380%", pin: true, scrub: .9, onUpdate: s => offScreen(s.progress) } });
      tl.to(bar, { scaleY: 1, duration: 4 }, 0)
        .to(cue, { autoAlpha: 0, duration: .15 }, 0)
        .to(copy, { autoAlpha: 0, y: -60, duration: .3, ease: "power1.in" }, .05)
        .fromTo(scenes[0], { scale: 1, filter: "blur(0px)" }, { scale: 2.7, filter: `blur(${blur}px)`, duration: .95, ease: "power2.in" }, 0)
        .fromTo(scenes[1], { autoAlpha: 0, scale: 1.3, filter: `blur(${blur}px)` }, { autoAlpha: 1, scale: 1.08, filter: "blur(0px)", duration: .4, ease: "power1.out" }, .7)
        .to(scenes[1], { scale: 1, duration: .6 }, 1.1)
        .fromTo(caps[0], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .25, ease: "power2.out" }, .98)
        .to(caps[0], { autoAlpha: 0, y: -40, duration: .2, ease: "power1.in" }, 1.6)
        .to(scenes[1], { scale: 1.18, duration: .3 }, 1.8)
        .fromTo(scenes[2], { autoAlpha: 0, scale: 1.22 }, { autoAlpha: 1, duration: .45, ease: "power1.inOut" }, 1.72)
        .to(scenes[2], { scale: 1, duration: 1.1 }, 1.72)
        .fromTo(caps[1], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .25, ease: "power2.out" }, 2.02)
        .to(caps[1], { autoAlpha: 0, y: -40, duration: .2, ease: "power1.in" }, 2.6)
        .to(scenes[2], { scale: 1.18, duration: .3 }, 2.8)
        .fromTo(scenes[3], { autoAlpha: 0, scale: 1.22 }, { autoAlpha: 1, duration: .45, ease: "power1.inOut" }, 2.72)
        .to(scenes[3], { scale: 1, duration: 1.1 }, 2.72)
        .fromTo(caps[2], { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .25, ease: "power2.out" }, 3.05)
        .to({}, { duration: .2 }, 3.8);
    }

    /* --- el texto de Pablo se escribe --- */
    if (!reduce) ST.create({ trigger: storyEl, start: "top 80%", end: "bottom 55%", scrub: true, onUpdate: s => { const k = Math.round(s.progress * words.length); words.forEach((w, i) => w.classList.toggle("on", i < k)); } });

    /* --- recorrido horizontal --- */
    const track = $("#tourTrack"), head = $(".tour__head");
    const tourDist = () => track.scrollWidth - innerWidth;
    const tourTw = gsap.to(track, {
      x: () => -tourDist(), ease: "none",
      onUpdate() { const hp = clamp((this.progress() - .02) / .08); head.style.opacity = 1 - hp; },
      scrollTrigger: { trigger: ".tour", start: "top top", end: () => "+=" + tourDist(), pin: true, scrub: .8, invalidateOnRefresh: true }
    });
    $$(".stop img", track).forEach(im => gsap.fromTo(im, { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: im.parentElement, containerAnimation: tourTw, start: "left right", end: "center center", scrub: true } }));

    /* --- cierre: la foto se acomoda apenas --- */
    gsap.fromTo(".closing__photo img", { scale: 1.1 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".closing", start: "top bottom", end: "center center", scrub: true } });

    addEventListener("load", () => ST.refresh());
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { drawTopos(); ST.refresh(); }, 250); });
    document.fonts && document.fonts.ready.then(() => ST.refresh());
  }

  /* ---------- arranque ---------- */
  const start = () => {
    heroGL(); rooms(); trip(); guide(); voices(); planner(); amenities(); drawTopos(); reveals(); scrollFx(); intro();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
