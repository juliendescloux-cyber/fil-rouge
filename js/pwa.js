// Installation et mises à jour OTA.

import { sheetCount, snackbar } from './ui.js';

export const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- Installation ---------- */
let deferred = null;
let onChange = () => {};
export const canPrompt = () => Boolean(deferred);
export async function promptInstall() {
  if (!deferred) return;
  const event = deferred;
  deferred = null;
  await event.prompt();
  onChange();
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
  onChange();
});
window.addEventListener('appinstalled', () => {
  deferred = null;
  onChange();
});

/* ---------- Mises à jour ----------
   La nouvelle version se télécharge en arrière-plan, puis s'active sans gêner :
   tout de suite au lancement, sinon dès que l'app passe en arrière-plan. */
let registration = null;
let waiting = null;
const startedAt = Date.now();
let touched = false;
addEventListener('pointerdown', () => (touched = true), { once: true, capture: true });

const activate = () => waiting?.postMessage('SKIP_WAITING');

function offer(worker) {
  waiting = worker;
  if (sheetCount()) return; // saisie en cours : on attend
  if (document.hidden || (!touched && Date.now() - startedAt < 4000)) return activate();
  snackbar('Nouvelle version prête', { action: 'Actualiser', onAction: activate, duration: 10000 });
}

export async function checkForUpdate() {
  if (!registration) return false;
  await registration.update();
  const found = registration.installing || registration.waiting;
  if (registration.waiting) offer(registration.waiting);
  return Boolean(found);
}

export async function initPwa(listener) {
  onChange = listener;
  if (!('serviceWorker' in navigator)) return;
  let controlled = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlled) return (controlled = true); // première installation
    if (reloading) return;
    reloading = true;
    location.reload();
  });
  try {
    registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch {
    return;
  }
  const track = (worker) =>
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
    });
  if (registration.waiting && navigator.serviceWorker.controller) offer(registration.waiting);
  track(registration.installing);
  registration.addEventListener('updatefound', () => track(registration.installing));

  const check = () => registration.update().catch(() => {});
  setInterval(check, 30 * 60000);
  addEventListener('online', check);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
    else if (waiting && !sheetCount()) activate();
  });
}
