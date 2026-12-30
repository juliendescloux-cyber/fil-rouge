// Briques d'interface : gabarits sûrs, icônes, feuilles, dialogues, snackbar, ondulation.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Safe {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
const cell = (v) => {
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(cell).join('');
  if (v === false || v == null) return '';
  return esc(v);
};
/** Gabarit HTML : toute valeur interpolée est échappée, sauf si elle vient elle-même de html``. */
export const html = (strings, ...values) =>
  new Safe(strings.reduce((out, s, i) => out + s + (i < values.length ? cell(values[i]) : ''), ''));
const raw = (s) => new Safe(s);

const PATHS = {
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeOff: '<path d="M4 4l16 16M9.5 6a10 10 0 0 1 2.5-.5c6 0 9.5 6.500 9.500 6.500a17 17 0 0 1-2.500 3.300M6.500 7.300C4 9.200 2.500 12 2.500 12S6 18.500 12 18.500a9.500 9.500 0 0 0 4-.9"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
  thread: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h6.5"/>',
  tune: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="M20 12H5m6-7-7 7 7 7"/>',
  edit: '<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19zM14.5 6l3.5 3.5"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
  film: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M8 5v14M16 5v14M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5"/>',
  serie: '<rect x="3.5" y="7.5" width="17" height="12" rx="3"/><path d="m8.5 3.5 3.5 4 3.5-4"/>',
  special: '<path d="m12 3.5 2.4 5.3 5.6.6-4.2 3.9 1.2 5.7-5-3-5 3 1.2-5.7L4 9.4l5.6-.6z"/>',
  animation: '<circle cx="12" cy="12" r="8.5"/><path d="M10 8.5v7l5.5-3.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500z"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="3"/><path d="M11 18h2"/>',
  install: '<path d="M12 3v11m-4.500-4.500L12 14l4.500-4.500M5 20h14"/>',
  share: '<path d="M12 15V3.500M8 7l4-4 4 4M7 11H5.500v9.500h13V11H17"/>',
  upload: '<path d="M7 18a4.500 4.500 0 0 1-.7-8.9A6 6 0 0 1 18 9.500a4.300 4.300 0 0 1-.8 8.500M12 20v-8m-3.500 3L12 11.500l3.500 3.500"/>',
  refresh: '<path d="M19.500 12a7.500 7.500 0 1 1-2.2-5.300M19.500 3.500v4h-4"/>',
  up: '<path d="m6 14.500 6-6 6 6"/>',
  down: '<path d="m6 9.500 6 6 6-6"/>',
};
export const icon = (name) =>
  raw(`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`);

export const el = (markup) => {
  const t = document.createElement('template');
  t.innerHTML = String(markup).trim();
  return t.content.firstElementChild;
};

export const haptic = (ms = 8) => navigator.vibrate?.(ms);

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Barre de progression ondulée (M3 Expressive). */
export function wavy(ratio, label) {
  let d = 'M0 6';
  for (let x = 0; x < 640; x += 20) d += ` q5 -5 10 0 t10 0`;
  const pct = Math.round(ratio * 100);
  return html`<div class="wavy" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" style="--p:${pct}">
    <div class="wavy-on"><svg viewBox="0 0 640 12" width="640" height="12"><path d="${d}"/></svg></div>
    <div class="wavy-off"></div></div>`;
}

/** Indicateur de chargement : une forme qui se métamorphose. */
export const loader = () => html`<div class="loader" role="status" aria-label="Chargement"><i></i></div>`;

/* ---------- Feuilles (bottom sheets), liées à l'historique pour le geste « retour » ---------- */
const stack = [];
let popWaiter = null;

export const sheetCount = () => stack.length;

export function openSheet({ label, render, onMount, isDirty, onClose, full = false }) {
  const node = el(html`<div class="sheet-layer ${full ? 'full' : ''}">
    <div class="scrim"></div>
    <section class="sheet" role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1">
      <div class="sheet-handle"><span></span></div>
      <div class="sheet-body"></div>
    </section></div>`);
  const body = node.querySelector('.sheet-body');
  const sheet = node.querySelector('.sheet');
  const entry = {
    node,
    isDirty,
    onClose,
    opener: document.activeElement,
    update() {
      const top = body.scrollTop;
      body.innerHTML = String(render());
      onMount?.(body, entry);
      body.scrollTop = top;
    },
    close: () => requestClose(1),
  };
  if (stack.length) stack.at(-1).node.inert = true;
  stack.push(entry);
  history.pushState({ depth: stack.length }, '');
  document.body.append(node);
  document.documentElement.classList.add('locked');
  document.getElementById('shell').inert = true;
  entry.update();
  requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('open')));
  sheet.focus({ preventScroll: true });
  node.querySelector('.scrim').addEventListener('click', () => entry.close());
  if (!full) dragToClose(sheet, body, entry);
  return entry;
}

