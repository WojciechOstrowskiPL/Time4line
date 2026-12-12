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
let W = 1, H = 1, axisShift = 0;   // axisShift: tymczasowe przesunięcie osi w górę (trasa tematyczna na telefonie)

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
function animateTo(s, e, dur = 500, free = false) {
  stopAnim();
  if (free) { const w = Math.min(Math.max(e - s, MIN_SPAN), MAX_SPAN), c = (s + e) / 2; [s, e] = [c - w / 2, c + w / 2]; } else [s, e] = clampView(s, e);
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
  const axisY = Math.max(60, Math.round(H * CONFIG.axisPos) - axisShift);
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
  for (const cat of clusterCats) {
    const groups = []; let grp = null;
    for (const it of clusterPts) {
      if (it.cat !== cat) continue;
      const vis = !hiddenCats.has(it.cat) && it.level <= lvl, x = vis ? X(it.t) : 0;
      if (!(vis && x > -it.w && x < W + 2)) { setOn(it.card, false); setOn(it.stem, false); setOn(it.dot, false); continue; }
      if (grp && x - 1 < grp.right + 6) { grp.items.push(it); grp.right = grp.x - 1 + CLUSTER_W; }
      else { grp = { items: [it], x, right: x - 1 + it.w }; groups.push(grp); }
    }
    if (!groups.length) continue;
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
stage.addEventListener('pointerdown', e => {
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
  if (el) openPanel(items[+el.dataset.i]); else closePanel();
});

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
  if (!$('extra').hidden || !$('gen').hidden) return;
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
  linkifyVerses(it.desc || '', panel.querySelector('p'));
  const meta = panel.querySelector('.pmeta'); meta.textContent = '';
  for (const [key, label] of (it.catInfo.fields || [])) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; dd.textContent = it[key] || '–'; meta.append(dt, dd);
  }
  panel.hidden = false;
  tourSync(it); updateRel();
}
function closePanel() { if (selected) selected.selEl.classList.remove('sel'); selected = null; panel.hidden = true; panel.style.maxHeight = ''; clearRel(); if (axisShift) { axisShift = 0; schedule(); } }
$('pclose').onclick = closePanel;
$('pflag').onclick = () => { if (selected) window.dispatchEvent(new CustomEvent('t4l-report-item', { detail: { cat: selected.cat, catLabel: selected.catInfo.label, color: selected.color, title: selected.title } })); };
$('pzoom').onclick = () => {
  const it = selected; if (!it) return;
  if (it.isBar) { const pad = (it.e - it.s) * 0.2 + MIN_SPAN; animateTo(it.s - pad, it.e + pad, 650); }
  else { const w = FULL_SPAN / Math.pow(CONFIG.levelFactor, it.level - 1) / 2.5; animateTo(it.t - w / 2, it.t + w / 2, 650); }
};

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
function endTour() { tour = null; ptour.hidden = true; panel.style.maxHeight = ''; if (axisShift) { axisShift = 0; render(); } }
function tourShow() {
  const it = tour.steps[tour.i];
  axisShift = 0; panel.style.maxHeight = '';
  if (hiddenCats.has(it.cat)) legendBtns[it.cat].click();
  closePop(); openPanel(it);
  const a = tour.steps[tour.i - 1], b = tour.steps[tour.i + 1], mid = (startOf(it) + endOf(it)) / 2;
  const near = Math.max(a ? Math.abs(mid - startOf(a)) : 0, b ? Math.abs(startOf(b) - mid) : 0);
  // widoczny obszar osi = bez panelu opisu (na komputerze panel zasłania prawą stronę)
  const mob = matchMedia('(max-width:640px)').matches;
  const f = mob ? 1 : Math.max(0.4, (W - panel.offsetWidth - 40) / W);
  const vs = Math.min(FULL_SPAN * f, Math.max(20 * DAY, (endOf(it) - startOf(it)) * 1.5, near * 2.4));
  const s = mid - vs / 2;
  animateTo(s, s + vs / f, 650, true);   // bez ograniczenia środka widoku – punkt przy końcu osi też ma stanąć poza panelem
  if (mob) setTimeout(() => tourFit(it), 720);
}
/* telefon: panel opisu zasłania dół ekranu – w razie potrzeby przesuwamy oś w górę, by pasek/punkt był w całości widoczny */
function tourFit(it) {
  if (!tour || tour.steps[tour.i] !== it || panel.hidden) return;
  const el = it.isBar ? it.bar : it.dot, sr = stage.getBoundingClientRect();
  const bottom = () => el.getBoundingClientRect().bottom - sr.top;
  const limit = () => panel.getBoundingClientRect().top - sr.top - 10;
  if (bottom() > limit()) { axisShift = Math.min(bottom() - limit(), Math.round(H * CONFIG.axisPos) - 60); render(); }
  // nadal zasłonięte (pasek w głębokim rzędzie): zmniejszamy wysokość panelu (opis się przewija)
  if (bottom() > limit()) panel.style.maxHeight = Math.max(110, H - 12 - (bottom() + 10)) + 'px';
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
  const xTab = name => { ex.querySelectorAll('[data-xtab]').forEach(b => b.setAttribute('aria-selected', b.dataset.xtab === name)); $('x-topics').hidden = name !== 'topics'; $('x-routes').hidden = name !== 'routes'; };
  ex.querySelectorAll('[data-xtab]').forEach(b => b.addEventListener('click', () => xTab(b.dataset.xtab)));
  const openX = () => { ex.hidden = false; (($('x-topics').hidden ? $('x-routes') : $('x-topics')).querySelector('button') || $('extra-close')).focus(); };
  const closeX = () => { ex.hidden = true; $('extraBtn').focus(); };
  const openGen = () => { ex.hidden = true; gen.hidden = false; if (!fr.getAttribute('src')) fr.src = fr.dataset.src; else syncGen(); $('gen-close').focus(); };
  const closeGen = () => { gen.hidden = true; xTab('topics'); ex.hidden = false; $('x-gen').focus(); };
  fr.addEventListener('load', syncGen);
  $('theme').addEventListener('click', () => setTimeout(syncGen, 0));
  $('extraBtn').onclick = openX; $('extra-close').onclick = closeX; $('x-gen').onclick = openGen; $('gen-close').onclick = closeGen;
  ex.addEventListener('click', e => { if (e.target === ex) closeX(); });
  gen.addEventListener('click', e => { if (e.target === gen) closeGen(); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!gen.hidden) closeGen(); else if (!ex.hidden) closeX(); });
}

// ---- start ----
document.title = CONFIG.title;
$('title').innerHTML = 'Time<b>4</b>line';
new ResizeObserver(() => { W = stage.clientWidth || 1; H = stage.clientHeight || 1; drawMinimap(); render(); }).observe(stage);
