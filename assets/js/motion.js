/* VIEW SPA · motion layer (GSAP + ScrollTrigger + Lenis, served from assets/vendor).
   Optional by design: it runs only when <html> carries .gs (motion accepted), and if a
   library is missing it removes .gs so the page falls back to the plain CSS version. */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('gs')) return;
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger) { root.classList.remove('gs'); return; }
  window.__vsMotion = true;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const d = document;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const sign = root.dir === 'rtl' ? -1 : 1; // +1 when "forward" is to the right
  const wide = window.matchMedia('(min-width: 900px)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);

  /* Smooth scrolling. Touch keeps its native feel; wheels and trackpads glide. */
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.11, anchors: true, autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    const dialogs = $$('dialog');
    const lock = () => (dialogs.some((x) => x.open) ? lenis.stop() : lenis.start());
    dialogs.forEach((x) => new MutationObserver(lock).observe(x, { attributes: true, attributeFilter: ['open'] }));
  }

  /* Words: wrap each word of a heading so it can rise from behind its own line. */
  const split = (el) => {
    const walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      if (!n.nodeValue.trim() || n.parentElement.closest('[data-count], .w')) return;
      const frag = d.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = d.createElement('span');
        const i = d.createElement('span');
        w.className = 'w';
        i.className = 'w__i';
        i.textContent = part;
        w.append(i);
        frag.append(w);
      });
      n.replaceWith(frag);
    });
    return $$('.w__i', el);
  };

  const run = () => {
  /* ---------- hero entrance, after the preloader ---------- */
  const heroImg = $('.hero__img img');
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
  if (heroImg) intro.fromTo(heroImg, { scale: 1.28 }, { scale: 1, duration: 2.2, ease: 'power3.out' }, 0);
  intro
    .fromTo('.hero [data-line]', { yPercent: 112, y: 0 }, { yPercent: 0, duration: 1.05, stagger: 0.12 }, 0.1)
    .fromTo('.hero__mid > *', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1 }, 0.5)
    .fromTo('.hdr', { yPercent: -100 }, { yPercent: 0, duration: 0.8, clearProps: 'transform' }, 0.35);

  const begin = () => {
    intro.play();
    if (lenis) lenis.start();
    try { sessionStorage.setItem('vsSeen', '1'); } catch (e) { /* private mode */ }
  };
  const pre = $('[data-pre]');
  if (pre && !root.classList.contains('seen')) {
    const n = $('[data-pre-n]', pre);
    const c = { v: 0 };
    const count = gsap.to(c, { v: 100, duration: 0.85, ease: 'power2.inOut', onUpdate: () => { n.textContent = Math.round(c.v); } });
    const ready = Promise.race([
      Promise.all([d.fonts ? d.fonts.ready : 0, heroImg && heroImg.decode ? heroImg.decode().catch(() => {}) : 0]),
      new Promise((r) => setTimeout(r, 1800)),
    ]);
    Promise.all([ready, count.then()]).then(() => {
      gsap.timeline({ onComplete: () => pre.remove() })
        .to($('.pre__in', pre), { autoAlpha: 0, y: -18, duration: 0.3, ease: 'power2.in' })
        .to(pre, { '--slat': '0%', duration: 0.85, ease: 'power3.inOut' }, '<0.12')
        .add(begin, '<0.1');
    });
  } else {
    if (pre) pre.remove();
    begin();
  }

  /* ---------- hero leaves: the two lines part, the room drifts ---------- */
  const heroSt = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true };
  gsap.to('.hero__img', { yPercent: 12, scale: 1.08, ease: 'none', scrollTrigger: heroSt });
  gsap.to('.hero__title .line:first-child', { x: () => -sign * window.innerWidth * 0.16, ease: 'none', scrollTrigger: heroSt });
  gsap.to('.hero__title .line:last-child', { x: () => sign * window.innerWidth * 0.16, ease: 'none', scrollTrigger: heroSt });
  gsap.to('.hero__mid', { autoAlpha: 0, y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '55% top', scrub: true } });

  /* ---------- reading progress ---------- */
  gsap.to('.prog i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

  /* ---------- the band of service names: two rows, opposite ways ---------- */
  $$('[data-mq]').forEach((row, i) => {
    const dir = i % 2 ? 1 : -1;
    gsap.fromTo($('.mq__track', row), { xPercent: -dir * 6 }, {
      xPercent: dir * 6, ease: 'none',
      scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    });
  });

  /* ---------- about: the title lights up word by word; the photographs drift ---------- */
  const aboutTitle = $('.about__title');
  if (aboutTitle) {
    gsap.fromTo(split(aboutTitle), { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.4,
      scrollTrigger: { trigger: '.about', start: 'top 75%', end: () => `+=${window.innerHeight * 0.85}`, scrub: true },
    });
  }
  $$('.pass').forEach((el, i) => {
    const far = (i % 2 ? 90 : 40) * (wide ? 1 : 0.4);
    gsap.fromTo(el, { y: far }, { y: -far, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- headings rise word by word ---------- */
  $$('[data-split]').forEach((el) => {
    const words = split(el);
    gsap.set(words, { yPercent: 118 });
    el.classList.add('is-split');
    const count = $('[data-count]', el);
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => {
        gsap.to(words, { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.07 });
        if (count) {
          const to = +count.textContent;
          const c = { v: 0 };
          gsap.to(c, { v: to, duration: 1.2, ease: 'power2.out', onUpdate: () => { count.textContent = Math.round(c.v); } });
        }
      },
    });
  });

  /* ---------- service rows arrive one after another ---------- */
  const rows = $$('.row');
  if (rows.length) {
    gsap.set(rows, { autoAlpha: 0, y: 28 });
    ScrollTrigger.batch(rows, {
      start: 'top 92%', once: true,
      onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, clearProps: 'transform' }),
    });
  }

  /* ---------- the walk: frames of the official tour film, drawn as the page scrolls ---------- */
  const tour = $('[data-tour]');
  const canvas = tour && $('canvas', tour);
  if (tour && canvas && canvas.getContext && !saveData) {
    const total = +tour.dataset.frames;
    const base = tour.dataset.src;
    const ctx = canvas.getContext('2d');
    const box = $('[data-film]', tour);
    const video = $('video', tour);
    const beats = $$('[data-beat]', tour).map((el) => ({ el, at: +el.dataset.beat }));
    const bar = $('[data-tour-bar]', tour);
    const frames = new Array(total);
    let want = 0;
    let drawn = -1;
    let started = false;

    // Hand the chapter over: no autoplaying film here, the visitor's scroll plays it.
    box.removeAttribute('data-film');
    video.hidden = true;
    video.removeAttribute('controls');
    canvas.hidden = false;
    canvas.style.background = `center / cover no-repeat url("${video.poster}")`;
    tour.classList.add('is-scrub', 'is-in');
    $$('[data-scrub]', tour).forEach((p) => { p.textContent = p.dataset.scrub; });

    const draw = () => {
      let i = want;
      while (i >= 0 && !frames[i]) i -= 1;
      if (i < 0) { i = want; while (i < total && !frames[i]) i += 1; }
      if (i >= total || i === drawn) return;
      drawn = i;
      ctx.drawImage(frames[i], 0, 0, canvas.width, canvas.height);
    };
    const load = (i) => new Promise((done) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { frames[i] = im; draw(); done(); };
      im.onerror = done;
      im.src = `${base}f${String(i).padStart(3, '0')}.webp`;
    });
    const loadAll = async () => {
      if (started) return;
      started = true;
      await load(0);
      // a coarse pass first, so any scroll position has a near frame early
      const order = [];
      [8, 4, 2, 1].forEach((step) => { for (let i = 0; i < total; i += step) if (!order.includes(i)) order.push(i); });
      let next = 0;
      const worker = async () => { while (next < order.length) { const i = order[next]; next += 1; if (!frames[i]) await load(i); } };
      await Promise.all([worker(), worker(), worker(), worker()]);
    };
    ScrollTrigger.create({ trigger: tour, start: 'top 300%', once: true, onEnter: loadAll });
    // Pinned text never crosses the reveal line on its own, so show it as the chapter arrives.
    ScrollTrigger.create({ trigger: tour, start: 'top 45%', once: true, onEnter: () => $$('[data-reveal]', tour).forEach((el) => el.classList.add('is-in')) });

    const state = { f: 0 };
    gsap.to(state, {
      f: total - 1, ease: 'none',
      scrollTrigger: { trigger: tour, start: 'top top', end: 'bottom bottom', scrub: 0.4 },
      onUpdate: () => {
        const p = state.f / (total - 1);
        want = Math.round(state.f);
        draw();
        if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
        let on = beats[0];
        beats.forEach((b) => { if (p >= b.at) on = b; });
        beats.forEach((b) => b.el.classList.toggle('is-on', b === on));
      },
    });
  }

  /* ---------- the jacuzzi photograph drifts inside its chapter ---------- */
  $$('.chap__media--photo').forEach((el) => {
    gsap.fromTo(el, { y: 50 }, { y: -50, ease: 'none', scrollTrigger: { trigger: el.closest('.chap'), start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- gallery: the room turns light; on a desktop the row is walked sideways ---------- */
  const gal = $('.gal');
  const galRow = $('[data-gallery]');
  if (gal && galRow) {
    if (wide) {
      gal.classList.add('is-pin');
      const dist = () => Math.max(0, galRow.offsetWidth - window.innerWidth);
      const walk = gsap.to(galRow, {
        x: () => -sign * dist(), ease: 'none',
        scrollTrigger: { trigger: gal, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      // Keyboard: a focused picture that is off to the side is brought into view.
      galRow.addEventListener('focusin', (e) => {
        const li = e.target.closest('li');
        const st = walk.scrollTrigger;
        if (!li || !st) return;
        const r = li.getBoundingClientRect();
        if (r.left >= 0 && r.right <= window.innerWidth) return;
        const items = [...galRow.children];
        const y = st.start + (st.end - st.start) * (items.indexOf(li) / Math.max(1, items.length - 1));
        if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      });
    }
    // Light from the moment the gallery reaches mid-screen until the next section does.
    const next = $('.visit');
    const light = () => {
      const h = window.innerHeight;
      const on = gal.getBoundingClientRect().top < h * 0.55 && (!next || next.getBoundingClientRect().top > h * 0.45);
      gal.classList.toggle('is-light', on);
    };
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: light, onRefresh: light });
  }

  /* ---------- location: the photograph settles as the card arrives ---------- */
  const visitImg = $('.visit__media img');
  if (visitImg) gsap.fromTo(visitImg, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.visit', start: 'top bottom', end: 'top top', scrub: true } });

  /* ---------- footer: the name rises into the last photograph ---------- */
  gsap.fromTo('.ftr__name', { yPercent: 42, opacity: 0.15 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.ftr', start: 'top 85%', end: 'bottom bottom', scrub: 0.4 } });
  gsap.fromTo('.ftr__img img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.ftr', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* ---------- pointer: buttons lean toward it; a label follows it over the gallery ---------- */
  if (fine) {
    $$('.hero .btn, .hdr__book, .visit__book').forEach((el) => {
      el.classList.add('mag');
      const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.28);
        yTo((e.clientY - r.top - r.height / 2) * 0.34);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
    const cur = $('[data-cur]');
    if (cur) {
      const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
      const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
      window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
      $$('[data-lb]').forEach((a) => {
        a.addEventListener('pointerenter', () => cur.classList.add('is-on'));
        a.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
        a.addEventListener('click', () => cur.classList.remove('is-on'));
      });
    }
  }

  /* Late layout changes (fonts, buttons revealed by site.js) move the trigger points. */
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
  };

  /* If anything above throws, undo every tween and hand the page back to the plain CSS version. */
  const ctx = gsap.context(() => {});
  try {
    ctx.add(run);
  } catch (e) {
    console.error(e);
    ctx.revert();
    root.classList.remove('gs');
    const pre = $('[data-pre]');
    if (pre) pre.remove();
  }
})();
