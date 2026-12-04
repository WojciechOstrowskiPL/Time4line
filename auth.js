import { firebaseConfig, REGION } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, reauthenticateWithCredential, EmailAuthProvider }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const functions = getFunctions(app, REGION);
const $ = id => document.getElementById(id);
const forms = ['f-login', 'f-request', 'f-setpw', 'f-loading'];
let appStarted = false, isAdmin = false;

const show = id => forms.forEach(f => { $(f).hidden = f !== id; });
const say = (form, text, kind) => { const m = form.querySelector('.msg'); m.textContent = text || ''; m.className = 'msg' + (kind ? ' ' + kind : ''); };
const busy = (form, on) => form.querySelectorAll('button').forEach(b => { b.disabled = on; });

function policyProblem(p) {
  if (p.length < 8) return 'Hasło musi mieć co najmniej 8 znaków.';
  if (!/[A-Z]/.test(p)) return 'Hasło musi zawierać wielką literę.';
  if (!/[a-z]/.test(p)) return 'Hasło musi zawierać małą literę.';
  if (!/[0-9]/.test(p)) return 'Hasło musi zawierać cyfrę.';
  return '';
}
function authError(e) {
  const c = e && e.code || '';
  if (c === 'auth/too-many-requests') return 'Zbyt wiele prób. Spróbuj za kilka minut.';
  if (c === 'auth/user-disabled') return 'To konto jest nieaktywne.';
  if (c === 'auth/network-request-failed') return 'Brak połączenia z serwerem.';
  if (c.startsWith('auth/')) return 'Nieprawidłowy adres e-mail lub hasło.';
  return fnError(e);
}
function fnError(e) {
  const m = e && e.message ? String(e.message) : '';
  if (e && e.code && String(e.code).startsWith('functions/') && m && m !== 'internal' && !/^[a-z-]+$/.test(m)) return m;
  return 'Coś poszło nie tak. Spróbuj ponownie.';
}
const callFn = async (name, data) => (await httpsCallable(functions, name)(data || {})).data;

/* nawigacja między ekranami */
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => show('f-' + b.dataset.go)));

/* logowanie */
$('f-login').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget; say(f, ''); busy(f, true);
  try { await signInWithEmailAndPassword(auth, $('l-email').value.trim(), $('l-pass').value); await route(); }
  catch (e) { say(f, authError(e), 'err'); }
  busy(f, false);
});

/* prośba o dostęp */
$('f-request').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget; say(f, ''); busy(f, true);
  try { await callFn('requestAccess', { email: $('r-email').value.trim() }); say(f, 'Prośba została wysłana. Po zatwierdzeniu dostaniesz wiadomość e-mail z kodem.', 'ok'); }
  catch (e) { say(f, fnError(e), 'err'); }
  busy(f, false);
});

/* pierwsze logowanie – ustawienie hasła */
$('f-setpw').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget, p1 = $('s-p1').value, p2 = $('s-p2').value;
  const bad = policyProblem(p1) || (p1 !== p2 ? 'Hasła nie są takie same.' : '');
  if (bad) return say(f, bad, 'err');
  say(f, ''); busy(f, true);
  try {
    const email = auth.currentUser.email;
    await callFn('completeFirstLogin', { newPassword: p1 });
    await signOut(auth);
    await signInWithEmailAndPassword(auth, email, p1);
    await route();
  } catch (e) { say(f, fnError(e), 'err'); }
  busy(f, false);
});

/* po zalogowaniu: ustawienie hasła albo wejście do aplikacji */
async function route() {
  const user = auth.currentUser;
  if (!user) return show('f-login');
  const tok = await user.getIdTokenResult(true);
  if (tok.claims.mustChangePassword) return show('f-setpw');
  show('f-loading');
  try {
    const { data } = await callFn('getTimeline');
    window.__TIMELINE__ = data;
  } catch (e) {
    show('f-login'); say($('f-login'), fnError(e), 'err'); return;
  }
  isAdmin = tok.claims.admin === true;
  $('auth').hidden = true; $('app').hidden = false;
  $('st-who').textContent = 'Zalogowany: ' + user.email;
  document.querySelectorAll('[data-admin]').forEach(b => { b.hidden = !isAdmin; });
  if (!appStarted) { appStarted = true; const s = document.createElement('script'); s.src = 'app.js?v=1'; document.body.appendChild(s); }
}
onAuthStateChanged(auth, () => {}); // utrzymanie sesji
auth.authStateReady().then(route);

/* ustawienia */
const modal = $('settings');
$('settingsBtn').addEventListener('click', () => { modal.hidden = false; openTab('pass'); });
$('st-close').addEventListener('click', () => { modal.hidden = true; });
modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
$('st-logout').addEventListener('click', async () => { await signOut(auth); location.reload(); });
modal.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => openTab(b.dataset.tab)));

function openTab(name) {
  modal.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  modal.querySelectorAll('.tab').forEach(t => { t.hidden = t.id !== 't-' + name; });
  if (name === 'req') loadRequests();
  if (name === 'users') loadUsers();
}

