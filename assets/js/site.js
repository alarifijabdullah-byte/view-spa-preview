/* VIEW SPA · small progressive enhancements. The page works without this file. */
(() => {
  const d = document;
  const root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const rtl = root.dir === 'rtl';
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

  /* Language switch keeps the section being read */
  const switches = $$('[data-lang-switch]');
  const setHash = (id) => switches.forEach((a) => { a.href = a.dataset.base + (id && id !== 'top' ? `#${id}` : ''); });
  const sections = $$('main > section[id]');

  /* Reveal on scroll + section tracking + booking dock */
  const dock = $('[data-dock]');
  const heroCta = $('[data-hero-cta]');
  const booking = $('#booking');
  const seen = { cta: true, booking: false };
  const syncDock = () => dock && dock.classList.toggle('is-on', !seen.cta && !seen.booking);

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); reveal.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach((el) => reveal.observe(el));

    const track = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setHash(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => track.observe(s));

    const dockWatch = new IntersectionObserver((entries) => {
      entries.forEach((e) => { seen[e.target === heroCta ? 'cta' : 'booking'] = e.isIntersecting; });
      syncDock();
    });
    if (heroCta) dockWatch.observe(heroCta);
    if (booking) dockWatch.observe(booking);
  } else {
    $$('[data-reveal]').forEach((el) => el.classList.add('is-in'));
    if (dock) dock.classList.add('is-on');
  }

  /* Videos: nothing loads until the visitor asks */
  $$('.vid').forEach((fig) => {
    const video = $('video', fig);
    const btn = $('[data-play]', fig);
    if (!video || !btn) return;
    video.controls = false;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      $$('.vid video').forEach((v) => { if (v !== video) v.pause(); });
      btn.hidden = true;
      video.controls = true;
      video.play().catch(() => {});
      video.focus({ preventScroll: true });
    });
  });

  /* Gallery lightbox */
  const lb = $('#lightbox');
  const thumbs = $$('[data-lb]');
  if (lb && thumbs.length && typeof lb.showModal === 'function') {
    const img = $('[data-lb-img]', lb);
    const cap = $('[data-lb-cap]', lb);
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
      cap.textContent = a.dataset.caption || '';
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

  /* Map: loaded from Google only on request */
  const map = $('[data-map]');
  if (map) {
    const load = $('[data-map-load]', map);
    const note = $('[data-map-note]', map);
    load.hidden = false;
    note.hidden = false;
    load.addEventListener('click', () => {
      const frame = d.createElement('iframe');
      frame.src = map.dataset.src;
      frame.title = map.dataset.title;
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.tabIndex = 0;
      map.replaceChildren(frame);
      frame.focus({ preventScroll: true });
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
