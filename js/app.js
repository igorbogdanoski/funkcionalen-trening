/* Професионален пристап во функционалниот тренинг — интерактивни модули.
   Сите бројки се од уредената верзија на есејот (декември 2026). */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fmt = (x, d = 0) => (Number.isFinite(x) ? x : 0).toFixed(d).replace('.', ',').replace('-', '−').replace(/\B(?=(\d{3})+(?!\d))(?=[^,]*$)/g, '.');
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('ft-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ft-' + k, JSON.stringify(v)); } catch (e) { /* приватен режим */ } }
};
const SIZES = {"Esej_Profesionalen_pristap_FT.pdf": 1455080, "Esej_Profesionalen_pristap_FT.docx": 1387330, "Beleshki_za_izmenite.docx": 18930, "Prezentacija_svetla.pdf": 13593495, "Prezentacija_svetla.pptx": 14712853, "Prezentacija_temna.pdf": 16616382, "Prezentacija_temna.pptx": 18295398, "Podkast_Funkcionalen_trening.m4a": 7754525, "Podkast_Naukata_zad_FT.m4a": 35484160, "Funkcionalen_trening.apk": 1264222, "Video_Funkcionalen_trening.mp4": 12445584, "Sliki_od_esejot.zip": 1287065};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------ помошни */
const tip = $('#tip');
function tipShow(html, x, y) {
  tip.innerHTML = html; tip.classList.add('on');
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, x + 14)) + 'px';
  tip.style.top = (y + h + 24 > innerHeight ? y - h - 14 : y + 16) + 'px';
}
const tipHide = () => tip.classList.remove('on');

function toast(msg, btnText, fn, ms = 5000) {
  const t = $('#toast'), b = $('#toastBtn');
  $('#toastMsg').textContent = msg;
  b.hidden = !btnText; if (btnText) { b.textContent = btnText; b.onclick = () => { t.classList.remove('on'); fn && fn(); }; }
  t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms);
}
window.ftToast = toast;

function tabs(list, onSel) {
  const btns = $$('[role=tab]', list);
  const sel = (b, focus) => {
    btns.forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    if (focus) b.focus();
    onSel(b.dataset.k, b);
  };
  list.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) sel(b); });
  list.addEventListener('keydown', e => {
    const i = btns.indexOf(document.activeElement); if (i < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); sel(btns[(i + 1) % btns.length], true); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); sel(btns[(i - 1 + btns.length) % btns.length], true); }
  });
  sel(btns.find(b => b.getAttribute('aria-selected') === 'true') || btns[0]);
}
const panels = (scope, k) => $$(':scope > [data-p]', scope).forEach(p => { p.hidden = p.dataset.p !== k; });

function bars(el, rows, o = {}) {
  const max = o.max || Math.max(...rows.map(r => r.v));
  el.innerHTML = rows.map(r => `<div class="bar${o.nonum ? ' nonum' : ''}"><div class="lab">${r.lab}${r.sub ? `<small>${r.sub}</small>` : ''}</div>
    <div class="trk"><div class="val" style="width:${Math.max(1.5, r.v / max * 100)}%;background:${r.col || 'var(--blue)'}"></div></div>
    ${o.nonum ? '' : `<div class="num">${r.txt ?? fmt(r.v, o.dec || 0) + (o.unit || '')}</div>`}</div>`).join('');
}

