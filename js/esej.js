/* Читач на есејот: содржина, напредок, цитати, слики, проектор. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // известувања (ги користи и pwa.js)
  window.ftToast = (msg, btnText, fn, ms = 5000) => {
    const t = $('#toast'), b = $('#toastBtn');
    $('#toastMsg').textContent = msg;
    b.hidden = !btnText;
    if (btnText) { b.textContent = btnText; b.onclick = () => { t.classList.remove('on'); fn && fn(); }; }
    t.classList.add('on'); clearTimeout(window.ftToast.t);
    window.ftToast.t = setTimeout(() => t.classList.remove('on'), ms);
  };

  // напредок на читањето
  const bar = $('#progress');
  const prog = () => { const h = document.documentElement; bar.style.width = (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + '%'; };
  addEventListener('scroll', prog, { passive: true }); prog();

  // активно поглавје во содржината
  const links = new Map($$('.toc a').map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    $$('.toc a[aria-current]').forEach(a => a.removeAttribute('aria-current'));
    const a = links.get(e.target.id);
    if (a) { a.setAttribute('aria-current', 'true'); const t = $('#toc'); if (t.scrollHeight > t.clientHeight) t.scrollTop = a.offsetTop - t.clientHeight / 2; }
  }), { rootMargin: '-15% 0px -75% 0px' });
  $$('.essay h1[id], .essay h2[id]').forEach(h => spy.observe(h));

  // содржина на мобилен
  const tb = $('#tocBtn'), toc = $('#toc');
  tb.addEventListener('click', () => {
    const o = toc.classList.toggle('open'); tb.setAttribute('aria-expanded', o);
    const cur = $('.toc a[aria-current]'); if (o && cur) toc.scrollTop = cur.offsetTop - toc.clientHeight / 2;
  });
  toc.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) { toc.classList.remove('open'); tb.setAttribute('aria-expanded', 'false'); } });

  // врски кон интерактивните модули
  const MOD = { 'pog-2': 'kontinuum', 'pog-4': 'dokazi', 'pog-5': 'bezbednost', 'pog-6': 'programiranje', 'pog-7': 'etika', 'pog-8': 'zakluchok' };
  Object.entries(MOD).forEach(([h, m]) => { const el = document.getElementById(h); if (el) el.insertAdjacentHTML('afterend', `<p class="back2"><a href="index.html#${m}">Отвори го интерактивниот модул за ова поглавје →</a></p>`); });

  // скокачки прозорец со изворот
  let pop = null;
  const close = () => { if (pop) { pop.remove(); pop = null; } };
  const show = a => {
    close();
    const ref = document.getElementById(a.getAttribute('href').slice(1));
    if (!ref) return;
    pop = document.createElement('div'); pop.className = 'pop'; pop.setAttribute('role', 'tooltip');
    pop.innerHTML = ref.innerHTML + `<p class="small" style="margin:.6em 0 0"><a href="#${ref.id}">Оди во литературата →</a></p>`;
    document.body.appendChild(pop);
    const r = a.getBoundingClientRect(), w = pop.offsetWidth;
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + scrollX)) + 'px';
    pop.style.top = (r.bottom + scrollY + 8) + 'px';
    pop.addEventListener('mouseleave', close);
  };
  const ess = $('.essay');
  let hoverT;
  ess.addEventListener('mouseover', e => { const a = e.target.closest('a.cite'); if (a && matchMedia('(hover:hover)').matches) { clearTimeout(hoverT); hoverT = setTimeout(() => show(a), 180); } });
  ess.addEventListener('mouseout', e => { if (e.target.closest('a.cite')) clearTimeout(hoverT); });
  ess.addEventListener('focusin', e => { const a = e.target.closest('a.cite'); if (a) show(a); });
  ess.addEventListener('click', e => {
    const a = e.target.closest('a.cite');
    if (a && !matchMedia('(hover:hover)').matches && (!pop || pop.dataset.for !== a.getAttribute('href'))) { e.preventDefault(); show(a); pop.dataset.for = a.getAttribute('href'); }
  });
  document.addEventListener('click', e => { if (pop && !e.target.closest('.pop, a.cite')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { close(); $('#lb').classList.remove('on'); } });

  // зголемување на сликите
  const lb = $('#lb');
  ess.addEventListener('click', e => { const im = e.target.closest('figure img'); if (im) { lb.querySelector('img').src = im.src; lb.querySelector('img').alt = im.alt; lb.classList.add('on'); } });
  lb.addEventListener('click', () => lb.classList.remove('on'));

  // режим за проектор
  const pb = $('#btnProj');
  pb.setAttribute('aria-pressed', document.documentElement.classList.contains('projector'));
  pb.addEventListener('click', () => {
    const on = document.documentElement.classList.toggle('projector');
    pb.setAttribute('aria-pressed', on);
    try { localStorage.setItem('ft-projector', on ? '1' : '0'); } catch (e) { /* приватен режим */ }
  });
})();
