import { redirect } from './navigation.js';

const API_BASE = import.meta.env.VITE_API_BASE || '';

function readUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
}
function setUser(u) { localStorage.setItem('user', JSON.stringify(u)); }
function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}
function getToken() { return localStorage.getItem('token') || ''; }
function requireAuth() {
  if (!localStorage.getItem('token')) {
    redirect('/login');
    return false;
  }
  return true;
}
function requireRole(roles) {
  const u = readUser();
  if (!u || !roles.includes(u.role)) {
    return false;
  }
  return true;
}
function authHeaders() {
  const t = getToken();
  return t ? { Authorization: t } : {};
}
function parseJwt(token) {
  try {
    const b = token.split('.')[1];
    return JSON.parse(atob(b.replace(/-/g, '+').replace(/_/g, '/')));
  } catch { return null; }
}

async function request(path, opt = {}) {
  const headers = Object.assign(
    { 'Content-Type': 'application/json' },
    authHeaders(),
    opt.headers || {}
  );
  const res = await fetch(API_BASE + path, Object.assign({}, opt, { headers }));
  let data = null;
  try { data = await res.json(); } catch {}
  if (res.status === 401) {
    const reason = (data && (data.message || data.error)) || 'Unauthorized';
    clearSession();
    if (path !== '/auth/login' && window.location.pathname !== '/login') {
      redirect('/login');
    }
    throw new Error(reason);
  }
  if (!res.ok) throw new Error((data && (data.message || data.error)) || `HTTP ${res.status}`);
  return data;
}

async function login(user_name, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ user_name, password }),
  });
  localStorage.setItem('token', data.token);
  const payload = parseJwt(data.token) || {};
  setUser({ user_id: payload.user_id, role: payload.role });
  return data;
}

function logout() {
  clearSession();
  redirect('/login');
}

export { API_BASE, login, logout, requireAuth, requireRole, getToken, request, readUser, setUser, clearSession, parseJwt };