/* forest-график со интервали на доверба, нацртан според ширината */
function forest(svg, rows, o) {
  const draw = () => {
    const W = Math.max(300, svg.clientWidth || svg.parentNode.clientWidth || 600);
    const narrow = W < 520, rh = narrow ? 54 : 48, top = 6, bottom = 46;
    const labW = narrow ? Math.min(W * .5, 200) : Math.min(Math.max(W * .38, 170), 300);
    const x0 = labW + 10, x1 = W - 14, H = top + rows.length * rh + bottom;
    const lg = v => Math.log(v);
    const sx = v => o.log ? x0 + (lg(v) - lg(o.min)) / (lg(o.max) - lg(o.min)) * (x1 - x0) : x0 + (v - o.min) / (o.max - o.min) * (x1 - x0);
    let s = '';
    o.ticks.forEach(t => { s += `<line class="grid" x1="${sx(t)}" x2="${sx(t)}" y1="${top}" y2="${H - bottom}"/><text x="${sx(t)}" y="${H - bottom + 18}" text-anchor="middle">${fmt(t, t % 1 ? 1 : 0)}</text>`; });
    s += `<line class="zero" x1="${sx(o.ref)}" x2="${sx(o.ref)}" y1="${top}" y2="${H - bottom}"/>`;
    s += `<text x="${(x0 + x1) / 2}" y="${H - 6}" text-anchor="middle">${o.xlab}</text>`;
    rows.forEach((r, i) => {
      const y = top + i * rh + rh / 2, c = `var(--${r.col})`, cx = sx(Math.min(o.max, Math.max(o.min, r.est)));
      s += `<g class="r" tabindex="0" data-i="${i}" aria-label="${r.lab} ${r.sub}: ${r.tipTxt || ''}"><rect class="rowbg" x="0" y="${y - rh / 2 + 2}" width="${W}" height="${rh - 4}" rx="8"/>`;
      s += `<text class="lbl" x="6" y="${y - 3}" ${narrow ? 'style="font-size:13px"' : ''}>${r.lab}</text><text x="6" y="${y + 14}" ${narrow ? 'style="font-size:12px"' : ''}>${r.sub}</text>`;
      if (r.lo != null) s += `<line class="ci" x1="${sx(Math.max(o.min, r.lo))}" x2="${sx(Math.min(o.max, r.hi))}" y1="${y}" y2="${y}" stroke="${c}"/>`;
      if (r.lo == null) s += `<path d="M${cx} ${y - 8} L${cx + 8} ${y} L${cx} ${y + 8} L${cx - 8} ${y} Z" fill="var(--bg)" stroke="${c}" stroke-width="2.5"/>`;
      else s += `<circle cx="${cx}" cy="${y}" r="7" fill="${r.sig ? c : 'var(--bg)'}" stroke="${r.sig ? 'var(--bg)' : c}" stroke-width="${r.sig ? 2 : 2.5}"/>`;
      s += `<rect class="hit" x="0" y="${y - rh / 2}" width="${W}" height="${rh}"/></g>`;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px'; svg.innerHTML = s;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg); draw();
  const show = (e, g) => { const r = rows[+g.dataset.i]; const b = g.getBoundingClientRect(); tipShow(`<b>${r.lab}</b> · ${r.sub}<br>${r.tipTxt}<br><span style="opacity:.8">${r.src}</span>`, e.clientX ?? b.left + b.width / 2, e.clientY ?? b.top); };
  svg.addEventListener('pointermove', e => { const g = e.target.closest('g.r'); g ? show(e, g) : tipHide(); });
  svg.addEventListener('pointerleave', tipHide);
  svg.addEventListener('focusin', e => { const g = e.target.closest('g.r'); if (g) { const b = g.getBoundingClientRect(); show({ clientX: b.left + 40, clientY: b.bottom - 10 }, g); } });
  svg.addEventListener('focusout', tipHide);
}
function forestTable(el, rows, head) {
  el.innerHTML = `<table><thead><tr><th>Исход</th><th>Споредба</th><th>${head}</th><th>Извор</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r.lab}</td><td>${r.sub}</td><td>${r.tipTxt}</td><td>${r.src}</td></tr>`).join('')}</tbody></table>`;
}
const ci = (e, l, h, d = 2) => l == null ? `${fmt(e, d)} (коригирано, без CI)` : `${fmt(e, d)} (95 % CI ${fmt(l, d)} до ${fmt(h, d)})`;

/* ------------------------------------------------------------ херој: зглоб по зглоб */
const JOINTS = [
  { n: 'Гленохумерален зглоб', t: 'M', x: 270, y: 138, ly: 112, d: 'Најмобилниот зглоб во телото. Ја прима енергијата од целиот синџир при фрлање и удар; ако проксималните сегменти не ја дадат, рамото мора да компензира со поголема ротациска брзина (Kibler et al., 2006).' },
  { n: 'Скапулоторакална регија', t: 'S', x: 238, y: 170, ly: 166, d: 'Стабилна основа за рамото: „проксимална стабилност за дистална мобилност“. Тренинг: контрола на лопатката при туркање и влечење, суспензиски траки, носење товар.' },
  { n: 'Торакален ’рбет', t: 'M', x: 210, y: 214, ly: 220, d: 'Ротација и екстензија. Ограничената мобилност се пренесува кон рамото и лумбалниот дел. Пилатесот (спинална артикулација, ротации) е природен сојузник.' },
  { n: 'Лумбален ’рбет', t: 'S', x: 210, y: 296, ly: 284, d: 'Отпорност на флексија, ротација и смолкнување. Цел не е вкочанетост, туку адаптивна модулација на крутоста — повеќе во дебатата McGill наспроти Lederman.' },
  { n: 'Колк', t: 'M', x: 234, y: 342, ly: 348, d: 'Мобилност во трите рамнини и главен генератор на сила. Ограничувањето на колкот често се компензира со прекумерно движење во лумбалниот ’рбет.' },
  { n: 'Колено', t: 'S', x: 240, y: 462, ly: 456, d: 'Шарнир што бара контрола во фронталната и трансверзалната рамнина. Болката во коленото често е „жртва“ на ограничена мобилност во скочниот зглоб или колкот.' },
  { n: 'Скочен зглоб', t: 'M', x: 242, y: 572, ly: 530, d: 'Дорзифлексијата е клучна за чучањ, исчекор и доскок; нејзиното ограничување го турка коленото во компензации.' },
  { n: 'Стапало', t: 'S', x: 266, y: 594, ly: 588, d: 'Стабилна платформа и прв контакт со подлогата — почеток на кинетичкиот синџир на силата.' }
];
function hero() {
  const g = $('#joints'); if (!g) return;
  g.innerHTML = JOINTS.map((j, i) => {
    const M = j.t === 'M', lx = 336;
    const node = M ? `<circle cx="${j.x}" cy="${j.y}" r="11" fill="#4fb3e8" stroke="#10223a" stroke-width="3"/>` :
      `<rect x="${j.x - 10}" y="${j.y - 10}" width="20" height="20" rx="3" fill="#fff" stroke="#10223a" stroke-width="3"/>`;
    return `<g class="jt" data-i="${i}" tabindex="0" role="button" aria-label="${j.n}: ${M ? 'мобилност' : 'стабилност'}" style="cursor:pointer">
      <path d="M${j.x + 12} ${j.y} L${lx - 8} ${j.ly - 6}" stroke="#4d7096" stroke-width="1.5" fill="none"/>
      <circle class="ring" cx="${j.x}" cy="${j.y}" r="18" fill="none" stroke="#ff7a1a" stroke-width="3" opacity="0"/>
      ${node}
      <rect x="${lx - 6}" y="${j.ly - 24}" width="222" height="44" fill="transparent"/>
      <text x="${lx}" y="${j.ly - 6}" fill="#fff" font-size="17" font-weight="700">${j.n}</text>
      <text x="${lx}" y="${j.ly + 14}" fill="${M ? '#4fb3e8' : '#c9d8ea'}" font-size="15">${M ? 'мобилност' : 'стабилност'}</text></g>`;
  }).join('');
  const pick = i => {
    $$('.jt .ring', g).forEach((r, k) => r.setAttribute('opacity', k === i ? 1 : 0));
    const j = JOINTS[i];
    $('#jointInfo').innerHTML = `<b>${j.n}</b> — примарна потреба: <b style="color:${j.t === 'M' ? '#4fb3e8' : '#fff'}">${j.t === 'M' ? 'мобилност' : 'стабилност'}</b><p class="small" style="margin:.4em 0 0">${j.d}</p>`;
  };
  g.addEventListener('click', e => { const t = e.target.closest('.jt'); if (t) pick(+t.dataset.i); });
  g.addEventListener('keydown', e => { const t = e.target.closest('.jt'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(+t.dataset.i); } });
  pick(4);
  if (reduced) { const p = $('#pulse'); p && p.remove(); }
}

/* ------------------------------------------------------------ континуум */
const EXS = ['Станување од стол со товар', 'Чучањ со шипка', 'Екстензија на колено на справа (OKC)', 'Скок со контра-движење', 'Носење товар (farmer’s carry)', 'Чучањ на BOSU-топка'];
const LV = { 3: ['висока за целта', 'var(--blue)', 100], 2: ['условна / помошна', '#8bbcf0', 58], 1: ['ниска за оваа цел', 'var(--gray)', 22] };
const PROFILES = [
  { k: 'old', n: '75-годишна пензионерка', goal: 'Самостојност во секојдневието и превенција на паѓања.', lv: [3, 2, 2, 1, 3, 2],
    why: 'Најсилни докази има за програмите со рамнотежа и функционални задачи (паѓања −24 %) и мултикомпонентните програми (−34 %; Sherrington et al., 2019). Против саркопенијата задачите се надополнуваат со прогресивен отпор и тренинг за моќност (HVPT) наместо со скокови (Morrison et al., 2023). Нестабилните подлоги тука имаат смисла — за рамнотежа и проприоцепција.' },
  { k: 'hand', n: 'Елитен ракометар', goal: 'Моќност во скок-шутот, брзина и превенција на повреди.', lv: [1, 3, 1, 3, 2, 1],
    why: 'Максималната сила (шипка) и плиометријата (CMJ) имаат највисока динамичка кореспонденција со скок-шутот. Нестабилната подлога акутно ја намалува продукцијата на сила и има ограничени дополнителни ефекти (Behm et al., 2015). Невромускулните програми, како FIFA 11+ во фудбалот, ги намалуваат повредите (Thorborg et al., 2017).' },
  { k: 'sed', n: '35-годишен седентарен возрасен', goal: 'Здравје, сила и издржливост според СЗО (150–300 мин. неделно + сила 2×).', lv: [2, 2, 2, 1, 3, 1],
    why: 'HIFT и функционалните обрасци се временски ефикасен пат до препораките на СЗО (Bull et al., 2020): сила SMD = 0,60, издржливост SMD = 0,42, но рамнотежа без ефект (Wilke & Mohr, 2020). Почеток со скалирани обрасци (goblet чучањ), носење товар и аеробик; скоковите подоцна, по совладана техника.' },
  { k: 'acl', n: 'Спортист по реконструкција на ACL', goal: 'Сила на квадрицепсот и безбедно, критериумско враќање во спорт.', lv: [2, 2, 3, 1, 2, 2],
    why: 'По ACL реконструкција OKC вежбите се поповолни за силата на квадрицепсот, без конзистентни разлики во болката и лакситетот (Pamboris et al., 2024) — „изолираната“ вежба тука е најфункционална. Скоковите се враќаат по објективни критериуми (LSI ≥ 90 %; Ardern et al., 2016).' }
];
function continuum() {
  const tl = $('#profTabs');
  tl.innerHTML = PROFILES.map((p, i) => `<button role="tab" aria-selected="${i === 0}" data-k="${p.k}">${p.n}</button>`).join('');
  tabs(tl, k => {
    const p = PROFILES.find(x => x.k === k);
    bars($('#profMatrix'), EXS.map((e, i) => ({ lab: e, v: LV[p.lv[i]][2], col: LV[p.lv[i]][1], sub: LV[p.lv[i]][0] })), { max: 100, nonum: true });
    $('#profNote').innerHTML = `<h3>${p.n}</h3><p><b>Цел:</b> ${p.goal}</p><p>${p.why}</p>`;
  });
  const P = [
    { h: 'Пилатес', s: 'Контрола и дишење', d: 'Свесна проксимална контрола, дишење и спинална артикулација. Шестнеделен клинички пилатес ги зголеми FMS-скоровите за 3,5 поени — споредливо со програмите за стабилност (3,4) и функционалниот тренинг (5,3), но од мал број студии (Clark et al., 2022).' },
    { h: 'Аеробик и степ-аеробик', s: 'Ритам и издржливост', d: 'Кардиореспираторна кондиција, ритмичка координација и методика на групно водење. Домашно: HIIT и степ-аеробик кај 23 рекреативни жени — двете програми ги подобрија способностите и телесниот состав (Kodzoman et al., 2024).' },
    { h: 'Функционален тренинг', s: 'Мултипланарен отпор', d: 'Седум фундаментални обрасци — чучањ, прегиб во колкот, исчекор, туркање, влечење, носење и ротација/антиротација — со прогресивен надворешен отпор, во трите рамнини (Santana, 2016; La Scala Teixeira et al., 2017).' }
  ];
  $('#pillars').innerHTML = P.map(p => `<div class="card"><span class="chap">${p.s}</span><h3>${p.h}</h3><p class="small">${p.d}</p></div>`).join('');
  const F = [
    { h: 'Дијагностика и скрининг', d: 'Здравствен пред-скрининг според ACSM (Riebe et al., 2015) и PAR-Q+ (Warburton et al., 2021), критичка употреба на функционалните тестови и објективно профилирање на способностите.' },
    { h: 'Научно програмирање', d: 'Мерливи цели, избор на обрасци и реквизити според динамичката кореспонденција, дозирање, прогресија и периодизација.' },
    { h: 'Методичко и педагошко водење', d: 'Демонстрација, насочување (cueing), контекстуално моторно учење и квалитетно водење на индивидуални и групни часови.' },
    { h: 'Мониторинг и евалуација', d: 'Следење на внатрешното и надворешното оптоварување, заморот и субјективниот одговор (sRPE, RIR, VBT) и ре-тестирање (Claudino et al., 2018).' },
    { h: 'Етика, безбедност и право', d: 'Опсег на работа, упатување кај лекар или физиотерапевт, информирана согласност, план за итни ситуации и заштита на личните податоци.' }
  ];
  const fp = $('#fivePillars');
  fp.innerHTML = F.map((f, i) => `<button aria-pressed="${i === 0}" data-i="${i}"><b>${f.h}</b><span>Столб ${i + 1} од 5</span></button>`).join('');
  const pickF = i => { $$('button', fp).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#fivePillarInfo').innerHTML = `<b>${F[i].h}.</b> ${F[i].d}`; };
  fp.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickF(+b.dataset.i); });
  pickF(0);
}

/* ------------------------------------------------------------ биомеханика */
function rfd() {
  const svg = $('#rfdChart'), sl = $('#rfdT');
  const W = 600, H = 340, x0 = 44, x1 = 585, y0 = 282, y1 = 54, T = 450;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const F = t => 1 - Math.exp(-Math.pow(t / 200, 1.5));
  const sx = t => x0 + t / T * (x1 - x0), sy = f => y0 - f * (y0 - y1);
  let path = ''; for (let t = 0; t <= T; t += 5) path += (t ? 'L' : 'M') + sx(t).toFixed(1) + ' ' + sy(F(t)).toFixed(1);
  const base = `
   <rect x="${sx(0)}" y="8" width="${sx(75) - sx(0)}" height="${y0 - 8}" fill="var(--sky)" opacity=".2"/>
   <rect x="${sx(100)}" y="8" width="${sx(T) - sx(100)}" height="${y0 - 8}" fill="var(--blue)" opacity=".07"/>
   <text x="${sx(37.5)}" y="34" text-anchor="middle" class="lbl" style="font-size:17px">рана</text>
   <text x="${sx(108)}" y="34" class="lbl" style="font-size:17px">доцна (зависи од максималната сила)</text>
   <line x1="${sx(250)}" x2="${sx(250)}" y1="${y1}" y2="${y0}" stroke="var(--orange)" stroke-width="2" stroke-dasharray="5 5"/>
   <text x="${sx(250) - 8}" y="${y0 - 40}" text-anchor="end" style="font-size:15px">спортски контакти</text>
   <text x="${sx(250) - 8}" y="${y0 - 20}" text-anchor="end" style="font-size:15px">често &lt; 250 ms</text>
   <line x1="${sx(300)}" x2="${sx(300)}" y1="${y1}" y2="${y0}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="2 4"/>
   <text x="${sx(300) + 8}" y="${y0 - 40}" style="font-size:15px">максимална сила</text>
   <text x="${sx(300) + 8}" y="${y0 - 20}" style="font-size:15px">&gt; 300 ms</text>
   <line x1="${x0}" x2="${x1}" y1="${y0}" y2="${y0}" stroke="var(--ink2)"/>
   <line x1="${x0}" x2="${x0}" y1="8" y2="${y0}" stroke="var(--ink2)"/>
   ${[0, 100, 200, 300, 400].map(t => `<text x="${sx(t)}" y="${y0 + 22}" text-anchor="middle" style="font-size:15px">${t}</text>`).join('')}
   <text x="${(x0 + x1) / 2}" y="${y0 + 46}" text-anchor="middle" style="font-size:15px">време од почетокот на контракцијата (ms)</text>
   <text x="18" y="${(y0 + y1) / 2}" transform="rotate(-90 18 ${(y0 + y1) / 2})" text-anchor="middle" style="font-size:15px">сила</text>
   <path d="${path}" fill="none" stroke="var(--blue)" stroke-width="3"/>`;
  // натписите се над линијата за времето, со ореол за читливост
  const isText = s => s.trim().startsWith('<text');
  const parts = base.split('\n');
  const under = parts.filter(s => !isText(s)).join('\n');
  const over = parts.filter(isText).map(s => s.replaceAll('style="', 'style="paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round;')).join('\n');
  const upd = () => {
    const t = +sl.value;
    $('#rfdTv').textContent = t + ' ms';
    svg.innerHTML = under + `<line x1="${sx(t)}" x2="${sx(t)}" y1="${y1}" y2="${y0}" stroke="var(--ink)" stroke-width="1.5"/>` + over + `<circle cx="${sx(t)}" cy="${sy(F(t))}" r="8" fill="var(--orange)" stroke="var(--bg)" stroke-width="2"/>`;
    let h, p, tr;
    if (t <= 75) { h = 'Рана фаза на RFD'; p = 'Доминираат невралните механизми — брза регрутација и фреквенција на празнење на моторните единици — и внатрешните контрактилни својства на мускулот.'; tr = 'балистички задачи со намера за максимална брзина, скокови, фрлања.'; }
    else if (t <= 100) { h = 'Преодна зона'; p = 'Невралниот придонес слабее, а улогата на максималната сила расте.'; tr = 'комбинација на експлозивен и силов тренинг.'; }
    else if (t <= 250) { h = 'Доцна фаза — прозорец на спортските движења'; p = 'RFD сè повеќе зависи од максималната сила. Повеќето експлозивни движења завршуваат пред да се достигне максимумот, па одлучува колку сила се развива за расположливото време. Кај постарите истата способност го спречува паѓањето по сопнување.'; tr = 'тренинг за сила + моќност; кај постари — високобрзински тренинг (HVPT).'; }
    else { h = 'Зона на максимална сила'; p = 'Максималната сила се достигнува по околу 300 ms — подолго отколку што трае типичниот спортски контакт.'; tr = 'тежок тренинг со отпор како основа што ја подига и доцната RFD.'; }
    $('#rfdOut').innerHTML = `<span class="tag">${t} ms</span><h3 style="margin:.3em 0">${h}</h3><p>${p}</p><p style="margin:0"><b>Тренажна импликација:</b> ${tr}</p>`;
  };
  sl.addEventListener('input', upd); upd();
}
const TASKS = { skok: ['Скок-шут во ракомет', { vec: 'вертикален', reg: 'нозе', eff: 'експлозивен', time: 'брз', mode: 'реактивен (SSC)' }],
  sprint: ['Старт на спринт', { vec: 'хоризонтален', reg: 'колк', eff: 'експлозивен', time: 'брз', mode: 'концентричен' }],
  stol: ['Станување од стол (постар)', { vec: 'вертикален', reg: 'нозе', eff: 'континуиран', time: 'бавен', mode: 'концентричен' }],
  serv: ['Тениски сервис / фрлање', { vec: 'ротациски', reg: 'труп', eff: 'експлозивен', time: 'брз', mode: 'реактивен (SSC)' }] };
const EXV = { cucanj: ['Чучањ со шипка', { vec: 'вертикален', reg: 'нозе', eff: 'континуиран', time: 'бавен', mode: 'концентричен' }],
  cmj: ['Скок со контра-движење', { vec: 'вертикален', reg: 'нозе', eff: 'експлозивен', time: 'брз', mode: 'реактивен (SSC)' }],
  hip: ['Хип-траст', { vec: 'хоризонтален', reg: 'колк', eff: 'континуиран', time: 'бавен', mode: 'концентричен' }],
  mb: ['Ротациско фрлање медицинска топка', { vec: 'ротациски', reg: 'труп', eff: 'експлозивен', time: 'брз', mode: 'реактивен (SSC)' }],
  ext: ['Екстензија на колено на справа', { vec: 'изолиран', reg: 'квадрицепс', eff: 'континуиран', time: 'бавен', mode: 'концентричен' }],
  bosu: ['Чучањ на BOSU-топка', { vec: 'вертикален', reg: 'нозе', eff: 'континуиран', time: 'бавен', mode: 'концентричен' }] };
const CRIT = [['vec', 'Амплитуда и насока на движењето (вектор на силата)'], ['reg', 'Акцентиран регион на продукција на сила'], ['eff', 'Динамика на напорот'], ['time', 'Стапка и време на максималната сила'], ['mode', 'Режим на мускулна работа']];
function verk() {
  const a = $('#vTask'), b = $('#vEx');
  a.innerHTML = Object.entries(TASKS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  b.innerHTML = Object.entries(EXV).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  b.value = 'cmj';
  const upd = () => {
    const t = TASKS[a.value][1], e = EXV[b.value][1];
    const m = CRIT.map(([k, n]) => [n, t[k] === e[k], t[k], e[k]]);
    const n = m.filter(x => x[1]).length;
    const cls = n >= 4 ? 'ok' : n >= 2 ? 'wa' : 'no';
    const v = n >= 4 ? 'Висока кореспонденција — специфична подготовка' : n >= 2 ? 'Делумна кореспонденција — помошна вежба' : 'Ниска кореспонденција — општа подготовка (оправдана за сила или рехабилитација, не за директен пренос)';
    $('#vOut').className = 'out ' + cls;
    $('#vOut').innerHTML = `<div class="big">${n} / 5</div><p class="tag">${v}</p><ul class="small" style="padding-left:1.1em;margin:0">${m.map(x => `<li>${x[1] ? '✓' : '✗'} ${x[0]}: <span class="muted">задача — ${x[2]}; вежба — ${x[3]}</span></li>`).join('')}</ul>`;
  };
  a.addEventListener('change', upd); b.addEventListener('change', upd); upd();
}
function bio() {
  tabs($('#bioTabs'), k => panels($('#bioTabs').parentNode, k));
  rfd(); verk();
  $('#kiblerBars').innerHTML = `<div class="kpis" style="margin:0"><div class="kpi"><b>51–55 %</b><span>од кинетичката енергија на сервисот доаѓа од нозете и трупот</span></div><div class="kpi"><b>−20 %</b><span>енергија од колковите и трупот…</span></div><div class="kpi"><b>+34 %</b><span>…бара толку поголема ротациска брзина во рамото</span></div></div><p class="note">Kibler et al. (2006).</p>`;
}

/* ------------------------------------------------------------ докази */
const POPS = [
  { k: 'old', n: 'Постари (60+)', ev: ['mid', 'умерена до висока за паѓањата'],
    yes: ['Секојдневни активности (Бартелов индекс), брзина на одење, станување од стол (Niyazi et al., 2024; 16 студии)', 'Рамнотежа SMD = 1,03; TUG SMD = 0,85; 6MWT SMD = 0,49 (Nieves-Silva et al., 2026; 12 RCT, 491 учесник)', 'Паѓања: −24 % (рамнотежа и функционални вежби), −34 % (мултикомпонентни програми) (Sherrington et al., 2019)'],
    no: ['Не е супериорен над другите програми за рамнотежа и мобилност (Liu et al., 2024; 32 студии)', 'Јачина на стисок и квалитет на живот — неразјаснето', 'HVPT има слични ефекти како класичниот отпор, со мали предности во SPPB и TUG; низок квалитет на доказите (Morrison et al., 2023)'],
    imp: 'Прв избор за самостојност и паѓања; задолжително комбинирање со прогресивен отпор и тренинг за моќност против саркопенија (EWGSOP2).' },
  { k: 'ath', n: 'Спортисти', ev: ['mid', 'умерена, специфична по спорт'],
    yes: ['Сила, експлозивна моќност, флексибилност и спортски перформанси (Wang et al., 2023; 13 студии, 478 спортисти)', 'ФФОСЗ: SJ +18,20 %, CMJ +8,99 % (Tasevski et al., 2019)', 'Превенција: FIFA 11+ −39 % (Thorborg et al., 2017); тренинг за сила RR = 0,338 (Lauersen et al., 2018)'],
    no: ['Аеробна издржливост и агилност при самостоен HIFT — без значаен ефект (Wang et al., 2023)', 'Без супериорност пред традиционалниот тренинг: 52 млади одбојкари, без разлики меѓу групите (Gao et al., 2025)', 'Xiao et al. (2025): 28 RCT, само наративна синтеза поради хетерогеност'],
    imp: 'Интеграција со класичен тренинг за сила, интервален тренинг и специфични вежби за промена на правецот.' },
  { k: 'adu', n: 'Здрави и седентарни возрасни', ev: ['mid', 'умерена, голема хетерогеност'],
    yes: ['Сила SMD = 0,60 и издржливост SMD = 0,42 (Wilke & Mohr, 2020)', 'Сила, моќност, брзина, издржливост и агилност (Wang et al., 2025; 19 студии, 911 учесници)', 'Психолошка благосостојба и посилно чувство на заедништво (прелиминарно); синергија со пилатес и аеробик'],
    no: ['Рамнотежа SMD = −0,10 (незначајно)', 'Телесен состав без нутритивна интервенција (Tibana & de Sousa, 2018)', 'Ризик од зависност од вежбање (≈ 5 % во една студија; Claudino et al., 2018)'],
    imp: 'Реални очекувања, без ветувања за „брзо слабеење“; поврзување со исхраната и следење на волуменот.' },
  { k: 'kid', n: 'Деца и адолесценти', ev: ['hi', 'умерена до висока (консензус)'],
    yes: ['Фундаментална моторна компетентност, невромускулна контрола и координација', 'Безбеден развој на сила усогласен со врвната брзина на раст — PHV (Lloyd et al., 2014)', 'Пред PHV: неврални адаптации, техника и игра; околу и по PHV: постепено надворешно оптоварување'],
    no: ['Недостасуваат долгорочни рандомизирани студии на домашна популација'],
    imp: 'Програмирање според биолошката, а не хронолошката возраст; следење со стандардизирани батерии (на пр. Eurofit).' }
];
function evidence() {
  const tl = $('#popTabs');
  tl.innerHTML = POPS.map((p, i) => `<button role="tab" aria-selected="${i === 0}" data-k="${p.k}">${p.n}</button>`).join('');
  tabs(tl, k => {
    const p = POPS.find(x => x.k === k);
    $('#popPanel').innerHTML = `<div class="card panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Потврдени ефекти</h3><span class="ev ${p.ev[0]}">${p.ev[1]}</span></div><ul>${p.yes.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="card panel"><h3>Слаби, ограничени или неконзистентни</h3><ul>${p.no.map(x => `<li>${x}</li>`).join('')}</ul><p class="synth"><b>Импликација:</b> ${p.imp}</p></div>`;
  });
  const fr = [
    ['Рамнотежа (Берг)', 'FTT, постари', 1.03, .18, 1.89, 'blue', 1, 'Nieves-Silva et al. (2026)'],
    ['Мобилност (TUG)', 'FTT, постари', .85, .10, 1.60, 'blue', 1, 'Nieves-Silva et al. (2026)'],
    ['6MWT', 'FTT, постари', .49, .07, .91, 'blue', 1, 'Nieves-Silva et al. (2026)'],
    ['SPPB', 'HVPT наспроти отпор, постари', .27, .02, .53, 'blue', 1, 'Morrison et al. (2023)'],
    ['TUG', 'HVPT наспроти отпор, постари', .35, .06, .63, 'blue', 1, 'Morrison et al. (2023)'],
    ['Сила', 'HIFT наспроти контрола', .60, .02, 1.18, 'orange', 1, 'Wilke и Mohr (2020)'],
    ['Издржливост', 'HIFT наспроти контрола', .42, .07, .78, 'orange', 1, 'Wilke и Mohr (2020)'],
    ['Рамнотежа', 'HIFT наспроти контрола', -.10, -1.13, .92, 'orange', 0, 'Wilke и Mohr (2020)']
  ].map(r => ({ lab: r[0], sub: r[1], est: r[2], lo: r[3], hi: r[4], col: r[5], sig: r[6], src: r[7], tipTxt: 'SMD ' + ci(r[2], r[3], r[4]) }));
  forest($('#forestPop'), fr, { min: -1.2, max: 2, ref: 0, ticks: [-1, -.5, 0, .5, 1, 1.5, 2], xlab: 'SMD (позитивно = подобрување)' });
  forestTable($('#forestPopTbl'), fr, 'SMD (95 % CI)');
  bars($('#prevBars'), [
    { lab: 'Тренинг за сила', sub: 'спортски повреди · Lauersen 2018', v: 66, col: 'var(--orange)' },
    { lab: 'FIFA 11+', sub: 'фудбалски повреди · Thorborg 2017', v: 39, col: 'var(--orange)' },
    { lab: 'Мултикомпонентни програми', sub: 'паѓања кај постари · Sherrington 2019', v: 34, col: 'var(--blue)' },
    { lab: 'Рамнотежа и функционални вежби', sub: 'паѓања кај постари · Sherrington 2019', v: 24, col: 'var(--blue)' },
    { lab: 'Статично истегнување', sub: 'незначајно · Lauersen 2014', v: 4, col: 'var(--gray)' }
  ], { max: 80, unit: ' %' });
  bars($('#ffoszBars'), [
    { lab: 'CMJ со замав на рацете', v: 18.59, col: 'var(--aqua)' },
    { lab: 'Скок од чучнат став (SJ)', v: 18.20, col: 'var(--aqua)' },
    { lab: 'Скок со контра-движење (CMJ)', v: 8.99, col: 'var(--aqua)' }
  ], { max: 25, unit: ' %', dec: 2 });
}

