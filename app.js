/* =====================================================================
   DANE — tutaj edytuj oś czasu
   ---------------------------------------------------------------------
   Punkt:   { date:'1918-11-11', title:'…', desc:'…', cat:'polityka', level:2 }
   Pasek:   { start:'1918-11-11', end:'1939-09-28', title:'…', desc:'…', cat:'panstwo', level:2 }
   Daty:    'RRRR', 'RRRR-MM' lub 'RRRR-MM-DD' (rok p.n.e. z minusem, np. '-500');
            jako koniec paska można wpisać 'dziś'.
   Orientacyjne daty: approx:true (oba końce paska) albo approxStart:true / approxEnd:true (jeden koniec).
            Taki koniec paska zanika do przezroczystości na odcinku CONFIG.fadeYears lat.
   level:   1 = widoczne zawsze (również przy pełnym oddaleniu),
            2, 3, 4… = pojawiają się dopiero przy coraz większym przybliżeniu.
   ===================================================================== */
const { CONFIG, CATEGORIES, EVENTS } = window.__TIMELINE__;

/* =====================================================================
   SILNIK — poniżej nie trzeba nic zmieniać
   ===================================================================== */
const DAY = 864e5, YEAR = 365.2425 * DAY, MONTH = YEAR / 12;
const MON_SHORT = ['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'];
const MON_SHORT_EN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const monShort = m => (I18N.lang === 'pl' ? MON_SHORT : MON_SHORT_EN)[m];
const MON_GEN = ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
const MON_NOM = ['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'];

function makeDate(y, m, d) {
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  const dt = new Date(Date.UTC(2000, m, d)); dt.setUTCFullYear(y); return dt.getTime();
}
function parseDate(s) {
  if (['dziś','dzis','today'].includes(String(s).toLowerCase())) {
    const n = new Date(); return { t: makeDate(n.getFullYear(), n.getMonth(), n.getDate()), y: n.getFullYear(), m: n.getMonth(), d: n.getDate(), p: 'd' };
  }
  const r = String(s).trim().match(/^(-?\d+)(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if (!r) throw new Error('Nieprawidłowa data: ' + s);
  const hy = +r[1]; if (hy === 0) throw new Error('Nie ma roku 0: ' + s);
  const y = hy < 0 ? hy + 1 : hy, m = r[2] ? +r[2] - 1 : 0, d = r[3] ? +r[3] : 1;  // wewnętrznie rok astronomiczny (1 p.n.e. = 0)
  return { t: makeDate(y, m, d), y, m, d, p: r[3] ? 'd' : r[2] ? 'm' : 'y' };
}
const ERA = { pl: ['p.n.e.', 'n.e.'], en: ['BCE', 'CE'] };
const fmtYear = (y, lg = I18N.lang) => y <= 0 ? (1 - y) + ' ' + ERA[lg][0] : y + ' ' + ERA[lg][1];  // y = rok astronomiczny
// zapis dat dla elementów powstaje po polsku, a I18N.date() zamienia go na angielski, gdy wybrano EN
const fmtDate = o => o.p === 'd' ? `${o.d} ${MON_GEN[o.m]} ${fmtYear(o.y, 'pl')}` : o.p === 'm' ? `${MON_NOM[o.m]} ${fmtYear(o.y, 'pl')}` : fmtYear(o.y, 'pl');

// ---- przygotowanie elementów ----
const $ = id => document.getElementById(id);
const stage = $('stage'), gridEl = $('grid'), itemsEl = $('items'), axisEl = $('axis');
const mk = (cls, parent, tag = 'div') => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
const svcText = it => I18N.t('svc_t', { d: I18N.date(it.svcPl) });
const lastText = it => I18N.t('last_t', { d: I18N.date(it.lastPl), t: it.lastNote });
const measureCtx = document.createElement('canvas').getContext('2d');
const textW = (txt, font) => { measureCtx.font = font; return measureCtx.measureText(txt).width; };
const FONT = getComputedStyle(document.body).fontFamily;

const hiddenCats = new Set();
const items = EVENTS.map((ev, i) => {
  const cat = CATEGORIES[ev.cat] || { label: ev.cat || '', color: 'var(--muted)' };
  const it = { ...ev, i, rawTitle: ev.title, level: ev.level || 1, catInfo: cat, color: ev.color || cat.color };
  if (ev.date) {
    it.isBar = false; it.d0 = parseDate(ev.date); it.t = it.d0.t; it.dateTextPl = ev.dateLabel || ((ev.datePrefix || '') + fmtDate(it.d0));
  } else {
    it.isBar = true;
    const rs = String(ev.start).split('/'), re = String(ev.end).split('/');   // 'a/b' = daty orientacyjne: gradient od a do b
    it.d0 = parseDate(rs[0]); it.d1 = parseDate(re[re.length - 1]);
    it.s = it.d0.t; it.e = Math.max(it.d1.t, it.s);
    it.apS = rs.length > 1 || !!(ev.approx || ev.approxStart); it.apE = re.length > 1 || !!(ev.approx || ev.approxEnd);
    it.fadeS = rs.length > 1 ? Math.max(parseDate(rs[1]).t - it.d0.t, 0) : CONFIG.fadeYears * YEAR;
    it.fadeE = re.length > 1 ? Math.max(it.d1.t - parseDate(re[0]).t, 0) : CONFIG.fadeYears * YEAR;
    it.dateTextPl = ev.dateLabel || ((it.apS ? 'ok. ' : '') + fmtDate(it.d0) + ' – ' + (it.apE ? 'ok. ' : '') + fmtDate(it.d1));
    if (ev.svc) { const sd = parseDate(String(ev.svc)); it.svcT = sd.t; it.svcPl = ev.svcLabel || ((ev.svcApprox ? 'ok. ' : '') + fmtDate(sd)); }   // znacznik początku służby prorockiej
    if (ev.lastAct) { const ld = parseDate(String(ev.lastAct)); it.lastT = ld.t; it.lastPl = fmtDate(ld); it.lastNote = ev.lastLabel || ''; }   // znacznik ostatniej znanej działalności
  }
  it.dateText = I18N.date(it.dateTextPl);
  return it;
});
// numerowanie w kategoriach numbered:true (kolejność wg początku)
for (const cat of Object.keys(CATEGORIES)) if (CATEGORIES[cat].numbered)
  items.filter(i => i.cat === cat).sort((a, b) => (a.isBar ? a.s : a.t) - (b.isBar ? b.s : b.t)).forEach((it, n) => { it.title = it.title + ' [' + (n + 1) + ']'; });
const points = items.filter(i => !i.isBar).sort((a, b) => a.level - b.level || a.t - b.t);
const clusterPts = points.filter(i => i.catInfo.cluster).sort((a, b) => a.t - b.t);
const freePts = points.filter(i => !i.catInfo.cluster);
const catKeys = Object.keys(CATEGORIES);
const bandKey = it => (CATEGORIES[it.cat] && CATEGORIES[it.cat].band) || it.cat;
const catRank = it => { const bk = bandKey(it), i = catKeys.findIndex(k => (CATEGORIES[k].band || k) === bk); return i < 0 ? catKeys.length : i; };
const isStacked = it => !!(CATEGORIES[it.cat] && CATEGORIES[it.cat].stackPitch);
const sideOf = it => (CATEGORIES[it.cat] && CATEGORIES[it.cat].side) || 'below';
const bars = items.filter(i => i.isBar).sort((a, b) => catRank(a) - catRank(b) || (isStacked(a) ? a.s - b.s : 0) || a.level - b.level || (b.e - b.s) - (a.e - a.s));
const barsAbove = bars.filter(i => sideOf(i) === 'above'), barsBelow = bars.filter(i => sideOf(i) !== 'above');
const maxDataLevel = Math.max(1, ...items.map(i => i.level));

for (const it of points) {
  it.stem = mk('ev stem', itemsEl); it.dot = mk('ev dot', itemsEl); it.card = mk('ev card', itemsEl);
  const b = mk('', it.card, 'b'), s = mk('', it.card, 'span'); b.textContent = it.title; s.textContent = it.dateText; it.dateEl = s;
  for (const e of [it.stem, it.dot, it.card]) { e.style.setProperty('--col', it.color); e.dataset.i = it.i; }
  it.w = Math.min(240, Math.max(textW(it.title, `600 13px ${FONT}`), textW(it.dateText, `11px ${FONT}`)) + 22);
  it.selEl = it.card;
}
// ---- znaczniki „N ksiąg” i lista po kliknięciu ----
let EVEN = true;
const CLUSTER_W = 118, chips = [];
function makeChip() {
  const stem = mk('ev stem', itemsEl), el = mk('ev card chip', itemsEl);
  mk('', el, 'b'); mk('', el, 'span').textContent = I18N.t('expand') + ' ▾';
  return { el, stem, g: null, key: '' };
}
const pop = mk('cpop', stage); pop.hidden = true; let popKey = null;
function closePop() { popKey = null; pop.hidden = true; }
function positionPop(chip) {
  if (popKey === null) return;
  if (!chip) { closePop(); return; }
  const left = Math.max(4, Math.min(parseFloat(chip.el.style.left), W - pop.offsetWidth - 4));
  pop.style.left = left + 'px'; pop.style.top = Math.max(4, parseFloat(chip.el.style.top) - 8 - pop.offsetHeight) + 'px';
}
function togglePop(chip) {
  if (popKey === chip.key) { closePop(); return; }
  popKey = chip.key; pop.textContent = '';
  for (const it of chip.g.items) {
    const r = mk('crow', pop); r.dataset.i = it.i; r.style.setProperty('--col', it.color);
    mk('', r, 'b').textContent = it.title; mk('', r, 'span').textContent = it.dateText;
  }
  pop.hidden = false; positionPop(chip);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });

for (const it of bars) {
  it.bar = mk('ev bar' + (it.apS || it.apE ? ' approx' : ''), itemsEl);
  if (it.apS || it.apE) it.fill = mk('fill', it.bar);
  it.lab = mk('lab', it.bar, 'span'); it.lab.textContent = it.title; it.bar.title = it.title + (it.dateText ? ' (' + it.dateText + ')' : '');
  if (it.svcT != null) { it.mk = mk('svc', it.bar); it.mk.title = svcText(it); }
  if (it.lastT != null) { it.mk2 = mk('svc last', it.bar); it.mk2.title = lastText(it); }
  it.out = mk('ev blab', itemsEl); it.out.textContent = it.title;
  for (const e of [it.bar, it.out]) { e.style.setProperty('--col', it.color); e.dataset.i = it.i; }
  it.lw = textW(it.title, `600 12px ${FONT}`) + 2;
  it.selEl = it.bar;
}

// ---- zakres i widok ----
const ext = { min: parseDate(CONFIG.rangeStart).t, max: parseDate(CONFIG.rangeEnd).t };
const extPad = Math.max((ext.max - ext.min) * 0.04, 30 * DAY);
const FIT = [ext.min - extPad, ext.max + extPad];
const FULL_SPAN = FIT[1] - FIT[0];
const MIN_SPAN = CONFIG.minSpanDays * DAY, MAX_SPAN = FULL_SPAN * 1.5;
const view = { start: FIT[0], end: FIT[1] };
let W = 1, H = 1;

function clampView(s, e) {
  let w = Math.min(Math.max(e - s, MIN_SPAN), MAX_SPAN);
  let c = Math.min(Math.max((s + e) / 2, ext.min), ext.max);
  return [c - w / 2, c + w / 2];
}
function setView(s, e) { [view.start, view.end] = clampView(s, e); schedule(); }
function zoomAt(f, px) {
  const span = view.end - view.start, t = view.start + px / W * span;
  const nw = Math.min(Math.max(span * f, MIN_SPAN), MAX_SPAN), s = t - px / W * nw;
  setView(s, s + nw);
}
function panPx(dx) { const dt = dx / W * (view.end - view.start); setView(view.start - dt, view.end - dt); }
const maxLevel = span => Math.max(1, 1 + Math.floor(Math.log(FULL_SPAN / span * 1.0001) / Math.log(CONFIG.levelFactor)));

let anim = null;
function stopAnim() { if (anim) cancelAnimationFrame(anim); anim = null; }
function animateTo(s, e, dur = 500) {
  stopAnim(); [s, e] = clampView(s, e);
  const c0 = (view.start + view.end) / 2, w0 = view.end - view.start, c1 = (s + e) / 2, w1 = e - s, t0 = performance.now();
  const step = now => {
    let p = Math.min(1, (now - t0) / dur); p = 1 - Math.pow(1 - p, 3);
    const w = w0 * Math.pow(w1 / w0, p), c = c0 + (c1 - c0) * p;
    view.start = c - w / 2; view.end = c + w / 2; render();
    anim = p < 1 ? requestAnimationFrame(step) : null;
  };
  anim = requestAnimationFrame(step);
}
function zoomAnimAt(f, px) {
  const span = view.end - view.start, t = view.start + px / W * span;
  const nw = Math.min(Math.max(span * f, MIN_SPAN), MAX_SPAN), s = t - px / W * nw;
  animateTo(s, s + nw, 350);
}

// ---- podziałka ----
const STEPS = [['d',1],['d',2],['d',5],['d',10],['m',1],['m',2],['m',3],['m',6],
  ['y',1],['y',2],['y',5],['y',10],['y',20],['y',50],['y',100],['y',200],['y',500],['y',1000],['y',2000],['y',5000],['y',10000],['y',100000]];
function chooseStep(k) {
  for (const s of STEPS) {
    const len = (s[0] === 'd' ? DAY : s[0] === 'm' ? MONTH : YEAR) * s[1];
    if (len * k >= (s[0] === 'd' ? 46 : s[0] === 'm' ? 62 : 58)) return s;
  }
  return STEPS[STEPS.length - 1];
}
function genTicks([u, n]) {
  const out = [], d0 = new Date(view.start), y0 = d0.getUTCFullYear();
  if (u === 'y') {
    const h0 = y0 <= 0 ? y0 - 1 : y0;  // numeracja historyczna (bez roku 0)
    for (let h = Math.floor(h0 / n) * n; out.length < 400; h += n) {
      if (h === 0 && n === 1) continue;
      const hh = h === 0 ? 1 : h, y = hh < 0 ? hh + 1 : hh;
      const t = makeDate(y, 0, 1); if (t > view.end) break;
      out.push({ t, label: fmtYear(y), major: h % (n * 5) === 0 });
    }
  } else if (u === 'm') {
    for (let m = Math.floor((y0 * 12 + d0.getUTCMonth()) / n) * n; out.length < 400; m += n) {
      const y = Math.floor(m / 12), mm = m - y * 12, t = makeDate(y, mm, 1); if (t > view.end) break;
      out.push({ t, label: mm === 0 ? fmtYear(y) : monShort(mm), major: mm === 0 });
    }
  } else {
    for (let m = y0 * 12 + d0.getUTCMonth(); out.length < 400; m++) {
      const y = Math.floor(m / 12), mm = m - y * 12;
      if (makeDate(y, mm, 1) > view.end) break;
      const dim = new Date(makeDate(y, mm + 1, 1) - DAY).getUTCDate();
      for (let d = 1; d <= dim; d += n) {
        if (d !== 1 && dim - d < n * 0.5) continue;
        out.push({ t: makeDate(y, mm, d), label: d === 1 ? `1 ${monShort(mm)}${mm === 0 ? ' ' + fmtYear(y) : ''}` : String(d), major: d === 1 });
      }
    }
  }
  return out;
}
const tickPool = [];
function drawTicks(k, axisY) {
  const step = chooseStep(k), ticks = genTicks(step);
  while (tickPool.length < ticks.length) { const line = mk('tick', gridEl), lab = mk('tlab', gridEl); tickPool.push({ line, lab }); }
  tickPool.forEach((p, i) => {
    const tk = ticks[i];
    if (!tk) { p.line.style.display = p.lab.style.display = 'none'; return; }
    const x = (tk.t - view.start) * k;
    p.line.style.display = p.lab.style.display = '';
    p.line.style.left = x + 'px'; p.lab.style.left = x + 'px'; p.lab.style.top = (axisY + 5) + 'px';
    p.lab.textContent = tk.label;
    p.line.classList.toggle('major', tk.major); p.lab.classList.toggle('major', tk.major);
  });
  return step;
}
function fmtView(step) {
  const a = new Date(view.start), b = new Date(view.end);
  const f = d => step[0] === 'y' ? fmtYear(d.getUTCFullYear())
    : step[0] === 'm' ? `${monShort(d.getUTCMonth())} ${fmtYear(d.getUTCFullYear())}`
    : `${d.getUTCDate()} ${monShort(d.getUTCMonth())} ${fmtYear(d.getUTCFullYear())}`;
  return f(a) + ' – ' + f(b);
}

// ---- rysowanie ----
const setOn = (el, on) => { if (el._on !== on) { el._on = on; el.classList.toggle('on', on); } };
const free = (list, a, b) => list.every(([p, q]) => b <= p || a >= q);
let pending = false;
function schedule() { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; render(); }); } }