async function requestClose(count) {
  const dirty = stack.slice(-count).some((s) => s.isDirty?.());
  if (dirty && !(await confirmDialog({ title: 'Abandonner les modifications ?', text: 'Elles n’ont pas été enregistrées.', ok: 'Abandonner', danger: true }))) return false;
  await goBack(count);
  return true;
}

function goBack(count) {
  count = Math.min(count, stack.length);
  if (!count) return Promise.resolve();
  return new Promise((resolve) => {
    popWaiter = resolve;
    history.go(-count);
  });
}

/** Ferme sans demander confirmation (après un enregistrement réussi). */
export function dismiss(count = 1) {
  stack.slice(-count).forEach((s) => (s.isDirty = null));
  return goBack(count);
}
export const closeAll = () => dismiss(stack.length);

function removeTop() {
  const entry = stack.pop();
  entry.node.classList.remove('open');
  entry.node.classList.add('closing');
  setTimeout(() => entry.node.remove(), reducedMotion() ? 0 : 280);
  if (!stack.length) {
    document.documentElement.classList.remove('locked');
    document.getElementById('shell').inert = false;
  }
  if (stack.length) stack.at(-1).node.inert = false;
  if (entry.opener?.isConnected) entry.opener.focus({ preventScroll: true });
  entry.onClose?.();
}

window.addEventListener('popstate', async (event) => {
  dialogCancel?.();
  const depth = event.state?.depth ?? 0;
  const top = stack[stack.length - 1];
  // Geste « retour » avec des modifications non enregistrées : on reste et on demande.
  if (!popWaiter && depth < stack.length && top?.isDirty?.()) {
    history.pushState({ depth: stack.length }, '');
    requestClose(1);
    return;
  }
  while (stack.length > depth) removeTop();
  const done = popWaiter;
  popWaiter = null;
  done?.();
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (dialogCancel) dialogCancel();
  else stack.at(-1)?.close();
});

function dragToClose(sheet, body, entry) {
  let startY = null;
  let delta = 0;
  let since = 0;
  sheet.addEventListener('touchstart', (e) => {
    const fromHandle = e.target.closest('.sheet-handle');
    if (!fromHandle && (body.scrollTop > 0 || e.target.closest('input,textarea,select,.hscroll'))) return;
    startY = e.touches[0].clientY;
    since = Date.now();
    delta = 0;
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (startY == null) return;
    delta = e.touches[0].clientY - startY;
    if (delta <= 0) {
      sheet.style.transform = '';
      sheet.style.transition = '';
      return;
    }
    if (e.cancelable) e.preventDefault();
    sheet.style.transition = 'none';
    sheet.style.transform = `translateY(${delta}px)`;
  }, { passive: false });
  const end = async () => {
    if (startY == null) return;
    startY = null;
    const fast = delta / Math.max(1, Date.now() - since) > 0.6;
    sheet.style.transition = '';
    sheet.style.transform = '';
    if (delta > 120 || (fast && delta > 40)) await entry.close();
  };
  sheet.addEventListener('touchend', end);
  sheet.addEventListener('touchcancel', end);
}

/* ---------- Sélecteur plein écran ---------- */
const plain = (s) => s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * options : [{ value, label, sub?, group? }].
 * Choix unique : renvoie la valeur touchée. `multi` : renvoie la liste cochée. null si fermé.
 */