/* ------------------------------------------------------------ безбедност */
function safety() {
  const rr = [
    ['Наизменично Rx и скалиран товар', 'зголемен ризик', 3.5, 1.7, 7.3, 'orange', 1],
    ['Претходна повреда', 'зголемен ризик', 3.2, 1.4, 7.7, 'orange', 1],
    ['Подолго искуство', 'заштитен фактор', .7, .5, 1.0, 'blue', 1]
  ].map(r => ({ lab: r[0], sub: r[1], est: r[2], lo: r[3], hi: r[4], col: r[5], sig: r[6], src: 'Mehrab et al. (2023)', tipTxt: 'OR ' + ci(r[2], r[3], r[4], 1) }));
  forest($('#forestRisk'), rr, { log: true, min: .4, max: 9, ref: 1, ticks: [.5, 1, 2, 4, 8], xlab: 'Однос на шанси (OR), логаритамска скала' });
  forestTable($('#forestRiskTbl'), rr, 'OR (95 % CI)');
  const items = ['Здравствен пред-скрининг (ACSM, PAR-Q+) пред првиот час', 'Почетниците (&lt; 6 мес.) се под поблизок надзор, со скалирани варијанти', 'Конзистентно скалирање — без наизменично Rx и скалиран товар', 'Технички сложените движења не се во метаболичкиот блок при замор', 'Прогресија по најмногу една до две оски на комплексност', 'Следење на sRPE и мускулната болка по 48 часа', 'Историја на претходни повреди и упатување кога е потребно', 'Постепено воведување на ексцентричниот волумен (рабдомиолиза)'];
  const saved = store.get('risk', []);
  $('#riskCheck').innerHTML = items.map((t, i) => `<div class="radio"><label style="width:100%"><input type="checkbox" id="rk${i}" ${saved.includes(i) ? 'checked' : ''}>${t}</label></div>`).join('');
  const upd = () => {
    const on = items.map((_, i) => $('#rk' + i).checked), n = on.filter(Boolean).length;
    store.set('risk', on.flatMap((v, i) => v ? [i] : []));
    const o = $('#riskOut'); o.className = 'out ' + (n === 8 ? 'ok' : n >= 5 ? 'wa' : 'no');
    o.innerHTML = `<div class="big">${n} / 8</div><p class="tag" style="margin:0">${n === 8 ? 'Сите модифицирачки фактори се под контрола.' : n >= 5 ? 'Добра основа — пополнете ги празнините.' : 'Голем дел од ризикот е непокриен.'}</p>`;
  };
  $('#riskCheck').addEventListener('change', upd); upd();
}

