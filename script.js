/* Redner GTM */
const SITE = {
  // Where "Book a call" goes. The same link is also written into the three
  // Book a call buttons in index.html.
  bookingUrl: 'https://calendly.com/josh-northpulse/30min',
  // true = the calendar opens in a box on top of this page.
  // false = the button opens the calendar link in a new tab.
  bookingInPage: true,

  // Videos, as YouTube video ids (the part after "v=").
  heroVideoId: '9CCbXCVsLME',
  episodes: [
    { id: 'HPs1RIEDcaA', title: 'Robert Brill: Turning ADHD Into a Strength Without Running on Anxiety' },
    { id: 'zikvikKkQys', title: 'Vivienne Wagner: How to Make Your Business the Answer AI Recommends' },
    { id: 'kgpd7otoLZo', title: 'Bill Harper: Why Great Marketing Starts With \u201cWhy\u201d' }
  ],

  // Rates behind the calculator.
  callsPerEpisode: 0.5,      // half of recorded episodes led to a discovery call
  episodesPerClientLow: 6,   // one client per 6 to 8 recorded episodes
  episodesPerClientHigh: 8
};

const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* Header line once the page scrolls */
(function header() {
  const el = $('.site-header');
  if (!el) return;
  const set = () => el.classList.toggle('is-stuck', window.scrollY > 8);
  set();
  window.addEventListener('scroll', set, { passive: true });
})();

/* Book a call.
   With bookingInPage on, the calendar opens in a box on top of the page, using Calendly's
   own embed files. They load the first time someone reaches for a button, not with the page.
   If they can't load (blocked or offline), the button opens the calendar link instead. */
(function booking() {
  if (!SITE.bookingUrl) return;
  const links = $$('[data-book]');
  links.forEach((a) => {
    a.href = SITE.bookingUrl;
    a.target = '_blank';
    a.rel = 'noopener';
  });
  const note = $('[data-book-note]');
  if (note) note.remove();
  if (!SITE.bookingInPage) return;

  const ASSETS = 'https://assets.calendly.com/assets/external/';
  const WAIT_MS = 6000;
  let loading = null;

  function add(tag, attrs) {
    return new Promise((resolve, reject) => {
      const el = document.createElement(tag);
      Object.assign(el, attrs);
      el.onload = resolve;
      el.onerror = () => reject(new Error('Could not load ' + (attrs.src || attrs.href)));
      document.head.appendChild(el);
    });
  }

  function load() {
    if (window.Calendly) return Promise.resolve();
    if (!loading) {
      loading = Promise.all([
        add('link', { rel: 'stylesheet', href: ASSETS + 'widget.css' }),
        add('script', { src: ASSETS + 'widget.js', async: true })
      ]).then(() => {
        if (!window.Calendly) throw new Error('Calendly did not start');
      });
      loading.catch(() => { loading = null; });
    }
    return loading;
  }

  function open() {
    if ($('.calendly-overlay')) return;
    const late = new Promise((_, reject) => setTimeout(() => reject(new Error('Too slow')), WAIT_MS));
    Promise.race([load(), late])
      .then(() => {
        if (!$('.calendly-overlay')) window.Calendly.initPopupWidget({ url: SITE.bookingUrl });
      })
      .catch(() => { window.location.href = SITE.bookingUrl; });
  }

  links.forEach((a) => {
    const warm = () => { load().catch(() => {}); };
    a.addEventListener('pointerenter', warm, { once: true });
    a.addEventListener('focus', warm, { once: true });
    a.addEventListener('touchstart', warm, { once: true, passive: true });
    a.addEventListener('click', (e) => {
      // Leave "open in a new tab" clicks alone.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open();
    });
  });
})();

/* Calculator */
(function calculator() {
  const eps = $('#eps');
  const sale = $('#sale');
  if (!eps || !sale) return;

  function render() {
    const perMonth = Number(eps.value);
    const firstYear = Number(sale.value);
    const year = perMonth * 12;
    const calls = Math.round(year * SITE.callsPerEpisode);
    const lo = Math.floor(year / SITE.episodesPerClientHigh);
    const hi = Math.floor(year / SITE.episodesPerClientLow);
    const range = (a, b, fmt) => (a === b ? fmt(a) : fmt(a) + ' to ' + fmt(b));

    $('#eps-out').textContent = perMonth;
    $('#sale-out').textContent = money(firstYear);
    $('#sale-month').textContent = money(firstYear / 12);
    $('#out-year').textContent = year;
    $('#out-calls').textContent = calls;
    $('#out-clients').textContent = range(lo, hi, String);
    $('#out-revenue').textContent = range(lo * firstYear, hi * firstYear, money);
  }
  eps.addEventListener('input', render);
  sale.addEventListener('input', render);
  render();
})();

/* Videos: nothing loads or plays until the visitor clicks */
(function videos() {
  const playIcon = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#FFFFFF"></path></svg>';
  const frame = (id, title) => {
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    f.title = title || 'Video';
    f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    return f;
  };
  // Large still on top, YouTube's small still under it in case a video has no large one.
  const poster = (id) => {
    const base = 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/';
    return 'url("' + base + 'maxresdefault.jpg"), url("' + base + 'hqdefault.jpg")';
  };

  // Top video
  const hero = $('[data-video="hero"]');
  if (hero) {
    const btn = $('[data-play]', hero);
    if (SITE.heroVideoId) {
      const slot = $('.video-slot', hero);
      slot.textContent = '';
      slot.style.backgroundImage = poster(SITE.heroVideoId);
      hero.classList.add('has-still');
      const play = () => {
        if ($('iframe', hero)) return;
        hero.appendChild(frame(SITE.heroVideoId, 'Josh hosting The Inflection'));
        btn.remove();
      };
      btn.addEventListener('click', play);
      slot.addEventListener('click', play);
    } else {
      btn.setAttribute('aria-disabled', 'true');
    }
  }

  // Episodes
  SITE.episodes.forEach((ep, i) => {
    const card = $('[data-video="ep' + (i + 1) + '"]');
    if (!card || !ep.id) return;
    const slot = $('.video-slot', card);
    slot.textContent = '';
    slot.style.backgroundImage = poster(ep.id);
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'episode-open';
    open.setAttribute('aria-label', 'Play ' + (ep.title || 'episode ' + (i + 1)));
    open.innerHTML = '<span class="play play-sm" style="position:static;transform:none">' + playIcon + '</span>';
    open.addEventListener('click', () => {
      slot.textContent = '';
      slot.appendChild(frame(ep.id, ep.title));
    });
    slot.appendChild(open);
    if (ep.title) $('.episode-title', card).textContent = ep.title;
  });
})();
