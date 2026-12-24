import { firebaseConfig, REGION } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, reauthenticateWithCredential, EmailAuthProvider }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const functions = getFunctions(app, REGION);
const $ = id => document.getElementById(id);
const t = (k, v) => window.I18N.t(k, v);
const forms = ['f-login', 'f-request', 'f-setpw', 'f-loading'];
let appStarted = false, isAdmin = false, curTab = 'pass';

const show = id => forms.forEach(f => { $(f).hidden = f !== id; });
const say = (form, text, kind) => { const m = form.querySelector('.msg'); m.textContent = text || ''; m.className = 'msg' + (kind ? ' ' + kind : ''); };
const busy = (form, on) => form.querySelectorAll('button').forEach(b => { b.disabled = on; });

function policyProblem(p) {
  if (p.length < 8) return t('pw_min');
  if (!/[A-Z]/.test(p)) return t('pw_upper');
  if (!/[a-z]/.test(p)) return t('pw_lower');
  if (!/[0-9]/.test(p)) return t('pw_digit');
  return '';
}
function authError(e) {
  const c = e && e.code || '';
  if (c === 'auth/too-many-requests') return t('e_attempts');
  if (c === 'auth/user-disabled') return t('e_disabled');
  if (c === 'auth/network-request-failed') return t('e_network');
  if (c.startsWith('auth/')) return t('e_creds');
  return fnError(e);
}
function fnError(e) {
  const m = e && e.message ? String(e.message) : '';
  if (e && e.code && String(e.code).startsWith('functions/') && m && m !== 'internal' && !/^[a-z-]+$/.test(m)) return window.I18N.srv(m);
  return t('e_generic');
}
const callFn = async (name, data) => (await httpsCallable(functions, name)(data || {})).data;

/* nawigacja między ekranami */
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show('f-' + b.dataset.go)));

/* logowanie */
$('f-login').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget; say(f, ''); busy(f, true);
  try { await signInWithEmailAndPassword(auth, $('l-email').value.trim(), $('l-pass').value); await route(true); }
  catch (e) { say(f, authError(e), 'err'); }
  busy(f, false);
});

/* prośba o dostęp */
$('f-request').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget; say(f, ''); busy(f, true);
  try { await callFn('requestAccess', { email: $('r-email').value.trim() }); say(f, t('req_sent'), 'ok'); }
  catch (e) { say(f, fnError(e), 'err'); }
  busy(f, false);
});

/* pierwsze logowanie – ustawienie hasła */
$('f-setpw').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget, p1 = $('s-p1').value, p2 = $('s-p2').value;
  const bad = policyProblem(p1) || (p1 !== p2 ? t('pw_mismatch') : '');
  if (bad) return say(f, bad, 'err');
  say(f, ''); busy(f, true);
  try {
    const email = auth.currentUser.email;
    await callFn('completeFirstLogin', { newPassword: p1 });
    await signOut(auth);
    await signInWithEmailAndPassword(auth, email, p1);
    await route(true);
  } catch (e) { say(f, fnError(e), 'err'); }
  busy(f, false);
});

