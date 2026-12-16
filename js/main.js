/* =========================================================
   Scarparo Fotografia — interações
   JavaScript puro + GSAP/ScrollTrigger + Lenis (arquivos locais)
   Animações de rolagem funcionam descendo E subindo.
   ========================================================= */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const WHATSAPP = '5519997320942';
  const CONSENT_KEY = 'scarparo_consent_v1';

  /* =========================================================
     GOOGLE ANALYTICS 4
     Cole aqui o ID de medição (Admin > Fluxos de dados > "G-XXXXXXXXXX").
     Ele só é carregado se a pessoa aceitar "Estatística" no aviso de cookies.
     ========================================================= */
  const GA_ID = '';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lenis = null;
  const lockScroll = (on) => {
    body.style.overflow = on ? 'hidden' : '';
    if (lenis) on ? lenis.stop() : lenis.start();
  };

  /* ---------- proteção das fotos (dificulta salvar/copiar) ---------- */
  document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea, select')) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest('img, picture, figure, .shot')) e.preventDefault(); });
  document.addEventListener('keydown', (e) => {
    const k = (e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;
    const blocked =
      k === 'f12' ||
      (mod && e.shiftKey && ['i', 'j', 'c'].includes(k)) ||
      (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(k)) ||
      (mod && ['u', 's', 'p'].includes(k));
    if (blocked) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* ---------- análise (GA4 com Consent Mode v2) ---------- */
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
  let gaLoaded = false;
  const loadGA = () => {
    if (!GA_ID || gaLoaded) return;
    gaLoaded = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    const s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID, { anonymize_ip: true });
  };
  const track = (name, params = {}) => { if (gaLoaded) gtag('event', name, params); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="wa.me"]');
    if (a) track('whatsapp_click', { link_text: a.textContent.trim().slice(0, 60) });
    const ig = e.target.closest('a[href*="instagram.com"]');
    if (ig) track('instagram_click');
  });

  /* ---------- menu mobile ---------- */
  const toggle = $('.nav__toggle');
  const menu = $('#menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.hidden = !open;
    body.classList.toggle('menu-open', open);
    lockScroll(open);
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  }

  /* ---------- nav: clara sobre o hero, sólida depois, some ao descer ---------- */
  const nav = $('#nav');
  const hero = $('.hero');
  const legal = body.classList.contains('page-legal');
  // some só depois de descer 60px seguidos e volta depois de subir 30px seguidos:
  // assim a barra não pisca com a rolagem suave nem com pequenos movimentos
  let anchorY = 0, navHidden = false, navTicking = false;
  const setClass = (c, on) => { if (nav.classList.contains(c) !== on) nav.classList.toggle(c, on); };
  const onScroll = () => {
    navTicking = false;
    const y = Math.max(0, window.scrollY);
    const heroH = hero ? hero.offsetHeight : 0;
    const overHero = !!hero && y < heroH - 80;
    setClass('is-light', overHero && !legal);
    setClass('is-solid', !overHero || legal);
    const menuOpen = menu && !menu.hidden;
    if (y < Math.max(heroH * .6, 300) || menuOpen) { navHidden = false; anchorY = y; }
    else if (navHidden) {
      if (y > anchorY) anchorY = y;
      else if (anchorY - y > 30) { navHidden = false; anchorY = y; }
    } else {
      if (y < anchorY) anchorY = y;
      else if (y - anchorY > 60) { navHidden = true; anchorY = y; }
    }
    setClass('is-hidden', navHidden);
  };
  window.addEventListener('scroll', () => { if (!navTicking) { navTicking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- formulário → WhatsApp (nada é salvo no site) ---------- */
  const form = $('#form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      ['nome', 'tipo'].forEach((name) => {
        const el = form.elements[name];
        const bad = !el.value.trim();
        el.closest('.field').classList.toggle('is-invalid', bad);
        el.setAttribute('aria-invalid', String(bad));
        if (bad) { el.setAttribute('aria-describedby', 'e-' + name); if (ok) el.focus(); ok = false; }
      });
      if (!ok) return;
      const f = form.elements;
      const linhas = [
        `Olá! Meu nome é ${f.nome.value.trim()}.`,
        `Quero fazer um ensaio: ${f.tipo.value}.`,
        f.data.value.trim() && `Data que imagino: ${f.data.value.trim()}.`,
        f.mensagem.value.trim() && `\n${f.mensagem.value.trim()}`,
      ].filter(Boolean);
      track('generate_lead', { ensaio: f.tipo.value });
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(linhas.join('\n'))}`, '_blank', 'noopener');
    });
    form.addEventListener('input', (e) => {
      const field = e.target.closest('.field');
      if (field && e.target.value.trim()) field.classList.remove('is-invalid');
    });
  }

  /* ---------- cookies / LGPD ---------- */
  const banner = $('#cookie');
  const prefs = $('#prefs');
  const readConsent = () => {
    try {
      const c = JSON.parse(localStorage.getItem(CONSENT_KEY));
      if (!c || Date.now() - new Date(c.date).getTime() > 365 * 864e5) return null; // vale 12 meses
      return c;
    } catch { return null; }
  };
  const clearGACookies = () => {
    document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga/.test(n)).forEach((n) => {
      const host = location.hostname.replace(/^www\./, '');
      [location.hostname, '.' + host, ''].forEach((d) => { document.cookie = `${n}=; Max-Age=0; path=/;${d ? ' domain=' + d + ';' : ''}`; });
    });
  };
  const applyConsent = (c) => {
    if (c && c.analytics) loadGA();
    else {
      if (gaLoaded) gtag('consent', 'update', { analytics_storage: 'denied' });
      clearGACookies();
    }
  };
  const saveConsent = (analytics) => {
    const c = { necessary: true, analytics, date: new Date().toISOString(), version: 2 };
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch {}
    if (banner) banner.hidden = true;
    if (prefs) prefs.hidden = true;
    applyConsent(c);
  };
  const openPrefs = () => {
    const c = readConsent();
    $('#pref-analytics').checked = !!(c && c.analytics);
    prefs.hidden = false;
    $('#pref-analytics').focus();
  };
  const showBannerIfNeeded = () => { if (banner && !readConsent()) banner.hidden = false; };
  $$('[data-cookie]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.cookie;
    saveConsent(a === 'accept' ? true : a === 'save' ? $('#pref-analytics').checked : false);
  }));
  $$('[data-cookie-open]').forEach((b) => b.addEventListener('click', openPrefs));
  if (prefs) prefs.addEventListener('click', (e) => { if (e.target === prefs) prefs.hidden = true; });
  applyConsent(readConsent());

  /* ---------- imagens responsivas ---------- */
  const SIZES = (p) => p.sizes;
  const srcOf = (a, p, w) => `assets/img/${a}/${p.f}-${w}.webp`;
  const srcsetOf = (a, p) => SIZES(p).map((w) => `${srcOf(a, p, w)} ${w}w`).join(', ');
  const imgHTML = (a, p, sizes, alt = '') =>
    `<img src="${srcOf(a, p, 640)}" srcset="${srcsetOf(a, p)}" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${alt}" loading="lazy" decoding="async" style="background-image:url(${p.lq})">`;

  /* ---------- lightbox (portfólio e álbuns) ---------- */
  const lightbox = $('#lightbox');
  const lb = { list: [], i: 0, opener: null };
  const lbImg = lightbox && $('.lightbox__img', lightbox);
  const lbShow = (i) => {
    lb.i = (i + lb.list.length) % lb.list.length;
    const it = lb.list[lb.i];
    lbImg.removeAttribute('srcset');
    lbImg.src = it.src;
    lbImg.srcset = it.srcset;
    lbImg.sizes = '100vw';
    lbImg.alt = it.alt || '';
    lbImg.style.backgroundImage = it.lq ? `url(${it.lq})` : '';
    $('#lb-count').textContent = `${String(lb.i + 1).padStart(2, '0')} / ${String(lb.list.length).padStart(2, '0')}`;
    if (window.gsap && !reduce) gsap.fromTo(lbImg, { opacity: 0, scale: .97, filter: 'blur(8px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .5, ease: 'power3.out', clearProps: 'filter' });
    // pré-carrega a próxima
    const nx = lb.list[(lb.i + 1) % lb.list.length];
    if (nx) { const pre = new Image(); pre.sizes = '100vw'; pre.srcset = nx.srcset; pre.src = nx.src; }
  };
  const lbOpen = (list, i, opener) => {
    lb.list = list; lb.opener = opener;
    lightbox.hidden = false;
    lbShow(i);
    lockScroll(true);
    $('.lightbox__close', lightbox).focus();
  };
  const lbClose = () => {
    lightbox.hidden = true;
    if ($('#album').hidden) lockScroll(false);
    lb.opener && lb.opener.focus();
  };
  if (lightbox) {
    $('.lightbox__close', lightbox).addEventListener('click', lbClose);
    $('.lightbox__prev', lightbox).addEventListener('click', () => lbShow(lb.i - 1));
    $('.lightbox__next', lightbox).addEventListener('click', () => lbShow(lb.i + 1));
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lbClose(); });
    // deslizar no celular
    let sx = null;
    lightbox.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) lbShow(lb.i + (dx < 0 ? 1 : -1));
    });
  }
  const fromImg = (img) => ({ src: img.currentSrc || img.src, srcset: img.getAttribute('srcset'), alt: img.alt, lq: (img.style.backgroundImage || '').slice(5, -2) });
  const shots = $$('.shot');
  shots.forEach((s, i) => s.addEventListener('click', () => lbOpen(shots.map((x) => fromImg($('img', x))), i, s)));

  /* ---------- galeria por ensaio ---------- */
  const albumsEl = $('#albums');
  const albumEl = $('#album');
  const ALBUMS = window.ALBUMS || [];
  const COVER = { 'mae-e-bebe': '08', 'casal-na-estrada': '07', 'pequeno-cangaceiro': '03', 'sete-meses': '04', 'quarenta-e-sete': '03', 'super-heroi': '02', 'oito-meses': '02', 'vinte-e-oito': '02', 'retrato-profissional': '05' };
  const ORDER = ['mae-e-bebe', 'casal-na-estrada', 'pequeno-cangaceiro', 'irmaos', 'retrato-profissional', 'quatro-meses', 'sete-meses', 'dia-dos-pais', 'super-heroi', 'quarenta-e-sete', 'seis-meses', 'verde-e-amarelo', 'heroi-seis-meses', 'oito-meses', 'vinte-e-oito'];
  const sorted = [...ALBUMS].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  let albumOpener = null;

  const openAlbum = (al, opener) => {
    albumOpener = opener;
    $('#album-title').textContent = al.title;
    $('#album-count').textContent = `${al.photos.length} fotos`;
    const grid = $('#album-grid');
    grid.innerHTML = al.photos.map((p, i) =>
      `<button class="album__item" type="button" data-i="${i}" aria-label="Ampliar foto ${i + 1} de ${al.photos.length}">${imgHTML(al.id, p, '(max-width: 860px) 50vw, 33vw', `${al.title}, foto ${i + 1}`)}</button>`).join('');
    const list = al.photos.map((p) => ({ src: srcOf(al.id, p, 1280), srcset: srcsetOf(al.id, p), alt: `${al.title}, foto`, lq: p.lq }));
    $$('.album__item', grid).forEach((b) => b.addEventListener('click', () => lbOpen(list, +b.dataset.i, b)));
    albumEl.hidden = false;
    albumEl.scrollTop = 0;
    lockScroll(true);
    $('.album__close', albumEl).focus();
    track('select_content', { content_type: 'ensaio', item_id: al.id });
    if (window.gsap && !reduce) {
      gsap.fromTo(albumEl, { opacity: 0 }, { opacity: 1, duration: .35, ease: 'power2.out' });
      gsap.fromTo($$('.album__item', grid).slice(0, 9), { y: 40, opacity: 0, filter: 'blur(8px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .8, stagger: .06, ease: 'power3.out', delay: .1, clearProps: 'filter,transform' });
    }
  };
  const closeAlbum = () => {
    albumEl.hidden = true;
    $('#album-grid').innerHTML = '';
    lockScroll(false);
    albumOpener && albumOpener.focus();
  };
  if (albumsEl && sorted.length) {
    albumsEl.innerHTML = sorted.map((al) => {
      const p = al.photos.find((x) => x.f === COVER[al.id]) || al.photos[0];
      // duas outras fotos do ensaio ficam atrás da capa, como uma pasta com mais fotos
      const others = al.photos.filter((x) => x !== p);
      const back = [others[Math.floor(others.length / 2)], others[0]].filter(Boolean);
      const small = '(max-width: 560px) 40vw, (max-width: 1180px) 40vw, 26vw';
      return `<button class="album-card" type="button" data-id="${al.id}" data-cat="${al.cat}" aria-label="Abrir o ensaio ${al.title}, ${al.photos.length} fotos">
        <span class="album-card__row"><span class="album-card__title">${al.title}</span><span class="album-card__n">${al.photos.length} fotos</span></span>
        <span class="album-card__stack">
          ${back.map((b, k) => `<span class="album-card__back album-card__back--${k + 1}">${imgHTML(al.id, b, small, '')}</span>`).join('')}
          <span class="album-card__img">${imgHTML(al.id, p, '(max-width: 560px) 50vw, (max-width: 1180px) 50vw, 33vw', '')}</span>
        </span>
      </button>`;
    }).join('');
    $$('.album-card', albumsEl).forEach((c) => c.addEventListener('click', () => openAlbum(ALBUMS.find((a) => a.id === c.dataset.id), c)));
    $('.album__close', albumEl).addEventListener('click', closeAlbum);

    $$('.filter').forEach((btn) => btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      $$('.filter').forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      const cards = $$('.album-card', albumsEl);
      const apply = () => {
        cards.forEach((c) => { c.hidden = f !== 'todos' && c.dataset.cat !== f; });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
        if (window.gsap && !reduce) gsap.fromTo(cards.filter((c) => !c.hidden), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .6, stagger: .05, ease: 'power3.out', clearProps: 'transform' });
      };
      if (window.gsap && !reduce) gsap.to(cards, { opacity: 0, duration: .2, onComplete: apply });
      else apply();
    }));
  }

  /* ---------- Esc fecha o que estiver aberto ---------- */
  document.addEventListener('keydown', (e) => {
    if (lightbox && !lightbox.hidden) {
      if (e.key === 'Escape') lbClose();
      if (e.key === 'ArrowLeft') lbShow(lb.i - 1);
      if (e.key === 'ArrowRight') lbShow(lb.i + 1);
      return;
    }
    if (e.key !== 'Escape') return;
    if (albumEl && !albumEl.hidden) closeAlbum();
    else if (prefs && !prefs.hidden) prefs.hidden = true;
    else if (menu && !menu.hidden) setMenu(false);
  });

  /* ---------- preloader ---------- */
  const loader = $('#loader');
  if (loader && !location.hash) { history.scrollRestoration = 'manual'; window.scrollTo(0, 0); }
  const finishLoading = () => {
    if (loader && !location.hash) window.scrollTo(0, 0);
    body.classList.remove('is-loading');
    loader && loader.remove();
    showBannerIfNeeded();
    // depois da abertura, carrega aos poucos as fotos de seções com movimento (sem áreas em branco)
    const later = $$('.portfolio img, .rise img, .stage img, .full img, .hero__slide img');
    const step = () => { const img = later.shift(); if (!img) return; img.loading = 'eager'; if (window.requestIdleCallback) requestIdleCallback(step, { timeout: 400 }); else setTimeout(step, 120); };
    setTimeout(step, 600);
  };
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('js'); finishLoading(); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- rolagem suave (Lenis) ligada ao GSAP ---------- */
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: .1, wheelMultiplier: 1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  /* ---------- texto dividido em palavras (máscara) ---------- */
  const splitWords = (el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/([ \t\n]+)/).forEach((part) => {
            if (!part) return;
            if (/^[ \t\n]+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'word';
            const i = document.createElement('span'); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return $$('.word > span', el);
  };
  const splits = new Map();
  $$('[data-split]').forEach((el) => splits.set(el, splitWords(el)));

  const statement = $('[data-focus-words]');
  if (statement) statement.innerHTML = statement.innerHTML.trim().split(/[ \n]+/).map((w) => `<span class="w">${w}</span>`).join(' ');

  /* ---------- preloader de 2 segundos ---------- */
  const loaderDone = new Promise((resolve) => {
    const done = () => { finishLoading(); lenis && lenis.start(); ScrollTrigger.refresh(); };
    if (!loader) { done(); resolve(); return; }
    const n = $('#loader-n');
    const count = { v: 0 };
    const tl = gsap.timeline({ onComplete: done });
    if (reduce) {
      tl.to(count, { v: 100, duration: 2, ease: 'none', onUpdate: () => (n.textContent = Math.round(count.v)) })
        .to(loader, { opacity: 0, duration: .3 })
        .add(resolve, '-=0.3');
      return;
    }
    tl.from('.loader__brand span', { yPercent: 110, duration: .9, stagger: .06, ease: 'power4.out' }, 0)
      .to('.loader__bar i', { scaleX: 1, duration: 2, ease: 'power2.inOut' }, 0)
      .to(count, { v: 100, duration: 2, ease: 'power2.inOut', onUpdate: () => (n.textContent = Math.round(count.v)) }, 0)
      .to('.loader__brand span', { yPercent: -110, duration: .55, stagger: .03, ease: 'power3.in' }, 2)
      .to('.loader__count, .loader__bar', { opacity: 0, duration: .3 }, 2)
      .add(resolve, 2.3)
      .to(loader, { yPercent: -100, duration: .9, ease: 'power4.inOut' }, 2.3);
  });

  if (!hero) { loaderDone.then(() => {}); return; }

  /* ---------- hero: quadro de 3 fotos que trocam juntas ----------
     A cada troca, a 1ª e a 3ª coluna sobem e a do meio desce. */
  // no celular: uma foto grande só, passando por todas as fotos das 3 colunas
  const phoneHero = window.matchMedia('(max-width: 860px)').matches;
  if (phoneHero) {
    const all = $$('.hero__cell').map((c) => $$('.hero__slide', c));
    const first = $('.hero__cell--1');
    all[0].forEach((_, i) => all.forEach((st) => { const s = st[i]; if (!s) return; if (s.parentNode !== first || i) s.classList.remove('is-on'); first.appendChild(s); }));
    $$('.hero__cell--2, .hero__cell--3').forEach((c) => c.remove());
  }
  const cells = $$('.hero__cell');
  const stacks = cells.map((c) => $$('.hero__slide', c));
  const DIRS = [1, -1, 1]; // 1 = a foto nova entra por baixo e sobe; -1 = entra por cima e desce
  const SETS = stacks[0].length;
  const SLIDE_TIME = phoneHero ? 2.3 : 3.2; // segundos entre uma troca e outra
  let cur = 0, heroVisible = true, timer = null, busy = false;
  const preload = (i) => stacks.forEach((st) => { const img = $('img', st[i % SETS]); if (img) img.loading = 'eager'; });
  const runBar = (i) => {
    timer && timer.kill();
    if (reduce) return;
    preload(i + 1);
    timer = gsap.delayedCall(SLIDE_TIME, () => goTo(cur + 1));
  };
  function goTo(n) {
    if (busy) return;
    const prev = cur;
    cur = (n + SETS) % SETS;
    busy = true;
    const tl = gsap.timeline({ onComplete: () => { busy = false; } });
    stacks.forEach((st, c) => {
      const out = st[prev], inn = st[cur], d = DIRS[c];
      const outImg = $('img', out), inImg = $('img', inn);
      inImg.loading = 'eager';
      inn.classList.add('is-on');
      gsap.set(inn, { zIndex: 2, yPercent: 100 * d });
      gsap.set(out, { zIndex: 1 });
      const at = c * .09;
      tl.to(inn, { yPercent: 0, duration: 1.35, ease: 'expo.inOut' }, at)
        .fromTo(inImg, { yPercent: -45 * d, scale: 1.25 }, { yPercent: 0, scale: 1, duration: 1.5, ease: 'expo.inOut' }, at)
        .to(out, { yPercent: -35 * d, duration: 1.35, ease: 'expo.inOut' }, at)
        .to(outImg, { scale: 1.12, duration: 1.35, ease: 'expo.inOut' }, at)
        .add(() => {
          out.classList.remove('is-on');
          gsap.set(out, { clearProps: 'zIndex,transform' });
          gsap.set(outImg, { clearProps: 'transform' });
          gsap.set(inn, { zIndex: 1 });
        }, at + 1.36);
    });
    runBar(cur);
  }
  // fora da tela, o hero para (economiza bateria e processamento)
  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: 'bottom top',
    onToggle: (self) => {
      heroVisible = self.isActive;
      if (!timer) return;
      heroVisible ? timer.resume() : timer.pause();
    },
  });
  document.addEventListener('visibilitychange', () => { if (!timer) return; if (document.hidden) timer.pause(); else if (heroVisible) timer.resume(); });

  /* ---------- animações responsivas ---------- */
  const mm = gsap.matchMedia();
  mm.add({
    desktop: '(min-width: 861px) and (prefers-reduced-motion: no-preference)',
    mobile: '(max-width: 860px) and (prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
  }, (ctx) => {
    const { desktop, mobile, reduce: rm } = ctx.conditions;

    if (rm) {
      gsap.set('[data-hero]', { opacity: 1 });
      loaderDone.then(() => {});
      return;
    }

    /* entrada do hero, depois do preloader: o quadro abre coluna por coluna */
    const heroWords = splits.get($('[data-split="hero"]')) || [];
    const firstImgs = stacks.map((st) => $('img', st[0]));
    gsap.set(cells, { clipPath: (i) => (DIRS[i] > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)') });
    gsap.set(firstImgs, { scale: 1.35, yPercent: (i) => 18 * DIRS[i] });
    gsap.set(heroWords, { yPercent: 110 });
    loaderDone.then(() => {
      gsap.timeline()
        .to(cells, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, stagger: .12, ease: 'expo.inOut' }, 0)
        .to(firstImgs, { scale: 1, yPercent: 0, duration: 1.8, stagger: .12, ease: 'expo.inOut' }, 0)
        .to(heroWords, { yPercent: 0, duration: 1.1, stagger: .045, ease: 'power4.out' }, .7)
        .fromTo('[data-hero]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .9, stagger: .12, ease: 'power3.out' }, 1.1)
        .add(() => runBar(0), 1.2);
    });

    /* hero sai com parallax: colunas em velocidades diferentes */
    cells.forEach((c, i) => gsap.to(c, { yPercent: [-8, 10, -4][i], ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } }));
    gsap.fromTo('.hero__content', { y: 0, opacity: 1 }, { y: -60, opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: hero, start: desktop ? '30% top' : '45% top', end: 'bottom top', scrub: true } });

    /* títulos: palavras sobem (nos dois sentidos) */
    splits.forEach((words, el) => {
      if (el.dataset.split === 'hero') return;
      gsap.fromTo(words, { yPercent: 110 }, {
        yPercent: 0, duration: 1, stagger: .05, ease: 'power4.out',
        scrollTrigger: { trigger: el, start: 'top 88%', end: 'bottom top', toggleActions: 'play none none reverse' },
      });
    });
    $$('[data-up]').forEach((el) => {
      gsap.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reverse' } });
    });

    /* frase de abertura: palavras acendem com a rolagem */
    if (statement) {
      gsap.fromTo($$('.w', statement), { opacity: .14 }, {
        opacity: 1, stagger: .1, ease: 'none',
        scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 45%', scrub: true },
      });
    }

    /* faixa de categorias */
    gsap.fromTo('.marquee__track', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* portfólio: scroll lateral (computador e celular) */
    {
      const track = $('.portfolio__track');
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const hz = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.portfolio', pin: '.portfolio__pin', start: 'top top', end: () => '+=' + dist() * (mobile ? .8 : 1), scrub: true, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      shots.forEach((s) => {
        const img = $('img', s);
        gsap.fromTo(img, { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: hz, start: 'left right', end: 'right left', scrub: true } });
        gsap.fromTo(s, { clipPath: 'inset(12% 0% 12% 0%)', scale: .94 }, {
          clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1, ease: 'expo.out',
          scrollTrigger: { trigger: s, containerAnimation: hz, start: 'left 95%', toggleActions: 'play none none reverse' },
        });
      });
    }

    /* foto em tela cheia: abre, mostra o texto e segue a página */
    const full = $('.full');
    if (full) {
      const tl = gsap.timeline({
        scrollTrigger: { trigger: full, pin: '.full__pin', start: 'top top', end: '+=160%', scrub: true, anticipatePin: 1 },
      });
      tl.fromTo('.full__media', { clipPath: 'inset(14% 20% 14% 20%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', duration: 1 }, 0)
        .fromTo('.full__media img', { scale: 1.3 }, { scale: 1.04, ease: 'none', duration: 1.6 }, 0)
        .fromTo('.full__shade', { opacity: 0 }, { opacity: 1, duration: .6 }, .4)
        .fromTo('.full__title .line > span', { yPercent: 110 }, { yPercent: 0, stagger: .15, duration: .6, ease: 'power3.out' }, .6)
        .to({}, { duration: .4 });
    }

    /* galeria: cartões entram ao rolar (nos dois sentidos) */
    ScrollTrigger.batch('.album-card', {
      start: 'top 92%',
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out', overwrite: true }),
      onLeaveBack: (els) => gsap.to(els, { opacity: 0, y: 50, duration: .4, overwrite: true }),
    });

    /* tipos de ensaio: item ativo acompanha a rolagem */
    const items = $$('.ensaio');
    const stages = $$('.stage');
    const setActive = (i) => {
      items.forEach((el, k) => el.classList.toggle('is-active', k === i));
      stages.forEach((el, k) => el.classList.toggle('is-active', k === i));
    };
    items.forEach((el, i) => {
      ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setActive(i) });
      if (desktop) el.addEventListener('mouseenter', () => setActive(i));
    });
    if (mobile) {
      $$('.ensaio__thumb img').forEach((img) => gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom 60%', scrub: true } }));
    }

    /* fotos subindo + três frases que se revezam */
    const rise = $('.rise');
    if (rise) {
      $$('.rise__img').forEach((fig) => {
        const sp = parseFloat(fig.dataset.speed) || 1;
        gsap.fromTo(fig, { y: 0 }, { y: () => -window.innerHeight * (mobile ? 0.75 * (1 + (sp - 1) * 0.3) : 0.8 * sp), ease: 'none', scrollTrigger: { trigger: rise, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      });
      const ph = $$('.rise__phrase');
      const tl = gsap.timeline({ scrollTrigger: { trigger: rise, start: 'top top', end: 'bottom bottom', scrub: true } });
      tl.fromTo(ph[0], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .5 })
        .to({}, { duration: .6 })
        .to(ph[0], { opacity: 0, y: -40, duration: .4 })
        .fromTo(ph[1], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, '<.2')
        .to({}, { duration: .6 })
        .to(ph[1], { opacity: 0, y: -40, duration: .4 })
        .fromTo(ph[2], { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, '<.2')
        .to({}, { duration: .6 });
    }

    /* foto da fotógrafa abre como uma cortina */
    $$('[data-reveal-img]').forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 80%', toggleActions: 'play none none reverse' } });
      gsap.fromTo($('img', el), { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* linhas do processo */
    $$('.steps__line').forEach((l) => gsap.fromTo(l, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: l, start: 'top 90%', end: 'top 55%', scrub: true } }));

    /* letras do rodapé */
    gsap.fromTo('.footer__big span', { yPercent: 100 }, { yPercent: 0, stagger: .04, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    return () => { /* matchMedia desfaz tudo ao trocar de tamanho */ };
  });

  /* fontes e imagens prontas: recalcula posições */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* links internos com rolagem suave */
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id.length > 1 && $(id);
    if (!target) return;
    e.preventDefault();
    // com o menu do celular aberto, a rolagem fica travada: fecha primeiro e rola no quadro seguinte
    const wasOpen = menu && !menu.hidden;
    if (wasOpen) setMenu(false);
    requestAnimationFrame(() => {
      const y = target.getBoundingClientRect().top + window.scrollY;
      if (lenis) lenis.scrollTo(y, { duration: wasOpen ? 1.1 : 1.4, force: true });
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  }));

})();
