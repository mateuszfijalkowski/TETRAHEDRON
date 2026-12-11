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

  // W edytorze motywu sekcje są przeładowywane osobno — trzeba je ponownie zainicjować.
  document.addEventListener('shopify:section:load', (e) => initReveal(e.target));
})();