/* po zalogowaniu: ustawienie hasła albo wejście do aplikacji */
let whoEmail = '';
const showWho = () => { $('st-who').textContent = whoEmail ? t('signed_in', { email: whoEmail }) : ''; };
/* pamięć podręczna danych osi (tylko na tym urządzeniu, kasowana przy wylogowaniu) – dzięki niej oś otwiera się od razu */
const CK = 't4l_tl';
const readCache = uid => { try { const c = JSON.parse(localStorage.getItem(CK)); return c && c.uid === uid ? c.data : null; } catch (e) { return null; } };
const writeCache = (uid, data) => { try { localStorage.setItem(CK, JSON.stringify({ uid, data })); } catch (e) {} };
const dropCache = () => { try { localStorage.removeItem(CK); } catch (e) {} };
async function route(fresh) {
  const user = auth.currentUser;
  if (!user) return show('f-login');
  window.__T4L_UID = user.uid;
  const tok = await user.getIdTokenResult(!!fresh);
  if (tok.claims.mustChangePassword) return show('f-setpw');
  let data = fresh ? null : readCache(user.uid);
  if (data) { // od razu pokazujemy zapamiętane dane, a świeże pobieramy w tle (będą użyte przy następnym otwarciu)
    callFn('getTimeline').then(r => writeCache(user.uid, r.data)).catch(e => {
      const c = e && e.code;
      if (c === 'functions/permission-denied' || c === 'functions/unauthenticated' || c === 'functions/failed-precondition') { dropCache(); signOut(auth).then(() => location.reload()); }
    });
  } else {
    show('f-loading');
    try { data = (await callFn('getTimeline')).data; writeCache(user.uid, data); }
    catch (e) { show('f-login'); say($('f-login'), fnError(e), 'err'); return; }
  }
  window.__TIMELINE__ = data;
  isAdmin = tok.claims.admin === true;
  $('auth').hidden = true; $('app').hidden = false;
  whoEmail = user.email; showWho();
  document.querySelectorAll('[data-admin]').forEach(b => { b.hidden = !isAdmin; });
  if (!appStarted) { appStarted = true; const s = document.createElement('script'); s.src = 'app.js?v=77'; document.body.appendChild(s); }
}
onAuthStateChanged(auth, () => {}); // utrzymanie sesji
// ostatnia aktywność: raz na 3 min przy ruchu myszy/dotyku/klawiszy, gdy karta jest widoczna
{ let lastPing = 0;
  const ping = () => { const n = Date.now(); if (!auth.currentUser || document.hidden || n - lastPing < 180000 || $('app').hidden) return; lastPing = n; callFn('touch').catch(() => { lastPing = 0; }); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, ping, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ping(); }); }
auth.authStateReady().then(route);

/* ustawienia */
const modal = $('settings');
$('settingsBtn').addEventListener('click', () => { modal.hidden = false; openTab('pass'); });
$('st-close').addEventListener('click', () => { modal.hidden = true; });
$('st-x').addEventListener('click', () => { modal.hidden = true; });
modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
const pwd = $('pwd');
$('st-pw').addEventListener('click', () => { modal.hidden = true; pwd.hidden = false; $('c-old').focus(); });
const pwdOff = () => { pwd.hidden = true; $('t-pass').reset(); say($('t-pass'), ''); };
$('pwd-close').addEventListener('click', pwdOff); $('pwd-x').addEventListener('click', pwdOff);
pwd.addEventListener('click', e => { if (e.target === pwd) pwdOff(); });
$('st-logout').addEventListener('click', async () => { dropCache(); await signOut(auth); location.reload(); });
modal.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => openTab(b.dataset.tab)));

function openTab(name) {
  curTab = name;
  modal.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  modal.querySelectorAll('.tab').forEach(x => { x.hidden = x.id !== 't-' + name; });
}

