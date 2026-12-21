import { useEffect } from 'react';

let toastId = 0;

export function showToast(msg, type = 'info') {
  const id = ++toastId;
  let wrap = document.getElementById('toastWrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'toastWrap';
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  const t = document.createElement('div');
  t.id = `toast-${id}`;
  t.className = `toast ${type}`;
  t.textContent = msg;
  wrap.appendChild(t);
  setTimeout(() => {
    const el = document.getElementById(`toast-${id}`);
    if (el) el.remove();
  }, 3000);
}

export default function Toast() {
  useEffect(() => {
    // Toast container is created imperatively by showToast; nothing to render here.
    return () => {};
  }, []);
  return null;
}