function render() {
  const span = view.end - view.start, k = W / span, X = t => (t - view.start) * k;
  const axisY = Math.round(H * CONFIG.axisPos);
  axisEl.style.top = axisY + 'px';
  const step = drawTicks(k, axisY);
  const lvl = EVEN ? 99 : maxLevel(span);
  let shown = 0;

  const CH = 42, RG = 8;
  let LH = 22, LG = 8, pitch = 30, crowded = 0, noLab = false;
  const availA = axisY - 30 - 2 * (CH + RG), availB = H - (axisY + 26) - 6;
  const bandPitchOf = (cat, lanes, P = pitch) => {
    const c = CATEGORIES[cat] || {}; let p = c.stackPitch ? Math.min(c.stackPitch, P) : P;
    if (c.maxLines && lanes > c.maxLines) p = Math.max(Math.min(12, P), Math.floor((c.maxLines - 1) * p / (lanes - 1)));   // zmieścić się w wysokości maxLines linii
    return p;
  };

  // paski – układane w pasmach (kategoriach) jedno pod drugim; skalują się razem z osią.
  // dry = tylko policz tory (zwraca listę pasm), inaczej rysuje i zwraca wysokość w px
  function layoutBars(list, y0, capPx, dry, laneMap) {
    const bands = [];
    // pasma z paskami priority (gdy ich lata są na ekranie) lub pinned mają zarezerwowany tor: inne pasma nie mogą go zająć, więc taki pasek nie znika z braku miejsca
    const order = [], pinSet = new Set();
    for (const it of list) { const k = bandKey(it); if (!order.includes(k)) order.push(k); if ((it.pinned || (it.priority && X(it.e) >= 0 && X(it.s) <= W)) && !hiddenCats.has(it.cat)) pinSet.add(k); }
    const pinAfter = order.map((_, j) => order.slice(j + 1).filter(k => pinSet.has(k)).length);
    let curBand = null, cur = null, yBase = 0, bp = pitch, occB = [], capEff = capPx;
    const bandH = () => cur && cur.lanes ? (cur.lanes - 1) * bp + LH + LG : 0;
    for (const it of list) {
      if (bandKey(it) !== curBand) { yBase += bandH(); curBand = bandKey(it); cur = { cat: it.cat, lanes: 0 }; bands.push(cur); occB = []; bp = bandPitchOf(it.cat, laneMap && laneMap[bandKey(it)]); capEff = capPx - pinAfter[order.indexOf(curBand)] * pitch; }
      let lane = -1, x1 = 0, x2 = 0, inside = false, vis = false, stub = '';
      if (!hiddenCats.has(it.cat) && (it.pinned || it.level <= lvl)) {
        x1 = X(it.s); x2 = Math.max(X(it.e), x1 + 4);
        // pasek przypięty (pinned): gdy jego lata są poza ekranem, zostaje przy krawędzi jako skrót ze strzałką
        if (it.pinned && (x2 < 0 || x1 > W)) {
          const sw = it.lw + 34;
          if (x2 < 0) { x1 = 0; x2 = sw; stub = 'l'; } else { x2 = W; x1 = W - sw; stub = 'r'; }
        }
        if (x2 >= 0 && x1 <= W) {
          vis = true;
          const vx1 = Math.max(x1, 0), vx2 = Math.min(x2, W);
          inside = vx2 - vx1 >= it.lw + 16;
          const endOcc = (inside || noLab) ? x2 : x2 + 6 + it.lw;
          for (let l = 0; dry || yBase + l * bp + LH <= capEff; l++) {
            occB[l] = occB[l] || [];
            if (free(occB[l], x1 - 4, endOcc + 8)) { lane = l; occB[l].push([x1 - 4, endOcc + 8]); cur.lanes = Math.max(cur.lanes, l + 1); break; }
          }
        }
      }
      const on = lane >= 0;
      if (dry) continue;
      if (!on && vis) crowded++;
      if (on) {
        shown++;
        const top = y0 + yBase + lane * bp, left = Math.max(x1, -20), right = Math.min(x2, W + 20);
        it.bar.style.left = left + 'px'; it.bar.style.width = (right - left) + 'px'; it.bar.style.top = top + 'px';
        it.bar.style.setProperty('--lh', (bp < LH ? bp - 2 : LH - 2) + 'px');
        it.bar.dataset.stub = stub;
        if (it.mk) { const mx = X(it.svcT) - left; it.mk.style.display = (!stub && mx >= 3 && mx <= right - left - 3) ? '' : 'none'; it.mk.style.left = mx + 'px'; }
        if (it.mk2) { const mx = X(it.lastT) - left; it.mk2.style.display = (!stub && mx >= 3 && mx <= right - left - 3) ? '' : 'none'; it.mk2.style.left = mx + 'px'; }
        if (it.fill && stub) it.fill.style.webkitMaskImage = it.fill.style.maskImage = 'none';
        else if (it.fill) {
          let fs = it.apS ? it.fadeS * k : 0, fe = it.apE ? it.fadeE * k : 0;
          if (fs + fe > x2 - x1) { const r = (x2 - x1) / (fs + fe); fs *= r; fe *= r; }
          const a = x1 - left, d = x2 - left;
          const m = `linear-gradient(to right, ${it.apS ? 'transparent' : '#000'} ${a}px, #000 ${a + fs}px, #000 ${d - fe}px, ${it.apE ? 'transparent' : '#000'} ${d}px)`;
          it.fill.style.webkitMaskImage = it.fill.style.maskImage = m;
        }
        if (noLab && !(inside && LH >= 10)) {
          it.lab.style.display = 'none';
        } else if (inside) {
          it.lab.style.display = '';
          const lx = Math.min(Math.max(x1, 0) + 8, Math.min(x2, W) - it.lw - 8);
          it.lab.style.left = (lx - left) + 'px';
        } else {
          it.lab.style.display = 'none';
          it.out.style.left = (x2 + 6) + 'px'; it.out.style.top = top + 'px';
          it.out.style.lineHeight = (bp < LH ? bp : LH) + 'px';
        }
      }
      setOn(it.bar, on); setOn(it.out, on && !inside && !noLab);
    }
    return dry ? bands : yBase + bandH();
  }

  // gęstość: gdy pasków jest dużo, zmniejszamy wysokość toru (min. 16 px), żeby wszystkie się zmieściły
  const LABEL_MIN_PITCH = 20;   // najmniejszy odstęp torów (px), przy którym paski nadal mają napisy; mniej = napisy pojawiają się wcześniej przy przybliżaniu (było 20)
  let bandsA = layoutBars(barsAbove, 0, 1e9, true), bandsB = layoutBars(barsBelow, 0, 1e9, true);
  const lgOf = P => P >= 28 ? 8 : P >= 12 ? 4 : 2;
  const heightAt = (bands, P) => {
    const lg = lgOf(P), lh = P - lg; let y = 0;
    for (const b of bands) if (b.lanes) { y += (b.lanes - 1) * bandPitchOf(b.cat, b.lanes, P) + lh + lg; }
    return y;
  };
  const tooBig = () => heightAt(bandsA, pitch) > availA || heightAt(bandsB, pitch) > availB;
  // gęstość: gdy pasków jest dużo, zmniejszamy wysokość toru (min. 20 px), żeby wszystkie się zmieściły
  while (pitch > LABEL_MIN_PITCH && tooBig()) pitch--;
  // tryb równomierny: gdy nadal brakuje miejsca, paski stają się cienkimi „paskami gęstości” bez napisów (nazwa w dymku po najechaniu); przybliżenie stopniowo je powiększa i przywraca napisy
  if (EVEN && tooBig()) {
    noLab = true;
    bandsA = layoutBars(barsAbove, 0, 1e9, true); bandsB = layoutBars(barsBelow, 0, 1e9, true);
    while (pitch > 6 && tooBig()) pitch--;
  }
  LG = lgOf(pitch); LH = pitch - LG;
  stage.style.setProperty('--bh', LH + 'px');
  stage.style.setProperty('--lfs', Math.min(12, Math.max(8, LH - 3)) + 'px');   // przy gęstym układzie napisy lekko się zmniejszają

  // 1) paski nad osią – od góry ekranu
  const lanesMap = bands => Object.fromEntries(bands.map(b => [bandKey({ cat: b.cat }), b.lanes]));
  const aboveH = layoutBars(barsAbove, 8, Math.max(availA, LH), false, lanesMap(bandsA));

  // 2) punkty – tuż nad osią
  const limit = 8 + aboveH;
  const rowsP = Math.max(1, Math.floor((axisY - 14 - limit) / (CH + RG)));
  const occP = Array.from({ length: rowsP }, () => []);
  const placeCard = (it, x, top) => {
    it.card.style.left = (x - 1.5) + 'px'; it.card.style.top = top + 'px'; it.card.style.width = it.w + 'px';
    it.stem.style.left = x + 'px'; it.stem.style.top = (top + CH) + 'px'; it.stem.style.height = (axisY - top - CH) + 'px';
    it.dot.style.left = x + 'px'; it.dot.style.top = axisY + 'px';
  };

  // 2a) kategorie z cluster:true (Księgi, Wydarzenia): każda ma własną linię nad osią (pierwsza tuż nad osią); karty, które na siebie nachodzą, zwijają się do znacznika „N ksiąg / N wydarzeń”
  const clusterCats = catKeys.filter(c => CATEGORIES[c].cluster);
  let ci = 0, popChip = null, lineNo = 0;
  const focus = tour ? tour.steps[tour.i] : null;
  for (const cat of clusterCats) {
    const groups = []; let grp = null;
    for (const it of clusterPts) {
      if (it.cat !== cat) continue;
      const vis = !hiddenCats.has(it.cat) && it.level <= lvl, x = vis ? X(it.t) : 0;
      if (!(vis && x > -it.w && x < W + 2)) { setOn(it.card, false); setOn(it.stem, false); setOn(it.dot, false); continue; }
      if (it === focus) { grp = null; groups.push({ items: [it], x, right: x - 1 + it.w }); continue; }   // krok trasy: zawsze osobna karta
      if (grp && x - 1 < grp.right + 6) { grp.items.push(it); grp.right = grp.x - 1 + CLUSTER_W; }
      else { grp = { items: [it], x, right: x - 1 + it.w }; groups.push(grp); }
    }
    if (!groups.length) continue;
    const fi = focus ? groups.findIndex(g => g.items[0] === focus) : -1;
    if (fi >= 0) {   // sąsiednie karty/znaczniki odsuwamy od karty bieżącego kroku, by na nią nie nachodziły
      const wOf = g => g.items.length > 1 ? CLUSTER_W : g.items[0].w, f = groups[fi];
      if (groups[fi + 1]) groups[fi + 1].x = Math.max(groups[fi + 1].x, f.right + 7);
      if (groups[fi - 1]) { const g = groups[fi - 1]; g.x = Math.min(g.x, f.x - 8 - wOf(g)); }
    }
    const k = lineNo++;
    if (k < rowsP) occP[k].push([-1e9, 1e9]);   // linię zajmuje ta kategoria
    const noun = CATEGORIES[cat].clusterNoun || ['księgi', 'ksiąg'];
    for (const gr of groups) {
      shown += gr.items.length;
      const top = axisY - 22 - CH - k * (CH + RG);
      if (gr.items.length === 1) { const it = gr.items[0]; placeCard(it, gr.x, top); setOn(it.card, true); setOn(it.stem, true); setOn(it.dot, true); continue; }
      const chip = chips[ci] || (chips[ci] = makeChip()); ci++;
      const n = gr.items.length;
      chip.el.firstChild.textContent = n + ' ' + (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? noun[0] : noun[1]);
      chip.g = gr; chip.key = gr.items.map(i => i.i).join(',');
      chip.el.style.setProperty('--col', gr.items[0].color); chip.stem.style.setProperty('--col', gr.items[0].color);
      chip.el.style.left = (gr.x - 1.5) + 'px'; chip.el.style.top = top + 'px'; chip.el.style.width = CLUSTER_W + 'px';
      chip.stem.style.left = gr.x + 'px'; chip.stem.style.top = (top + CH) + 'px'; chip.stem.style.height = (axisY - top - CH) + 'px';
      setOn(chip.el, true); setOn(chip.stem, true);
      if (chip.key === popKey) popChip = chip;
      for (const it of gr.items) {
        setOn(it.card, false); setOn(it.stem, false);
        it.dot.style.left = X(it.t) + 'px'; it.dot.style.top = axisY + 'px'; setOn(it.dot, true);
      }
    }
  }
  for (; ci < chips.length; ci++) { setOn(chips[ci].el, false); setOn(chips[ci].stem, false); }
  positionPop(popChip);

  // 2b) pozostałe punkty – w rzędach nad księgami; ważniejsze dostają miejsce pierwsze
  for (const it of freePts) {
    let row = -1, x = 0;
    if (!hiddenCats.has(it.cat) && it.level <= lvl) {
      x = X(it.t);
      if (x > -it.w && x < W + 2) {
        const a = x - 1, b = a + it.w;
        for (let r = 0; r < rowsP; r++) if (free(occP[r], a - 6, b + 6)) { row = r; occP[r].push([a, b]); break; }
      }
    }
    const on = row >= 0;
    if (on) { shown++; placeCard(it, x, axisY - 22 - CH - row * (CH + RG)); }
    // sam „punkcik” na osi: pojawia się o jeden poziom przybliżenia wcześniej niż karta albo gdy dla karty brakuje miejsca
    const dotOnly = !on && !hiddenCats.has(it.cat) && it.level <= lvl + 1 && (x = X(it.t)) > -8 && x < W + 8;
    if (dotOnly) { it.dot.style.left = x + 'px'; it.dot.style.top = axisY + 'px'; }
    it.dot.classList.toggle('mini', dotOnly);
    setOn(it.card, on); setOn(it.stem, on); setOn(it.dot, on || dotOnly);
  }

  // 3) paski pod osią – od osi w dół
  layoutBars(barsBelow, axisY + 26, Math.max(availB, LH), false, lanesMap(bandsB));

  updateMinimapWindow();
}

// ---- minimapa ----
const mm = $('minimap'), mmc = mm.querySelector('canvas'), mmWin = mm.querySelector('.win');
const resolveColor = c => { const m = /var\((--[\w-]+)\)/.exec(c); return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() : c; };
function drawMinimap() {
  const dpr = window.devicePixelRatio || 1, w = mm.clientWidth, h = mm.clientHeight;
  mmc.width = w * dpr; mmc.height = h * dpr;
  const c = mmc.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const sx = t => (t - FIT[0]) / FULL_SPAN * w;
  const laneEnd = [];
  c.globalAlpha = 0.75;
  for (const it of [...bars].sort((a, b) => a.s - b.s)) {
    if (hiddenCats.has(it.cat)) continue;
    const x1 = sx(it.s), x2 = Math.max(sx(it.e), x1 + 1.5);
    let l = laneEnd.findIndex(e => e <= x1); if (l < 0) { l = laneEnd.length; laneEnd.push(0); }
    laneEnd[l] = x2 + 1; if (l > 5) continue;
    c.fillStyle = resolveColor(it.color); c.fillRect(x1, h - 8 - l * 4, x2 - x1, 3);
  }
  for (const it of points) {
    if (hiddenCats.has(it.cat)) continue;
    c.fillStyle = resolveColor(it.color); c.fillRect(sx(it.t) - 0.5, 4, 1.5, 8);
  }
}
function updateMinimapWindow() {
  const w = mm.clientWidth;
  let a = (view.start - FIT[0]) / FULL_SPAN * w, b = (view.end - FIT[0]) / FULL_SPAN * w;
  a = Math.max(0, a); b = Math.min(w, b);
  mmWin.style.left = a + 'px'; mmWin.style.width = Math.max(3, b - a) + 'px';
}
let mmDown = false;
function mmCenter(e) {
  const r = mm.getBoundingClientRect(), t = FIT[0] + (e.clientX - r.left) / r.width * FULL_SPAN, span = view.end - view.start;
  stopAnim(); setView(t - span / 2, t + span / 2);
}
mm.addEventListener('pointerdown', e => { mmDown = true; mm.setPointerCapture(e.pointerId); mmCenter(e); });
mm.addEventListener('pointermove', e => { if (mmDown) mmCenter(e); });
mm.addEventListener('pointerup', () => { mmDown = false; });
mm.addEventListener('pointercancel', () => { mmDown = false; });
mm.addEventListener('wheel', e => { e.preventDefault(); stopAnim(); zoomAt(Math.exp(e.deltaY * (e.deltaMode === 1 ? 30 : 1) * 0.0018), W / 2); }, { passive: false });

// ---- obsługa myszy, dotyku i klawiatury ----
const ptrs = new Map(); let dragMoved = false, justDragged = false, lastPinch = null;
const stageX = cx => cx - stage.getBoundingClientRect().left;
let lastPT = 'mouse';
stage.addEventListener('pointerdown', e => {
  lastPT = e.pointerType;
  if (e.target.closest('#panel')) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
  if (ptrs.size === 1) dragMoved = false;
  lastPinch = null; stopAnim();
});
stage.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  if (ptrs.size === 1) {
    if (!dragMoved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 5) return;
    if (!dragMoved) { dragMoved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); }
    const dx = e.clientX - p.x; p.x = e.clientX; p.y = e.clientY; panPx(dx);
  } else if (ptrs.size === 2) {
    p.x = e.clientX; p.y = e.clientY; dragMoved = true;
    const [a, b] = [...ptrs.values()], dist = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mid = stageX((a.x + b.x) / 2);
    if (lastPinch) { zoomAt(lastPinch.dist / dist, mid); panPx(mid - lastPinch.mid); }
    lastPinch = { dist, mid };
  }
});
function endPtr(e) {
  if (!ptrs.delete(e.pointerId)) return;
  lastPinch = null;
  if (ptrs.size === 0) {
    stage.classList.remove('dragging');
    if (dragMoved) { justDragged = true; setTimeout(() => justDragged = false, 0); }
  }
}
stage.addEventListener('pointerup', endPtr);
stage.addEventListener('pointercancel', endPtr);
stage.addEventListener('wheel', e => {
  if (e.target.closest('#panel')) return;
  e.preventDefault(); stopAnim();
  let dy = e.deltaY, dx = e.deltaX;
  if (e.deltaMode === 1) { dy *= 30; dx *= 30; }
  if (e.shiftKey && !dx) { dx = dy; dy = 0; }
  if (Math.abs(dx) > Math.abs(dy)) panPx(-dx);
  else zoomAt(Math.exp(dy * (e.ctrlKey ? 0.01 : 0.0018)), stageX(e.clientX));
}, { passive: false });
stage.addEventListener('dblclick', e => { if (!e.target.closest('#panel')) zoomAnimAt(0.4, stageX(e.clientX)); });
stage.addEventListener('click', e => {
  if (justDragged || e.target.closest('#panel')) return;
  const chipEl = e.target.closest('.chip');
  if (chipEl) { const c = chips.find(c => c.el === chipEl); if (c) togglePop(c); return; }
  const el = e.target.closest('[data-i]');
  if (!el && e.target.closest('.cpop')) return;
  if (rulerOn && el) { if (!e.target.closest('.cpop')) closePop(); rulerPick(items[+el.dataset.i]); return; }
  closePop();
  const mkEl = e.target.closest('.svc');
  if (mkEl && lastPT !== 'mouse') { mkTipShow(mkEl); return; }   // dotyk: sam podgląd, bez otwierania panelu
  mkTipHide();
  if (el) openPanel(items[+el.dataset.i]); else closePanel();
});
// dymek znacznika na ekranach dotykowych (zamiast najechania kursorem)
const mkTip = mk('mktip', stage); mkTip.hidden = true; let mkTipT = 0;
function mkTipHide() { mkTip.hidden = true; clearTimeout(mkTipT); }
function mkTipShow(el) {
  mkTip.textContent = el.title; mkTip.hidden = false;
  const sr = stage.getBoundingClientRect(), r = el.getBoundingClientRect(), w = mkTip.offsetWidth;
  mkTip.style.left = Math.max(8, Math.min(sr.width - w - 8, r.left - sr.left + r.width / 2 - w / 2)) + 'px';
  mkTip.style.top = Math.max(8, r.top - sr.top - mkTip.offsetHeight - 10) + 'px';
  clearTimeout(mkTipT); mkTipT = setTimeout(mkTipHide, 6000);
}
stage.addEventListener('pointerdown', e => { if (!e.target.closest('.mktip')) mkTipHide(); }, true);

$('zin').onclick = () => zoomAnimAt(0.5, W / 2);
$('zout').onclick = () => zoomAnimAt(2, W / 2);
$('zfit').onclick = () => animateTo(FIT[0], FIT[1]);
$('theme').onclick = () => {
  const dark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() === '#16171a';
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  drawMinimap();
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', drawMinimap);
document.addEventListener('keydown', e => {
  if (!$('extra').hidden || !$('gen').hidden || !$('map').hidden) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); $('q').focus(); return; }
  const span = view.end - view.start;
  if (e.key === '+' || e.key === '=') zoomAnimAt(0.5, W / 2);
  else if (e.key === '-' || e.key === '_') zoomAnimAt(2, W / 2);
  else if (e.key === '0') animateTo(FIT[0], FIT[1]);
  else if (e.key === 'ArrowLeft') animateTo(view.start - span * 0.25, view.end - span * 0.25, 300);
  else if (e.key === 'ArrowRight') animateTo(view.start + span * 0.25, view.end + span * 0.25, 300);
  else if (e.key === 'Escape') closePanel();
});