$('t-pass').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget, old = $('c-old').value, p1 = $('c-p1').value, p2 = $('c-p2').value;
  const bad = policyProblem(p1) || (p1 !== p2 ? t('pw_mismatch_new') : '');
  if (bad) return say(f, bad, 'err');
  say(f, ''); busy(f, true);
  try {
    const user = auth.currentUser;
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, old));
    await user.getIdToken(true);
    await callFn('changePassword', { newPassword: p1 });
    await signOut(auth);
    await signInWithEmailAndPassword(auth, user.email, p1);
    f.reset(); say(f, t('pw_changed'), 'ok');
  } catch (e) { say(f, e && (e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password') ? t('pw_wrong_cur') : authError(e), 'err'); }
  busy(f, false);
});

/* panel administratora */
const locale = () => (window.I18N.lang === 'pl' ? 'pl-PL' : 'en-GB');
const fmt = ms => ms ? new Date(ms).toLocaleString(locale()) : '';
function rowEl(main, sub, buttons) {
  const r = document.createElement('div'); r.className = 'row';
  const d = document.createElement('div'); const em = document.createElement('span'); em.className = 'em'; em.textContent = main; d.append(em);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; d.append(s); }
  const b = document.createElement('div'); buttons.forEach(x => b.append(x));
  r.append(d, b); return r;
}
function btn(label, cls, fn) { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', async () => { b.disabled = true; try { await fn(); } catch (e) { alert(fnError(e)); } b.disabled = false; }); return b; }

async function loadRequests() {
  const box = $('a-req'); box.textContent = t('loading');
  try {
    const { requests } = await callFn('listRequests');
    box.textContent = '';
    if (!requests.length) box.textContent = t('no_requests');
    requests.forEach(q => {
      const btns = q.status === 'pending'
        ? [btn(t('approve'), 'yes', async () => { await callFn('decideRequest', { email: q.email, approve: true }); loadRequests(); }),
           btn(t('reject'), 'no', async () => { await callFn('decideRequest', { email: q.email, approve: false }); loadRequests(); })]
        : [];
      box.append(rowEl(q.email, t('st_' + q.status) + ' · ' + fmt(q.requestedAt), btns));
    });
  } catch (e) { box.textContent = fnError(e); }
}
async function loadUsers() {
  const box = $('a-users'); box.textContent = t('loading');
  try {
    const { users } = await callFn('listUsers');
    box.textContent = '';
    users.forEach(u => {
      const sub = (u.isAdmin ? t('u_admin') + ' · ' : '') + (u.disabled ? t('u_revoked') : u.firstLoginPending ? t('u_pending') : t('u_active')) + ((u.lastActive || u.lastSignIn) ? ' · ' + t('u_last') + new Date(u.lastActive || u.lastSignIn).toLocaleString(locale()) : '') + (u.createdAt ? ' · ' + t('u_created') + new Date(u.createdAt).toLocaleDateString(locale()) : '');
      const btns = u.isAdmin || u.disabled ? [] : [btn(t('revoke'), 'no', async () => { if (confirm(t('revoke_q', { email: u.email }))) { await callFn('revokeUser', { email: u.email }); loadUsers(); } })];
      box.append(rowEl(u.email, sub, btns));
    });
  } catch (e) { box.textContent = fnError(e); }
}


/* panel administratora (osobne okno otwierane z Ustawień) */
const admModal = $('admin'); let curAdm = 'req';
$('st-admin').addEventListener('click', () => { modal.hidden = true; admModal.hidden = false; openAdminTab(curAdm); });
$('adm-close').addEventListener('click', () => { admModal.hidden = true; });
admModal.addEventListener('click', e => { if (e.target === admModal) admModal.hidden = true; });
admModal.addEventListener('keydown', e => { if (e.key === 'Escape') admModal.hidden = true; });
admModal.querySelectorAll('[data-atab]').forEach(b => b.addEventListener('click', () => openAdminTab(b.dataset.atab)));
function openAdminTab(name) {
  curAdm = name;
  admModal.querySelectorAll('[data-atab]').forEach(b => b.setAttribute('aria-selected', b.dataset.atab === name));
  admModal.querySelectorAll('.atab').forEach(x => { x.hidden = x.id !== 'a-' + name; });
  if (name === 'req') loadRequests();
  if (name === 'users') loadUsers();
  if (name === 'reports') loadReports();
  if (name === 'data') buildData();
}

let repFilter = 'new';
async function loadReports() {
  const box = $('a-reports'); box.textContent = t('loading');
  try {
    const { reports } = await callFn('listReports');
    box.textContent = '';
    const fl = document.createElement('div'); fl.className = 'fl';
    [['new', t('rep_new') + ' (' + reports.filter(r => r.status === 'new').length + ')'], ['all', t('rep_all')]].forEach(([k, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', repFilter === k);
      b.onclick = () => { repFilter = k; loadReports(); }; fl.append(b);
    });
    box.append(fl);
    const list = reports.filter(r => repFilter === 'all' || r.status === 'new');
    if (!list.length) { const p = document.createElement('div'); p.textContent = t('rep_none'); box.append(p); }
    list.forEach(r => {
      const done = r.status === 'done';
      const head = (r.item ? r.categoryLabel + ': ' + r.item : r.categoryLabel);
      const row = rowEl(head, r.comment + '\n— ' + r.email + ' · ' + fmt(r.createdAt) + (done ? ' · ' + t('rep_done') : ''),
        [btn(done ? t('rep_unmark') : t('rep_mark'), done ? '' : 'yes', async () => { await callFn('setReportStatus', { id: r.id, status: done ? 'new' : 'done' }); loadReports(); })]);
      if (done) row.classList.add('done');
      box.append(row);
    });
  } catch (e) { box.textContent = fnError(e); }
}

/* edycja danych: tytuł, opis i daty wybranego punktu/paska (zapis w bazie, nakładany na dane bazowe) */
const norm2 = s => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');
function buildData() {
  const box = $('a-data'); if (box.dataset.built && box.dataset.lang === window.I18N.lang) return;
  box.dataset.built = '1'; box.dataset.lang = window.I18N.lang; box.textContent = '';
  const lab = document.createElement('label'); lab.textContent = t('adm_search');
  const q = document.createElement('input'); q.type = 'search'; q.placeholder = t('adm_search_ph'); q.autocomplete = 'off';
  const hits = document.createElement('div'); hits.className = 'hits'; hits.hidden = true;
  const formBox = document.createElement('div');
  box.append(lab, q, hits, formBox);
  const T = () => window.__TIMELINE__, evs = () => T().EVENTS || [];
  const catLabel = c => ((T().CATEGORIES || {})[c] || {}).label || c;
  const dateOf = ev => ev.date ? ev.date : ev.start + ' → ' + ev.end;
  q.addEventListener('input', () => {
    const k = norm2(q.value).trim(); hits.textContent = '';
    if (!k) { hits.hidden = true; return; }
    const found = evs().filter(ev => norm2(ev.title).includes(k) || norm2(catLabel(ev.cat)).includes(k)).slice(0, 40);
    hits.hidden = false;
    if (!found.length) { hits.textContent = ''; const d = document.createElement('div'); d.className = 'hint'; d.style.padding = '8px'; d.textContent = '—'; hits.append(d); }
    found.forEach(ev => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hit'; b.append(document.createTextNode(ev.title));
      const sm = document.createElement('small'); sm.textContent = catLabel(ev.cat) + ' · ' + dateOf(ev); b.append(sm);
      b.onclick = () => { hits.hidden = true; q.value = ev.title; edit(ev); }; hits.append(b);
    });
  });
  function field(parent, label, el) { const l = document.createElement('label'); l.textContent = label; parent.append(l, el); return el; }
  function edit(ev) {
    formBox.textContent = '';
    const f = document.createElement('form'); f.autocomplete = 'off';
    const h = document.createElement('h3'); h.textContent = catLabel(ev.cat); f.append(h);
    const inp = (v) => { const i = document.createElement('input'); i.type = 'text'; i.value = v || ''; return i; };
    const title = field(f, t('adm_f_title'), inp(ev.title));
    const desc = document.createElement('textarea'); desc.value = ev.desc || ''; desc.style.minHeight = '180px'; desc.maxLength = 6000; field(f, t('adm_f_desc'), desc);
    const hint = document.createElement('div'); hint.className = 'hint'; hint.textContent = '[[Zobacz: nazwa|https://…]] – ' + 'link;  ' + t('adm_date_hint');
    let date, start, end;
    if (ev.date) date = field(f, t('adm_f_date'), inp(ev.date));
    else { const two = document.createElement('div'); two.className = 'two'; f.append(two); const a = document.createElement('div'), b = document.createElement('div'); two.append(a, b); start = field(a, t('adm_f_start'), inp(ev.start)); end = field(b, t('adm_f_end'), inp(ev.end)); }
    const dl = field(f, t('adm_f_label'), inp(ev.dateLabel));
    f.append(hint);
    const row = document.createElement('div'); row.className = 'btnrow';
    const save = document.createElement('button'); save.type = 'submit'; save.className = 'send'; save.textContent = t('adm_save');
    const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = t('adm_reset');
    row.append(reset, save); f.append(row);
    const m = document.createElement('div'); m.className = 'msg'; m.setAttribute('role', 'status'); f.append(m);
    f.addEventListener('submit', async e => {
      e.preventDefault(); say(f, ''); busy(f, true);
      const patch = { title: title.value, desc: desc.value, dateLabel: dl.value };
      if (date) patch.date = date.value; else { patch.start = start.value; patch.end = end.value; }
      try {
        await callFn('saveEdit', { key: ev.k, patch }); dropCache();
        Object.assign(ev, patch); if (!patch.dateLabel) delete ev.dateLabel;
        say(f, t('adm_saved'), 'ok');
      } catch (er) { say(f, fnError(er), 'err'); }
      busy(f, false);
    });
    reset.addEventListener('click', async () => {
      if (!confirm(t('adm_reset_q'))) return;
      busy(f, true);
      try { await callFn('resetEdit', { key: ev.k }); dropCache(); say(f, t('adm_reset_done'), 'ok'); } catch (er) { say(f, fnError(er), 'err'); }
      busy(f, false);
    });
    formBox.append(f); title.focus();
  }
}

/* zgłoszenie błędu / uwagi */
const rpModal = $('report'), rpForm = $('f-report'), rpBtn = $('rp-btn'), rpList = $('rp-list'), rpText = $('rp-text');
const GENERAL = 'general';
let rpCat = '', rpOpts = [], rpAct = -1;

function dotEl(color) { const d = document.createElement('i'); d.className = 'dot'; if (color) d.style.background = color; return d; }
function rpOptions() {
  const cats = (window.__TIMELINE__ && window.__TIMELINE__.CATEGORIES) || {};   // nazwy kategorii zawsze po polsku
  return [...Object.entries(cats).map(([key, c]) => ({ key, label: c.label, color: c.color })),
          { key: GENERAL, label: t('rp_general'), color: 'var(--muted)', sep: true }];
}
function rpRender() {
  rpOpts = rpOptions(); rpList.textContent = '';
  rpOpts.forEach((o, i) => {
    if (o.sep) { const s = document.createElement('li'); s.className = 'dd-sep'; s.setAttribute('role', 'separator'); rpList.append(s); }
    const li = document.createElement('li'); li.className = 'dd-opt'; li.id = 'rp-o' + i; li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', o.key === rpCat); li.dataset.i = i;
    const x = document.createElement('span'); x.textContent = o.label; li.append(dotEl(o.color), x);
    li.addEventListener('mousedown', e => e.preventDefault());
    li.addEventListener('click', () => { rpPick(i); });
    rpList.append(li);
  });
}
function rpShowBtn() {
  rpBtn.textContent = '';
  const o = rpOpts.find(x => x.key === rpCat);
  if (o) { const x = document.createElement('span'); x.textContent = o.label; rpBtn.append(dotEl(o.color), x); }
  else { const x = document.createElement('span'); x.className = 'ph'; x.textContent = t('rp_pick'); rpBtn.append(x); }
}
function rpSetAct(i) {
  rpAct = i;
  rpList.querySelectorAll('.dd-opt').forEach(el => el.classList.toggle('act', +el.dataset.i === i));
  const el = i >= 0 && $('rp-o' + i); if (el) { rpList.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
}
function rpOpen(on) {
  rpList.hidden = !on; rpBtn.setAttribute('aria-expanded', on);
  if (on) { rpSetAct(Math.max(0, rpOpts.findIndex(o => o.key === rpCat))); rpList.focus(); } else rpList.removeAttribute('aria-activedescendant');
}
function rpPick(i) {
  rpCat = rpOpts[i].key; rpRender(); rpShowBtn(); rpOpen(false); rpBtn.focus(); say(rpForm, '');
}
rpBtn.addEventListener('click', () => rpOpen(rpList.hidden));
rpBtn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rpOpen(true); } });
rpList.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); rpSetAct(Math.min(rpOpts.length - 1, rpAct + 1)); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); rpSetAct(Math.max(0, rpAct - 1)); }
  else if (e.key === 'Home') { e.preventDefault(); rpSetAct(0); }
  else if (e.key === 'End') { e.preventDefault(); rpSetAct(rpOpts.length - 1); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (rpAct >= 0) rpPick(rpAct); }
  else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); rpOpen(false); rpBtn.focus(); }
  else if (e.key === 'Tab') rpOpen(false);
});
rpList.addEventListener('blur', () => setTimeout(() => { if (!rpList.hidden && document.activeElement !== rpBtn) rpOpen(false); }, 0));
document.addEventListener('click', e => { if (!rpList.hidden && !$('rp-dd').contains(e.target)) rpOpen(false); });