/* ------------------------------------------------------------ дијагностика */
function acsm() {
  const f = $('#acsmForm');
  const upd = () => {
    const a = f.querySelector('[name=act]:checked')?.value, d = f.querySelector('[name=dis]:checked')?.value, i = f.querySelector('[name=int]:checked')?.value;
    const o = $('#acsmOut');
    if (!a || !d || !i) { o.className = 'out'; o.innerHTML = '<p class="muted" style="margin:0">Изберете одговор на сите три прашања.</p>'; return; }
    let c, h, p;
    if (d === 'sym') {
      c = 'no'; h = a === 'y' ? 'Прекин на вежбањето и медицинска дозвола' : 'Потребна е медицинска дозвола';
      p = a === 'y' ? 'Присутните знаци или симптоми бараат прекин и преглед кај лекар. По дозволата — враќање со постепена прогресија.' : 'Пред почетокот е потребна медицинска дозвола. По неа: лесен до умерен интензитет и постепена прогресија.';
    } else if (d === 'known') {
      if (a === 'y') { c = i === 'vig' ? 'wa' : 'ok'; h = i === 'vig' ? 'Медицинска дозвола пред висок интензитет' : 'Медицинска дозвола не е потребна за умерен интензитет'; p = i === 'vig' ? 'Лицето може да продолжи со умерено вежбање; за HIFT и интервали е препорачана медицинска дозвола.' : 'Може да продолжи со умерен интензитет и постепена прогресија според упатствата на ACSM.'; }
      else { c = 'wa'; h = 'Препорачана медицинска дозвола'; p = 'По дозволата: лесен до умерен интензитет и постепена прогресија.' + (i === 'vig' ? ' Високиот интензитет не е почетна точка.' : ''); }
    } else {
      c = 'ok'; h = 'Медицинска дозвола не е потребна';
      p = a === 'y' ? 'Може да продолжи со умерен или висок интензитет и постепена прогресија.' : 'Започнете со лесен до умерен интензитет и постепено напредувајте' + (i === 'vig' ? ' — високиот интензитет се воведува подоцна, по адаптација.' : '.');
    }
    o.className = 'out ' + c; o.innerHTML = `<p class="tag" style="margin:0 0 .3em">${c === 'ok' ? 'Препорака' : c === 'wa' ? 'Внимание' : 'Стоп'}</p><h3 style="margin:0 0 .3em">${h}</h3><p style="margin:0">${p}</p>`;
  };
  f.addEventListener('change', upd);
}
function fms() {
  const sl = $('#prev');
  const upd = () => {
    const p = +sl.value; $('#prevV').textContent = p + ' %';
    const inj = p, tp = Math.round(inj * .247), fn = inj - tp, ok = 100 - inj, fp = Math.round(ok * (1 - .857)), tn = ok - fp;
    const cells = [...Array(tp).fill('tp'), ...Array(fn).fill('fn'), ...Array(fp).fill('fp'), ...Array(tn).fill('tn')];
    $('#icons').innerHTML = cells.map(c => `<i class="${c}"></i>`).join('');
    $('#icons').setAttribute('aria-label', `Од 100 вежбачи: ${inj} ќе се повредат; FMS предупредува за ${tp}, пропушта ${fn}; ${fp} лажни тревоги.`);
    const ppv = tp / Math.max(1, tp + fp) * 100, npv = tn / Math.max(1, tn + fn) * 100;
    $('#fmsKpi').innerHTML = `<div class="kpi"><b>${tp} од ${inj}</b><span>повредени што FMS ги означил</span></div><div class="kpi"><b>${fn}</b><span>повредени што FMS ги пропуштил</span></div><div class="kpi"><b>${fp}</b><span>лажни тревоги кај неповредени</span></div><div class="kpi"><b>${fmt(ppv)} %</b><span>шанса за повреда при „лош“ FMS (наспроти ${p} % во групата)</span></div><div class="kpi"><b>${fmt(npv)} %</b><span>без повреда при „добар“ FMS</span></div>`;
  };
  sl.addEventListener('input', upd); upd();
}
function tools() {
  tabs($('#toolTabs'), k => panels($('#toolTabs').parentNode, k));
  const lsi = () => {
    const a = num($('#lsiA').value), b = num($('#lsiB').value), o = $('#lsiOut');
    if (!(a > 0 && b > 0)) { o.className = 'out'; o.innerHTML = 'Внесете позитивни вредности.'; return; }
    const v = a / b * 100, ok = v >= 90;
    o.className = 'out ' + (ok ? 'ok' : 'wa');
    o.innerHTML = `<div class="big">LSI ${fmt(v, 1)} %</div><p class="tag" style="margin:0">${ok ? 'Критериумот LSI ≥ 90 % е исполнет' : 'Под 90 % — продолжи со критериумската рехабилитација'}</p><p class="small" style="margin:.4em 0 0">LSI е само еден од критериумите: потребни се и отсуство на болка и оток и психолошка подготвеност.</p>`;
  };
  ['lsiA', 'lsiB'].forEach(id => $('#' + id).addEventListener('input', lsi)); lsi();
  const sarc = () => {
    const m = $('#sexM').checked, g = num($('#grip').value), c = num($('#chair').value), o = $('#sarcOut');
    const thr = m ? 27 : 16, lowG = g < thr, lowC = c > 15;
    if (!(g > 0) && !(c > 0)) { o.className = 'out'; o.innerHTML = 'Внесете барем една вредност.'; return; }
    const low = (g > 0 && lowG) || (c > 0 && lowC);
    o.className = 'out ' + (low ? 'wa' : 'ok');
    o.innerHTML = `<p class="tag" style="margin:0 0 .3em">${low ? 'Знак за ниска мускулна сила' : 'Без знак за ниска мускулна сила'}</p><p style="margin:0">Стисок: ${g > 0 ? fmt(g, 1) + ' kg (праг ' + thr + ' kg)' : '—'} · станувања: ${c > 0 ? fmt(c, 1) + ' s (праг 15 s)' : '—'}.</p><p class="small" style="margin:.4em 0 0">${low ? 'Според EWGSOP2 ова е „веројатна саркопенија“: следува проценка на мускулната маса и упатување. Во програмата — прогресивен отпор и HVPT.' : 'Продолжете со редовно следење; функционалните задачи се надополнуваат со прогресивен отпор.'}</p>`;
  };
  ['sexM', 'sexF', 'grip', 'chair'].forEach(id => $('#' + id).addEventListener('input', sarc)); sarc();
  const hr = () => {
    const a = num($('#age').value), o = $('#hrOut');
    if (!(a >= 10 && a <= 100)) { o.className = 'out'; o.innerHTML = 'Внесете возраст меѓу 10 и 100 години.'; return; }
    const mx = 208 - .7 * a, z = [[60, 70, 'Растоварување — лесен континуиран аеробик'], [65, 75, 'Недела 1 — умерен степ-аеробик'], [70, 80, 'Недела 2 — степ со промена на правецот'], [80, 85, 'Недела 3 — енергичните интервали']];
    o.className = 'out';
    o.innerHTML = `<div class="big">HRmax ≈ ${fmt(mx)} у/мин</div><table style="margin-top:8px"><tbody>${z.map(r => `<tr><td>${r[2]}</td><td style="white-space:nowrap"><b>${fmt(mx * r[0] / 100)}–${fmt(mx * r[1] / 100)}</b> у/мин<br><span class="muted small">${r[0]}–${r[1]} %</span></td></tr>`).join('')}</tbody></table>`;
  };
  $('#age').addEventListener('input', hr); hr();
}

/* ------------------------------------------------------------ програмирање */
const CYCLE = [
  ['Анамнеза и SMART цели', 'Здравствена историја, претходни повреди, тренажно искуство и животен ритам; специфични, мерливи, достижни, релевантни и временски определени цели.'],
  ['Здравствен пред-скрининг', 'Алгоритам на ACSM (Riebe et al., 2015) и PAR-Q+ (Warburton et al., 2021), со упатување кај лекар при идентификуван ризик.'],
  ['Функционална и моторна дијагностика', 'Популациски приспособена батерија тестови (Табела 3): од TUG и стисок кај постарите до CMJ, YBT и LSI кај спортистите.'],
  ['Селекција на движечки обрасци', 'Вежби околу фундаменталните обрасци, избрани според динамичката кореспонденција со целта.'],
  ['Прецизно дозирање', 'Интензитет, волумен, одмор и темпо, авторегулирани преку RPE/RIR.'],
  ['Прогресија и регресија', 'Систематски по 11-те оски на комплексност — најмногу една до две одеднаш.'],
  ['Периодизација и мониторинг', 'Неделен sRPE, RIR, VBT; растоварување на секоја четврта до шеста недела (волумен −30–40 %).'],
  ['Евалуација и реадаптација', 'Ре-тестирање, споредба со почетните вредности и приспособување на следниот циклус.']
];
const SESSION = [
  ['RAMP + пилатес', '10–12 мин.', 11, 'var(--blue)', '<b>Raise</b> (температура и пулс), <b>Activate</b> (глутеуси, лопатки, длабок труп со дијафрагмално дишење од пилатесот), <b>Mobilise</b> (динамичка мобилност низ цела амплитуда), <b>Potentiate</b> (постепено побрзи подготвителни движења) — Jeffreys (2007).'],
  ['Вештини и моќност', '8–10 мин.', 9, '#0e8a9c', 'Технички најсложените и најбрзите задачи (скокови, балистички фрлања, брза координација) — секогаш на почетокот, кога нервниот систем е одморен (NSCA).'],
  ['Основен блок за сила', '20–25 мин.', 22.5, '#1757ac', 'Повеќезглобни билатерални и унилатерални вежби низ функционалните обрасци, со прогресивен отпор и контролирана техника.'],
  ['Метаболички блок', '8–12 мин.', 10, '#d95f00', 'Интервален, кружен или ритмичко-аеробен блок со контролиран интензитет и скалирање; без технички ризични олимписки движења при изразен замор.'],
  ['Смирување и sRPE', '5–8 мин.', 7.5, '#5f7186', 'Постепено намалување на пулсот, дишење што го поттикнува парасимпатичкиот одговор, рефлексија и бележење на sRPE.']
];
const AXES = [['База на потпора', 'билатерална → разделена → унилатерална'], ['Стабилност на подлогата', 'стабилна → нестабилна (целно)'], ['Зглобови и рамнини', 'еднозглобно → повеќезглобно, мултипланарно'], ['Симетрија на оптоварувањето', 'билатерално → еднострано, offset'], ['Амплитуда на движењето', 'делумна → целосна'], ['Брзина на изведбата', 'контролирано → балистично'], ['Надворешно оптоварување', 'сопствена маса → надворешен товар'], ['Траекторија и вектор на отпорот', 'фиксна → променлива'], ['Цикличност', 'циклично → ациклично'], ['Сензорни услови', 'отворени очи → променливи услови'], ['Когнитивна сложеност', 'една задача → dual-task']];
const EQUIP = [
  ['Слободни тегови', 'Највисок и најпрецизно мерлив механички товар за максимална сила, коскена густина и хипертрофија.'],
  ['Суспензиски траки', 'Брзо скалирање преку аголот на телото, силен антиекстензиски стимул за трупот и безбедни регресии во групни часови.'],
  ['Кетлбел', 'Замав со 16 kg: компресија ≈ 3.195 N и задна смолкнувачка сила ≈ 461 N на L4/L5 (McGill & Marshall, 2012). По совладан hip hinge; претпазливост кај лумбална нетолеранција.'],
  ['Нестабилни подлоги', 'Акутно ја намалуваат продукцијата на сила, со ограничени дополнителни ефекти (Behm et al., 2015). Целно: рехабилитација на скочен зглоб и колено, рамнотежа кај постари, проприоцепција.']
];
function programming() {
  const cy = $('#cycle');
  cy.innerHTML = CYCLE.map((c, i) => `<button aria-pressed="${i === 0}" data-i="${i}"><b>${i + 1}. ${c[0]}</b></button>`).join('');
  const pc = i => { $$('button', cy).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#cycleInfo').innerHTML = `<b>Чекор ${i + 1}: ${CYCLE[i][0]}.</b> ${CYCLE[i][1]} ${i === 7 ? '<span class="muted">→ циклусот започнува одново.</span>' : ''}`; };
  cy.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pc(+b.dataset.i); }); pc(0);
  const se = $('#session'), tot = SESSION.reduce((a, s) => a + s[2], 0);
  se.innerHTML = SESSION.map((s, i) => `<button aria-pressed="${i === 0}" data-i="${i}" style="width:${s[2] / tot * 100}%;background:${s[3]}"><b>${s[0]}</b>${s[1]}</button>`).join('');
  const ps = i => { $$('button', se).forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#sessionInfo').innerHTML = `<b>${i + 1}. ${SESSION[i][0]} (${SESSION[i][1]}).</b> ${SESSION[i][4]}`; };
  se.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ps(+b.dataset.i); }); ps(0);
  const ax = $('#axes'); let sel = store.get('axes', [6]);
  ax.innerHTML = AXES.map((a, i) => `<button aria-pressed="false" data-i="${i}">${i + 1}. ${a[0]}<small>${a[1]}</small></button>`).join('');
  const ua = () => {
    $$('button', ax).forEach((b, k) => b.setAttribute('aria-pressed', sel.includes(k)));
    const n = sel.length, o = $('#axesOut'); store.set('axes', sel);
    o.className = 'out ' + (n === 0 ? '' : n <= 2 ? 'ok' : 'no');
    o.innerHTML = n === 0 ? 'Изберете барем една оска.' : n <= 2 ? `<p class="tag" style="margin:0">Безбедна прогресија (${n} ${n === 1 ? 'оска' : 'оски'})</p><p style="margin:.3em 0 0">Менувате: ${sel.map(i => AXES[i][0].toLowerCase()).join(' и ')}. Останатите оски остануваат исти.</p>` : `<p class="tag" style="margin:0">Премногу промени одеднаш (${n})</p><p style="margin:.3em 0 0">Правилото е најмногу една до две оски, особено во првите шест месеци кај почетниците, кога ризикот е највисок (Barranco-Ruiz et al., 2020; Mehrab et al., 2023).</p>`;
  };
  ax.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; sel = sel.includes(i) ? sel.filter(x => x !== i) : [...sel, i]; ua(); }); ua();
  $('#equip').innerHTML = EQUIP.map(e => `<div class="card"><h4>${e[0]}</h4><p class="small">${e[1]}</p></div>`).join('');
}

