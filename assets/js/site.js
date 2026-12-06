/* VIEW SPA · progressive enhancements. The page reads and books without this file. */
(() => {
  const d = document;
  const root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const rtl = root.dir === 'rtl';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = window.matchMedia('(min-width: 900px)');
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const hasIO = 'IntersectionObserver' in window;
  root.classList.add('js');

  /* Header: solid once the page moves */
  const hdr = $('[data-header]');
  const onScroll = () => hdr.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu: native dialog gives focus trap, Escape and inert background */
  const menu = $('#menu');
  const menuBtn = $('[data-menu-open]');
  if (menu && menuBtn && typeof menu.showModal === 'function') {
    menuBtn.hidden = false;
    menuBtn.addEventListener('click', () => {
      menu.showModal();
      menuBtn.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('close', () => {
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.focus({ preventScroll: true });
    });
    $$('[data-menu-close], a', menu).forEach((el) => el.addEventListener('click', () => menu.close()));
  }

  /* Language switch keeps the section being read; the nav marks it */
  const switches = $$('[data-lang-switch]');
  const navLinks = $$('.hdr__nav a');
  const setSection = (id) => {
    switches.forEach((a) => { a.href = a.dataset.base + (id && id !== 'top' ? `#${id}` : ''); });
    navLinks.forEach((a) => {
      if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  const sections = $$('main > section[id]');

  /* Booking dock */
  const dock = $('[data-dock]');
  const dockBook = $('[data-dock-book]');
  const dockHome = dockBook ? { href: dockBook.href, label: dockBook.dataset.label } : null;
  const heroCta = $('[data-hero-cta]');
  const booking = $('#booking');
  const seen = { cta: true, booking: false };
  const syncDock = () => dock && dock.classList.toggle('is-on', !seen.cta && !seen.booking);

  /* Services: the active row lights its photograph and names the dock */
  const services = $('#services');
  const rows = $$('[data-row]');
  const frame = $('[data-svc-frame]');
  const cap = $('[data-svc-cap]');
  let activeRow = rows.find((r) => r.classList.contains('is-active')) || null;
  let servicesSeen = false;
  const nameDock = () => {
    if (!dockBook) return;
    const on = servicesSeen && activeRow;
    dockBook.href = on ? activeRow.dataset.wa : dockHome.href;
    dockBook.textContent = on ? dockBook.dataset.for.replace('{name}', activeRow.dataset.name) : dockHome.label;
  };
  const setActive = (row) => {
    if (!row || row === activeRow) return;
    activeRow = row;
    rows.forEach((r) => r.classList.toggle('is-active', r === row));
    if (frame) $$('img', frame).forEach((im) => im.classList.toggle('is-on', im.dataset.shot === row.dataset.shot));
    if (cap) cap.textContent = row.dataset.cap;
    nameDock();
  };
  rows.forEach((row) => {
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setActive(row); });
    row.addEventListener('focusin', () => setActive(row));
    row.addEventListener('click', () => setActive(row));
  });

  const openShutter = (el) => {
    el.classList.add('is-in');
    const done = () => el.classList.add('is-open');
    el.addEventListener('transitionend', (e) => { if (e.propertyName === '--slat') done(); });
    setTimeout(done, 1500);
  };

  if (hasIO) {
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        if (e.target.hasAttribute('data-shutter')) openShutter(e.target);
        else e.target.classList.add('is-in');
        reveal.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal], [data-shutter]').forEach((el) => reveal.observe(el));

    const arrive = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); arrive.unobserve(e.target); } });
    }, { threshold: 0.3 });
    $$('[data-chap]').forEach((el) => arrive.observe(el));

    const track = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setSection(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => track.observe(s));

    const dockWatch = new IntersectionObserver((entries) => {
      entries.forEach((e) => { seen[e.target === heroCta ? 'cta' : 'booking'] = e.isIntersecting; });
      syncDock();
    });
    if (heroCta) dockWatch.observe(heroCta);
    if (booking) dockWatch.observe(booking);

    if (services && rows.length) {
      // The reading line: mid-screen on desktop, under the pinned photograph on a phone.
      const band = wide.matches ? '-45% 0px -50% 0px' : '-58% 0px -37% 0px';
      const rowWatch = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(e.target); });
      }, { rootMargin: band });
      rows.forEach((r) => rowWatch.observe(r));
      new IntersectionObserver(([e]) => { servicesSeen = e.isIntersecting; nameDock(); }, { rootMargin: '-40% 0px -40% 0px' }).observe(services);
    }
  } else {
    $$('[data-reveal], [data-shutter], [data-chap]').forEach((el) => el.classList.add('is-in', 'is-open'));
    if (dock) dock.classList.add('is-on');
  }

  /* Films: silent loops that play only while on screen; one button stops them */
  $$('[data-film]').forEach((box) => {
    const video = $('video', box);
    const btn = $('[data-film-toggle]', box);
    if (!video || !btn) return;
    const auto = hasIO && !calm && !saveData;
    let stopped = !auto;
    video.controls = false;
    video.muted = true;
    btn.hidden = false;
    const paint = () => {
      const playing = !video.paused;
      $('[data-ico-play]', btn).hidden = playing;
      $('[data-ico-pause]', btn).hidden = !playing;
      btn.setAttribute('aria-label', playing ? btn.dataset.pause : btn.dataset.resume);
    };
    video.addEventListener('play', paint);
    video.addEventListener('pause', paint);
    btn.addEventListener('click', () => {
      if (video.paused) { stopped = false; video.play().catch(() => {}); } else { stopped = true; video.pause(); }
    });
    if (hasIO) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !stopped) video.play().catch(() => {});
        else video.pause();
      }, { threshold: 0.55 }).observe(box);
    }
    paint();
  });

  /* Gallery row: drag with a mouse; touch and trackpad scroll it natively */
  const rowEl = $('[data-gallery]');
  if (rowEl) {
    let down = null;
    let dragged = false;
    rowEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = { x: e.clientX, left: rowEl.scrollLeft };
      dragged = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (!dragged && Math.abs(dx) > 6) { dragged = true; rowEl.classList.add('is-drag'); }
      if (dragged) rowEl.scrollLeft = down.left - dx;
    });
    window.addEventListener('pointerup', () => {
      down = null;
      rowEl.classList.remove('is-drag');
      setTimeout(() => { dragged = false; }, 0);
    });
    rowEl.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    rowEl.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* Gallery lightbox */
  const lb = $('#lightbox');
  const thumbs = $$('[data-lb]');
  if (lb && thumbs.length && typeof lb.showModal === 'function') {
    const img = $('[data-lb-img]', lb);
    const capEl = $('[data-lb-cap]', lb);
    const count = $('[data-lb-count]', lb);
    let index = 0;
    let opener = null;
    const show = (i) => {
      index = (i + thumbs.length) % thumbs.length;
      const a = thumbs[index];
      img.src = a.href;
      img.alt = a.dataset.alt || '';
      img.width = a.dataset.w;
      img.height = a.dataset.h;
      capEl.textContent = a.dataset.caption || '';
      count.textContent = `${index + 1} ${lb.dataset.of} ${thumbs.length}`;
    };
    thumbs.forEach((a, i) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      opener = a;
      show(i);
      lb.showModal();
    }));
    $('[data-lb-close]', lb).addEventListener('click', () => lb.close());
    $('[data-lb-prev]', lb).addEventListener('click', () => show(index - 1));
    $('[data-lb-next]', lb).addEventListener('click', () => show(index + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(index + (rtl ? 1 : -1));
      if (e.key === 'ArrowRight') show(index + (rtl ? -1 : 1));
    });
    lb.addEventListener('close', () => { img.removeAttribute('src'); if (opener) opener.focus({ preventScroll: true }); });
  }

  /* Map: the photograph gives way to Google's map only on request */
  const map = $('[data-map]');
  const load = $('[data-map-load]');
  const note = $('[data-map-note]');
  if (map && load) {
    load.hidden = false;
    if (note) note.hidden = false;
    load.addEventListener('click', () => {
      const f = d.createElement('iframe');
      f.src = map.dataset.src;
      f.title = map.dataset.title;
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      map.replaceChildren(f);
      load.hidden = true;
      if (note) note.hidden = true;
      f.focus({ preventScroll: true });
    });
  }

  /* Booking composer: the button becomes a plain link that follows the chosen service */
  const form = $('[data-composer]');
  if (form) {
    const select = $('select', form);
    const link = $('[data-composer-link]', form);
    const sync = () => { link.href = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(select.value)}`; };
    $('button[type="submit"]', form).hidden = true;
    link.hidden = false;
    sync();
    select.addEventListener('change', sync);
    form.addEventListener('submit', (e) => { e.preventDefault(); link.click(); });
  }
})();