$('t-pass').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.currentTarget, old = $('c-old').value, p1 = $('c-p1').value, p2 = $('c-p2').value;
  const bad = policyProblem(p1) || (p1 !== p2 ? 'Nowe hasła nie są takie same.' : '');
  if (bad) return say(f, bad, 'err');
  say(f, ''); busy(f, true);
  try {
    const user = auth.currentUser;
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, old));
    await user.getIdToken(true);
    await callFn('changePassword', { newPassword: p1 });
    await signOut(auth);
    await signInWithEmailAndPassword(auth, user.email, p1);
    f.reset(); say(f, 'Hasło zostało zmienione.', 'ok');
  } catch (e) { say(f, e && e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' ? 'Aktualne hasło jest nieprawidłowe.' : authError(e), 'err'); }
  busy(f, false);
});

/* panel administratora */
const fmt = ms => ms ? new Date(ms).toLocaleString('pl-PL') : '';
function rowEl(main, sub, buttons) {
  const r = document.createElement('div'); r.className = 'row';
  const d = document.createElement('div'); const em = document.createElement('span'); em.className = 'em'; em.textContent = main; d.append(em);
  if (sub) { const s = document.createElement('small'); s.textContent = sub; d.append(s); }
  const b = document.createElement('div'); buttons.forEach(x => b.append(x));
  r.append(d, b); return r;
}
function btn(label, cls, fn) { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', async () => { b.disabled = true; try { await fn(); } catch (e) { alert(fnError(e)); } b.disabled = false; }); return b; }
const STATUS = { pending: 'oczekuje', approved: 'zatwierdzona', rejected: 'odrzucona' };

async function loadRequests() {
  const box = $('t-req'); box.textContent = 'Ładowanie…';
  try {
    const { requests } = await callFn('listRequests');
    box.textContent = '';
    if (!requests.length) box.textContent = 'Brak próśb.';
    requests.forEach(q => {
      const btns = q.status === 'pending'
        ? [btn('Zatwierdź', 'yes', async () => { await callFn('decideRequest', { email: q.email, approve: true }); loadRequests(); }),
           btn('Odrzuć', 'no', async () => { await callFn('decideRequest', { email: q.email, approve: false }); loadRequests(); })]
        : [];
      box.append(rowEl(q.email, (STATUS[q.status] || q.status) + ' · ' + fmt(q.requestedAt), btns));
    });
  } catch (e) { box.textContent = fnError(e); }
}
async function loadUsers() {
  const box = $('t-users'); box.textContent = 'Ładowanie…';
  try {
    const { users } = await callFn('listUsers');
    box.textContent = '';
    users.forEach(u => {
      const sub = (u.isAdmin ? 'administrator · ' : '') + (u.disabled ? 'dostęp cofnięty' : u.firstLoginPending ? 'czeka na pierwsze logowanie' : 'aktywny') + (u.lastSignIn ? ' · ostatnio: ' + new Date(u.lastSignIn).toLocaleString('pl-PL') : '');
      const btns = u.isAdmin || u.disabled ? [] : [btn('Cofnij dostęp', 'no', async () => { if (confirm('Cofnąć dostęp: ' + u.email + '?')) { await callFn('revokeUser', { email: u.email }); loadUsers(); } })];
      box.append(rowEl(u.email, sub, btns));
    });
  } catch (e) { box.textContent = fnError(e); }
}

/* zgłoszenie błędu / uwagi */
const rpModal = $('report'), rpForm = $('f-report'), rpBtn = $('rp-btn'), rpList = $('rp-list'), rpText = $('rp-text');
const GENERAL = 'general';
let rpCat = '', rpOpts = [], rpAct = -1;

function dotEl(color) { const d = document.createElement('i'); d.className = 'dot'; if (color) d.style.background = color; return d; }
function rpOptions() {
  const cats = (window.__TIMELINE__ && window.__TIMELINE__.CATEGORIES) || {};
  return [...Object.entries(cats).map(([key, c]) => ({ key, label: c.label, color: c.color })),
          { key: GENERAL, label: 'Uwaga ogólna do aplikacji', color: 'var(--muted)', sep: true }];
}
function rpRender() {
  rpOpts = rpOptions(); rpList.textContent = '';
  rpOpts.forEach((o, i) => {
    if (o.sep) { const s = document.createElement('li'); s.className = 'dd-sep'; s.setAttribute('role', 'separator'); rpList.append(s); }
    const li = document.createElement('li'); li.className = 'dd-opt'; li.id = 'rp-o' + i; li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', o.key === rpCat); li.dataset.i = i;
    const t = document.createElement('span'); t.textContent = o.label; li.append(dotEl(o.color), t);
    li.addEventListener('mousedown', e => e.preventDefault());
    li.addEventListener('click', () => { rpPick(i); });
    rpList.append(li);
  });
}
function rpShowBtn() {
  rpBtn.textContent = '';
  const o = rpOpts.find(x => x.key === rpCat);
  if (o) { const t = document.createElement('span'); t.textContent = o.label; rpBtn.append(dotEl(o.color), t); }
  else { const t = document.createElement('span'); t.className = 'ph'; t.textContent = 'Wybierz kategorię…'; rpBtn.append(t); }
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
  if (!rpCat) return say(rpForm, 'Wybierz kategorię.', 'err');
  if (comment.length < 3) return say(rpForm, 'Napisz komentarz.', 'err');
  say(rpForm, ''); busy(rpForm, true);
  try {
    await callFn('submitReport', { category: rpCat, comment });
    say(rpForm, 'Dziękujemy! Zgłoszenie zostało wysłane.', 'ok');
    setTimeout(rpClose, 1400);
  } catch (e) { say(rpForm, fnError(e), 'err'); busy(rpForm, false); }
});