/* ------------------------------------------------------------ мониторинг */
const DAYS = ['Пон', 'Вто', 'Сре', 'Чет', 'Пет', 'Саб', 'Нед'];
const WK_SAMPLE = { r: [6, '', 6, '', 6, '', ''], m: [60, '', 60, '', 60, '', ''] };
function monitoring() {
  let wk = store.get('week', WK_SAMPLE);
  const R = $('#wkRpe'), M = $('#wkMin');
  const render = () => {
    R.innerHTML = DAYS.map((d, i) => `<div><label for="r${i}">${d} RPE</label><input type="number" id="r${i}" min="0" max="10" step="0.5" inputmode="decimal" value="${wk.r[i]}"></div>`).join('');
    M.innerHTML = DAYS.map((d, i) => `<div><label for="m${i}">мин.</label><input type="number" id="m${i}" min="0" max="300" step="5" inputmode="numeric" value="${wk.m[i]}"></div>`).join('');
  };
  const calc = () => {
    wk = { r: DAYS.map((_, i) => $('#r' + i).value), m: DAYS.map((_, i) => $('#m' + i).value) }; store.set('week', wk);
    const L = DAYS.map((_, i) => { const r = num(wk.r[i]), m = num(wk.m[i]); return r >= 0 && m > 0 ? r * m : 0; });
    const tot = L.reduce((a, b) => a + b, 0), mean = tot / 7, sd = Math.sqrt(L.reduce((a, b) => a + (b - mean) ** 2, 0) / 7);
    const mono = sd > 0 ? mean / sd : 0, strain = tot * mono;
    $('#wkKpi').innerHTML = `<div class="kpi"><b>${fmt(tot)} AU</b><span>неделно оптоварување (sRPE)</span></div><div class="kpi"><b>${sd > 0 ? fmt(mono, 2) : '—'}</b><span>монотонија</span></div><div class="kpi"><b>${sd > 0 ? fmt(strain) : '—'}</b><span>напрегање</span></div>`;
    bars($('#wkBars'), DAYS.map((d, i) => ({ lab: d, v: L[i], col: 'var(--blue)', txt: L[i] ? fmt(L[i]) : 'одмор' })), { max: Math.max(600, ...L) });
  };
  render(); calc();
  R.addEventListener('input', calc); M.addEventListener('input', calc);
  $('#wkReset').addEventListener('click', () => { wk = JSON.parse(JSON.stringify(WK_SAMPLE)); render(); calc(); });
  $('#wkClear').addEventListener('click', () => { wk = { r: Array(7).fill(''), m: Array(7).fill('') }; render(); calc(); });
  const RIR = { 10: ['0', 'максимален напор'], 9.5: ['0', 'без повеќе повторувања, но можеше малку поголем товар'], 9: ['1', ''], 8.5: ['1–2', ''], 8: ['2', ''], 7.5: ['2–3', ''], 7: ['3', ''], 6.5: ['3–4', ''], 6: ['4–6', ''], 5.5: ['4–6', ''], 5: ['4–6', ''] };
  const MAP = { 6: 'недела 1 (6–6,5)', 6.5: 'недела 1 (6–6,5)', 7: 'недела 2', 7.5: 'недела 3 (7,5–8)', 8: 'недела 3 (7,5–8)', 5: 'растоварување (5–5,5)', 5.5: 'растоварување (5–5,5)' };
  const sl = $('#rpe');
  const ur = () => { const v = +sl.value, r = RIR[v]; $('#rpeV').textContent = fmt(v, v % 1 ? 1 : 0); $('#rpeOut').className = 'out'; $('#rpeOut').innerHTML = `<div class="big">${r[0]} RIR</div><p style="margin:0">${r[1] ? r[1][0].toUpperCase() + r[1].slice(1) + '. ' : ''}${r[0] === '0' ? '' : 'Толку технички чисти повторувања остануваат во резерва.'}${MAP[v] ? ` <b>Во мезоциклусот: ${MAP[v]}.</b>` : ''}</p>`; };
  sl.addEventListener('input', ur); ur();
  bars($('#vbtBars'), [
    { lab: 'Подобрување на CMJ', sub: 'прекин при 20 % губиток', v: 9.5, col: 'var(--aqua)' },
    { lab: 'Подобрување на CMJ', sub: 'прекин при 40 % губиток', v: 3.5, col: 'var(--gray)' }
  ], { max: 12, unit: ' %', dec: 1 });
  const mr = [
    ['Периодизиран', 'наспроти непериодизиран · 1RM', .31, .04, .57, 'blue', 1, 'Moesgaard et al. (2022)'],
    ['Ундулирачка', 'наспроти линеарна · 1RM', .31, .02, .61, 'blue', 1, 'Moesgaard et al. (2022)'],
    ['VBT · скок (CMJ)', 'наспроти % 1RM', .27, -.15, .70, 'aqua', 0, 'Liao et al. (2021)'],
    ['VBT · промена на правец', 'наспроти % 1RM', .46, -.14, 1.07, 'aqua', 0, 'Liao et al. (2021)'],
    ['Надворешен фокус · изведба', 'Chua 2021', .264, .217, .310, 'orange', 1, 'Chua et al. (2021)'],
    ['Надворешен фокус · изведба', 'McKay 2024, коригирано', .01, null, null, 'orange', 0, 'McKay et al. (2024)'],
    ['Надворешен фокус · ретенција', 'Chua 2021', .583, .425, .741, 'orange', 1, 'Chua et al. (2021)'],
    ['Надворешен фокус · ретенција', 'McKay 2024, коригирано', .15, null, null, 'orange', 0, 'McKay et al. (2024)']
  ].map(r => ({ lab: r[0], sub: r[1], est: r[2], lo: r[3], hi: r[4], col: r[5], sig: r[6], src: r[7], tipTxt: 'ефект ' + ci(r[2], r[3], r[4], 2) }));
  forest($('#forestMeth'), mr, { min: -.4, max: 1.2, ref: 0, ticks: [-.4, 0, .4, .8, 1.2], xlab: 'Големина на ефект (ES / SMD / g)' });
  forestTable($('#forestMethTbl'), mr, 'Ефект (95 % CI)');
}

/* ------------------------------------------------------------ мезоциклус */
const MESO = [
  { n: 'Недела 1', f: 'Техничка адаптација', load: 1080, rpe: 'RPE 6–6,5 (3–4 RIR) · 3 × 10–12', col: 'var(--blue)',
    d: ['RAMP (10 мин.); goblet чучањ; романско мртво кревање со бучици; склек на подигната подлога; веслање на суспензиски траки; носење бучици; смирување', 'Дијафрагмално дишење и лумбопелвична артикулација; „големата тројка“ на McGill + пилатес (Hundred, Dead Bug, Shoulder Bridge) 25 мин.; умерен степ-аеробик 65–75 % HRmax (20 мин.); мобилност', 'RAMP + лесни скокови на место; статичен split squat; прегиб на една нога со потпора; еднорачен потисок над глава; Pallof press; 8 мин. кружен блок 30 s / 30 s'],
    m: 'Чиста техника; учење на скалата RIR; проверка на мускулната болка по 48 часа.' },
  { n: 'Недела 2', f: 'Волумен и контрола', load: 1260, rpe: 'RPE 7 (3 RIR) · 3–4 × 10', col: 'var(--blue)',
    d: ['+1 серија кај главните обрасци; побавно ексцентрично темпо (3–1–1); стандарден склек; еднострано носење (suitcase carry)', 'Пилатес-прогресии (Side Plank со ротација, Swimming, Single-Leg Stretch); степ-аеробик со промена на правецот, 70–80 % HRmax (22 мин.)', 'Заден исчекор со бучици; едноножно романско мртво кревање без потпора; еднорачно веслање во претклон; ротациски фрлања на медицинска топка; 10 мин. кружен интервал 35 s / 25 s'],
    m: 'Прогресија по една до две оски (волумен и асиметрија на товарот); стабилен пулс во мирување.' },
  { n: 'Недела 3', f: 'Врвен стимул', load: 1440, rpe: 'RPE 7,5–8 (2 RIR) · 4 × 8', col: '#1757ac',
    d: ['Надворешен товар +5–10 %; замав со кетлбел (по совладан hinge); суспензиски траки со поголем наклон; склек со пауза; offset носење', 'Посложени пилатес-вежби (регресија на Teaser, Plank со повлекување); интервален аеробик 2 мин. умерено / 1 мин. енергично, 80–85 % HRmax (24 мин.)', 'Бугарски split squat; едноножен мост на подигната подлога; landmine или дијагонален потисок; координациски dual-task задачи; 12 мин. контролиран HIFT (EMOM, без технички отказ)'],
    m: 'Строга контрола на техниката при RPE 8; следење на заморот и сонот.' },
  { n: 'Недела 4', f: 'Растоварување и ре-тест', load: 900, rpe: 'RPE 5–5,5 (4–5 RIR) · 2 × 8–10 (−35 % волумен)', col: 'var(--aqua)',
    d: ['Намален волумен (2 серии) со задржан квалитет на основните обрасци; повторен скрининг (OHSA, мобилност)', 'Регенеративен пилатес: торакална мобилност, флексибилност на колковите, респираторна релаксација; лесен континуиран аеробик 60–70 % HRmax (15 мин.)', 'Контролно тестирање: издржливост на трупот, субмаксимална сила, CMJ со My Jump Lab, субјективен напредок; план за следниот мезоциклус'],
    m: 'Дисипација на заморот и објективна евалуација на напредокот.' }
];
const SDAYS = ['Понеделник — функционални обрасци, сила', 'Среда — пилатес и аеробна кондиција', 'Петок — унилатерален ФТ и интервали'];
function meso() {
  bars($('#mesoBars'), MESO.map(w => ({ lab: `${w.n}: ${w.f}`, sub: w.rpe, v: w.load, col: w.col, txt: fmt(w.load) + ' AU' })), { max: 1600 });
  let done = store.get('meso', []);
  const ch = $('#mesoChecks');
  ch.innerHTML = MESO.map((w, i) => `<div style="margin-top:8px"><b class="small">${w.n}</b><div class="radio">${['Пон', 'Сре', 'Пет'].map((d, j) => `<label><input type="checkbox" id="ms${i}${j}" ${done.includes(i * 3 + j) ? 'checked' : ''}>${d}</label>`).join('')}</div></div>`).join('');
  const ud = () => { done = []; MESO.forEach((_, i) => [0, 1, 2].forEach(j => { if ($(`#ms${i}${j}`).checked) done.push(i * 3 + j); })); store.set('meso', done); $('#mesoDone').textContent = `${done.length} / 12`; };
  ch.addEventListener('change', ud); ud();
  const tl = $('#mesoTabs');
  tl.innerHTML = MESO.map((w, i) => `<button role="tab" aria-selected="${i === 0}" data-k="${i}">${w.n}: ${w.f}</button>`).join('');
  tabs(tl, k => {
    const w = MESO[+k];
    $('#mesoWeek').innerHTML = `<div class="grid3 panel">${w.d.map((d, j) => `<div class="card"><h4>${SDAYS[j]}</h4><p class="small">${d}</p></div>`).join('')}</div><p class="synth" style="margin-top:12px"><b>${w.rpe}; sRPE ≈ ${fmt(w.load)} AU.</b> ${w.m}</p>`;
  });
}

/* ------------------------------------------------------------ етика */
function ethics() {
  const E = [
    ['EQF 3', 'Фитнес-инструктор, инструктор за групен фитнес', 'Основни фитнес-сертификати', 'Кратки неформални обуки', 'Стандардизирани вежби и основно водење на здрави рекреативци под надзор'],
    ['EQF 4', 'Личен тренер, инструктор за пилатес', 'ACSM-CPT, NSCA-CPT', 'Специјализирани стручни обуки со испит и пракса', 'Индивидуална проценка, програмирање и водење на здрави возрасни'],
    ['EQF 5', 'Специјалист за вежбање за здравје', 'ACSM-EP', 'Напредна стручна специјализација', 'Лица со контролирани хронични состојби, по медицинска дозвола'],
    ['EQF 6', 'Универзитетски образован кинезиолог / специјалист за физичка подготовка', 'NSCA-CSCS (акредитирана програма од 2036 г.), CPSS', '<b>Дипломиран професор по физичко образование, спорт и здравје / дипломиран спортски тренер (ФФОСЗ, 240 ЕКТС)</b>', 'Самостојна дијагностика, периодизација, спортска подготовка, рекреација и интердисциплинарна соработка']
  ];
  $('#eqf tbody').innerHTML = E.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<td><b>${c}</b></td>`).join('')}</tr>`).join('');
  const N = [
    ['„’Рбетот ти е премногу слаб.“', '„Твојот ’рбет е силна и прилагодлива структура. Постепено ќе ја зголемуваме неговата издржливост на оптоварување.“'],
    ['„Ова движење ќе ти ги уништи дисковите.“', '„Засега ќе го скалираме движењето. Ткивата се приспособуваат кога товарот расте постепено.“'],
    ['„Имаш лоша постура што предизвикува болка.“', '„Не постои една совршена постура. Најдобрата постура е следната — менувај ги положбите и движи се.“'],
    ['„Без постојано стегање на стомакот ќе се повредиш.“', '„Трупот треба да биде прилагодлив: се стегаме кога товарот е голем, а се опуштаме при секојдневните движења.“'],
    ['„Коленото ти е нестабилно, не смее ова.“', '„Ќе ја вежбаме контролата на коленото во повеќе положби; движењето е безбедно кога е добро дозирано.“']
  ];
  $('#nocebo').innerHTML = N.map(n => `<details class="acc"><summary>✗ ${n[0]}</summary><div><p style="margin:0">✓ ${n[1]}</p></div></details>`).join('') + '<p class="note">Примерите се илустративни преформулации според начелата на Slater et al. (2019).</p>';
  const L = ['Писмена информирана согласност (цели, придобивки, ризици, право на прекин)', 'План за итни ситуации: прва помош, AED и важечки CPR-сертификат', 'Проверка на просторот, опремата и бројот вежбачи по тренер', 'Здравствените податоци (PAR-Q+, тестови, видео) се чуваат според GDPR и Законот за заштита на личните податоци (2020)', 'Работа во рамките на опсегот на работа; упатување кај лекар или физиотерапевт'];
  const sv = store.get('legal', []);
  $('#legal').innerHTML = L.map((t, i) => `<div class="radio"><label style="width:100%"><input type="checkbox" id="lg${i}" ${sv.includes(i) ? 'checked' : ''}>${t}</label></div>`).join('');
  const u = () => { const on = L.map((_, i) => $('#lg' + i).checked), n = on.filter(Boolean).length; store.set('legal', on.flatMap((v, i) => v ? [i] : [])); const o = $('#legalOut'); o.className = 'out ' + (n === L.length ? 'ok' : 'wa'); o.innerHTML = n === L.length ? '<p class="tag" style="margin:0">Подготвени сте за првиот час.</p>' : `<p class="tag" style="margin:0">Недостасуваат ${L.length - n} од ${L.length} стандарди.</p>`; };
  $('#legal').addEventListener('change', u); u();
}