// ---- legenda (kliknięcie ukrywa/pokazuje kategorię) ----
const legendBtns = {};
for (const [key, c] of Object.entries(CATEGORIES)) {
  const b = mk('', $('legend'), 'button'); legendBtns[key] = b; b.style.setProperty('--col', c.color);
  mk('', b, 'i'); b.append(c.label); b.title = I18N.t('legend_t');
  b.onclick = () => { hiddenCats.has(key) ? hiddenCats.delete(key) : hiddenCats.add(key); b.classList.toggle('off', hiddenCats.has(key)); drawMinimap(); schedule(); };
}

// ---- panel szczegółów ----
const panel = $('panel'); let selected = null;
function openPanel(it) {
  if (selected) selected.selEl.classList.remove('sel');
  selected = it; it.selEl.classList.add('sel');
  panel.style.setProperty('--col', it.color);
  panel.querySelector('.pcat span').textContent = it.catInfo.label;
  panel.querySelector('h2').textContent = it.title;
  panel.querySelector('.pdate').textContent = it.dateText;
  const pm = panel.querySelector('.pmk'); pm.textContent = '';
  if (it.svcT != null) { const d = document.createElement('div'); d.textContent = '◆ ' + svcText(it); pm.append(d); }
  if (it.lastT != null) { const d = document.createElement('div'); d.textContent = '◇ ' + lastText(it); pm.append(d); }
  pm.hidden = !pm.childNodes.length;
  linkifyVerses(it.desc || '', panel.querySelector('p'));
  const meta = panel.querySelector('.pmeta'); meta.textContent = '';
  for (const [key, label] of (it.catInfo.fields || [])) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; dd.textContent = it[key] || '–'; meta.append(dt, dd);
  }
  panel.hidden = false;
  tourSync(it); updateRel();
}
function closePanel() { if (!bk.hidden) bk.hidden = true; if (selected) selected.selEl.classList.remove('sel'); selected = null; panel.hidden = true; clearRel(); }
$('pclose').onclick = closePanel;
$('pflag').onclick = () => { if (selected) window.dispatchEvent(new CustomEvent('t4l-report-item', { detail: { cat: selected.cat, catLabel: selected.catInfo.label, color: selected.color, title: selected.title } })); };
$('pzoom').onclick = () => {
  const it = selected; if (!it) return;
  if (it.isBar) { const pad = (it.e - it.s) * 0.2 + MIN_SPAN; animateTo(it.s - pad, it.e + pad, 650); }
  else {
    // punkt: nigdy nie oddalamy; przybliżamy co najmniej dwukrotnie, a przy punktach zwijanych w „N wydarzeń” tak,
    // by jego karta nie nachodziła na sąsiednie i wyświetliła się osobno
    let w = Math.min(FULL_SPAN / Math.pow(CONFIG.levelFactor, it.level - 1) / 2.5, (view.end - view.start) * 0.5);
    if (it.catInfo.cluster) {
      const same = clusterPts.filter(i => i.cat === it.cat && i !== it && !hiddenCats.has(i.cat));
      const prev = same.filter(i => i.t < it.t).pop(), next = same.find(i => i.t > it.t);
      const floor = 2 * 365 * DAY;
      if (prev) w = Math.min(w, Math.max(floor, (it.t - prev.t) * W / (Math.max(prev.w, CLUSTER_W) + 10)));
      if (next) w = Math.min(w, Math.max(floor, (next.t - it.t) * W / (it.w + 10)));
    }
    animateTo(it.t - w / 2, it.t + w / 2, 650);
  }
};


// ---- księgi biblijne spisane przed / w trakcie / po wybranym punkcie ----
const bk = $('bk');
const bkUnit = n => I18N.lang === 'en' ? (n === 1 ? 'book' : 'books') : (n === 1 ? 'księga' : (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'księgi' : 'ksiąg'));
const bkIdx = t => BIBLE_BOOKS.findIndex(b => t === b || t.startsWith(b));
function renderBk() {
  const it = selected; if (!it) return;
  const bkAll = items.filter(b => b.cat === 'ksiegi');
  const bkHeb = bkAll.filter(b => { const i = bkIdx(b.title); return i >= 0 && i < 39; });
  const bkGreek = bkAll.filter(b => bkIdx(b.title) >= 39);
  const T2 = (k, v) => I18N.t(k, v);
  const books = items.filter(b => b.cat === 'ksiegi' && b !== it).map(b => ({ b, t: b.isBar ? b.e : b.t })).sort((x, y) => x.t - y.t);
  const sub = bk.querySelector('.bk-sub'); sub.textContent = ''; const nm = document.createElement('b'); nm.textContent = it.title;
  sub.append(nm, ' · ' + it.dateText);
  const body = bk.querySelector('.bk-body'); body.textContent = '';
  const s = it.isBar ? it.s : it.t, e = it.isBar ? it.e : it.t;
  const before = books.filter(x => x.t < s), during = books.filter(x => x.t >= s && x.t <= e && (it.isBar || x.t === s)), after = books.filter(x => x.t > e);
  const note = txt => { const d = document.createElement('div'); d.className = 'bk-note'; d.textContent = txt; body.appendChild(d); };
  const isBook = it.cat === 'ksiegi';
  if (!isBook && !before.length && !during.length) { note(T2('bk_none')); return; }
  if (!isBook && !after.length && !during.length) { note(T2('bk_all')); return; }
  const sec = (key, arr) => {
    if (!arr.length) return;
    const d = document.createElement('div'); d.className = 'bk-sec';
    const h = document.createElement('h2'); h.append(T2(key) + ' '); const c = document.createElement('span'); c.textContent = '(' + arr.length + ' ' + bkUnit(arr.length) + ')'; h.appendChild(c);
    const l = document.createElement('div'); l.className = 'bk-list';
    // grupa zawierająca wszystkie księgi Pism Hebrajskich (już spisane) albo wszystkie Pism Greckich (jeszcze niespisane) – zamiast listy jedna etykieta
    const grp = key === 'bk_after' ? [bkGreek, 'bk_all_gr'] : [bkHeb, 'bk_all_he'];
    const full = grp[0].length && grp[0].every(b => arr.some(x => x.b === b));
    const hide = new Set(full ? grp[0] : []);
    if (full) { const sp = document.createElement('span'); sp.style.setProperty('--col', arr[0].b.color); sp.style.fontWeight = '600'; sp.textContent = T2(grp[1]); l.appendChild(sp); }
    for (const x of arr) { if (hide.has(x.b)) continue; const sp = document.createElement('span'); sp.style.setProperty('--col', x.b.color); sp.textContent = x.b.title; l.appendChild(sp); }
    d.append(h, l); body.appendChild(d);
  };
  sec('bk_before', before);
  sec(it.isBar ? 'bk_during' : 'bk_same', during);
  sec('bk_after', after);
}
function closeBk() { bk.hidden = true; $('pbook').focus(); }
$('pbook').onclick = () => { if (!selected) return; renderBk(); bk.hidden = false; $('bk-close').focus(); };
$('bk-x').onclick = closeBk; $('bk-close').onclick = closeBk;
bk.addEventListener('click', e => { if (e.target === bk) closeBk(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !bk.hidden) { e.stopPropagation(); closeBk(); } }, true);
I18N.on(() => { if (!bk.hidden) renderBk(); });