export function openPicker({ title, options, current, multi = false }) {
  return new Promise((resolve) => {
    const chosen = new Set();
    let query = '';
    let done = false;

    const visible = () => options.filter((o) => !query || plain(o.label).includes(query));
    const row = (o) => {
      const on = multi ? chosen.has(o.value) : o.value === current;
      return html`<button type="button" class="pick ripple" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${String(on)}" data-pick="${o.value}">
        <span>${o.label}${o.sub ? html`<small>${o.sub}</small>` : ''}</span><span class="tick">${icon('check')}</span></button>`;
    };
    const rows = () => {
      const list = visible();
      if (!list.length) return html`<p class="empty muted">${options.length ? 'Aucun résultat.' : 'Tous les titres sont déjà ajoutés.'}</p>`;
      let group = null;
      return list.map((o) => {
        const head = o.group && o.group !== group;
        group = o.group;
        return html`${head ? html`<div class="pick-head"><h3>${o.group}</h3>${multi ? html`<button type="button" class="btn text ripple" data-group="${o.group}">${
          list.filter((x) => x.group === o.group).every((x) => chosen.has(x.value)) ? 'Tout décocher' : 'Tout cocher'}</button>` : ''}</div>` : ''}${row(o)}`;
      });
    };

    const finish = async (value) => {
      done = true;
      await dismiss(1);
      resolve(value);
    };

    openSheet({
      label: title,
      full: true,
      isDirty: () => chosen.size > 0,
      onClose: () => !done && resolve(null),
      render: () => html`
        <div class="picker-top"><button type="button" class="icon-btn ripple" data-close aria-label="Fermer">${icon('close')}</button><h2>${title}</h2></div>
        ${options.length > 8 ? html`<div class="searchbar picker-search">${icon('search')}<input type="search" placeholder="Rechercher" autocomplete="off" enterkeyhint="search" aria-label="Rechercher"></div>` : ''}
        <div class="picker-list">${rows()}</div>
        ${multi ? html`<div class="picker-foot"><button type="button" class="btn filled big ripple" data-done disabled>Cochez des titres</button></div>` : ''}`,
      onMount(body, entry) {
        const list = body.querySelector('.picker-list');
        const refresh = () => {
          const top = list.scrollTop;
          list.innerHTML = String(html`${rows()}`);
          list.scrollTop = top;
          const button = body.querySelector('[data-done]');
          if (!button) return;
          button.disabled = !chosen.size;
          button.textContent = chosen.size ? `Ajouter (${chosen.size})` : 'Cochez des titres';
        };
        body.querySelector('input')?.addEventListener('input', (e) => {
          query = plain(e.target.value.trim());
          list.scrollTop = 0;
          refresh();
        });
        body.addEventListener('click', (e) => {
          const pick = e.target.closest('[data-pick]');
          const group = e.target.closest('[data-group]');
          if (e.target.closest('[data-close]')) return entry.close();
          if (e.target.closest('[data-done]')) return finish(options.filter((o) => chosen.has(o.value)).map((o) => o.value));
          if (pick && !multi) return finish(pick.dataset.pick);
          if (pick) {
            const value = pick.dataset.pick;
            chosen.has(value) ? chosen.delete(value) : chosen.add(value);
          } else if (group) {
            const members = visible().filter((o) => o.group === group.dataset.group);
            const all = members.every((o) => chosen.has(o.value));
            members.forEach((o) => (all ? chosen.delete(o.value) : chosen.add(o.value)));
          } else return;
          haptic();
          refresh();
        });
      },
    });
  });
}

/** Bouton qui remplace un menu déroulant : il émet « input » comme le ferait un champ. */
export const choice = (attribute, options, value, title) =>
  html`<button type="button" class="choice ripple" ${attribute} value="${value}" data-title="${title}" data-options="${JSON.stringify(options)}"><span>${options.find((o) => o[0] === value)?.[1] ?? 'Choisir…'}</span>${icon('down')}</button>`;

document.addEventListener('click', async (e) => {
  const button = e.target.closest('.choice');
  if (!button) return;
  const options = JSON.parse(button.dataset.options).map(([value, label]) => ({ value, label }));
  const value = await openPicker({ title: button.dataset.title, options, current: button.value });
  if (value == null || !button.isConnected) return;
  button.value = value;
  button.querySelector('span').textContent = options.find((o) => o.value === value)?.label ?? value;
  button.focus({ preventScroll: true });
  button.dispatchEvent(new Event('input', { bubbles: true }));
});

/* ---------- Dialogue ---------- */
let dialogCancel = null;

export function confirmDialog({ title, text, ok = 'Confirmer', cancel = 'Annuler', danger = false }) {
  dialogCancel?.();
  return new Promise((resolve) => {
    const node = el(html`<div class="dialog-layer"><div class="scrim"></div>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-label="${title}">
        <h2>${title}</h2><p>${text}</p>
        <div class="dialog-actions">
          <button class="btn text ripple" data-v="0">${cancel}</button>
          <button class="btn ${danger ? 'danger' : 'filled'} ripple" data-v="1">${ok}</button>
        </div></div></div>`);
    const done = (value) => {
      dialogCancel = null;
      node.remove();
      resolve(value);
    };
    dialogCancel = () => done(false);
    node.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (b) done(b.dataset.v === '1');
      else if (e.target.classList.contains('scrim')) done(false);
    });
    document.body.append(node);
    node.querySelector('[data-v="0"]').focus();
  });
}

/* ---------- Snackbar ---------- */
let snackTimer;
export function snackbar(message, { action, onAction, duration = 4000 } = {}) {
  const host = document.getElementById('snackbar');
  clearTimeout(snackTimer);
  const node = el(html`<div class="snack"><span>${message}</span>${action ? html`<button class="ripple">${action}</button>` : ''}</div>`);
  host.replaceChildren(node);
  node.querySelector('button')?.addEventListener('click', () => {
    node.remove();
    onAction();
  });
  if (duration) snackTimer = setTimeout(() => node.remove(), duration);
}

/* ---------- Ondulation au toucher ---------- */
document.addEventListener('pointerdown', (e) => {
  const host = e.target.closest('.ripple');
  if (!host || reducedMotion()) return;
  const r = host.getBoundingClientRect();
  const size = Math.hypot(r.width, r.height) * 2;
  const wave = document.createElement('span');
  wave.className = 'wave';
  wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  host.append(wave);
  setTimeout(() => wave.remove(), 600);
}, { passive: true });
