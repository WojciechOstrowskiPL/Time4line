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