/* ------------------------------------------------------------ заклучок, дебати */
const QA = [
  ['Како се дефинира функционалниот тренинг и како консензусот ги разрешува контроверзите?', 'Не како збир реквизити, туку како контекстуален пристап долж <b>континуумот на функционалноста</b> (Pereira et al., 2025). Функционалноста секогаш се определува преку „за кого и за која цел“; традиционалниот тренинг со отпор, пилатесот, аеробикот и функционалниот тренинг се комплементарни.'],
  ['Кои ефекти ги постигнува кај различните популации?', 'Јасни, но специфични: најсилни за самостојноста и паѓањата кај постарите (−24 до −34 %), за силата и моќноста (вклучително домашните наоди од ФФОСЗ) и превенцијата кај спортистите, и за подготвеноста кај возрасните. Во директни споредби со добар традиционален тренинг разликите се мали или незначајни.'],
  ['Кои се реалните ризици и како професионалниот пристап ги намалува?', 'Стапката на повреди е споредлива со другите форми на тренинг со отпор, но високиот метаболички стрес носи ризик и од ретки компликации како рабдомиолизата. Заморот, техниката, почетничкиот статус, претходните повреди и неконзистентното скалирање (OR = 3,5) се под влијание на тренерот.'],
  ['Кои дијагностички алатки се валидни, а кои преценети?', 'Основа е здравствениот скрининг (ACSM, PAR-Q+). FMS има добра доверливост (ICC = 0,81), но ниска сензитивност (24,7 %) — не е самостоен предиктор. Квалитативната опсервација се комбинира со валидирани тестови и достапни технологии (My Jump Lab, OpenCap).'],
  ['Кои модели, стандарди и обврски го дефинираат професионалецот?', 'Осумчекорен циклус, RAMP-структура, прогресија по оските на комплексност, периодизација, авторегулација (sRPE, RIR, VBT), контекстуално моторно учење, опсег на работа, антиноцебо комуникација, заштита на податоци и усогласеност со EQF/EREPS и Законот за спортот.']
];
const DEB = [
  { h: 'Дефиниција: Ide et al. (2022) наспроти Pereira et al. (2025)', a: ['„Не постои нефункционален тренинг“', 'Ide et al. (2022) тврдат дека поделбата е научно неодржлива: функционалниот тренинг не предизвикува уникатни биолошки адаптации надвор од силата, моќноста и издржливоста.'], b: ['e-Delphi консензус', 'Pereira et al. (2025): од 31 избран експерт, 23 вклучени, а 13 ги завршија сите четири круга. Воведен е континуум на функционалноста; панелот признава и делумна редундантност на поимот.'], s: 'Секоја вежба може да биде функционална ако одговара на „за кого и зошто“ — вклучително изолираната OKC екстензија во рана ACL рехабилитација.' },
  { h: 'Стабилност на трупот: McGill (2010) наспроти Lederman (2010)', a: ['Крутост и „двоен пик“', 'McGill: зацврстување (bracing) наместо вовлекување на стомакот, „големата тројка“ и двоен пик на активација кај елитни борци (McGill et al., 2010), врз моделот на Panjabi (1992).'], b: ['Митот за нестабилноста', 'Lederman: за стоење и одење е потребна минимална ко-контракција; доцнењето на transversus abdominis (~20 ms) не може да се „ресетира“ со изолирани вежби, а постојаното стегање ја зголемува компресијата.'], s: 'Не постои една совршена статична постура (Slater et al., 2019). Целта на пилатесот и функционалниот тренинг е адаптивен труп со динамичка модулација на крутоста.' },
  { h: 'Предикција на повреди: Bonazza (2017) наспроти Dorrel (2015), Moran (2017), Eckart (2025)', a: ['Доверливост и асоцијација', 'Bonazza et al. (2017): ICC = 0,81 и OR = 2,74 при скор ≤ 14, но со предупредување за предиктивната валидност.'], b: ['Психометриско побивање', 'Сензитивност 24,7 % и специфичност 85,7 % (Dorrel et al., 2015); мала асоцијација во 24 студии (Moran et al., 2017); ниту FMS ниту Y-Balance немаат доволна самостојна предиктивна вредност (Eckart et al., 2025).'], s: 'FMS не предвидува повреди; тој ги насочува програмирањето, асиметриите и откривањето болка. Се препорачуваат мултифакторски модели.' },
  { h: 'Моторно учење: Chua (2021) наспроти McKay (2024)', a: ['Надворешниот фокус е подобар', 'Chua et al. (2021): 73 студии, 1.824 учесници — изведба g = 0,264, ретенција g = 0,583, трансфер g = 0,584.'], b: ['Корекција за пристрасност', 'McKay et al. (2024): по корекцијата ефектите речиси исчезнуваат (0,01; 0,15; 0,09; 0,06), а Баесовите фактори повеќе ја поддржуваат нултата хипотеза.'], s: 'Насоките се приспособуваат на контекстот: надворешен фокус за експлозивни и спортски задачи, внатрешен/соматски за пилатес и дишење кај почетници.' },
  { h: 'Мониторинг: ACWR и VBT', a: ['„Златна зона“ 0,8–1,3', 'ACWR долго беше популаризиран како алатка за превенција на повреди, а VBT како супериорен метод на дозирање.'], b: ['Статистички артефакти', 'Impellizzeri et al. (2020): математичко спарување (акутниот товар е содржан во хроничниот). Liao et al. (2021): VBT не е супериорен над % 1RM.'], s: 'Следете ги наглите неделни промени, sRPE и RIR; VBT е корисна алатка за управување со заморот, не докажано подобар метод.' }
];
function synthesis() {
  $('#qa').innerHTML = QA.map((q, i) => `<details class="acc" style="background:#16304f;border-color:#2a4a72;color:#fff" ${i === 0 ? 'open' : ''}><summary>${i + 1}. ${q[0]}</summary><div><p style="margin:0">${q[1]}</p></div></details>`).join('');
  $('#debates').innerHTML = DEB.map(d => `<details class="acc"><summary>${d.h}</summary><div><div class="vs"><div><h4>${d.a[0]}</h4><p class="small" style="margin:0">${d.a[1]}</p></div><div><h4>${d.b[0]}</h4><p class="small" style="margin:0">${d.b[1]}</p></div></div><p class="synth" style="margin:0"><b>Синтеза:</b> ${d.s}</p></div></details>`).join('');
}