function rpClose() { rpModal.hidden = true; }
function rpReset() { rpCat = ''; rpText.value = ''; $('rp-n').textContent = '0'; say(rpForm, ''); busy(rpForm, false); rpRender(); rpShowBtn(); rpOpen(false); }
$('st-report').addEventListener('click', () => { rpReset(); rpModal.hidden = false; rpBtn.focus(); });
$('rp-cancel').addEventListener('click', rpClose);
rpModal.addEventListener('click', e => { if (e.target === rpModal) rpClose(); });
rpModal.addEventListener('keydown', e => { if (e.key === 'Escape' && rpList.hidden) { e.stopPropagation(); rpClose(); } });
rpText.addEventListener('input', () => { $('rp-n').textContent = rpText.value.length; if (!rpForm.querySelector('.msg.ok')) say(rpForm, ''); });
rpForm.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const comment = rpText.value.trim();
  if (!rpCat) return say(rpForm, t('rp_need_cat'), 'err');
  if (comment.length < 3) return say(rpForm, t('rp_need_text'), 'err');
  say(rpForm, ''); busy(rpForm, true);
  try {
    await callFn('submitReport', { category: rpCat, comment });
    say(rpForm, t('rp_thanks'), 'ok');
    setTimeout(rpClose, 1400);
  } catch (e) { say(rpForm, fnError(e), 'err'); busy(rpForm, false); }
});

