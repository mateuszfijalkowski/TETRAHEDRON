/**
 * TETRAHEDRON — wspólny JavaScript motywu (bez zależności).
 * Pasek postępu, nawigacja po przewinięciu, przycisk „na górę”,
 * menu mobilne i animacja pojawiania się elementów .up.
 */
(() => {
  // Elementy pobierane przy każdym użyciu — sekcja nagłówka może zostać
  // podmieniona w edytorze motywu, więc nie trzymamy starych referencji.
  const $ = (id) => document.getElementById(id);

  // ── Przewijanie: pasek postępu, tło nawigacji, przycisk „na górę”
  let ticking = false;
  const onScroll = () => {
    const s = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const prog = $('prog');
    if (prog) prog.style.width = (h > 0 ? (s / h) * 100 : 0) + '%';
    $('nav')?.classList.toggle('solid', s > 40);
    $('btt')?.classList.toggle('show', s > 500);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // ── Menu mobilne
  const setMenuOpen = (open) => {
    const toggle = $('nav-toggle');
    const menu = $('mobile-menu');
    if (!toggle || !menu) return;
    toggle.classList.toggle('open', open);
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    menu.toggleAttribute('inert', !open);
    document.body.classList.toggle('menu-open', open);
  };
  setMenuOpen(false);

  document.addEventListener('click', (e) => {
    if (e.target.closest('#btt')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (e.target.closest('#nav-toggle')) { setMenuOpen(!$('mobile-menu')?.classList.contains('open')); return; }
    if (e.target.closest('#mobile-menu a')) setMenuOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    // Fokus był w zamykanym menu (staje się ono „inert”) — oddajemy go przyciskowi menu
    const menu = $('mobile-menu');
    const hadFocus = !!menu?.classList.contains('open') && menu.contains(document.activeElement);
    setMenuOpen(false);
    if (hadFocus) $('nav-toggle')?.focus();
  });
  window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenuOpen(false); });
  document.addEventListener('shopify:section:load', () => { setMenuOpen(false); onScroll(); });

  // ── Pojawianie się elementów przy przewijaniu
  const initReveal = (root = document) => {
    const items = root.querySelectorAll('.up:not(.in)');
    if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    items.forEach((el) => io.observe(el));
  };
  initReveal();

  // ── Bursztynowy przycisk: wnętrze bursztynu odsłaniane w miejscu kursora
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const btn = e.target instanceof Element && e.target.closest('.btn-amber');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--amb-x', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    btn.style.setProperty('--amb-y', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  // ── Pływający „Sklep”: widoczny, gdy na ekranie nie ma hero ani sekcji sklepu
  let floatIo = null;
  const initFloatShop = () => {
    floatIo?.disconnect();
    const btn = document.querySelector('[data-float-shop]');
    const zones = document.querySelectorAll('[data-float-hide]');
    if (!btn || !('IntersectionObserver' in window)) return;
    const seen = new Set();
    floatIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      btn.classList.toggle('is-visible', seen.size === 0);
    }, { threshold: 0, rootMargin: "-" + ($("nav")?.offsetHeight || 60) + "px 0px 0px 0px" }); // część pod nagłówkiem się nie liczy
    zones.forEach((z) => floatIo.observe(z));
  };
  initFloatShop();
  document.addEventListener('shopify:section:load', initFloatShop);

  // ── Gablota w sekcji sklepu: najechanie / fokus na wierszu podmienia duże zdjęcie
  const showcasePick = (e) => {
    const row = e.target instanceof Element && e.target.closest('[data-showcase] [data-row]');
    if (!row) return;
    const box = row.closest('[data-showcase]');
    const i = row.dataset.row;
    box.querySelectorAll('[data-row]').forEach((r) => r.classList.toggle('is-active', r.dataset.row === i));
    box.querySelectorAll('[data-i]').forEach((img) => img.classList.toggle('is-active', img.dataset.i === i));
  };
  document.addEventListener('pointerover', showcasePick, { passive: true });
  document.addEventListener('focusin', showcasePick);

  // ── Portfolio: filtr kategorii
  document.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-filter]');
    if (!pill) return;
    const root = pill.closest('[data-portfolio]');
    if (!root) return;
    const f = pill.dataset.filter;
    root.querySelectorAll('[data-filter]').forEach((b) => {
      const on = b === pill;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    root.querySelectorAll('[data-category]').forEach((card) => {
      card.hidden = !(f === 'all' || card.dataset.category === f);
    });
  });

  // ── Okno potwierdzenia wysłania formularza kontaktowego
  const closeModal = (modal) => {
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    setTimeout(() => modal.remove(), 300);
  };
  const initModal = () => {
    const modal = document.querySelector('[data-contact-modal].is-open');
    if (!modal) return;
    document.body.classList.add('modal-open');
    modal.querySelector('[data-modal-close]')?.focus();
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-modal-close]') || e.target.matches('[data-modal-backdrop]')) {
      closeModal(e.target.closest('[data-contact-modal]'));
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal(document.querySelector('[data-contact-modal].is-open'));
  });
  initModal();

  // ════════════════════════════════════════════════════════════
  //  SKLEP
  // ════════════════════════════════════════════════════════════
  const routes = (window.theme && window.theme.routes) || { cart: '/cart', cartAdd: '/cart/add', cartChange: '/cart/change' };

  // ── Pole ilości „− 1 +”
  document.addEventListener('click', (e) => {
    const step = e.target.closest('[data-qty-step]');
    if (!step) return;
    const input = step.closest('[data-qty]').querySelector('[data-qty-input]');
    const min = Number(input.min || 0);
    input.value = Math.max(min, (Number(input.value) || 0) + Number(step.dataset.qtyStep));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  // ── Liczniki koszyka w nagłówku
  const setCartCount = (count) => {
    document.querySelectorAll('[data-cart-icon]').forEach((icon) => {
      let badge = icon.querySelector('.cart-icon__count');
      if (count > 0) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'cart-icon__count';
          badge.setAttribute('aria-hidden', 'true');
          icon.appendChild(badge);
        }
        const grew = count > Number(badge.textContent || 0);
        badge.textContent = count;
        if (grew) {
          // „podskok” licznika po dodaniu do koszyka (restart animacji)
          badge.classList.remove('is-bumped');
          void badge.offsetWidth;
          badge.classList.add('is-bumped');
        }
      } else if (badge) {
        badge.remove();
      }
    });
  };

  // ── Podmiana sekcji wyrenderowanych przez Shopify (Section Rendering API)
  const cartSectionIds = () => {
    const ids = ['cart-drawer'];
    document.querySelectorAll('[data-cart-section]').forEach((el) => ids.push(el.dataset.cartSection));
    return ids;
  };
  const renderSections = (sections) => {
    if (!sections) return;
    let initExpressButtons = false;
    Object.entries(sections).forEach(([id, html]) => {
      const target = document.getElementById(`shopify-section-${id}`);
      if (!target || !html) return;
      const fresh = new DOMParser().parseFromString(html, 'text/html').getElementById(`shopify-section-${id}`);
      if (!fresh) return;
      if (id === 'cart-drawer') {
        // zachowaj stan otwarcia panelu
        const panel = fresh.querySelector('[data-cart-drawer]');
        const open = target.querySelector('[data-cart-drawer]')?.classList.contains('is-open');
        if (panel && open) { panel.classList.add('is-open'); panel.removeAttribute('inert'); panel.setAttribute('aria-hidden', 'false'); }
      }
      // Szybkie płatności: Shopify uruchamia przyciski raz po wczytaniu strony,
      // więc działający blok przenosimy do nowej wersji sekcji zamiast go odtwarzać.
      const liveExpress = target.querySelector('[data-cart-express]');
      const freshExpress = fresh.querySelector('[data-cart-express]');
      if (liveExpress && freshExpress) freshExpress.replaceWith(liveExpress);
      if (freshExpress && !liveExpress) initExpressButtons = true;
      target.replaceChildren(...fresh.childNodes);
    });
    if (initExpressButtons) window.Shopify?.StorefrontExpressButtons?.initialize?.();
    const drawer = document.querySelector('[data-cart-drawer]');
    if (drawer) setCartCount(Number(drawer.dataset.cartCount));
  };

  // ── Panel boczny koszyka
  let lastFocus = null;
  const drawerEl = () => document.querySelector('[data-cart-drawer]');
  const openDrawer = () => {
    const d = drawerEl();
    if (!d) return false;
    lastFocus = document.activeElement;
    d.classList.add('is-open');
    d.removeAttribute('inert');
    d.setAttribute('aria-hidden', 'false');
    document.body.classList.add('drawer-open');
    setMenuOpen(false);
    d.querySelector('.drawer__panel')?.focus();
    return true;
  };
  const closeDrawer = () => {
    const d = drawerEl();
    if (!d || !d.classList.contains('is-open')) return;
    d.classList.remove('is-open');
    d.setAttribute('inert', '');
    d.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('drawer-open');
    lastFocus?.focus?.();
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-close]')) { closeDrawer(); return; }
    const icon = e.target.closest('[data-cart-icon]');
    if (icon && !(window.theme && window.theme.isCartPage) && openDrawer()) e.preventDefault();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('[data-inpost-modal].is-open')) closeDrawer();
  });

  // ── Zmiana ilości / usunięcie pozycji koszyka
  const showCartError = (message) => {
    document.querySelectorAll('[data-cart-error]').forEach((el) => {
      el.textContent = message;
      el.hidden = !message;
    });
  };
  const refreshCart = async () => {
    const res = await fetch(`${routes.root}?sections=${cartSectionIds().join(',')}`);
    renderSections(await res.json());
  };
  const changeLine = async (key, quantity) => {
    // Usunięcie pozycji kasuje element z fokusem — po odświeżeniu oddajemy fokus panelowi
    const hadDrawerFocus = !!drawerEl()?.contains(document.activeElement);
    const busy = document.querySelectorAll('[data-cart-drawer], [data-cart-section]');
    busy.forEach((el) => el.setAttribute('data-cart-busy', ''));
    try {
      const res = await fetch(`${routes.cartChange}.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ id: key, quantity, sections: cartSectionIds() }),
      });
      const data = await res.json();
      if (!res.ok) {
        // np. brak tylu sztuk na stanie — pokaż komunikat Shopify i odśwież koszyk
        await refreshCart();
        showCartError(data.description || data.message || '');
        return;
      }
      renderSections(data.sections);
    } catch (err) {
      window.location.href = routes.cart;
    } finally {
      document.querySelectorAll('[data-cart-drawer], [data-cart-section]').forEach((el) => el.removeAttribute('data-cart-busy'));
      const d = drawerEl();
      if (hadDrawerFocus && d?.classList.contains('is-open') && !d.contains(document.activeElement)) {
        d.querySelector('.drawer__panel')?.focus();
      }
    }
  };
  // Osobny licznik dla każdej pozycji — szybka zmiana dwóch pozycji nie kasuje pierwszej
  const qtyTimers = new Map();
  document.addEventListener('change', (e) => {
    const input = e.target.closest('[data-qty-input]');
    const wrap = input && input.closest('[data-cart-key]');
    if (!wrap) return;
    const key = wrap.dataset.cartKey;
    clearTimeout(qtyTimers.get(key));
    qtyTimers.set(key, setTimeout(() => {
      qtyTimers.delete(key);
      changeLine(key, Math.max(0, Number(input.value) || 0));
    }, 350));
  });
  document.addEventListener('click', (e) => {
    const remove = e.target.closest('[data-cart-remove]');
    if (!remove) return;
    e.preventDefault();
    changeLine(remove.dataset.cartRemove, 0);
  });

  // ── Strona produktu: galeria, warianty, dodawanie do koszyka
  const formatMoney = (cents, format) => {
    const value = (cents / 100);
    const fmt = (n, dec, thou, sep) => {
      const [i, d] = n.toFixed(dec).split('.');
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, thou) + (d ? sep + d : '');
    };
    return (format || '{{amount}}').replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => ({
      amount: fmt(value, 2, ',', '.'),
      amount_no_decimals: fmt(value, 0, ',', '.'),
      amount_with_comma_separator: fmt(value, 2, '.', ','),
      amount_no_decimals_with_comma_separator: fmt(value, 0, '.', ','),
      amount_with_space_separator: fmt(value, 2, ' ', ','),
      amount_no_decimals_with_space_separator: fmt(value, 0, ' ', ','),
      amount_with_apostrophe_separator: fmt(value, 2, "'", '.'),
    })[k] ?? fmt(value, 2, ',', '.'));
  };

  // ── Galeria produktu: przesuwanie (scroll-snap), miniatury, kropki, pełny ekran z powiększeniem
  const galleryIndex = (track) => Math.round(track.scrollLeft / (track.clientWidth || 1));
  const goToSlide = (gallery, index, smooth = true) => {
    const track = gallery.querySelector('[data-gallery-track]');
    if (!track) return;
    track.scrollTo({ left: index * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    markSlide(gallery, index);
  };
  const markSlide = (gallery, index) => {
    gallery.querySelectorAll('[data-gallery-thumb]').forEach((t, i) => t.classList.toggle('is-active', i === index));
    gallery.querySelectorAll('.gallery__dot').forEach((d, i) => d.classList.toggle('is-active', i === index));
  };
  const showMedia = (root, mediaId) => {
    const gallery = root && root.querySelector('[data-gallery]');
    const slide = gallery && gallery.querySelector(`[data-gallery-slide][data-media-id="${mediaId}"]`);
    if (slide) goToSlide(gallery, Number(slide.dataset.gallerySlide));
  };
  const initGalleries = (scope = document) => {
    scope.querySelectorAll('[data-gallery]').forEach((gallery) => {
      if (gallery._ready) return;
      gallery._ready = true;
      const track = gallery.querySelector('[data-gallery-track]');
      if (!track) return;
      const start = gallery.querySelector(`[data-gallery-slide][data-media-id="${gallery.dataset.startMedia}"]`);
      if (start) goToSlide(gallery, Number(start.dataset.gallerySlide), false);
      let t;
      track.addEventListener('scroll', () => {
        clearTimeout(t);
        t = setTimeout(() => markSlide(gallery, galleryIndex(track)), 60);
      }, { passive: true });
    });
  };
  initGalleries();
  document.addEventListener('shopify:section:load', (e) => initGalleries(e.target));
  // Miniatury na komputerze: zdjęcie zmienia się już po najechaniu myszą (kliknięcie działa jak dotąd).
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || !(e.target instanceof Element)) return;
    const thumb = e.target.closest('[data-gallery-thumb]');
    if (thumb && !thumb.classList.contains('is-active')) goToSlide(thumb.closest('[data-gallery]'), Number(thumb.dataset.galleryThumb));
  });

  // Pełny ekran
  let lightboxReturn = null;
  const lbCount = (lb) => {
    const track = lb.querySelector('[data-lightbox-track]');
    lb.querySelector('[data-lightbox-current]').textContent = galleryIndex(track) + 1;
  };
  const unzoom = (lb) => {
    lb.classList.remove('is-zoomed');
    lb.querySelectorAll('.lightbox__slide.is-zoomed').forEach((s) => s.classList.remove('is-zoomed'));
  };
  const openLightbox = (gallery, index) => {
    const lb = gallery.querySelector('[data-lightbox]');
    if (!lb) return;
    lightboxReturn = document.activeElement;
    lb.querySelectorAll('[data-lightbox-img]').forEach((img) => { img.loading = 'eager'; });
    lb.classList.add('is-open');
    lb.removeAttribute('inert');
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    const track = lb.querySelector('[data-lightbox-track]');
    track.scrollTo({ left: index * track.clientWidth, behavior: 'auto' });
    lbCount(lb);
    lb.querySelector('.lightbox__panel').focus();
    if (!lb._ready) {
      lb._ready = true;
      track.addEventListener('scroll', () => lbCount(lb), { passive: true });
    }
  };
  const closeLightbox = () => {
    const lb = document.querySelector('[data-lightbox].is-open');
    if (!lb) return;
    unzoom(lb);
    lb.classList.remove('is-open');
    lb.setAttribute('inert', '');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    const gallery = lb.closest('[data-gallery]');
    goToSlide(gallery, galleryIndex(lb.querySelector('[data-lightbox-track]')), false);
    lightboxReturn?.focus?.();
  };
  const stepLightbox = (lb, dir) => {
    unzoom(lb);
    const track = lb.querySelector('[data-lightbox-track]');
    const max = track.children.length - 1;
    const next = Math.min(max, Math.max(0, galleryIndex(track) + dir));
    track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
  };
  const toggleZoom = (img, e) => {
    const slide = img.closest('.lightbox__slide');
    const lb = img.closest('[data-lightbox]');
    if (slide.classList.contains('is-zoomed')) { unzoom(lb); return; }
    const r = img.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    slide.classList.add('is-zoomed');
    lb.classList.add('is-zoomed');
    // przewiń tak, by kliknięty punkt był na środku ekranu
    slide.scrollLeft = fx * img.offsetWidth - slide.clientWidth / 2;
    slide.scrollTop = fy * img.offsetHeight - slide.clientHeight / 2;
  };

  document.addEventListener('click', (e) => {
    const thumb = e.target.closest('[data-gallery-thumb]');
    if (thumb) { goToSlide(thumb.closest('[data-gallery]'), Number(thumb.dataset.galleryThumb)); return; }
    const slide = e.target.closest('[data-gallery-slide]');
    if (slide) { openLightbox(slide.closest('[data-gallery]'), Number(slide.dataset.gallerySlide)); return; }
    if (e.target.closest('[data-lightbox-close]')) { closeLightbox(); return; }
    const step = e.target.closest('[data-lightbox-step]');
    if (step) { stepLightbox(step.closest('[data-lightbox]'), Number(step.dataset.lightboxStep)); return; }
    const img = e.target.closest('[data-lightbox-img]');
    if (img) toggleZoom(img, e);
  });
  // Powiększone zdjęcie myszą: ruch kursora przesuwa widok
  document.addEventListener('mousemove', (e) => {
    const slide = e.target.closest && e.target.closest('.lightbox__slide.is-zoomed');
    if (!slide) return;
    const r = slide.getBoundingClientRect();
    slide.scrollLeft = ((e.clientX - r.left) / r.width) * (slide.scrollWidth - slide.clientWidth);
    slide.scrollTop = ((e.clientY - r.top) / r.height) * (slide.scrollHeight - slide.clientHeight);
  });
  document.addEventListener('keydown', (e) => {
    const lb = document.querySelector('[data-lightbox].is-open');
    if (!lb) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); closeLightbox(); }
    if (e.key === 'ArrowRight') stepLightbox(lb, 1);
    if (e.key === 'ArrowLeft') stepLightbox(lb, -1);
  });
  window.addEventListener('resize', () => {
    document.querySelectorAll('[data-gallery]').forEach((g) => {
      const track = g.querySelector('[data-gallery-track]');
      if (track) goToSlide(g, galleryIndex(track), false);
    });
  });

  const productData = (root) => {
    if (!root._data) root._data = JSON.parse(root.querySelector('[data-product-json]').textContent);
    return root._data;
  };
  // Napis przycisku siedzi w [data-add-label] (bursztynowy przycisk ma warstwę tła) — gdy go brak, cały przycisk.
  const setLabel = (button, text) => { (button.querySelector('[data-add-label]') || button).textContent = text; };
  const setButton = (button, variant, texts) => {
    const ok = variant && variant.available;
    button.disabled = !ok;
    setLabel(button, !variant ? texts.unavailable : ok ? texts.add : texts.soldOut);
  };

  document.addEventListener('change', (e) => {
    const radio = e.target.closest('[data-option-index]');
    const root = radio && radio.closest('[data-product]');
    if (!root) return;
    const data = productData(root);
    const selected = [...root.querySelectorAll('[data-option-index]:checked')].map((r) => r.value);
    const variant = data.variants.find((v) => v.options.every((o, i) => o === selected[i]));
    const form = root.querySelector('[data-product-form]');
    setButton(form.querySelector('[data-add-button]'), variant, data.texts);
    form.querySelector('[data-add-error]').hidden = true;
    if (!variant) return;
    form.querySelector('[data-variant-id]').value = variant.id;
    root.querySelector('[data-price-current]').textContent = formatMoney(variant.price, data.moneyFormat);
    const compare = root.querySelector('[data-price-compare]');
    compare.hidden = !(variant.compare_at_price > variant.price);
    if (!compare.hidden) compare.textContent = formatMoney(variant.compare_at_price, data.moneyFormat);
    if (variant.featured_media) showMedia(root, variant.featured_media.id);
    const url = new URL(window.location.href);
    url.searchParams.set('variant', variant.id);
    window.history.replaceState({}, '', url);
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-product-form]');
    if (!form || !drawerEl()) return;
    e.preventDefault();
    const root = form.closest('[data-product]');
    const texts = productData(root).texts;
    const button = form.querySelector('[data-add-button]');
    const error = form.querySelector('[data-add-error]');
    error.hidden = true;
    button.disabled = true;
    setLabel(button, texts.adding);
    const body = new FormData(form);
    body.append('sections', cartSectionIds().join(','));
    try {
      const res = await fetch(`${routes.cartAdd}.js`, { method: 'POST', headers: { Accept: 'application/json' }, body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.description || data.message || texts.error);
      renderSections(data.sections);
      openDrawer();
    } catch (err) {
      error.textContent = err.message || texts.error;
      error.hidden = false;
    } finally {
      button.disabled = false;
      setLabel(button, texts.add);
    }
  });

  // ── Dostawa w koszyku (snippet cart-delivery): atrybuty koszyka → widoczne w zamówieniu.
  // „Dostawa” = nazwa stawki wysyłki, „Paczkomat InPost” = wybrany punkt.
  const DELIVERY_ATTR = 'Dostawa';
  const INPOST_ATTR = 'Paczkomat InPost';
  const LOCKER_METHOD = 'Paczkomat InPost';
  const inpostModal = () => document.querySelector('[data-inpost-modal]');
  const saveAttributes = async (attributes) => {
    const res = await fetch(`${routes.cart}/update.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ attributes, sections: cartSectionIds() }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.description || data.message);
    renderSections(data.sections);
  };
  const saveInpost = (value) => saveAttributes({ [INPOST_ATTR]: value });

  // Wybór sposobu dostawy. Przy kurierze czyścimy punkt, żeby w zamówieniu nie został stary paczkomat;
  // przy paczkomacie bez punktu od razu otwieramy mapę.
  document.addEventListener('change', async (e) => {
    const radio = e.target.closest('[data-delivery-method]');
    if (!radio) return;
    const method = radio.value;
    const attrs = { [DELIVERY_ATTR]: method };
    if (method !== LOCKER_METHOD) attrs[INPOST_ATTR] = '';
    try {
      await saveAttributes(attrs);
      if (method === LOCKER_METHOD && !document.querySelector('.delivery__point-value')) openInpost();
    } catch (err) { showCartError(err.message); }
  });

  // Kasa Shopify nie pokazuje atrybutów koszyka, ale pokazuje właściwości produktu.
  // Dlatego tuż przed kasą dopisujemy punkt do JEDNEJ pozycji koszyka („Paczkomat InPost: …”),
  // a przy kurierze usuwamy go ze wszystkich pozycji.
  const syncLockerProperty = async (label) => {
    for (let guard = 0; guard < 10; guard += 1) {
      const cart = await fetch(`${routes.cart}.js`, { headers: { Accept: 'application/json' } }).then((r) => r.json());
      const withProp = cart.items
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => item.properties && item.properties[INPOST_ATTR]);
      let target = null;
      let value = null;
      if (!label) {
        target = withProp[0];
      } else if (withProp.length === 0) {
        target = cart.items.length ? { item: cart.items[0], index: 0 } : null;
        value = label;
      } else if (withProp.length > 1) {
        target = withProp[1];
      } else if (withProp[0].item.properties[INPOST_ATTR] !== label) {
        target = withProp[0];
        value = label;
      }
      if (!target) return;
      const properties = { ...(target.item.properties || {}) };
      // Usunięcie klucza Shopify ignoruje (pusty zestaw właściwości nic nie zmienia),
      // dlatego czyścimy wartością pustą — kasa i zamówienie nie pokazują pustych właściwości.
      properties[INPOST_ATTR] = value || '';
      const res = await fetch(`${routes.cartChange}.js`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ line: target.index + 1, quantity: target.item.quantity, properties }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.description || data.message || '');
      }
    }
  };

  // Powrót przyciskiem „Wstecz” z kasy (bfcache, np. Safari): przycisk kasy znów aktywny
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) document.querySelectorAll('[data-checkout]').forEach((b) => { b.disabled = false; });
  });

  // Przycisk kasy na stronie koszyka: bez wybranej dostawy (lub punktu) nie przepuszcza dalej.
  document.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-checkout]');
    if (!button) return;
    e.preventDefault();
    if (button.dataset.deliveryOk !== 'true') {
      const todo = document.querySelector('[data-delivery-todo]');
      const box = document.querySelector('[data-delivery]');
      box?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (todo) { todo.classList.remove('is-alert'); void todo.offsetWidth; todo.classList.add('is-alert'); }
      return;
    }
    const form = button.form;
    button.disabled = true;
    try {
      const method = form.querySelector('[data-delivery-method]:checked')?.value;
      const point = document.querySelector('.delivery__point-value')?.textContent.trim() || '';
      await syncLockerProperty(method === LOCKER_METHOD ? point : '');
    } catch (err) {
      // punkt i tak jest w atrybutach zamówienia — nie blokujemy kasy
    }
    const go = document.createElement('input');
    go.type = 'hidden';
    go.name = 'checkout';
    go.value = '1';
    form.appendChild(go);
    HTMLFormElement.prototype.submit.call(form);
  });
  let geowidgetLoaded = false;
  const loadGeowidget = (modal) => {
    const holder = modal.querySelector('[data-inpost-map]');
    if (!holder || geowidgetLoaded) return;
    geowidgetLoaded = true;
    const base = modal.dataset.sandbox === 'true'
      ? 'https://sandbox-easy-geowidget-sdk.easypack24.net'
      : 'https://geowidget.inpost.pl';
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${base}/inpost-geowidget.css`;
    document.head.appendChild(css);
    const script = document.createElement('script');
    script.src = `${base}/inpost-geowidget.js`;
    script.defer = true;
    document.head.appendChild(script);
    const widget = document.createElement('inpost-geowidget');
    widget.setAttribute('token', modal.dataset.token);
    widget.setAttribute('language', modal.dataset.lang);
    widget.setAttribute('config', 'parcelcollect');
    widget.setAttribute('onpoint', 'tetraInpostPoint');
    holder.appendChild(widget);
  };
  const pointLabel = (p) => {
    const a = p.address || {};
    const d = p.address_details || {};
    const line1 = a.line1 || [d.street, d.building_number].filter(Boolean).join(' ');
    const line2 = a.line2 || [d.post_code, d.city].filter(Boolean).join(' ');
    return [p.name, [line1, line2].filter(Boolean).join(', ')].filter(Boolean).join(' — ');
  };
  let inpostLastFocus = null;
  const openInpost = () => {
    const m = inpostModal();
    if (!m) return;
    inpostLastFocus = document.activeElement;
    loadGeowidget(m);
    m.classList.add('is-open');
    m.removeAttribute('inert');
    m.setAttribute('aria-hidden', 'false');
    const err = m.querySelector('[data-inpost-error]');
    if (err) err.hidden = true;
    m.querySelector('.inpost-modal__panel').focus();
  };
  const closeInpost = () => {
    const m = inpostModal();
    if (!m || !m.classList.contains('is-open')) return;
    m.classList.remove('is-open');
    m.setAttribute('inert', '');
    m.setAttribute('aria-hidden', 'true');
    (document.querySelector('[data-inpost-open]') || inpostLastFocus)?.focus?.();
  };
  const choosePoint = async (label) => {
    if (!label) return;
    try { await saveInpost(label); closeInpost(); } catch (err) { showCartError(err.message); closeInpost(); }
  };
  let lastPoint = '';
  window.tetraInpostPoint = (point) => {
    const label = pointLabel(point || {});
    if (label === lastPoint) return; // zdarzenie i funkcja mogą przyjść razem
    lastPoint = label;
    setTimeout(() => { lastPoint = ''; }, 1000);
    choosePoint(label);
  };
  document.addEventListener('tetraInpostPoint', (e) => window.tetraInpostPoint(e.detail || e.details));
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-inpost-open]')) { openInpost(); return; }
    if (e.target.closest('[data-inpost-close]')) { closeInpost(); return; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInpost(); });
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-inpost-manual]');
    if (!form) return;
    e.preventDefault();
    const code = form.code.value.toUpperCase().replace(/\s+/g, '');
    const valid = /^[A-Z0-9-]{4,12}$/.test(code) && /[A-Z]/.test(code) && /\d/.test(code);
    form.querySelector('[data-inpost-error]').hidden = valid;
    if (valid) choosePoint(code);
  });

  document.addEventListener('shopify:section:load', (e) => {
    if (e.target.id === 'shopify-section-cart-drawer') document.body.classList.remove('drawer-open');
  });

  // ── Kolekcja: filtry i sortowanie bez przeładowania strony (Section Rendering API).
  // Bez JS formularz działa zwykłym wysłaniem (przycisk w <noscript>).
  let filtersAbort = null;
  const renderCollection = async (href, push = true) => {
    const root = document.querySelector('[data-collection]');
    if (!root) return;
    const url = new URL(href, window.location.origin);
    const fetchUrl = new URL(url);
    fetchUrl.searchParams.set('section_id', root.dataset.sectionId);
    filtersAbort?.abort();
    filtersAbort = new AbortController();
    root.setAttribute('aria-busy', 'true');
    try {
      const res = await fetch(fetchUrl, { signal: filtersAbort.signal });
      if (!res.ok) throw new Error(String(res.status));
      const fresh = new DOMParser().parseFromString(await res.text(), 'text/html').querySelector('[data-collection]');
      if (!fresh) throw new Error('no section');
      // zachowaj otwarty panel i fokus na tym samym polu
      const panelOpen = root.querySelector('[data-filters-more]')?.open;
      const active = document.activeElement;
      let focusSel = null;
      if (active && root.contains(active) && active.name) {
        focusSel = `[name="${CSS.escape(active.name)}"]`;
        if (active.type === 'checkbox') focusSel += `[value="${CSS.escape(active.value)}"]`;
        // po wyborze sortowania lista się zamyka — fokus wraca na jej przycisk
        if (active.closest('[data-sort-menu]')) focusSel = '[data-sort-menu] > summary';
      }
      root.replaceChildren(...fresh.childNodes);
      if (panelOpen) root.querySelector('[data-filters-more]')?.setAttribute('open', '');
      if (focusSel) root.querySelector(focusSel)?.focus({ preventScroll: true });
      initReveal(root);
      if (push) window.history.pushState({ collection: true }, '', url.pathname + url.search);
    } catch (err) {
      if (err.name !== 'AbortError') window.location.assign(url);
    } finally {
      root.removeAttribute('aria-busy');
    }
  };
  const filtersHref = (form) => {
    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => { if (String(value).trim() !== '') params.append(key, value); });
    const qs = params.toString();
    return form.getAttribute('action') + (qs ? `?${qs}` : '');
  };
  document.addEventListener('change', (e) => {
    const form = e.target.closest('[data-filters]');
    if (form) renderCollection(filtersHref(form));
  });
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-filters]');
    if (!form) return;
    e.preventDefault();
    renderCollection(filtersHref(form));
  });
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-filter-link]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    renderCollection(link.href);
  });
  // Panel „Filtry” i lista sortowania: klik obok albo Escape zamyka (otwarcie jednego zamyka drugi).
  const MENUS = '[data-filters-more][open], [data-sort-menu][open]';
  document.addEventListener('click', (e) => {
    document.querySelectorAll(MENUS).forEach((panel) => {
      if (!panel.contains(e.target)) panel.removeAttribute('open');
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll(MENUS).forEach((panel) => {
      panel.removeAttribute('open');
      panel.querySelector('summary')?.focus();
    });
  });
  window.addEventListener('popstate', () => {
    if (document.querySelector('[data-collection]')) renderCollection(window.location.href, false);
  });

  // ── Okna <dialog> (tabela rozmiarów, zapytanie o produkt).
  // Przeglądarka sama obsługuje Escape, fokus i tło; tu tylko otwieranie i zamykanie.
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-dialog-open]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.dialogOpen);
      if (dialog && !dialog.open) dialog.showModal();
      return;
    }
    if (e.target.closest('[data-dialog-close]')) { e.target.closest('dialog')?.close(); return; }
    // kliknięcie w przyciemnione tło (poza oknem) zamyka okno
    if (e.target instanceof HTMLDialogElement && e.target.open) {
      const r = e.target.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) e.target.close();
    }
  });
  // po wysłaniu formularza (sukces lub błąd) strona wraca z otwartym oknem
  document.querySelectorAll('[data-dialog-autoopen]').forEach((el) => el.closest('dialog')?.showModal());

  // Zapytanie o produkt: dopisz aktualnie wybrany wariant tuż przed wysłaniem
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-ask-form]');
    if (!form) return;
    const field = form.querySelector('[data-ask-variant]');
    const product = form.closest('[data-product]');
    if (!field || !product) return;
    const values = [...product.querySelectorAll('[data-product-form] input[type="radio"]:checked')].map((i) => i.value);
    if (values.length) field.value = values.join(' / ');
  });

  // ── Podobne produkty: rekomendacje Shopify zamiast kolekcji zapasowej, jeśli są
  document.querySelectorAll('[data-related][data-url]').forEach(async (root) => {
    try {
      const res = await fetch(root.dataset.url);
      if (!res.ok) return;
      const fresh = new DOMParser().parseFromString(await res.text(), 'text/html').querySelector('[data-related]');
      if (!fresh?.querySelector('[data-related-grid]')) return; // brak rekomendacji — zostaje kolekcja zapasowa
      root.replaceChildren(...fresh.childNodes);
      initReveal(root);
    } catch (_) { /* zostaje kolekcja zapasowa */ }
  });

  // W edytorze motywu sekcje są przeładowywane osobno — trzeba je ponownie zainicjować.
  document.addEventListener('shopify:section:load', (e) => initReveal(e.target));

  // ── Stopka: Shopify dokleja link „Preferencje dotyczące plików cookie” — skracamy jego nazwę
  const legalRow = document.querySelector('[data-cookie-label]');
  if (legalRow) {
    const label = legalRow.dataset.cookieLabel;
    const shorten = () => legalRow.querySelectorAll('a[href="#shopifyReshowConsentBanner"]').forEach((a) => {
      if (a.textContent !== label) a.textContent = label;
    });
    shorten();
    new MutationObserver(shorten).observe(legalRow, { childList: true });
  }
})();
