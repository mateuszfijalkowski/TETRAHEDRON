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
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenuOpen(false); });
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
        badge.textContent = count;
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
      target.innerHTML = fresh.innerHTML;
    });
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
    }
  };
  let qtyTimer;
  document.addEventListener('change', (e) => {
    const input = e.target.closest('[data-qty-input]');
    const wrap = input && input.closest('[data-cart-key]');
    if (!wrap) return;
    clearTimeout(qtyTimer);
    qtyTimer = setTimeout(() => changeLine(wrap.dataset.cartKey, Math.max(0, Number(input.value) || 0)), 350);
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

  const showMedia = (root, thumb) => {
    const main = root.querySelector('[data-gallery-main]');
    if (!main || !thumb) return;
    main.src = thumb.dataset.src;
    main.srcset = thumb.dataset.srcset;
    main.alt = thumb.dataset.alt;
    root.querySelectorAll('.gallery__thumb').forEach((t) => t.classList.toggle('is-active', t === thumb));
  };
  document.addEventListener('click', (e) => {
    const thumb = e.target.closest('.gallery__thumb');
    if (thumb) showMedia(thumb.closest('[data-product]'), thumb);
  });

  const productData = (root) => {
    if (!root._data) root._data = JSON.parse(root.querySelector('[data-product-json]').textContent);
    return root._data;
  };
  const setButton = (button, variant, texts) => {
    const ok = variant && variant.available;
    button.disabled = !ok;
    button.textContent = !variant ? texts.unavailable : ok ? texts.add : texts.soldOut;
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
    if (variant.featured_media) showMedia(root, root.querySelector(`.gallery__thumb[data-media-id="${variant.featured_media.id}"]`));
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
    button.textContent = texts.adding;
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
      button.textContent = texts.add;
    }
  });

  // ── Paczkomat InPost w koszyku (zapis jako atrybut koszyka → widoczny w zamówieniu)
  const INPOST_ATTR = 'Paczkomat InPost';
  const inpostModal = () => document.querySelector('[data-inpost-modal]');
  const saveInpost = async (value) => {
    const res = await fetch(`${routes.cart}/update.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ attributes: { [INPOST_ATTR]: value }, sections: cartSectionIds() }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.description || data.message);
    renderSections(data.sections);
  };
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
    m.querySelector('[data-inpost-error]').hidden = true;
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
    if (e.target.closest('[data-inpost-clear]')) saveInpost('').catch((err) => showCartError(err.message));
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

  // W edytorze motywu sekcje są przeładowywane osobno — trzeba je ponownie zainicjować.
  document.addEventListener('shopify:section:load', (e) => initReveal(e.target));
})();
