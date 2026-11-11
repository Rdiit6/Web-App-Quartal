// Demo-only client "auth" stored in localStorage. Replace with real API routes
// (Google Sheets account tab + hashed passwords + OTP) when wiring the backend.
import { DEMO_ACCOUNT } from './data';

const K_ACCOUNTS = 'quartal.accounts';
const K_SESSION = 'quartal.session';
const K_FOLLOWS = 'quartal.follows';
const EVT = 'quartal:session';

function read(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  try { window.dispatchEvent(new Event(EVT)); } catch {}
}

export function getAccounts() {
  const list = read(K_ACCOUNTS, null);
  if (list) return list;
  const seeded = [{ name: DEMO_ACCOUNT.name, email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password, verified: true }];
  write(K_ACCOUNTS, seeded);
  return seeded;
}

export function findAccount(email) {
  return getAccounts().find(a => a.email.toLowerCase() === email.trim().toLowerCase()) || null;
}

export function saveAccount(acc) {
  const list = getAccounts().filter(a => a.email.toLowerCase() !== acc.email.toLowerCase());
  write(K_ACCOUNTS, [...list, acc]);
}

export function getSession() { return read(K_SESSION, null); }
export function setSession(s) { write(K_SESSION, s); }
export function clearSession() { try { localStorage.removeItem(K_SESSION); } catch {} write('quartal.noop', 0); }

export function getFollows(email) {
  const all = read(K_FOLLOWS, {});
  if (all[email]) return all[email];
  return email === DEMO_ACCOUNT.email ? DEMO_ACCOUNT.follows : [];
}
export function setFollow(email, id, on) {
  const all = read(K_FOLLOWS, {});
  const cur = all[email] || (email === DEMO_ACCOUNT.email ? DEMO_ACCOUNT.follows : []);
  all[email] = on ? Array.from(new Set([...cur, id])) : cur.filter(x => x !== id);
  write(K_FOLLOWS, all);
}

export function onSessionChange(cb) {
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', cb); };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function passwordStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) s++;
  if (pw.length >= 12) s++;
  if (/[^a-zA-Z0-9]/.test(pw) || /[A-Z]/.test(pw)) s++;
  return s; // 0–4
}
export function isStrongEnough(pw) { return pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw); }