/* zgłoszenie dotyczące konkretnego punktu / paska (z okna opisu) */
const irModal = $('ireport'), irForm = $('f-ireport'), irText = $('ir-text');
let irCur = null;
function irClose() { irModal.hidden = true; }
window.addEventListener('t4l-report-item', (ev) => {
  irCur = ev.detail;
  const c = $('ir-cat'); c.textContent = ''; c.append(dotEl(irCur.color), irCur.catLabel);
  $('ir-item').textContent = irCur.title;
  irText.value = ''; $('ir-n').textContent = '0'; say(irForm, ''); busy(irForm, false);
  irModal.hidden = false; irText.focus();
});
$('ir-cancel').addEventListener('click', irClose);
irModal.addEventListener('click', e => { if (e.target === irModal) irClose(); });
irModal.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); irClose(); } });
irText.addEventListener('input', () => { $('ir-n').textContent = irText.value.length; if (!irForm.querySelector('.msg.ok')) say(irForm, ''); });
irForm.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const comment = irText.value.trim();
  if (comment.length < 3) return say(irForm, t('rp_need_text'), 'err');
  say(irForm, ''); busy(irForm, true);
  try {
    await callFn('submitReport', { category: irCur.cat, item: irCur.title, comment });
    say(irForm, t('rp_thanks'), 'ok');
    setTimeout(irClose, 1400);
  } catch (e) { say(irForm, fnError(e), 'err'); busy(irForm, false); }
});

/* zmiana języka: odświeżenie tekstów budowanych w skrypcie */
window.I18N.on(() => {
  document.querySelectorAll('.acard .msg, #f-report .msg, #f-ireport .msg').forEach(m => { m.textContent = ''; m.className = 'msg'; });
  showWho();
  rpRender(); rpShowBtn();
  if (!admModal.hidden) openAdminTab(curAdm);
});