/* ------------------------------------------------------------ одбрана */
const QUIZ = [
  ['Што воведе e-Delphi консензусот на Pereira et al. (2025)?', ['Листа на задолжителни функционални реквизити', 'Континуум на функционалноста според целта', 'Забрана на OKC вежбите', 'Поделба на функционален и нефункционален тренинг'], 1, 'Функционалноста е релативна: се определува преку „за кого и за која цел“.', 'pog-2-1'],
  ['Колкава е сензитивноста на FMS според Dorrel et al. (2015)?', ['85,7 %', '81 %', '24,7 %', '50 %'], 2, '85,7 % е специфичноста; ICC 0,81 е доверливоста. Сензитивноста од 24,7 % значи дека тестот пропушта околу три четвртини од идните повреди.', 'pog-5-3'],
  ['Кој фактор беше поврзан со OR = 3,5 во Mehrab et al. (2023)?', ['Бројот тренинзи неделно', 'Наизменично менување Rx и скалиран товар', 'Возраста', 'Полот'], 1, 'Бројот тренинзи неделно не беше значаен предиктор; искуството беше гранично заштитно (OR = 0,7).', 'pog-5-1'],
  ['Што покажа Morrison et al. (2023) за HVPT кај постари?', ['Супериорни ефекти над секој тренинг', 'Слични ефекти како традиционалниот отпор, со мали предности во SPPB и TUG', 'Нема никаков ефект', 'Поголем ризик од паѓања'], 1, '19 RCT, 1.055 учесници, низок квалитет на доказите — HVPT е легитимна, временски ефикасна алтернатива.', 'pog-4-1'],
  ['За колку програмите со рамнотежа и функционални вежби ја намалуваат стапката на паѓања?', ['≈ 24 %', '≈ 60 %', '≈ 5 %', '≈ 90 %'], 0, 'Мултикомпонентните програми — за околу 34 % (Sherrington et al., 2019).', 'pog-4-1'],
  ['Што е раната фаза на RFD според Maffiuletti et al. (2016)?', ['Првите 50–75 ms, доминантно неврална', 'Првите 300 ms', 'Фаза на максимална сила', 'Ексцентрична фаза'], 0, 'Доцната фаза (над ~100 ms) сè повеќе зависи од максималната сила.', 'pog-2-4'],
  ['Колку оски на комплексност се менуваат истовремено?', ['Сите 11', 'Најмногу една до две', 'Најмалку пет', 'Нема правило'], 1, 'Особено во првите шест месеци кај почетниците, кога ризикот е највисок.', 'pog-6-2'],
  ['Што значи RPE 8 на скалата заснована на RIR?', ['Отказ', 'Околу 2 повторувања во резерва', 'Лесен напор', '8 повторувања во резерва'], 1, 'Zourdos et al. (2016). Во мезоциклусот, третата недела е RPE 7,5–8.', 'pog-6-3'],
  ['Зошто ACWR не се користи слепо?', ['Затоа што е премногу скап', 'Поради математичко спарување и статистички артефакти', 'Затоа што бара лабораторија', 'Затоа што важи само за деца'], 1, 'Impellizzeri et al. (2020): акутниот товар е содржан во хроничниот.', 'pog-6-3'],
  ['Што покажа Behm et al. (2015) за нестабилните подлоги?', ['Сила −70 %', 'Ограничени дополнителни ефекти во однос на стабилна подлога', 'Подобри за максимална сила', 'Ги заменуваат слободните тегови'], 1, 'Бројката „−70 %“ не потекнува од оваа мета-анализа. Нестабилноста е оправдана целно — рехабилитација, рамнотежа, проприоцепција.', 'pog-6-2'],
  ['Кој е прагот за симетрија на екстремитетите при враќање во спорт?', ['LSI ≥ 70 %', 'LSI ≥ 80 %', 'LSI ≥ 90 %', 'LSI = 100 %'], 2, 'Ardern et al. (2016); со отсуство на болка и оток и психолошка подготвеност.', 'pog-5-4'],
  ['Кој праг на стисок укажува на ниска сила кај жени (EWGSOP2)?', ['< 27 kg', '< 16 kg', '< 30 kg', '< 10 kg'], 1, 'Кај мажи < 27 kg; пет станувања од стол > 15 s (Cruz-Jentoft et al., 2019).', 'pog-4-1'],
  ['Што се случува со ефектот на надворешниот фокус по корекција за пристрасност (McKay et al., 2024)?', ['Се удвојува', 'Речиси исчезнува', 'Останува ист', 'Станува негативен и значаен'], 1, 'g = 0,01 за изведбата; Баесовите фактори повеќе ја поддржуваат нултата хипотеза.', 'pog-6-4'],
  ['Кое барање на NSCA за CSCS важи од 2036 година?', ['Диплома од акредитирана програма', 'Само онлајн курс', 'Без барање за диплома', 'Медицинска диплома'], 0, 'Есејот го поправи првично наведениот рок (2030).', 'pog-7-1'],
  ['Што е напорна рабдомиолиза?', ['Хронична болка во ’рбетот', 'Акутно распаѓање на мускулните влакна со ризик од бубрежно оштетување', 'Вид на истегнување', 'Мерка за оптоварување'], 1, 'Ретка, но најопасна компликација при нагло, неконтролирано ексцентрично оптоварување (Claudino et al., 2018).', 'pog-4-5']
];
const GLOSS = [
  ['ACL', 'Преден вкрстен лигамент на коленото.'], ['ACSM', 'American College of Sports Medicine — автор на алгоритмот за пред-скрининг (Riebe et al., 2015).'],
  ['ACWR', 'Сооднос на акутно и хронично оптоварување; критикуван поради математичко спарување.'], ['ADL', 'Активности од секојдневниот живот (станување, одење, носење).'],
  ['AED', 'Автоматски надворешен дефибрилатор — дел од планот за итни ситуации.'], ['AU', 'Арбитрарни единици — мерка за sRPE оптоварување.'],
  ['CI (интервал на доверба)', '95 % опсег во кој со голема веројатност се наоѓа вистинскиот ефект.'], ['CKC', 'Затворен кинетички синџир: дисталниот сегмент е фиксиран (чучањ, склек).'],
  ['CMJ', 'Скок со контра-движење.'], ['CSCS', 'Certified Strength and Conditioning Specialist (NSCA).'],
  ['Динамичка кореспонденција', 'Пет критериуми на Verkhoshansky за пренос на вежба во целна активност.'], ['DOMS', 'Одложена мускулна болка, 24–72 ч по ненавикнат напор.'],
  ['EAP', 'План за итни ситуации (emergency action plan).'], ['EQF / EREPS', 'Европска рамка на квалификации / Европски регистар на професионалци во вежбањето.'],
  ['EWGSOP2', 'Европски консензус за саркопенија (Cruz-Jentoft et al., 2019).'], ['FMS', 'Functional Movement Screen — 7 теста, скор 0–21; добра доверливост, ниска сензитивност.'],
  ['GRADE', 'Систем за оценување на сигурноста на доказите (многу ниска до висока).'], ['HIFT', 'Високоинтензивен функционален тренинг (Feito et al., 2018).'],
  ['HRmax', 'Максимална срцева фреквенција; проценка 208 − 0,7 × возраст (Tanaka et al., 2001).'], ['HVPT', 'Високобрзински тренинг за моќност — кај постари против саркопенија.'],
  ['ICC', 'Интракласен коефициент на корелација — мерка за доверливост.'], ['IMTP', 'Изометриско влечење од средина на бутот на платформа за сила.'],
  ['LSI', 'Индекс на симетрија на екстремитетите; критериум ≥ 90 % за враќање во спорт.'], ['Монотонија', 'Просечно дневно оптоварување ÷ стандардна девијација (Foster, 1998).'],
  ['OHSA', 'Проценка на чучањ со раце над глава — брза теренска опсервација на компензации.'], ['OKC', 'Отворен кинетички синџир: дисталниот сегмент се движи слободно.'],
  ['OR (однос на шанси)', 'OR > 1 значи поголеми шанси за исходот; OR < 1 — заштитен фактор.'], ['PAR-Q+', 'Прашалник за подготвеност за физичка активност (Warburton et al., 2021).'],
  ['Периодизација', 'Планска организација на оптоварувањето низ циклуси; ундулирачката е поефикасна од линеарната за 1RM (Moesgaard et al., 2022).'], ['PHV', 'Врвна брзина на раст — основа за програмирање кај млади (Lloyd et al., 2014).'],
  ['RAMP', 'Raise, Activate, Mobilise, Potentiate — модел на загревање (Jeffreys, 2007).'], ['RFD', 'Стапка на развој на сила; рана фаза 50–75 ms, доцна над ~100 ms.'],
  ['RIR', 'Повторувања во резерва; RPE 8 ≈ 2 RIR (Zourdos et al., 2016).'], ['RPE', 'Субјективно доживеан напор, скала 0–10.'],
  ['RR (релативен ризик)', 'RR = 0,338 значи ризик сведен на околу една третина.'], ['RTS', 'Враќање во спорт — континуум од три фази (Ardern et al., 2016).'],
  ['Рабдомиолиза', 'Акутно распаѓање на мускулни влакна со ослободување миоглобин.'], ['SFMA', 'Клиничка проценка на движење при болка — за физиотерапевти и лекари.'],
  ['SJ', 'Скок од чучнат став, без контра-движење.'], ['SMD', 'Стандардизирана разлика на средини; ~0,2 мала, ~0,5 умерена, ~0,8 голема.'],
  ['SPPB', 'Short Physical Performance Battery — батерија за постари.'], ['sRPE', 'Сесиски RPE × траење во минути (Foster et al., 2001).'],
  ['TUG', 'Timed Up and Go — станување, 3 m одење, враќање и седнување.'], ['VBT', 'Тренинг заснован на брзината на шипката.'],
  ['YBT', 'Y-Balance тест — динамичка рамнотежа и асиметрии.'], ['6MWT', 'Шестминутен тест на одење.']
];
const KOM = [
  ['Зошто воопшто го користите терминот „функционален“ ако Ide et al. тврдат дека нема нефункционален тренинг?', ['Ја прифаќам критиката: нема уникатна биолошка адаптација.', 'Терминот го користам во смисла на консензусот на Pereira et al. (2025) — функционалноста како континуум според целта.', 'Пример: изолираната OKC екстензија е најфункционална во рана ACL рехабилитација.']],
  ['Дали функционалниот тренинг е подобар од традиционалниот тренинг со отпор?', ['Не генерално: во директни споредби разликите се мали или незначајни (Gao et al., 2025; Morrison et al., 2023).', 'Предноста е во интеграцијата на обрасците и временската ефикасност; посилното чувство на заедништво во групите не е поврзано со задржувањето во програмата (Claudino et al., 2018).', 'Затоа тезата е комплементарност, а не супериорност.']],
  ['Зошто не го препорачувате FMS за предвидување повреди?', ['Сензитивност 24,7 %, специфичност 85,7 % (Dorrel et al., 2015).', 'Мала асоцијација во 24 студии (Moran et al., 2017); Eckart et al. (2025) препорачуваат мултифакторски модели.', 'FMS го користам за програмирање, асиметрии и откривање болка (скор 0 = упатување).']],
  ['Што конкретно може тренерот да направи за помалку повреди?', ['Конзистентно скалирање (OR = 3,5 за наизменично Rx/скалирано), поблизок надзор на почетниците.', 'Техника пред замор; прогресија по 1–2 оски; постепен ексцентричен волумен.', 'Мониторинг (sRPE, болка по 48 ч) и историја на повреди — со признание дека доказите се ограничени.']],
  ['Како би го програмирале првиот месец за седентарна личност?', ['ACSM алгоритам и PAR-Q+ → лесен до умерен почеток.', 'RAMP + 6 обрасци, RPE 6–6,5 (3–4 RIR), пилатес и степ-аеробик 65–75 % HRmax.', 'Прогресија до RPE 8 во третата недела, растоварување и ре-тест во четвртата (sRPE 1.080 → 1.440 → 900 AU).']],
  ['Каква е врската на темата со предметот Аеробик и пилатес?', ['Пилатесот — проксимална контрола и дишење (Clark et al., 2022).', 'Аеробикот — кардиореспираторна кондиција и групна методика (Kodzoman et al., 2024).', 'Функционалниот тренинг — мултипланарна сила; заедно даваат интегриран модел за седентарниот возрасен.']],
  ['Кои се ограничувањата на вашиот труд?', ['Наративен преглед без формална мета-анализа.', 'Голем дел од доказите се со ниска до умерена сигурност и хетерогени протоколи.', 'Недостасуваат долгорочни RCT на македонска популација; некои извори не можеа целосно да се проверат.']],
  ['Што предлагате за македонската пракса?', ['Национален регистар на лиценцирани тренери усогласен со EQF/EREPS.', 'Практична дијагностичка и технолошка обука на ФФОСЗ (My Jump Lab, OpenCap).', 'Домашни лонгитудинални и епидемиолошки истражувања.']]
];
function defense() {
  tabs($('#defTabs'), k => panels($('#defTabs').parentNode, k));
  let ans = store.get('quiz', {});
  const qz = $('#quiz');
  const render = () => {
    qz.innerHTML = QUIZ.map((q, i) => {
      const a = ans[i];
      return `<div class="q" data-q="${i}"><h4>${i + 1}. ${q[0]}</h4><div class="opts">${q[1].map((o, j) => `<button data-j="${j}" ${a != null ? 'disabled' : ''} class="${a != null ? (j === q[2] ? 'right' : j === a ? 'wrong' : '') : ''}">${String.fromCharCode(1072 + j)}) ${o}</button>`).join('')}</div>${a != null ? `<div class="why">${a === q[2] ? '✓ Точно.' : '✗ Неточно.'} ${q[3]} <a href="esej.html#${q[4]}">Во есејот →</a></div>` : ''}</div>`;
    }).join('');
    const n = Object.keys(ans).length, ok = Object.entries(ans).filter(([i, a]) => QUIZ[i][2] === a).length;
    $('#quizScore').textContent = `${ok} точни од ${n} одговорени (вкупно ${QUIZ.length})`;
  };
  qz.addEventListener('click', e => { const b = e.target.closest('button[data-j]'); if (!b || b.disabled) return; const i = +b.closest('.q').dataset.q; ans[i] = +b.dataset.j; store.set('quiz', ans); render(); $(`.q[data-q="${i}"] .why`)?.scrollIntoView({ block: 'nearest' }); });
  $('#quizReset').addEventListener('click', () => { ans = {}; store.set('quiz', ans); render(); });
  render();
  let deck = GLOSS.map((g, i) => i), pos = 0;
  const fc = $('#fc');
  const show = () => { const g = GLOSS[deck[pos]]; fc.classList.remove('flip'); $('#fcF').innerHTML = `<span class="small" style="opacity:.75">Поим</span><b>${g[0]}</b><span class="small" style="opacity:.75">Кликнете за значењето</span>`; $('#fcB').innerHTML = `<b>${g[0]}</b><p style="margin:0">${g[1]}</p>`; $('#fcN').textContent = `${pos + 1} / ${deck.length}`; };
  const go = d => { pos = (pos + d + deck.length) % deck.length; show(); };
  fc.addEventListener('click', () => fc.classList.toggle('flip'));
  fc.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fc.classList.toggle('flip'); } if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  $('#fcPrev').addEventListener('click', () => go(-1)); $('#fcNext').addEventListener('click', () => go(1));
  $('#fcShuffle').addEventListener('click', () => { deck = deck.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); pos = 0; show(); });
  show();
  $('#komisija').innerHTML = KOM.map(k => `<details class="acc"><summary>${k[0]}</summary><div><ol style="margin:0;padding-left:1.2em">${k[1].map(x => `<li>${x}</li>`).join('')}</ol></div></details>`).join('');
}

/* ------------------------------------------------------------ митови, речник */
const MYTHS = [
  ['Функционален тренинг = BOSU, TRX и кетлбел.', 'Функционалноста не е својство на реквизитот, туку на усогласеноста со целта (континуум; Pereira et al., 2025).'],
  ['Нестабилната подлога ја гради силата подобро.', 'Акутно ја намалува продукцијата на сила, со ограничени дополнителни ефекти (Behm et al., 2015).'],
  ['FMS предвидува кој ќе се повреди.', 'Пропушта околу три четвртини од идните повреди (сензитивност 24,7 %; Dorrel et al., 2015).'],
  ['Вежбите на справи (OKC) се „нефункционални“.', 'По ACL реконструкција OKC е поповолен за силата на квадрицепсот (Pamboris et al., 2024).'],
  ['Функционалниот тренинг сам по себе топи масти.', 'Без исхрана промените во масното ткиво се мали или неконзистентни (Tibana & de Sousa, 2018).'],
  ['Стомакот треба постојано да е стегнат.', 'Целта е адаптивен труп; постојаното стегање ја зголемува компресијата (Lederman, 2010; Slater et al., 2019).'],
  ['Истегнувањето пред тренинг спречува повреди.', 'Статичното истегнување нема значаен ефект (RR = 0,963), а тренингот за сила има (RR = 0,338) (Lauersen et al., 2014, 2018).'],
  ['HIFT е премногу опасен за рекреативци.', 'Околу 3,2 повреди на 1.000 часа — споредливо со другите форми на тренинг со отпор; ризикот зависи од водењето (Hülsmann et al., 2021).'],
  ['Надворешниот фокус е секогаш подобар.', 'По корекција за пристрасност ефектот речиси исчезнува (McKay et al., 2024) — насоките зависат од контекстот.'],
  ['ACWR 0,8–1,3 е „безбедна зона“.', 'Соодносот страда од математичко спарување (Impellizzeri et al., 2020); следете ги наглите неделни промени.']
];
function myths() {
  $('#myths').innerHTML = MYTHS.map(m => `<details class="acc"><summary><span class="chap" style="display:inline;margin:0">Мит:</span> ${m[0]}</summary><div><p style="margin:0"><b>Доказ:</b> ${m[1]}</p></div></details>`).join('');
}
function glossary() {
  const g = $('#gloss'), q = $('#glossQ');
  const r = () => { const t = q.value.trim().toLowerCase(); g.innerHTML = GLOSS.filter(x => !t || (x[0] + ' ' + x[1]).toLowerCase().includes(t)).map(x => `<div class="card"><b>${x[0]}</b><i>${x[1]}</i></div>`).join('') || '<p class="muted">Нема поим што одговара.</p>'; };
  q.addEventListener('input', r); r();
}