// ---- wyszukiwanie ----
const norm = t => String(t || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ---- Linki do wersetów (Biblia do studium, jw.org) ----
const BIBLE_BOOKS = "Rodzaju|Wyjścia|Kapłańska|Liczb|Powtórzonego Prawa|Jozuego|Sędziów|Rut|1 Samuela|2 Samuela|1 Królów|2 Królów|1 Kronik|2 Kronik|Ezdrasza|Nehemiasza|Estery|Hioba|Psalmy|Przysłów|Kaznodziei|Pieśń|Izajasza|Jeremiasza|Lamentacje|Ezechiela|Daniela|Ozeasza|Joela|Amosa|Abdiasza|Jonasza|Micheasza|Nahuma|Habakuka|Sofoniasza|Aggeusza|Zachariasza|Malachiasza|Mateusza|Marka|Łukasza|Jana|Dzieje|Rzymian|1 Koryntian|2 Koryntian|Galatów|Efezjan|Filipian|Kolosan|1 Tesaloniczan|2 Tesaloniczan|1 Tymoteusza|2 Tymoteusza|Tytusa|Filemona|Hebrajczyków|Jakuba|1 Piotra|2 Piotra|1 Jana|2 Jana|3 Jana|Judy|Objawienie".split('|');
const BIBLE_SLUGS = "rodzaju|Wyj%C5%9Bcia|Kap%C5%82a%C5%84ska|liczb|Powt%C3%B3rzonego-Prawa|jozuego|S%C4%99dzi%C3%B3w|rut|1-samuela|2-samuela|1-Kr%C3%B3l%C3%B3w|2-Kr%C3%B3l%C3%B3w|1-kronik|2-kronik|ezdrasza|nehemiasza|estery|hioba|psalmy|Przys%C5%82%C3%B3w|kaznodziei|Pie%C5%9B%C5%84|izajasza|jeremiasza|lamentacje|ezechiela|daniela|ozeasza|joela|amosa|abdiasza|jonasza|micheasza|nahuma|habakuka|sofoniasza|aggeusza|zachariasza|malachiasza|mateusza|marka|%C5%81ukasza|jana|dzieje|rzymian|1-koryntian|2-koryntian|Galat%C3%B3w|efezjan|filipian|kolosan|1-tesaloniczan|2-tesaloniczan|1-tymoteusza|2-tymoteusza|tytusa|filemona|Hebrajczyk%C3%B3w|jakuba|1-piotra|2-piotra|1-jana|2-jana|3-jana|judy|objawienie".split('|');
const BIBLE_RE = new RegExp('(' + BIBLE_BOOKS.slice().sort((a,b)=>b.length-a.length).join('|') + ')\\s(\\d+):(\\d+(?:[-–]\\d+)?(?:,\\s*\\d+(?:[-–]\\d+)?)*)', 'g');
function verseUrl(bi, ch, a, b) {
  const id = (v) => 'v' + String(bi + 1).padStart(2,'0') + String(ch).padStart(3,'0') + String(v).padStart(3,'0');
  return 'https://www.jw.org/pl/biblioteka/biblia/biblia-wydanie-do-studium/ksiegi/' + BIBLE_SLUGS[bi] + '/' + ch + '/#' + id(a) + (b && b !== a ? '-' + id(b) : '');
}
function verseInto(text, parent) {
  let last = 0, m;
  BIBLE_RE.lastIndex = 0;
  while ((m = BIBLE_RE.exec(text))) {
    parent.append(text.slice(last, m.index));
    const bi = BIBLE_BOOKS.indexOf(m[1]), ch = +m[2];
    // grupy: sąsiadujące wersety (np. "1, 2" albo "3-5, 6") tworzą jeden link; oddalone – osobne linki
    const groups = [], parts = m[3].split(/(,\s*)/);
    for (let k = 0; k < parts.length; k += 2) {
      const [a, b] = parts[k].split(/[-–]/), from = +a, to = b ? +b : +a, g = groups[groups.length - 1];
      if (g && from === g.to + 1) { g.text += parts[k - 1] + parts[k]; g.to = to; }
      else groups.push({ from, to, text: parts[k], sep: k ? parts[k - 1] : '' });
    }
    groups.forEach((g, k) => {
      if (k) parent.append(g.sep);
      const el = document.createElement('a');
      el.href = verseUrl(bi, ch, g.from, g.to);
      el.target = '_blank'; el.rel = 'noopener';
      el.textContent = (k ? '' : m[1] + ' ' + ch + ':') + g.text;
      parent.append(el);
    });
    last = m.index + m[0].length;
  }
  parent.append(text.slice(last));
}
// Własny link w opisie: [[tekst|https://adres]]; reszta tekstu – linki do wersetów
const LINK_RE = /\[\[([^\]|]+)\|(https:\/\/[^\]\s]+)\]\]/g;
function linkifyVerses(text, parent) {
  parent.textContent = '';
  let last = 0, m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(text))) {
    verseInto(text.slice(last, m.index), parent);
    const el = document.createElement('a');
    el.href = m[2]; el.target = '_blank'; el.rel = 'noopener'; el.textContent = m[1];
    parent.append(el);
    last = m.index + m[0].length;
  }
  verseInto(text.slice(last), parent);
}
const hayOf = it => norm([it.title, (it.desc || '').replace(LINK_RE, '$1'), it.writer, it.place, it.covers, it.catInfo.label, it.dateText].filter(Boolean).join(' '));
for (const it of items) it.hay = hayOf(it);
const qEl = $('q'), qRes = $('qres'); let qList = [], qAct = 0;
function hideRes() { qRes.hidden = true; }
// Desktop: gdy lista podpowiedzi (wyrównana do prawej krawędzi pola) wychodzi poza lewy brzeg okna, wyrównaj ją do lewej krawędzi pola. Mobile bez zmian.
function placeRes() {
  qRes.style.left = ''; qRes.style.right = '';
  if (window.innerWidth <= 640) return;
  if ($('search').getBoundingClientRect().right - qRes.offsetWidth < 8) { qRes.style.left = '0'; qRes.style.right = 'auto'; }
}
function renderRes() {
  qRes.textContent = '';
  if (!qList.length) { mk('qno', qRes).textContent = I18N.t('no_results'); qRes.hidden = false; placeRes(); return; }
  qList.forEach((it, k) => {
    const r = mk('qr' + (k === qAct ? ' act' : ''), qRes); r.dataset.k = k; r.style.setProperty('--col', it.color);
    mk('', r, 'i'); mk('', r, 'b').textContent = it.title; mk('', r, 'small').textContent = it.catInfo.label; mk('', r, 'span').textContent = it.dateText;
  });
  qRes.hidden = false; placeRes();
}
function runSearch() {
  const q = norm(qEl.value).trim();
  if (!q) { hideRes(); return; }
  const toks = q.split(/\s+/);
  qList = items.filter(it => toks.every(t => it.hay.includes(t)))
    .map(it => { const t = norm(it.title); return { it, r: t.startsWith(q) ? 0 : t.includes(q) ? 1 : 2 }; })
    .sort((a, b) => a.r - b.r || (a.it.isBar ? a.it.s : a.it.t) - (b.it.isBar ? b.it.s : b.it.t))
    .slice(0, 14).map(x => x.it);
  qAct = 0; renderRes();
}
function goTo(it) {
  hideRes(); qEl.blur();
  if (hiddenCats.has(it.cat)) legendBtns[it.cat].click();
  if (rulerOn) rulerPick(it); else openPanel(it);
  if (!it.isBar && it.catInfo.cluster) {
    animateTo(it.t - 30 * YEAR, it.t + 30 * YEAR, 650);
    setTimeout(() => { const c = chips.find(c => c.el.classList.contains('on') && c.g.items.includes(it)); if (c && popKey !== c.key) togglePop(c); }, 800);
  } else $('pzoom').onclick();
}
qEl.addEventListener('input', runSearch);
qEl.addEventListener('focus', () => { if (qEl.value.trim()) runSearch(); });
qEl.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!qList.length) return;
    qAct = (qAct + (e.key === 'ArrowDown' ? 1 : qList.length - 1)) % qList.length; renderRes();
    qRes.querySelector('.act').scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') { if (qList[qAct]) goTo(qList[qAct]); }
  else if (e.key === 'Escape') { qEl.value = ''; hideRes(); qEl.blur(); }
});
qRes.addEventListener('click', e => { const r = e.target.closest('.qr'); if (r) goTo(qList[+r.dataset.k]); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#search')) hideRes(); });


// ---- narzędzia (Ustawienia → Narzędzia): trasy tematyczne, miarka odległości, powiązania osób ----
const ROUTES = window.__TIMELINE__.ROUTES || [];
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
let rulerOn = false, relOn = lsGet('t4l-rel') !== '0', ruler = [], tour = null;
const toast = $('toast'), toolsBox = $('t-tools'), prel = panel.querySelector('.prel'), ptour = panel.querySelector('.ptour');
const startOf = it => it.isBar ? it.s : it.t, endOf = it => it.isBar ? it.e : it.t;
const elsOf = it => [it.bar, it.out, it.card, it.stem, it.dot].filter(Boolean);
const T = (k, v) => I18N.t(k, v);

/* miarka */
function plural(n, one, few, many) {
  if (I18N.lang !== 'pl') return n === 1 ? T(one) : T(many);
  const m10 = n % 10, m100 = n % 100;
  return n === 1 ? T(one) : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) ? T(few) : T(many);
}
function spanText(ms) {
  const y = Math.abs(ms) / YEAR;
  if (y >= 1.5) { const n = Math.round(y); return n.toLocaleString(I18N.lang === 'pl' ? 'pl-PL' : 'en-GB') + ' ' + plural(n, 'u_year', 'u_years2', 'u_years5'); }
  const mo = Math.round(Math.abs(ms) / MONTH);
  if (mo < 1) return Math.abs(ms) < DAY / 2 ? T('ruler_same') : T('u_lt_month');
  return mo + ' ' + plural(mo, 'u_month', 'u_months2', 'u_months5');
}
function rulerClear() { ruler.forEach(it => it.selEl.classList.remove('rl')); ruler = []; }
function rulerUpdate() {
  toast.textContent = '';
  const msg = document.createElement('span');
  if (ruler.length === 1) msg.textContent = T('ruler_pick1', { a: ruler[0].rawTitle });
  else {
    const [a, b] = startOf(ruler[0]) <= startOf(ruler[1]) ? ruler : [ruler[1], ruler[0]];
    msg.textContent = T('ruler_res', { a: a.rawTitle, b: b.rawTitle, n: spanText(startOf(b) - startOf(a)) }) + ' (' + T('ruler_note') + ')';
  }
  const off = document.createElement('button'); off.textContent = T('ruler_off'); off.onclick = () => setRuler(false);
  toast.append(msg, off); toast.hidden = false;
}
function rulerPick(it) {
  if (ruler.length >= 2) rulerClear();
  if (ruler.includes(it)) return;
  ruler.push(it); it.selEl.classList.add('rl'); rulerUpdate();
}
function setRuler(on) {
  rulerOn = !!on; rulerClear(); toast.hidden = true;
  if (rulerOn) { closePanel(); closePop(); toast.textContent = ''; const m = document.createElement('span'); m.textContent = T('ruler_pick0'); const off = document.createElement('button'); off.textContent = T('ruler_off'); off.onclick = () => setRuler(false); toast.append(m, off); toast.hidden = false; }
  const cb = toolsBox.querySelector('#tl-ruler'); if (cb) cb.checked = rulerOn;
}

/* powiązania osób */
const PERSON = new Set(['rodowod', 'postacie', 'wladcy', 'judy', 'izrael', 'prorocy']);
const baseName = s => norm(String(s).replace(/\s*\[\d+\]$/, '').replace(/\s*\(.*?\)\s*/g, ' ')).trim();
const people = items.filter(i => i.isBar && PERSON.has(i.cat));
const rodChain = people.filter(i => i.cat === 'rodowod').sort((a, b) => a.s - b.s);
const overlapOf = (a, b) => Math.min(a.e, b.e) - Math.max(a.s, b.s);
function twinsOf(it) {
  const bn = baseName(it.rawTitle);
  return people.filter(o => o !== it && o.cat !== it.cat && baseName(o.rawTitle) === bn && overlapOf(it, o) > 0.5 * Math.min(it.e - it.s, o.e - o.s));
}
function relGroups(it) {
  const tw = twinsOf(it), rod = it.cat === 'rodowod' ? it : tw.find(o => o.cat === 'rodowod');
  const g = [], seen = new Set([it, ...tw]);
  if (rod) {
    const k = rodChain.indexOf(rod);
    if (k > 0) { g.push({ label: 'rel_parent', list: [rodChain[k - 1]] }); seen.add(rodChain[k - 1]); }
    if (k >= 0 && k < rodChain.length - 1) { g.push({ label: 'rel_child', list: [rodChain[k + 1]] }); seen.add(rodChain[k + 1]); }
  }
  if (tw.length) g.push({ label: 'rel_twin', list: tw });
  const names = new Set([baseName(it.rawTitle)]);
  const co = people.filter(o => !seen.has(o) && overlapOf(it, o) >= 20 * YEAR).sort((a, b) => overlapOf(it, b) - overlapOf(it, a))
    .filter(o => { const n = baseName(o.rawTitle); if (names.has(n)) return false; names.add(n); return true; }).slice(0, 12)
    .sort((a, b) => a.s - b.s);
  if (co.length) g.push({ label: 'rel_contemp', list: co });
  return g;
}
function clearRel() {
  itemsEl.classList.remove('relmode'); itemsEl.querySelectorAll('.rel').forEach(e => e.classList.remove('rel'));
  prel.hidden = true; prel.textContent = '';
}
function relGo(it) {
  if (hiddenCats.has(it.cat)) legendBtns[it.cat].click();
  openPanel(it);
  const span = view.end - view.start;
  if (it.e - it.s > span * 0.9) $('pzoom').onclick(); else { const mid = (it.s + it.e) / 2; animateTo(mid - span / 2, mid + span / 2, 500); }
}
function updateRel() {
  clearRel();
  const it = selected;
  if (!relOn || !it || !it.isBar || !PERSON.has(it.cat)) return;
  const groups = relGroups(it); if (!groups.length) return;
  const mark = new Set([it]);
  for (const g of groups) {
    const box = document.createElement('div'); box.className = 'rg';
    const lab = document.createElement('span'); lab.textContent = T(g.label); box.append(lab);
    for (const o of g.list) {
      mark.add(o);
      const b = document.createElement('button'); b.type = 'button'; b.textContent = o.rawTitle; b.style.setProperty('--col', o.color); b.title = o.dateText;
      b.onclick = e => { e.stopPropagation(); relGo(o); }; box.append(b);
    }
    prel.append(box);
  }
  prel.hidden = false;
  mark.forEach(o => elsOf(o).forEach(e => e.classList.add('rel')));
  itemsEl.classList.add('relmode');
}

/* trasy tematyczne */
function tourSteps(r) { return (r.steps || []).map(t => items.find(i => i.rawTitle === t)).filter(Boolean); }
function startTour(r) {
  const steps = tourSteps(r); if (!steps.length) return;
  setRuler(false); tour = { r, steps, i: 0 };
  $('settings').hidden = true; $('extra').hidden = true; tourShow();
}
function endTour() { tour = null; ptour.hidden = true; }
function tourShow() {
  const it = tour.steps[tour.i];
  if (hiddenCats.has(it.cat)) legendBtns[it.cat].click();
  closePop(); openPanel(it);
  const a = tour.steps[tour.i - 1], b = tour.steps[tour.i + 1], mid = (startOf(it) + endOf(it)) / 2;
  const near = Math.max(a ? Math.abs(mid - startOf(a)) : 0, b ? Math.abs(startOf(b) - mid) : 0);
  let w = Math.min(FULL_SPAN, Math.max(20 * DAY, (endOf(it) - startOf(it)) * 1.6, near * 2.4));
  // punkt z kategorii zwijanej do znaczników („N wydarzeń”): przybliżamy tak, by jego karta nie nachodziła na sąsiednie
  // i pokazał się jako osobna karta, a nie część grupy
  if (!it.isBar && it.catInfo.cluster) {
    const same = clusterPts.filter(i => i.cat === it.cat && i !== it && !hiddenCats.has(i.cat));
    const prev = same.filter(i => i.t < it.t).pop(), next = same.find(i => i.t > it.t);
    if (prev) w = Math.min(w, (it.t - prev.t) * W / (Math.max(prev.w, CLUSTER_W) + 10));
    if (next) w = Math.min(w, (next.t - it.t) * W / (it.w + 10));
  }
  animateTo(mid - w / 2, mid + w / 2, 650);
}
function tourSync(it) {
  if (!tour) { ptour.hidden = true; return; }
  const k = tour.steps.indexOf(it);
  if (k < 0) { endTour(); return; }
  tour.i = k; ptour.hidden = false;
  ptour.querySelector('.tt').textContent = T('tour_of', { r: tour.r.title });
  ptour.querySelector('.tn').textContent = T('tour_n', { i: k + 1, n: tour.steps.length });
  ptour.querySelector('.tprev').disabled = k === 0; ptour.querySelector('.tnext').disabled = k === tour.steps.length - 1;
}
ptour.querySelector('.tprev').onclick = () => { if (tour && tour.i > 0) { tour.i--; tourShow(); } };
ptour.querySelector('.tnext').onclick = () => { if (tour && tour.i < tour.steps.length - 1) { tour.i++; tourShow(); } };
ptour.querySelector('.tend').onclick = endTour;

/* zakładka Narzędzia w Ustawieniach */
function buildTools() {
  toolsBox.textContent = '';
  const h = (txt, d) => { const x = document.createElement('h3'); x.textContent = txt; toolsBox.append(x); if (d) { const p = document.createElement('div'); p.className = 'rules'; p.textContent = d; toolsBox.append(p); } };
  const sw = (id, label, on, fn) => {
    const l = document.createElement('label'); l.className = 'sw';
    const c = document.createElement('input'); c.type = 'checkbox'; c.id = id; c.checked = on; c.onchange = () => fn(c.checked);
    l.append(c, document.createTextNode(label)); toolsBox.append(l);
  };
  h(T('tools_ruler'), T('tools_ruler_d'));
  sw('tl-ruler', T('ruler_on'), rulerOn, on => { setRuler(on); if (on) $('settings').hidden = true; });
  h(T('tools_rel'), T('tools_rel_d'));
  sw('tl-rel', T('rel_on'), relOn, on => { relOn = on; lsSet('t4l-rel', on ? '1' : '0'); updateRel(); });
}
/* trasy tematyczne w oknie ◆ – posortowane chronologicznie (wg najwcześniejszego punktu trasy) */
function buildRoutes() {
  const box = $('x-routes'); box.textContent = '';
  const list = ROUTES.map(r => ({ r, st: tourSteps(r) })).filter(x => x.st.length)
    .sort((a, b) => Math.min(...a.st.map(startOf)) - Math.min(...b.st.map(startOf)));
  for (const { r, st } of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'xitem';
    const d = document.createElement('span'), t1 = document.createElement('b'), sm = document.createElement('small');
    t1.textContent = r.title; sm.textContent = (r.desc ? r.desc + ' · ' : '') + T('n_steps', { n: st.length });
    d.append(t1, sm); b.append(d); b.onclick = () => startTour(r); box.append(b);
  }
}
buildTools(); buildRoutes();

// ---- zmiana języka (tylko elementy aplikacji; dane i nazwy kategorii zostają po polsku) ----
I18N.on(() => {
  for (const it of items) {
    it.dateText = I18N.date(it.dateTextPl); it.hay = hayOf(it);
    if (it.dateEl) { it.dateEl.textContent = it.dateText; it.w = Math.min(240, Math.max(textW(it.title, `600 13px ${FONT}`), textW(it.dateText, `11px ${FONT}`)) + 22); }
    if (it.bar) it.bar.title = it.title + (it.dateText ? ' (' + it.dateText + ')' : '');
    if (it.mk) it.mk.title = svcText(it);
    if (it.mk2) it.mk2.title = lastText(it);
  }
  chips.forEach(c => { c.el.lastChild.textContent = I18N.t('expand') + ' ▾'; });
  for (const b of Object.values(legendBtns)) b.title = I18N.t('legend_t');
  closePop();
  buildTools(); buildRoutes(); if (rulerOn) { ruler.length ? rulerUpdate() : setRuler(true); }
  if (selected) openPanel(selected);
  if (!qRes.hidden) runSearch();
  render();
});

// ---- dodatkowe hasła (◆) ----
{
  const ex = $('extra'), gen = $('gen'), fr = $('gen-frame');
  const isDark = () => { const d = document.documentElement.dataset.theme; return d ? d === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const syncGen = () => { try { fr.contentDocument.documentElement.dataset.theme = isDark() ? 'dark' : 'light'; } catch (e) {} };
  const xTab = name => { ex.querySelectorAll('[data-xtab]').forEach(b => b.setAttribute('aria-selected', b.dataset.xtab === name)); $('x-topics').hidden = name !== 'topics'; $('x-routes').hidden = name !== 'routes'; $('x-maps').hidden = name !== 'maps'; $('x-misc').hidden = name !== 'misc'; };
  ex.querySelectorAll('[data-xtab]').forEach(b => b.addEventListener('click', () => xTab(b.dataset.xtab)));
  const openX = () => { ex.hidden = false; (ex.querySelector('.xlist:not([hidden]) button') || $('extra-close')).focus(); };
  const closeX = () => { ex.hidden = true; $('extraBtn').focus(); };
  const gm = $('games');
  const syncSave = () => { const c = $('g-save'); if (c && window.T4LG) c.checked = T4LG.enabled(); };
  const openG = () => { syncSave(); gm.hidden = false; $('g-order').focus(); };
  const closeG = () => { gm.hidden = true; $('gamesBtn').focus(); };
  let genBtn = 'x-gen', genFrom = 'extra';
  const openGen = (src, key, btn, from = 'extra') => {   // to samo okno i ramka dla różnych stron z Zagadnień i gier
    genBtn = btn; genFrom = from; ex.hidden = true; gm.hidden = true; gen.hidden = false;
    const h = $('gen-h'); h.dataset.i18n = key; h.textContent = T(key); fr.title = h.textContent;
    if (fr.getAttribute('src') !== src || from === 'games') fr.src = src; else syncGen();   // gry zawsze startują od nowa
    $('gen-close').focus();
  };
  const closeGen = () => { gen.hidden = true; if (genFrom === 'games') { syncSave(); gm.hidden = false; } else { xTab('topics'); ex.hidden = false; } $(genBtn).focus(); };
  fr.addEventListener('load', syncGen);
  $('theme').addEventListener('click', () => setTimeout(syncGen, 0));
  $('gamesBtn').onclick = openG; $('games-x').onclick = closeG; $('g-order').onclick = () => openGen('gra-kolejnosc.html?v=4', 'g_order', 'g-order', 'games'); $('g-save').onchange = () => { if (window.T4LG) T4LG.setEnabled($('g-save').checked); }; $('g-who').onclick = () => openGen('gra-kto.html?v=5', 'g_who', 'g-who', 'games'); $('g-where').onclick = () => openGen('gra-gdzie.html?v=1', 'g_where', 'g-where', 'games'); $('g-tf').onclick = () => openGen('gra-prawda.html?v=1', 'g_tf', 'g-tf', 'games'); $('g-res').onclick = () => openGen('wyniki-gier.html?v=4', 'g_res', 'g-res', 'games'); $('g-when').onclick = () => openGen('gra-kiedy.html?v=2', 'g_when', 'g-when', 'games'); gm.addEventListener('click', e => { if (e.target === gm) closeG(); }); $('extraBtn').onclick = openX; $('extra-close').onclick = closeX; $('extra-x').onclick = closeX; $('x-gen').onclick = () => openGen('rodowody.html', 'x_gen', 'x-gen'); $('x-fam').onclick = () => openGen('rodzina.html?v=2', 'x_fam', 'x-fam'); $('x-mz').onclick = () => openGen('rodzina-mojzesza.html?v=1', 'x_mz', 'x-mz'); $('x-dv').onclick = () => openGen('rodzina-dawida.html?v=1', 'x_dv', 'x-dv'); $('x-ap').onclick = () => openGen('apostolowie.html?v=1', 'x_ap', 'x-ap'); $('x-pt').onclick = () => openGen('przybytek-swiatynia.html?v=3', 'x_pt', 'x-pt'); $('x-pw').onclick = () => openGen('pawel-podroze.html?v=3', 'x_pw', 'x-pw'); $('x-pl').onclick = () => openGen('plagi-wyjscie.html?v=4', 'x_pl', 'x-pl'); $('gen-close').onclick = closeGen;
  ex.addEventListener('click', e => { if (e.target === ex) closeX(); });
  gen.addEventListener('click', e => { if (e.target === gen) closeGen(); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!mp.hidden) { if (e.target && e.target.closest && e.target.closest('.mcombo') && !e.target.closest('.mcombo').querySelector('.mlist').hidden) return; closeMap(); } else if (!gen.hidden) closeGen(); else if (!gm.hidden) closeG(); else if (!ex.hidden) closeX(); });
  /* ---- mapy: wybór dwóch miejsc, linia prosta i odległość wg podziałki mapy ---- */
  const MAPS = [{ id: 'b6', code: 'B6', title: 'Podział Ziemi Obiecanej', src: 'https://cms-imgp.jw-cdn.org/img/p/1001070226/P/wpub/1001070226_P_sub.svg', w: 1800, h: 2492,
    kmPerPx: 0.1481,   // podziałka: 20 km ≈ 135 px na obrazie 1800×2492
    places: [["Dan, Laisz, Leszem", 1271, 362], ["Sydon", 1093, 123], ["Tyr", 976, 344], ["Akko", 908, 609], ["Chacor", 1216, 541], ["Kinneret", 1197, 651], ["Megiddo", 969, 868], ["Bet-Szean", 1174, 929], ["Szamir (Samaria)", 975, 1099], ["Szechem", 1035, 1152], ["Ramot-Gilead", 1492, 945], ["Asztarot", 1486, 714], ["Edrei", 1553, 852], ["Damaszek", 1692, 165], ["Joppa", 691, 1268], ["Aszdod", 633, 1493], ["Aszkelon", 559, 1566], ["Gaza", 507, 1687], ["Lachisz", 755, 1637], ["Beer-Szeba", 748, 1876], ["Hebron", 919, 1666], ["Betlejem, Efrata", 978, 1533], ["Jerozolima", 1002, 1477], ["Betel", 1004, 1365], ["Gilgal", 1146, 1398], ["Szilo", 1036, 1267], ["En-Gedi", 1099, 1707], ["Rabba", 1448, 1347], ["Cheszbon", 1369, 1463], ["Dibon", 1349, 1687], ["Aroer", 1381, 1707], ["Kadesz-Barnea", 521, 2369], ["Baal-Gad", 1291, 247], ["Abel-Bet-Maaka", 1223, 351], ["Bet-Anat", 1130, 398], ["Kedesz (Naftali)", 1190, 466], ["Golan", 1453, 719], ["Betlejem (Zebulon)", 972, 754], ["Charoszet", 913, 758], ["Jokneam", 921, 808], ["Ofra", 1034, 853], ["Kedesz, Kiszion", 989, 888], ["Taanach", 992, 913], ["Ibleam", 1038, 973], ["Bet-Szitta", 1132, 897], ["Debir (Gad)", 1239, 884], ["Kamon", 1318, 864], ["Jabesz-Gilead (?)", 1221, 1020], ["Abel-Mechola", 1204, 1028], ["Cafon", 1222, 1108], ["Tebec", 1090, 1076], ["Piraton", 958, 1167], ["Chefer", 793, 1035], ["Afek", 808, 1231], ["Dor", 805, 844], ["Tappuach", 1001, 1231], ["Sukkot", 1249, 1162], ["Machanaim", 1293, 1164], ["Penuel", 1293, 1177], ["Micpa (Gilead)", 1351, 1221], ["Jogboha", 1402, 1292], ["Abel-Keramim", 1447, 1408], ["Mefaat", 1455, 1422], ["Bet-Haram, Bet-Haran", 1285, 1448], ["Minnit", 1411, 1442], ["Becer", 1428, 1477], ["Kedemot", 1413, 1596], ["Timnat-Serach", 919, 1302], ["Micpa (Beniamin)", 988, 1394], ["Jabneel", 690, 1410], ["Timna", 755, 1476], ["Ekron", 793, 1472], ["Cora", 842, 1478], ["Esztaol", 858, 1474], ["Lechi", 852, 1499], ["Gibea", 1000, 1443], ["Adullam", 853, 1572], ["Libna", 770, 1587], ["Eter, Tochen", 772, 1598], ["Eglon", 678, 1649], ["Etam", 806, 1693], ["Debir (Juda)", 861, 1737], ["Anab", 822, 1751], ["Goszen", 833, 1754], ["Ain (Symeon)", 766, 1781], ["Ciklag", 647, 1767], ["Kesil, Betul", 931, 1801], ["Chacar-Susa", 788, 1801], ["Bet-Markabot", 805, 1797], ["Aszan, Ain", 690, 1847], ["Szaruchen, Szaraim, Szilchim", 519, 1849], ["Chacar-Szual", 765, 1885], ["Baalat-Beer, Rama, Baal", 958, 1903], ["Ecem", 845, 2019], ["Bet-Lebaot, Bet-Biri", 519, 2054], ["Acmon", 447, 2314], ["Karka", 471, 2328], ["Chacar-Addar", 490, 2323], ["Hermon", 1401, 234, "g"], ["Tabor", 1103, 790, "g"], ["Wzgórze More", 1081, 843, "g"], ["Ebal", 1026, 1137, "g"], ["Garizim", 1026, 1156, "g"], ["Chalak", 871, 2161, "g"], ["Źródło Charod", 1078, 893]],
    waters: [{"n":"Morze Śródziemne, Morze Wielkie, Morze Zachodnie","t":"l","p":[[[1104,40],[1110,56],[1098,72],[1096,104],[1082,112],[1080,144],[1059,168],[1054,184],[1031,200],[1016,232],[1016,256],[1006,264],[1011,272],[1002,280],[1000,296],[986,328],[988,368],[958,424],[947,432],[940,448],[923,464],[917,504],[900,544],[896,576],[900,632],[885,672],[825,688],[816,752],[806,760],[808,792],[800,824],[794,832],[790,888],[785,904],[776,912],[776,944],[766,952],[766,976],[760,984],[763,992],[759,1016],[753,1024],[756,1032],[747,1072],[731,1104],[733,1128],[723,1136],[710,1200],[703,1208],[693,1248],[680,1264],[676,1296],[665,1328],[625,1408],[625,1416],[613,1424],[611,1448],[592,1472],[591,1496],[581,1504],[571,1528],[559,1536],[540,1568],[536,1584],[520,1592],[517,1616],[499,1632],[489,1656],[473,1664],[472,1672],[460,1680],[441,1704],[440,1712],[425,1720],[424,1728],[368,1784],[360,1800],[341,1808],[308,1840],[308,1848],[267,1864],[265,1872],[255,1880],[224,1888],[217,1896],[189,1904],[162,1920],[0,1985]]]},{"n":"Morze Słone","t":"a","p":[[[1192,1476],[1176,1478],[1145,1516],[1137,1554],[1115,1594],[1113,1617],[1116,1633],[1107,1646],[1109,1708],[1096,1738],[1103,1753],[1102,1783],[1110,1808],[1101,1824],[1102,1836],[1096,1847],[1095,1863],[1088,1871],[1083,1886],[1090,1937],[1103,1948],[1104,1967],[1159,1983],[1175,1975],[1177,1947],[1191,1934],[1193,1923],[1183,1908],[1150,1894],[1125,1867],[1123,1855],[1147,1827],[1162,1829],[1172,1840],[1184,1836],[1186,1827],[1200,1815],[1203,1762],[1213,1749],[1221,1696],[1207,1667],[1206,1625],[1220,1583],[1220,1546],[1226,1533],[1231,1500],[1224,1486],[1204,1484]]]},{"n":"Jezioro Kinneret","t":"a","p":[[[1238,635],[1204,651],[1186,679],[1187,692],[1202,711],[1203,722],[1218,746],[1219,765],[1226,772],[1240,767],[1255,747],[1265,668],[1261,651],[1246,637]]]},{"n":"Jordan","t":"l","p":[[[1252,525],[1247,624],[1241,630],[1246,635]],[[1247,636],[1247,746]],[[1247,764],[1245,772],[1251,790],[1238,799],[1235,816],[1228,816],[1226,823],[1213,826],[1220,858],[1220,889],[1212,899],[1210,925],[1219,933],[1220,941],[1213,947],[1214,973],[1208,984],[1209,1002],[1204,1008],[1212,1026],[1207,1038],[1207,1064],[1214,1090],[1211,1106],[1216,1147],[1206,1180],[1209,1197],[1202,1202],[1202,1221],[1196,1226],[1199,1243],[1192,1255],[1191,1266],[1185,1271],[1188,1300],[1195,1309],[1200,1328],[1199,1358],[1189,1367],[1193,1396],[1203,1403],[1203,1408]],[[1203,1408],[1198,1478]]]},{"n":"Jabbok","t":"l","p":[[[1286,1163],[1274,1157],[1269,1162],[1258,1163],[1250,1169],[1248,1176],[1235,1181],[1235,1190],[1222,1203],[1217,1220],[1196,1226]],[[1286,1163],[1300,1166]],[[1395,1156],[1383,1164],[1345,1165]],[[1395,1156],[1406,1146],[1424,1147],[1427,1155]],[[1428,1156],[1437,1164],[1455,1163],[1465,1170],[1480,1158],[1487,1158]],[[1344,1165],[1333,1168],[1300,1166]],[[1491,1178],[1497,1180],[1511,1198],[1531,1204],[1532,1215],[1527,1226],[1532,1232],[1532,1246],[1547,1271],[1547,1282],[1539,1297],[1496,1299],[1488,1310]],[[1490,1179],[1491,1187],[1514,1227]],[[1488,1159],[1490,1178]],[[1489,1158],[1504,1144],[1517,1138],[1594,1131]]]},{"n":"Arnon","t":"l","p":[[[1407,1801],[1403,1804],[1406,1821],[1402,1824],[1401,1838],[1412,1847],[1415,1859]],[[1234,1714],[1249,1703],[1268,1704],[1284,1700],[1288,1684]],[[1217,1707],[1233,1715]],[[1234,1716],[1239,1721],[1269,1725],[1285,1733],[1321,1716],[1365,1716],[1380,1727]],[[1405,1787],[1400,1785],[1400,1774],[1394,1768],[1394,1749],[1383,1741],[1381,1728]],[[1382,1727],[1397,1726],[1421,1749],[1453,1744]]]},{"n":"Zered","t":"l","p":[[[1441,2144],[1436,2140],[1423,2141],[1419,2132],[1410,2134]],[[1409,2134],[1406,2126],[1396,2123],[1390,2103],[1378,2106],[1364,2103],[1349,2095],[1346,2089],[1313,2077],[1308,2071],[1299,2069],[1292,2076],[1277,2064],[1263,2065],[1253,2060],[1245,2064],[1231,2062],[1217,2055],[1205,2055],[1203,2047],[1197,2043],[1175,2050],[1159,2037]],[[1043,2224],[1054,2203],[1068,2192],[1066,2162],[1077,2128],[1120,2091],[1138,2066],[1140,2050],[1157,2037]],[[1141,1989],[1140,1998],[1149,2011],[1149,2017],[1157,2025],[1158,2036]]]},{"n":"Potok Egipski","t":"l","p":[[[183,2491],[201,2483],[212,2472],[218,2453],[228,2440],[247,2440],[271,2434],[304,2401],[316,2290],[307,2266],[297,2253],[294,2230],[311,2202],[311,2194],[299,2182],[279,2174],[264,2153],[257,2153],[252,2146],[242,2146],[209,2130],[142,2085],[139,2072],[123,2057],[124,2047],[117,2032],[104,2020],[102,2010],[91,2002],[92,1983],[86,1979],[87,1954]]]},{"n":"Kiszon","t":"l","p":[[[865,695],[870,700],[880,701],[889,715],[895,718],[893,733],[897,735]],[[918,754],[925,764],[933,798],[941,811],[966,828],[989,829],[990,834],[1000,841]],[[898,736],[918,754]]]}] }];
  MAPS.push({ id: 'b2', code: 'B2', title: 'Księga Rodzaju, wędrówki patriarchów', src: 'https://cms-imgp.jw-cdn.org/img/p/1001070222/P/wpub/1001070222_P_sub.svg', w: 1800, h: 1300,
    kmPerPx: 0.862,   // podziałka: 100 km ≈ 116 px
    places: [["Sydon", 546, 668], ["Tyr", 527, 707], ["Dan, Laisz, Leszem", 577, 710], ["Damaszek", 649, 676], ["Aszterot-Karnaim", 617, 772], ["Ham", 594, 805], ["Megiddo", 526, 796], ["Dotan", 532, 818], ["Szechem", 537, 844], ["Sukkot", 573, 845], ["Penuel", 581, 848], ["Betel", 532, 881], ["Betlejem, Efrata", 528, 909], ["Hebron", 517, 932], ["Gaza", 447, 936], ["Gerar", 463, 951], ["Beer-Szeba", 488, 968], ["Studnia Rechobot", 458, 995], ["Studnia Beer-Lachaj-Roj", 432, 1040], ["Kadesz, En-Miszpat", 450, 1051], ["Bocra", 568, 1032], ["Teman", 586, 1099], ["Awit", 543, 1108], ["El-Paran (Elat)", 506, 1184], ["On", 101, 1105], ["Memfis", 96, 1143], ["Charan", 946, 222], ["Karkemisz", 836, 238], ["Aleppo", 742, 316], ["Ebla", 702, 373], ["Chamat", 698, 463], ["Tadmor (Palmyra)", 859, 539], ["Choba", 727, 598], ["Mari", 1148, 550], ["Niniwa", 1396, 296], ["Kalach", 1414, 334], ["Aszszur", 1403, 404], ["Babel (Babilon)", 1537, 806], ["Erech", 1667, 960], ["Ur", 1721, 1007]], waters: [{"n":"Morze Śródziemne, Morze Wielkie, Morze Zachodnie","t":"l","p":[[[4,942],[22,949],[65,941],[93,925],[127,942],[154,940],[159,946],[157,963],[176,970],[188,989],[222,979],[255,995],[274,987],[305,993],[367,983],[378,990],[384,1002],[393,1000],[397,974],[436,941],[445,936],[455,914],[465,897],[477,865],[488,828],[492,806],[499,774],[505,767],[504,752],[517,730],[527,717],[534,687],[544,674],[559,629],[575,612],[577,576],[613,540],[601,494],[603,464],[609,454],[606,428],[588,405],[597,367],[611,340],[592,301],[636,262],[636,240],[631,229],[617,220],[595,239],[572,246],[565,264],[549,268]]]},{"n":"Morze Słone","t":"a","p":[[[565,900],[561,900],[557,905],[555,913],[551,919],[550,928],[552,930],[550,932],[549,931],[551,935],[549,949],[552,956],[549,958],[550,962],[547,968],[549,975],[554,972],[556,974],[556,971],[554,968],[550,968],[548,966],[551,963],[552,964],[559,955],[562,958],[560,961],[562,961],[561,959],[563,957],[564,958],[566,954],[564,951],[567,946],[564,944],[568,939],[566,933],[566,920],[568,918],[570,903]]]},{"n":"Eufrat","t":"l","p":[[[876,0],[885,7],[910,15],[922,13],[939,27],[954,26],[958,31],[958,45],[968,50],[967,63],[950,74],[931,112],[921,121],[905,124],[884,143],[864,145],[855,151],[832,150],[817,170],[820,200],[829,205],[835,218],[838,244],[846,255],[858,261],[863,271],[862,281],[854,292],[854,307],[842,328],[845,342],[852,351],[874,361],[905,365],[925,355],[945,355],[973,368],[1027,381],[1032,385],[1033,395],[1041,407],[1054,414],[1071,437],[1096,453],[1101,474],[1114,487],[1120,504],[1152,531],[1155,553],[1176,562],[1194,553],[1219,555],[1248,546],[1266,550],[1287,572],[1305,573],[1312,587],[1315,605],[1330,614],[1333,627],[1350,631],[1351,648],[1373,672],[1396,674],[1409,683],[1420,682],[1454,693],[1475,716],[1493,723],[1507,740],[1508,748],[1519,764],[1520,786],[1513,798],[1521,811],[1529,853],[1547,878],[1549,918],[1586,945],[1609,951],[1625,950],[1636,958],[1650,960]]]},{"n":"Chiddekel, Tygrys","t":"l","p":[[[1060,65],[1078,64],[1079,92],[1088,97],[1102,98],[1113,94],[1135,99],[1150,97],[1187,110],[1210,112],[1233,108],[1249,112],[1258,131],[1254,139],[1255,149],[1286,158],[1296,171],[1307,177],[1312,204],[1325,217],[1327,229],[1364,252],[1354,274],[1372,279],[1380,291],[1392,292],[1400,311],[1412,326],[1417,342],[1417,363],[1411,376],[1413,386],[1407,393],[1409,424],[1419,434],[1425,455],[1443,476],[1438,485],[1443,507],[1453,517],[1458,537],[1464,544],[1465,563],[1476,592],[1484,600],[1528,610],[1537,619],[1531,640],[1533,657],[1523,671],[1531,702],[1560,738],[1601,757],[1609,769],[1625,773],[1645,796],[1688,806],[1695,801]]]},{"n":"Nil","t":"l","p":[[[52,1293],[60,1266],[84,1237],[91,1222],[100,1143],[93,1128],[93,1111],[88,1107]]]},{"n":"Potok Egipski","t":"l","p":[[[414,1040],[410,1031],[412,1023],[391,1006],[376,986]]]}] },
    { id: 'b2w', code: 'B2', title: 'Księga Rodzaju, wędrówki patriarchów — wstawka (Kanaan)', src: 'https://cms-imgp.jw-cdn.org/img/p/1001070222/P/wpub/1001070222_P_sub.svg', w: 1800, h: 1300, view: [940, 710, 1410, 1260],
    kmPerPx: 0.308,   // wstawka nie ma własnej podziałki: skalę wyliczono z rzeczywistych odległości między miejscami
    places: [["Szechem", 1135, 783], ["Sukkot", 1239, 787], ["Machanaim", 1260, 784], ["Penuel", 1261, 795], ["Betel", 1120, 885], ["Aj", 1129, 888], ["Moria", 1120, 931, "g"], ["Jerozolima", 1120, 939], ["Timna (Juda)", 1063, 969], ["Achzib", 1033, 988], ["Betlejem, Efrata", 1109, 966], ["Mamre", 1081, 1020], ["Hebron", 1078, 1030], ["Jaskinia Machpela", 1086, 1030], ["Beer-Szeba", 998, 1133], ["Coar, Bela", 1191, 1210], ["Sodoma", 1206, 1163], ["Gomora", 1214, 1160], ["Adma", 1218, 1168], ["Ceboim", 1209, 1172]], waters: [{"n":"Morze Słone","t":"a","p":[[[1209,939],[1205,939],[1198,947],[1195,948],[1193,954],[1187,961],[1186,974],[1181,980],[1174,994],[1173,1005],[1175,1015],[1170,1020],[1169,1024],[1170,1053],[1164,1065],[1168,1072],[1167,1085],[1172,1092],[1172,1101],[1168,1106],[1168,1114],[1164,1119],[1164,1125],[1158,1138],[1162,1148],[1162,1160],[1168,1167],[1171,1183],[1196,1188],[1207,1179],[1202,1173],[1202,1168],[1210,1160],[1210,1156],[1204,1148],[1191,1143],[1177,1128],[1176,1122],[1187,1108],[1196,1108],[1200,1113],[1205,1113],[1206,1108],[1213,1103],[1215,1097],[1215,1074],[1220,1067],[1219,1058],[1223,1047],[1223,1043],[1217,1032],[1217,1007],[1223,989],[1222,979],[1224,976],[1224,969],[1227,965],[1227,954],[1229,947],[1224,943],[1217,943]]]},{"n":"Jordan","t":"l","p":[[[1220,724],[1217,740],[1222,774],[1218,794],[1221,809],[1213,819],[1207,840],[1208,857],[1214,869],[1209,894],[1214,904],[1217,938]]]},{"n":"Jabbok","t":"l","p":[[[1215,817],[1221,809],[1227,809],[1247,786],[1282,790],[1304,787],[1319,779],[1331,787],[1353,785],[1367,803],[1397,802]]]}] });
  // BEGIN-NEWMAPS
  MAPS.push({"id":"b3","code":"B3","title":"Wyjście Izraelitów z Egiptu","src":"https://cms-imgp.jw-cdn.org/img/p/1001070223/P/wpub/1001070223_P_sub.svg","w":1200,"h":1733,"kmPerPx":0.4393,"places":[["Memfis",57,1093],["Rameses (?)",71,1083],["Sukkot (?)",246,1037],["Migdol (?)",303,1061],["Etam (?)",343,1042],["Pi-Hachirot",326,1083],["Baal-Cefon (?)",273,1171],["Mara",434,1222],["Elim (?)",442,1238],["Dofka",539,1294],["Alusz (?)",581,1336],["Refidim",629,1397],["Massa, Meriba (?)",642,1391],["Synaj, Horeb",651,1417,"g"],["Tabera (?)",679,1404],["Kibrot-Hattaawa",713,1363],["Chacerot",753,1329],["Ritma (?)",777,1237],["Rimmon-Perec",817,1177],["Libna (?)",796,1113],["Rissa",811,1053],["Chor-Haggidgad, Gudgoda",813,1032],["Jotbata",892,1083],["Abrona",881,1135],["Ecjon-Geber",876,1161],["Elat",879,1175],["Kadesz, Kadesz-Barnea",766,905],["Meriba (?)",769,919],["Bene-Jaakan",786,868],["Hor",893,842,"g"],["Calmona",966,853],["Punon",988,895],["Obot (?)",1036,837],["Ijje-Abarim",1046,808],["Coar",978,791],["Arad",883,744],["Hebron",903,666],["Jerycho",975,578],["Aroer",1059,679],["Dibon-Gad",1049,672],["Almon-Diblataim",1058,639],["Cheszbon",1054,596],["Abel-Szittim",1024,587],["Nebo",1042,603,"g"],["Moserot",770,1010],["Chaszmona",770,1010],["Mitka",770,1010],["Terach",770,1010],["Tachat",770,1010],["Makhelot",770,1010],["Charada",770,1010],["Szefer (góra)",770,1010],["Kehelata",770,1010]],"waters":[{"n":"Morze Śródziemne, Morze Wielkie, Morze Zachodnie","t":"l","p":[[[4,671],[25,674],[24,664],[8,657],[8,649],[70,661],[120,690],[161,683],[188,671],[190,684],[183,689],[190,698],[177,728],[185,731],[186,741],[210,739],[230,748],[230,782],[249,782],[256,770],[274,776],[283,757],[290,758],[292,775],[303,751],[310,750],[341,786],[369,789],[373,796],[392,793],[408,781],[431,781],[434,791],[443,791],[455,774],[447,765],[462,764],[470,793],[498,782],[510,789],[542,777],[544,771],[604,771],[689,736],[750,676],[750,668],[760,663],[798,599],[844,469],[870,334],[877,325],[888,334],[896,323],[898,262],[921,242],[931,190],[959,150],[965,133],[962,119],[971,112],[984,82],[986,53],[1006,50],[1018,23],[1017,4]]]},{"n":"Morze Czerwone","t":"l","p":[[[1039,1728],[1038,1721],[1019,1711],[1008,1686],[997,1677],[995,1653],[973,1611],[961,1608],[939,1568],[919,1557],[926,1543],[904,1538],[893,1528],[849,1536],[848,1527],[825,1532],[813,1522],[804,1531],[804,1543],[796,1544],[789,1522],[803,1513],[827,1436],[837,1425],[830,1394],[834,1370],[816,1376],[803,1365],[803,1356],[811,1355],[812,1363],[823,1365],[842,1354],[847,1295],[868,1233],[873,1171],[849,1189],[824,1228],[823,1256],[811,1271],[806,1295],[811,1313],[804,1316],[803,1343],[798,1347],[798,1375],[808,1376],[808,1386],[788,1395],[790,1417],[783,1418],[780,1409],[779,1426],[765,1441],[751,1477],[752,1502],[758,1508],[755,1561],[732,1579],[732,1591],[722,1592],[715,1608],[678,1606],[642,1571],[631,1570],[607,1550],[564,1484],[537,1467],[516,1440],[500,1431],[488,1413],[483,1391],[488,1364],[478,1349],[478,1307],[457,1294],[452,1281],[429,1264],[429,1257],[419,1255],[410,1232],[399,1238],[374,1232],[376,1218],[391,1217],[402,1225],[401,1210],[384,1190],[371,1147],[373,1125],[359,1106],[359,1088],[347,1079],[349,1062],[344,1057],[340,1067],[333,1067],[328,1100],[300,1136],[296,1159],[305,1176],[325,1186],[326,1194],[357,1221],[353,1234],[358,1255],[362,1242],[371,1243],[371,1262],[362,1263],[366,1285],[358,1293],[356,1313],[363,1315],[370,1338],[382,1346],[384,1356],[400,1367],[411,1414],[441,1434],[451,1455],[465,1467],[468,1482],[485,1505],[493,1506],[493,1517],[509,1526],[516,1543],[543,1554],[564,1580],[570,1602],[546,1602],[561,1618],[560,1634],[553,1640],[563,1649],[565,1670],[590,1694],[594,1718],[609,1728]]]},{"n":"Morze Słone","t":"a","p":[[[968,669],[962,693],[967,720],[958,740],[960,761],[964,763],[966,774],[971,774],[972,779],[988,779],[996,758],[993,757],[993,752],[976,744],[973,731],[978,721],[986,721],[987,728],[990,722],[998,721],[1000,711],[985,706],[985,694],[991,688],[997,688],[1000,700],[1005,677],[1002,676],[1001,669],[996,669],[995,672],[972,672],[969,669]]]},{"n":"Jordan","t":"l","p":[[[1005,362],[1006,395],[1004,435],[1005,495],[997,520],[995,542],[997,560],[995,575],[1001,605],[995,640],[988,668]]]},{"n":"Nil","t":"l","p":[[[78,1260],[69,1199],[60,1149],[55,1105],[50,1060],[50,1000],[45,900],[40,820],[45,760],[60,720]]]}]}); // podziałka: 50 km ≈ 114 px (1200×1733)
  MAPS.push({"id":"b4","code":"B4","title":"Podbój Ziemi Obiecanej","src":"https://cms-imgp.jw-cdn.org/img/p/1001070224/P/wpub/1001070224_P_sub.svg","w":1200,"h":1733,"kmPerPx":0.255,"places":[["Gebal",877,96],["Lebo-Chamat",1143,62],["Sydon",778,343],["Damaszek",1126,367],["Baal-Gad",894,417],["Hermon",957,409,"g"],["Tyr",713,472],["Misrefot-Maim",681,554],["Akko",669,625],["Achzaf",700,645],["Dan, Laisz, Leszem",883,483],["Chacor",851,584],["Wody Meromu",801,557],["Madon",812,680],["Laszszaron",814,712],["Szimron",720,725],["Jokneam",681,740],["Karmel",659,711,"g"],["Asztarot",1008,685],["Edrei",1048,765],["Dor",610,761],["Megiddo",709,775],["Kedesz",721,785],["Taanach",722,802],["Chefer",606,867],["Tirca",767,906],["Szechem",746,939],["Ebal",741,926,"g"],["Garizim",737,944,"g"],["Afek",616,984],["Tappuach",726,985],["Adam",843,985],["Betel",730,1062],["Aj",738,1068],["Gibeon",709,1095],["Ajjalon",648,1103],["Jerycho",806,1086],["Gilgal",813,1079],["Jerozolima",728,1126],["Szittim",892,1103],["Cheszbon",940,1117],["Medeba",936,1154],["Kedemot",965,1195],["Aroer",946,1259],["Jazer",952,1034],["Rabba",986,1051],["Makkeda",624,1148],["Jarmut",632,1158],["Libna",594,1191],["Lachisz",585,1219],["Eglon",541,1226],["Hebron",680,1235],["Debir",646,1277],["Anab",624,1285],["Beer-Szeba",582,1357],["Arad",651,1369],["Gaza",442,1247],["Chalak",653,1521,"g"],["Stok Akrabbim",690,1501],["Chacar-Addar, Addar",432,1615],["Kadesz, Kadesz-Barnea",450,1641]],"waters":[{"n":"Morze Śródziemne, Morze Wielkie, Morze Zachodnie","t":"l","p":[[[871,4],[861,15],[869,27],[860,31],[860,37],[869,41],[855,42],[855,63],[847,73],[857,95],[839,105],[813,106],[817,120],[857,123],[845,127],[847,151],[839,152],[841,167],[805,184],[820,250],[810,270],[805,287],[797,312],[790,337],[777,357],[755,392],[735,425],[722,455],[714,475],[703,489],[687,495],[677,529],[648,532],[642,541],[639,534],[623,537],[624,546],[665,552],[655,564],[657,578],[649,580],[651,597],[659,599],[659,605],[648,599],[633,602],[631,613],[620,608],[620,619],[637,621],[649,633],[639,643],[615,646],[611,667],[601,672],[601,689],[612,692],[587,689],[585,707],[601,714],[599,729],[593,730],[593,738],[574,735],[573,743],[579,744],[580,756],[599,760],[601,773],[584,769],[583,781],[593,788],[585,789],[585,799],[571,802],[572,810],[583,814],[575,843],[571,835],[563,836],[569,879],[559,880],[559,921],[545,924],[553,947],[527,1000],[530,1023],[523,1009],[515,1010],[526,1029],[511,1034],[505,1046],[507,1059],[496,1059],[499,1071],[481,1080],[494,1107],[486,1107],[469,1128],[471,1139],[463,1144],[462,1153],[453,1154],[457,1171],[448,1171],[441,1183],[431,1184],[437,1199],[427,1201],[409,1230],[392,1225],[385,1232],[380,1251],[393,1250],[401,1257],[378,1257],[377,1281],[364,1283],[361,1293],[344,1293],[329,1319],[316,1319],[315,1327],[299,1332],[297,1343],[272,1349],[269,1359],[230,1367],[229,1375],[224,1368],[230,1361],[222,1360],[215,1379],[204,1381],[203,1371],[195,1372],[195,1381],[183,1375],[181,1383],[168,1385],[163,1395],[132,1391],[129,1397],[128,1385],[118,1383],[119,1407],[110,1393],[111,1383],[86,1385],[85,1395],[73,1398],[79,1411],[69,1409],[68,1417],[58,1397],[38,1395],[37,1403],[24,1399],[25,1417],[34,1420],[45,1415],[42,1429],[24,1421],[4,1423]]]},{"n":"Jezioro Kinneret","t":"a","p":[[[860,641],[843,650],[834,664],[835,674],[843,684],[856,719],[865,716],[873,705],[873,681],[878,674],[877,670],[871,669],[871,659],[877,658],[876,649],[867,641],[861,641]]]},{"n":"Morze Słone","t":"a","p":[[[828,1129],[809,1152],[806,1173],[802,1177],[802,1185],[811,1188],[811,1196],[793,1197],[791,1202],[793,1221],[788,1226],[788,1266],[782,1277],[784,1305],[789,1314],[789,1322],[784,1329],[780,1354],[776,1357],[776,1363],[770,1365],[770,1369],[775,1370],[778,1396],[785,1400],[786,1412],[822,1420],[828,1415],[827,1402],[836,1393],[837,1387],[832,1379],[814,1372],[797,1357],[796,1347],[813,1328],[821,1328],[823,1337],[830,1338],[833,1330],[840,1325],[843,1291],[848,1286],[849,1269],[853,1259],[846,1243],[845,1211],[848,1197],[840,1196],[840,1187],[849,1186],[852,1191],[852,1171],[859,1146],[859,1139],[855,1133],[841,1133],[837,1129],[829,1129]]]},{"n":"Jordan","t":"l","p":[[[853,717],[846,731],[852,781],[845,804],[851,816],[843,854],[847,866],[844,889],[849,940],[841,977],[833,982],[832,1018],[841,1042],[840,1057],[834,1064],[839,1090]]]},{"n":"Jabbok","t":"l","p":[[[952,942],[966,934],[980,946],[998,948],[1007,944],[1015,962],[1033,970],[1033,995],[1043,1009],[1042,1016],[1031,1025],[1012,1025],[1008,1032]]]},{"n":"Arnon","t":"l","p":[[[964,1348],[957,1338],[960,1308],[953,1296],[954,1288],[938,1268],[911,1267],[889,1276],[854,1266],[852,1276],[857,1282]]]},{"n":"Zered","t":"l","p":[[[979,1520],[979,1513],[961,1508],[951,1491],[936,1490],[904,1472],[844,1462],[841,1456],[825,1458],[817,1452],[807,1431],[810,1423]]]},{"n":"Potok Egipski","t":"l","p":[[[330,1593],[321,1569],[330,1550],[328,1544],[292,1515],[278,1512],[228,1479],[214,1449],[199,1432],[196,1404]]]}]}); // podziałka: 20 km ≈ 78 px (1200×1733)
  MAPS.push({"id":"b7","code":"B7","title":"Królestwo Dawida i Salomona","src":"https://cms-imgp.jw-cdn.org/img/p/1001070227/P/wpub/1001070227_P_sub.svg","w":1800,"h":2492,"kmPerPx":0.318,"places":[["Tifsach",1414,140],["Chamat",967,412],["Tadmor (Palmyra)",1402,618],["Ribla",918,658],["Cedad",1027,682],["Zifron",1081,726],["Chacar-Enan",1123,742],["Lebo-Chamat",842,743],["Berotaj",784,834],["Gebal",638,772],["Sydon",556,969],["Damaszek",830,989],["Hermon",697,1020,"g"],["Tyr",498,1072],["Abel",614,1076],["Dan",635,1081],["Chacor",610,1162],["Chelam",807,1256],["Salcha",956,1348],["Dor",421,1303],["Megiddo",496,1314],["En-Dor",558,1294],["Lo-Debar",621,1321],["Rogelim",671,1334],["Gilboa",552,1330,"g"],["Bet-Szean",590,1342],["Jabesz-Gilead (?)",620,1380],["Sukkot",626,1448],["Machanaim",645,1454],["Joppa",368,1500],["Cereda",470,1503],["Rama",446,1509],["Szilo",527,1500],["Gilgal",577,1559],["Jerozolima",514,1592],["Gezer",417,1568],["Ekron",396,1596],["Gat",396,1622],["Betlejem",500,1622],["Hebron",472,1684],["En-Gedi",556,1704],["Rabba",718,1536],["Cheszbon",681,1590],["Medeba",678,1618],["Aroer",686,1703],["Gaza",281,1694],["Ciklag",346,1731],["Jattir",446,1744],["Betel",478,1747],["Beer-Szeba",393,1782],["Micpe",650,1802],["Ramot",491,1795],["Aroer (Negeb)",435,1814],["Tamar",514,1933],["Punon",593,1995],["Ecjon-Geber",431,2368],["Elot, Elat",443,2372]],"waters":[{"n":"Eufrat","t":"l","p":[[[1382,100],[1396,114],[1412,110],[1441,133],[1488,137],[1495,143],[1517,139],[1529,147],[1554,147],[1556,127],[1577,116],[1639,117],[1652,122],[1658,133],[1674,133],[1688,142],[1698,139],[1713,155],[1730,154]]]},{"n":"Orontes","t":"l","p":[[[854,8],[860,96],[838,148],[830,208],[832,308],[856,348],[904,356],[924,344],[936,376],[972,392],[1000,440],[992,462],[942,476],[938,524],[898,578],[904,592],[852,704],[845,735]]]},{"n":"Potok Egipski","t":"l","p":[[[83,1815],[89,1840],[110,1874],[149,1904],[162,1906],[187,1926],[189,1933],[182,1955],[194,1980],[190,2024]]]}]}); // podziałka: 20 km ≈ 62,6 px
  MAPS.push({"id":"b7w","code":"B7","title":"Królestwo Dawida i Salomona — wstawka (Judea)","src":"https://cms-imgp.jw-cdn.org/img/p/1001070227/P/wpub/1001070227_P_sub.svg","w":1800,"h":2492,"view":[1086,1620,1744,2380],"kmPerPx":0.0848,"places":[["Bet-Choron Dolne",1405,1683],["Bet-Choron Górne",1435,1695],["Gezer",1219,1731],["Ekron",1140,1836],["Gat",1142,1931],["Geba",1603,1735],["Gibeon",1514,1742],["Gibea",1567,1778],["Kiriat-Jearim",1424,1797],["Anatot",1596,1798],["Baal-Peracim",1537,1827],["Nob",1537,1827],["Bachurim",1594,1822],["Jerozolima",1567,1842],["Źródło Gichon",1583,1819],["Studnia En-Rogel",1572,1853],["Bet-Szemesz",1280,1875],["Betlejem",1530,1934],["Azeka",1237,1940],["Socho",1280,1963],["Adullam",1312,2003],["Tekoa",1545,2026],["Gilo",1394,2047],["Keila",1311,2054],["Cysterna Sira",1417,2159],["Hebron",1426,2167],["Zif",1459,2235],["Choresz",1451,2268],["Karmel",1454,2306],["Maon",1458,2322],["Esztemoa",1385,2336]],"waters":[]}); // wstawka bez podziałki: skala = skala mapy głównej / 3,75 (z odległości między wspólnymi miejscami)
  MAPS.push({"id":"b10","code":"B10","title":"Izrael w czasach Jezusa","src":"https://cms-imgp.jw-cdn.org/img/p/1001070230/P/wpub/1001070230_P_sub.svg","w":1800,"h":2492,"kmPerPx":0.128,"places":[["Sydon",973,195],["Sarepta",902,303],["Tyr",842,450],["Damaszek",1660,244],["Hermon",1326,317,"g"],["Cezarea Filipowa",1206,474],["Ptolemaida (Akko)",750,757],["Chorazyn",1111,767],["Betsaida",1154,783],["Kafarnaum",1120,794],["Kana",918,844],["Magadan",1075,842],["Tyberiada",1094,874],["Gergeza",1180,845],["Hippos",1177,893],["Seforis",897,913],["Nazaret",919,946],["Nain",953,1011],["Gadara",1196,991],["Abila",1334,973],["Rafana",1559,820],["Dion",1440,913],["Dor",642,1026],["Cezarea",620,1123],["Scytopolis (Bet-Szean)",1068,1124],["Betania za Jordanem (?)",1125,1109],["Pella",1149,1171],["Salim",1082,1210],["Ainon",1088,1226],["Sebaste (Samaria)",838,1316],["Sychar",912,1354],["Garizim",894,1380,"g"],["Studnia Jakuba",903,1382],["Geraza",1351,1320],["Antypatris (Afek)",645,1468],["Arymatea",709,1535],["Joppa",510,1511],["Lidda (Lod)",616,1601],["Efraim",916,1598],["Rama",868,1688],["Jerycho",1022,1671],["Filadelfia (Rabba)",1380,1602],["Jamnia (Jabne)",508,1677],["Emaus",794,1700],["Betfage",882,1746],["Jerozolima",869,1751],["Betania",889,1758],["Kumran",1034,1782],["Aszdod, Azotos",445,1770],["Askalon (Aszkelon)",359,1856],["Betlejem",842,1814],["Herodion",868,1864],["Macheront",1157,1932],["Hebron",771,1972],["Gaza",299,1991],["Masada",957,2149],["Beer-Szeba",578,2214]],"waters":[{"n":"Jezioro Galilejskie","t":"a","p":[[[1127,790],[1124,799],[1114,800],[1096,810],[1082,841],[1074,844],[1082,845],[1085,855],[1100,870],[1102,889],[1118,913],[1119,935],[1125,938],[1126,945],[1132,945],[1146,938],[1163,912],[1165,875],[1172,853],[1170,834],[1173,823],[1169,806],[1160,795],[1160,790],[1128,790]]]},{"n":"Morze Słone","t":"a","p":[[[1074,1754],[1067,1760],[1063,1771],[1048,1780],[1046,1790],[1039,1793],[1032,1805],[1027,1844],[1020,1849],[1018,1858],[1011,1866],[998,1900],[1003,1936],[998,1945],[991,1949],[992,2022],[979,2057],[981,2064],[988,2069],[988,2079],[984,2083],[983,2093],[984,2107],[988,2110],[993,2123],[993,2140],[984,2152],[985,2175],[977,2184],[976,2202],[967,2209],[967,2220],[961,2226],[966,2235],[967,2256],[972,2266],[972,2286],[981,2289],[987,2295],[988,2319],[1072,2319],[1073,2294],[1090,2279],[1091,2273],[1081,2252],[1074,2248],[1060,2247],[1044,2234],[1039,2234],[1029,2224],[1030,2210],[1007,2208],[1007,2195],[1013,2182],[1032,2160],[1042,2155],[1046,2139],[1051,2132],[1062,2133],[1060,2163],[1062,2170],[1066,2172],[1077,2171],[1082,2157],[1097,2146],[1100,2133],[1100,2101],[1103,2097],[1102,2080],[1113,2068],[1116,2030],[1119,2027],[1119,2015],[1122,2013],[1122,2007],[1107,1979],[1106,1921],[1112,1905],[1114,1887],[1120,1882],[1122,1831],[1129,1828],[1129,1762],[1099,1765],[1089,1754],[1075,1754]]]},{"n":"Jordan","t":"l","p":[[[1040,1790],[1044,1772],[1060,1761],[1063,1750],[1086,1737],[1092,1667],[1080,1636],[1082,1622],[1092,1616],[1095,1586],[1092,1565],[1078,1543],[1080,1524],[1074,1510],[1087,1466],[1096,1458],[1097,1431],[1103,1427],[1103,1404],[1111,1385],[1111,1307],[1101,1273],[1098,1205],[1112,1176],[1111,1146],[1119,1133],[1107,1111],[1108,1089],[1118,1079],[1120,1060],[1112,1006],[1129,999],[1143,972]]]}]}); // podziałka: 20 km ≈ 156 px
  MAPS.push({"id":"b13","code":"B13","title":"Rozwój chrystianizmu","src":"https://cms-imgp.jw-cdn.org/img/p/1001070234/P/wpub/1001070234_P_sub.svg","w":1800,"h":1300,"kmPerPx":1.5,"places":[["Rzym",106,317],["Trzy Gospody",129,345],["Rynek Appiusza",138,357],["Puteoli",208,406],["Regium",305,627],["Syrakuzy",282,709],["Dyrrachium",542,363],["Apollonia (Iliria)",542,413],["Brundisium",446,420],["Nikopolis",623,553],["Neapolis",857,394],["Filippi",849,391],["Amfipolis",822,406],["Tesalonika",764,422],["Apollonia",804,425],["Berea",719,431],["Ateny",814,638],["Korynt",761,637],["Kenchry",765,644],["Troada",966,497],["Assos",978,516],["Mitylena",990,546],["Adramyttion",1016,510],["Pergamon",1031,545],["Tiatyra",1072,563],["Sardes",1085,598],["Smyrna",1028,602],["Filadelfia",1115,607],["Efez",1039,643],["Laodycea",1146,649],["Kolosy",1163,659],["Milet",1036,675],["Kos",1043,716],["Knidos",1044,739],["Antiochia (Pizydyjska)",1282,614],["Ikonium",1365,646],["Listra",1347,658],["Derbe",1419,688],["Perge",1258,718],["Attalia",1254,724],["Patara",1175,777],["Mira",1207,774],["Tars",1522,726],["Seleucja",1584,788],["Antiochia (Syryjska)",1597,779],["Salamina",1454,856],["Pafos",1364,888],["Sydon",1546,980],["Tyr",1536,1002],["Ptolemaida",1528,1028],["Cezarea",1517,1059],["Antypatris",1515,1086],["Joppa",1508,1092],["Lidda",1516,1100],["Aszdod",1498,1111],["Gaza",1490,1134],["Jerozolima",1538,1113],["Pella",1562,1063],["Damaszek",1606,984],["Feniks",830,851],["Piękne Przystanie",881,872],["Przylądek Salmone",973,846],["Cyrena",693,1034],["Aleksandria",1202,1156]],"waters":[]}); // podziałka: 150 km ≈ 99,7 px
  // END-NEWMAPS
  MAPS.sort((a, b) => parseInt(a.code.slice(1)) - parseInt(b.code.slice(1)));
  MAPS.forEach(m => m.waters.forEach((w, wi) => { const xs = w.p.flat().map(q => q[0]), ys = w.p.flat().map(q => q[1]); m.places.push([w.n + ' (' + (w.t === 'a' ? (/Kinneret|Galilejskie/.test(w.n) ? 'jezioro' : 'jezioro / morze') : /Morze/.test(w.n) ? 'morze' : 'rzeka') + ')', Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Math.round((Math.min(...ys) + Math.max(...ys)) / 2), 'w', wi]); }));
  MAPS.forEach(m => m.places.forEach(p => { if (p[3] === 'g') p[0] += p[0].startsWith('Wzgórze') ? ' (wzgórze)' : ' (góra)'; }));
  const ALL = new Map();   // nazwa → mapy, na których występuje
  MAPS.forEach(m => { m.by = new Map(m.places.map((p, i) => [p[0], i])); m.places.forEach(p => { if (!ALL.has(p[0])) ALL.set(p[0], []); ALL.get(p[0]).push(m); }); });
  const mp = $('map'), mview = $('map-view'), minner = $('map-inner'), msvg = $('map-svg'), inA = $('map-a'), inB = $('map-b'), mres = $('map-res');
  const SVGNS = 'http://www.w3.org/2000/svg';
  let cur = null, V = { s: 1, x: 0, y: 0 }, minS = 0.5, selA = -1, selB = -1, nameA = null, nameB = null, onlyHere = false, moved = false, routeOn = false, route = [];
  const inR = $('map-r');
  const svgEl = (n, at) => { const e = document.createElementNS(SVGNS, n); for (const k in at) e.setAttribute(k, at[k]); return e; };
  // odległość: punkt–punkt, punkt–akwen (do najbliższego miejsca na brzegu/linii rzeki) lub akwen–akwen
  const segsOf = (w) => w.s || (w.s = w.p.flatMap(pl => { const o = []; for (let i = 0; i < pl.length - 1; i++) o.push([pl[i][0], pl[i][1], pl[i + 1][0], pl[i + 1][1]]); if (w.t === 'a' && pl.length > 2) o.push([pl[pl.length - 1][0], pl[pl.length - 1][1], pl[0][0], pl[0][1]]); return o; }));
  const nearSegs = (ss, x, y) => { let best = null; for (const [x1, y1, x2, y2] of ss) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l2)) : 0, px = x1 + t * dx, py = y1 + t * dy, d = Math.hypot(x - px, y - py); if (!best || d < best[2]) best = [px, py, d]; } return best; };
  const mapPair = () => {
    const a = cur.places[selA], b = cur.places[selB], wa = a[3] === 'w' ? cur.waters[a[4]] : null, wb = b[3] === 'w' ? cur.waters[b[4]] : null;
    if (!wa && !wb) return { A: [a[1], a[2]], B: [b[1], b[2]], d: Math.hypot(a[1] - b[1], a[2] - b[2]) };
    if (wa && !wb) { const q = nearSegs(segsOf(wa), b[1], b[2]); return { A: [q[0], q[1]], B: [b[1], b[2]], d: q[2] }; }
    if (!wa && wb) { const q = nearSegs(segsOf(wb), a[1], a[2]); return { A: [a[1], a[2]], B: [q[0], q[1]], d: q[2] }; }
    let best = null;
    for (const [u, v, swap] of [[wa, wb, false], [wb, wa, true]]) for (const pl of u.p) for (const pt of pl) { const q = nearSegs(segsOf(v), pt[0], pt[1]); if (!best || q[2] < best.d) best = { A: swap ? [q[0], q[1]] : [pt[0], pt[1]], B: swap ? [pt[0], pt[1]] : [q[0], q[1]], d: q[2] }; }
    return best;
  };
  const mapDist = () => mapPair().d * cur.kmPerPx;
  const daysOf = km => { const dd = km / 32, fl = Math.floor(dd); return dd - fl <= 0.1 + 1e-9 ? fl : fl + 1; };   // ta sama reguła co przy dwóch miejscach
  const dTxt = km => { const n = daysOf(km); return n === 0 ? T('route_d0') : T('route_d').replace('{n}', n); };
  const isPt = n => cur.by.has(n) && cur.places[cur.by.get(n)][3] !== 'w';
  const rPt = n => cur.places[cur.by.get(n)];
  const segKm = (n1, n2) => { const a = rPt(n1), b = rPt(n2); return Math.hypot(a[1] - b[1], a[2] - b[2]) * cur.kmPerPx; };
  function routeAdd(n, reveal) {
    if (!isPt(n) || route[route.length - 1] === n) return;
    route.push(n); mapRes(); mapDraw();
    const l = mres.querySelector('.rt-body'); if (l) mres.scrollTop = mres.scrollHeight;
    if (reveal) { const p = rPt(n), W = mview.clientWidth, H = mview.clientHeight, sx = p[1] * V.s + V.x, sy = p[2] * V.s + V.y; if (sx < 30 || sx > W - 30 || sy < 30 || sy > H - 30) { V.x += W / 2 - sx; V.y += H / 2 - sy; mapApply(); } }
  }
  function routeRes() {
    const mk = (t, aria, fn, dis) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', aria); b.title = aria; b.disabled = !!dis; b.onclick = fn; return b; };
    const sum = document.createElement('div'); sum.className = 'rt-sum';
    let tot = 0; for (let i = 1; i < route.length; i++) tot += segKm(route[i - 1], route[i]);
    if (route.length >= 2) { const b = document.createElement('b'); b.textContent = T('route_tot') + ': ' + Math.round(tot) + ' km'; const sm = document.createElement('small'); sm.textContent = dTxt(tot) + ' ' + T('route_walk') + ' · ' + T('route_note'); sum.append(b, sm); }
    else sum.textContent = T('route_empty');
    mres.append(sum);
    const body = document.createElement('div'); body.className = 'rt-body';
    route.forEach((n, i) => {
      const r = document.createElement('div'); r.className = 'rr';
      const nn = document.createElement('span'); nn.className = 'rn'; nn.textContent = i + 1;
      const nm = document.createElement('span'); nm.className = 'rname'; nm.textContent = n;
      const kk = document.createElement('span'); kk.className = 'rk'; if (i) { const km = segKm(route[i - 1], n); kk.textContent = '↓ ' + Math.round(km) + ' km · ' + dTxt(km); }
      r.append(nn, nm, kk,
        mk('↑', T('route_up'), () => { [route[i - 1], route[i]] = [route[i], route[i - 1]]; mapRes(); mapDraw(); }, i === 0),
        mk('↓', T('route_down'), () => { [route[i + 1], route[i]] = [route[i], route[i + 1]]; mapRes(); mapDraw(); }, i === route.length - 1),
        mk('×', T('route_rm'), () => { route.splice(i, 1); mapRes(); mapDraw(); }));
      body.append(r);
    });
    mres.append(body);
    if (route.length) { const c = document.createElement('button'); c.type = 'button'; c.className = 'rt-clear'; c.textContent = T('route_clear'); c.onclick = () => { route = []; mapRes(); mapDraw(); }; mres.append(c); }
  }
  function mapRes() {
    mres.textContent = ''; mres.classList.toggle('rt', routeOn);
    if (routeOn) { routeRes(); return; }
    if (!nameA && !nameB) { mres.textContent = T('map_pick'); return; }
    const bold = (t) => { const e = document.createElement('b'); e.textContent = t; return e; };
    if (selA >= 0 && selB >= 0) {
      const a = cur.places[selA], b = cur.places[selB], km = mapDist();
      const dd = km / 32, fl = Math.floor(dd), n = dd - fl <= 0.1 + 1e-9 ? fl : fl + 1, g = document.createElement('small');   // reszta do 0,1 dnia zaokrąglana w dół
      g.textContent = n === 0 ? T('map_days_lt') : T(n === 1 ? 'map_days_1' : 'map_days').replace('{n}', n);
      mres.append(bold(a[0] + ' — ' + b[0]), ': ok. ', bold(Math.round(km) + ' km'), ' ' + T('map_dist'), g);
      const other = MAPS.filter(m => m !== cur && m.by.has(nameA) && m.by.has(nameB));
      if (other.length) {   // te same dwie nazwy są też na innych mapach: przyciski przełączania
        const box = document.createElement('div'), lab = document.createElement('small'); lab.textContent = T('map_also');
        box.append(lab); other.forEach(m => { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'msug'; bt.textContent = m.code + ' · ' + m.title.replace(/^Księga Rodzaju, wędrówki patriarchów/, 'Wędrówki patriarchów'); bt.onclick = () => switchMap(m); box.append(bt); });
        mres.append(box);
      }
      return;
    }
    const names = [nameA, nameB].filter(Boolean), missing = names.filter(n => !cur.by.has(n));
    if (!missing.length) { mres.textContent = T('map_pick'); return; }
    const mapName = (m) => m.code + ' · ' + m.title.replace(/^Księga Rodzaju, wędrówki patriarchów/, 'Wędrówki patriarchów');
    const cand = MAPS.filter(m => m !== cur && names.every(n => m.by.has(n)));
    mres.append(T('map_missing').replace('{n}', missing.map(q => '„' + q + '”').join(', ')) + ' ');
    if (cand.length) {
      mres.append(T(names.length > 1 ? 'map_see' : 'map_on'));
      const box = document.createElement('div');
      cand.forEach(m => { const b = document.createElement('button'); b.type = 'button'; b.className = 'msug'; b.textContent = mapName(m); b.onclick = () => switchMap(m); box.append(b); });
      mres.append(box);
    } else {
      mres.append(T('map_none'));
      const small = document.createElement('small');
      small.textContent = names.map(n => '„' + n + '”: ' + (ALL.get(n) || []).map(m => m.code + (m.view ? ' (wstawka)' : '')).join(', ')).join(' · ');
      mres.append(small);
    }
  }
  function mapDraw() {
    if (!cur) return; msvg.textContent = '';
    const k = 1 / V.s, hasLine = !routeOn && selA >= 0 && selB >= 0, rset = new Set(routeOn ? route : []);
    if (routeOn && route.length >= 2) {
      const pts = route.map(rPt);
      msvg.append(svgEl('polyline', { points: pts.map(q => q[1] + ',' + q[2]).join(' '), fill: 'none', stroke: '#c62828', 'stroke-width': 2 * k, 'stroke-dasharray': (5 * k) + ' ' + (3 * k), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'pointer-events': 'none' }));
      for (let i = 1; i < pts.length; i++) { const l = svgEl('text', { x: (pts[i - 1][1] + pts[i][1]) / 2, y: (pts[i - 1][2] + pts[i][2]) / 2 - 5 * k, 'text-anchor': 'middle', 'font-size': 10 * k, 'font-weight': 700, fill: '#c62828', stroke: '#fff', 'stroke-width': 3 * k, 'paint-order': 'stroke', 'pointer-events': 'none' }); l.textContent = Math.round(segKm(route[i - 1], route[i])) + ' km'; msvg.append(l); }
    }
    if (hasLine) {
      const P = mapPair(), a = [0, P.A[0], P.A[1]], b = [0, P.B[0], P.B[1]];
      msvg.append(svgEl('line', { x1: a[1], y1: a[2], x2: b[1], y2: b[2], stroke: '#c62828', 'stroke-width': 2 * k, 'stroke-dasharray': (5 * k) + ' ' + (3 * k), 'stroke-linecap': 'round' }));
      const lab = svgEl('text', { x: (a[1] + b[1]) / 2, y: (a[2] + b[2]) / 2 - 6 * k, 'text-anchor': 'middle', 'font-size': 11 * k, 'font-weight': 700, fill: '#c62828', stroke: '#fff', 'stroke-width': 3 * k, 'paint-order': 'stroke' });
      lab.textContent = Math.round(mapDist()) + ' km'; msvg.append(lab);
      [[selA, P.A], [selB, P.B]].forEach(([ix, q]) => { const p = cur.places[ix]; if (p[3] !== 'w') return; msvg.append(svgEl('circle', { cx: q[0], cy: q[1], r: 4 * k, fill: '#c62828', stroke: '#fff', 'stroke-width': 1 * k, 'pointer-events': 'none' })); const t = svgEl('text', { x: q[0] + 6 * k, y: q[1] - 5 * k, 'font-size': 11 * k, 'font-weight': 700, fill: '#7a1010', stroke: '#fff', 'stroke-width': 3 * k, 'paint-order': 'stroke', 'pointer-events': 'none' }); t.textContent = p[0]; msvg.append(t); });
    }
    cur.places.forEach((p, i) => {   // akweny: wyróżnienie wybranych i niewidoczne pole do klikania
      if (p[3] !== 'w') return;
      const w = cur.waters[p[4]], sel = !routeOn && (i === selA || i === selB);
      w.p.forEach(pl => {
        const pts = pl.map(q => q[0] + ',' + q[1]).join(' ');
        const sh = w.t === 'a' ? svgEl('polygon', { points: pts }) : svgEl('polyline', { points: pts, fill: 'none', 'stroke-linejoin': 'round' });
        if (sel) { sh.setAttribute('stroke', '#c62828'); sh.setAttribute('stroke-width', (w.t === 'a' ? 2.5 : 3.5) * k); if (w.t === 'a') sh.setAttribute('fill', 'rgba(198,40,40,.22)'); sh.setAttribute('pointer-events', 'none'); }
        else { sh.setAttribute('stroke', 'transparent'); sh.setAttribute('stroke-width', 14 * k); if (w.t === 'a') sh.setAttribute('fill', 'transparent'); sh.setAttribute('style', 'cursor:pointer;pointer-events:' + (w.t === 'a' ? 'all' : 'stroke')); sh.addEventListener('click', () => { if (!moved) mapPick(i); }); }
        msvg.append(sh);
      });
    });
    cur.places.forEach((p, i) => {
      if (p[3] === 'w') return;
      const sel = routeOn ? rset.has(p[0]) : (i === selA || i === selB);
      const rr = (sel ? 4.5 : 2.8) * k, fillc = sel ? '#c62828' : 'rgba(30,90,160,.7)';
      if (p[3] === 'g') msvg.append(svgEl('polygon', { points: (p[1]) + ',' + (p[2] - rr * 1.3) + ' ' + (p[1] - rr * 1.2) + ',' + (p[2] + rr * .8) + ' ' + (p[1] + rr * 1.2) + ',' + (p[2] + rr * .8), fill: fillc, stroke: '#fff', 'stroke-width': 1 * k, 'pointer-events': 'none' }));   // góry i wzgórza: trójkąt
      else msvg.append(svgEl('circle', { cx: p[1], cy: p[2], r: (sel ? 4.5 : 2.4) * k, fill: fillc, stroke: '#fff', 'stroke-width': 1 * k, 'pointer-events': 'none' }));
      if (sel) { const t = svgEl('text', { x: p[1] + 6 * k, y: p[2] - 5 * k, 'font-size': 11 * k, 'font-weight': 700, fill: '#7a1010', stroke: '#fff', 'stroke-width': 3 * k, 'paint-order': 'stroke', 'pointer-events': 'none' }); t.textContent = p[0]; msvg.append(t); }
      const hit = svgEl('circle', { cx: p[1], cy: p[2], r: 7 * k, fill: 'transparent', style: 'cursor:pointer;pointer-events:all' });
      hit.addEventListener('click', () => { if (!moved) mapPick(i); });
      msvg.append(hit);
    });
    if (routeOn) { const cnt = {}; route.forEach((n, i) => { const p = rPt(n), c = cnt[n] = (cnt[n] || 0) + 1, x = p[1] - (c - 1) * 9 * k, y = p[2] - 9 * k; msvg.append(svgEl('circle', { cx: x, cy: y, r: 7.5 * k, fill: '#c62828', stroke: '#fff', 'stroke-width': 1.2 * k, 'pointer-events': 'none' })); const t = svgEl('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 9.5 * k, 'font-weight': 700, fill: '#fff', 'pointer-events': 'none' }); t.textContent = i + 1; msvg.append(t); }); }
  }
  function mapApply() { minner.style.transform = 'translate(' + V.x + 'px,' + V.y + 'px) scale(' + V.s + ')'; mapDraw(); }
  function mapFit() { const W = mview.clientWidth, H = mview.clientHeight, v = cur.view || [0, 0, cur.w, cur.h], bw = v[2] - v[0], bh = v[3] - v[1]; minS = Math.min(W / cur.w, H / cur.h); V.s = Math.min(W / bw, H / bh); V.x = (W - bw * V.s) / 2 - v[0] * V.s; V.y = (H - bh * V.s) / 2 - v[1] * V.s; mapApply(); }
  function mapZoomTo(ns, cx, cy) { ns = Math.min(10, Math.max(minS * 0.8, ns)); V.x = cx - (cx - V.x) * ns / V.s; V.y = cy - (cy - V.y) * ns / V.s; V.s = ns; mapApply(); }
  function mapFocus() {   // po wyborze dwóch miejsc kadrujemy je na ekranie
    if (routeOn || selA < 0 || selB < 0) return;
    const P = mapPair(), a = [0, P.A[0], P.A[1]], b = [0, P.B[0], P.B[1]], W = mview.clientWidth, H = mview.clientHeight, pad = 90;
    const bw = Math.abs(a[1] - b[1]) + 1, bh = Math.abs(a[2] - b[2]) + 1;
    V.s = Math.min(3.5, Math.max(minS * 0.8, Math.min((W - pad) / bw, (H - pad) / bh)));
    V.x = W / 2 - (a[1] + b[1]) / 2 * V.s; V.y = H / 2 - (a[2] + b[2]) / 2 * V.s; mapApply();
  }
  const resolve = () => { selA = nameA && cur.by.has(nameA) ? cur.by.get(nameA) : -1; selB = nameB && cur.by.has(nameB) ? cur.by.get(nameB) : -1; };
  const syncIn = () => { inA.value = nameA || ''; inB.value = nameB || ''; inR.value = ''; };
  const mapSetup = () => {   // obraz i warstwa SVG dopasowane do wybranej mapy
    const img = $('map-img'); if (!img.onerror) img.onerror = () => { if (!img.dataset.retry) { img.dataset.retry = '1'; setTimeout(() => { img.src = cur.src + (cur.src.includes('?') ? '&' : '?') + 'r=' + Date.now(); }, 800); } }; if (img.getAttribute('src') !== cur.src) { img.dataset.retry = ''; img.src = cur.src; }
    [img, msvg].forEach(el => { el.style.width = cur.w + 'px'; el.style.height = cur.h + 'px'; }); msvg.setAttribute('viewBox', '0 0 ' + cur.w + ' ' + cur.h);
    $('map-h').textContent = cur.code + ' · ' + cur.title; srcLink($('map-src'), cur.code);
  };
  const refresh = () => { resolve(); syncIn(); mapRes(); mapDraw(); mapFocus(); };
  function mapPick(i) {
    const n = cur.places[i][0];
    if (routeOn) { routeAdd(n); return; }
    if (!nameA || (nameA && nameB)) { nameA = n; nameB = null; } else if (n !== nameA) nameB = n; else return;
    refresh();
  }
  function switchMap(m) { cur = m; mapSetup(); resolve(); syncIn(); routeKeep(); mapRes(); requestAnimationFrame(() => { mapFit(); mapFocus(); }); }
  function makeCombo(inp, which) {   // pole tekstowe z podpowiedziami (jak wyszukiwarka na osi)
    const list = $(inp.id + '-l'); let opts = [], act = 0;
    const close = () => { list.hidden = true; inp.setAttribute('aria-expanded', 'false'); };
    const mine = () => which === 'a' ? nameA : which === 'b' ? nameB : null;
    const render = () => {
      list.textContent = '';
      if (!opts.length) { const n = document.createElement('div'); n.className = 'mno'; n.textContent = T('no_results'); list.append(n); }
      opts.forEach((n, k) => {
        const o = document.createElement('div'); o.className = 'mo' + (k === act ? ' act' : '') + (cur.by.has(n) ? '' : ' off'); o.dataset.n = n; o.setAttribute('role', 'option'); o.textContent = n;
        if (!onlyHere && which !== 'r') { const t = document.createElement('span'); t.className = 'mt'; t.textContent = ALL.get(n).map(m => m.code + (m.view ? '+' : '')).filter((v, i, ar) => ar.indexOf(v) === i).join(' · '); o.append(t); }
        list.append(o);
      });
      list.hidden = false; inp.setAttribute('aria-expanded', 'true');
      const ac = list.querySelector('.act'); if (ac) ac.scrollIntoView({ block: 'nearest' });
    };
    const pool = () => which === 'r' ? cur.places.filter(p => p[3] !== 'w').map(p => p[0]) : onlyHere ? cur.places.map(p => p[0]) : [...ALL.keys()];
    const filter = (all) => {
      const q = all ? '' : norm(inp.value).trim(), toks = q.split(/\s+/).filter(Boolean);
      opts = pool().map(n => ({ n, k: norm(n) })).filter(x => toks.every(t => x.k.includes(t)))
        .sort((x, y) => (y.k.startsWith(q) - x.k.startsWith(q)) || ((cur.by.has(y.n)) - (cur.by.has(x.n))) || x.k.localeCompare(y.k, 'pl')).map(x => x.n);
      act = 0; render();
    };
    const choose = (n) => { if (which === 'r') { close(); inp.value = ''; routeAdd(n, true); return; } if (which === 'a') nameA = n; else nameB = n; close(); refresh(); };
    const settle = () => {   // po wyjściu z pola: dokładna nazwa zostaje wybrana, reszta wraca do poprzedniego wyboru
      const q = norm(inp.value).trim();
      if (which === 'r') { const ex = q && pool().find(n => norm(n) === q); if (ex) choose(ex); else inp.value = ''; return; }
      if (!q) { if (mine()) { if (which === 'a') nameA = null; else nameB = null; refresh(); } syncIn(); return; }
      const ex = pool().find(n => norm(n) === q);
      if (ex && ex !== mine()) choose(ex); else syncIn();
    };
    inp.addEventListener('focus', () => { inp.select(); filter(true); });
    inp.addEventListener('input', () => filter(false));
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (list.hidden) { filter(!inp.value.trim()); return; } if (!opts.length) return;
        act = (act + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length; render();
      } else if (e.key === 'Enter') { e.preventDefault(); if (!list.hidden && opts.length) choose(opts[act]); else settle(); }
      else if (e.key === 'Escape') { if (!list.hidden) { e.stopPropagation(); close(); syncIn(); } }
    });
    list.addEventListener('pointerdown', e => { e.preventDefault(); });   // nie zabieraj fokusu polu
    list.addEventListener('click', e => { const o = e.target.closest('.mo'); if (o) choose(o.dataset.n); });
    inp.addEventListener('blur', () => { close(); settle(); });
  }
  makeCombo(inA, 'a'); makeCombo(inB, 'b'); makeCombo(inR, 'r');
  $('map-only').addEventListener('change', e => { onlyHere = e.target.checked; });
  const routeUi = () => { $('mf-a').hidden = $('mf-b').hidden = routeOn; $('mf-r').hidden = !routeOn; $('mchk-only').hidden = routeOn; $('map-route').checked = routeOn; };
  $('map-route').addEventListener('change', e => {
    routeOn = e.target.checked;
    if (routeOn && !route.length) [nameA, nameB].forEach(n => { if (n && isPt(n)) route.push(n); });
    routeUi(); mapRes(); mapDraw(); if (!routeOn) { resolve(); syncIn(); mapRes(); mapFocus(); }
  });
  const routeKeep = () => { const before = route.length; route = route.filter(isPt); return before - route.length; };
  const openMap = (m) => {   // wybór (nazwy) zostaje zachowany między mapami
    cur = m; mapSetup(); resolve(); syncIn(); const dropped = routeKeep(); mapRes(); if (dropped) { const s = document.createElement('small'); s.textContent = T('route_drop').replace('{n}', dropped); mres.prepend(s); }
    ex.hidden = true; mp.hidden = false; requestAnimationFrame(() => { mapFit(); mapFocus(); });
  };
  const closeMap = () => { nameA = nameB = null; selA = selB = -1; route = []; routeOn = false; routeUi(); syncIn(); mp.hidden = true; xTab('maps'); ex.hidden = false; };
  $('map-x').onclick = closeMap; mp.addEventListener('click', e => { if (e.target === mp) closeMap(); });
  $('map-zi').onclick = () => mapZoomTo(V.s * 1.4, mview.clientWidth / 2, mview.clientHeight / 2);
  $('map-zo').onclick = () => mapZoomTo(V.s / 1.4, mview.clientWidth / 2, mview.clientHeight / 2);
  $('map-fit').onclick = mapFit;
  window.addEventListener('resize', () => { if (!mp.hidden) mapFit(); });
  mview.addEventListener('wheel', e => { e.preventDefault(); const r = mview.getBoundingClientRect(); mapZoomTo(V.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const ptr = new Map(); let drag = null, pinch = null;
  mview.addEventListener('pointerdown', e => {
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 1) { drag = { x: e.clientX, y: e.clientY, vx: V.x, vy: V.y }; moved = false; }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: V.s }; moved = true; }
  });
  mview.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 2 && pinch) {
      const [a, b] = [...ptr.values()], r = mview.getBoundingClientRect();
      mapZoomTo(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
    } else if (ptr.size === 1 && drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) > 4) { moved = true; try { mview.setPointerCapture(e.pointerId); } catch (x) {} }
      if (moved) { V.x = drag.vx + dx; V.y = drag.vy + dy; mapApply(); }
    }
  });
  const pUp = e => { ptr.delete(e.pointerId); pinch = null; if (ptr.size === 1) { const p = [...ptr.values()][0]; drag = { x: p.x, y: p.y, vx: V.x, vy: V.y }; } else drag = null; };
  mview.addEventListener('pointerup', pUp); mview.addEventListener('pointercancel', pUp);
  MAPS.forEach(m => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'xitem';
    const d = document.createElement('span'), t1 = document.createElement('b'), sm = document.createElement('small');
    t1.textContent = m.code + ' · ' + m.title; sm.textContent = m.places.length + ' ' + T('map_places'); d.append(t1, sm); b.append(d);
    b.onclick = () => openMap(m); $('x-maps').append(b);
  });

  // ---- grafiki z dodatku B: Miary, pieniądze i czas ----

  // kalkulator miar (B14-A): [nazwa, współczynnik, jednostka wyniku]
  const UNITS_A = [
    ['calc_g1', [['kor', 220, 'l'], ['bat', 22, 'l'], ['hin', 3.67, 'l'], ['log', 0.31, 'l']]],
    ['calc_g2', [['chomer', 220, 'l'], ['efa', 22, 'l'], ['sea', 7.33, 'l'], ['omer', 2.2, 'l'], ['kab', 1.22, 'l'], ['kwarta', 1.08, 'l']]],
    ['calc_g3', [['grubość palca', 1.85, 'cm'], ['szerokość dłoni', 7.4, 'cm'], ['piędź', 22.2, 'cm'], ['krótki łokieć', 38, 'cm'], ['łokieć', 44.5, 'cm'], ['długi łokieć', 51.8, 'cm'], ['sążeń', 1.8, 'm'], ['trzcina', 2.67, 'm'], ['długa trzcina', 3.11, 'm'], ['stadium', 185, 'm'], ['mila rzymska', 1479.5, 'm']]]];
  const UNITS_B = [
    ['calc_g4', [['gera', 0.57, 'g'], ['beka', 5.7, 'g'], ['fim', 7.8, 'g'], ['sykl', 11.4, 'g'], ['darejek (moneta perska)', 8.4, 'g'], ['mina hebrajska', 570, 'g'], ['talent hebrajski', 34.2, 'kg']]],
    ['calc_g5', [['drachma', 3.4, 'g'], ['didrachma', 6.8, 'g'], ['denar', 3.85, 'g'], ['tetradrachma (stater)', 13.6, 'g'], ['funt (rzymski)', 327, 'g'], ['mina grecka', 340, 'g'], ['talent grecki', 20.4, 'kg']]]];
  let UNITS = UNITS_A;
  const cn = $('pic-n'), cu = $('pic-u'), cl = $('pic-ul'), cr = $('pic-res'); let cval = '';
  const setUnit = v => { cval = v; $('pic-uv').textContent = v || T('calc_pick'); cl.querySelectorAll('.po').forEach(o => o.classList.toggle('on', o.dataset.v === v)); calcRun(); };
  const cOpen = o => { cl.hidden = !o; cu.setAttribute('aria-expanded', o); if (o) { const s = cl.querySelector('.po.on'); if (s) s.scrollIntoView({ block: 'nearest' }); } };
  const calcInit = () => {
    cl.textContent = '';
    const mk = (v, t) => { const d = document.createElement('div'); d.className = 'po'; d.dataset.v = v; d.setAttribute('role', 'option'); d.textContent = t; d.onclick = () => { setUnit(v); cOpen(false); }; return d; };
    cl.append(mk('', T('calc_pick')));
    UNITS.forEach(([g, list]) => { const h = document.createElement('div'); h.className = 'pg'; h.textContent = T(g); cl.append(h); list.forEach(u => cl.append(mk(u[0], u[0]))); });
    cOpen(false); setUnit('');
  };
  cu.addEventListener('click', () => cOpen(cl.hidden));
  document.addEventListener('pointerdown', e => { if (!cl.hidden && !e.target.closest('.pcsel')) cOpen(false); });
  cu.addEventListener('keydown', e => { if (e.key === 'Escape' && !cl.hidden) { e.stopPropagation(); cOpen(false); } });
  // wartość metalu (tylko B14-B): ceny z data/ceny-metali.json, odświeżanego codziennie przez GitHub Actions
  let grams = null, metal = '', PRICES = null;
  const mv = $('pic-val'), mbox = $('pic-metal');
  const loadPrices = () => { if (PRICES) return; PRICES = {}; fetch('data/ceny-metali.json?d=' + new Date().toISOString().slice(0, 10)).then(r => r.json()).then(j => { PRICES = j; metalRun(); }).catch(() => { PRICES = {}; }); };
  const metalRun = () => {
    mv.textContent = ''; if (mbox.hidden || !metal || grams == null) return;
    const p = PRICES && PRICES[metal];
    if (!p) { mv.append(document.createTextNode(T('val_none'))); return; }
    const b = document.createElement('b'); b.textContent = '';
    const val = grams * p.pln_g; b.textContent = val.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł';
    const sm = document.createElement('small'); sm.textContent = p.pln_g.toLocaleString('pl-PL', { maximumFractionDigits: p.pln_g < 1 ? 4 : 2 }) + ' zł/g · ' + T('val_src') + ' ' + p.data.split('-').reverse().join('.') + ' (' + p.zrodlo + '). ' + T('val_note');
    mv.append(b, sm);
  };
  mbox.querySelectorAll('button').forEach(bt => bt.addEventListener('click', () => { metal = bt.dataset.m; mbox.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === bt)); metalRun(); }));
  const fmt = v => { const r = Math.round(v * 1000) / 1000; return r.toLocaleString('pl-PL', { maximumFractionDigits: r < 1 ? 3 : 2 }); };
  const calcRun = () => {
    cr.textContent = ''; grams = null; metalRun(); const s = cn.value.replace(',', '.'); const n = parseFloat(s), u = UNITS.flatMap(g => g[1]).find(x => x[0] === cval);
    if (!u || !s || isNaN(n)) return;
    const b = document.createElement('b'); b.textContent = fmt(n * u[1]) + ' ' + u[2];
    cr.append(document.createTextNode(fmt(n) + ' × ' + u[0] + ' = '), b); grams = u[2] === 'kg' ? n * u[1] * 1000 : u[2] === 'g' ? n * u[1] : null; metalRun();
  };
  cn.addEventListener('input', () => {
    let v = cn.value.replace(/[^0-9.,]/g, ''); const m = v.match(/^(\d*)([.,]?)(\d?)/); v = m ? m[1] + m[2] + m[3] : ''; if (v !== cn.value) cn.value = v; calcRun();
  });
  const SRC_B = 'https://www.jw.org/pl/biblioteka/biblia/biblia-wydanie-do-studium/dodatek-b/';
  const SRC = { B2: 'mapa-rodzaju-patriarchowie', B3: 'mapa-wyjscie-izraelitow-z-egiptu', B4: 'mapa-podboj-ziemi-obiecanej', B6: 'mapa-podzial-ziemi-obiecanej', B7: 'mapa-krolestwo-dawida-i-salomona', B10: 'mapa-izrael-w-czasach-jezusa', B13: 'rozwoj-chrystianizmu-mapa', 'B14-A': 'miary-w-czasach-biblijnych', 'B14-B': 'pieniadze-i-wagi-w-biblii', B15: 'kalendarz-hebrajski-w-czasach-biblijnych' };
  const srcLink = (el, code) => { el.hidden = !SRC[code]; if (SRC[code]) el.href = SRC_B + SRC[code] + '/'; };
  window.__T4L_MAPS = MAPS; window.__T4L_MAPSRC = code => SRC[code] ? SRC_B + SRC[code] + '/' : '';
  const PICS = [['B14-A', 'Handel', 'https://cms-imgp.jw-cdn.org/img/p/1001070235/P/wpub/1001070235_P_sub.svg', 1800, 1300], ['B14-B', 'Pieniądze i wagi', 'https://cms-imgp.jw-cdn.org/img/p/1001070236/P/wpub/1001070236_P_sub.svg', 1800, 1300], ['B15', 'Kalendarz hebrajski', 'https://cms-imgp.jw-cdn.org/img/p/1001070237/P/wpub/1001070237_P_sub.svg', 1200, 1733]];
  const pc = $('pic'), pv = $('pic-view'), pin = $('pic-inner'), pim = $('pic-img'); let PV = { s: 1, x: 0, y: 0 }, pmin = 0.2, pcur = null;
  const pApply = () => { pin.style.transform = 'translate(' + PV.x + 'px,' + PV.y + 'px) scale(' + PV.s + ')'; };
  const pFit = () => { if (!pcur) return; const W = pv.clientWidth, H = pv.clientHeight; PV.s = pmin = Math.min(W / pcur[3], H / pcur[4]); PV.x = (W - pcur[3] * PV.s) / 2; PV.y = (H - pcur[4] * PV.s) / 2; pApply(); };
  const pZoom = (s, cx, cy) => { s = Math.max(pmin, Math.min(5, s)); PV.x = cx - (cx - PV.x) * s / PV.s; PV.y = cy - (cy - PV.y) * s / PV.s; PV.s = s; pApply(); };
  const openPic = p => { pcur = p; $('pic-calc').hidden = p[0] !== 'B14-A' && p[0] !== 'B14-B'; if (!$('pic-calc').hidden) { UNITS = p[0] === 'B14-A' ? UNITS_A : UNITS_B; mbox.hidden = p[0] !== 'B14-B'; if (!mbox.hidden) loadPrices(); calcInit(); cn.value = ''; calcRun(); } $('pic-h').textContent = p[0] + ' · ' + p[1]; srcLink($('pic-src'), p[0]); pim.style.width = p[3] + 'px'; pim.style.height = p[4] + 'px'; pim.src = p[2]; ex.hidden = true; pc.hidden = false; requestAnimationFrame(pFit); };
  const closePic = () => { pc.hidden = true; xTab('misc'); ex.hidden = false; };
  $('pic-x').onclick = closePic; pc.addEventListener('click', e => { if (e.target === pc) closePic(); });
  $('pic-zi').onclick = () => pZoom(PV.s * 1.4, pv.clientWidth / 2, pv.clientHeight / 2);
  $('pic-zo').onclick = () => pZoom(PV.s / 1.4, pv.clientWidth / 2, pv.clientHeight / 2);
  $('pic-fit').onclick = pFit; window.addEventListener('resize', () => { if (!pc.hidden) pFit(); });
  pv.addEventListener('wheel', e => { e.preventDefault(); const r = pv.getBoundingClientRect(); pZoom(PV.s * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  const pp = new Map(); let pd = null, pn = null;
  pv.addEventListener('pointerdown', e => { pp.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pp.size === 1) pd = { x: e.clientX, y: e.clientY, vx: PV.x, vy: PV.y }; else if (pp.size === 2) { const [a, b] = [...pp.values()]; pn = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: PV.s }; } });
  pv.addEventListener('pointermove', e => {
    if (!pp.has(e.pointerId)) return; pp.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pp.size === 2 && pn) { const [a, b] = [...pp.values()], r = pv.getBoundingClientRect(); pZoom(pn.s * Math.hypot(a.x - b.x, a.y - b.y) / pn.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
    else if (pp.size === 1 && pd) { PV.x = pd.vx + e.clientX - pd.x; PV.y = pd.vy + e.clientY - pd.y; pApply(); }
  });
  const ppUp = e => { pp.delete(e.pointerId); pn = null; if (pp.size === 1) { const p = [...pp.values()][0]; pd = { x: p.x, y: p.y, vx: PV.x, vy: PV.y }; } else pd = null; };
  pv.addEventListener('pointerup', ppUp); pv.addEventListener('pointercancel', ppUp);
  PICS.forEach(p => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'xitem';
    const d = document.createElement('span'), t1 = document.createElement('b'), sm = document.createElement('small');
    t1.textContent = p[0] + ' · ' + p[1]; sm.textContent = T('x_pic_s'); d.append(t1, sm); b.append(d);
    b.onclick = () => openPic(p); $('x-misc').append(b);
  });

}

// ---- start ----
document.title = CONFIG.title;
$('title').innerHTML = 'Time<b>4</b>line';
new ResizeObserver(() => { W = stage.clientWidth || 1; H = stage.clientHeight || 1; drawMinimap(); render(); }).observe(stage);