/* ------------------------------------------------------------ материјали */
const DLS = [
  ['Funkcionalen_trening.apk', 'APK', 'Android-апликација', 'инсталација на телефон', '#7ee081'],
  ['Esej_Profesionalen_pristap_FT.pdf', 'PDF', 'Есеј — уредена верзија', '63 стр., за читање и печатење', '#ff7a1a'],
  ['Esej_Profesionalen_pristap_FT.docx', 'DOCX', 'Есеј — Word', 'за уредување или Google Docs', '#4fb3e8'],
  ['Beleshki_za_izmenite.docx', 'DOCX', 'Белешки за измените', 'сите поправки и непроверливи ставки', '#4fb3e8'],
  ['Prezentacija_svetla.pptx', 'PPTX', 'Презентација — светла', '14 слајдови, PowerPoint', '#ffb38a'],
  ['Prezentacija_svetla.pdf', 'PDF', 'Презентација — светла', '14 слајдови, PDF', '#ff7a1a'],
  ['Prezentacija_temna.pptx', 'PPTX', 'Презентација — темна', '14 слајдови, PowerPoint', '#ffb38a'],
  ['Prezentacija_temna.pdf', 'PDF', 'Презентација — темна', '14 слајдови, PDF', '#ff7a1a'],
  ['Podkast_Funkcionalen_trening.m4a', 'M4A', 'Подкаст „Митови, наука и етика“', '8 мин., аудио', '#2fd3b0'],
  ['Podkast_Naukata_zad_FT.m4a', 'M4A', 'Подкаст „Науката зад функционалниот тренинг“', '36 мин., аудио', '#2fd3b0'],
  ['Video_Funkcionalen_trening.mp4', 'MP4', 'Видео-преглед', '8 мин., видео', '#ffd166'],
  ['Sliki_od_esejot.zip', 'ZIP', 'Слики од есејот', '10 слики, PNG 300 dpi', '#c9d8ea']
];
const SLIDES = {
  svetla: ['Професионален пристап во функционалниот тренинг', 'Популарноста не гарантира стручен тренинг', 'Функционалноста е строго контекстуален континуум', 'Три комплементарни синергиски кинезиолошки столба', 'Телото дејствува како кинетички ланец', 'Динамичка контрола, не статична вкочанетост', 'Ефектите се научно потврдени, специфични', 'Стручниот надзор директно спречува повреди', 'Скринингот програмира, не предвидува повреди', 'Прогресијата се води преку комплексност', 'Авторегулацијата и прецизните насоки функционираат', 'Применет четиринеделен модел во пракса', 'Дипломата од ФФОСЗ штити здравје', 'Професионалецот создава вистински функционален тренинг'],
  temna: ['Професионален пристап во функционалниот тренинг', 'Стручниот пристап гарантира безбедност наспроти комерцијалната популарност', 'Функционалноста е контекстуален континуум според e-Delphi консензусот (2025)', 'Пилатесот, аеробикот и функционалниот тренинг формираат комплементарна синергија', 'Динамичката кореспонденција и проксималната стабилност диктираат трансфер на сила', 'Стабилноста на трупот бара адаптивна контрола наместо крутост', 'Емпириските ефекти се високо специфични за целната популација', 'Ризикот од повреда директно зависи од стручниот надзор', 'FMS покажува висока доверливост, но критично ниска сензитивност', 'Мобилните технологии овозможуваат објективна кинезиолошка дијагностика', 'Програмирањето следи строга архитектура и единаесет оски на комплексност', 'Авторегулацијата и фокусот на внимание управуваат со невромускулниот замор', 'Четиринеделниот мезоциклус ги интегрира функционалните, пилатес и аеробните модалитети', 'ФФОСЗ дипломата и ниво шест (EQF/EREPS)']
};
const mb = b => b >= 1048576 ? fmt(b / 1048576, 1) + ' MB' : fmt(Math.max(1, b / 1024)) + ' KB';
async function materials() {
  const cached = new Set();
  if ('caches' in window) { try { for (const k of await caches.keys()) { const c = await caches.open(k); (await c.keys()).forEach(r => cached.add(decodeURIComponent(new URL(r.url).pathname.split('/').pop()))); } } catch (e) { /* без кеш */ } }
  const draw = () => { $('#dls').innerHTML = DLS.map(d => `<a class="dl" href="materijali/${d[0]}" download><span class="ft" style="background:${d[4]}">${d[1]}</span><span><b>${d[2]}</b><span>${d[3]}</span></span><span class="sz">${SIZES[d[0]] ? mb(SIZES[d[0]]) : ''}${cached.has(d[0]) ? '<em>офлајн ✓</em>' : ''}</span></a>`).join(''); };
  draw();
  const btn = $('#cacheAll');
  if ('caches' in window && navigator.serviceWorker && location.protocol.startsWith('http')) {
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      btn.disabled = true; const c = await caches.open('ft-materijali'); let i = 0;
      const total = DLS.reduce((a, d) => a + (SIZES[d[0]] || 0), 0); let got = 0;
      for (const d of DLS) {
        i++; $('#cacheMsg').textContent = `Се зачувува ${i}/${DLS.length}: ${d[2]} (${mb(got)} од ${mb(total)})…`;
        try { const u = 'materijali/' + d[0]; if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } cached.add(d[0]); got += SIZES[d[0]] || 0; } catch (e) { $('#cacheMsg').textContent = 'Прекин: проверете ја врската и обидете се повторно.'; btn.disabled = false; return; }
      }
      $('#cacheMsg').textContent = `Готово: ${mb(total)} достапни без интернет.`; btn.disabled = false; draw();
    });
  }
  // галерија
  const gal = $('#gal');
  let deck = 'svetla';
  const counter = () => { const f = gal.firstElementChild; if (!f) return; const i = Math.round(gal.scrollLeft / (f.offsetWidth + 12)); $('#galN').textContent = `${Math.min(i + 1, SLIDES[deck].length)} / ${SLIDES[deck].length}`; };
  const rd = () => { gal.innerHTML = SLIDES[deck].map((t, i) => `<figure><img src="slajdovi/${deck}/${String(i + 1).padStart(2, '0')}.webp" alt="Слајд ${i + 1}: ${t}" loading="lazy" decoding="async" width="1280" height="720"><figcaption>${i + 1}. ${t}</figcaption></figure>`).join(''); gal.scrollLeft = 0; counter(); };
  tabs($('#deckTabs'), k => { deck = k; rd(); });
  const step = d => { const f = gal.firstElementChild; gal.scrollBy({ left: d * (f.offsetWidth + 12), behavior: reduced ? 'auto' : 'smooth' }); };
  $('#galPrev').addEventListener('click', () => step(-1)); $('#galNext').addEventListener('click', () => step(1));
  gal.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
  gal.addEventListener('scroll', () => { clearTimeout(gal.t); gal.t = setTimeout(counter, 80); }, { passive: true });
  // брзина за секој подкаст посебно
  $$('#materijali .pod').forEach(box => {
    const au = $('audio', box);
    $$('[data-rate]', box).forEach(b => b.addEventListener('click', () => {
      au.defaultPlaybackRate = au.playbackRate = +b.dataset.rate;
      $$('[data-rate]', box).forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
  });
  // само еден снимок свири во исто време
  const media = $$('#materijali audio, #materijali video');
  media.forEach(m => m.addEventListener('play', () => media.forEach(o => { if (o !== m) o.pause(); })));
}

/* ------------------------------------------------------------ навигација, пребарување, проектор */
function chrome() {
  const links = $$('.nav a'), map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { links.forEach(a => a.removeAttribute('aria-current')); const a = map.get(e.target.id); if (a) { a.setAttribute('aria-current', 'true'); const nv = a.parentNode; nv.scrollTo({ left: a.offsetLeft - nv.clientWidth / 2 + a.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); } } }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));
  const pb = $('#btnProj');
  const setP = on => { document.documentElement.classList.toggle('projector', on); pb.setAttribute('aria-pressed', on); try { localStorage.setItem('ft-projector', on ? '1' : '0'); } catch (e) { } };
  pb.setAttribute('aria-pressed', document.documentElement.classList.contains('projector'));
  pb.addEventListener('click', () => setP(!document.documentElement.classList.contains('projector')));
  // индекс за пребарување
  const idx = [];
  $$('main section[id]').forEach(s => {
    const h = $('h2', s); if (h) idx.push({ t: h.textContent, s: $('.chap', s)?.textContent || '', u: '#' + s.id });
    $$('h3', s).forEach(h3 => { if (!h3.id) h3.id = s.id + '-' + idx.length; idx.push({ t: h3.textContent, s: h?.textContent || '', u: '#' + h3.id }); });
  });
  GLOSS.forEach(g => idx.push({ t: g[0], s: 'Речник: ' + g[1], u: '#rechnik', q: g[0] }));
  MYTHS.forEach(m => idx.push({ t: 'Мит: ' + m[0], s: m[1], u: '#mitovi' }));
  [['1', 'Вовед'], ['2', 'Теориска, биомеханичка и неврофизиолошка рамка'], ['3', 'Методологија'], ['4', 'Научни докази за ефектите'], ['5', 'Безбедност, епидемиологија и дијагностика'], ['6', 'Професионален модел на програмирање'], ['7', 'Компетенции, етика и правна рамка'], ['8', 'Заклучок']].forEach(c => idx.push({ t: `Есеј, поглавје ${c[0]}: ${c[1]}`, s: 'Отвори во читачот', u: 'esej.html#pog-' + c[0] }));
  idx.push({ t: 'Литература', s: 'Сите извори со DOI', u: 'esej.html#literatura' });
  const dlg = $('#searchDlg'), q = $('#sq'), res = $('#sres');
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hl = (s, t) => { const i = s.toLowerCase().indexOf(t); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + t.length)) + '</mark>' + esc(s.slice(i + t.length)); };
  const run = () => {
    const t = q.value.trim().toLowerCase();
    const r = !t ? idx.slice(0, 12) : idx.filter(x => (x.t + ' ' + x.s).toLowerCase().includes(t)).slice(0, 30);
    res.innerHTML = r.map(x => `<li><a href="${x.u}" ${x.q ? `data-q="${esc(x.q)}"` : ''}>${hl(x.t, t)}<small>${hl(x.s.slice(0, 140), t)}</small></a></li>`).join('') || '<li class="muted" style="padding:12px">Нема резултати.</li>';
  };
  const open = () => { if (dlg.open) return; dlg.showModal(); q.value = ''; run(); q.focus(); };
  $('#btnSearch').addEventListener('click', open);
  $('#sClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); const a = e.target.closest('a'); if (a) { dlg.close(); if (a.dataset.q) { $('#glossQ').value = a.dataset.q; $('#glossQ').dispatchEvent(new Event('input')); } } });
  q.addEventListener('input', run);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = $('a', res); if (a) a.click(); } if (e.key === 'ArrowDown') { e.preventDefault(); $('a', res)?.focus(); } });
  res.addEventListener('keydown', e => { const a = document.activeElement.closest('li'); if (e.key === 'ArrowDown') { e.preventDefault(); a?.nextElementSibling?.querySelector('a')?.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (a?.previousElementSibling?.querySelector('a') || q).focus(); } });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); } if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) && !dlg.open) { e.preventDefault(); open(); } });
  $('#copyCite').addEventListener('click', async () => {
    const t = $('#citeTxt').textContent;
    try { await navigator.clipboard.writeText(t); toast('Цитатот е копиран.'); }
    catch (e) { const r = document.createRange(); r.selectNodeContents($('#citeTxt')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Цитатот е означен — копирајте со Ctrl+C.'); }
  });
}

/* ------------------------------------------------------------ старт */
const run = (n, f) => { try { f(); } catch (e) { console.error('Модул ' + n + ':', e); } };
run('hero', hero); run('континуум', continuum); run('био', bio); run('докази', evidence); run('безбедност', safety);
run('acsm', acsm); run('fms', fms); run('алатки', tools); run('програмирање', programming); run('мониторинг', monitoring);
run('мезо', meso); run('етика', ethics); run('синтеза', synthesis); run('одбрана', defense); run('митови', myths);
run('речник', glossary); run('материјали', materials); run('навигација', chrome);
addEventListener('scroll', tipHide, { passive: true });
// модулите ја менуваат висината на страницата: повторно скокни до бараната секција
if (location.hash.length > 1) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) requestAnimationFrame(() => t.scrollIntoView()); }
})();
